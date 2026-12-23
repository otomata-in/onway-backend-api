import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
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

/// Concrete `Dio` data source hitting `POST /v1/ai/listing-draft` and
/// `GET /v1/ai/jobs/:id` (`P2-APP-04`).
class DioAiDraftDataSource implements AiDraftDataSource {
  const DioAiDraftDataSource(this._dio);

  final Dio _dio;

  @override
  Future<String> createDraftJob({
    required List<String> mediaIds,
    String? modeKey,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.aiListingDraft,
      data: <String, Object?>{
        'mediaIds': mediaIds,
        if (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
          'modeKeyHint': modeKey,
      },
    );
    final map = _unwrap(response.data);
    final jobId = (map['jobId'] ?? map['id'] ?? '').toString();
    if (jobId.isEmpty) {
      throw const FormatException('Missing AI draft job ID.');
    }
    return jobId;
  }

  @override
  Future<AiDraftPollResult> pollDraftJob(String jobId) async {
    final response = await _dio.get<Object?>(Endpoints.aiJob(jobId));
    final map = _unwrap(response.data);
    final status = (map['status'] ?? '').toString().toUpperCase();
    if (status == 'FAILED' || status == 'ERROR') {
      return AiDraftPollResult(
        isComplete: false,
        errorMessage:
            (map['errorMessage'] ?? 'AI draft analysis failed.').toString(),
      );
    }
    if (status != 'COMPLETED' && status != 'SUCCEEDED' && status != 'DONE') {
      return const AiDraftPollResult(isComplete: false);
    }

    final suggestions = <String, AiDraftFieldSuggestion>{};
    final rawSuggestion = map['suggestion'] ?? map['suggestions'];
    if (rawSuggestion is Map<Object?, Object?>) {
      final sMap = Map<String, Object?>.from(rawSuggestion);
      final confMap = sMap['confidenceMap'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(
              sMap['confidenceMap']! as Map<Object?, Object?>,
            )
          : const <String, Object?>{};
      double confFor(String key, [double fallback = 0.85]) =>
          (confMap[key] as num?)?.toDouble() ?? fallback;

      final titleObj = sMap['title'];
      if (titleObj is Map<Object?, Object?> && titleObj['en'] != null) {
        suggestions['title'] = AiDraftFieldSuggestion(
          fieldKey: 'title',
          value: titleObj['en'].toString(),
          confidence: confFor('title', 0.90),
        );
      } else if (titleObj is String && titleObj.trim().isNotEmpty) {
        suggestions['title'] = AiDraftFieldSuggestion(
          fieldKey: 'title',
          value: titleObj.trim(),
          confidence: confFor('title', 0.90),
        );
      }

      final descObj = sMap['description'];
      if (descObj is Map<Object?, Object?> && descObj['en'] != null) {
        suggestions['description'] = AiDraftFieldSuggestion(
          fieldKey: 'description',
          value: descObj['en'].toString(),
          confidence: confFor('description', 0.84),
        );
      } else if (descObj is String && descObj.trim().isNotEmpty) {
        suggestions['description'] = AiDraftFieldSuggestion(
          fieldKey: 'description',
          value: descObj.trim(),
          confidence: confFor('description', 0.84),
        );
      }

      final cat = sMap['categoryKey']?.toString();
      if (cat != null && cat.isNotEmpty) {
        suggestions['categoryKey'] = AiDraftFieldSuggestion(
          fieldKey: 'categoryKey',
          value: cat,
          confidence: confFor('categoryKey', 0.88),
        );
      }

      final price =
          ((sMap['suggestedPriceInr'] ?? sMap['priceInr']) as num?)?.toInt();
      if (price != null && price > 0) {
        suggestions['priceInr'] = AiDraftFieldSuggestion(
          fieldKey: 'priceInr',
          value: price,
          confidence: confFor('suggestedPriceInr', 0.78),
        );
      }
    }

    return AiDraftPollResult(
      isComplete: true,
      suggestions: suggestions,
    );
  }

  static Map<String, Object?> _unwrap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, Object?>.from(data);
      }
      return map;
    }
    return const <String, Object?>{};
  }
}

final aiDraftDataSourceProvider = Provider<AiDraftDataSource>(
  (ref) => DioAiDraftDataSource(ref.watch(apiDioProvider)),
);

final aiDraftControllerProvider =
    StateNotifierProvider.autoDispose<AiDraftController, AiDraftState>(
  (ref) => AiDraftController(
    dataSource: ref.watch(aiDraftDataSourceProvider),
  ),
);

