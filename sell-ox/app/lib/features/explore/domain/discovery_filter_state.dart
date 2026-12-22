import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/mode_key.dart';

const Object _kUnset = Object();

/// Shared discovery filter state synchronized across `/explore`, `/browse`,
/// and `/search` (`01 US-04.01`, `07 §3.2`, `08 §5–7`).
///
/// Pure Dart contract living in `features/explore/domain/` so sibling
/// discovery features can share mode/geo/facet state without violating
/// `data/` or `presentation/` layer boundaries (`AGENTS.md §3`).
@immutable
class DiscoveryFilterState {
  const DiscoveryFilterState({
    this.mode = SellOxModeKey.all,
    this.categoryKey,
    this.listingType,
    this.priceMin,
    this.priceMax,
    this.conditions = const <ItemCondition>[],
    this.attributes = const <String, Object?>{},
    this.center = kTechnoparkDefaultCenter,
    this.radiusKm = 5,
    this.localityName,
    this.query,
    this.sort = SortOrder.nearest,
    this.bbox,
    this.polygon,
  });

  final SellOxModeKey mode;
  final String? categoryKey;
  final ListingType? listingType;
  final int? priceMin;
  final int? priceMax;
  final List<ItemCondition> conditions;

  /// Dynamic schema attribute filters keyed by `attr.<fieldKey>`.
  final Map<String, Object?> attributes;
  final LatLng center;

  /// Search radius in kilometres (`1..50`).
  final int radiusKm;
  final String? localityName;
  final String? query;
  final SortOrder sort;
  final GeoBoundsDto? bbox;
  final GeoPolygon? polygon;

  /// Count of active non-geo facet/text filters shown in the `"Filters (N)"` badge.
  int get activeFilterCount {
    var count = 0;
    if (categoryKey != null && categoryKey!.isNotEmpty) {
      count++;
    }
    if (listingType != null) {
      count++;
    }
    if (priceMin != null || priceMax != null) {
      count++;
    }
    if (conditions.isNotEmpty) {
      count++;
    }
    if (query != null && query!.trim().isNotEmpty) {
      count++;
    }
    for (final value in attributes.values) {
      if (value == null) {
        continue;
      }
      if (value is List && value.isEmpty) {
        continue;
      }
      if (value is Map && value.isEmpty) {
        continue;
      }
      count++;
    }
    return count;
  }

  /// Whether any non-geo facet filter is active.
  bool get hasFacetFilters => activeFilterCount > 0;

  /// Formats [bbox] as canonical `minLng,minLat,maxLng,maxLat` query parameter.
  static String formatBbox(GeoBoundsDto bounds) =>
      '${bounds.minLng.toStringAsFixed(6)},'
      '${bounds.minLat.toStringAsFixed(6)},'
      '${bounds.maxLng.toStringAsFixed(6)},'
      '${bounds.maxLat.toStringAsFixed(6)}';

  /// Builds query parameters for `GET /v1/map/listings` (`04 §2.4`).
  Map<String, Object?> toMapQueryParams({
    required GeoBoundsDto viewportBounds,
    required int zoom,
    String? since,
  }) {
    final params = <String, Object?>{
      'bbox': formatBbox(viewportBounds),
      'zoom': zoom.clamp(1, 20),
      'mode': mode.wireKey,
      if (since != null && since.isNotEmpty) 'since': since,
    };
    _appendCommonFilters(params);
    return params;
  }

  /// Builds query parameters for `GET /v1/search` (`04 §2.4`, `00 §8`).
  Map<String, Object?> toSearchQueryParams({
    int limit = 20,
    String? cursor,
    bool useBbox = false,
  }) {
    final params = <String, Object?>{
      'mode': mode.wireKey,
      'sort': sort.wireValue,
      'limit': limit.clamp(1, 50),
      if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
    };

    final boundsOnly = useBbox && bbox != null;
    if (boundsOnly) {
      params['bbox'] = formatBbox(bbox!);
    } else {
      params['radiusKm'] = radiusKm.clamp(1, 50);
    }
    // `nearest` needs a reference point even when the area is a bbox.
    if (!boundsOnly || sort == SortOrder.nearest) {
      params['lat'] = double.parse(center.latitude.toStringAsFixed(6));
      params['lng'] = double.parse(center.longitude.toStringAsFixed(6));
    }

    _appendCommonFilters(params);
    return params;
  }

  void _appendCommonFilters(Map<String, Object?> params) {
    if (query != null && query!.trim().isNotEmpty) {
      params['q'] = query!.trim();
    }
    if (categoryKey != null && categoryKey!.isNotEmpty) {
      params['category'] = categoryKey;
    }
    if (listingType != null) {
      params['listingType'] = listingType!.wireValue;
    }
    if (priceMin != null) {
      params['priceMin'] = priceMin;
    }
    if (priceMax != null) {
      params['priceMax'] = priceMax;
    }
    if (conditions.isNotEmpty) {
      params['condition'] =
          conditions.map((c) => c.wireValue).join(',');
    }
    for (final entry in attributes.entries) {
      final rawKey = entry.key.startsWith('attr.')
          ? entry.key
          : 'attr.${entry.key}';
      final val = entry.value;
      if (val == null) {
        continue;
      }
      if (val is Map) {
        if (val['min'] != null) {
          params['$rawKey.min'] = val['min'];
        }
        if (val['max'] != null) {
          params['$rawKey.max'] = val['max'];
        }
      } else if (val is List) {
        if (val.isNotEmpty) {
          params[rawKey] = val.map((e) => e.toString()).join(',');
        }
      } else {
        params[rawKey] = val;
      }
    }
  }

  /// Mode-switch isolation rule (`07 §3.2`): resets mode-scoped facets while
  /// preserving map `center`, `localityName`, and custom `polygon`.
  DiscoveryFilterState resetForMode(SellOxModeKey nextMode) {
    return DiscoveryFilterState(
      mode: nextMode,
      center: center,
      radiusKm: polygon != null ? radiusKm : nextMode.defaultRadiusKm,
      localityName: localityName,
      sort: sort,
      bbox: bbox,
      polygon: polygon,
    );
  }

  /// Clears all non-geo facet/text filters while keeping `mode`, `center`, and `radiusKm`.
  DiscoveryFilterState clearFacets() {
    return DiscoveryFilterState(
      mode: mode,
      center: center,
      radiusKm: radiusKm,
      localityName: localityName,
      sort: sort,
      bbox: bbox,
      polygon: polygon,
    );
  }

  DiscoveryFilterState copyWith({
    SellOxModeKey? mode,
    Object? categoryKey = _kUnset,
    Object? listingType = _kUnset,
    Object? priceMin = _kUnset,
    Object? priceMax = _kUnset,
    List<ItemCondition>? conditions,
    Map<String, Object?>? attributes,
    LatLng? center,
    int? radiusKm,
    Object? localityName = _kUnset,
    Object? query = _kUnset,
    SortOrder? sort,
    Object? bbox = _kUnset,
    Object? polygon = _kUnset,
  }) {
    return DiscoveryFilterState(
      mode: mode ?? this.mode,
      categoryKey: identical(categoryKey, _kUnset)
          ? this.categoryKey
          : categoryKey as String?,
      listingType: identical(listingType, _kUnset)
          ? this.listingType
          : listingType as ListingType?,
      priceMin: identical(priceMin, _kUnset)
          ? this.priceMin
          : priceMin as int?,
      priceMax: identical(priceMax, _kUnset)
          ? this.priceMax
          : priceMax as int?,
      conditions: conditions ?? this.conditions,
      attributes: attributes ?? this.attributes,
      center: center ?? this.center,
      radiusKm: (radiusKm ?? this.radiusKm).clamp(1, 50),
      localityName: identical(localityName, _kUnset)
          ? this.localityName
          : localityName as String?,
      query: identical(query, _kUnset) ? this.query : query as String?,
      sort: sort ?? this.sort,
      bbox: identical(bbox, _kUnset) ? this.bbox : bbox as GeoBoundsDto?,
      polygon: identical(polygon, _kUnset)
          ? this.polygon
          : polygon as GeoPolygon?,
    );
  }
}
