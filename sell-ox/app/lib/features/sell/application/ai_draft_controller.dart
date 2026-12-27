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

  /// All 67 canonical category keys across all 10 marketplace modes, used as
  /// the fallback catalog when live categories have not been passed in.
  static const List<String> fallbackCategoryKeys = <String>[
    'real_estate.land',
    'real_estate.house',
    'real_estate.apartment',
    'real_estate.villa',
    'real_estate.commercial_space',
    'real_estate.pg_hostel',
    'motors.car',
    'motors.bike',
    'motors.scooter',
    'motors.commercial_vehicle',
    'motors.bicycle',
    'motors.spare_parts',
    'gadgets.mobile',
    'gadgets.tablet',
    'gadgets.laptop',
    'gadgets.camera',
    'gadgets.smartwatch',
    'gadgets.audio',
    'gadgets.gaming',
    'gadgets.accessories',
    'appliances.refrigerator',
    'appliances.washing_machine',
    'appliances.air_conditioner',
    'appliances.television',
    'appliances.microwave',
    'appliances.water_purifier',
    'appliances.kitchen',
    'appliances.other',
    'furniture.sofa',
    'furniture.bed',
    'furniture.wardrobe',
    'furniture.dining',
    'furniture.table_chair',
    'furniture.office',
    'furniture.decor',
    'furniture.other',
    'fashion.mens',
    'fashion.womens',
    'fashion.kids',
    'fashion.footwear',
    'fashion.watches',
    'fashion.bags_accessories',
    'fashion.ethnic_bridal',
    'commercial.restaurant_kitchen',
    'commercial.office_pos',
    'commercial.machinery',
    'commercial.agricultural',
    'commercial.medical_clinic',
    'commercial.wholesale_lot',
    'hobbies.books',
    'hobbies.musical_instruments',
    'hobbies.sports_fitness',
    'hobbies.art_collectibles',
    'hobbies.board_games',
    'hobbies.cycles_outdoor',
    'pets.dogs',
    'pets.cats',
    'pets.fish_aquarium',
    'pets.birds_legal',
    'pets.food_accessories',
    'pets.adoption',
    'free.household',
    'free.books_study',
    'free.electronics',
    'free.furniture',
    'free.kids_baby',
    'free.moving_out',
  ];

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

  /// Parses JSON returned by a BYO-AI vision/text model into structured suggestions
  /// covering all 10 marketplace modes, pricing, condition, and category attributes.
  static Map<String, AiDraftFieldSuggestion> parseByoVisionJson(
    String rawText, {
    Set<String>? allowedCategoryKeys,
  }) {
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

    final categoryKey = sMap['categoryKey']?.toString().trim();
    if (categoryKey != null &&
        categoryKey.contains('.') &&
        (allowedCategoryKeys == null ||
            allowedCategoryKeys.isEmpty ||
            allowedCategoryKeys.contains(categoryKey))) {
      suggestions['categoryKey'] = AiDraftFieldSuggestion(
        fieldKey: 'categoryKey',
        value: categoryKey,
        confidence: confFor('categoryKey', 0.90),
      );
    }

    final listingType = sMap['listingType']?.toString().trim().toUpperCase();
    if (listingType != null &&
        (listingType == 'SALE' ||
            listingType == 'RENT' ||
            listingType == 'GIVEAWAY')) {
      suggestions['listingType'] = AiDraftFieldSuggestion(
        fieldKey: 'listingType',
        value: listingType,
        confidence: confFor('listingType', 0.92),
      );
    }

    final condition = sMap['condition']?.toString().trim().toUpperCase();
    const validConditions = <String>{
      'NEW',
      'LIKE_NEW',
      'GOOD',
      'FAIR',
      'FOR_PARTS',
    };
    if (condition != null && validConditions.contains(condition)) {
      suggestions['condition'] = AiDraftFieldSuggestion(
        fieldKey: 'condition',
        value: condition,
        confidence: confFor('condition', 0.85),
      );
    }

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
        confidence: confFor('description', 0.86),
      );
    }

    int? parseIntInr(Object? raw) {
      if (raw == null) return null;
      if (raw is num) return raw.round();
      return int.tryParse(raw.toString().replaceAll(RegExp(r'[^0-9]'), ''));
    }

    final price = parseIntInr(sMap['suggestedPriceInr'] ?? sMap['priceInr']);
    final isFreeCategory = categoryKey != null &&
        (categoryKey.toLowerCase() == 'free' ||
            categoryKey.toLowerCase().startsWith('free.'));
    final isGiveawayOrFree = listingType == 'GIVEAWAY' || isFreeCategory;
    if (price != null && (price > 0 || (price == 0 && isGiveawayOrFree))) {
      suggestions['priceInr'] = AiDraftFieldSuggestion(
        fieldKey: 'priceInr',
        value: price,
        confidence: confFor('suggestedPriceInr', 0.84),
      );
    }

    final perUnitPrice = parseIntInr(sMap['pricePerUnitInr']);
    if (perUnitPrice != null && perUnitPrice > 0) {
      suggestions['price_per_unit_inr'] = AiDraftFieldSuggestion(
        fieldKey: 'price_per_unit_inr',
        value: perUnitPrice,
        confidence: confFor('pricePerUnitInr', 0.86),
      );
    }

    final rawAttrs = sMap['attributes'];
    if (rawAttrs is Map<Object?, Object?>) {
      for (final entry in rawAttrs.entries) {
        final attrKey = entry.key?.toString().trim() ?? '';
        final attrVal = entry.value;
        if (attrKey.isEmpty ||
            attrKey == 'area_sqft_normalized' ||
            attrKey == 'external_video_url' ||
            attrKey == 'youtube_video_url' ||
            attrVal == null) {
          continue;
        }
        if (attrVal is String && attrVal.trim().isEmpty) {
          continue;
        }
        suggestions[attrKey] = AiDraftFieldSuggestion(
          fieldKey: attrKey,
          value: attrVal is String ? attrVal.trim() : attrVal,
          confidence: confFor(attrKey, 0.82),
        );
      }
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
    String? userPrompt,
    String? modeKey,
    List<String> availableCategories = const <String>[],
    List<String> activeCategoryFields = const <String>[],
  }) async {
    final trimmedPrompt = userPrompt?.trim() ?? '';
    final validServerIds = filterValidServerMediaIds(mediaIds);
    if (photos.isEmpty && validServerIds.isEmpty && trimmedPrompt.isEmpty) {
      state = state.copyWith(
        status: AiDraftStatus.error,
        errorMessage: mediaIds.isNotEmpty
            ? 'Photos are still uploading. Please wait a moment and tap Retry.'
            : 'Add at least 1 photo or enter quick details before using AI auto-fill.',
      );
      return;
    }

    _cancelled = false;
    state = const AiDraftState(status: AiDraftStatus.submitting);

    try {
      // Prefer on-device BYO-AI directly on the seller's photos + prompt when
      // configured: zero mock responses, supports all 10 modes & 67 categories.
      final byo = _byoAiService;
      if (byo != null && (photos.isNotEmpty || trimmedPrompt.isNotEmpty)) {
        final cfg = await byo.loadConfig();
        if (_cancelled) return;
        if (cfg.isConnected) {
          final allowedCats = availableCategories.toSet();
          final catListText = availableCategories.isNotEmpty
              ? availableCategories.join(', ')
              : fallbackCategoryKeys.join(', ');
          final schemaLine = activeCategoryFields.isNotEmpty
              ? 'Active category attribute keys: ${activeCategoryFields.join(', ')}.'
              : '';
          final modeLine =
              (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
                  ? 'Current mode hint: $modeKey (override if photos/prompt clearly belong to another category).'
                  : 'Select the best matching category from the catalog.';
          final noteLine = trimmedPrompt.isNotEmpty
              ? 'Seller notes/prompt: "$trimmedPrompt"'
              : 'No text notes provided; rely on the attached photo(s).';

          final systemPrompt =
              'You are Sell-Ox AI, an Indian marketplace listing assistant supporting ALL categories '
              '(Real Estate, Motors, Mobiles & Gadgets, Home Appliances, Furniture, Fashion, Commercial, Hobbies, Pets, Free). '
              'Analyze the attached photo(s) and seller notes and return ONLY a single valid JSON object with keys:\n'
              '- "categoryKey": exact string from [$catListText]\n'
              '- "listingType": "SALE" | "RENT" | "GIVEAWAY"\n'
              '- "condition": "NEW" | "LIKE_NEW" | "GOOD" | "FAIR" | "FOR_PARTS" (omit or null for real_estate)\n'
              '- "title": concise, natural Indian marketplace title (max 80 chars)\n'
              '- "description": helpful, honest 2-3 sentence description combining visible photo details + seller notes\n'
              '- "suggestedPriceInr": integer total price in INR (convert Indian units: 1 lakh = 100000, 1 crore = 10000000; '
              'if seller gives per-cent/per-unit price like "10 cent, 2 lakhs per cent", set suggestedPriceInr = 2000000 AND pricePerUnitInr = 200000; 0 for GIVEAWAY; null if unknown)\n'
              '- "pricePerUnitInr": integer per-unit price in INR ONLY when seller specifies a per-cent/per-acre/per-sqft/per-unit rate (else null)\n'
              '- "attributes": object of relevant category spec keys inferred from photos/notes (e.g. '
              'real_estate: area_value (number), area_unit ("cents"|"acres"|"sqft"|"sqm"), bedrooms (int), bathrooms (int), facing, water_source ("municipal"|"well"|"borewell"|"none"), ownership ("freehold"|"leasehold"|"cooperative"|"power_of_attorney"); '
              'gadgets: brand, model, storage_gb (int), ram_gb (int), processor, battery_health_pct (int), warranty_remaining; '
              'motors: brand, model, year (int), km_driven (int), fuel, transmission, owners (int); '
              'appliances/furniture/fashion/commercial/pets: brand, model, material, size, capacity, tonnage, breed, age_months).\n'
              '- "confidenceMap": object mapping field keys to 0..1 floats.\n'
              'Never invent specs not supported by the photos or seller notes.';

          final userMsg = '$modeLine\n$schemaLine\n$noteLine\nReturn ONLY raw JSON.';

          final rawJson = photos.isNotEmpty
              ? await byo.generateJsonFromImages(
                  systemPrompt: systemPrompt,
                  userPrompt: userMsg,
                  images: photos,
                  maxTokens: 1100,
                )
              : await byo.generateChatReply(
                  systemPrompt: systemPrompt,
                  history: const <({String role, String content})>[],
                  message: userMsg,
                  maxTokens: 1100,
                );
          if (_cancelled) return;
          final suggestions = parseByoVisionJson(
            rawJson,
            allowedCategoryKeys: allowedCats.isEmpty ? null : allowedCats,
          );
          if (suggestions.isEmpty) {
            state = state.copyWith(
              status: AiDraftStatus.error,
              errorMessage:
                  'AI could not extract listing details. Try adding a short note or clearer photo.',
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

      final jobId = _dataSource is DioAiDraftDataSource
          ? await _dataSource.createDraftJob(
              mediaIds: validServerIds,
              modeKey: modeKey,
              userNote: trimmedPrompt.isNotEmpty ? trimmedPrompt : null,
            )
          : await _dataSource.createDraftJob(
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
    String? userNote,
  }) async {
    final trimmedNote = userNote?.trim();
    final response = await _dio.post<Object?>(
      Endpoints.aiListingDraft,
      data: <String, Object?>{
        'mediaIds': mediaIds,
        if (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
          'modeKeyHint': modeKey,
        if (trimmedNote != null && trimmedNote.isNotEmpty)
          'userNote': trimmedNote,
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

      final cat = sMap['categoryKey']?.toString().trim();
      if (cat != null && cat.isNotEmpty) {
        suggestions['categoryKey'] = AiDraftFieldSuggestion(
          fieldKey: 'categoryKey',
          value: cat,
          confidence: confFor('categoryKey', 0.88),
        );
      }

      final listingType = sMap['listingType']?.toString().trim().toUpperCase();
      if (listingType != null &&
          (listingType == 'SALE' ||
              listingType == 'RENT' ||
              listingType == 'GIVEAWAY')) {
        suggestions['listingType'] = AiDraftFieldSuggestion(
          fieldKey: 'listingType',
          value: listingType,
          confidence: confFor('listingType', 0.90),
        );
      }

      final condition = sMap['condition']?.toString().trim().toUpperCase();
      const validConditions = <String>{
        'NEW',
        'LIKE_NEW',
        'GOOD',
        'FAIR',
        'FOR_PARTS',
      };
      if (condition != null && validConditions.contains(condition)) {
        suggestions['condition'] = AiDraftFieldSuggestion(
          fieldKey: 'condition',
          value: condition,
          confidence: confFor('condition', 0.85),
        );
      }

      final price =
          ((sMap['suggestedPriceInr'] ?? sMap['priceInr']) as num?)?.toInt();
      final isFreeCategory = cat != null &&
          (cat.toLowerCase() == 'free' ||
              cat.toLowerCase().startsWith('free.'));
      final isGiveawayOrFree = listingType == 'GIVEAWAY' || isFreeCategory;
      if (price != null && (price > 0 || (price == 0 && isGiveawayOrFree))) {
        suggestions['priceInr'] = AiDraftFieldSuggestion(
          fieldKey: 'priceInr',
          value: price,
          confidence: confFor('suggestedPriceInr', 0.78),
        );
      }

      final rawAttrs = sMap['attributes'];
      if (rawAttrs is Map<Object?, Object?>) {
        for (final entry in rawAttrs.entries) {
          final attrKey = entry.key?.toString().trim() ?? '';
          final attrVal = entry.value;
          if (attrKey.isEmpty ||
              attrKey == 'area_sqft_normalized' ||
              attrKey == 'external_video_url' ||
              attrKey == 'youtube_video_url' ||
              attrVal == null) {
            continue;
          }
          if (attrVal is String && attrVal.trim().isEmpty) {
            continue;
          }
          suggestions[attrKey] = AiDraftFieldSuggestion(
            fieldKey: attrKey,
            value: attrVal is String ? attrVal.trim() : attrVal,
            confidence: confFor(attrKey, 0.82),
          );
        }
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

