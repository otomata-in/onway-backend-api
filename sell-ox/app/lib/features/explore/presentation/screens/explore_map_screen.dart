import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/location/cached_tile_provider.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/location/pin_collision_filter.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_price_pin.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/application/explore_map_controller.dart';
import 'package:sellox/features/explore/presentation/explore_strings.dart';
import 'package:sellox/features/explore/presentation/widgets/sx_map_peek_carousel.dart';
import 'package:sellox/features/explore/presentation/widgets/sx_radius_selector_sheet.dart';

/// Explore Map Home screen (`/explore`, `P1-APP-08`, `08 §5`).
class ExploreMapScreen extends ConsumerStatefulWidget {
  const ExploreMapScreen({super.key});

  @override
  ConsumerState<ExploreMapScreen> createState() => _ExploreMapScreenState();
}

class _ExploreMapScreenState extends ConsumerState<ExploreMapScreen> {
  final MapController _mapController = MapController();
  late final PageController _pageController;
  late final CachedTileProvider _tileProvider;
  StreamSubscription<MapEvent>? _mapEventSub;
  bool _initialLoadTriggered = false;

  @override
  void initState() {
    super.initState();
    _pageController = PageController(viewportFraction: 0.86);
    _tileProvider = CachedTileProvider();
    _mapEventSub = _mapController.mapEventStream.listen(_handleMapEvent);

    WidgetsBinding.instance.addPostFrameCallback((_) {
      unawaited(_bootstrapExplore());
    });
  }

  @override
  void dispose() {
    _mapEventSub?.cancel();
    _pageController.dispose();
    _mapController.dispose();
    super.dispose();
  }

  Future<void> _bootstrapExplore() async {
    if (_initialLoadTriggered || !mounted) {
      return;
    }
    _initialLoadTriggered = true;

    final controller = ref.read(exploreMapControllerProvider.notifier);
    await controller.loadCachedArea();

    final locService = ref.read(locationServiceProvider);
    final fix = await locService.acquireCurrentFix(
      requestPermissionIfDenied: false,
    );
    if (!mounted) {
      return;
    }

    ref.read(discoveryFilterProvider.notifier).setCenter(
          fix.position,
          localityName: fix.localityLabel,
        );

    final bounds = _currentBoundsOrFallback(fix.position);
    await controller.fetchViewport(bounds: bounds, zoom: 14);
  }

  GeoBoundsDto _currentBoundsOrFallback(LatLng center) {
    try {
      final b = _mapController.camera.visibleBounds;
      return GeoBoundsDto(
        minLat: b.south,
        minLng: b.west,
        maxLat: b.north,
        maxLng: b.east,
      );
    } on Object {
      // Initial fallback box (~5 km around center).
      return GeoBoundsDto(
        minLat: center.latitude - 0.045,
        minLng: center.longitude - 0.045,
        maxLat: center.latitude + 0.045,
        maxLng: center.longitude + 0.045,
      );
    }
  }

  void _handleMapEvent(MapEvent event) {
    if (!mounted) {
      return;
    }
    final controller = ref.read(exploreMapControllerProvider.notifier);
    if (event is MapEventMoveStart && event.source != MapEventSource.mapController) {
      controller.onUserPanStart();
    } else if (event is MapEventMoveEnd ||
        event is MapEventDoubleTapZoomEnd ||
        event is MapEventFlingAnimationEnd) {
      final b = event.camera.visibleBounds;
      final bounds = GeoBoundsDto(
        minLat: b.south,
        minLng: b.west,
        maxLat: b.north,
        maxLng: b.east,
      );
      controller.onCameraMoveEnd(
        bounds: bounds,
        zoom: event.camera.zoom.round(),
      );
    }
  }

  void _handlePinTap(MapPinDto pin, ExploreMapState mapState) {
    if (mapState.selectedListingId == pin.listingId) {
      context.push(RoutePaths.listingDetail(pin.listingId));
      return;
    }

    final controller = ref.read(exploreMapControllerProvider.notifier);
    controller.selectFromPin(pin.listingId);

    final targetIndex = mapState.listings.indexWhere(
      (item) => item.id == pin.listingId,
    );
    if (targetIndex >= 0 && _pageController.hasClients) {
      _pageController
          .animateToPage(
            targetIndex,
            duration: const Duration(milliseconds: 300),
            curve: Curves.easeOutCubic,
          )
          .whenComplete(controller.clearProgrammaticScrollGuard);
    } else {
      controller.clearProgrammaticScrollGuard();
    }
  }

  void _handleCarouselPageChanged(int index, ExploreMapState mapState) {
    final controller = ref.read(exploreMapControllerProvider.notifier);
    final shouldPan = controller.selectFromCarouselIndex(index);
    if (!shouldPan || index < 0 || index >= mapState.listings.length) {
      return;
    }
    final listing = mapState.listings[index];
    final target = LatLng(listing.publicPoint.lat, listing.publicPoint.lng);
    _mapController.move(target, _mapController.camera.zoom);
    Future<void>.delayed(
      const Duration(milliseconds: 120),
      controller.clearProgrammaticMoveGuard,
    );
  }

  Future<void> _recenterToMyLocation() async {
    final locService = ref.read(locationServiceProvider);
    final fix = await locService.acquireCurrentFix(
      requestPermissionIfDenied: true,
    );
    if (!mounted) {
      return;
    }
    ref.read(discoveryFilterProvider.notifier).setCenter(
          fix.position,
          localityName: fix.localityLabel,
        );
    _mapController.move(fix.position, 14);
    final bounds = _currentBoundsOrFallback(fix.position);
    await ref
        .read(exploreMapControllerProvider.notifier)
        .fetchViewport(bounds: bounds, zoom: 14);
  }

  Future<void> _openRadiusSheet(int currentRadiusKm) async {
    final selected = await SxRadiusSelectorSheet.show(
      context,
      initialRadiusKm: currentRadiusKm,
    );
    if (selected != null && mounted) {
      ref.read(discoveryFilterProvider.notifier).setRadiusKm(selected);
    }
  }

  List<Polygon> _buildPlotPolygons(
    ExploreMapState mapState,
    SellOxModeThemeExtension ext,
    int cameraZoom,
  ) {
    final exactPins = mapState.exactBoundaryPinsAt(cameraZoom);
    if (exactPins.isEmpty) {
      return const <Polygon>[];
    }

    final polygons = <Polygon>[];
    for (final pin in exactPins) {
      final ring = pin.boundary!.coordinates.first;
      if (ring.length < 3) {
        continue;
      }
      final isSelected = pin.listingId == mapState.selectedListingId;
      polygons.add(
        Polygon(
          points: ring
              .map((coord) => LatLng(coord[1], coord[0]))
              .toList(growable: false),
          color: const Color(0xFF059669)
              .withValues(alpha: isSelected ? 0.30 : 0.18),
          borderColor:
              isSelected ? ext.ctaBg : const Color(0xFF059669),
          borderStrokeWidth: isSelected ? 3.0 : 2.0,
        ),
      );
    }
    return polygons;
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final locale = Localizations.localeOf(context);
    final strings = ExploreStrings.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final filter = ref.watch(discoveryFilterProvider);
    final mapState = ref.watch(exploreMapControllerProvider);
    final catalog = ref.watch(modeConfigProvider);
    final bootstrap = ref.watch(bootstrapProvider).valueOrNull ??
        BootstrapConfig.fallback();

    final tileUrl =
        isDark ? bootstrap.mapDarkTileUrl : bootstrap.mapTileUrl;
    final subCategories = catalog.categoriesForMode(filter.mode.wireKey);

    final collisionResult = PinCollisionFilter.filter<MapPinDto>(
      candidates: mapState.pins
          .map(
            (pin) => MapPinCandidate<MapPinDto>(
              id: pin.listingId,
              position: LatLng(pin.publicLocation.lat, pin.publicLocation.lng),
              isSelected: pin.listingId == mapState.selectedListingId,
              isPromoted: pin.isPromoted,
              verdictRank: switch (pin.priceVerdict) {
                PriceVerdict.good => PinVerdictRank.good,
                PriceVerdict.fair => PinVerdictRank.fair,
                PriceVerdict.high => PinVerdictRank.high,
                PriceVerdict.unknown => PinVerdictRank.unknown,
              },
              payload: pin,
            ),
          )
          .toList(growable: false),
      zoom: mapState.zoom.toDouble(),
    );

    final selectedPin = mapState.selectedPin;
    final showPrivacyCircle = selectedPin != null &&
        selectedPin.locationPrecision == LocationPrecision.approximate;

    return Scaffold(
      backgroundColor: ext.canvas,
      body: Stack(
        children: <Widget>[
          RepaintBoundary(
            child: FlutterMap(
              mapController: _mapController,
              options: MapOptions(
                initialCenter: filter.center,
                initialZoom: mapState.zoom.toDouble(),
                minZoom: 7,
                maxZoom: 19,
              ),
              children: <Widget>[
                TileLayer(
                  urlTemplate: tileUrl,
                  tileProvider: _tileProvider,
                  userAgentPackageName: 'app.sellox.client',
                ),
                CircleLayer(
                  circles: <CircleMarker>[
                    CircleMarker(
                      point: filter.center,
                      radius: filter.radiusKm * 1000.0,
                      useRadiusInMeter: true,
                      color: ext.primary.withValues(alpha: 0.06),
                      borderColor: ext.primary.withValues(alpha: 0.35),
                      borderStrokeWidth: 1.5,
                    ),
                    if (showPrivacyCircle)
                      CircleMarker(
                        point: LatLng(
                          selectedPin.publicLocation.lat,
                          selectedPin.publicLocation.lng,
                        ),
                        radius: 400,
                        useRadiusInMeter: true,
                        color: SellOxColors.cautionAmber.withValues(alpha: 0.14),
                        borderColor: SellOxColors.cautionAmber,
                        borderStrokeWidth: 1.5,
                      ),
                  ],
                ),
                // Read the live camera so every kind of zoom shows the plots.
                Builder(
                  builder: (mapContext) => PolygonLayer(
                    polygons: _buildPlotPolygons(
                      mapState,
                      ext,
                      MapCamera.of(mapContext).zoom.round(),
                    ),
                  ),
                ),
                Builder(
                  builder: (mapContext) => MarkerLayer(
                  markers: <Marker>[
                    ...mapState.clusters.map(
                      (cluster) => Marker(
                        point: LatLng(cluster.point.lat, cluster.point.lng),
                        width: 72,
                        height: 52,
                        child: SxClusterMarker(
                          count: cluster.count,
                          minPriceLabel: cluster.minPriceInr != null
                              ? InrFormatter.formatCompact(
                                  cluster.minPriceInr!,
                                  locale: locale,
                                )
                              : null,
                          onTap: () {
                            _mapController.fitCamera(
                              CameraFit.bounds(
                                bounds: LatLngBounds(
                                  LatLng(
                                    cluster.bounds.minLat,
                                    cluster.bounds.minLng,
                                  ),
                                  LatLng(
                                    cluster.bounds.maxLat,
                                    cluster.bounds.maxLng,
                                  ),
                                ),
                                padding: const EdgeInsets.all(48),
                              ),
                            );
                          },
                        ),
                      ),
                    ),
                    ...collisionResult.visiblePills.map((candidate) {
                      final pin = candidate.payload!;
                      return Marker(
                        point: candidate.position,
                        width: 112,
                        height: 52,
                        // Sit above the point so the price tag does not cover the plot outline.
                        alignment: MapCamera.of(mapContext).zoom.round() >= 15 &&
                                pin.boundary != null
                            ? Alignment.topCenter
                            : Alignment.center,
                        child: SxPricePin.fromDto(
                          pin,
                          isSelected:
                              pin.listingId == mapState.selectedListingId,
                          locale: locale,
                          onTap: () => _handlePinTap(pin, mapState),
                        ),
                      );
                    }),
                  ],
                ),
                ),
                Positioned(
                  left: SellOxSpacing.sm,
                  bottom: mapState.listings.isNotEmpty ? 204 : 12,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: ext.surfaceElevated.withValues(alpha: 0.85),
                      borderRadius: BorderRadius.circular(SellOxRadius.xs),
                    ),
                    child: Text(
                      bootstrap.mapTileAttribution,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.badge.copyWith(
                        color: ext.inkSecondary,
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Top floating chrome
          SafeArea(
            bottom: false,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                if (mapState.isOfflineCache)
                  SxOfflineBanner(
                    isOffline: true,
                    cachedAt: mapState.cachedAtUtc,
                    customMessage: strings.offlineCachedBanner,
                    onRetry: () {
                      final bounds = _currentBoundsOrFallback(filter.center);
                      unawaited(
                        ref
                            .read(exploreMapControllerProvider.notifier)
                            .fetchViewport(
                              bounds: bounds,
                              zoom: mapState.zoom,
                            ),
                      );
                    },
                  ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(
                    SellOxSpacing.md,
                    SellOxSpacing.sm,
                    SellOxSpacing.md,
                    0,
                  ),
                  child: ModeTopBar(
                    isFloatingOverlay: true,
                    onSearchTap: () => context.push(RoutePaths.search),
                    onAssistantTap: () => context.push(RoutePaths.assistant),
                    onNotificationsTap: () =>
                        context.push(RoutePaths.notifications),
                  ),
                ),
                if (mapState.isLoading)
                  const Padding(
                    padding: EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.lg,
                      vertical: 4,
                    ),
                    child: LinearProgressIndicator(minHeight: 2),
                  ),
                // Quick filter chips
                if (subCategories.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.only(top: SellOxSpacing.sm),
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(
                        horizontal: SellOxSpacing.md,
                      ),
                      child: Row(
                        children: <Widget>[
                          Padding(
                            padding: const EdgeInsets.only(
                              right: SellOxSpacing.xs,
                            ),
                            child: FilterChip(
                              label: Text(
                                strings.allSubCategories,
                                textHeightBehavior:
                                    SellOxTypography.safeTextHeightBehavior,
                              ),
                              selected: filter.categoryKey == null,
                              selectedColor: ext.primarySoft,
                              materialTapTargetSize:
                                  MaterialTapTargetSize.padded,
                              onSelected: (_) => ref
                                  .read(discoveryFilterProvider.notifier)
                                  .setCategory(null),
                            ),
                          ),
                          ...subCategories.take(6).map((cat) {
                            final isSelected = filter.categoryKey == cat.key;
                            return Padding(
                              padding: const EdgeInsets.only(
                                right: SellOxSpacing.xs,
                              ),
                              child: FilterChip(
                                label: Text(
                                  cat.localizedName(locale),
                                  textHeightBehavior:
                                      SellOxTypography.safeTextHeightBehavior,
                                ),
                                selected: isSelected,
                                selectedColor: ext.primarySoft,
                                materialTapTargetSize:
                                    MaterialTapTargetSize.padded,
                                onSelected: (_) => ref
                                    .read(discoveryFilterProvider.notifier)
                                    .setCategory(isSelected ? null : cat.key),
                              ),
                            );
                          }),
                        ],
                      ),
                    ),
                  ),
                // Radius selector chip
                Padding(
                  padding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.md,
                    vertical: SellOxSpacing.xs,
                  ),
                  child: Row(
                    children: <Widget>[
                      ActionChip(
                        avatar: Icon(
                          Icons.radar_rounded,
                          size: 16,
                          color: ext.primary,
                        ),
                        label: Text(
                          strings.radiusKm(filter.radiusKm),
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                        ),
                        backgroundColor: ext.surfaceElevated,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onPressed: () => _openRadiusSheet(filter.radiusKm),
                      ),
                      const SizedBox(width: SellOxSpacing.xs),
                      if (mapState.totalInViewport > 0)
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 10,
                            vertical: 6,
                          ),
                          decoration: BoxDecoration(
                            color: ext.surfaceElevated,
                            borderRadius:
                                BorderRadius.circular(SellOxRadius.pill),
                            border: Border.all(color: ext.borderSubtle),
                          ),
                          child: Text(
                            strings.listingsInView(mapState.totalInViewport),
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                            style: ext.typography.caption.copyWith(
                              fontFeatures: const <FontFeature>[
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // Right controls: My Location + List View parity button
          Positioned(
            right: SellOxSpacing.md,
            bottom: mapState.listings.isNotEmpty ? 212 : 24,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: <Widget>[
                FloatingActionButton.small(
                  heroTag: 'explore_my_location_fab',
                  tooltip: strings.myLocation,
                  backgroundColor: ext.surfaceElevated,
                  foregroundColor: ext.inkPrimary,
                  onPressed: _recenterToMyLocation,
                  child: const Icon(Icons.my_location_rounded),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                FilledButton.tonalIcon(
                  key: const ValueKey<String>('explore_list_view_button'),
                  onPressed: () => context.go(RoutePaths.browse),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                    backgroundColor: ext.surfaceElevated,
                    foregroundColor: ext.inkPrimary,
                  ),
                  icon: const Icon(Icons.list_rounded, size: 20),
                  label: Text(
                    strings.listView,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
          ),

          // "Search this area" pill when user pans away
          if (mapState.showSearchThisArea)
            Positioned(
              left: 0,
              right: 0,
              bottom: mapState.listings.isNotEmpty ? 204 : 96,
              child: Center(
                child: FilledButton.icon(
                  key: const ValueKey<String>('explore_search_this_area_pill'),
                  onPressed: () => unawaited(
                    ref
                        .read(exploreMapControllerProvider.notifier)
                        .searchThisArea(),
                  ),
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                    backgroundColor: ext.ctaBg,
                    foregroundColor: ext.onPrimary,
                  ),
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: Text(
                    strings.searchThisArea,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
              ),
            ),

          // Bottom dock: synced carousel or empty state card
          Positioned(
            left: 0,
            right: 0,
            bottom: SellOxSpacing.sm,
            child: SafeArea(
              top: false,
              child: mapState.listings.isNotEmpty
                  ? SxMapPeekCarousel(
                      pageController: _pageController,
                      listings: mapState.listings,
                      selectedListingId: mapState.selectedListingId,
                      isProgrammaticScroll: mapState.isProgrammaticScroll,
                      onPageChanged: (index) =>
                          _handleCarouselPageChanged(index, mapState),
                      onCardTap: (listing) => context.push(
                        RoutePaths.listingDetail(listing.id),
                      ),
                    )
                  : (!mapState.isLoading
                      ? _ExploreEmptyCard(
                          strings: strings,
                          errorMessage: mapState.errorMessage,
                          onWiden: () => ref
                              .read(discoveryFilterProvider.notifier)
                              .widenRadius(targetKm: 25),
                          onClear: () => ref
                              .read(discoveryFilterProvider.notifier)
                              .clearFacets(),
                          onRetry: () {
                            final bounds =
                                _currentBoundsOrFallback(filter.center);
                            unawaited(
                              ref
                                  .read(exploreMapControllerProvider.notifier)
                                  .fetchViewport(
                                    bounds: bounds,
                                    zoom: mapState.zoom,
                                  ),
                            );
                          },
                        )
                      : const SizedBox.shrink()),
            ),
          ),
        ],
      ),
    );
  }
}

class _ExploreEmptyCard extends StatelessWidget {
  const _ExploreEmptyCard({
    required this.strings,
    required this.onWiden,
    required this.onClear,
    required this.onRetry,
    this.errorMessage,
  });

  final ExploreStrings strings;
  final String? errorMessage;
  final VoidCallback onWiden;
  final VoidCallback onClear;
  final VoidCallback onRetry;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isError = errorMessage != null && errorMessage!.isNotEmpty;

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: SellOxSpacing.md),
      child: Material(
        color: ext.surfaceElevated,
        elevation: 4,
        borderRadius: BorderRadius.circular(SellOxRadius.lg),
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(
                isError ? strings.errorLoadingMap : strings.emptyTitle,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.title,
              ),
              const SizedBox(height: SellOxSpacing.sm),
              Wrap(
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.xs,
                children: isError
                    ? <Widget>[
                        FilledButton(
                          onPressed: onRetry,
                          style: FilledButton.styleFrom(
                            minimumSize: const Size(
                              SellOxSpacing.touchMin,
                              SellOxSpacing.touchMin,
                            ),
                          ),
                          child: Text(strings.retry),
                        ),
                      ]
                    : <Widget>[
                        FilledButton(
                          onPressed: onWiden,
                          style: FilledButton.styleFrom(
                            minimumSize: const Size(
                              SellOxSpacing.touchMin,
                              SellOxSpacing.touchMin,
                            ),
                          ),
                          child: Text(strings.widenTo25Km),
                        ),
                        OutlinedButton(
                          onPressed: onClear,
                          style: OutlinedButton.styleFrom(
                            minimumSize: const Size(
                              SellOxSpacing.touchMin,
                              SellOxSpacing.touchMin,
                            ),
                          ),
                          child: Text(strings.clearFilters),
                        ),
                      ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
