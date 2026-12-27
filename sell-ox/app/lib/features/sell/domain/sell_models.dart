import 'dart:ui' show Locale;

import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/location/geo_math.dart';
import 'package:sellox/core/utils/english_text.dart';
import 'package:sellox/core/utils/unit_pricing.dart';

/// 5-step Sell Wizard progression (`09 §1.3`).
enum SellWizardStep {
  photos(0),
  specs(1),
  location(2),
  price(3),
  review(4);

  const SellWizardStep(this.stepIndex);
  final int stepIndex;

  static SellWizardStep fromIndex(int index) {
    final clamped = index.clamp(0, SellWizardStep.values.length - 1);
    return SellWizardStep.values[clamped];
  }
}

/// Title the server stores for a draft the seller has not named yet.
const String kDraftTitlePlaceholder = 'Untitled Draft';

/// Maximum allowed manual privacy pin shift for non-Real-Estate listings (3 km).
const int kMaxPrivacyOffsetMeters = 3000;

/// Great-circle distance in metres between two [SellLocationPoint] values.
double sellLocationDistanceMeters(SellLocationPoint a, SellLocationPoint b) {
  const distance = Distance();
  return distance.as(LengthUnit.Meter, a.latLng, b.latLng);
}

/// Clamps [candidate] strictly within [maxMeters] of [anchor].
/// Returns [candidate] unchanged if already inside the radius.
SellLocationPoint clampLocationWithinRadius({
  required SellLocationPoint anchor,
  required SellLocationPoint candidate,
  double maxMeters = 3000,
}) {
  const distance = Distance();
  final actualMeters = distance.as(LengthUnit.Meter, anchor.latLng, candidate.latLng);
  if (actualMeters <= maxMeters) {
    return candidate;
  }
  final bearing = distance.bearing(anchor.latLng, candidate.latLng);
  final clampedLatLng = distance.offset(anchor.latLng, maxMeters, bearing);
  return SellLocationPoint(
    lat: clampedLatLng.latitude,
    lng: clampedLatLng.longitude,
    localityLabel: candidate.localityLabel,
    district: candidate.district,
  );
}

/// Lifecycle state for an individual photo inside the Sell Wizard.
enum SellMediaItemStatus {
  queued,
  uploading,
  processing,
  ready,
  failed;

  static SellMediaItemStatus fromString(Object? raw) {
    final normalized = raw?.toString().trim().toLowerCase();
    for (final value in SellMediaItemStatus.values) {
      if (value.name == normalized) return value;
    }
    if (normalized == 'rejected') return SellMediaItemStatus.failed;
    return SellMediaItemStatus.ready;
  }
}

/// Immutable photo descriptor in a Sell Wizard draft.
@immutable
class SellMediaItem {
  const SellMediaItem({
    required this.localAssetId,
    required this.sortOrder,
    this.mediaId,
    this.localPath,
    this.remoteUrl,
    this.fileName = 'photo.jpg',
    this.mimeType = 'image/jpeg',
    this.takenInApp = false,
    this.status = SellMediaItemStatus.queued,
    this.progress = 0.0,
    this.errorMessage,
  });

  final String localAssetId;
  final String? mediaId;
  final String? localPath;
  final String? remoteUrl;
  final String fileName;
  final String mimeType;
  final bool takenInApp;
  final int sortOrder;
  final SellMediaItemStatus status;
  final double progress;
  final String? errorMessage;

  /// The server only counts photos it has finished processing.
  bool get isUsableForPublish => status == SellMediaItemStatus.ready;

  SellMediaItem copyWith({
    String? mediaId,
    String? localPath,
    String? remoteUrl,
    String? fileName,
    String? mimeType,
    bool? takenInApp,
    int? sortOrder,
    SellMediaItemStatus? status,
    double? progress,
    String? errorMessage,
    bool clearError = false,
  }) {
    return SellMediaItem(
      localAssetId: localAssetId,
      mediaId: mediaId ?? this.mediaId,
      localPath: localPath ?? this.localPath,
      remoteUrl: remoteUrl ?? this.remoteUrl,
      fileName: fileName ?? this.fileName,
      mimeType: mimeType ?? this.mimeType,
      takenInApp: takenInApp ?? this.takenInApp,
      sortOrder: sortOrder ?? this.sortOrder,
      status: status ?? this.status,
      progress: progress ?? this.progress,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'localAssetId': localAssetId,
        if (mediaId != null) 'mediaId': mediaId,
        if (localPath != null) 'localPath': localPath,
        if (remoteUrl != null) 'remoteUrl': remoteUrl,
        'fileName': fileName,
        'mimeType': mimeType,
        'takenInApp': takenInApp,
        'sortOrder': sortOrder,
        'status': status.name,
        'progress': progress,
        if (errorMessage != null) 'errorMessage': errorMessage,
      };

  factory SellMediaItem.fromJson(Map<String, Object?> json) {
    return SellMediaItem(
      localAssetId: (json['localAssetId'] ?? json['id'] ?? '').toString(),
      mediaId: json['mediaId']?.toString() ?? json['id']?.toString(),
      localPath: json['localPath']?.toString(),
      remoteUrl: (json['remoteUrl'] ?? json['url'] ?? json['cardUrl'])?.toString(),
      fileName: (json['fileName'] ?? 'photo.jpg').toString(),
      mimeType: (json['mimeType'] ?? 'image/jpeg').toString(),
      takenInApp: json['takenInApp'] == true,
      sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
      status: SellMediaItemStatus.fromString(json['status']),
      progress: (json['progress'] as num?)?.toDouble() ?? 1.0,
      errorMessage: json['errorMessage']?.toString(),
    );
  }
}

/// Selected coordinate and human-readable locality inside Step 3.
@immutable
class SellLocationPoint {
  const SellLocationPoint({
    required this.lat,
    required this.lng,
    this.localityLabel = 'Technopark, Kazhakkoottam',
    this.district = 'Thiruvananthapuram',
  });

  final double lat;
  final double lng;
  final String localityLabel;
  final String district;

  LatLng get latLng => LatLng(lat, lng);

  bool get isInsideThiruvananthapuram =>
      ThiruvananthapuramServiceArea.contains(lat, lng);

  /// Whether `(lat, lng)` is a valid location within India (all states & UTs).
  bool get isInsideIndia => PanIndiaServiceArea.contains(lat, lng);

  SellLocationPoint copyWith({
    double? lat,
    double? lng,
    String? localityLabel,
    String? district,
  }) {
    return SellLocationPoint(
      lat: lat ?? this.lat,
      lng: lng ?? this.lng,
      localityLabel: localityLabel ?? this.localityLabel,
      district: district ?? this.district,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'lat': lat,
        'lng': lng,
        'localityLabel': localityLabel,
        'district': district,
      };

  factory SellLocationPoint.fromJson(Map<String, Object?> json) {
    return SellLocationPoint(
      lat: (json['lat'] as num?)?.toDouble() ?? 8.5581,
      lng: (json['lng'] as num?)?.toDouble() ?? 76.8816,
      localityLabel: (json['localityLabel'] ?? json['locality'] ?? 'Technopark, Kazhakkoottam')
          .toString(),
      district: (json['district'] ?? 'Thiruvananthapuram').toString(),
    );
  }
}

/// Locality autocomplete suggestion from `GET /v1/localities/search`.
@immutable
class LocalitySuggestion {
  const LocalitySuggestion({
    required this.name,
    required this.lat,
    required this.lng,
    this.district = 'Thiruvananthapuram',
  });

  final String name;
  final double lat;
  final double lng;
  final String district;

  factory LocalitySuggestion.fromJson(Map<String, Object?> json) {
    return LocalitySuggestion(
      name: (json['name'] ?? json['label'] ?? '').toString(),
      lat: (json['lat'] as num?)?.toDouble() ?? 8.5581,
      lng: (json['lng'] as num?)?.toDouble() ?? 76.8816,
      district: (json['district'] ?? 'Thiruvananthapuram').toString(),
    );
  }
}

/// Legacy Phase 1 Thiruvananthapuram bounding-box helper retained for unit tests.
abstract final class ThiruvananthapuramServiceArea {
  static const double minLat = 8.17;
  static const double maxLat = 8.89;
  static const double minLng = 76.68;
  static const double maxLng = 77.27;

  static bool contains(double lat, double lng) {
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
  }
}

/// Pan-India geographic bounding box covering mainland India, Lakshadweep,
/// and Andaman & Nicobar Islands (`6.0°N..37.6°N`, `68.0°E..97.6°E`).
abstract final class PanIndiaServiceArea {
  static const double minLat = 6.0;
  static const double maxLat = 37.6;
  static const double minLng = 68.0;
  static const double maxLng = 97.6;

  static bool contains(double lat, double lng) {
    return lat >= minLat && lat <= maxLat && lng >= minLng && lng <= maxLng;
  }
}

/// Live geodesic parcel area and self-intersection summary for `real_estate`.
@immutable
class BoundaryAreaSummary {
  const BoundaryAreaSummary({
    required this.vertexCount,
    required this.sqMeters,
    required this.cents,
    required this.sqFt,
    required this.hasIntersection,
  });

  final int vertexCount;
  final double sqMeters;
  final double cents;
  final double sqFt;
  final bool hasIntersection;

  bool get isValid => vertexCount >= 3 && !hasIntersection && sqMeters > 0;

  static const BoundaryAreaSummary empty = BoundaryAreaSummary(
    vertexCount: 0,
    sqMeters: 0,
    cents: 0,
    sqFt: 0,
    hasIntersection: false,
  );

  /// Computes area and self-intersection guard using `core/location/geo_math.dart`.
  factory BoundaryAreaSummary.fromVertices(List<LatLng> vertices) {
    if (vertices.length < 3) {
      return BoundaryAreaSummary(
        vertexCount: vertices.length,
        sqMeters: 0,
        cents: 0,
        sqFt: 0,
        hasIntersection: false,
      );
    }
    final intersects = hasSelfIntersection(vertices);
    final sqMeters = intersects ? 0.0 : sphericalPolygonAreaSqMeters(vertices);
    return BoundaryAreaSummary(
      vertexCount: vertices.length,
      sqMeters: sqMeters,
      cents: sqMetersToCents(sqMeters),
      sqFt: sqMetersToSqFt(sqMeters),
      hasIntersection: intersects,
    );
  }
}

/// Canonical mode descriptors for concrete mode picking when entering from `all`.
const List<String> kConcreteSellModes = <String>[
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
];

/// Full immutable state for a Sell / Edit Listing Wizard draft (`09 §1.3`).
@immutable
class SellDraftState {
  const SellDraftState({
    required this.localDraftId,
    this.serverListingId,
    this.publicCode,
    this.version = 1,
    this.currentStep = SellWizardStep.photos,
    this.modeKey = '',
    this.categoryKey = '',
    this.listingType = ListingType.sale,
    this.status = ListingStatus.draft,
    this.title = '',
    this.description = '',
    this.priceInr,
    this.negotiable = true,
    this.condition,
    this.openToExchange = false,
    this.attributes = const <String, Object?>{},
    this.location = const SellLocationPoint(
      lat: 8.5581,
      lng: 76.8816,
    ),
    this.locationPrecision = LocationPrecision.approximate,
    this.anchorLocation,
    this.privacyRadiusM = 0,
    this.boundaryVertices = const <LatLng>[],
    this.boundaryError,
    this.mediaItems = const <SellMediaItem>[],
    this.dirtyFields = const <String>{},
    this.isOffline = false,
    this.isLoading = false,
    this.isSaving = false,
    this.isPublishing = false,
    this.isPublished = false,
    this.hasPendingSync = false,
    this.lastSavedLocallyAt,
    this.lastSyncedAt,
    this.errorMessage,
    this.fieldErrors = const <String, String>{},
    this.rejectionReason,
    this.publishedExpiresAt,
    this.comparableMedianInr,
  });

  final String localDraftId;
  final String? serverListingId;
  final String? publicCode;
  final int version;
  final SellWizardStep currentStep;

  /// Concrete mode key (`real_estate`, `motors`, `gadgets`, `appliances`, `furniture`).
  /// Empty string means user entered from `all` and must pick a mode first.
  final String modeKey;
  final String categoryKey;
  final ListingType listingType;
  final ListingStatus status;

  final String title;
  final String description;
  final int? priceInr;
  final bool negotiable;
  final ItemCondition? condition;
  final bool openToExchange;
  final Map<String, Object?> attributes;

  final SellLocationPoint location;
  final LocationPrecision locationPrecision;
  /// Private seller anchor coordinate used solely to clamp & validate the
  /// <= 3 km privacy offset for non-Real-Estate listings. Never exposed publicly.
  final SellLocationPoint? anchorLocation;
  /// Active privacy offset radius in metres (`0`, `1000`, or `3000`).
  final int privacyRadiusM;
  final List<LatLng> boundaryVertices;
  final String? boundaryError;

  final List<SellMediaItem> mediaItems;
  final Set<String> dirtyFields;

  final bool isOffline;
  final bool isLoading;
  final bool isSaving;
  final bool isPublishing;
  final bool isPublished;
  final bool hasPendingSync;
  final DateTime? lastSavedLocallyAt;
  final DateTime? lastSyncedAt;
  final String? errorMessage;
  final Map<String, String> fieldErrors;
  final String? rejectionReason;
  final DateTime? publishedExpiresAt;
  final int? comparableMedianInr;

  bool get needsConcreteMode => modeKey.isEmpty || modeKey == 'all';
  bool get isRealEstate => modeKey == 'real_estate';
  /// Non-Real-Estate categories allow sellers to shift the public listing pin
  /// up to [kMaxPrivacyOffsetMeters] (3 km) for personal safety & privacy.
  bool get isPrivacyOffsetAllowed => !isRealEstate;
  double get privacyOffsetMeters {
    final anchor = anchorLocation;
    if (anchor == null) return 0;
    return sellLocationDistanceMeters(anchor, location);
  }
  bool get isGiveaway => listingType == ListingType.giveaway;
  bool get isCategoryLocked =>
      status == ListingStatus.active || status == ListingStatus.reserved;

  BoundaryAreaSummary get boundarySummary =>
      BoundaryAreaSummary.fromVertices(boundaryVertices);

  /// Classifies whether this draft uses per-unit (`primaryUnit`), derived area
  /// (`areaRate`), or strictly single-item (`none`) pricing.
  CategoryPricingKind get pricingKind => UnitPricingResolver.classifyCategory(
        categoryKey,
        listingType.wireValue,
      );

  /// Quantity or area divisor used for bidirectional unit pricing in Step 4.
  double? get effectiveUnitQuantity {
    final key = categoryKey.trim().toLowerCase();
    if (key == 'real_estate.land') {
      final explicit =
          UnitPricingResolver.toPositiveDouble(attributes['area_value']) ??
              UnitPricingResolver.toPositiveDouble(attributes['area_cent']) ??
              UnitPricingResolver.toPositiveDouble(
                attributes['plot_area_cents'],
              );
      if (explicit != null) return explicit;
      final summary = boundarySummary;
      return summary.isValid
          ? double.parse(summary.cents.toStringAsFixed(2))
          : null;
    }
    if (key == 'real_estate.house' ||
        key == 'real_estate.apartment' ||
        key == 'real_estate.villa') {
      return UnitPricingResolver.toPositiveDouble(
            attributes['built_up_sqft'],
          ) ??
          UnitPricingResolver.toPositiveDouble(attributes['carpet_sqft']) ??
          UnitPricingResolver.toPositiveDouble(attributes['area_sqft']);
    }
    if (key == 'real_estate.commercial_space') {
      return UnitPricingResolver.toPositiveDouble(attributes['area_value']) ??
          UnitPricingResolver.toPositiveDouble(attributes['built_up_sqft']);
    }
    if (key == 'commercial.wholesale_lot') {
      return UnitPricingResolver.toPositiveDouble(attributes['lot_quantity']) ??
          UnitPricingResolver.toPositiveDouble(attributes['quantity']);
    }
    return null;
  }

  /// Canonical singular price unit (`cent`, `acre`, `sqft`, `sqm`, `unit`, `piece`, etc.).
  String get effectivePriceUnit {
    final key = categoryKey.trim().toLowerCase();
    if (key == 'real_estate.land') {
      return UnitPricingResolver.normalizeAreaUnitLabels(
        attributes['area_unit'] ?? 'cents',
      ).singular;
    }
    if (key == 'real_estate.house' ||
        key == 'real_estate.apartment' ||
        key == 'real_estate.villa') {
      return 'sqft';
    }
    if (key == 'real_estate.commercial_space') {
      return UnitPricingResolver.normalizeAreaUnitLabels(
        attributes['area_unit'] ?? 'sqft',
      ).singular;
    }
    if (key == 'commercial.wholesale_lot') {
      return UnitPricingResolver.normalizeLotUnitLabels(
        attributes['lot_unit'] ?? 'unit',
      ).singular;
    }
    return 'unit';
  }

  /// Active entry basis in Step 4 (`perUnit` by default for `real_estate.land` SALE).
  PricingInputBasis get pricingBasis {
    if (isGiveaway || pricingKind == CategoryPricingKind.none) {
      return PricingInputBasis.total;
    }
    final raw = attributes['pricing_basis']?.toString().trim().toUpperCase();
    if (raw == 'TOTAL') return PricingInputBasis.total;
    if (raw == 'PER_UNIT') return PricingInputBasis.perUnit;
    if (categoryKey.trim().toLowerCase() == 'real_estate.land' && !isGiveaway) {
      return PricingInputBasis.perUnit;
    }
    return PricingInputBasis.total;
  }

  /// Stored or derived integer INR per-unit rate when applicable.
  int? get perUnitPriceInr {
    if (isGiveaway || pricingKind == CategoryPricingKind.none) {
      return null;
    }
    final stored =
        UnitPricingResolver.toPositiveInt(attributes['price_per_unit_inr']);
    if (stored != null) return stored;
    final qty = effectiveUnitQuantity;
    final total = priceInr;
    if (qty != null && qty > 0 && total != null && total > 0) {
      return (total / qty).round();
    }
    return null;
  }

  /// Resolves live unit-pricing display for Step 4 breakdown & Step 5 review.
  ResolvedUnitPrice? resolvedUnitPrice({Locale locale = const Locale('en')}) {
    final summary = boundarySummary;
    return UnitPricingResolver.resolve(
      categoryKey: categoryKey,
      listingType: listingType.wireValue,
      priceInr: isGiveaway ? 0 : (priceInr ?? 0),
      attributes: attributes,
      boundaryAreaCent: summary.isValid ? summary.cents : null,
      locale: locale,
    );
  }

  /// `true` while a photo is still uploading or being processed by the server.
  bool get hasPhotosInProgress => mediaItems.any(
        (m) =>
            m.status == SellMediaItemStatus.uploading ||
            m.status == SellMediaItemStatus.processing,
      );

  int get usableMediaCount =>
      mediaItems.where((m) => m.isUsableForPublish).length;

  /// Returns `true` when entered price is suspiciously low (`< 30%` of median).
  bool get showsMissingZeroWarning {
    final median = comparableMedianInr;
    final price = priceInr;
    if (isGiveaway || median == null || median <= 0 || price == null || price <= 0) {
      return false;
    }
    return price < (median * 0.30);
  }

  /// Readiness flags displayed in Step 5 (`Review & Publish`).
  bool get hasCategory => !needsConcreteMode && categoryKey.isNotEmpty;
  bool get hasNonEnglishContent =>
      containsNonEnglishScript(title) ||
      containsNonEnglishScript(description) ||
      attributesContainNonEnglish(attributes);
  bool get hasValidTitle => title.trim().length >= 5;
  bool get hasValidCondition => isRealEstate || condition != null;
  bool get hasValidPrice => isGiveaway || (priceInr != null && priceInr! > 0);
  bool get hasValidBoundary =>
      boundaryVertices.isEmpty || boundarySummary.isValid;
  bool get isInServiceArea => location.isInsideIndia;

  bool get canPublish =>
      hasCategory &&
      hasValidCondition &&
      hasValidTitle &&
      !hasNonEnglishContent &&
      hasValidPrice &&
      hasValidBoundary &&
      isInServiceArea &&
      usableMediaCount >= 1 &&
      !isOffline &&
      !isPublishing;

  SellDraftState copyWith({
    String? localDraftId,
    String? serverListingId,
    String? publicCode,
    int? version,
    SellWizardStep? currentStep,
    String? modeKey,
    String? categoryKey,
    ListingType? listingType,
    ListingStatus? status,
    String? title,
    String? description,
    int? priceInr,
    bool clearPrice = false,
    bool? negotiable,
    ItemCondition? condition,
    bool clearCondition = false,
    bool? openToExchange,
    Map<String, Object?>? attributes,
    SellLocationPoint? location,
    LocationPrecision? locationPrecision,
    SellLocationPoint? anchorLocation,
    bool clearAnchorLocation = false,
    int? privacyRadiusM,
    List<LatLng>? boundaryVertices,
    String? boundaryError,
    bool clearBoundaryError = false,
    List<SellMediaItem>? mediaItems,
    Set<String>? dirtyFields,
    bool? isOffline,
    bool? isLoading,
    bool? isSaving,
    bool? isPublishing,
    bool? isPublished,
    bool? hasPendingSync,
    DateTime? lastSavedLocallyAt,
    DateTime? lastSyncedAt,
    String? errorMessage,
    bool clearError = false,
    Map<String, String>? fieldErrors,
    String? rejectionReason,
    DateTime? publishedExpiresAt,
    int? comparableMedianInr,
  }) {
    return SellDraftState(
      localDraftId: localDraftId ?? this.localDraftId,
      serverListingId: serverListingId ?? this.serverListingId,
      publicCode: publicCode ?? this.publicCode,
      version: version ?? this.version,
      currentStep: currentStep ?? this.currentStep,
      modeKey: modeKey ?? this.modeKey,
      categoryKey: categoryKey ?? this.categoryKey,
      listingType: listingType ?? this.listingType,
      status: status ?? this.status,
      title: title ?? this.title,
      description: description ?? this.description,
      priceInr: clearPrice ? null : (priceInr ?? this.priceInr),
      negotiable: negotiable ?? this.negotiable,
      condition: clearCondition ? null : (condition ?? this.condition),
      openToExchange: openToExchange ?? this.openToExchange,
      attributes: attributes ?? this.attributes,
      location: location ?? this.location,
      locationPrecision: locationPrecision ?? this.locationPrecision,
      anchorLocation: clearAnchorLocation
          ? null
          : (anchorLocation ?? this.anchorLocation),
      privacyRadiusM: privacyRadiusM ?? this.privacyRadiusM,
      boundaryVertices: boundaryVertices ?? this.boundaryVertices,
      boundaryError:
          clearBoundaryError ? null : (boundaryError ?? this.boundaryError),
      mediaItems: mediaItems ?? this.mediaItems,
      dirtyFields: dirtyFields ?? this.dirtyFields,
      isOffline: isOffline ?? this.isOffline,
      isLoading: isLoading ?? this.isLoading,
      isSaving: isSaving ?? this.isSaving,
      isPublishing: isPublishing ?? this.isPublishing,
      isPublished: isPublished ?? this.isPublished,
      hasPendingSync: hasPendingSync ?? this.hasPendingSync,
      lastSavedLocallyAt: lastSavedLocallyAt ?? this.lastSavedLocallyAt,
      lastSyncedAt: lastSyncedAt ?? this.lastSyncedAt,
      errorMessage: clearError ? null : (errorMessage ?? this.errorMessage),
      fieldErrors: fieldErrors ?? this.fieldErrors,
      rejectionReason: rejectionReason ?? this.rejectionReason,
      publishedExpiresAt: publishedExpiresAt ?? this.publishedExpiresAt,
      comparableMedianInr: comparableMedianInr ?? this.comparableMedianInr,
    );
  }

  /// Parses a GeoJSON `Polygon` map (`{ type: 'Polygon', coordinates: [[[lng, lat], ...]] }`)
  /// returned by `GET /v1/listings/:id` into unclosed [LatLng] vertices for editing.
  static List<LatLng> parseBoundaryGeoJsonVertices(Object? rawBoundary) {
    if (rawBoundary is! Map<Object?, Object?>) {
      return const <LatLng>[];
    }
    final coords = rawBoundary['coordinates'];
    if (coords is! List<Object?> || coords.isEmpty) {
      return const <LatLng>[];
    }
    final outerRing = coords.first;
    if (outerRing is! List<Object?> || outerRing.isEmpty) {
      return const <LatLng>[];
    }
    final vertices = <LatLng>[];
    for (final pt in outerRing) {
      if (pt is List<Object?> && pt.length >= 2) {
        final lng = (pt[0] as num?)?.toDouble();
        final lat = (pt[1] as num?)?.toDouble();
        if (lat != null && lng != null) {
          vertices.add(LatLng(lat, lng));
        }
      } else if (pt is Map<Object?, Object?>) {
        final lat = (pt['lat'] as num?)?.toDouble();
        final lng = (pt['lng'] as num?)?.toDouble();
        if (lat != null && lng != null) {
          vertices.add(LatLng(lat, lng));
        }
      }
    }
    if (vertices.length >= 2) {
      final first = vertices.first;
      final last = vertices.last;
      if ((first.latitude - last.latitude).abs() < 1e-7 &&
          (first.longitude - last.longitude).abs() < 1e-7) {
        vertices.removeLast();
      }
    }
    return List<LatLng>.unmodifiable(vertices);
  }

  /// Builds canonical GeoJSON Polygon map (closed CCW ring) or `null`.
  Map<String, Object?>? toBoundaryGeoJson() {
    if (boundaryVertices.length < 3 || boundarySummary.hasIntersection) {
      return null;
    }
    final ccw = ensureClosedCounterClockwiseRing(boundaryVertices);
    return <String, Object?>{
      'type': 'Polygon',
      'coordinates': <List<List<double>>>[
        ccw
            .map((p) => <double>[p.longitude, p.latitude])
            .toList(growable: false),
      ],
    };
  }

  /// Serializes draft snapshot for `DiskJsonCache` offline auto-save.
  Map<String, Object?> toJson() => <String, Object?>{
        'localDraftId': localDraftId,
        if (serverListingId != null) 'serverListingId': serverListingId,
        if (publicCode != null) 'publicCode': publicCode,
        'version': version,
        'currentStep': currentStep.stepIndex,
        'modeKey': modeKey,
        'categoryKey': categoryKey,
        'listingType': listingType.wireValue,
        'status': status.wireValue,
        'title': title,
        'description': description,
        if (priceInr != null) 'priceInr': priceInr,
        'negotiable': negotiable,
        if (condition != null && !isRealEstate) 'condition': condition!.wireValue,
        'openToExchange': openToExchange,
        'attributes': attributes,
        'location': location.toJson(),
        'locationPrecision': locationPrecision.wireValue,
        'boundaryVertices': boundaryVertices
            .map((p) => <String, double>{'lat': p.latitude, 'lng': p.longitude})
            .toList(growable: false),
        'mediaItems': mediaItems.map((m) => m.toJson()).toList(growable: false),
        'dirtyFields': dirtyFields.toList(growable: false),
        'hasPendingSync': hasPendingSync,
        if (lastSavedLocallyAt != null)
          'lastSavedLocallyAt': lastSavedLocallyAt!.toUtc().toIso8601String(),
        if (lastSyncedAt != null)
          'lastSyncedAt': lastSyncedAt!.toUtc().toIso8601String(),
        if (rejectionReason != null) 'rejectionReason': rejectionReason,
      };

  /// Restores draft snapshot from `DiskJsonCache`.
  factory SellDraftState.fromJson(Map<String, Object?> json) {
    final modeKey = (json['modeKey'] ?? '').toString();
    final rawBoundary = json['boundaryVertices'];
    final vertices = <LatLng>[];
    if (rawBoundary is List<Object?>) {
      for (final item in rawBoundary) {
        if (item is Map<Object?, Object?>) {
          final lat = (item['lat'] as num?)?.toDouble();
          final lng = (item['lng'] as num?)?.toDouble();
          if (lat != null && lng != null) {
            vertices.add(LatLng(lat, lng));
          }
        }
      }
    }

    final rawMedia = json['mediaItems'];
    final media = <SellMediaItem>[];
    if (rawMedia is List<Object?>) {
      for (final item in rawMedia) {
        if (item is Map<Object?, Object?>) {
          media.add(SellMediaItem.fromJson(Map<String, Object?>.from(item)));
        }
      }
    }

    final rawAttrs = json['attributes'];
    final attrs = rawAttrs is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawAttrs)
        : const <String, Object?>{};

    final rawDirty = json['dirtyFields'];
    final dirty = <String>{
      if (rawDirty is List<Object?>)
        for (final d in rawDirty)
          if (d != null) d.toString(),
    };

    final rawLoc = json['location'];
    final location = rawLoc is Map<Object?, Object?>
        ? SellLocationPoint.fromJson(Map<String, Object?>.from(rawLoc))
        : const SellLocationPoint(lat: 8.5581, lng: 76.8816);

    final rawCondition = json['condition'];
    final condition = (modeKey == 'real_estate' || rawCondition == null)
        ? null
        : ItemCondition.fromJson(rawCondition);

    final savedAtRaw = json['lastSavedLocallyAt']?.toString();
    final syncedAtRaw = json['lastSyncedAt']?.toString();

    return SellDraftState(
      localDraftId: (json['localDraftId'] ?? '').toString(),
      serverListingId: json['serverListingId']?.toString(),
      publicCode: json['publicCode']?.toString(),
      version: (json['version'] as num?)?.toInt() ?? 1,
      currentStep: SellWizardStep.fromIndex((json['currentStep'] as num?)?.toInt() ?? 0),
      modeKey: modeKey,
      categoryKey: (json['categoryKey'] ?? '').toString(),
      listingType: ListingType.fromJson(json['listingType']),
      status: ListingStatus.fromJson(json['status']),
      title: (json['title'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      priceInr: (json['priceInr'] as num?)?.toInt(),
      negotiable: json['negotiable'] != false,
      condition: condition?.isUnknown == true ? null : condition,
      openToExchange: json['openToExchange'] == true,
      attributes: attrs,
      location: location,
      locationPrecision: LocationPrecision.fromJson(json['locationPrecision']).isUnknown
          ? LocationPrecision.approximate
          : LocationPrecision.fromJson(json['locationPrecision']),
      boundaryVertices: List<LatLng>.unmodifiable(vertices),
      mediaItems: List<SellMediaItem>.unmodifiable(media),
      dirtyFields: Set<String>.unmodifiable(dirty),
      hasPendingSync: json['hasPendingSync'] == true,
      lastSavedLocallyAt:
          savedAtRaw != null ? DateTime.tryParse(savedAtRaw)?.toUtc() : null,
      lastSyncedAt:
          syncedAtRaw != null ? DateTime.tryParse(syncedAtRaw)?.toUtc() : null,
      rejectionReason: json['rejectionReason']?.toString(),
    );
  }
}

