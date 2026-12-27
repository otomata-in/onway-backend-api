import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/upload/presigned_upload_manager.dart';
import 'package:sellox/core/location/geo_math.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/category_schema_provider.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/core/utils/english_text.dart';
import 'package:sellox/core/utils/unit_pricing.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/sell/data/sell_repository.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';
import 'package:uuid/uuid.dart';

/// Controller for a single Sell / Edit Listing Wizard draft (`P1-APP-15`, `09 §1`).
///
/// Keyed by `draftId` so switching `activeModeProvider` never resets or discards
/// an open draft (`07 §3.2`, `J-03`).
class SellDraftController extends StateNotifier<SellDraftState> {
  SellDraftController({
    required String draftId,
    required SellRepository repository,
    required DiskJsonCache draftCache,
    PresignedUploadManager? uploadManager,
    Future<CategorySchema?> Function(String categoryKey)? loadCategorySchema,
    this.localSaveDebounce = const Duration(milliseconds: 400),
    this.mediaPollInterval = const Duration(seconds: 2),
    this.mediaPollMaxAttempts = 45,
    String? initialModeKey,
    String? initialCategoryKey,
    SellLocationPoint? initialLocation,
    Uuid? uuid,
  })  : _repository = repository,
        _draftCache = draftCache,
        _uploadManager = uploadManager,
        _loadCategorySchema = loadCategorySchema,
        _uuid = uuid ?? const Uuid(),
        super(
          SellDraftState(
            localDraftId: draftId,
            modeKey: _normalizeConcreteMode(initialModeKey),
            categoryKey: initialCategoryKey?.trim() ?? '',
            location: initialLocation ??
                const SellLocationPoint(
                  lat: 8.5581,
                  lng: 76.8816,
                ),
          ),
        );

  final SellRepository _repository;
  final DiskJsonCache _draftCache;
  final PresignedUploadManager? _uploadManager;
  final Future<CategorySchema?> Function(String categoryKey)?
      _loadCategorySchema;
  final Duration localSaveDebounce;
  final Uuid _uuid;

  /// Active category schema field keys of type `date`, used to normalize
  /// date attribute values strictly to `YYYY-MM-DD` during serialization.
  Set<String> _dateFieldKeys = const <String>{};

  /// How often, and how many times in a row, to ask whether photos are `READY`.
  final Duration mediaPollInterval;
  final int mediaPollMaxAttempts;

  Timer? _localSaveTimer;
  Timer? _mediaPollTimer;
  int _mediaPollAttempts = 0;

  /// Create request awaiting a definitive answer. A retry must resend exactly the same body,
  /// because the server ties the `Idempotency-Key` to it.
  ({String key, Map<String, Object?> payload})? _pendingCreate;
  Future<bool>? _syncInFlight;
  bool _createdOnServer = false;

  /// Attribute keys the server is known to hold, so removed ones can be sent as `null`.
  Set<String> _serverAttributeKeys = const <String>{};
  bool _hadRemoteBoundary = false;
  final Map<String, Uint8List> _pendingBytes = <String, Uint8List>{};
  final Set<String> _uploadsInFlight = <String>{};
  bool _disposed = false;

  static String _normalizeConcreteMode(String? raw) {
    final trimmed = raw?.trim().toLowerCase() ?? '';
    if (trimmed.isEmpty || trimmed == 'all') {
      return '';
    }
    return trimmed;
  }

  static String cacheKeyFor(String draftId) => 'sell_draft_$draftId';

  /// Hydrates local cached draft first, then merges server state if `serverId` is set.
  Future<void> hydrate({String? serverListingId}) async {
    state = state.copyWith(isLoading: true, clearError: true);
    try {
      final cached = await _draftCache.read(cacheKeyFor(state.localDraftId));
      final cachedData = cached?.data;
      if (cachedData is Map<Object?, Object?>) {
        final restored = SellDraftState.fromJson(
          Map<String, Object?>.from(cachedData),
        );
        state = restored.copyWith(isLoading: serverListingId != null);
      }

      if (serverListingId != null && serverListingId.isNotEmpty) {
        final remote = await _repository.fetchListing(serverListingId);
        _mergeRemoteListing(remote);
      }
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      state = state.copyWith(
        isLoading: false,
        errorMessage: failure.message,
      );
    } on Object {
      state = state.copyWith(isLoading: false);
    } finally {
      if (!_disposed && state.isLoading) {
        state = state.copyWith(isLoading: false);
      }
      if (!_disposed && state.categoryKey.isNotEmpty) {
        unawaited(_loadAndApplySchema(state.categoryKey));
      }
      _resumePhotoWork();
    }
  }

  void _mergeRemoteListing(Map<String, Object?> remote) {
    // Local edits that have not been saved to the server yet win.
    bool isDirty(String field) => state.dirtyFields.contains(field);
    final modeKey = isDirty('categoryKey')
        ? state.modeKey
        : (remote['modeKey'] ?? state.modeKey).toString();
    final rawStatus = ListingStatus.fromJson(remote['status']);
    final rawType = ListingType.fromJson(remote['listingType']);
    final rawPrecision = LocationPrecision.fromJson(remote['locationPrecision']);
    final rawCond = modeKey == 'real_estate'
        ? null
        : ItemCondition.fromJson(remote['condition']);

    final media = _mergeRemoteMedia(remote['media']);

    final remoteBoundary =
        SellDraftState.parseBoundaryGeoJsonVertices(remote['boundary']);
    if (remoteBoundary.isNotEmpty) {
      _hadRemoteBoundary = true;
    }

    // Center the editor pin on the saved boundary centroid when present (even in APPROXIMATE mode),
    // otherwise use publicPoint.
    final rawLoc = remote['publicPoint'];
    SellLocationPoint loc = state.location;
    if (remoteBoundary.isNotEmpty) {
      var latSum = 0.0;
      var lngSum = 0.0;
      for (final v in remoteBoundary) {
        latSum += v.latitude;
        lngSum += v.longitude;
      }
      final cLat = latSum / remoteBoundary.length;
      final cLng = lngSum / remoteBoundary.length;
      final inferred = inferLocalityForPosition(LatLng(cLat, cLng));
      loc = SellLocationPoint(
        lat: cLat,
        lng: cLng,
        localityLabel:
            (remote['localityName']?.toString().trim().isNotEmpty ?? false)
                ? remote['localityName']!.toString()
                : inferred.localityLabel,
        district: (remote['district']?.toString().trim().isNotEmpty ?? false)
            ? remote['district']!.toString()
            : inferred.district,
      );
    } else if (rawLoc is Map<Object?, Object?>) {
      loc = SellLocationPoint.fromJson(<String, Object?>{
        ...Map<String, Object?>.from(rawLoc),
        'locality': remote['localityName'],
        'district': remote['district'],
      });
    }

    final rawAttrs = remote['attributes'];
    final remoteAttrs = rawAttrs is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawAttrs)
        : state.attributes;
    _serverAttributeKeys = remoteAttrs.keys.toSet();

    final remoteTitle = (remote['title'] ?? state.title).toString();
    final price = remote['price'];
    final remotePrice =
        ((price is Map ? price['amountInr'] : remote['priceInr']) as num?)
            ?.toInt();
    final isGiveaway = rawType == ListingType.giveaway;

    state = state.copyWith(
      serverListingId: remote['id']?.toString() ?? state.serverListingId,
      publicCode: remote['publicCode']?.toString() ?? state.publicCode,
      version: (remote['version'] as num?)?.toInt() ?? state.version,
      modeKey: modeKey,
      categoryKey: isDirty('categoryKey')
          ? state.categoryKey
          : (remote['categoryKey'] ?? state.categoryKey).toString(),
      status: rawStatus.isUnknown ? state.status : rawStatus,
      listingType: rawType.isUnknown || isDirty('listingType')
          ? state.listingType
          : rawType,
      title: state.dirtyFields.contains('title')
          ? state.title
          : (remoteTitle == kDraftTitlePlaceholder ? '' : remoteTitle),
      description: state.dirtyFields.contains('description')
          ? state.description
          : (remote['description'] ?? state.description).toString(),
      priceInr: state.dirtyFields.contains('priceInr')
          ? state.priceInr
          // An unpriced draft is stored as 0.
          : (remotePrice == 0 && !isGiveaway ? null : remotePrice) ??
              state.priceInr,
      negotiable: !isDirty('negotiable') &&
              price is Map &&
              price['negotiable'] is bool
          ? price['negotiable']! as bool
          : state.negotiable,
      openToExchange: !isDirty('openToExchange') &&
              remote['openToExchange'] is bool
          ? remote['openToExchange']! as bool
          : state.openToExchange,
      condition: modeKey == 'real_estate'
          ? null
          : (rawCond == null || rawCond.isUnknown || isDirty('condition')
              ? state.condition
              : rawCond),
      clearCondition: modeKey == 'real_estate',
      attributes: state.dirtyFields.contains('attributes')
          ? state.attributes
          : remoteAttrs,
      location: state.dirtyFields.contains('location') ? state.location : loc,
      locationPrecision: rawPrecision.isUnknown || isDirty('locationPrecision')
          ? state.locationPrecision
          : rawPrecision,
      boundaryVertices: isDirty('boundary')
          ? state.boundaryVertices
          : (remoteBoundary.isNotEmpty ? remoteBoundary : state.boundaryVertices),
      mediaItems: media,
      rejectionReason: remote['rejectionReason']?.toString(),
      isLoading: false,
      lastSyncedAt: DateTime.now().toUtc(),
    );
  }

  /// Combines the server's photos with local ones that have not reached it yet.
  List<SellMediaItem> _mergeRemoteMedia(Object? raw) {
    final merged = <SellMediaItem>[];
    final seen = <String>{};
    if (raw is List<Object?>) {
      for (final item in raw.whereType<Map<Object?, Object?>>()) {
        final m = Map<String, Object?>.from(item);
        final id = m['id']?.toString() ?? '';
        // `UPLOADING` rows belong to uploads that never finished.
        if (id.isEmpty || m['status'] == 'UPLOADING') continue;
        seen.add(id);
        final local = state.mediaItems.where((i) => i.mediaId == id).firstOrNull;
        merged.add(
          (local ?? SellMediaItem(localAssetId: id, sortOrder: merged.length))
              .copyWith(
            mediaId: id,
            remoteUrl: _photoUrl(m),
            takenInApp: m['takenInApp'] == true,
            sortOrder: merged.length,
            status: SellMediaItemStatus.fromString(m['status']),
            progress: 1.0,
            clearError: true,
          ),
        );
      }
    }
    for (final item in state.mediaItems) {
      if (item.mediaId != null && seen.contains(item.mediaId)) continue;
      if (item.localPath == null && !_pendingBytes.containsKey(item.localAssetId)) {
        continue;
      }
      merged.add(item.copyWith(sortOrder: merged.length));
    }
    return List<SellMediaItem>.unmodifiable(merged);
  }

  static String? _photoUrl(Map<String, Object?> media) {
    final variants = media['variants'];
    if (variants is! Map) return null;
    return (variants['card720'] ?? variants['full1440'] ?? variants['thumb320'])
        ?.toString();
  }

  // ---------------------------------------------------------------------------
  // Wizard navigation & offline state
  // ---------------------------------------------------------------------------

  void goToStep(SellWizardStep step) {
    if (state.currentStep == step) return;
    state = state.copyWith(currentStep: step, clearError: true);
    _scheduleLocalSave();
    _resumePhotoWork();
  }

  void nextStep() {
    final nextIdx = state.currentStep.stepIndex + 1;
    if (nextIdx < SellWizardStep.values.length) {
      goToStep(SellWizardStep.fromIndex(nextIdx));
    }
  }

  void previousStep() {
    final prevIdx = state.currentStep.stepIndex - 1;
    if (prevIdx >= 0) {
      goToStep(SellWizardStep.fromIndex(prevIdx));
    }
  }

  void setOffline(bool isOffline) {
    final wasOffline = state.isOffline;
    state = state.copyWith(isOffline: isOffline);
    if (wasOffline && !isOffline) {
      if (state.hasPendingSync) unawaited(flushPendingSync());
      _resumePhotoWork();
    }
  }

  // ---------------------------------------------------------------------------
  // Field updates (with 400ms debounced local offline auto-save)
  // ---------------------------------------------------------------------------

  static const Set<String> _universalAttributeKeys = <String>{
    'external_video_url',
    'youtube_video_url',
  };

  void selectMode(String modeKey) {
    final normalized = _normalizeConcreteMode(modeKey);
    if (state.isCategoryLocked || normalized.isEmpty) return;
    final isModeChanging = state.modeKey != normalized;
    final isRe = normalized == 'real_estate';
    final nextDirty = <String>{
      ...state.dirtyFields,
      'categoryKey',
      if (isModeChanging) 'attributes',
      if (!isRe && state.listingType == ListingType.rent) 'listingType',
    };

    // Strip mode-specific attributes when switching modes (e.g. real_estate -> gadgets)
    // while keeping universal fields like external video links intact.
    final nextAttributes = isModeChanging
        ? Map<String, Object?>.unmodifiable(<String, Object?>{
            for (final entry in state.attributes.entries)
              if (_universalAttributeKeys.contains(entry.key))
                entry.key: entry.value,
          })
        : state.attributes;

    state = state.copyWith(
      modeKey: normalized,
      categoryKey: isModeChanging ? '' : state.categoryKey,
      attributes: nextAttributes,
      fieldErrors: isModeChanging ? const <String, String>{} : state.fieldErrors,
      clearCondition: isRe,
      listingType: !isRe && state.listingType == ListingType.rent
          ? ListingType.sale
          : state.listingType,
      boundaryVertices: isRe ? state.boundaryVertices : const <LatLng>[],
      clearBoundaryError: !isRe,
      privacyRadiusM: isRe ? 0 : state.privacyRadiusM,
      dirtyFields: nextDirty,
      hasPendingSync: true,
      clearError: true,
    );
    _scheduleLocalSave();
  }

  void selectCategory(String categoryKey, {CategorySchema? schema}) {
    if (state.isCategoryLocked) return;
    final mode = categoryKey.contains('.')
        ? categoryKey.split('.').first
        : state.modeKey;
    final isRe = mode == 'real_estate';
    final nextKind = UnitPricingResolver.classifyCategory(
      categoryKey,
      state.listingType.wireValue,
    );
    var nextAttrs = state.attributes;
    final nextDirty = <String>{...state.dirtyFields, 'categoryKey'};
    if (nextKind == CategoryPricingKind.none &&
        (nextAttrs.containsKey('pricing_basis') ||
            nextAttrs.containsKey('price_per_unit_inr') ||
            nextAttrs.containsKey('price_unit'))) {
      final cleaned = Map<String, Object?>.from(nextAttrs)
        ..remove('pricing_basis')
        ..remove('price_per_unit_inr')
        ..remove('price_unit');
      nextAttrs = Map<String, Object?>.unmodifiable(cleaned);
      nextDirty.add('attributes');
    }
    _dateFieldKeys = const <String>{};
    state = state.copyWith(
      modeKey: mode,
      categoryKey: categoryKey,
      attributes: nextAttrs,
      clearCondition: isRe,
      dirtyFields: nextDirty,
      hasPendingSync: true,
      clearError: true,
    );
    if (schema != null) {
      applyCategorySchema(schema);
    } else if (categoryKey.isNotEmpty) {
      unawaited(_loadAndApplySchema(categoryKey));
    }
    _scheduleLocalSave();
    // The draft can exist on the server from here on, so waiting photos can upload.
    _resumePhotoWork();
  }

  Future<void> _loadAndApplySchema(String categoryKey) async {
    final loader = _loadCategorySchema;
    if (loader == null || categoryKey.isEmpty) return;
    try {
      final loaded = await loader(categoryKey);
      if (_disposed || loaded == null || state.categoryKey != categoryKey) {
        return;
      }
      applyCategorySchema(loaded);
    } on Object {
      // Schema load failure is non-fatal; UI will retry via categorySchemaProvider.
    }
  }

  /// Applies category schema rules once loaded:
  /// 1. Tracks `date` field keys for `YYYY-MM-DD` payload normalization.
  /// 2. Seeds missing/null required boolean attributes (`requiredForPublish`) to `false`.
  /// 3. Auto-switches `listingType` to the first allowed type if current type is disallowed.
  void applyCategorySchema(CategorySchema schema) {
    if (_disposed || schema.categoryKey != state.categoryKey) return;

    _dateFieldKeys = schema.fields
        .where((f) => f.type == 'date')
        .map((f) => f.key)
        .toSet();

    var changed = false;
    final nextAttrs = Map<String, Object?>.from(state.attributes);
    final nextDirty = <String>{...state.dirtyFields};

    for (final field in schema.fields) {
      if (field.type == 'boolean' &&
          field.requiredForPublish &&
          nextAttrs[field.key] == null) {
        nextAttrs[field.key] = false;
        nextDirty.add('attributes');
        changed = true;
      }
    }

    final allowedTypes = <ListingType>[
      for (final raw in schema.allowedListingTypes)
        if (!ListingType.fromJson(raw).isUnknown) ListingType.fromJson(raw),
    ];

    var nextListingType = state.listingType;
    var nextPriceInr = state.priceInr;
    var clearPrice = false;
    if (allowedTypes.isNotEmpty && !allowedTypes.contains(state.listingType)) {
      nextListingType = allowedTypes.first;
      nextDirty.add('listingType');
      if (nextListingType == ListingType.giveaway) {
        nextPriceInr = 0;
        nextDirty.add('priceInr');
      } else if (state.listingType == ListingType.giveaway &&
          state.priceInr == 0) {
        clearPrice = true;
        nextPriceInr = null;
        nextDirty.add('priceInr');
      }
      changed = true;
    }

    if (!changed) return;

    state = state.copyWith(
      listingType: nextListingType,
      priceInr: nextPriceInr,
      clearPrice: clearPrice,
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      dirtyFields: nextDirty,
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setListingType(ListingType type) {
    final isGiveaway = type == ListingType.giveaway;
    state = state.copyWith(
      listingType: type,
      priceInr: isGiveaway ? 0 : state.priceInr,
      dirtyFields: <String>{...state.dirtyFields, 'listingType', 'priceInr'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setCondition(ItemCondition? condition) {
    if (state.isRealEstate) {
      state = state.copyWith(clearCondition: true);
      return;
    }
    state = state.copyWith(
      condition: condition,
      clearCondition: condition == null,
      dirtyFields: <String>{...state.dirtyFields, 'condition'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setTitle(String title) {
    final nextErrors = Map<String, String>.from(state.fieldErrors)..remove('title');
    state = state.copyWith(
      title: title,
      fieldErrors: nextErrors,
      dirtyFields: <String>{...state.dirtyFields, 'title'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setDescription(String description) {
    state = state.copyWith(
      description: description,
      dirtyFields: <String>{...state.dirtyFields, 'description'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  static const Set<String> _unitQuantityAttrKeys = <String>{
    'area_value',
    'area_unit',
    'built_up_sqft',
    'lot_quantity',
    'lot_unit',
  };

  void setAttribute(String key, Object? value) {
    final nextAttrs = Map<String, Object?>.from(state.attributes);
    if (value == null || (value is String && value.isEmpty)) {
      nextAttrs.remove(key);
    } else {
      nextAttrs[key] = value;
    }
    final nextErrors = Map<String, String>.from(state.fieldErrors)..remove(key);

    // Auto-derive `area_sqft_normalized` whenever area value or unit changes
    // so plot sellers never have to calculate/enter sq.ft manually.
    if (key == 'area_value' || key == 'area_unit') {
      final rawArea = UnitPricingResolver.toPositiveDouble(nextAttrs['area_value']);
      final unit = (nextAttrs['area_unit']?.toString() ?? 'cents').toLowerCase();
      if (rawArea != null && rawArea > 0) {
        final factor = switch (unit) {
          'cent' || 'cents' => 435.56,
          'acre' || 'acres' => 43560.0,
          'sqm' || 'sq_m' || 'sq.m' => 10.7639,
          'sqft' || 'sq_ft' || 'sq.ft' => 1.0,
          _ => 435.56,
        };
        nextAttrs['area_sqft_normalized'] = (rawArea * factor).round();
        nextErrors.remove('area_sqft_normalized');
      } else {
        nextAttrs.remove('area_sqft_normalized');
      }
    }

    var candidate = state.copyWith(
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      fieldErrors: nextErrors,
    );
    final nextDirty = <String>{...state.dirtyFields, 'attributes'};

    if (_unitQuantityAttrKeys.contains(key) &&
        candidate.pricingKind != CategoryPricingKind.none &&
        !candidate.isGiveaway) {
      final qty = candidate.effectiveUnitQuantity;
      final storedPerUnit = UnitPricingResolver.toPositiveInt(
        nextAttrs['price_per_unit_inr'],
      );
      if (nextAttrs.containsKey('price_per_unit_inr')) {
        nextAttrs['price_unit'] = candidate.effectivePriceUnit;
      }
      if (candidate.pricingBasis == PricingInputBasis.perUnit &&
          storedPerUnit != null &&
          storedPerUnit > 0 &&
          qty != null &&
          qty > 0) {
        final recomputedTotal = (storedPerUnit * qty).round();
        candidate = candidate.copyWith(
          priceInr: recomputedTotal,
          attributes: Map<String, Object?>.unmodifiable(nextAttrs),
        );
        nextDirty.add('priceInr');
      } else if (candidate.pricingBasis == PricingInputBasis.total &&
          candidate.priceInr != null &&
          candidate.priceInr! > 0 &&
          qty != null &&
          qty > 0) {
        nextAttrs['price_per_unit_inr'] = (candidate.priceInr! / qty).round();
        nextAttrs['price_unit'] = candidate.effectivePriceUnit;
        candidate = candidate.copyWith(
          attributes: Map<String, Object?>.unmodifiable(nextAttrs),
        );
      } else {
        candidate = candidate.copyWith(
          attributes: Map<String, Object?>.unmodifiable(nextAttrs),
        );
      }
    }

    state = candidate.copyWith(
      dirtyFields: nextDirty,
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setPricingBasis(PricingInputBasis basis) {
    if (state.isGiveaway || state.pricingKind == CategoryPricingKind.none) {
      return;
    }
    final nextAttrs = Map<String, Object?>.from(state.attributes);
    nextAttrs['pricing_basis'] =
        basis == PricingInputBasis.perUnit ? 'PER_UNIT' : 'TOTAL';

    final qty = state.effectiveUnitQuantity;
    var nextPrice = state.priceInr;
    final nextDirty = <String>{...state.dirtyFields, 'attributes'};

    if (basis == PricingInputBasis.perUnit) {
      nextAttrs['price_unit'] = state.effectivePriceUnit;
      final existingPerUnit = UnitPricingResolver.toPositiveInt(
        nextAttrs['price_per_unit_inr'],
      );
      if (existingPerUnit == null &&
          nextPrice != null &&
          nextPrice > 0 &&
          qty != null &&
          qty > 0) {
        nextAttrs['price_per_unit_inr'] = (nextPrice / qty).round();
      } else if (existingPerUnit != null && qty != null && qty > 0) {
        nextPrice = (existingPerUnit * qty).round();
        nextDirty.add('priceInr');
      }
    } else {
      final existingPerUnit = UnitPricingResolver.toPositiveInt(
        nextAttrs['price_per_unit_inr'],
      );
      if ((nextPrice == null || nextPrice <= 0) &&
          existingPerUnit != null &&
          qty != null &&
          qty > 0) {
        nextPrice = (existingPerUnit * qty).round();
        nextDirty.add('priceInr');
      }
    }

    state = state.copyWith(
      priceInr: nextPrice,
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      dirtyFields: nextDirty,
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setPerUnitPriceInr(int? perUnitInr) {
    if (state.isGiveaway) {
      state = state.copyWith(priceInr: 0);
      return;
    }
    final nextAttrs = Map<String, Object?>.from(state.attributes);
    nextAttrs['pricing_basis'] = 'PER_UNIT';

    // Auto-populate plot area from drawn boundary when seller enters per-cent price first.
    if (state.categoryKey.trim().toLowerCase() == 'real_estate.land' &&
        UnitPricingResolver.toPositiveDouble(nextAttrs['area_value']) == null &&
        state.boundarySummary.isValid &&
        state.boundarySummary.cents > 0) {
      nextAttrs['area_value'] =
          double.parse(state.boundarySummary.cents.toStringAsFixed(2));
      nextAttrs['area_unit'] ??= 'cents';
    }

    final preview = state.copyWith(
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
    );
    nextAttrs['price_unit'] = preview.effectivePriceUnit;
    final qty = preview.effectiveUnitQuantity;
    final nextDirty = <String>{...state.dirtyFields, 'attributes'};

    if (perUnitInr == null || perUnitInr <= 0) {
      nextAttrs.remove('price_per_unit_inr');
      final shouldClearTotal = state.priceInr != null;
      if (shouldClearTotal) {
        nextDirty.add('priceInr');
      }
      state = state.copyWith(
        clearPrice: shouldClearTotal,
        attributes: Map<String, Object?>.unmodifiable(nextAttrs),
        dirtyFields: nextDirty,
        hasPendingSync: true,
      );
      _scheduleLocalSave();
      return;
    }

    nextAttrs['price_per_unit_inr'] = perUnitInr;
    int? computedTotal = state.priceInr;
    if (qty != null && qty > 0) {
      computedTotal = (perUnitInr * qty).round();
      nextDirty.add('priceInr');
    }

    state = state.copyWith(
      priceInr: computedTotal,
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      dirtyFields: nextDirty,
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setPriceInr(int? priceInr) {
    if (state.isGiveaway) {
      state = state.copyWith(priceInr: 0);
      return;
    }

    final nextDirty = <String>{...state.dirtyFields, 'priceInr'};
    var nextAttrs = state.attributes;

    if (state.pricingKind != CategoryPricingKind.none) {
      final qty = state.effectiveUnitQuantity;
      if (qty != null && qty > 0 && priceInr != null && priceInr > 0) {
        final mutable = Map<String, Object?>.from(state.attributes);
        mutable['price_per_unit_inr'] = (priceInr / qty).round();
        mutable['price_unit'] = state.effectivePriceUnit;
        nextAttrs = Map<String, Object?>.unmodifiable(mutable);
        nextDirty.add('attributes');
      } else if (priceInr == null &&
          state.attributes.containsKey('price_per_unit_inr') &&
          state.pricingBasis == PricingInputBasis.total) {
        final mutable = Map<String, Object?>.from(state.attributes)
          ..remove('price_per_unit_inr');
        nextAttrs = Map<String, Object?>.unmodifiable(mutable);
        nextDirty.add('attributes');
      }
    }

    state = state.copyWith(
      priceInr: priceInr,
      clearPrice: priceInr == null,
      attributes: nextAttrs,
      dirtyFields: nextDirty,
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setNegotiable(bool negotiable) {
    state = state.copyWith(
      negotiable: negotiable,
      dirtyFields: <String>{...state.dirtyFields, 'negotiable'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setOpenToExchange(bool openToExchange) {
    state = state.copyWith(
      openToExchange: openToExchange,
      dirtyFields: <String>{...state.dirtyFields, 'openToExchange'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  /// Seeds a brand-new unsaved draft's default location from the user's live GPS fix
  /// without marking `location` dirty if the seller already tapped a custom pin or
  /// is editing an existing server listing.
  void seedDefaultLocationIfUntouched(SellLocationPoint location) {
    if (state.serverListingId != null ||
        state.dirtyFields.contains('location') ||
        state.boundaryVertices.isNotEmpty) {
      return;
    }
    state = state.copyWith(location: location);
    _scheduleLocalSave();
  }

  void setLocation(SellLocationPoint location) {
    state = state.copyWith(
      location: location,
      dirtyFields: <String>{...state.dirtyFields, 'location'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setLocationPrecision(LocationPrecision precision) {
    state = state.copyWith(
      locationPrecision: precision,
      dirtyFields: <String>{...state.dirtyFields, 'locationPrecision'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  /// Sets the privacy offset radius (`0`, `1000`, or `3000` m) for
  /// non-Real-Estate listings. Strictly resets to `0` for `real_estate.*`.
  void setPrivacyRadius(int radiusM) {
    if (state.isRealEstate || radiusM <= 0) {
      final restored = state.anchorLocation ?? state.location;
      state = state.copyWith(
        privacyRadiusM: 0,
        location: restored,
        clearAnchorLocation: true,
        dirtyFields: <String>{...state.dirtyFields, 'location'},
        hasPendingSync: true,
      );
      _scheduleLocalSave();
      return;
    }

    final clampedRadius = radiusM.clamp(0, kMaxPrivacyOffsetMeters);
    final anchor = state.anchorLocation ?? state.location;
    final currentDist = sellLocationDistanceMeters(anchor, state.location);
    final nextLoc = currentDist > clampedRadius
        ? clampLocationWithinRadius(
            anchor: anchor,
            candidate: state.location,
            maxMeters: clampedRadius.toDouble(),
          )
        : state.location;

    state = state.copyWith(
      anchorLocation: anchor,
      privacyRadiusM: clampedRadius,
      location: nextLoc,
      locationPrecision: LocationPrecision.approximate,
      dirtyFields: <String>{
        ...state.dirtyFields,
        'location',
        'locationPrecision',
      },
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  /// Shifts the public listing pin toward [candidate], strictly clamped within
  /// the active privacy radius (`<= 3,000 m`) of [SellDraftState.anchorLocation].
  void setShiftedLocation(SellLocationPoint candidate) {
    if (state.isRealEstate) {
      setLocation(candidate);
      return;
    }
    final anchor = state.anchorLocation ?? state.location;
    final maxMeters = (state.privacyRadiusM > 0
            ? state.privacyRadiusM
            : kMaxPrivacyOffsetMeters)
        .toDouble();
    final clamped = clampLocationWithinRadius(
      anchor: anchor,
      candidate: candidate,
      maxMeters: maxMeters,
    );
    state = state.copyWith(
      anchorLocation: anchor,
      privacyRadiusM: state.privacyRadiusM > 0
          ? state.privacyRadiusM
          : kMaxPrivacyOffsetMeters,
      location: clamped,
      locationPrecision: LocationPrecision.approximate,
      dirtyFields: <String>{
        ...state.dirtyFields,
        'location',
        'locationPrecision',
      },
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  // ---------------------------------------------------------------------------
  // Real-estate interactive boundary drawer (geo_math.dart)
  // ---------------------------------------------------------------------------

  bool addBoundaryVertex(LatLng point) {
    if (state.boundaryVertices.length >= GeoMath.defaultMaxPolygonVertices) {
      return false;
    }
    final candidate = <LatLng>[...state.boundaryVertices, point];
    return _applyBoundaryCandidate(candidate);
  }

  bool moveBoundaryVertex(int index, LatLng point) {
    if (index < 0 || index >= state.boundaryVertices.length) {
      return false;
    }
    final candidate = List<LatLng>.of(state.boundaryVertices);
    candidate[index] = point;
    return _applyBoundaryCandidate(candidate);
  }

  bool insertBoundaryVertex(int afterIndex, LatLng point) {
    if (state.boundaryVertices.length >= GeoMath.defaultMaxPolygonVertices) {
      return false;
    }
    final insertAt = (afterIndex + 1).clamp(0, state.boundaryVertices.length);
    final candidate = List<LatLng>.of(state.boundaryVertices)
      ..insert(insertAt, point);
    return _applyBoundaryCandidate(candidate);
  }

  void undoBoundaryVertex() {
    if (state.boundaryVertices.isEmpty) return;
    final next = List<LatLng>.of(state.boundaryVertices)..removeLast();
    final intersects = next.length >= 3 && hasSelfIntersection(next);
    state = state.copyWith(
      boundaryVertices: List<LatLng>.unmodifiable(next),
      boundaryError: intersects ? 'Boundary lines cannot cross each other.' : null,
      clearBoundaryError: !intersects,
      dirtyFields: <String>{...state.dirtyFields, 'boundary'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void clearBoundary() {
    state = state.copyWith(
      boundaryVertices: const <LatLng>[],
      clearBoundaryError: true,
      dirtyFields: <String>{...state.dirtyFields, 'boundary'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  /// Writes computed spherical `cents` area into dynamic listing attributes.
  void applyBoundaryAreaToAttributes({bool useSqFt = false}) {
    final summary = state.boundarySummary;
    if (!summary.isValid) return;
    final nextAttrs = Map<String, Object?>.from(state.attributes);
    final newQty = useSqFt
        ? double.parse(summary.sqFt.toStringAsFixed(0))
        : double.parse(summary.cents.toStringAsFixed(2));
    nextAttrs['area_value'] = newQty;
    nextAttrs['area_unit'] = useSqFt ? 'sqft' : 'cents';

    final candidate = state.copyWith(
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
    );
    final nextDirty = <String>{...state.dirtyFields, 'attributes'};
    var nextPrice = state.priceInr;
    final storedPerUnit = UnitPricingResolver.toPositiveInt(
      nextAttrs['price_per_unit_inr'],
    );

    if (!state.isGiveaway &&
        candidate.pricingKind != CategoryPricingKind.none &&
        newQty > 0) {
      if (candidate.pricingBasis == PricingInputBasis.perUnit &&
          storedPerUnit != null &&
          storedPerUnit > 0) {
        nextPrice = (storedPerUnit * newQty).round();
        nextAttrs['price_unit'] = candidate.effectivePriceUnit;
        nextDirty.add('priceInr');
      } else if (candidate.pricingBasis == PricingInputBasis.total &&
          nextPrice != null &&
          nextPrice > 0) {
        nextAttrs['price_per_unit_inr'] = (nextPrice / newQty).round();
        nextAttrs['price_unit'] = candidate.effectivePriceUnit;
      }
    }

    state = state.copyWith(
      priceInr: nextPrice,
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      dirtyFields: nextDirty,
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  bool _applyBoundaryCandidate(List<LatLng> candidate) {
    final intersects = candidate.length >= 3 && hasSelfIntersection(candidate);
    if (intersects) {
      state = state.copyWith(
        boundaryVertices: List<LatLng>.unmodifiable(candidate),
        boundaryError: 'Boundary lines cannot cross each other.',
      );
      return false;
    }
    state = state.copyWith(
      boundaryVertices: List<LatLng>.unmodifiable(candidate),
      clearBoundaryError: true,
      dirtyFields: <String>{...state.dirtyFields, 'boundary'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Media upload & reordering (PresignedUploadManager)
  // ---------------------------------------------------------------------------

  Future<void> addAndUploadMedia({
    required Uint8List bytes,
    required String fileName,
    required String mimeType,
    required bool takenInApp,
    String? localPath,
  }) async {
    if (state.mediaItems.length >= 15) return;
    final localAssetId = 'asset_${_uuid.v4()}';
    _pendingBytes[localAssetId] = bytes;
    state = state.copyWith(
      mediaItems: List<SellMediaItem>.unmodifiable(<SellMediaItem>[
        ...state.mediaItems,
        SellMediaItem(
          localAssetId: localAssetId,
          localPath: localPath,
          fileName: fileName,
          mimeType: mimeType,
          takenInApp: takenInApp,
          sortOrder: state.mediaItems.length,
        ),
      ]),
    );
    _scheduleLocalSave();
    await _uploadPhoto(localAssetId);
  }

  /// Returns up to [maxPhotos] local photo byte payloads for on-device BYO-AI
  /// vision auto-fill without waiting on server media IDs.
  Future<List<({Uint8List bytes, String mimeType})>> readPhotoBytesForAi({
    int maxPhotos = 3,
  }) async {
    final result = <({Uint8List bytes, String mimeType})>[];
    for (final item in state.mediaItems) {
      if (result.length >= maxPhotos) break;
      final bytes = _pendingBytes[item.localAssetId] ?? await _readLocalPhoto(item);
      if (bytes != null && bytes.isNotEmpty) {
        result.add((bytes: bytes, mimeType: item.mimeType));
      }
    }
    return result;
  }

  /// Retries a photo whose upload or processing failed.
  Future<void> retryMedia(String localAssetId) async {
    final item = _mediaItem(localAssetId);
    if (item == null || item.status != SellMediaItemStatus.failed) return;
    final staleId = item.mediaId;
    _updateMedia(
      localAssetId,
      (m) => m.copyWith(
        status: SellMediaItemStatus.queued,
        progress: 0,
        clearError: true,
      ),
    );
    if (staleId != null) {
      try {
        await _repository.deleteMedia(staleId);
      } on Object {
        // The failed server row is replaced by the new upload either way.
      }
    }
    await _uploadPhoto(localAssetId);
  }

  SellMediaItem? _mediaItem(String localAssetId) =>
      state.mediaItems.where((m) => m.localAssetId == localAssetId).firstOrNull;

  /// Starts waiting uploads and keeps checking photos the server is still processing.
  void _resumePhotoWork() {
    if (_disposed) return;
    for (final item in state.mediaItems) {
      final interrupted = item.status == SellMediaItemStatus.uploading &&
          !_uploadsInFlight.contains(item.localAssetId);
      if (item.status == SellMediaItemStatus.queued || interrupted) {
        unawaited(_uploadPhoto(item.localAssetId));
      }
    }
    _mediaPollAttempts = 0;
    _scheduleMediaPoll();
  }

  void _failPhoto(String localAssetId, String message) {
    _updateMedia(
      localAssetId,
      (m) => m.copyWith(
        status: SellMediaItemStatus.failed,
        errorMessage: message,
      ),
    );
    _scheduleLocalSave();
  }

  /// Uploads one photo. Until a category is chosen there is no server draft to attach it to, so
  /// the photo stays queued and [_resumePhotoWork] picks it up later.
  Future<void> _uploadPhoto(String localAssetId) async {
    final manager = _uploadManager;
    if (manager == null) {
      _failPhoto(localAssetId, 'Upload service unavailable.');
      return;
    }
    if (!_uploadsInFlight.add(localAssetId)) return;
    StreamSubscription<Map<String, MediaUploadState>>? sub;
    try {
      final listingId = await _ensureServerDraft();
      if (listingId == null || _disposed) return;
      final item = _mediaItem(localAssetId);
      if (item == null) return;

      final bytes = _pendingBytes[localAssetId] ?? await _readLocalPhoto(item);
      if (_disposed || _mediaItem(localAssetId) == null) return;
      if (bytes == null) {
        _failPhoto(localAssetId, 'Photo is no longer on this device. Add it again.');
        return;
      }

      sub = manager.states.listen((map) {
        final upload = map[localAssetId];
        if (upload == null || upload.isTerminal || _disposed) return;
        _updateMedia(
          localAssetId,
          (m) => m.copyWith(
            mediaId: upload.mediaId,
            status: SellMediaItemStatus.uploading,
            progress: upload.progress,
            clearError: true,
          ),
        );
      });
      final result = await manager.enqueue(
        UploadTaskRequest(
          localAssetId: localAssetId,
          fileName: item.fileName,
          mimeType: item.mimeType,
          bytes: bytes,
          listingId: listingId,
          takenInApp: item.takenInApp,
          idempotencyKey: _uuid.v4(),
        ),
      );
      if (_disposed) return;
      if (_mediaItem(localAssetId) == null) {
        // Removed while uploading: drop the copy that just reached the server.
        if (result.mediaId != null) await _deleteRemoteMedia(result.mediaId!);
        return;
      }
      if (result.stage == MediaUploadStage.processing && result.mediaId != null) {
        _pendingBytes.remove(localAssetId);
        _updateMedia(
          localAssetId,
          (m) => m.copyWith(
            mediaId: result.mediaId,
            status: SellMediaItemStatus.processing,
            progress: 1.0,
            clearError: true,
          ),
        );
        _scheduleLocalSave();
        _mediaPollAttempts = 0;
        _scheduleMediaPoll();
      } else {
        _failPhoto(localAssetId, result.failure?.message ?? 'Upload failed');
      }
    } finally {
      _uploadsInFlight.remove(localAssetId);
      await sub?.cancel();
    }
  }

  Future<Uint8List?> _readLocalPhoto(SellMediaItem item) async {
    final path = item.localPath;
    if (path == null) return null;
    try {
      return await File(path).readAsBytes();
    } on FileSystemException {
      return null;
    }
  }

  Future<void> _deleteRemoteMedia(String mediaId) async {
    try {
      await _repository.deleteMedia(mediaId);
    } on Object {
      // Ignore transient delete errors.
    }
  }

  void _scheduleMediaPoll() {
    final isWaiting = state.mediaItems
        .any((m) => m.status == SellMediaItemStatus.processing);
    if (_disposed ||
        !isWaiting ||
        state.serverListingId == null ||
        _mediaPollAttempts >= mediaPollMaxAttempts ||
        (_mediaPollTimer?.isActive ?? false)) {
      return;
    }
    _mediaPollTimer = Timer(mediaPollInterval, () async {
      _mediaPollAttempts++;
      try {
        final remote = await _repository.fetchListing(state.serverListingId!);
        if (_disposed) return;
        _applyProcessedPhotos(remote['media']);
      } on Object {
        // Transient; the next attempt retries.
      }
      _scheduleMediaPoll();
    });
  }

  void _applyProcessedPhotos(Object? raw) {
    if (raw is! List) return;
    for (final entry in raw.whereType<Map<Object?, Object?>>()) {
      final m = Map<String, Object?>.from(entry);
      final item = state.mediaItems
          .where((i) =>
              i.mediaId == m['id'] && i.status == SellMediaItemStatus.processing)
          .firstOrNull;
      final status = SellMediaItemStatus.fromString(m['status']);
      if (item == null) continue;
      if (status == SellMediaItemStatus.ready) {
        _updateMedia(
          item.localAssetId,
          (i) => i.copyWith(status: status, remoteUrl: _photoUrl(m)),
        );
        _scheduleLocalSave();
      } else if (status == SellMediaItemStatus.failed) {
        _failPhoto(item.localAssetId, 'This photo could not be processed.');
      }
    }
  }

  Future<void> reorderMedia(int oldIndex, int newIndex) async {
    if (oldIndex < 0 || oldIndex >= state.mediaItems.length) return;
    final items = List<SellMediaItem>.of(state.mediaItems);
    var targetIndex = newIndex;
    if (oldIndex < targetIndex) {
      targetIndex -= 1;
    }
    targetIndex = targetIndex.clamp(0, items.length - 1);
    final moved = items.removeAt(oldIndex);
    items.insert(targetIndex, moved);

    final reindexed = <SellMediaItem>[
      for (var i = 0; i < items.length; i++) items[i].copyWith(sortOrder: i),
    ];
    state = state.copyWith(
      mediaItems: List<SellMediaItem>.unmodifiable(reindexed),
      dirtyFields: <String>{...state.dirtyFields, 'media'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();

    final listingId = state.serverListingId;
    final mediaIds = reindexed
        .map((m) => m.mediaId)
        .whereType<String>()
        .where((id) => id.isNotEmpty)
        .toList(growable: false);
    if (listingId != null && !state.isOffline && mediaIds.isNotEmpty) {
      try {
        await _repository.reorderMedia(listingId: listingId, mediaIds: mediaIds);
      } on Object {
        // Non-fatal: order remains saved locally and will sync on next flush.
      }
    }
  }

  Future<bool> removeMedia(String localAssetId) async {
    final target = state.mediaItems
        .where((m) => m.localAssetId == localAssetId)
        .firstOrNull;
    if (target == null) return false;

    if (state.status == ListingStatus.active &&
        target.isUsableForPublish &&
        state.usableMediaCount <= 1) {
      state = state.copyWith(
        errorMessage: 'Cannot delete the final photo of an active listing.',
      );
      return false;
    }

    final remaining = state.mediaItems
        .where((m) => m.localAssetId != localAssetId)
        .toList(growable: false);
    final reindexed = <SellMediaItem>[
      for (var i = 0; i < remaining.length; i++)
        remaining[i].copyWith(sortOrder: i),
    ];
    state = state.copyWith(
      mediaItems: List<SellMediaItem>.unmodifiable(reindexed),
      clearError: true,
    );
    _scheduleLocalSave();
    _pendingBytes.remove(localAssetId);
    _uploadManager?.cancel(localAssetId);

    final remoteId = target.mediaId;
    if (remoteId != null && remoteId.isNotEmpty && !state.isOffline) {
      await _deleteRemoteMedia(remoteId);
    }
    return true;
  }

  void _updateMedia(
    String localAssetId,
    SellMediaItem Function(SellMediaItem item) transform,
  ) {
    final next = state.mediaItems
        .map((m) => m.localAssetId == localAssetId ? transform(m) : m)
        .toList(growable: false);
    state = state.copyWith(mediaItems: List<SellMediaItem>.unmodifiable(next));
  }

  // ---------------------------------------------------------------------------
  // Local 400ms debounced auto-save & reconnect server flush
  // ---------------------------------------------------------------------------

  void _scheduleLocalSave() {
    _localSaveTimer?.cancel();
    _localSaveTimer = Timer(localSaveDebounce, () {
      if (!_disposed) {
        unawaited(persistLocally());
      }
    });
  }

  Future<void> persistLocally() async {
    _localSaveTimer?.cancel();
    final now = DateTime.now().toUtc();
    final nextState = state.copyWith(lastSavedLocallyAt: now);
    state = nextState;
    await _draftCache.write(
      cacheKeyFor(nextState.localDraftId),
      nextState.toJson(),
      now: now,
    );
  }

  Future<void> discardLocalDraft() async {
    _localSaveTimer?.cancel();
    await _draftCache.delete(cacheKeyFor(state.localDraftId));
  }

  /// Throws away this draft, including the server copy when this wizard session created it.
  Future<void> discardDraft() async {
    for (final item in state.mediaItems) {
      _uploadManager?.cancel(item.localAssetId);
    }
    _pendingBytes.clear();
    _mediaPollTimer?.cancel();
    // Let a create that is already on its way finish, so its draft is not left behind.
    await _syncInFlight;
    final listingId = state.serverListingId;
    if (_createdOnServer &&
        listingId != null &&
        state.status == ListingStatus.draft) {
      try {
        await _repository.deleteListing(listingId);
      } on Object {
        // Best effort; the draft can still be deleted from My Listings.
      }
    }
    await discardLocalDraft();
  }

  /// Server draft id, creating the draft first if needed. `null` until a category is chosen, while
  /// offline, or when the server refused the draft (see [SellDraftState.errorMessage]).
  Future<String?> _ensureServerDraft() async {
    if (state.serverListingId == null) {
      await flushPendingSync();
    }
    return state.serverListingId;
  }

  /// Creates or updates the server draft from local changes. Safe to call concurrently.
  Future<bool> flushPendingSync() async {
    if (_disposed) return false;
    await persistLocally();
    while (_syncInFlight != null) {
      await _syncInFlight;
    }
    if (_disposed || state.isOffline || !state.hasCategory) {
      return false;
    }
    final run = _syncOnce();
    _syncInFlight = run;
    try {
      return await run;
    } finally {
      _syncInFlight = null;
    }
  }

  Future<bool> _syncOnce() async {
    final listingId = state.serverListingId;
    final patch = _buildFields(state.dirtyFields);
    if (listingId != null && patch.isEmpty) {
      state = state.copyWith(hasPendingSync: false);
      return true;
    }

    state = state.copyWith(isSaving: true, clearError: true);
    try {
      final Map<String, Object?> sent;
      final Map<String, Object?> response;
      if (listingId == null) {
        final create = _pendingCreate ??= (
          key: _uuid.v4(),
          payload: _buildFields(_allFields)
            ..removeWhere((key, value) => value == null),
        );
        sent = create.payload;
        response = await _repository.createDraft(
          payload: sent,
          idempotencyKey: create.key,
        );
        _pendingCreate = null;
        _createdOnServer = true;
      } else {
        sent = patch;
        response =
            await _repository.updateDraft(listingId: listingId, patch: patch);
      }
      if (_disposed) return true;

      // Anything edited while the request was in flight still has to be sent.
      final current = _buildFields(_allFields);
      final isCreate = listingId == null;
      final changed = <String>{
        for (final key in _allFields)
          if ((isCreate || sent.containsKey(key)) &&
              jsonEncode(sent[key]) != jsonEncode(current[key]))
            key,
      };
      final remaining = <String>{
        ...changed,
        ...state.dirtyFields.where((f) => !isCreate && !sent.containsKey(f)),
      };
      final sentAttributes = sent['attributes'];
      if (sentAttributes is Map<String, Object?>) {
        _serverAttributeKeys = <String>{
          for (final entry in sentAttributes.entries)
            if (entry.value != null) entry.key,
        };
      }
      state = state.copyWith(
        serverListingId: response['id']?.toString(),
        publicCode: response['publicCode']?.toString(),
        version: (response['version'] as num?)?.toInt() ?? state.version,
        status: _reopensRejected ? ListingStatus.draft : state.status,
        isSaving: false,
        dirtyFields: remaining,
        hasPendingSync: _buildFields(remaining).isNotEmpty,
        lastSyncedAt: DateTime.now().toUtc(),
      );
      await persistLocally();
      return true;
    } on DioException catch (err) {
      if (err.response != null) {
        _pendingCreate = null;
      }
      if (!_disposed) _showFailure(err);
      return false;
    }
  }

  /// The server moves a rejected listing back to draft on its first edit.
  bool get _reopensRejected => state.status == ListingStatus.rejected;

  /// Shows a server error, and marks the attribute fields it is about.
  void _showFailure(DioException err) {
    final failure = AppFailure.fromDioException(err);
    const prefix = 'attributes.';
    final fieldErrors = <String, String>{
      ...state.fieldErrors,
      for (final detail in failure.details)
        if (detail.field?.startsWith(prefix) ?? false)
          detail.field!.substring(prefix.length):
              detail.message ?? failure.message,
    };
    state = state.copyWith(
      isSaving: false,
      isPublishing: false,
      errorMessage: failure.message,
      fieldErrors: fieldErrors,
    );
  }

  /// Validates and publishes the listing via `POST /v1/listings/:id/publish`.
  ///
  /// A listing that is already live only has its changes saved.
  Future<bool> publish() async {
    if (!state.canPublish) {
      return false;
    }
    if (state.status == ListingStatus.rejected &&
        _buildFields(state.dirtyFields).isEmpty) {
      state = state.copyWith(
        errorMessage: 'Edit the listing before publishing it again.',
      );
      return false;
    }
    state = state.copyWith(
      isPublishing: true,
      clearError: true,
      fieldErrors: const <String, String>{},
    );
    try {
      var synced = await flushPendingSync();
      if (synced && state.hasPendingSync) {
        synced = await flushPendingSync();
      }
      final listingId = state.serverListingId;
      if (!synced || listingId == null) {
        state = state.copyWith(isPublishing: false);
        return false;
      }
      await _syncPhotoOrder(listingId);

      if (state.status == ListingStatus.draft) {
        final result = await _repository.publishListing(
          listingId: listingId,
          idempotencyKey: _uuid.v4(),
        );
        final parsedStatus = ListingStatus.fromJson(result['status']);
        final expiresRaw = result['expiresAt']?.toString();
        state = state.copyWith(
          status: parsedStatus.isUnknown ? ListingStatus.active : parsedStatus,
          publicCode: result['publicCode']?.toString() ?? state.publicCode,
          publishedExpiresAt: expiresRaw != null
              ? DateTime.tryParse(expiresRaw)?.toUtc()
              : null,
        );
      }
      state = state.copyWith(
        isPublishing: false,
        isPublished: true,
        hasPendingSync: false,
      );
      await discardLocalDraft();
      return true;
    } on DioException catch (err) {
      _showFailure(err);
      return false;
    }
  }

  /// Parallel uploads can reach the server out of order, so the cover photo is confirmed before
  /// publishing. The server wants every photo it holds, including failed ones.
  Future<void> _syncPhotoOrder(String listingId) async {
    final local = <String>[
      for (final item in state.mediaItems)
        if (item.mediaId?.isNotEmpty ?? false) item.mediaId!,
    ];
    if (local.length < 2) return;
    try {
      final raw = (await _repository.fetchListing(listingId))['media'];
      if (raw is! List) return;
      final remote = <String>[
        for (final m in raw.whereType<Map<Object?, Object?>>()) '${m['id']}',
      ];
      final ordered = <String>[
        ...local.where(remote.contains),
        ...remote.where((id) => !local.contains(id)),
      ];
      if (listEquals(ordered, remote)) return;
      await _repository.reorderMedia(listingId: listingId, mediaIds: ordered);
    } on Object {
      // The order is cosmetic; do not block publishing on it.
    }
  }

  static const Set<String> _allFields = <String>{
    'categoryKey',
    'listingType',
    'title',
    'description',
    'priceInr',
    'negotiable',
    'openToExchange',
    'condition',
    'attributes',
    'location',
    'locationPrecision',
    'boundary',
  };

  static final RegExp _ymdDateRegex = RegExp(r'^\d{4}-\d{2}-\d{2}$');
  static final RegExp _isoDateTimeRegex =
      RegExp(r'^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}');

  Object? _normalizeAttributeValue(String key, Object? value) {
    if (value is DateTime) {
      final local = value.isUtc ? value.toLocal() : value;
      return '${local.year.toString().padLeft(4, '0')}-'
          '${local.month.toString().padLeft(2, '0')}-'
          '${local.day.toString().padLeft(2, '0')}';
    }
    if (value is String) {
      final trimmed = value.trim();
      if (_ymdDateRegex.hasMatch(trimmed)) {
        return trimmed;
      }
      final isDateField = _dateFieldKeys.contains(key);
      if (_isoDateTimeRegex.hasMatch(trimmed) &&
          (isDateField || _dateFieldKeys.isEmpty)) {
        final parsed = DateTime.tryParse(trimmed);
        if (parsed != null) {
          final local = parsed.isUtc ? parsed.toLocal() : parsed;
          return '${local.year.toString().padLeft(4, '0')}-'
              '${local.month.toString().padLeft(2, '0')}-'
              '${local.day.toString().padLeft(2, '0')}';
        }
        return trimmed.substring(0, 10);
      }
    }
    return value;
  }

  /// Request values for [fields], leaving out any the server could not accept yet.
  Map<String, Object?> _buildFields(Set<String> fields) {
    final title = state.title.trim();
    return <String, Object?>{
      for (final field in fields)
        ...switch (field) {
          'categoryKey' when state.hasCategory => <String, Object?>{
              field: state.categoryKey,
            },
          'listingType' => <String, Object?>{field: state.listingType.wireValue},
          // The API takes titles of five characters or more.
          'title' when title.length >= 5 && !containsNonEnglishScript(title) => <String, Object?>{field: title},
          'description' when !containsNonEnglishScript(state.description) =>
              <String, Object?>{field: state.description.trim()},
          'priceInr' => <String, Object?>{
              field: state.isGiveaway ? 0 : (state.priceInr ?? 0),
            },
          'negotiable' => <String, Object?>{field: state.negotiable},
          'openToExchange' => <String, Object?>{field: state.openToExchange},
          'condition' => <String, Object?>{
              field: state.isRealEstate ? null : state.condition?.wireValue,
            },
          'attributes' => <String, Object?>{
              field: <String, Object?>{
                for (final entry in state.attributes.entries)
                  if (!(entry.value is String &&
                      containsNonEnglishScript(entry.value! as String)))
                    entry.key: _normalizeAttributeValue(entry.key, entry.value),
                for (final key in _serverAttributeKeys)
                  if (!state.attributes.containsKey(key)) key: null,
              },
            },
          'location' => <String, Object?>{
              field: <String, Object?>{
                'lat': state.location.lat,
                'lng': state.location.lng,
              },
              if (!state.isRealEstate &&
                  state.privacyRadiusM > 0 &&
                  state.anchorLocation != null) ...<String, Object?>{
                'anchorLocation': <String, Object?>{
                  'lat': state.anchorLocation!.lat,
                  'lng': state.anchorLocation!.lng,
                },
                'privacyRadiusM': state.privacyRadiusM,
              },
            },
          'locationPrecision' => <String, Object?>{
              field: state.locationPrecision.wireValue,
            },
          'boundary'
              when state.isRealEstate &&
                  state.boundaryVertices.length >= 3 &&
                  state.boundarySummary.isValid =>
            <String, Object?>{field: state.toBoundaryGeoJson()},
          'boundary'
              when state.isRealEstate &&
                  state.boundaryVertices.isEmpty &&
                  _hadRemoteBoundary =>
            <String, Object?>{field: null},
          _ => const <String, Object?>{},
        },
    };
  }

  @override
  void dispose() {
    _disposed = true;
    _localSaveTimer?.cancel();
    _mediaPollTimer?.cancel();
    _pendingBytes.clear();
    super.dispose();
  }
}

/// Family provider keyed by `draftId` for strict mode-switch isolation (`07 §3.2`).
final sellDraftControllerProvider =
    StateNotifierProvider.family<SellDraftController, SellDraftState, String>(
  (ref, draftId) {
    final locService = ref.read(locationServiceProvider);
    final gpsFix = locService.lastGpsResolution;
    final lastFix = locService.lastResolution;
    final discovery = ref.read(discoveryFilterProvider);

    SellLocationPoint? initialLocation;
    if (gpsFix != null) {
      final inferred = inferLocalityForPosition(gpsFix.position);
      initialLocation = SellLocationPoint(
        lat: gpsFix.position.latitude,
        lng: gpsFix.position.longitude,
        localityLabel: gpsFix.localityLabel ?? inferred.localityLabel,
        district: inferred.district,
      );
    } else if (lastFix != null &&
        lastFix.source == LocationFixSource.manualLocality) {
      final inferred = inferLocalityForPosition(lastFix.position);
      initialLocation = SellLocationPoint(
        lat: lastFix.position.latitude,
        lng: lastFix.position.longitude,
        localityLabel: lastFix.localityLabel ?? inferred.localityLabel,
        district: inferred.district,
      );
    } else if (discovery.center != kTechnoparkDefaultCenter ||
        (discovery.localityName != null &&
            discovery.localityName!.trim().isNotEmpty)) {
      final inferred = inferLocalityForPosition(discovery.center);
      initialLocation = SellLocationPoint(
        lat: discovery.center.latitude,
        lng: discovery.center.longitude,
        localityLabel: discovery.localityName ?? inferred.localityLabel,
        district: inferred.district,
      );
    }

    return SellDraftController(
      draftId: draftId,
      repository: ref.watch(sellRepositoryProvider),
      draftCache: ref.watch(draftDiskJsonCacheProvider),
      uploadManager: ref.watch(presignedUploadManagerProvider),
      loadCategorySchema: (categoryKey) =>
          ref.read(categorySchemaProvider(categoryKey).future),
      initialLocation: initialLocation,
    );
  },
);

