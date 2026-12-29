import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/assistant/data/assistant_session_store.dart';
import 'package:sellox/features/assistant/domain/assistant_context_window.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _InMemorySecureStorage extends Fake implements FlutterSecureStorage {
  final Map<String, String> _values = <String, String>{};

  @override
  Future<String?> read({
    required String key,
    IOSOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    MacOsOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    return _values[key];
  }

  @override
  Future<void> write({
    required String key,
    required String? value,
    IOSOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    MacOsOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    if (value == null) {
      _values.remove(key);
    } else {
      _values[key] = value;
    }
  }

  @override
  Future<void> delete({
    required String key,
    IOSOptions? iOptions,
    AndroidOptions? aOptions,
    LinuxOptions? lOptions,
    WebOptions? webOptions,
    MacOsOptions? mOptions,
    WindowsOptions? wOptions,
  }) async {
    _values.remove(key);
  }
}

class _CapturingHttpClientAdapter implements HttpClientAdapter {
  _CapturingHttpClientAdapter(this._responder);

  final Map<String, Object?> Function(RequestOptions options) _responder;

  final List<RequestOptions> capturedRequests = <RequestOptions>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    capturedRequests.add(options);
    final payload = _responder(options);
    return ResponseBody.fromString(
      jsonEncode(payload),
      200,
      headers: <String, List<String>>{
        Headers.contentTypeHeader: <String>[Headers.jsonContentType],
      },
    );
  }

  @override
  void close({bool force = false}) {}
}

AssistantSessionRecord _buildSampleRecord({
  required String id,
  required String title,
  AssistantSessionScopeKind scopeKind = AssistantSessionScopeKind.general,
  String? scopedListingId,
  String? scopedListingTitle,
  bool pinned = false,
  required DateTime createdAtUtc,
  required DateTime updatedAtUtc,
  List<AssistantMessage> messages = const <AssistantMessage>[],
  String? rollingSummary,
  String? summarizedUpToMessageId,
  List<AssistantReferencedListing> referencedListings =
      const <AssistantReferencedListing>[],
  List<AssistantActionOutcome> actionOutcomes =
      const <AssistantActionOutcome>[],
}) {
  return AssistantSessionRecord(
    summary: AssistantSessionSummary(
      id: id,
      title: title,
      scopeKind: scopeKind,
      scopedListingId: scopedListingId,
      scopedListingTitle: scopedListingTitle,
      modeKey: 'gadgets',
      localityName: 'Kochi',
      lastMessagePreview: messages.isNotEmpty ? messages.last.text : '',
      messageCount: messages.length,
      pinned: pinned,
      hasRollingSummary:
          rollingSummary != null && rollingSummary.trim().isNotEmpty,
      createdAtUtc: createdAtUtc,
      updatedAtUtc: updatedAtUtc,
    ),
    messages: messages,
    rollingSummary: rollingSummary,
    summarizedUpToMessageId: summarizedUpToMessageId,
    referencedListings: referencedListings,
    actionOutcomes: actionOutcomes,
  );
}

void main() {
  group('AssistantSessionStore', () {
    late DiskJsonCache cache;
    late AssistantSessionStore store;

    setUp(() {
      cache = DiskJsonCache.inMemory(namespace: 'test_assistant_sessions');
      store = AssistantSessionStore(cache);
    });

    test(
      'save & load round-trip preserves messages, mini-listings, tool calls, '
      'rollingSummary, summarizedUpToMessageId, referencedListings, and actionOutcomes',
      () async {
        final t0 = DateTime.utc(2026, 3, 1, 10, 0, 0);
        final t1 = DateTime.utc(2026, 3, 1, 10, 1, 0);
        final t2 = DateTime.utc(2026, 3, 1, 10, 2, 0);

        final record = _buildSampleRecord(
          id: 'sess_roundtrip',
          title: 'iPhone search in Kochi',
          createdAtUtc: t0,
          updatedAtUtc: t2,
          messages: <AssistantMessage>[
            AssistantMessage(
              id: 'm1',
              role: AssistantMessageRole.user,
              text: 'Find iPhone 15 Pro under 80k in Kochi',
              createdAt: t0,
            ),
            AssistantMessage(
              id: 'm2',
              role: AssistantMessageRole.assistant,
              text: 'Found 1 great match in Edappally.',
              createdAt: t1,
              toolCalls: const <AssistantToolCall>[
                AssistantToolCall(
                  callId: 'tc_1',
                  tool: 'search_listings',
                  status: AssistantToolCallStatus.succeeded,
                  summary: '1 listing found',
                ),
              ],
              listings: const <AssistantMiniListing>[
                AssistantMiniListing(
                  id: 'lst_101',
                  title: 'iPhone 15 Pro 256GB',
                  priceInr: 78000,
                  listingType: 'SALE',
                  locality: 'Edappally',
                  priceVerdict: 'GREAT_DEAL',
                  deltaPct: -8.5,
                  thumbnailUrl: 'https://cdn.example.com/iphone.jpg',
                  distanceMeters: 1450.5,
                ),
              ],
            ),
          ],
          rollingSummary: 'User wants iPhone 15 Pro under ₹80,000 in Kochi.',
          summarizedUpToMessageId: 'm1',
          referencedListings: const <AssistantReferencedListing>[
            AssistantReferencedListing(
              id: 'lst_101',
              publicCode: 'SX-101',
              title: 'iPhone 15 Pro 256GB',
              shortPrice: '₹78,000',
              locality: 'Edappally',
              modeKey: 'gadgets',
            ),
          ],
          actionOutcomes: <AssistantActionOutcome>[
            AssistantActionOutcome(
              actionId: 'act_42',
              summary: 'Sent offer ₹74,000 on iPhone 15 Pro',
              status: 'approved',
              timestampUtc: t2,
            ),
          ],
        );

        await store.saveSession('user-1', record);
        final loaded = await store.loadSession('user-1', 'sess_roundtrip');

        expect(loaded, isNotNull);
        expect(loaded!.summary.id, 'sess_roundtrip');
        expect(loaded.summary.title, 'iPhone search in Kochi');
        expect(loaded.summary.hasRollingSummary, isTrue);
        expect(loaded.rollingSummary, record.rollingSummary);
        expect(loaded.summarizedUpToMessageId, 'm1');

        expect(loaded.messages, hasLength(2));
        expect(loaded.messages[0].id, 'm1');
        expect(loaded.messages[0].role, AssistantMessageRole.user);
        expect(loaded.messages[1].id, 'm2');
        expect(loaded.messages[1].role, AssistantMessageRole.assistant);

        expect(loaded.messages[1].toolCalls, hasLength(1));
        final tc = loaded.messages[1].toolCalls.single;
        expect(tc.callId, 'tc_1');
        expect(tc.tool, 'search_listings');
        expect(tc.status, AssistantToolCallStatus.succeeded);
        expect(tc.summary, '1 listing found');

        expect(loaded.messages[1].listings, hasLength(1));
        final card = loaded.messages[1].listings.single;
        expect(card.id, 'lst_101');
        expect(card.title, 'iPhone 15 Pro 256GB');
        expect(card.priceInr, 78000);
        expect(card.listingType, 'SALE');
        expect(card.locality, 'Edappally');
        expect(card.priceVerdict, 'GREAT_DEAL');
        expect(card.deltaPct, -8.5);
        expect(card.thumbnailUrl, 'https://cdn.example.com/iphone.jpg');
        expect(card.distanceMeters, 1450.5);

        expect(loaded.referencedListings, hasLength(1));
        final ref = loaded.referencedListings.single;
        expect(ref.id, 'lst_101');
        expect(ref.publicCode, 'SX-101');
        expect(ref.title, 'iPhone 15 Pro 256GB');
        expect(ref.shortPrice, '₹78,000');
        expect(ref.locality, 'Edappally');
        expect(ref.modeKey, 'gadgets');

        expect(loaded.actionOutcomes, hasLength(1));
        final outcome = loaded.actionOutcomes.single;
        expect(outcome.actionId, 'act_42');
        expect(outcome.summary, 'Sent offer ₹74,000 on iPhone 15 Pro');
        expect(outcome.status, 'approved');
        expect(outcome.timestampUtc, t2);
      },
    );

    test(
      'loadSession expires pending HITL cards when expirePendingHitl is true '
      'and preserves non-pending cards',
      () async {
        final now = DateTime.utc(2026, 3, 2, 12, 0, 0);
        final expiresAt = now.add(const Duration(hours: 24));

        final record = _buildSampleRecord(
          id: 'sess_hitl',
          title: 'Offer negotiation',
          createdAtUtc: now,
          updatedAtUtc: now,
          messages: <AssistantMessage>[
            AssistantMessage(
              id: 'm1',
              role: AssistantMessageRole.assistant,
              text: 'Confirm offer actions:',
              createdAt: now,
              hitlConfirms: <AssistantHitlConfirm>[
                AssistantHitlConfirm(
                  agentActionId: 'act_pending',
                  kind: 'send_offer',
                  summary: 'Offer ₹70,000',
                  payloadDigest: 'abcdef1234567890',
                  expiresAt: expiresAt,
                  status: AssistantHitlCardStatus.pending,
                ),
                AssistantHitlConfirm(
                  agentActionId: 'act_approved',
                  kind: 'ask_seller_question',
                  summary: 'Asked battery health',
                  payloadDigest: '0987654321fedcba',
                  expiresAt: expiresAt,
                  status: AssistantHitlCardStatus.approved,
                ),
              ],
            ),
          ],
        );

        await store.saveSession('user-1', record);

        final expiredView = await store.loadSession(
          'user-1',
          'sess_hitl',
          expirePendingHitl: true,
        );
        expect(expiredView, isNotNull);
        final confirmsExpired = expiredView!.messages.single.hitlConfirms;
        expect(confirmsExpired[0].agentActionId, 'act_pending');
        expect(confirmsExpired[0].status, AssistantHitlCardStatus.expired);
        expect(confirmsExpired[0].errorMessage, isNotEmpty);
        expect(confirmsExpired[1].agentActionId, 'act_approved');
        expect(confirmsExpired[1].status, AssistantHitlCardStatus.approved);

        final rawView = await store.loadSession(
          'user-1',
          'sess_hitl',
          expirePendingHitl: false,
        );
        expect(
          rawView!.messages.single.hitlConfirms[0].status,
          AssistantHitlCardStatus.pending,
        );
      },
    );

    test(
      'findLatestForListing and findLatestGeneral return isolated sessions '
      'without cross-talk',
      () async {
        final t1 = DateTime.utc(2026, 3, 1, 9, 0);
        final t2 = DateTime.utc(2026, 3, 1, 10, 0);
        final t3 = DateTime.utc(2026, 3, 1, 11, 0);
        final t4 = DateTime.utc(2026, 3, 1, 12, 0);

        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'gen_old',
            title: 'Old general',
            scopeKind: AssistantSessionScopeKind.general,
            createdAtUtc: t1,
            updatedAtUtc: t1,
          ),
        );
        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'lst_a_old',
            title: 'Listing A old',
            scopeKind: AssistantSessionScopeKind.listing,
            scopedListingId: 'listing_A',
            scopedListingTitle: 'Civic 2020',
            createdAtUtc: t1,
            updatedAtUtc: t2,
          ),
        );
        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'gen_new',
            title: 'New general',
            scopeKind: AssistantSessionScopeKind.general,
            createdAtUtc: t2,
            updatedAtUtc: t3,
          ),
        );
        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'lst_a_new',
            title: 'Listing A new',
            scopeKind: AssistantSessionScopeKind.listing,
            scopedListingId: 'listing_A',
            scopedListingTitle: 'Civic 2020',
            createdAtUtc: t3,
            updatedAtUtc: t4,
          ),
        );
        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'lst_b_only',
            title: 'Listing B',
            scopeKind: AssistantSessionScopeKind.listing,
            scopedListingId: 'listing_B',
            scopedListingTitle: 'MacBook Air M3',
            createdAtUtc: t3,
            updatedAtUtc: t4.add(const Duration(minutes: 5)),
          ),
        );

        final latestGeneral = await store.findLatestGeneral('user-1');
        final latestListingA =
            await store.findLatestForListing('user-1', 'listing_A');
        final latestListingB =
            await store.findLatestForListing('user-1', 'listing_B');
        final missingListing =
            await store.findLatestForListing('user-1', 'listing_UNKNOWN');

        expect(latestGeneral?.id, 'gen_new');
        expect(latestListingA?.id, 'lst_a_new');
        expect(latestListingB?.id, 'lst_b_only');
        expect(missingListing, isNull);
      },
    );

    test(
      'togglePinSession, renameSession, deleteSession, and clearAllSessions '
      'update index and persisted records',
      () async {
        final t1 = DateTime.utc(2026, 3, 1, 8, 0);
        final t2 = DateTime.utc(2026, 3, 1, 9, 0);

        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'older',
            title: 'Older chat',
            createdAtUtc: t1,
            updatedAtUtc: t1,
          ),
        );
        await store.saveSession(
          'user-1',
          _buildSampleRecord(
            id: 'newer',
            title: 'Newer chat',
            createdAtUtc: t2,
            updatedAtUtc: t2,
          ),
        );

        // Default ordering: newest updatedAtUtc first.
        var sessions = await store.listSessions('user-1');
        expect(sessions.map((s) => s.id).toList(), <String>['newer', 'older']);

        // Pinning 'older' moves it ahead of 'newer'.
        sessions = await store.togglePinSession('user-1', 'older');
        expect(sessions.map((s) => s.id).toList(), <String>['older', 'newer']);
        expect(sessions.first.pinned, isTrue);

        // Renaming updates both index and persisted record.
        sessions =
            await store.renameSession('user-1', 'older', 'Pinned Kochi Deals');
        expect(
          sessions.firstWhere((s) => s.id == 'older').title,
          'Pinned Kochi Deals',
        );
        final renamedRecord = await store.loadSession('user-1', 'older');
        expect(renamedRecord?.summary.title, 'Pinned Kochi Deals');
        expect(renamedRecord?.summary.pinned, isTrue);

        // Deleting removes from index and disk.
        sessions = await store.deleteSession('user-1', 'older');
        expect(sessions.map((s) => s.id).toList(), <String>['newer']);
        expect(await store.loadSession('user-1', 'older'), isNull);

        // Clearing wipes all remaining sessions for the user.
        await store.clearAllSessions('user-1');
        expect(await store.listSessions('user-1'), isEmpty);
        expect(await store.loadSession('user-1', 'newer'), isNull);
      },
    );

    test('user isolation prevents user-A sessions from leaking to user-B',
        () async {
      final t1 = DateTime.utc(2026, 3, 5, 10, 0);

      await store.saveSession(
        'user-A',
        _buildSampleRecord(
          id: 'shared_id',
          title: 'User A Private Chat',
          scopeKind: AssistantSessionScopeKind.listing,
          scopedListingId: 'lst_secret',
          createdAtUtc: t1,
          updatedAtUtc: t1,
        ),
      );
      await store.saveSession(
        'user-A',
        _buildSampleRecord(
          id: 'gen_a',
          title: 'User A General',
          scopeKind: AssistantSessionScopeKind.general,
          createdAtUtc: t1,
          updatedAtUtc: t1,
        ),
      );

      expect(await store.listSessions('user-B'), isEmpty);
      expect(await store.loadSession('user-B', 'shared_id'), isNull);
      expect(await store.findLatestGeneral('user-B'), isNull);
      expect(await store.findLatestForListing('user-B', 'lst_secret'), isNull);

      // Clearing user-B must not touch user-A.
      await store.clearAllSessions('user-B');
      final userASessions = await store.listSessions('user-A');
      expect(userASessions, hasLength(2));
      expect(await store.loadSession('user-A', 'shared_id'), isNotNull);
    });
  });

  group('AssistantContextWindowManager', () {
    test('estimateTokens yields higher token density for Malayalam than ASCII',
        () {
      expect(estimateTokens(''), 0);

      const asciiText = 'Find good used bikes under 50000 in Kochi today.';
      // Same code-unit length in Malayalam script.
      const malayalamText = 'കൊച്ചിയിൽ അമ്പതിനായിരത്തിൽ താഴെയുള്ള നല്ല ബൈക്കുകൾ';
      const minLen = asciiText.length < malayalamText.length
          ? asciiText.length
          : malayalamText.length;

      final asciiSample = asciiText.substring(0, minLen);
      final mlSample = malayalamText.substring(0, minLen);

      final asciiTokens = estimateTokens(asciiSample);
      final mlTokens = estimateTokens(mlSample);

      expect(asciiSample.length, mlSample.length);
      expect(mlTokens, greaterThan(asciiTokens));
      // ASCII is ~4 chars/token; non-ASCII is ~2 chars/token (~2x density).
      expect(mlTokens, greaterThanOrEqualTo((asciiTokens * 1.5).floor()));
    });

    test(
      'buildWindow injects Tier 1 Entity Ledger, Action Outcomes, and Tier 2 '
      'Rolling Summary while packing Tier 3 turns newest-first within budget',
      () {
        final turns = List<ContextWindowTurn>.generate(
          20,
          (i) => ContextWindowTurn(
            id: 't$i',
            role: i.isEven ? 'user' : 'assistant',
            // ~250 tokens per turn (1000 ASCII chars)
            content: 'Turn $i ${'a' * 990}',
          ),
        );

        final window = AssistantContextWindowManager.buildWindow(
          provider: ByoAiProvider.openaiCompatible, // 6000 token budget
          allTurns: turns,
          rollingSummary: 'User prefers Kochi laptops under ₹60,000.',
          summarizedUpToId: 't1',
          referencedListings: const <Map<String, String>>[
            <String, String>{
              'id': 'lst_1',
              'title': 'MacBook Air M2',
              'price': '₹58,000',
              'locality': 'Kakkanad',
            },
            <String, String>{
              'id': 'lst_2',
              'title': 'ThinkPad X1 Carbon',
              'price': '₹52,000',
              'locality': 'Edappally',
            },
          ],
          actionOutcomes: const <String>[
            'Sent offer ₹54,000 for MacBook Air M2 (approved)',
          ],
          minRecentTurns: 6,
        );

        // Tier 1a Entity Ledger
        expect(
          window.systemAddon,
          contains('Referenced listings in this chat:'),
        );
        expect(
          window.systemAddon,
          contains('[1] MacBook Air M2 | ₹58,000 | Kakkanad | id=lst_1'),
        );
        expect(
          window.systemAddon,
          contains('[2] ThinkPad X1 Carbon | ₹52,000 | Edappally | id=lst_2'),
        );

        // Tier 1b Action Outcomes
        expect(window.systemAddon, contains('Recent actions in this chat:'));
        expect(
          window.systemAddon,
          contains('- Sent offer ₹54,000 for MacBook Air M2 (approved)'),
        );

        // Tier 2 Rolling Summary
        expect(window.systemAddon, contains('Earlier conversation summary:'));
        expect(
          window.systemAddon,
          contains('User prefers Kochi laptops under ₹60,000.'),
        );

        // Tier 3: turns t0..t1 are excluded (already summarized), and packed
        // turns are ordered chronologically ending at the newest turn t19.
        expect(window.recentTurns, isNotEmpty);
        expect(window.recentTurns.last.id, 't19');
        expect(window.recentTurns.any((t) => t.id == 't0'), isFalse);
        expect(window.recentTurns.any((t) => t.id == 't1'), isFalse);
        expect(
          window.estimatedTokens,
          lessThanOrEqualTo(
            inputTokenBudgetForProvider(ByoAiProvider.openaiCompatible),
          ),
        );
      },
    );

    test(
      'compaction triggers when > 8 uncompacted turns exist, excludes newest '
      'minRecentTurns (6), and sets newSummarizedUpToId to last compacted turn',
      () {
        final tenTurns = List<ContextWindowTurn>.generate(
          10,
          (i) => ContextWindowTurn(
            id: 'turn_${i + 1}',
            role: i.isEven ? 'user' : 'assistant',
            content: 'Short message ${i + 1}',
          ),
        );

        final needsCompactionWindow = AssistantContextWindowManager.buildWindow(
          provider: ByoAiProvider.gemini,
          allTurns: tenTurns,
          minRecentTurns: 6,
          compactionTriggerTurns: 8,
        );

        expect(needsCompactionWindow.needsCompaction, isTrue);
        expect(
          needsCompactionWindow.turnsToCompact.map((t) => t.id).toList(),
          <String>['turn_1', 'turn_2', 'turn_3', 'turn_4'],
        );
        expect(needsCompactionWindow.newSummarizedUpToId, 'turn_4');
        // Verify newest 6 turns are NOT in turnsToCompact.
        for (var i = 5; i <= 10; i++) {
          expect(
            needsCompactionWindow.turnsToCompact
                .any((t) => t.id == 'turn_$i'),
            isFalse,
          );
        }

        // With 8 short turns (not > 8), compaction should NOT trigger.
        final eightTurns = tenTurns.sublist(0, 8);
        final noCompactionWindow = AssistantContextWindowManager.buildWindow(
          provider: ByoAiProvider.gemini,
          allTurns: eightTurns,
          minRecentTurns: 6,
          compactionTriggerTurns: 8,
        );
        expect(noCompactionWindow.needsCompaction, isFalse);
        expect(noCompactionWindow.turnsToCompact, isEmpty);
        expect(noCompactionWindow.newSummarizedUpToId, isNull);
      },
    );

    test(
      'buildDeterministicSummary merges previous summary, evicted turns, and '
      'referenced listings and stays <= 1200 chars',
      () {
        final summary = AssistantContextWindowManager.buildDeterministicSummary(
          previousSummary: 'Looking for 2BHK flats near Infopark.',
          evictedTurns: const <ContextWindowTurn>[
            ContextWindowTurn(
              id: 'u1',
              role: 'user',
              content: 'Budget is strictly under 65 lakhs with covered parking.',
            ),
            ContextWindowTurn(
              id: 'a1',
              role: 'assistant',
              content: 'Found 2 matching flats in Kakkanad under 65 lakhs.',
            ),
          ],
          referencedListings: const <Map<String, String>>[
            <String, String>{
              'id': 'flat_9',
              'title': 'Skyline 2BHK Kakkanad',
              'price': '₹62L',
              'locality': 'Kakkanad',
            },
          ],
        );

        expect(summary, contains('Prior: Looking for 2BHK flats near Infopark.'));
        expect(summary, contains('Budget is strictly under 65 lakhs'));
        expect(summary, contains('Found 2 matching flats in Kakkanad'));
        expect(summary, contains('Skyline 2BHK Kakkanad'));
        expect(summary.length, lessThanOrEqualTo(1200));

        // Stress test hard <= 1200 char cap with huge inputs.
        final hugeSummary =
            AssistantContextWindowManager.buildDeterministicSummary(
          previousSummary: 'Prior context ' * 100,
          evictedTurns: List<ContextWindowTurn>.generate(
            12,
            (i) => ContextWindowTurn(
              id: 'e$i',
              role: i.isEven ? 'user' : 'assistant',
              content: 'Very long evicted turn $i ${'x' * 500}',
            ),
          ),
          referencedListings: List<Map<String, String>>.generate(
            10,
            (i) => <String, String>{
              'id': 'id_$i',
              'title': 'Very Long Listing Title Number $i ' * 4,
              'price': '₹${i + 1}0,000',
              'locality': 'Thiruvananthapuram',
            },
          ),
        );
        expect(hugeSummary.length, lessThanOrEqualTo(1200));
        expect(hugeSummary, isNotEmpty);
      },
    );

    test(
      'truncateToolPayload preserves small payloads verbatim and clips '
      'oversized maps with _truncated: true',
      () {
        const smallPayload = <String, Object?>{
          'id': 'lst_1',
          'title': 'Royal Enfield Classic 350',
          'priceInr': 145000,
          'status': 'ACTIVE',
        };
        final smallResult =
            AssistantContextWindowManager.truncateToolPayload(smallPayload);
        expect(identical(smallResult, smallPayload), isTrue);

        final oversizedPayload = <String, Object?>{
          'id': 'lst_big',
          'status': 'OK',
          'count': 50,
          'title': 'Bulk listing search results',
          'description': 'D' * 1500,
          'items': List<Map<String, Object?>>.generate(
            40,
            (i) => <String, Object?>{
              'id': 'item_$i',
              'title': 'Listing item $i with lots of details',
              'description': 'Detailed description text ' * 12,
              'priceInr': 10000 + i * 500,
            },
          ),
        };

        final clipped = AssistantContextWindowManager.truncateToolPayload(
          oversizedPayload,
          maxChars: 1200,
        );
        expect(clipped, isA<Map<String, Object?>>());
        final clippedMap = clipped! as Map<String, Object?>;
        expect(clippedMap['_truncated'], isTrue);
        expect(clippedMap['_originalChars'], greaterThan(1200));
        expect(clippedMap['id'], 'lst_big');
        expect(clippedMap['status'], 'OK');
        expect(clippedMap['count'], 50);
        expect(jsonEncode(clippedMap).length, lessThanOrEqualTo(1200));
      },
    );
  });

  group('ByoAiService native multi-turn wire format', () {
    late _InMemorySecureStorage secureStorage;
    late SharedPreferences prefs;

    setUp(() async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      prefs = await SharedPreferences.getInstance();
      secureStorage = _InMemorySecureStorage();
    });

    test(
      'OpenAI generateChatReply sends native multi-turn messages array '
      '(system, user, assistant, user)',
      () async {
        final adapter = _CapturingHttpClientAdapter(
          (_) => <String, Object?>{
            'choices': <Map<String, Object?>>[
              <String, Object?>{
                'message': <String, Object?>{
                  'role': 'assistant',
                  'content': 'The second option in Edappally is better value.',
                },
              },
            ],
          },
        );
        final dio = Dio()..httpClientAdapter = adapter;
        final service = ByoAiService(
          dio: dio,
          secureStorage: secureStorage,
          prefs: prefs,
        );

        await service.saveConfigAndKey(
          const ByoAiConfig(
            enabled: true,
            provider: ByoAiProvider.openai,
            model: 'gpt-4o-mini',
            baseUrl: 'https://api.openai.com',
          ),
          apiKey: 'sk-test-openai-1234',
        );

        final reply = await service.generateChatReply(
          systemPrompt: 'You are Sell-Ox Assistant.',
          history: const <ByoChatMessage>[
            (role: 'user', content: 'Show me bikes under 1 lakh in Kochi'),
            (
              role: 'assistant',
              content: 'I found a 2021 FZ-S and a 2020 Pulsar NS200.',
            ),
          ],
          message: 'Which one is better value?',
        );

        expect(reply, 'The second option in Edappally is better value.');
        expect(adapter.capturedRequests, hasLength(1));

        final req = adapter.capturedRequests.single;
        expect(req.uri.toString(), 'https://api.openai.com/v1/chat/completions');
        expect(req.headers['Authorization'], 'Bearer sk-test-openai-1234');

        final body = req.data as Map<String, Object?>;
        expect(body['model'], 'gpt-4o-mini');
        final messages = body['messages'] as List<Object?>;
        expect(messages, hasLength(4));

        expect(
          messages[0],
          <String, String>{
            'role': 'system',
            'content': 'You are Sell-Ox Assistant.',
          },
        );
        expect(
          messages[1],
          <String, String>{
            'role': 'user',
            'content': 'Show me bikes under 1 lakh in Kochi',
          },
        );
        expect(
          messages[2],
          <String, String>{
            'role': 'assistant',
            'content': 'I found a 2021 FZ-S and a 2020 Pulsar NS200.',
          },
        );
        expect(
          messages[3],
          <String, String>{
            'role': 'user',
            'content': 'Which one is better value?',
          },
        );
      },
    );

    test(
      'Anthropic generateChatReply sends native system prompt + alternating '
      'messages array',
      () async {
        final adapter = _CapturingHttpClientAdapter(
          (_) => <String, Object?>{
            'content': <Map<String, Object?>>[
              <String, Object?>{
                'type': 'text',
                'text': 'I recommend offering ₹55,000.',
              },
            ],
          },
        );
        final dio = Dio()..httpClientAdapter = adapter;
        final service = ByoAiService(
          dio: dio,
          secureStorage: secureStorage,
          prefs: prefs,
        );

        await service.saveConfigAndKey(
          const ByoAiConfig(
            enabled: true,
            provider: ByoAiProvider.anthropic,
            model: 'claude-3-5-haiku-latest',
            baseUrl: 'https://api.anthropic.com',
          ),
          apiKey: 'sk-ant-test-5678',
        );

        final reply = await service.generateChatReply(
          systemPrompt: 'You are Sell-Ox Assistant.',
          history: const <ByoChatMessage>[
            // Leading assistant turn should be dropped for Anthropic compliance.
            (role: 'assistant', content: 'Welcome!'),
            (role: 'user', content: 'Check MacBook Air M2 at ₹60,000.'),
            // Consecutive user turns should be merged to preserve alternation.
            (role: 'user', content: 'It has 92% battery health.'),
            (role: 'assistant', content: 'Fair market value is around ₹57,000.'),
          ],
          message: 'What offer should I send?',
        );

        expect(reply, 'I recommend offering ₹55,000.');
        expect(adapter.capturedRequests, hasLength(1));

        final req = adapter.capturedRequests.single;
        expect(req.uri.toString(), 'https://api.anthropic.com/v1/messages');
        expect(req.headers['x-api-key'], 'sk-ant-test-5678');
        expect(req.headers['anthropic-version'], '2023-06-01');

        final body = req.data as Map<String, Object?>;
        expect(body['model'], 'claude-3-5-haiku-latest');
        expect(body['system'], 'You are Sell-Ox Assistant.');

        final messages = body['messages'] as List<Object?>;
        expect(messages, hasLength(3));
        expect(
          messages[0],
          <String, String>{
            'role': 'user',
            'content':
                'Check MacBook Air M2 at ₹60,000.\n\nIt has 92% battery health.',
          },
        );
        expect(
          messages[1],
          <String, String>{
            'role': 'assistant',
            'content': 'Fair market value is around ₹57,000.',
          },
        );
        expect(
          messages[2],
          <String, String>{
            'role': 'user',
            'content': 'What offer should I send?',
          },
        );

        // Verify strict role alternation starting with user.
        for (var i = 0; i < messages.length; i++) {
          final m = messages[i]! as Map<String, Object?>;
          expect(m['role'], i.isEven ? 'user' : 'assistant');
        }
      },
    );
  });
}
