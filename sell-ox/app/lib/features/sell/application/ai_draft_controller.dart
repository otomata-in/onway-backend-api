import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

/// Result returned when polling an AI photo draft job.
class AiDraftPollResult {
  const AiDraftPollResult({
    required this.isComplete,
    this.suggestions = const <String, AiDraftFieldSuggestion>{},
    this.errorMessage,
  });

  final bool isComplete;
  final Map<String, AiDraftFieldSuggestion> suggestions;
  final String? errorMessage;
}

/// Abstract gateway for AI Photo Draft Auto-Fill (`POST /v1/ai/listing-draft`, `GET /v1/ai/jobs/:id`).
abstract class AiDraftDataSource {
  Future<String> createDraftJob({
    required List<String> mediaIds,
    String? modeKey,
  });

  Future<AiDraftPollResult> pollDraftJob(String jobId);
}

/// Controller driving `"Auto-fill with AI"`, polling, confidence chips,
/// and manual fallback on timeout/error (`P2-APP-04`).
class AiDraftController extends StateNotifier<AiDraftState> {
  AiDraftController({
    required AiDraftDataSource dataSource,
    this.pollInterval = const Duration(milliseconds: 900),
    this.maxPolls = 10,
  })  : _dataSource = dataSource,
        super(const AiDraftState());

  final AiDraftDataSource _dataSource;
  final Duration pollInterval;
  final int maxPolls;

  bool _cancelled = false;

  Future<void> requestAutoFill({
    required List<String> mediaIds,
    String? modeKey,
  }) async {
    if (mediaIds.isEmpty) {
      state = state.copyWith(
        status: AiDraftStatus.error,
        errorMessage: 'Add at least 1 photo before using AI auto-fill.',
      );
      return;
    }

    _cancelled = false;
    state = const AiDraftState(status: AiDraftStatus.submitting);

    try {
      final jobId = await _dataSource.createDraftJob(
        mediaIds: mediaIds,
        modeKey: modeKey,
      );
      if (_cancelled) return;

      state = state.copyWith(
        status: AiDraftStatus.polling,
        jobId: jobId,
        pollAttempts: 0,
        clearError: true,
      );

      for (var attempt = 1; attempt <= maxPolls; attempt++) {
        if (_cancelled) return;
        state = state.copyWith(pollAttempts: attempt);

        final result = await _dataSource.pollDraftJob(jobId);
        if (_cancelled) return;

        if (result.errorMessage != null && result.errorMessage!.isNotEmpty) {
          state = state.copyWith(
            status: AiDraftStatus.error,
            errorMessage: result.errorMessage,
          );
          return;
        }

        if (result.isComplete) {
          state = state.copyWith(
            status: AiDraftStatus.completed,
            suggestions: Map<String, AiDraftFieldSuggestion>.unmodifiable(
              result.suggestions,
            ),
            clearError: true,
          );
          return;
        }

        if (attempt < maxPolls && pollInterval > Duration.zero) {
          await Future<void>.delayed(pollInterval);
        }
      }

      state = state.copyWith(
        status: AiDraftStatus.timeout,
        errorMessage: 'AI auto-fill timed out. You can continue manually.',
      );
    } on Object catch (err) {
      if (_cancelled) return;
      state = state.copyWith(
        status: AiDraftStatus.error,
        errorMessage: err.toString(),
      );
    }
  }

  /// Marks a suggested field as accepted.
  void markAccepted(String fieldKey) {
    final existing = state.suggestions[fieldKey];
    if (existing == null) return;
    final updated = Map<String, AiDraftFieldSuggestion>.from(state.suggestions)
      ..[fieldKey] = existing.copyWith(accepted: true);
    state = state.copyWith(
      suggestions: Map<String, AiDraftFieldSuggestion>.unmodifiable(updated),
    );
  }

  /// Marks all suggestions as accepted.
  void markAllAccepted() {
    if (state.suggestions.isEmpty) return;
    final updated = <String, AiDraftFieldSuggestion>{
      for (final entry in state.suggestions.entries)
        entry.key: entry.value.copyWith(accepted: true),
    };
    state = state.copyWith(
      suggestions: Map<String, AiDraftFieldSuggestion>.unmodifiable(updated),
    );
  }

  /// Switches back to idle manual entry mode and cancels active polling.
  void continueManually() {
    _cancelled = true;
    state = const AiDraftState(status: AiDraftStatus.idle);
  }

  @override
  void dispose() {
    _cancelled = true;
    super.dispose();
  }
}

/// Default no-op data source until wired to `Dio` in the host screen.
class _UnconfiguredAiDraftDataSource implements AiDraftDataSource {
  const _UnconfiguredAiDraftDataSource();

  @override
  Future<String> createDraftJob({
    required List<String> mediaIds,
    String? modeKey,
  }) {
    throw StateError('AiDraftDataSource is not configured.');
  }

  @override
  Future<AiDraftPollResult> pollDraftJob(String jobId) {
    throw StateError('AiDraftDataSource is not configured.');
  }
}

final aiDraftDataSourceProvider = Provider<AiDraftDataSource>(
  (ref) => const _UnconfiguredAiDraftDataSource(),
);

final aiDraftControllerProvider =
    StateNotifierProvider.autoDispose<AiDraftController, AiDraftState>(
  (ref) => AiDraftController(
    dataSource: ref.watch(aiDraftDataSourceProvider),
  ),
);

