import 'dart:math' as math;

import 'package:flutter/foundation.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/location/indian_states.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/mode_key.dart';

const Object _kUnset = Object();

/// Geographic discovery scope (`Viewport` = free map browsing with no distance
/// filter, `Radius` = user-centric distance circle, `State`, or `All India`).
enum GeoScope {
  viewport,
  radius,
  state,
  allIndia,
}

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
    this.geoScope = GeoScope.viewport,
    this.selectedState,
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

  /// Search radius in kilometres (`1..200`).
  final int radiusKm;

  /// Active geographic scope (`radius`, `state`, or `allIndia`).
  final GeoScope geoScope;

  /// Selected Indian state/UT name when [geoScope] is [GeoScope.state].
  final String? selectedState;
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

  /// Whether the user explicitly enabled the user-centric km distance filter.
  bool get isDistanceFilterActive => geoScope == GeoScope.radius;

  /// Whether any explicit geographic filter (`radius`, `state`, `allIndia`) is active.
  bool get isGeoFilterActive => geoScope != GeoScope.viewport;

  /// Computes the authoritative geographic bounding box for the active scope
  /// (`viewport`, `radius`, `state`, or `allIndia`). Used so filter changes immediately
  /// query the exact area selected by the user instead of a stale camera box.
  GeoBoundsDto boundsForScope() {
    if (geoScope == GeoScope.viewport && bbox != null) {
      return bbox!;
    }
    if (geoScope == GeoScope.allIndia) {
      return kAllIndiaArea.bbox;
    }
    if (geoScope == GeoScope.state && selectedState != null) {
      final stateArea = findIndianStateByName(selectedState);
      if (stateArea != null) {
        return stateArea.bbox;
      }
    }
    final safeKm = radiusKm.clamp(1, 200).toDouble();
    final dLat = safeKm / 111.0;
    final cosLat = math.cos(center.latitude * math.pi / 180.0).abs().clamp(0.2, 1.0);
    final dLng = safeKm / (111.0 * cosLat);
    return GeoBoundsDto(
      minLat: (center.latitude - dLat).clamp(-89.0, 89.0),
      minLng: (center.longitude - dLng).clamp(-179.0, 179.0),
      maxLat: (center.latitude + dLat).clamp(-89.0, 89.0),
      maxLng: (center.longitude + dLng).clamp(-179.0, 179.0),
    );
  }

  /// Suggested map zoom level for the active area scope.
  int zoomForScope() {
    if (geoScope == GeoScope.viewport) return 14;
    if (geoScope == GeoScope.allIndia) return 5;
    if (geoScope == GeoScope.state) return 7;
    if (radiusKm >= 200) return 8;
    if (radiusKm >= 100) return 9;
    if (radiusKm >= 50) return 10;
    if (radiusKm >= 25) return 11;
    if (radiusKm >= 10) return 12;
    return 13;
  }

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
    } else if (geoScope == GeoScope.viewport) {
      if (bbox != null) {
        params['bbox'] = formatBbox(bbox!);
      }
    } else if (geoScope == GeoScope.state && selectedState != null) {
      final stateArea = findIndianStateByName(selectedState);
      if (stateArea != null) {
        params['bbox'] = formatBbox(stateArea.bbox);
      } else {
        params['radiusKm'] = radiusKm.clamp(1, 200);
      }
    } else if (geoScope == GeoScope.allIndia) {
      // Omit both radiusKm and bbox for pan-India discovery.
    } else {
      params['radiusKm'] = radiusKm.clamp(1, 200);
    }
    // `nearest` needs a reference point even when the area is a bbox or All India.
    if ((!boundsOnly && geoScope == GeoScope.radius) || sort == SortOrder.nearest) {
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
      geoScope: geoScope,
      selectedState: selectedState,
      localityName: localityName,
      sort: sort,
      bbox: bbox,
      polygon: polygon,
    );
  }

  /// Clears all non-geo facet/text filters while keeping `mode`, `center`, and area scope.
  DiscoveryFilterState clearFacets() {
    return DiscoveryFilterState(
      mode: mode,
      center: center,
      radiusKm: radiusKm,
      geoScope: geoScope,
      selectedState: selectedState,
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
    GeoScope? geoScope,
    Object? selectedState = _kUnset,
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
      radiusKm: (radiusKm ?? this.radiusKm).clamp(1, 200),
      geoScope: geoScope ?? this.geoScope,
      selectedState: identical(selectedState, _kUnset)
          ? this.selectedState
          : selectedState as String?,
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
