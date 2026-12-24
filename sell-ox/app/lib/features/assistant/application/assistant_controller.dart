import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/features/assistant/application/assistant_rag_grounder.dart';
import 'package:sellox/features/assistant/application/assistant_tool_executor.dart';
import 'package:sellox/features/assistant/data/assistant_repository.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/deals/application/deals_inbox_controller.dart';
import 'package:sellox/features/deals/application/focus_deals_provider.dart';

/// Overridable repository provider for widget/unit tests.
final assistantRepositoryProvider = Provider<AssistantRepository>((ref) {
  return DioAssistantRepository(ref.watch(apiDioProvider));
});

/// Controller managing the In-App AI Assistant transcript and SSE stream.
class AssistantController extends Notifier<AssistantState> {
  StreamSubscription<AssistantSseEvent>? _subscription;
  final Map<
      String,
      ({
        String kind,
        String targetId,
        String title,
        String message,
        int? amountInr,
      })> _pendingLocalHitl = <String,
      ({
        String kind,
        String targetId,
        String title,
        String message,
        int? amountInr,
      })>{};

  @override
  AssistantState build() {
    ref.onDispose(() {
      unawaited(_subscription?.cancel());
      _subscription = null;
    });
    return const AssistantState();
  }

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);

  void configureContext({
    String? modeKey,
    String? localeCode,
    String? localityLabel,
    double? latitude,
    double? longitude,
    String? scopedListingId,
    String? scopedListingTitle,
  }) {
    state = state.copyWith(
      modeKey: modeKey ?? state.modeKey,
      localeCode: localeCode ?? state.localeCode,
      localityLabel: localityLabel ?? state.localityLabel,
      latitude: latitude ?? state.latitude,
      longitude: longitude ?? state.longitude,
      scopedListingId: scopedListingId ?? state.scopedListingId,
      scopedListingTitle: scopedListingTitle ?? state.scopedListingTitle,
    );
  }

  void clearListingScope() {
    state = state.copyWith(
      scopedListingId: null,
      scopedListingTitle: null,
    );
  }

  /// Directly applies a single SSE event through [AssistantStateReducer].
  void applyEvent(AssistantSseEvent event) {
    state = AssistantStateReducer.applyEvent(state, event);
  }

  Future<void> sendMessage(String rawText) async {
    final text = rawText.trim();
    if (text.isEmpty || state.isStreaming) return;

    await _subscription?.cancel();
    _subscription = null;

    final now = DateTime.now().toUtc();
    final history = state.messages
        .where((m) => m.text.trim().isNotEmpty)
        .map(
          (m) => AssistantHistoryEntry(
            role: m.role == AssistantMessageRole.user ? 'user' : 'assistant',
            content: m.text.trim(),
          ),
        )
        .toList(growable: false);

    final userMsg = AssistantMessage(
      id: 'user_${now.microsecondsSinceEpoch}',
      role: AssistantMessageRole.user,
      text: text,
      createdAt: now,
    );
    final assistantPlaceholder = AssistantMessage(
      id: 'assistant_${now.microsecondsSinceEpoch + 1}',
      role: AssistantMessageRole.assistant,
      text: '',
      createdAt: now,
      isStreaming: true,
    );

    state = state.copyWith(
      messages: <AssistantMessage>[...state.messages, userMsg, assistantPlaceholder],
      isStreaming: true,
      errorMessage: null,
      errorRetryable: false,
    );

    // If the user connected their own AI key (e.g. Gemini) on-device:
    // - For Gemini: run multi-step Function Calling with the full Sell-Ox read
    //   API tool catalog (search_listings, get_listing, get_price_insight,
    //   get_price_history, get_similar_listings, compare_listings,
    //   get_categories, get_category_schema).
    // - For other providers: run single-shot RAG grounding + chat reply.
    final byoConfig = await ref.read(byoAiConfigProvider.future);
    if (byoConfig.isConnected) {
      final toolCallId = 'rag_${now.microsecondsSinceEpoch}';
      try {
        final liveCtx = await resolveAssistantLiveContext(
          ref,
          fallbackModeKey: state.modeKey,
          localeCode: state.localeCode,
          stateLat: state.latitude,
          stateLng: state.longitude,
          stateLocality: state.localityLabel,
        );

        if (liveCtx.localityLabel != null && liveCtx.localityLabel!.isNotEmpty) {
          state = state.copyWith(
            localityLabel: liveCtx.localityLabel,
            latitude: liveCtx.latitude,
            longitude: liveCtx.longitude,
          );
        }

        if (byoConfig.provider == ByoAiProvider.gemini) {
          final seenCardIds = <String>{};
          final toolExecutor = ref.read(assistantToolExecutorProvider);
          var callCounter = 0;

          final sysPrompt = <String>[
            'You are the Sell-Ox marketplace AI assistant for India.',
            'You have live Sell-Ox read API tools. ALWAYS call the appropriate tools to fetch real data before answering questions about listings, prices, categories, or comparisons.',
            'Strict rules:',
            '- ONLY quote prices, titles, refs, locations, and specs returned by tool calls. Never invent listings or prices.',
            '- You ALREADY HAVE the user\'s live location below — do NOT ask for their city or PIN code.',
            '- For category-specific queries (e.g. smartphones -> category: "gadgets.mobile", laptops -> "gadgets.laptop", plots -> "real_estate.land"), pass the category and omit generic words from q.',
            '- For state-wide (e.g. "across Kerala") or pan-India queries, omit lat/lng/radiusKm and fetch a higher limit (e.g. 20), then filter accurately by district/state.',
            '- Sort enum values MUST be lowercase: relevance, nearest, newest, price_asc, price_desc, best_value, most_saved.',
            '- Never return unrelated items if no listings match the user\'s request.',
            '',
            'LIVE USER CONTEXT:',
            '- User: ${liveCtx.userDisplayName ?? 'Guest'}${liveCtx.userVerified ? ' (Verified)' : ''}',
            '- Language: ${liveCtx.localeCode}',
            '- Active mode: ${liveCtx.modeKey}',
            if (liveCtx.latitude != null && liveCtx.longitude != null)
              '- Live GPS: ${liveCtx.localityLabel ?? 'Current Location'} (${liveCtx.latitude!.toStringAsFixed(4)}, ${liveCtx.longitude!.toStringAsFixed(4)})',
            '- Active radius: ${liveCtx.radiusKm} km',
            if (state.hasListingScope)
              '- Scoped listing: "${state.scopedListingTitle ?? state.scopedListingId}" (id: ${state.scopedListingId})',
          ].join('\n');

          final reply = await ref.read(byoAiServiceProvider).generateToolAwareReply(
                message: text,
                history: history
                    .map((h) => (role: h.role, content: h.content))
                    .toList(growable: false),
                systemPrompt: sysPrompt,
                functionDeclarations:
                    AssistantToolExecutor.geminiFunctionDeclarations,
                onToolCall: (name, args) async {
                  final cid = '${toolCallId}_${callCounter++}';
                  if (name == 'send_enquiry') {
                    final listingId = (args['listingId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? listingId).toString().trim();
                    final msg = (args['message'] ?? '').toString().trim();
                    if (listingId.isEmpty || msg.isEmpty) {
                      return <String, Object?>{
                        'error': 'listingId and message are required',
                      };
                    }
                    final actionId =
                        'local_enq_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'send_enquiry',
                      targetId: listingId,
                      title: listingTitle,
                      message: msg,
                      amountInr: null,
                    );
                    final digest =
                        '${listingId.hashCode.toRadixString(16)}${msg.hashCode.toRadixString(16)}';
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'send_enquiry',
                          summary: 'To: $listingTitle\n\n"$msg"',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note':
                          'A confirmation card is now shown to the user. Tell them to tap Approve on the card to send the enquiry. Do NOT say it was already sent.',
                    };
                  }
                  if (name == 'send_offer') {
                    final convId =
                        (args['conversationId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? convId).toString().trim();
                    final amountInr = (args['amountInr'] as num?)?.round() ?? 0;
                    final note = (args['note'] ?? '').toString().trim();
                    if (convId.isEmpty || amountInr <= 0) {
                      return <String, Object?>{
                        'error': 'conversationId and positive amountInr are required',
                      };
                    }
                    final actionId =
                        'local_off_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'send_offer',
                      targetId: convId,
                      title: listingTitle,
                      message: note,
                      amountInr: amountInr,
                    );
                    final digest =
                        '${convId.hashCode.toRadixString(16)}${amountInr.toRadixString(16)}';
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'send_offer',
                          summary:
                              'Offer ₹$amountInr for $listingTitle${note.isNotEmpty ? '\n\n"$note"' : ''}',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note':
                          'An approval card is now shown. Ask the user to tap Approve to submit the offer.',
                    };
                  }
                  if (name == 'analyze_deals') {
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.started,
                      ),
                    );
                    final myUserId = ref.read(authStateProvider).userOrNull?.id;
                    final focusIds = ref.read(focusDealsProvider);
                    final outIds = ref.read(outOfFocusDealsProvider);
                    final limit = ((args['limit'] as num?)?.toInt() ?? 20).clamp(1, 30);
                    final bucketFilter =
                        (args['bucket'] ?? 'all').toString().trim().toLowerCase();
                    final hasRepliedFilter =
                        args['hasReplied'] is bool ? args['hasReplied']! as bool : null;
                    final minMyMessages = (args['minMyMessages'] as num?)?.toInt();
                    final minAgeDays = (args['minAgeDays'] as num?)?.toInt();

                    final analyzed = await toolExecutor.fetchDealAnalytics(
                      myUserId: myUserId,
                      limit: limit,
                    );
                    final withBuckets = analyzed.map((d) {
                      final id = (d['conversationId'] ?? '').toString();
                      final bucket = focusIds.contains(id)
                          ? 'main_focus'
                          : (outIds.contains(id) ? 'out_of_focus' : 'normal');
                      return <String, Object?>{
                        ...d,
                        'bucket': bucket,
                        'isFocused': bucket == 'main_focus',
                        'isOutOfFocus': bucket == 'out_of_focus',
                      };
                    }).where((d) {
                      if (bucketFilter != 'all' && d['bucket'] != bucketFilter) {
                        return false;
                      }
                      if (hasRepliedFilter != null &&
                          d['hasCounterpartyReplied'] != hasRepliedFilter) {
                        return false;
                      }
                      if (minMyMessages != null &&
                          ((d['myMessageCount'] as int?) ?? 0) < minMyMessages) {
                        return false;
                      }
                      if (minAgeDays != null &&
                          ((d['chatAgeDays'] as int?) ?? 0) < minAgeDays) {
                        return false;
                      }
                      return true;
                    }).toList(growable: false);

                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: '${withBuckets.length} match(es) analyzed',
                      ),
                    );
                    return <String, Object?>{
                      'count': withBuckets.length,
                      'deals': withBuckets,
                    };
                  }
                  if (name == 'manage_deal_bucket') {
                    final rawIds = args['conversationIds'];
                    final ids = rawIds is List
                        ? rawIds
                            .map((e) => e.toString().trim())
                            .where((s) => s.isNotEmpty)
                            .toList(growable: false)
                        : const <String>[];
                    final bucket =
                        (args['bucket'] ?? 'normal').toString().trim().toLowerCase();
                    if (ids.isEmpty) {
                      return <String, Object?>{
                        'error': 'conversationIds must be non-empty',
                      };
                    }
                    final focusNotifier = ref.read(focusDealsProvider.notifier);
                    final outNotifier = ref.read(outOfFocusDealsProvider.notifier);
                    for (final id in ids) {
                      if (bucket == 'main_focus') {
                        await focusNotifier.setFocused(id, focused: true);
                      } else if (bucket == 'out_of_focus') {
                        await focusNotifier.setFocused(id, focused: false);
                        await outNotifier.setOutOfFocus(id, outOfFocus: true);
                      } else {
                        await focusNotifier.setFocused(id, focused: false);
                        await outNotifier.setOutOfFocus(id, outOfFocus: false);
                      }
                    }
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Moved ${ids.length} to $bucket',
                      ),
                    );
                    return <String, Object?>{
                      'status': 'OK',
                      'movedCount': ids.length,
                      'bucket': bucket,
                    };
                  }
                  if (name == 'manage_focus_deal') {
                    final convId =
                        (args['conversationId'] ?? '').toString().trim();
                    final title =
                        (args['listingTitle'] ?? 'Deal').toString().trim();
                    final action =
                        (args['action'] ?? 'pin').toString().trim().toLowerCase();
                    if (convId.isEmpty) {
                      return <String, Object?>{
                        'error': 'conversationId is required',
                      };
                    }
                    final focused = action != 'unpin';
                    await ref
                        .read(focusDealsProvider.notifier)
                        .setFocused(convId, focused: focused);
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: focused
                            ? 'Pinned to Main Focus'
                            : 'Removed from Main Focus',
                      ),
                    );
                    return <String, Object?>{
                      'status': 'OK',
                      'conversationId': convId,
                      'listingTitle': title,
                      'isFocused': focused,
                    };
                  }
                  state = AssistantStateReducer.applyEvent(
                    state,
                    AssistantToolCallEvent(
                      callId: cid,
                      tool: name,
                      status: AssistantToolCallStatus.started,
                    ),
                  );
                  final res = await toolExecutor.execute(name, args);
                  Map<String, Object?> finalPayload = res.payload;
                  if (name == 'list_deals' && finalPayload['deals'] is List) {
                    final focusIds = ref.read(focusDealsProvider);
                    final outIds = ref.read(outOfFocusDealsProvider);
                    final myUserId = ref.read(authStateProvider).userOrNull?.id;
                    var repliedCount = 0;
                    var awaitingReplyCount = 0;
                    final annotated = (finalPayload['deals']! as List<Object?>)
                        .whereType<Map<Object?, Object?>>()
                        .map((raw) {
                          final m = Map<String, Object?>.from(raw);
                          final id = (m['conversationId'] ?? '').toString();
                          final senderId =
                              m['lastMessageSenderId']?.toString() ?? '';
                          final hasReplied = senderId.isNotEmpty &&
                              myUserId != null &&
                              senderId != myUserId;
                          if (hasReplied) {
                            repliedCount++;
                          } else {
                            awaitingReplyCount++;
                          }
                          final isFocused = focusIds.contains(id);
                          final isOutOfFocus =
                              !isFocused && outIds.contains(id);
                          m['isFocused'] = isFocused;
                          m['isOutOfFocus'] = isOutOfFocus;
                          m['bucket'] = isFocused
                              ? 'main_focus'
                              : (isOutOfFocus ? 'out_of_focus' : 'normal');
                          m['hasCounterpartyReplied'] = hasReplied;
                          m['awaitingReply'] = !hasReplied;
                          return m;
                        })
                        .toList(growable: false);
                    finalPayload = <String, Object?>{
                      ...finalPayload,
                      'deals': annotated,
                      'focusedCount': focusIds.length,
                      'outOfFocusCount': outIds.length,
                      'repliedCount': repliedCount,
                      'awaitingReplyCount': awaitingReplyCount,
                    };
                  }
                  state = AssistantStateReducer.applyEvent(
                    state,
                    AssistantToolCallEvent(
                      callId: cid,
                      tool: name,
                      status: AssistantToolCallStatus.succeeded,
                      summary: res.summary,
                    ),
                  );
                  final freshCards = res.cards
                      .where((c) => seenCardIds.add(c.id))
                      .toList(growable: false);
                  if (freshCards.isNotEmpty) {
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantListingCardsEvent(listings: freshCards),
                    );
                  }
                  return finalPayload;
                },
              );

          state = AssistantStateReducer.applyEvent(
            state,
            AssistantTextDeltaEvent(delta: reply),
          );
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantDoneEvent(
              sessionId: state.sessionId ?? 'byo_${now.millisecondsSinceEpoch}',
              requestId: 'byo_${now.microsecondsSinceEpoch}',
              finishReason: 'stop',
            ),
          );
          return;
        }

        // Non-Gemini fallback: single-shot deterministic RAG grounding
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantToolCallEvent(
            callId: toolCallId,
            tool: 'search_listings',
            status: AssistantToolCallStatus.started,
            summary: 'Checking live listings near you',
          ),
        );

        final grounded = await ref.read(assistantRagGrounderProvider).ground(
              prompt: text,
              ctx: liveCtx,
              scopedListingId: state.scopedListingId,
              scopedListingTitle: state.scopedListingTitle,
            );

        state = AssistantStateReducer.applyEvent(
          state,
          AssistantToolCallEvent(
            callId: toolCallId,
            tool: 'search_listings',
            status: AssistantToolCallStatus.succeeded,
            summary: grounded.toolSummary,
          ),
        );

        if (grounded.cards.isNotEmpty) {
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantListingCardsEvent(
              listings: grounded.cards,
              querySummary: grounded.scopeDescription,
            ),
          );
        }

        final reply = await ref.read(byoAiServiceProvider).generateChatReply(
              message: text,
              history: history
                  .map((h) => (role: h.role, content: h.content))
                  .toList(growable: false),
              systemPrompt: grounded.systemPrompt,
            );
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantTextDeltaEvent(delta: reply),
        );
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantDoneEvent(
            sessionId: state.sessionId ?? 'byo_${now.millisecondsSinceEpoch}',
            requestId: 'byo_${now.microsecondsSinceEpoch}',
            finishReason: 'stop',
          ),
        );
      } on ByoAiException catch (e) {
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantToolCallEvent(
            callId: toolCallId,
            tool: 'search_listings',
            status: AssistantToolCallStatus.failed,
            summary: e.message,
          ),
        );
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantErrorEvent(
            code: 'BYO_AI_ERROR',
            message: e.message,
            retryable: true,
          ),
        );
      } on Object catch (e) {
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantErrorEvent(
            code: 'BYO_AI_ERROR',
            message: e.toString(),
            retryable: true,
          ),
        );
      }
      return;
    }

    final stream = _repo.streamChat(
      message: text,
      sessionId: state.sessionId,
      history: history.length > 20 ? history.sublist(history.length - 20) : history,
      localeCode: state.localeCode,
      modeKey: state.modeKey,
      latitude: state.latitude,
      longitude: state.longitude,
      listingId: state.scopedListingId,
    );

    final completer = Completer<void>();
    _subscription = stream.listen(
      (event) {
        state = AssistantStateReducer.applyEvent(state, event);
      },
      onError: (Object error) {
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantErrorEvent(
            code: 'INTERNAL_ERROR',
            message: error.toString(),
            retryable: true,
          ),
        );
        if (!completer.isCompleted) completer.complete();
      },
      onDone: () {
        if (state.isStreaming) {
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantDoneEvent(
              sessionId: state.sessionId ?? '',
              requestId: '',
              finishReason: 'stop',
            ),
          );
        }
        if (!completer.isCompleted) completer.complete();
      },
      cancelOnError: true,
    );

    await completer.future;
  }

  Future<void> cancelStream() async {
    await _subscription?.cancel();
    _subscription = null;
    if (state.isStreaming) {
      state = AssistantStateReducer.applyEvent(
        state,
        AssistantDoneEvent(
          sessionId: state.sessionId ?? '',
          requestId: '',
          finishReason: 'cancelled',
        ),
      );
    }
  }

  Future<void> resolveHitlAction({
    required String agentActionId,
    required bool approve,
    String? payloadDigest,
  }) async {
    final pendingLocal = _pendingLocalHitl[agentActionId];
    if (pendingLocal != null) {
      if (!approve) {
        _pendingLocalHitl.remove(agentActionId);
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.rejected,
        );
        return;
      }
      try {
        if (pendingLocal.kind == 'send_offer') {
          await ref.read(assistantToolExecutorProvider).sendOfferNow(
                conversationId: pendingLocal.targetId,
                amountInr: pendingLocal.amountInr ?? 0,
                note: pendingLocal.message,
              );
        } else {
          await ref.read(assistantToolExecutorProvider).sendEnquiryNow(
                listingId: pendingLocal.targetId,
                message: pendingLocal.message,
              );
        }
        _pendingLocalHitl.remove(agentActionId);
        // Keep the Deals tab immediately in sync after an approved AI action
        try {
          unawaited(ref.read(dealsInboxControllerProvider.notifier).refresh());
        } on Object {
          // Non-fatal if deals tab has not been mounted yet.
        }
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.approved,
        );
      } on AppFailure catch (e) {
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.failed,
          errorMessage: e.displayMessage,
        );
      } on Object catch (e) {
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.failed,
          errorMessage: e.toString(),
        );
      }
      return;
    }

    try {
      await _repo.decideHitlAction(
        agentActionId: agentActionId,
        approve: approve,
        payloadDigest: payloadDigest,
      );
      state = AssistantStateReducer.updateHitlStatus(
        state,
        agentActionId: agentActionId,
        status: approve
            ? AssistantHitlCardStatus.approved
            : AssistantHitlCardStatus.rejected,
      );
    } on AppFailure catch (e) {
      state = AssistantStateReducer.updateHitlStatus(
        state,
        agentActionId: agentActionId,
        status: AssistantHitlCardStatus.failed,
        errorMessage: e.displayMessage,
      );
    } on Object catch (e) {
      state = AssistantStateReducer.updateHitlStatus(
        state,
        agentActionId: agentActionId,
        status: AssistantHitlCardStatus.failed,
        errorMessage: e.toString(),
      );
    }
  }
}

final assistantControllerProvider =
    NotifierProvider<AssistantController, AssistantState>(
  AssistantController.new,
);
