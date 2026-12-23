import 'dart:math' as math;
import 'dart:ui' show Locale;

import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/models.dart' show PricePerUnitDisplay;
import 'package:sellox/core/location/geo_math.dart';
import 'package:sellox/core/utils/unit_pricing.dart';

/// Media attachment belonging to a listing detail view.
@immutable
class ListingMediaItem {
  const ListingMediaItem({
    required this.id,
    required this.url,
    this.thumbUrl,
    this.blurHash,
    this.takenInApp = false,
    this.capturedAt,
    this.mediaType = 'IMAGE',
  });

  final String id;
  final String url;
  final String? thumbUrl;
  final String? blurHash;
  final bool takenInApp;
  final DateTime? capturedAt;
  final String mediaType;

  bool get isVideo => mediaType.toUpperCase() == 'VIDEO';

  factory ListingMediaItem.fromJson(Map<String, Object?> json) {
    final variants = json['variants'];
    String url = (json['url'] ?? '').toString();
    String? thumbUrl = json['thumbUrl']?.toString();
    if (variants is Map<Object?, Object?>) {
      url = (variants['full1440'] ??
              variants['full1600'] ??
              variants['card720'] ??
              variants['thumb320'] ??
              url)
          .toString();
      thumbUrl ??= (variants['card720'] ?? variants['thumb320'])?.toString();
    }
    final capturedRaw = json['capturedAt']?.toString();
    return ListingMediaItem(
      id: (json['id'] ?? '').toString(),
      url: url,
      thumbUrl: thumbUrl,
      blurHash: json['blurHash']?.toString(),
      takenInApp: json['takenInApp'] == true,
      capturedAt: capturedRaw != null ? DateTime.tryParse(capturedRaw) : null,
      mediaType: (json['type'] ?? json['mediaType'] ?? 'IMAGE').toString(),
    );
  }
}

/// Lat/lng coordinate point used for plot boundaries and map previews.
@immutable
class ListingGeoPoint {
  const ListingGeoPoint({required this.lat, required this.lng});

  final double lat;
  final double lng;
}

/// Public seller trust summary shown on Listing Detail (zero raw phone/email).
@immutable
class ListingSellerSummary {
  const ListingSellerSummary({
    required this.id,
    required this.displayName,
    this.avatarUrl,
    this.localityName,
    this.memberSince,
    this.verifications = const <String>[],
    this.ratingAvg,
    this.ratingCount = 0,
    this.soldCount = 0,
    this.responseTimeMinutes,
  });

  final String id;
  final String displayName;
  final String? avatarUrl;
  final String? localityName;
  final DateTime? memberSince;
  final List<String> verifications;
  final double? ratingAvg;
  final int ratingCount;
  final int soldCount;
  final int? responseTimeMinutes;

  factory ListingSellerSummary.fromJson(Map<Object?, Object?> json) {
    final map = Map<String, Object?>.from(json);
    final rawVerif = map['verifications'];
    final verifs = <String>[];
    if (rawVerif is List<Object?>) {
      for (final item in rawVerif) {
        if (item != null) verifs.add(item.toString());
      }
    }
    final memberRaw = map['memberSince']?.toString();
    return ListingSellerSummary(
      id: (map['id'] ?? '').toString(),
      displayName: (map['displayName'] ?? 'Seller').toString(),
      avatarUrl: map['avatarUrl']?.toString(),
      localityName: map['localityName']?.toString(),
      memberSince: memberRaw != null ? DateTime.tryParse(memberRaw) : null,
      verifications: verifs,
      ratingAvg: (map['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (map['ratingCount'] as num?)?.toInt() ?? 0,
      soldCount: (map['soldCount'] as num?)?.toInt() ?? 0,
      responseTimeMinutes: (map['responseTimeMinutes'] as num?)?.toInt(),
    );
  }
}

/// Lightweight similar listing item shown in the bottom rail.
@immutable
class SimilarListingItem {
  const SimilarListingItem({
    required this.id,
    required this.title,
    required this.priceInr,
    this.listingType = 'SALE',
    this.localityName,
    this.distanceMeters,
    this.thumbnailUrl,
  });

  final String id;
  final String title;
  final int priceInr;
  final String listingType;
  final String? localityName;
  final num? distanceMeters;
  final String? thumbnailUrl;

  factory SimilarListingItem.fromJson(Map<String, Object?> json) {
    final priceObj = json['price'];
    int amount = (json['priceInr'] as num?)?.toInt() ?? 0;
    String lType = (json['listingType'] ?? 'SALE').toString();
    if (priceObj is Map<Object?, Object?>) {
      amount = (priceObj['amountInr'] as num?)?.toInt() ?? amount;
      lType = (priceObj['listingType'] ?? lType).toString();
    }
    String? thumbUrl = json['thumbnailUrl']?.toString();
    final thumbObj = json['thumbnail'];
    if (thumbUrl == null && thumbObj is Map<Object?, Object?>) {
      final variants = thumbObj['variants'];
      if (variants is Map<Object?, Object?>) {
        thumbUrl = (variants['card720'] ?? variants['thumb320'])?.toString();
      } else {
        thumbUrl = thumbObj['url']?.toString();
      }
    }
    return SimilarListingItem(
      id: (json['id'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      priceInr: amount,
      listingType: lType,
      localityName: json['localityName']?.toString(),
      distanceMeters: json['distanceMeters'] as num?,
      thumbnailUrl: thumbUrl,
    );
  }
}

/// Full listing detail DTO hydrated from `GET /v1/listings/:id`.
@immutable
class ListingDetailModel {
  const ListingDetailModel({
    required this.id,
    required this.modeKey,
    required this.categoryKey,
    required this.title,
    required this.description,
    required this.priceInr,
    required this.publicLat,
    required this.publicLng,
    required this.seller,
    this.publicCode,
    this.listingType = 'SALE',
    this.isNegotiable = false,
    this.openToExchange = false,
    this.status = 'ACTIVE',
    this.condition,
    this.localityName = '',
    this.distanceMeters,
    this.locationPrecision = 'APPROXIMATE',
    this.approxRadiusMeters = 350,
    this.boundary = const <ListingGeoPoint>[],
    this.attributes = const <String, Object?>{},
    this.media = const <ListingMediaItem>[],
    this.viewsCount = 0,
    this.savesCount = 0,
    this.isWatched = false,
    this.isOwner = false,
    this.conversationId,
    this.priceVerdict,
    this.pricePerUnit,
    this.createdAt,
  });

  final String id;
  final String? publicCode;
  final String modeKey;
  final String categoryKey;
  final String title;
  final String description;
  final int priceInr;
  final String listingType;
  final bool isNegotiable;
  final bool openToExchange;
  final String status;
  final String? condition;
  final String localityName;
  final num? distanceMeters;
  final double publicLat;
  final double publicLng;
  final String locationPrecision;
  final int approxRadiusMeters;
  final List<ListingGeoPoint> boundary;
  final Map<String, Object?> attributes;
  final List<ListingMediaItem> media;
  final ListingSellerSummary seller;
  final int viewsCount;
  final int savesCount;
  final bool isWatched;
  final bool isOwner;
  final String? conversationId;
  final String? priceVerdict;
  final PricePerUnitDisplay? pricePerUnit;
  final DateTime? createdAt;

  bool get isApproximate => locationPrecision.toUpperCase() != 'EXACT';
  bool get isActive => status.toUpperCase() == 'ACTIVE';
  bool get isSold => status.toUpperCase() == 'SOLD';

  /// Resolves per-unit pricing for unit/area categories, or `null` for discrete products.
  ResolvedUnitPrice? resolveUnitPricing({Locale locale = const Locale('en')}) {
    double? boundaryCent;
    if (boundary.length >= 3) {
      final sqM = polygonAreaSqMeters(
        boundary
            .map((p) => LatLng(p.lat, p.lng))
            .toList(growable: false),
      );
      if (sqM > 0) {
        boundaryCent = sqMetersToCents(sqM);
      }
    }
    return UnitPricingResolver.resolve(
      categoryKey: categoryKey,
      listingType: listingType,
      priceInr: priceInr,
      attributes: attributes,
      boundaryAreaCent: boundaryCent,
      serverPricePerUnit: pricePerUnit,
      locale: locale,
    );
  }

  factory ListingDetailModel.fromJson(Map<String, Object?> json) {
    final priceObj = json['price'];
    int priceInr = (json['priceInr'] as num?)?.toInt() ?? 0;
    String listingType = (json['listingType'] ?? 'SALE').toString();
    bool negotiable = json['isNegotiable'] == true;
    bool exchange = json['openToExchange'] == true;
    PricePerUnitDisplay? parsedPricePerUnit;
    if (priceObj is Map<Object?, Object?>) {
      priceInr = (priceObj['amountInr'] as num?)?.toInt() ?? priceInr;
      listingType = (priceObj['listingType'] ?? listingType).toString();
      negotiable = priceObj['isNegotiable'] == true ||
          priceObj['negotiable'] == true ||
          negotiable;
      exchange = priceObj['openToExchange'] == true || exchange;
      final rawPpu = priceObj['pricePerUnit'];
      if (rawPpu is Map<Object?, Object?> &&
          rawPpu['value'] is num &&
          rawPpu['unit'] != null &&
          rawPpu['formatted'] != null) {
        parsedPricePerUnit = PricePerUnitDisplay.fromJson(
          Map<String, dynamic>.from(rawPpu),
        );
      }
    }

    final pubPoint = json['publicPoint'] ?? json['publicLocation'];
    double lat = (json['publicLat'] as num?)?.toDouble() ?? 8.5581;
    double lng = (json['publicLng'] as num?)?.toDouble() ?? 76.8816;
    if (pubPoint is Map<Object?, Object?>) {
      lat = (pubPoint['lat'] as num?)?.toDouble() ?? lat;
      lng = (pubPoint['lng'] as num?)?.toDouble() ?? lng;
    }

    final rawBoundary = json['boundary'];
    final boundary = <ListingGeoPoint>[];
    // The API sends a GeoJSON Polygon: outer ring first, positions as [lng, lat].
    if (rawBoundary is Map<Object?, Object?>) {
      final rings = rawBoundary['coordinates'];
      if (rings is List<Object?> && rings.isNotEmpty) {
        final ring = rings.first;
        if (ring is List<Object?>) {
          for (final p in ring) {
            if (p is List<Object?> && p.length >= 2) {
              final pLng = (p[0] as num?)?.toDouble();
              final pLat = (p[1] as num?)?.toDouble();
              if (pLat != null && pLng != null) {
                boundary.add(ListingGeoPoint(lat: pLat, lng: pLng));
              }
            }
          }
        }
      }
    } else if (rawBoundary is List<Object?>) {
      for (final p in rawBoundary) {
        if (p is Map<Object?, Object?>) {
          final pLat = (p['lat'] as num?)?.toDouble();
          final pLng = (p['lng'] as num?)?.toDouble();
          if (pLat != null && pLng != null) {
            boundary.add(ListingGeoPoint(lat: pLat, lng: pLng));
          }
        }
      }
    }

    final rawMedia = json['media'];
    final media = <ListingMediaItem>[];
    if (rawMedia is List<Object?>) {
      for (final m in rawMedia) {
        if (m is Map<Object?, Object?>) {
          media.add(ListingMediaItem.fromJson(Map<String, Object?>.from(m)));
        }
      }
    }

    final rawAttrs = json['attributes'];
    final attrs = <String, Object?>{};
    if (rawAttrs is Map<Object?, Object?>) {
      for (final entry in rawAttrs.entries) {
        if (entry.key != null) {
          attrs[entry.key.toString()] = entry.value;
        }
      }
    }

    final viewerCtx = json['viewerContext'];
    bool isWatched = json['isWatched'] == true;
    bool isOwner = json['isOwner'] == true;
    String? convId = json['conversationId']?.toString();
    if (viewerCtx is Map<Object?, Object?>) {
      isWatched = viewerCtx['isWatched'] == true || isWatched;
      isOwner = viewerCtx['isOwner'] == true || isOwner;
      convId ??= viewerCtx['conversationId']?.toString();
    }

    final rawSeller = json['seller'];
    final seller = rawSeller is Map<Object?, Object?>
        ? ListingSellerSummary.fromJson(rawSeller)
        : const ListingSellerSummary(id: '', displayName: 'Seller');

    final createdRaw = (json['publishedAt'] ?? json['createdAt'])?.toString();

    return ListingDetailModel(
      id: (json['id'] ?? '').toString(),
      publicCode: json['publicCode']?.toString(),
      modeKey: (json['modeKey'] ?? 'all').toString(),
      categoryKey: (json['categoryKey'] ?? '').toString(),
      title: (json['title'] ?? '').toString(),
      description: (json['description'] ?? '').toString(),
      priceInr: priceInr,
      listingType: listingType,
      isNegotiable: negotiable,
      openToExchange: exchange,
      status: (json['status'] ?? 'ACTIVE').toString(),
      condition: json['condition']?.toString(),
      localityName: (json['localityName'] ?? '').toString(),
      distanceMeters: json['distanceMeters'] as num?,
      publicLat: lat,
      publicLng: lng,
      locationPrecision: (json['locationPrecision'] ?? 'APPROXIMATE').toString(),
      approxRadiusMeters:
          ((json['approxRadiusMeters'] as num?)?.toInt() ?? 350).clamp(150, 1000),
      boundary: boundary,
      attributes: attrs,
      media: media,
      seller: seller,
      viewsCount: (json['viewsCount'] as num?)?.toInt() ?? 0,
      savesCount: (json['savesCount'] as num?)?.toInt() ?? 0,
      isWatched: isWatched,
      isOwner: isOwner,
      conversationId: convId,
      priceVerdict: json['priceVerdict']?.toString(),
      pricePerUnit: parsedPricePerUnit,
      createdAt: createdRaw != null ? DateTime.tryParse(createdRaw) : null,
    );
  }
}

/// Pure Dart real-estate land area converter (`1 cent = 435.6 sqft`, `1 acre = 100 cents`).
@immutable
class LandAreaConversion {
  const LandAreaConversion({
    required this.sqft,
    required this.cents,
    required this.acres,
    this.inrPerCent,
    this.inrPerSqft,
  });

  static const double sqftPerCent = 435.6;
  static const double centsPerAcre = 100.0;

  final double sqft;
  final double cents;
  final double acres;
  final int? inrPerCent;
  final int? inrPerSqft;

  static LandAreaConversion? fromAttributes(
    Map<String, Object?> attributes, {
    required int priceInr,
  }) {
    final normalizedSqft = _toDouble(attributes['area_sqft_normalized']) ??
        _toDouble(attributes['built_up_sqft']) ??
        _toDouble(attributes['builtup_area_sqft']) ??
        _toDouble(attributes['area_sqft']);
    final rawCents = _toDouble(attributes['area_cents']) ??
        _toDouble(attributes['cents']) ??
        _toDouble(attributes['plot_area_cents']);
    final rawAcres =
        _toDouble(attributes['area_acres']) ?? _toDouble(attributes['acres']);
    final areaVal = _toDouble(attributes['area_value']);
    final areaUnit =
        UnitPricingResolver.normalizeAreaUnitLabels(attributes['area_unit'])
            .singular;

    double? sqft = normalizedSqft;
    if (sqft == null && areaVal != null && areaVal > 0) {
      sqft = switch (areaUnit) {
        'acre' => areaVal * centsPerAcre * sqftPerCent,
        'sqft' => areaVal,
        'sqm' => areaVal * GeoMath.sqFtPerSqMeter,
        _ => areaVal * sqftPerCent,
      };
    }
    if (sqft == null && rawCents != null) {
      sqft = rawCents * sqftPerCent;
    } else if (sqft == null && rawAcres != null) {
      sqft = rawAcres * centsPerAcre * sqftPerCent;
    }

    if (sqft == null || sqft <= 0) return null;

    final cents = sqft / sqftPerCent;
    final acres = cents / centsPerAcre;
    return LandAreaConversion(
      sqft: sqft,
      cents: cents,
      acres: acres,
      inrPerCent: priceInr > 0 && cents > 0 ? (priceInr / cents).round() : null,
      inrPerSqft: priceInr > 0 && sqft > 0 ? (priceInr / sqft).round() : null,
    );
  }

  static double? _toDouble(Object? value) {
    if (value is num) return value.toDouble();
    if (value is String) return double.tryParse(value.trim());
    return null;
  }
}

/// Pure Dart reducing-balance EMI estimator for `motors` listings.
@immutable
class MotorsEmiEstimate {
  const MotorsEmiEstimate({
    required this.monthlyEmi,
    required this.totalPayable,
    required this.totalInterest,
  });

  final int monthlyEmi;
  final int totalPayable;
  final int totalInterest;

  static MotorsEmiEstimate calculate({
    required int principalInr,
    required double annualRatePercent,
    required int tenureMonths,
  }) {
    if (principalInr <= 0 || tenureMonths <= 0) {
      return const MotorsEmiEstimate(
        monthlyEmi: 0,
        totalPayable: 0,
        totalInterest: 0,
      );
    }
    if (annualRatePercent <= 0) {
      final emi = (principalInr / tenureMonths).round();
      return MotorsEmiEstimate(
        monthlyEmi: emi,
        totalPayable: principalInr,
        totalInterest: 0,
      );
    }
    final r = (annualRatePercent / 12.0) / 100.0;
    final powVal = math.pow(1 + r, tenureMonths).toDouble();
    final emiDouble = principalInr * r * powVal / (powVal - 1);
    final emi = emiDouble.round();
    final total = emi * tenureMonths;
    return MotorsEmiEstimate(
      monthlyEmi: emi,
      totalPayable: total,
      totalInterest: total - principalInr,
    );
  }
}
