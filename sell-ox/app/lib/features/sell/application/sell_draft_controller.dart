import 'dart:async';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/upload/presigned_upload_manager.dart';
import 'package:sellox/core/location/geo_math.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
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
    this.localSaveDebounce = const Duration(milliseconds: 400),
    String? initialModeKey,
    String? initialCategoryKey,
    Uuid? uuid,
  })  : _repository = repository,
        _draftCache = draftCache,
        _uploadManager = uploadManager,
        _uuid = uuid ?? const Uuid(),
        super(
          SellDraftState(
            localDraftId: draftId,
            modeKey: _normalizeConcreteMode(initialModeKey),
            categoryKey: initialCategoryKey?.trim() ?? '',
          ),
        );

  final SellRepository _repository;
  final DiskJsonCache _draftCache;
  final PresignedUploadManager? _uploadManager;
  final Duration localSaveDebounce;
  final Uuid _uuid;

  Timer? _localSaveTimer;
  String? _createIdempotencyKey;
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
    }
  }

  void _mergeRemoteListing(Map<String, Object?> remote) {
    final modeKey = (remote['modeKey'] ?? state.modeKey).toString();
    final rawStatus = ListingStatus.fromJson(remote['status']);
    final rawType = ListingType.fromJson(remote['listingType']);
    final rawPrecision = LocationPrecision.fromJson(remote['locationPrecision']);
    final rawCond = modeKey == 'real_estate'
        ? null
        : ItemCondition.fromJson(remote['condition']);

    final rawMedia = remote['media'];
    final media = <SellMediaItem>[];
    if (rawMedia is List<Object?>) {
      var idx = 0;
      for (final item in rawMedia.whereType<Map<Object?, Object?>>()) {
        final m = Map<String, Object?>.from(item);
        media.add(
          SellMediaItem(
            localAssetId: (m['id'] ?? 'remote_$idx').toString(),
            mediaId: m['id']?.toString(),
            remoteUrl: (m['cardUrl'] ?? m['url'] ?? m['thumbUrl'])?.toString(),
            takenInApp: m['takenInApp'] == true,
            sortOrder: (m['sortOrder'] as num?)?.toInt() ?? idx,
            status: SellMediaItemStatus.fromString(m['status']),
            progress: 1.0,
          ),
        );
        idx++;
      }
    }

    final rawLoc = remote['location'];
    final loc = rawLoc is Map<Object?, Object?>
        ? SellLocationPoint.fromJson(Map<String, Object?>.from(rawLoc))
        : state.location;

    final rawAttrs = remote['attributes'];
    final remoteAttrs = rawAttrs is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawAttrs)
        : state.attributes;

    state = state.copyWith(
      serverListingId: remote['id']?.toString() ?? state.serverListingId,
      publicCode: remote['publicCode']?.toString() ?? state.publicCode,
      version: (remote['version'] as num?)?.toInt() ?? state.version,
      modeKey: modeKey,
      categoryKey: (remote['categoryKey'] ?? state.categoryKey).toString(),
      status: rawStatus.isUnknown ? state.status : rawStatus,
      listingType: rawType.isUnknown ? state.listingType : rawType,
      title: state.dirtyFields.contains('title')
          ? state.title
          : (remote['title'] ?? state.title).toString(),
      description: state.dirtyFields.contains('description')
          ? state.description
          : (remote['description'] ?? state.description).toString(),
      priceInr: state.dirtyFields.contains('priceInr')
          ? state.priceInr
          : ((remote['priceInr'] as num?)?.toInt() ?? state.priceInr),
      negotiable: remote['negotiable'] is bool
          ? remote['negotiable']! as bool
          : state.negotiable,
      openToExchange: remote['openToExchange'] is bool
          ? remote['openToExchange']! as bool
          : state.openToExchange,
      condition: modeKey == 'real_estate'
          ? null
          : (rawCond == null || rawCond.isUnknown ? state.condition : rawCond),
      clearCondition: modeKey == 'real_estate',
      attributes: state.dirtyFields.contains('attributes')
          ? state.attributes
          : remoteAttrs,
      location: state.dirtyFields.contains('location') ? state.location : loc,
      locationPrecision: rawPrecision.isUnknown
          ? state.locationPrecision
          : rawPrecision,
      mediaItems: media.isNotEmpty ? media : state.mediaItems,
      rejectionReason: remote['rejectionReason']?.toString(),
      isLoading: false,
      lastSyncedAt: DateTime.now().toUtc(),
    );
  }

  // ---------------------------------------------------------------------------
  // Wizard navigation & offline state
  // ---------------------------------------------------------------------------

  void goToStep(SellWizardStep step) {
    if (state.currentStep == step) return;
    state = state.copyWith(currentStep: step, clearError: true);
    _scheduleLocalSave();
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
    if (wasOffline && !isOffline && state.hasPendingSync) {
      unawaited(flushPendingSync());
    }
  }

  // ---------------------------------------------------------------------------
  // Field updates (with 400ms debounced local offline auto-save)
  // ---------------------------------------------------------------------------

  void selectMode(String modeKey) {
    final normalized = _normalizeConcreteMode(modeKey);
    if (state.isCategoryLocked || normalized.isEmpty) return;
    final isRe = normalized == 'real_estate';
    final nextDirty = <String>{...state.dirtyFields, 'modeKey', 'categoryKey'};
    state = state.copyWith(
      modeKey: normalized,
      categoryKey: state.modeKey == normalized ? state.categoryKey : '',
      clearCondition: isRe,
      boundaryVertices: isRe ? state.boundaryVertices : const <LatLng>[],
      clearBoundaryError: !isRe,
      dirtyFields: nextDirty,
      hasPendingSync: true,
      clearError: true,
    );
    _scheduleLocalSave();
  }

  void selectCategory(String categoryKey) {
    if (state.isCategoryLocked) return;
    final mode = categoryKey.contains('.')
        ? categoryKey.split('.').first
        : state.modeKey;
    final isRe = mode == 'real_estate';
    state = state.copyWith(
      modeKey: mode,
      categoryKey: categoryKey,
      clearCondition: isRe,
      dirtyFields: <String>{...state.dirtyFields, 'categoryKey'},
      hasPendingSync: true,
      clearError: true,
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

  void setAttribute(String key, Object? value) {
    final nextAttrs = Map<String, Object?>.from(state.attributes);
    if (value == null || (value is String && value.isEmpty)) {
      nextAttrs.remove(key);
    } else {
      nextAttrs[key] = value;
    }
    final nextErrors = Map<String, String>.from(state.fieldErrors)..remove(key);
    state = state.copyWith(
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      fieldErrors: nextErrors,
      dirtyFields: <String>{...state.dirtyFields, 'attributes'},
      hasPendingSync: true,
    );
    _scheduleLocalSave();
  }

  void setPriceInr(int? priceInr) {
    if (state.isGiveaway) {
      state = state.copyWith(priceInr: 0);
      return;
    }
    state = state.copyWith(
      priceInr: priceInr,
      clearPrice: priceInr == null,
      dirtyFields: <String>{...state.dirtyFields, 'priceInr'},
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
    if (useSqFt) {
      nextAttrs['area_value'] = double.parse(summary.sqFt.toStringAsFixed(0));
      nextAttrs['area_unit'] = 'sqft';
    } else {
      nextAttrs['area_value'] = double.parse(summary.cents.toStringAsFixed(2));
      nextAttrs['area_unit'] = 'cents';
    }
    state = state.copyWith(
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      dirtyFields: <String>{...state.dirtyFields, 'attributes'},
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
    final nextOrder = state.mediaItems.length;
    final queued = SellMediaItem(
      localAssetId: localAssetId,
      localPath: localPath,
      fileName: fileName,
      mimeType: mimeType,
      takenInApp: takenInApp,
      sortOrder: nextOrder,
      status: SellMediaItemStatus.uploading,
    );
    state = state.copyWith(
      mediaItems: List<SellMediaItem>.unmodifiable(<SellMediaItem>[
        ...state.mediaItems,
        queued,
      ]),
    );
    _scheduleLocalSave();

    final manager = _uploadManager;
    if (manager == null) {
      _updateMedia(
        localAssetId,
        (m) => m.copyWith(
          status: SellMediaItemStatus.failed,
          errorMessage: 'Upload service unavailable.',
        ),
      );
      return;
    }

    final sub = manager.states.listen((map) {
      final uploadState = map[localAssetId];
      if (uploadState == null || _disposed) return;
      final mappedStatus = switch (uploadState.stage) {
        MediaUploadStage.queued => SellMediaItemStatus.queued,
        MediaUploadStage.presigning ||
        MediaUploadStage.uploading ||
        MediaUploadStage.confirming =>
          SellMediaItemStatus.uploading,
        MediaUploadStage.processing => SellMediaItemStatus.processing,
        MediaUploadStage.cancelled ||
        MediaUploadStage.failed =>
          SellMediaItemStatus.failed,
      };
      _updateMedia(
        localAssetId,
        (m) => m.copyWith(
          mediaId: uploadState.mediaId,
          status: mappedStatus,
          progress: uploadState.progress,
          errorMessage: uploadState.failure?.message,
          clearError: mappedStatus != SellMediaItemStatus.failed,
        ),
      );
    });

    try {
      final result = await manager.enqueue(
        UploadTaskRequest(
          localAssetId: localAssetId,
          fileName: fileName,
          mimeType: mimeType,
          bytes: bytes,
          purpose: 'LISTING',
          takenInApp: takenInApp,
          idempotencyKey: _uuid.v4(),
        ),
      );
      if (!_disposed) {
        if (result.stage == MediaUploadStage.processing &&
            result.mediaId != null) {
          _updateMedia(
            localAssetId,
            (m) => m.copyWith(
              mediaId: result.mediaId,
              status: SellMediaItemStatus.ready,
              progress: 1.0,
              clearError: true,
            ),
          );
        } else {
          _updateMedia(
            localAssetId,
            (m) => m.copyWith(
              status: SellMediaItemStatus.failed,
              errorMessage: result.failure?.message ?? 'Upload failed',
            ),
          );
        }
        _scheduleLocalSave();
      }
    } finally {
      await sub.cancel();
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

    if (state.status == ListingStatus.active && state.usableMediaCount <= 1) {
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

    final remoteId = target.mediaId;
    if (remoteId != null && remoteId.isNotEmpty && !state.isOffline) {
      try {
        await _repository.deleteMedia(remoteId);
      } on Object {
        // Ignore transient delete errors.
      }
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

  /// Creates or updates server draft from local changes (called on reconnect or Save).
  Future<bool> flushPendingSync() async {
    await persistLocally();
    if (state.isOffline || !state.hasCategory) {
      return false;
    }

    state = state.copyWith(isSaving: true, clearError: true);
    try {
      final payload = _buildPayload();
      if (state.serverListingId == null) {
        _createIdempotencyKey ??= _uuid.v4();
        final created = await _repository.createDraft(
          payload: payload,
          idempotencyKey: _createIdempotencyKey!,
        );
        state = state.copyWith(
          serverListingId: created['id']?.toString(),
          publicCode: created['publicCode']?.toString(),
          version: (created['version'] as num?)?.toInt() ?? 1,
          isSaving: false,
          hasPendingSync: false,
          dirtyFields: const <String>{},
          lastSyncedAt: DateTime.now().toUtc(),
        );
      } else {
        final updated = await _repository.updateDraft(
          listingId: state.serverListingId!,
          patch: <String, Object?>{
            ...payload,
            'version': state.version,
          },
        );
        state = state.copyWith(
          version: (updated['version'] as num?)?.toInt() ?? state.version + 1,
          isSaving: false,
          hasPendingSync: false,
          dirtyFields: const <String>{},
          lastSyncedAt: DateTime.now().toUtc(),
        );
      }
      await persistLocally();
      return true;
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      state = state.copyWith(
        isSaving: false,
        errorMessage: failure.message,
      );
      return false;
    }
  }

  /// Validates and publishes the listing via `POST /v1/listings/:id/publish`.
  Future<bool> publish() async {
    if (!state.canPublish) {
      return false;
    }
    state = state.copyWith(isPublishing: true, clearError: true);
    try {
      final synced = await flushPendingSync();
      if (!synced || state.serverListingId == null) {
        state = state.copyWith(isPublishing: false);
        return false;
      }

      final result = await _repository.publishListing(
        listingId: state.serverListingId!,
        idempotencyKey: _uuid.v4(),
      );
      final parsedStatus = ListingStatus.fromJson(result['status']);
      final expiresRaw = result['expiresAt']?.toString();
      state = state.copyWith(
        status: parsedStatus.isUnknown ? ListingStatus.active : parsedStatus,
        publicCode: result['publicCode']?.toString() ?? state.publicCode,
        publishedExpiresAt:
            expiresRaw != null ? DateTime.tryParse(expiresRaw)?.toUtc() : null,
        isPublishing: false,
        isPublished: true,
        hasPendingSync: false,
      );
      await discardLocalDraft();
      return true;
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      state = state.copyWith(
        isPublishing: false,
        errorMessage: failure.message,
      );
      return false;
    }
  }

  Map<String, Object?> _buildPayload() {
    final boundaryGeoJson = state.toBoundaryGeoJson();
    final mediaIds = state.mediaItems
        .map((m) => m.mediaId)
        .whereType<String>()
        .where((id) => id.isNotEmpty)
        .toList(growable: false);

    return <String, Object?>{
      'modeKey': state.modeKey,
      'categoryKey': state.categoryKey,
      'listingType': state.listingType.wireValue,
      'title': state.title.trim(),
      'description': state.description.trim(),
      'priceInr': state.isGiveaway ? 0 : (state.priceInr ?? 0),
      'negotiable': state.negotiable,
      'openToExchange': state.openToExchange,
      'condition': state.isRealEstate ? null : state.condition?.wireValue,
      'attributes': state.attributes,
      'location': <String, Object?>{
        'lat': state.location.lat,
        'lng': state.location.lng,
        'locality': state.location.localityLabel,
      },
      'locationPrecision': state.locationPrecision.wireValue,
      if (boundaryGeoJson != null) 'boundary': boundaryGeoJson,
      if (mediaIds.isNotEmpty) 'mediaIds': mediaIds,
    };
  }

  @override
  void dispose() {
    _disposed = true;
    _localSaveTimer?.cancel();
    super.dispose();
  }
}

/// Family provider keyed by `draftId` for strict mode-switch isolation (`07 §3.2`).
final sellDraftControllerProvider =
    StateNotifierProvider.family<SellDraftController, SellDraftState, String>(
  (ref, draftId) {
    return SellDraftController(
      draftId: draftId,
      repository: ref.watch(sellRepositoryProvider),
      draftCache: ref.watch(draftDiskJsonCacheProvider),
      uploadManager: ref.watch(presignedUploadManagerProvider),
    );
  },
);

