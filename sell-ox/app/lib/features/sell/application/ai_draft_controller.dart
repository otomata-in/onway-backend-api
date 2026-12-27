import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/app_failure.dart';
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
    ByoAiService? byoAiService,
    this.pollInterval = const Duration(milliseconds: 900),
    this.maxPolls = 10,
  })  : _dataSource = dataSource,
        _byoAiService = byoAiService,
        super(const AiDraftState());

  static final RegExp _uuidPattern = RegExp(
    r'^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$',
  );

  final AiDraftDataSource _dataSource;
  final ByoAiService? _byoAiService;
  final Duration pollInterval;
  final int maxPolls;

  bool _cancelled = false;

  /// Filters out non-UUID local asset IDs (e.g. `asset_<uuid>`) so the backend
  /// `/v1/ai/listing-draft` validator never receives an invalid UUID.
  static List<String> filterValidServerMediaIds(Iterable<String> mediaIds) {
    return mediaIds
        .map((id) => id.trim())
        .where((id) => _uuidPattern.hasMatch(id))
        .toList(growable: false);
  }

  /// Parses JSON returned by a BYO-AI vision model into structured suggestions.
  static Map<String, AiDraftFieldSuggestion> parseByoVisionJson(String rawText) {
    var cleaned = rawText.trim();
    if (cleaned.startsWith('```')) {
      cleaned = cleaned
          .replaceFirst(RegExp(r'^```(?:json)?\s*', caseSensitive: false), '')
          .replaceFirst(RegExp(r'\s*```$'), '')
          .trim();
    }
    final start = cleaned.indexOf('{');
    final end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      cleaned = cleaned.substring(start, end + 1);
    }
    final decoded = jsonDecode(cleaned);
    if (decoded is! Map<Object?, Object?>) {
      return const <String, AiDraftFieldSuggestion>{};
    }
    final sMap = Map<String, Object?>.from(decoded);
    final confMap = sMap['confidenceMap'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(
            sMap['confidenceMap']! as Map<Object?, Object?>,
          )
        : const <String, Object?>{};
    double confFor(String key, double fallback) =>
        ((confMap[key] as num?)?.toDouble() ?? fallback).clamp(0.1, 0.99);

    final suggestions = <String, AiDraftFieldSuggestion>{};

    final title = sMap['title']?.toString().trim();
    if (title != null && title.isNotEmpty) {
      suggestions['title'] = AiDraftFieldSuggestion(
        fieldKey: 'title',
        value: title,
        confidence: confFor('title', 0.90),
      );
    }

    final description = sMap['description']?.toString().trim();
    if (description != null && description.isNotEmpty) {
      suggestions['description'] = AiDraftFieldSuggestion(
        fieldKey: 'description',
        value: description,
        confidence: confFor('description', 0.85),
      );
    }

    final categoryKey = sMap['categoryKey']?.toString().trim();
    if (categoryKey != null && categoryKey.contains('.')) {
      suggestions['categoryKey'] = AiDraftFieldSuggestion(
        fieldKey: 'categoryKey',
        value: categoryKey,
        confidence: confFor('categoryKey', 0.86),
      );
    }

    final rawPrice = sMap['suggestedPriceInr'] ?? sMap['priceInr'];
    final price = rawPrice is num
        ? rawPrice.round()
        : int.tryParse(
            rawPrice?.toString().replaceAll(RegExp(r'[^0-9]'), '') ?? '',
          );
    if (price != null && price > 0) {
      suggestions['priceInr'] = AiDraftFieldSuggestion(
        fieldKey: 'priceInr',
        value: price,
        confidence: confFor('suggestedPriceInr', 0.78),
      );
    }

    return suggestions;
  }

  static String friendlyErrorMessage(Object err) {
    if (err is ByoAiException) {
      return err.message;
    }
    if (err is DioException) {
      final failure = AppFailure.fromDioException(err);
      if (failure.displayMessage.trim().isNotEmpty) {
        return failure.displayMessage;
      }
      return 'Could not complete AI auto-fill. Please retry or continue manually.';
    }
    if (err is FormatException) {
      return 'AI returned an unreadable response. Please retry or continue manually.';
    }
    return 'AI auto-fill could not complete right now. You can retry or continue manually.';
  }

  Future<void> requestAutoFill({
    required List<String> mediaIds,
    List<({Uint8List bytes, String mimeType})> photos =
        const <({Uint8List bytes, String mimeType})>[],
    String? modeKey,
  }) async {
    final validServerIds = filterValidServerMediaIds(mediaIds);
    if (photos.isEmpty && validServerIds.isEmpty) {
      state = state.copyWith(
        status: AiDraftStatus.error,
        errorMessage: mediaIds.isNotEmpty
            ? 'Photos are still uploading. Please wait a moment and tap Retry.'
            : 'Add at least 1 photo before using AI auto-fill.',
      );
      return;
    }

    _cancelled = false;
    state = const AiDraftState(status: AiDraftStatus.submitting);

    try {
      // Prefer on-device BYO-AI vision directly on the seller's photos when
      // configured: zero mock responses, instant analysis, no server UUID wait.
      final byo = _byoAiService;
      if (byo != null && photos.isNotEmpty) {
        final cfg = await byo.loadConfig();
        if (_cancelled) return;
        if (cfg.isConnected) {
          final modeLine = (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
              ? 'Marketplace mode hint: $modeKey.'
              : 'Marketplace mode: general classifieds in India.';
          final rawJson = await byo.generateJsonFromImages(
            systemPrompt:
                'You are Sell-Ox AI, an Indian marketplace listing assistant. '
                'Inspect the attached listing photos carefully and return ONLY a '
                'single valid JSON object with keys: '
                '"title" (concise, natural Indian marketplace title, max 80 chars), '
                '"description" (helpful 2-3 sentence honest description of what is visible), '
                '"suggestedPriceInr" (realistic integer INR estimate or null if unsure), '
                '"confidenceMap" (object with 0..1 floats for title, description, suggestedPriceInr). '
                'Do not invent specifications that are not visible in the photos.',
            userPrompt:
                '$modeLine Analyze these photo(s) and generate the listing draft JSON.',
            images: photos,
          );
          if (_cancelled) return;
          final suggestions = parseByoVisionJson(rawJson);
          if (suggestions.isEmpty) {
            state = state.copyWith(
              status: AiDraftStatus.error,
              errorMessage:
                  'AI could not extract listing details from these photos. Try another photo or continue manually.',
            );
            return;
          }
          state = state.copyWith(
            status: AiDraftStatus.completed,
            suggestions: Map<String, AiDraftFieldSuggestion>.unmodifiable(
              suggestions,
            ),
            clearError: true,
          );
          return;
        }
      }

      if (validServerIds.isEmpty) {
        state = state.copyWith(
          status: AiDraftStatus.error,
          errorMessage:
              'Photos are still uploading. Please wait a moment and tap Retry.',
        );
        return;
      }

      final jobId = await _dataSource.createDraftJob(
        mediaIds: validServerIds,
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
        errorMessage: friendlyErrorMessage(err),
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
    byoAiService: ref.watch(byoAiServiceProvider),
  ),
);

