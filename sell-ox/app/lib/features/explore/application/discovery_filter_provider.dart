import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';

/// Shared discovery filter notifier keeping `/explore` and `/browse` in 1:1
/// sync (`01 US-04.01`, `07 §3.2`).
///
/// Automatically resets mode-scoped facets (`categoryKey`, `attr.*`,
/// `listingType`, `priceMin`, `priceMax`, `conditions`) when
/// [modeSwitchEpochProvider] increments while preserving map `center` and
/// `localityName`.
class DiscoveryFilterNotifier extends Notifier<DiscoveryFilterState> {
  @override
  DiscoveryFilterState build() {
    final activeMode = ref.read(activeModeProvider);
    final locService = ref.read(locationServiceProvider);
    final gpsFix = locService.lastGpsResolution;
    final lastFix = locService.lastResolution;
    final seedFix = gpsFix ??
        (lastFix?.source == LocationFixSource.manualLocality ? lastFix : null);

    ref.listen<int>(modeSwitchEpochProvider, (prev, next) {
      if (prev != next) {
        final nextMode = ref.read(activeModeProvider);
        state = state.resetForMode(nextMode);
      }
    });

    return DiscoveryFilterState(
      mode: activeMode,
      center: seedFix?.position ?? kTechnoparkDefaultCenter,
      localityName: seedFix?.localityLabel,
      radiusKm: activeMode.defaultRadiusKm,
      geoScope: GeoScope.viewport,
    );
  }

  void setCategory(String? categoryKey) {
    final normalized =
        (categoryKey == null || categoryKey.trim().isEmpty) ? null : categoryKey.trim();
    if (normalized == state.categoryKey) {
      return;
    }
    // Switching sub-category clears incompatible category-specific attributes.
    state = state.copyWith(
      categoryKey: normalized,
      attributes: const <String, Object?>{},
    );
  }

  void setListingType(ListingType? listingType) {
    state = state.copyWith(listingType: listingType);
  }

  void setPriceRange({int? min, int? max}) {
    state = state.copyWith(priceMin: min, priceMax: max);
  }

  void setConditions(List<ItemCondition> conditions) {
    state = state.copyWith(
      conditions: List<ItemCondition>.unmodifiable(conditions),
    );
  }

  void setAttributes(Map<String, Object?> attributes) {
    final cleaned = <String, Object?>{};
    for (final entry in attributes.entries) {
      final value = entry.value;
      if (value == null) {
        continue;
      }
      if (value is List && value.isEmpty) {
        continue;
      }
      if (value is Map && value.isEmpty) {
        continue;
      }
      final key = entry.key.startsWith('attr.')
          ? entry.key
          : 'attr.${entry.key}';
      cleaned[key] = value;
    }
    state = state.copyWith(
      attributes: Map<String, Object?>.unmodifiable(cleaned),
    );
  }

  void removeAttribute(String key) {
    final normalized = key.startsWith('attr.') ? key : 'attr.$key';
    if (!state.attributes.containsKey(normalized)) {
      return;
    }
    final next = Map<String, Object?>.of(state.attributes)..remove(normalized);
    state = state.copyWith(attributes: Map<String, Object?>.unmodifiable(next));
  }

  void clearDistanceFilter() {
    state = state.copyWith(
      geoScope: GeoScope.viewport,
      selectedState: null,
    );
  }

  void setRadiusKm(int radiusKm) {
    state = state.copyWith(
      radiusKm: radiusKm.clamp(1, 200),
      geoScope: GeoScope.radius,
      selectedState: null,
    );
  }

  void setStateScope(String stateName) {
    state = state.copyWith(
      geoScope: GeoScope.state,
      selectedState: stateName,
    );
  }

  void setAllIndiaScope() {
    state = state.copyWith(
      geoScope: GeoScope.allIndia,
      selectedState: null,
    );
  }

  void widenRadius({int targetKm = 25}) {
    if (state.geoScope == GeoScope.allIndia) {
      return;
    }
    if (state.geoScope == GeoScope.viewport) {
      setRadiusKm(targetKm);
      return;
    }
    if (state.geoScope == GeoScope.state) {
      setAllIndiaScope();
      return;
    }
    final next = switch (state.radiusKm) {
      < 25 => targetKm < 25 ? 25 : targetKm,
      < 50 => 50,
      < 100 => 100,
      < 200 => 200,
      _ => -1,
    };
    if (next == -1) {
      setAllIndiaScope();
    } else {
      setRadiusKm(next);
    }
  }

  void setCenter(LatLng center, {String? localityName}) {
    state = state.copyWith(
      center: center,
      localityName: localityName,
    );
  }

  void setBbox(GeoBoundsDto? bounds) {
    state = state.copyWith(bbox: bounds);
  }

  void setPolygon(GeoPolygon? polygon) {
    state = state.copyWith(polygon: polygon);
  }

  void setQuery(String? query) {
    final normalized =
        (query == null || query.trim().isEmpty) ? null : query.trim();
    state = state.copyWith(query: normalized);
  }

  void setSort(SortOrder sort) {
    state = state.copyWith(sort: sort);
  }

  void clearFacets() {
    state = state.clearFacets();
  }

  void replace(DiscoveryFilterState next) {
    state = next;
  }

  /// Applies structured filters parsed by `POST /v1/search/parse` so users can
  /// tap `"View on Map"` or `"Open in Browse"` cleanly from `/search`.
  void applyParsedFilters(NlParsedFiltersDto parsed) {
    final nextMode = parsed.mode != null
        ? SellOxModeKey.fromWire(parsed.mode!.wireValue)
        : state.mode;
    final nextCenter = parsed.location != null
        ? LatLng(parsed.location!.lat, parsed.location!.lng)
        : state.center;
    final nextRadius = parsed.location != null
        ? parsed.location!.radiusKm.round().clamp(1, 200)
        : state.radiusKm;

    final nextAttrs = <String, Object?>{};
    for (final entry in parsed.attributes.entries) {
      final key = entry.key.startsWith('attr.')
          ? entry.key
          : 'attr.${entry.key}';
      nextAttrs[key] = entry.value;
    }

    state = state.copyWith(
      mode: nextMode,
      categoryKey: parsed.category,
      listingType: parsed.listingType,
      priceMin: parsed.priceMin,
      priceMax: parsed.priceMax,
      conditions: parsed.condition ?? const <ItemCondition>[],
      attributes: Map<String, Object?>.unmodifiable(nextAttrs),
      center: nextCenter,
      radiusKm: nextRadius,
      localityName: parsed.location?.name ?? state.localityName,
      query: parsed.remainingTextQuery.trim().isEmpty
          ? null
          : parsed.remainingTextQuery.trim(),
    );
  }
}

/// Exported canonical discovery filter state shared by Explore, Browse, and Search.
final discoveryFilterProvider =
    NotifierProvider<DiscoveryFilterNotifier, DiscoveryFilterState>(
  DiscoveryFilterNotifier.new,
);
