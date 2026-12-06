import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/providers/location_provider.dart';
import '../../../core/services/location_service.dart';
import '../data/real_estate_models.dart';
import '../data/real_estate_repository.dart';

// ─── Map Filters & Nearby Properties ─────────────────────────────────────────

@immutable
class PropertyMapFilterState {
  final PropertyTypeOption? selectedType;
  final PropertyBudgetRange budgetRange;
  final double radiusKm;
  final String searchQuery;
  final LatLng? customCenter;

  const PropertyMapFilterState({
    this.selectedType,
    this.budgetRange = PropertyBudgetRange.all,
    this.radiusKm = 15,
    this.searchQuery = '',
    this.customCenter,
  });

  PropertyMapFilterState copyWith({
    PropertyTypeOption? selectedType,
    bool clearType = false,
    PropertyBudgetRange? budgetRange,
    double? radiusKm,
    String? searchQuery,
    LatLng? customCenter,
    bool clearCustomCenter = false,
  }) {
    return PropertyMapFilterState(
      selectedType: clearType ? null : (selectedType ?? this.selectedType),
      budgetRange: budgetRange ?? this.budgetRange,
      radiusKm: radiusKm ?? this.radiusKm,
      searchQuery: searchQuery ?? this.searchQuery,
      customCenter:
          clearCustomCenter ? null : (customCenter ?? this.customCenter),
    );
  }
}

class PropertyMapFilterNotifier extends Notifier<PropertyMapFilterState> {
  @override
  PropertyMapFilterState build() => const PropertyMapFilterState();

  void setType(PropertyTypeOption? type) {
    state = state.copyWith(selectedType: type, clearType: type == null);
  }

  void setBudgetRange(PropertyBudgetRange range) {
    state = state.copyWith(budgetRange: range);
  }

  void setRadiusKm(double radiusKm) {
    state = state.copyWith(radiusKm: radiusKm.clamp(1.0, 50.0));
  }

  void setSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  void setCustomCenter(LatLng? center) {
    state = state.copyWith(
      customCenter: center,
      clearCustomCenter: center == null,
    );
  }

  void resetFilters() {
    state = const PropertyMapFilterState();
  }
}

final propertyMapFilterProvider =
    NotifierProvider<PropertyMapFilterNotifier, PropertyMapFilterState>(
      PropertyMapFilterNotifier.new,
    );

class NearbyPropertiesNotifier extends AsyncNotifier<List<PropertyListing>> {
  @override
  Future<List<PropertyListing>> build() async {
    final filter = ref.watch(propertyMapFilterProvider);
    final loc =
        ref.watch(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
    final center = filter.customCenter ?? loc.coordinates;

    return RealEstateRepository.instance.fetchNearbyProperties(
      lat: center.latitude,
      lng: center.longitude,
      radiusKm: filter.radiusKm,
      type: filter.selectedType,
      minPrice: filter.budgetRange.minPrice,
      maxPrice: filter.budgetRange.maxPrice,
      search: filter.searchQuery,
    );
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<PropertyListing>>().copyWithPrevious(state);
    state = await AsyncValue.guard(() async {
      final filter = ref.read(propertyMapFilterProvider);
      final loc =
          ref.read(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
      final center = filter.customCenter ?? loc.coordinates;
      return RealEstateRepository.instance.fetchNearbyProperties(
        lat: center.latitude,
        lng: center.longitude,
        radiusKm: filter.radiusKm,
        type: filter.selectedType,
        minPrice: filter.budgetRange.minPrice,
        maxPrice: filter.budgetRange.maxPrice,
        search: filter.searchQuery,
      );
    });
  }

  void applySavedState(String propertyId, bool isSaved) {
    final current = state.valueOrNull;
    if (current == null) return;
    state = AsyncData([
      for (final p in current)
        if (p.id == propertyId) p.copyWith(isSaved: isSaved) else p,
    ]);
  }
}

final nearbyPropertiesProvider =
    AsyncNotifierProvider<NearbyPropertiesNotifier, List<PropertyListing>>(
      NearbyPropertiesNotifier.new,
    );

// ─── Listings Feed Filters & Provider ────────────────────────────────────────

@immutable
class ListingsFilterState {
  final String searchQuery;
  final PropertyTypeOption? selectedType;
  final PropertySortOption sortBy;

  const ListingsFilterState({
    this.searchQuery = '',
    this.selectedType,
    this.sortBy = PropertySortOption.newest,
  });

  ListingsFilterState copyWith({
    String? searchQuery,
    PropertyTypeOption? selectedType,
    bool clearType = false,
    PropertySortOption? sortBy,
  }) {
    return ListingsFilterState(
      searchQuery: searchQuery ?? this.searchQuery,
      selectedType: clearType ? null : (selectedType ?? this.selectedType),
      sortBy: sortBy ?? this.sortBy,
    );
  }
}

class ListingsFilterNotifier extends Notifier<ListingsFilterState> {
  @override
  ListingsFilterState build() => const ListingsFilterState();

  void setSearchQuery(String query) {
    state = state.copyWith(searchQuery: query);
  }

  void setType(PropertyTypeOption? type) {
    state = state.copyWith(selectedType: type, clearType: type == null);
  }

  void setSort(PropertySortOption sort) {
    state = state.copyWith(sortBy: sort);
  }
}

final listingsFilterProvider =
    NotifierProvider<ListingsFilterNotifier, ListingsFilterState>(
      ListingsFilterNotifier.new,
    );

class PropertyListingsNotifier extends AsyncNotifier<List<PropertyListing>> {
  @override
  Future<List<PropertyListing>> build() async {
    final filter = ref.watch(listingsFilterProvider);
    final loc =
        ref.watch(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
    final items = await RealEstateRepository.instance.fetchProperties(
      type: filter.selectedType,
      sort: filter.sortBy,
      search: filter.searchQuery,
      lat: loc.coordinates.latitude,
      lng: loc.coordinates.longitude,
    );
    return _applyLocalSort(items, filter.sortBy);
  }

  List<PropertyListing> _applyLocalSort(
    List<PropertyListing> list,
    PropertySortOption sort,
  ) {
    final sorted = List<PropertyListing>.from(list);
    switch (sort) {
      case PropertySortOption.newest:
        sorted.sort((a, b) => b.createdAt.compareTo(a.createdAt));
      case PropertySortOption.priceLowHigh:
        sorted.sort((a, b) => a.price.compareTo(b.price));
      case PropertySortOption.priceHighLow:
        sorted.sort((a, b) => b.price.compareTo(a.price));
      case PropertySortOption.nearest:
        sorted.sort(
          (a, b) => (a.distanceKm ?? double.infinity).compareTo(
            b.distanceKm ?? double.infinity,
          ),
        );
      case PropertySortOption.mostViewed:
        sorted.sort((a, b) => b.viewsCount.compareTo(a.viewsCount));
    }
    return sorted;
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<PropertyListing>>().copyWithPrevious(state);
    state = await AsyncValue.guard(() => build());
  }

  void applySavedState(String propertyId, bool isSaved) {
    final current = state.valueOrNull;
    if (current == null) return;
    state = AsyncData([
      for (final p in current)
        if (p.id == propertyId) p.copyWith(isSaved: isSaved) else p,
    ]);
  }
}

final propertyListingsProvider =
    AsyncNotifierProvider<PropertyListingsNotifier, List<PropertyListing>>(
      PropertyListingsNotifier.new,
    );

// ─── My Properties, Saved & Inquiries ────────────────────────────────────────

class MyPropertiesNotifier extends AsyncNotifier<List<PropertyListing>> {
  @override
  Future<List<PropertyListing>> build() {
    return RealEstateRepository.instance.fetchMyProperties();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<PropertyListing>>().copyWithPrevious(state);
    state = await AsyncValue.guard(
      () => RealEstateRepository.instance.fetchMyProperties(),
    );
  }

  Future<void> markAsSold(String propertyId) async {
    final updated = await RealEstateRepository.instance.updateProperty(
      propertyId,
      status: 'SOLD',
    );
    final current = state.valueOrNull ?? const <PropertyListing>[];
    state = AsyncData([
      for (final p in current)
        if (p.id == propertyId) updated else p,
    ]);
    ref.invalidate(nearbyPropertiesProvider);
    ref.invalidate(propertyListingsProvider);
    ref.invalidate(marketStatsProvider);
  }

  Future<void> updateListing(
    String propertyId, {
    String? title,
    String? description,
    double? price,
    double? area,
    String? areaUnit,
    bool? negotiable,
    String? locality,
    String? district,
    bool? roadAccess,
    bool? water,
    bool? electricity,
  }) async {
    final updated = await RealEstateRepository.instance.updateProperty(
      propertyId,
      title: title,
      description: description,
      price: price,
      area: area,
      areaUnit: areaUnit,
      negotiable: negotiable,
      locality: locality,
      district: district,
      roadAccess: roadAccess,
      water: water,
      electricity: electricity,
    );
    final current = state.valueOrNull ?? const <PropertyListing>[];
    state = AsyncData([
      for (final p in current)
        if (p.id == propertyId) updated else p,
    ]);
    ref.invalidate(nearbyPropertiesProvider);
    ref.invalidate(propertyListingsProvider);
  }

  Future<void> deleteListing(String propertyId) async {
    await RealEstateRepository.instance.deleteProperty(propertyId);
    final current = state.valueOrNull ?? const <PropertyListing>[];
    state = AsyncData(current.where((p) => p.id != propertyId).toList());
    ref.invalidate(nearbyPropertiesProvider);
    ref.invalidate(propertyListingsProvider);
    ref.invalidate(marketStatsProvider);
  }
}

final myPropertiesProvider =
    AsyncNotifierProvider<MyPropertiesNotifier, List<PropertyListing>>(
      MyPropertiesNotifier.new,
    );

class SavedPropertiesNotifier extends AsyncNotifier<List<PropertyListing>> {
  @override
  Future<List<PropertyListing>> build() {
    return RealEstateRepository.instance.fetchSavedProperties();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<PropertyListing>>().copyWithPrevious(state);
    state = await AsyncValue.guard(
      () => RealEstateRepository.instance.fetchSavedProperties(),
    );
  }

  void applySavedState(PropertyListing property, bool isSaved) {
    final current = state.valueOrNull;
    if (current == null) return;
    if (isSaved) {
      if (current.any((p) => p.id == property.id)) return;
      state = AsyncData([property.copyWith(isSaved: true), ...current]);
    } else {
      state = AsyncData(current.where((p) => p.id != property.id).toList());
    }
  }
}

final savedPropertiesProvider =
    AsyncNotifierProvider<SavedPropertiesNotifier, List<PropertyListing>>(
      SavedPropertiesNotifier.new,
    );

class PropertyInquiriesNotifier
    extends AsyncNotifier<List<PropertyInquiryModel>> {
  @override
  Future<List<PropertyInquiryModel>> build() {
    return RealEstateRepository.instance.fetchInquiries();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<PropertyInquiryModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => RealEstateRepository.instance.fetchInquiries(),
    );
  }
}

final propertyInquiriesProvider =
    AsyncNotifierProvider<
      PropertyInquiriesNotifier,
      List<PropertyInquiryModel>
    >(PropertyInquiriesNotifier.new);

// ─── Market Stats & Verified Agents ──────────────────────────────────────────

final marketStatsProvider = FutureProvider.autoDispose<MarketStatsSnapshot>((
  ref,
) {
  final loc =
      ref.watch(mapLocationProvider).valueOrNull ?? MapLocation.fallback;
  return RealEstateRepository.instance.fetchMarketStats(
    lat: loc.coordinates.latitude,
    lng: loc.coordinates.longitude,
  );
});

class RealEstateAgentsNotifier
    extends AsyncNotifier<List<RealEstateAgentModel>> {
  @override
  Future<List<RealEstateAgentModel>> build() {
    return RealEstateRepository.instance.fetchAgents();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<RealEstateAgentModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => RealEstateRepository.instance.fetchAgents(),
    );
  }

  Future<RealEstateAgentModel> registerAgent({
    String? licenseNo,
    required String agency,
    required String locality,
    String bio = '',
  }) async {
    final created = await RealEstateRepository.instance.registerAgent(
      licenseNo: licenseNo,
      agency: agency,
      locality: locality,
      bio: bio,
    );
    final current = state.valueOrNull ?? const <RealEstateAgentModel>[];
    final filtered = current.where((a) => a.userId != created.userId).toList();
    state = AsyncData([created, ...filtered]);
    ref.invalidate(myAgentProfileProvider);
    ref.invalidate(marketStatsProvider);
    return created;
  }
}

class MyAgentProfileNotifier extends AsyncNotifier<RealEstateAgentModel?> {
  @override
  Future<RealEstateAgentModel?> build() {
    return RealEstateRepository.instance.fetchMyAgentProfile();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<RealEstateAgentModel?>().copyWithPrevious(state);
    state = await AsyncValue.guard(
      () => RealEstateRepository.instance.fetchMyAgentProfile(),
    );
  }
}

final myAgentProfileProvider =
    AsyncNotifierProvider<MyAgentProfileNotifier, RealEstateAgentModel?>(
      MyAgentProfileNotifier.new,
    );

final realEstateAgentsProvider =
    AsyncNotifierProvider<RealEstateAgentsNotifier, List<RealEstateAgentModel>>(
      RealEstateAgentsNotifier.new,
    );

// ─── Shared Save Toggle Helper ───────────────────────────────────────────────

Future<bool> toggleSavePropertyAcrossProviders(
  WidgetRef ref,
  PropertyListing property,
) async {
  final isSaved = await RealEstateRepository.instance.toggleSaveProperty(
    property.id,
  );
  ref
      .read(nearbyPropertiesProvider.notifier)
      .applySavedState(property.id, isSaved);
  ref
      .read(propertyListingsProvider.notifier)
      .applySavedState(property.id, isSaved);
  ref
      .read(savedPropertiesProvider.notifier)
      .applySavedState(property, isSaved);
  return isSaved;
}
