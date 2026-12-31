import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';
import 'package:sellox/features/assistant/data/assistant_session_store.dart';
import 'package:sellox/features/agent_actions/application/agent_actions_controller.dart';
import 'package:sellox/features/agent_actions/data/agent_actions_repository.dart';
import 'package:sellox/features/agent_actions/domain/agent_actions_models.dart';
import 'package:sellox/features/agent_actions/presentation/screens/agent_actions_inbox_screen.dart';
import 'package:sellox/features/assistant/application/assistant_controller.dart';
import 'package:sellox/features/assistant/data/assistant_repository.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/assistant/presentation/screens/assistant_screen.dart';

class _StubDisconnectedByoAiConfigNotifier extends ByoAiConfigNotifier {
  @override
  Future<ByoAiConfig> build() async => const ByoAiConfig();
}

class _StubConnectedMcpController extends AiConnectController {
  @override
  AiConnectState build() => AiConnectState(
        tokens: <ApiTokenMetaDto>[
          ApiTokenMetaDto(
            id: 'pat_test_1',
            name: 'Test MCP Client',
            tokenPrefix: 'sx_pat_test',
            scopes: const <String>['listings:read'],
            createdAt: DateTime.utc(2026, 12, 1),
          ),
        ],
      );
}

class _FakeAssistantRepository implements AssistantRepository {
  List<AssistantSseEvent> eventsToEmit = const <AssistantSseEvent>[];
  bool shouldFailHitl = false;

  @override
  Stream<AssistantSseEvent> streamChat({
    required String message,
    String? sessionId,
    List<AssistantHistoryEntry> history = const <AssistantHistoryEntry>[],
    required String localeCode,
    required String modeKey,
    double? latitude,
    double? longitude,
    String? listingId,
  }) {
    return Stream<AssistantSseEvent>.fromIterable(eventsToEmit);
  }

  @override
  Future<void> decideHitlAction({
    required String agentActionId,
    required bool approve,
    String? payloadDigest,
  }) async {
    if (shouldFailHitl) {
      throw const ConflictFailure(
        errorCode: ApiErrorCode.conflict,
        message: 'Digest mismatch on server (409).',
        statusCode: 409,
      );
    }
  }
}

class _FakeAgentActionsRepository implements AgentActionsRepository {
  List<AgentActionDto> items = <AgentActionDto>[];
  bool throwConflictOnApprove = false;
  int? lastApprovedAmountInr;
  int? lastApprovedPriceInr;

  @override
  Future<AgentActionListPage> fetchActions({
    AgentActionStatus? status,
    String? cursor,
    int limit = 20,
  }) async {
    final filtered = status == null
        ? items
        : items.where((i) => i.status == status).toList(growable: false);
    final pendingCount = items.where((i) => i.isPending).length;
    return AgentActionListPage(items: filtered, pendingCount: pendingCount);
  }

  @override
  Future<AgentActionDto> approveAction({
    required String actionId,
    required String payloadDigest,
    int? amountInr,
    int? priceInr,
    String? note,
  }) async {
    if (throwConflictOnApprove) {
      throw const ConflictFailure(
        errorCode: ApiErrorCode.conflict,
        message: 'Payload digest changed on server. Please refresh.',
        statusCode: 409,
      );
    }
    lastApprovedAmountInr = amountInr;
    lastApprovedPriceInr = priceInr;
    final current = items.firstWhere((i) => i.id == actionId);
    final updated = current.copyWith(
      status: AgentActionStatus.approved,
      decidedAt: DateTime.utc(2026, 12, 22, 16, 0),
    );
    items = items
        .map((i) => i.id == actionId ? updated : i)
        .toList(growable: false);
    return updated;
  }

  @override
  Future<AgentActionDto> rejectAction({
    required String actionId,
    String? reason,
  }) async {
    final current = items.firstWhere((i) => i.id == actionId);
    final updated = current.copyWith(
      status: AgentActionStatus.rejected,
      decidedAt: DateTime.utc(2026, 12, 22, 16, 0),
    );
    items = items
        .map((i) => i.id == actionId ? updated : i)
        .toList(growable: false);
    return updated;
  }
}

AgentActionDto _sampleAction({
  String id = 'act_1',
  String kind = 'send_offer',
  int amountInr = 45000,
  DateTime? expiresAt,
  AgentActionStatus status = AgentActionStatus.pending,
}) {
  return AgentActionDto(
    id: id,
    userId: 'user_1',
    kind: kind,
    status: status,
    clientName: 'Claude Desktop',
    summary: 'Send offer of ₹45,000 for Honda Activa 6G',
    payload: <String, Object?>{
      'before': <String, Object?>{'amountInr': 50000},
      'after': <String, Object?>{'amountInr': amountInr},
    },
    payloadDigest:
        'a1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4e5f60718293a4b5c6d7e8f90',
    expiresAt: expiresAt ?? DateTime.utc(2026, 12, 23, 15, 0),
    createdAt: DateTime.utc(2026, 12, 22, 15, 0),
    updatedAt: DateTime.utc(2026, 12, 22, 15, 0),
  );
}

void main() {
  group('P2-APP-06 Assistant SSE parsing & reducer', () {
    test('parses text_delta, listing_cards, hitl_confirm, and error SSE frames', () {
      final delta = AssistantSseEvent.parseFrame(
        'event: text_delta\ndata: {"delta":"Great find!","sequence":0}',
      );
      expect(delta, isA<AssistantTextDeltaEvent>());
      expect((delta! as AssistantTextDeltaEvent).delta, 'Great find!');

      final cards = AssistantSseEvent.parseFrame(
        'event: listing_cards\ndata: {"listings":[{"id":"l1","title":"Honda Activa","priceInr":48000,"locality":"Pattom","priceVerdict":"GOOD"}]}',
      );
      expect(cards, isA<AssistantListingCardsEvent>());
      final cardList = (cards! as AssistantListingCardsEvent).listings;
      expect(cardList, hasLength(1));
      expect(cardList.first.priceInr, 48000);
      expect(cardList.first.priceVerdict, 'GOOD');

      final hitl = AssistantSseEvent.parseFrame(
        'event: hitl_confirm\ndata: {"agentActionId":"act-1","kind":"send_offer","summary":"Offer ₹45k","payloadDigest":"0123456789abcdef0123456789abcdef","expiresAt":"2026-12-23T15:00:00Z"}',
      );
      expect(hitl, isA<AssistantHitlConfirmEvent>());
      expect((hitl! as AssistantHitlConfirmEvent).confirm.kind, 'send_offer');

      final error = AssistantSseEvent.parseFrame(
        'event: error\ndata: {"code":"RATE_LIMITED","message":"Too many requests","retryable":true}',
      );
      expect(error, isA<AssistantErrorEvent>());
      expect((error! as AssistantErrorEvent).retryable, isTrue);
    });

    test('reducer accumulates deltas, cards, hitl confirms, and error state', () {
      var state = const AssistantState(
        modeKey: 'motors',
        localeCode: 'en',
        localityLabel: 'Kazhakkoottam',
      );

      state = AssistantStateReducer.applyEvent(
        state,
        const AssistantTextDeltaEvent(delta: 'Found '),
      );
      state = AssistantStateReducer.applyEvent(
        state,
        const AssistantTextDeltaEvent(delta: '1 scooter.'),
      );
      state = AssistantStateReducer.applyEvent(
        state,
        const AssistantListingCardsEvent(
          listings: <AssistantMiniListing>[
            AssistantMiniListing(
              id: 'l_1',
              title: 'Honda Activa 6G',
              priceInr: 48000,
              locality: 'Pattom',
              priceVerdict: 'GOOD',
            ),
          ],
        ),
      );
      state = AssistantStateReducer.applyEvent(
        state,
        AssistantHitlConfirmEvent(
          confirm: AssistantHitlConfirm(
            agentActionId: 'act_1',
            kind: 'ask_seller_question',
            summary: 'Ask if RC book is clear',
            payloadDigest: 'abcdef1234567890abcdef1234567890',
            expiresAt: DateTime.utc(2026, 12, 23, 15, 0),
          ),
        ),
      );
      state = AssistantStateReducer.applyEvent(
        state,
        const AssistantDoneEvent(
          sessionId: 'sess_1',
          requestId: 'req_1',
          finishReason: 'stop',
        ),
      );

      expect(state.isStreaming, isFalse);
      expect(state.sessionId, 'sess_1');
      expect(state.messages.last.text, 'Found 1 scooter.');
      expect(state.messages.last.listings, hasLength(1));
      expect(state.messages.last.hitlConfirms, hasLength(1));

      state = AssistantStateReducer.applyEvent(
        state,
        const AssistantErrorEvent(
          code: 'UPSTREAM_UNAVAILABLE',
          message: 'Model unavailable',
          retryable: true,
        ),
      );
      expect(state.errorMessage, 'Model unavailable');
      expect(state.errorRetryable, isTrue);
    });
  });

  group('P2-APP-06 AssistantScreen widget rendering', () {
    testWidgets('renders listing-scoped chips, mini cards, and HITL card without overflow', (tester) async {
      final repo = _FakeAssistantRepository()
        ..eventsToEmit = <AssistantSseEvent>[
          const AssistantToolCallEvent(
            callId: 'tc_1',
            tool: 'search_listings',
            status: AssistantToolCallStatus.succeeded,
          ),
          const AssistantTextDeltaEvent(delta: 'Here is a matching scooter.'),
          const AssistantListingCardsEvent(
            listings: <AssistantMiniListing>[
              AssistantMiniListing(
                id: 'l_101',
                title: 'Honda Activa 6G 2022',
                priceInr: 48500,
                locality: 'Kazhakkoottam',
                priceVerdict: 'GOOD',
              ),
            ],
          ),
          AssistantHitlConfirmEvent(
            confirm: AssistantHitlConfirm(
              agentActionId: 'act_hitl_1',
              kind: 'send_offer',
              summary: 'Send offer of ₹45,000',
              payloadDigest: '0123456789abcdef0123456789abcdef',
              expiresAt: DateTime.utc(2026, 12, 23, 15, 0),
            ),
          ),
          const AssistantDoneEvent(
            sessionId: 'sess_42',
            requestId: 'req_42',
            finishReason: 'stop',
          ),
        ];

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            assistantRepositoryProvider.overrideWithValue(repo),
            assistantSessionDiskCacheProvider.overrideWithValue(
              DiskJsonCache.inMemory(namespace: 'assistant_sessions_test'),
            ),
            byoAiConfigProvider
                .overrideWith(_StubDisconnectedByoAiConfigNotifier.new),
            aiConnectControllerProvider
                .overrideWith(_StubConnectedMcpController.new),
          ],
          child: MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
            theme: buildSellOxTheme(modeKey: 'motors', brightness: Brightness.light),
            home: const AssistantScreen(
              modeKey: 'motors',
              localityLabel: 'Kazhakkoottam',
              scopedListingId: 'l_101',
              scopedListingTitle: 'Honda Activa 6G',
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Fair price?'), findsOneWidget);
      await tester.tap(find.text('Fair price?'));
      await tester.pumpAndSettle();

      expect(
        find.text('Here is a matching scooter.', findRichText: true),
        findsOneWidget,
      );
      expect(find.text('Honda Activa 6G 2022'), findsOneWidget);
      expect(find.text('Send offer of ₹45,000'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });

  group('P2-APP-07 Agent Action Inbox unit tests', () {
    test('formats 24h countdown and detects urgent/expired states', () {
      expect(
        AgentActionCountdownFormatter.format(const Duration(hours: 23, minutes: 15)),
        '23h 15m left',
      );
      expect(
        AgentActionCountdownFormatter.format(const Duration(minutes: 12, seconds: 5)),
        '12m 05s left',
      );
      expect(
        AgentActionCountdownFormatter.format(Duration.zero),
        'Expired',
      );
      expect(
        AgentActionCountdownFormatter.isUrgent(const Duration(minutes: 45)),
        isTrue,
      );
      expect(
        AgentActionCountdownFormatter.isUrgent(const Duration(hours: 2)),
        isFalse,
      );
    });

    test('approve and reject update items and pendingAgentActionsCountProvider', () async {
      final repo = _FakeAgentActionsRepository()
        ..items = <AgentActionDto>[
          _sampleAction(id: 'act_1'),
          _sampleAction(id: 'act_2', kind: 'ask_seller_question'),
        ];

      final container = ProviderContainer(
        overrides: [
          agentActionsRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      await container.read(agentActionsControllerProvider.notifier).loadActions();
      expect(container.read(pendingAgentActionsCountProvider), 2);

      final okApprove = await container
          .read(agentActionsControllerProvider.notifier)
          .approveAction(action: repo.items.first, amountInr: 44000);
      expect(okApprove, isTrue);
      expect(repo.lastApprovedAmountInr, 44000);
      expect(container.read(pendingAgentActionsCountProvider), 1);

      final okReject = await container
          .read(agentActionsControllerProvider.notifier)
          .rejectAction(action: repo.items.last);
      expect(okReject, isTrue);
      expect(container.read(pendingAgentActionsCountProvider), 0);
    });

    test('409 digest mismatch populates staleConflict banner state', () async {
      final repo = _FakeAgentActionsRepository()
        ..items = <AgentActionDto>[_sampleAction(id: 'act_stale')]
        ..throwConflictOnApprove = true;

      final container = ProviderContainer(
        overrides: [
          agentActionsRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      await container.read(agentActionsControllerProvider.notifier).loadActions();
      final ok = await container
          .read(agentActionsControllerProvider.notifier)
          .approveAction(action: repo.items.first);

      expect(ok, isFalse);
      final state = container.read(agentActionsControllerProvider);
      expect(state.hasStaleConflict, isTrue);
      expect(state.staleConflictActionId, 'act_stale');
    });
  });

  group('P2-APP-07 AgentActionsInboxScreen widget tests', () {
    testWidgets('renders diff view, countdown, and 409 stale banner without overflow', (tester) async {
      final now = DateTime.utc(2026, 12, 22, 16, 0);
      final repo = _FakeAgentActionsRepository()
        ..items = <AgentActionDto>[
          _sampleAction(
            id: 'act_w1',
            expiresAt: now.add(const Duration(hours: 23, minutes: 30)),
          ),
        ]
        ..throwConflictOnApprove = true;

      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            agentActionsRepositoryProvider.overrideWithValue(repo),
          ],
          child: MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
            theme: buildSellOxTheme(modeKey: 'all', brightness: Brightness.light),
            home: AgentActionsInboxScreen(nowProvider: () => now),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('23h 30m left'), findsOneWidget);
      expect(find.text('amountInr'), findsOneWidget);
      expect(find.text('Edit & Approve'), findsOneWidget);

      await tester.tap(find.text('Edit & Approve'));
      await tester.pumpAndSettle();
      expect(find.text('Review & edit before approving'), findsOneWidget);

      await tester.tap(find.text('Approve'));
      await tester.pumpAndSettle();

      expect(find.byKey(AgentActionsInboxScreen.staleBannerKey), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
