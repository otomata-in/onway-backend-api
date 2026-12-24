import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/features/assistant/application/assistant_rag_grounder.dart';
import 'package:sellox/features/assistant/data/assistant_repository.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

/// Overridable repository provider for widget/unit tests.
final assistantRepositoryProvider = Provider<AssistantRepository>((ref) {
  return DioAssistantRepository(ref.watch(apiDioProvider));
});

/// Controller managing the In-App AI Assistant transcript and SSE stream.
class AssistantController extends Notifier<AssistantState> {
  StreamSubscription<AssistantSseEvent>? _subscription;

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

    // If the user connected their own AI key (e.g. Gemini) on-device, run live
    // Sell-Ox RAG grounding (GPS + user info + /v1/search) and call the user's
    // provider directly from this device with zero Sell-Ox AI cost.
    final byoConfig = await ref.read(byoAiConfigProvider.future);
    if (byoConfig.isConnected) {
      final toolCallId = 'rag_${now.microsecondsSinceEpoch}';
      try {
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantToolCallEvent(
            callId: toolCallId,
            tool: 'search_listings',
            status: AssistantToolCallStatus.started,
            summary: 'Checking live listings near you',
          ),
        );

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
