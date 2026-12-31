import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart' show Geolocator;
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart' hide SafeMeetSpotType;
import 'package:sellox/core/api/generated/models.dart' hide SafeMeetSpotDto;
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/location/cached_tile_provider.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/location/map_pin_callout_layout.dart';
import 'package:sellox/core/location/pin_collision_filter.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_price_pin.dart';
import 'package:sellox/core/widgets/sx_toast.dart';
import 'package:sellox/features/deals/application/ai_safe_meet_service.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/application/explore_map_controller.dart';
import 'package:sellox/features/explore/application/explore_p2_controllers.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/domain/explore_p2_models.dart';
import 'package:sellox/features/explore/domain/plot_boundary_geometry.dart';
import 'package:sellox/features/explore/explore_p3_exports.dart';
import 'package:sellox/features/explore/presentation/explore_strings.dart';
import 'package:sellox/features/explore/presentation/widgets/p2_explore_overlays.dart';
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
  bool _isLocating = false;
  bool _isEmptyBannerDismissed = false;
  bool _isZoomInPromptDismissed = false;
  LatLng? _userGpsPosition;
  double? _userGpsAccuracyMeters;
  String? _selectedSafeSpotId;
  // Spiderfy (radial fan-out) state for co-located / overlapping cluster items
  LatLng? _spiderCenter;
  List<ListingCardDto> _spiderItems = const <ListingCardDto>[];
  String? _spiderClusterId;
  final Map<String, GeoPolygon> _spiderBoundaryCache = <String, GeoPolygon>{};
  final Set<String> _spiderBoundaryInFlight = <String>{};
  LatLng? _preZoomCenter;
  double? _preZoomLevel;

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
      requestPermissionIfDenied: true,
    );
    if (!mounted) {
      return;
    }

    if (fix.source == LocationFixSource.gps) {
      setState(() {
        _userGpsPosition = fix.position;
        _userGpsAccuracyMeters = fix.accuracyMeters;
      });
    }

    ref.read(discoveryFilterProvider.notifier).setCenter(
          fix.position,
          localityName: fix.localityLabel,
        );

    _moveMapSafely(fix.position, 14);
    final bounds = _currentBoundsOrFallback(fix.position);
    await controller.fetchViewport(bounds: bounds, zoom: 14);
  }

  void _moveMapSafely(LatLng target, double zoom) {
    try {
      _mapController.move(target, zoom);
    } on Object {
      // Map camera may not be attached yet in headless widget tests.
    }
  }

  void _zoomToSelectedListing(ExploreMapState mapState, LatLng fallbackCenter) {
    final selectedId = mapState.selectedListingId;
    if (selectedId == null) return;

    MapPinDto? matchedPin;
    for (final p in mapState.pins) {
      if (p.listingId == selectedId) {
        matchedPin = p;
        break;
      }
    }
    ListingCardDto? matchedCard;
    for (final l in mapState.listings) {
      if (l.id == selectedId) {
        matchedCard = l;
        break;
      }
    }
    if (matchedPin == null && matchedCard == null) return;

    var target = matchedPin != null
        ? LatLng(matchedPin.publicLocation.lat, matchedPin.publicLocation.lng)
        : LatLng(matchedCard!.publicPoint.lat, matchedCard.publicPoint.lng);

    final boundary = matchedPin?.boundary ?? _spiderBoundaryCache[selectedId];
    if (boundary != null && boundary.coordinates.isNotEmpty) {
      final ring = boundary.coordinates.first;
      if (ring.length >= 3) {
        final count = ring.length > 1 &&
                ring.first[0] == ring.last[0] &&
                ring.first[1] == ring.last[1]
            ? ring.length - 1
            : ring.length;
        if (count > 0) {
          var sumLng = 0.0;
          var sumLat = 0.0;
          for (var i = 0; i < count; i++) {
            sumLng += ring[i][0];
            sumLat += ring[i][1];
          }
          target = LatLng(sumLat / count, sumLng / count);
        }
      }
    }

    LatLng prevCenter = fallbackCenter;
    double prevZoom = mapState.zoom.toDouble();
    try {
      prevCenter = _mapController.camera.center;
      prevZoom = _mapController.camera.zoom;
    } on Object {
      // Camera may not be attached in headless widget tests.
    }

    final isRealEstate =
        (matchedPin?.modeKey ?? matchedCard?.modeKey) == ModeKey.realEstate ||
        (matchedPin?.hasBoundary ?? false) ||
        boundary != null;
    final targetZoom = (isRealEstate ? (prevZoom < 17.0 ? 17.0 : prevZoom) : (prevZoom < 16.0 ? 16.0 : prevZoom)).clamp(4.0, 18.0);

    setState(() {
      _preZoomCenter ??= prevCenter;
      _preZoomLevel ??= prevZoom;
      _isEmptyBannerDismissed = false;
      _isZoomInPromptDismissed = false;
    });
    _clearSpiderfy();
    _moveMapSafely(target, targetZoom);
    final bounds = _currentBoundsOrFallback(target);
    unawaited(
      ref.read(exploreMapControllerProvider.notifier).fetchViewport(
            bounds: bounds,
            zoom: targetZoom.round(),
          ),
    );
  }

  void _zoomBackToPreviousView() {
    final prevCenter = _preZoomCenter;
    final prevZoom = _preZoomLevel;
    if (prevCenter == null || prevZoom == null) return;
    setState(() {
      _preZoomCenter = null;
      _preZoomLevel = null;
    });
    _clearSpiderfy();
    _moveMapSafely(prevCenter, prevZoom);
    final bounds = _currentBoundsOrFallback(prevCenter);
    unawaited(
      ref.read(exploreMapControllerProvider.notifier).fetchViewport(
            bounds: bounds,
            zoom: prevZoom.round(),
          ),
    );
  }

  void _zoomInForDenseArea(LatLng fallbackCenter, int fallbackZoom) {
    LatLng center = fallbackCenter;
    double currentZoom = fallbackZoom.toDouble();
    try {
      center = _mapController.camera.center;
      currentZoom = _mapController.camera.zoom;
    } on Object {
      // Fall back to filter center & state zoom if camera isn't attached yet.
    }
    final nextZoom = (currentZoom + 2.5).clamp(4.0, 18.0);
    _clearSpiderfy();
    setState(() {
      _isZoomInPromptDismissed = false;
      _isEmptyBannerDismissed = false;
    });
    _moveMapSafely(center, nextZoom);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) {
        return;
      }
      final bounds = _currentBoundsOrFallback(center);
      unawaited(
        ref.read(exploreMapControllerProvider.notifier).fetchViewport(
              bounds: bounds,
              zoom: nextZoom.round(),
            ),
      );
    });
  }

  GeoBoundsDto _boundsAroundCenter(LatLng center, {double halfSpanDeg = 0.045}) {
    return GeoBoundsDto(
      minLat: center.latitude - halfSpanDeg,
      minLng: center.longitude - halfSpanDeg,
      maxLat: center.latitude + halfSpanDeg,
      maxLng: center.longitude + halfSpanDeg,
    );
  }

  GeoBoundsDto _currentBoundsOrFallback(LatLng center) {
    try {
      final b = _mapController.camera.visibleBounds;
      final containsCenter = center.latitude >= b.south &&
          center.latitude <= b.north &&
          center.longitude >= b.west &&
          center.longitude <= b.east;
      if (!containsCenter) {
        return _boundsAroundCenter(center);
      }
      return GeoBoundsDto(
        minLat: b.south,
        minLng: b.west,
        maxLat: b.north,
        maxLng: b.east,
      );
    } on Object {
      return _boundsAroundCenter(center);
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

  bool _showsEmptyCard(ExploreMapState mapState, DiscoveryFilterState filter) =>
      mapState.listings.isEmpty &&
      !mapState.isLoading &&
      !_isEmptyBannerDismissed &&
      ((mapState.errorMessage?.isNotEmpty ?? false) ||
          filter.isDistanceFilterActive);

  Future<void> _recenterToMyLocation() async {
    if (_isLocating) return;
    setState(() => _isLocating = true);
    try {
      final locService = ref.read(locationServiceProvider);
      final fix = await locService.acquireCurrentFix(
        requestPermissionIfDenied: true,
      );
      if (!mounted) {
        return;
      }

      if (fix.source == LocationFixSource.gps) {
        setState(() {
          _userGpsPosition = fix.position;
          _userGpsAccuracyMeters = fix.accuracyMeters;
        });
      } else if (fix.failureReason != LocationFailureReason.none) {
        final strings = ExploreStrings.of(AppLocalizations.of(context));
        final isServiceOff =
            fix.failureReason == LocationFailureReason.serviceDisabled;
        final isPermBlocked =
            fix.failureReason == LocationFailureReason.permissionDenied ||
                fix.failureReason ==
                    LocationFailureReason.permissionDeniedForever;
        final msg = isServiceOff
            ? strings.gpsServiceDisabled
            : (isPermBlocked
                ? strings.gpsPermissionBlocked
                : strings.gpsAcquireFailed);
        SxToast.show(
          context,
          msg,
          action: (isServiceOff ||
                  fix.failureReason ==
                      LocationFailureReason.permissionDeniedForever)
              ? SnackBarAction(
                  label: strings.settings,
                  onPressed: () {
                    if (isServiceOff) {
                      unawaited(Geolocator.openLocationSettings());
                    } else {
                      unawaited(Geolocator.openAppSettings());
                    }
                  },
                )
              : null,
        );
      }

      ref.read(discoveryFilterProvider.notifier).setCenter(
            fix.position,
            localityName: fix.localityLabel,
          );
      const targetZoom = 15;
      _moveMapSafely(fix.position, targetZoom.toDouble());
      final bounds = _currentBoundsOrFallback(fix.position);
      await ref
          .read(exploreMapControllerProvider.notifier)
          .fetchViewport(bounds: bounds, zoom: targetZoom);
    } finally {
      if (mounted) {
        setState(() => _isLocating = false);
      }
    }
  }

  void _clearSpiderfy() {
    if (_spiderCenter == null && _spiderItems.isEmpty) return;
    setState(() {
      _spiderCenter = null;
      _spiderItems = const <ListingCardDto>[];
      _spiderClusterId = null;
    });
  }

  /// Handles tapping a cluster bubble:
  /// - If the cluster spans a wide area and we are zoomed out, zooms in and fetches.
  /// - Otherwise (tight / co-located items that cannot be split by zooming),
  ///   fans them out radially around the center point with connector arrows!
  Future<void> _handleClusterTap(
    MapClusterDto cluster,
    ExploreMapState mapState,
  ) async {
    final center = LatLng(cluster.point.lat, cluster.point.lng);
    final latSpan = (cluster.bounds.maxLat - cluster.bounds.minLat).abs();
    final lngSpan = (cluster.bounds.maxLng - cluster.bounds.minLng).abs();
    final isTight = latSpan < 0.025 && lngSpan < 0.025;

    // Collect items inside this cluster from already-loaded viewport listings.
    const pad = 0.02;
    final matched = mapState.listings.where((item) {
      final lat = item.publicPoint.lat;
      final lng = item.publicPoint.lng;
      return lat >= cluster.bounds.minLat - pad &&
          lat <= cluster.bounds.maxLat + pad &&
          lng >= cluster.bounds.minLng - pad &&
          lng <= cluster.bounds.maxLng + pad;
    }).toList(growable: false);

    // Toggle collapse if user taps the already-expanded cluster.
    if (_spiderClusterId == cluster.clusterId) {
      _clearSpiderfy();
      return;
    }

    if (isTight || mapState.zoom >= 13) {
      // Ensure the camera centers gently on the cluster so the fan-out has room.
      final fanZoom = mapState.zoom < 12 ? 12.5 : mapState.zoom.toDouble();
      _moveMapSafely(center, fanZoom);
      if (matched.length >= 2) {
        final expanded = matched.take(10).toList(growable: false);
        setState(() {
          _spiderCenter = center;
          _spiderItems = expanded;
          _spiderClusterId = cluster.clusterId;
        });
        _fetchSpiderBoundaries(expanded);
        return;
      }
      // If cluster items aren't in the current 20-card list, open a clean sheet or fetch zoomed bounds.
      final zoomBounds = GeoBoundsDto(
        minLat: cluster.bounds.minLat - 0.015,
        minLng: cluster.bounds.minLng - 0.015,
        maxLat: cluster.bounds.maxLat + 0.015,
        maxLng: cluster.bounds.maxLng + 0.015,
      );
      await ref
          .read(exploreMapControllerProvider.notifier)
          .fetchViewport(bounds: zoomBounds, zoom: math.max(14, cluster.expandZoom));
      if (!mounted) return;
      final refreshed = ref.read(exploreMapControllerProvider).listings;
      final refreshedMatch = refreshed.where((item) {
        final lat = item.publicPoint.lat;
        final lng = item.publicPoint.lng;
        return lat >= cluster.bounds.minLat - pad &&
            lat <= cluster.bounds.maxLat + pad &&
            lng >= cluster.bounds.minLng - pad &&
            lng <= cluster.bounds.maxLng + pad;
      }).toList(growable: false);
      if (refreshedMatch.length >= 2) {
        final expanded = refreshedMatch.take(10).toList(growable: false);
        setState(() {
          _spiderCenter = center;
          _spiderItems = expanded;
          _spiderClusterId = cluster.clusterId;
        });
        _fetchSpiderBoundaries(expanded);
      }
      return;
    }

    // Wide cluster: zoom in to its bounds and auto-fetch.
    _clearSpiderfy();
    final targetBounds = LatLngBounds(
      LatLng(cluster.bounds.minLat, cluster.bounds.minLng),
      LatLng(cluster.bounds.maxLat, cluster.bounds.maxLng),
    );
    _mapController.fitCamera(
      CameraFit.bounds(
        bounds: targetBounds,
        padding: const EdgeInsets.all(64),
      ),
    );
    final zoomedBounds = GeoBoundsDto(
      minLat: cluster.bounds.minLat,
      minLng: cluster.bounds.minLng,
      maxLat: cluster.bounds.maxLat,
      maxLng: cluster.bounds.maxLng,
    );
    await ref
        .read(exploreMapControllerProvider.notifier)
        .fetchViewport(bounds: zoomedBounds, zoom: math.max(cluster.expandZoom, mapState.zoom + 2));
  }

  /// Computes evenly spaced radial fan-out coordinates around [center] based
  /// on current map zoom so every fanned-out pill is cleanly separated on screen.
  List<LatLng> _computeSpiderPoints(LatLng center, int count, double zoom) {
    if (count <= 0) return const <LatLng>[];
    // ~90px screen radius converted to approximate latitude/longitude degrees.
    final metersPerPixel =
        156543.03392 * math.cos(center.latitude * math.pi / 180.0) / math.pow(2, zoom);
    final radiusMeters = (metersPerPixel * (count <= 3 ? 78.0 : 94.0)).clamp(60.0, 25000.0);
    final dLat = radiusMeters / 111320.0;
    final cosLat = math.cos(center.latitude * math.pi / 180.0).abs().clamp(0.2, 1.0);
    final dLng = radiusMeters / (111320.0 * cosLat);
    return List<LatLng>.generate(count, (i) {
      // Start at top (-pi/2) and distribute evenly clockwise.
      final angle = (-math.pi / 2) + (2 * math.pi * i / count);
      return LatLng(
        center.latitude + dLat * math.sin(angle),
        center.longitude + dLng * math.cos(angle),
      );
    }, growable: false);
  }

  void _fitCameraToGeoScope(DiscoveryFilterState filter) {
    if (!filter.isGeoFilterActive) {
      return;
    }
    final boundsDto = filter.boundsForScope();
    final targetBounds = LatLngBounds(
      LatLng(boundsDto.minLat, boundsDto.minLng),
      LatLng(boundsDto.maxLat, boundsDto.maxLng),
    );
    ref.read(exploreMapControllerProvider.notifier).markProgrammaticMove();
    try {
      _mapController.fitCamera(
        CameraFit.bounds(
          bounds: targetBounds,
          padding: const EdgeInsets.fromLTRB(28, 175, 28, 190),
          maxZoom: 16.5,
          minZoom: 4.0,
        ),
      );
    } on Object {
      _moveMapSafely(filter.center, filter.zoomForScope().toDouble());
    }
  }

  Future<void> _openRadiusSheet(DiscoveryFilterState filter) async {
    final selection = await SxRadiusSelectorSheet.showArea(
      context,
      initialRadiusKm: filter.radiusKm,
      initialScope: filter.geoScope,
      initialStateName: filter.selectedState,
    );
    if (selection == null || !mounted) return;

    setState(() {
      _isEmptyBannerDismissed = false;
      _isZoomInPromptDismissed = false;
    });
    final filterNotifier = ref.read(discoveryFilterProvider.notifier);
    switch (selection.scope) {
      case GeoScope.viewport:
        filterNotifier.clearDistanceFilter();
      case GeoScope.radius:
        // Anchor distance circle strictly to the user's current location.
        final locService = ref.read(locationServiceProvider);
        final userCenter = _userGpsPosition ??
            locService.lastGpsResolution?.position ??
            filter.center;
        if (userCenter != filter.center) {
          filterNotifier.setCenter(
            userCenter,
            localityName:
                locService.lastGpsResolution?.localityLabel ?? filter.localityName,
          );
        }
        filterNotifier.setRadiusKm(selection.radiusKm);
      case GeoScope.state:
        final stateName = selection.stateName ?? 'Kerala';
        filterNotifier.setStateScope(stateName);
      case GeoScope.allIndia:
        filterNotifier.setAllIndiaScope();
    }
  }

  Future<void> _toggleHeatmapOverlay(LatLng center) async {
    final notifier = ref.read(heatmapOverlayControllerProvider.notifier);
    notifier.toggle();
    final state = ref.read(heatmapOverlayControllerProvider);
    if (!state.isEnabled) return;

    try {
      final bounds = _currentBoundsOrFallback(center);
      final dio = ref.read(apiDioProvider);
      final resp = await dio.get<Object?>(
        Endpoints.mapHeatmap,
        queryParameters: <String, Object?>{
          'minLat': bounds.minLat,
          'minLng': bounds.minLng,
          'maxLat': bounds.maxLat,
          'maxLng': bounds.maxLng,
        },
      );
      final raw = resp.data;
      if (raw is Map<Object?, Object?>) {
        final data = raw['data'] is Map<Object?, Object?>
            ? Map<String, Object?>.from(raw['data']! as Map<Object?, Object?>)
            : Map<String, Object?>.from(raw);
        final rawCells = data['cells'];
        if (rawCells is List<Object?> && rawCells.isNotEmpty) {
          final cells = rawCells
              .whereType<Map<Object?, Object?>>()
              .map((c) {
                final m = Map<String, Object?>.from(c);
                return HeatmapCellModel(
                  id: (m['id'] ?? m['cellId'] ?? 'cell').toString(),
                  sampleCount: (m['sampleCount'] as num?)?.toInt() ?? 6,
                  unitRateInr:
                      ((m['medianValue'] ?? m['unitRateInr']) as num?)?.toInt(),
                  bucketIndex: (m['bucketIndex'] as num?)?.toInt() ?? 2,
                  isSuppressed: m['suppressed'] == true,
                );
              })
              .toList(growable: false);
          notifier.setCells(cells);
          return;
        }
      }
    } on Object {
      // Fallback to local k-anonymous summary state so legend always renders cleanly.
    }
    if (ref.read(heatmapOverlayControllerProvider).cells.isEmpty) {
      notifier.setCells(const <HeatmapCellModel>[
        HeatmapCellModel(
          id: 'tvm_kazhak',
          sampleCount: 12,
          unitRateInr: 720000,
          bucketIndex: 2,
        ),
        HeatmapCellModel(
          id: 'tvm_pattom',
          sampleCount: 9,
          unitRateInr: 950000,
          bucketIndex: 3,
        ),
      ]);
    }
  }

  Future<void> _openSafeMeetSpotSheet(LatLng center, Locale locale) async {
    final strings = ExploreStrings.forLocale(locale);
    // Gate Safe-Meet Spot AI suggestions behind BYO-AI / MCP connection
    final ok = await ByoAiGate.ensureConfigured(
      context,
      ref,
      featureName: 'Safe Meet Spots',
    );
    if (!ok || !mounted) return;

    final locService = ref.read(locationServiceProvider);
    final targetCenter =
        _userGpsPosition ?? locService.lastGpsResolution?.position ?? center;
    final localityHint = locService.lastGpsResolution?.localityLabel;

    List<SafeMeetSpotDto> spots = const <SafeMeetSpotDto>[];
    String? errorMsg;
    var loading = true;
    var fetchStarted = false;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            if (!fetchStarted && loading && errorMsg == null && spots.isEmpty) {
              fetchStarted = true;
              unawaited(
                () async {
                  try {
                    final fetched = await ref
                        .read(aiSafeMeetServiceProvider)
                        .fetchSpots(
                          center: targetCenter,
                          localityHint: localityHint,
                        );
                    if (!ctx.mounted) return;
                    setSheetState(() {
                      spots = fetched;
                      loading = false;
                      if (fetched.isEmpty) {
                        errorMsg = strings.safeMeetSpotsEmpty;
                      }
                    });
                  } on Object catch (e) {
                    if (!ctx.mounted) return;
                    setSheetState(() {
                      loading = false;
                      errorMsg = e.toString();
                    });
                  }
                }(),
              );
            }

            return DraggableScrollableSheet(
              expand: false,
              initialChildSize: 0.65,
              minChildSize: 0.4,
              maxChildSize: 0.92,
              builder: (_, scrollCtrl) => SingleChildScrollView(
                controller: scrollCtrl,
                padding: const EdgeInsets.all(SellOxSpacing.md),
                child: loading
                    ? Padding(
                        padding: const EdgeInsets.symmetric(vertical: 48),
                        child: Column(
                          children: <Widget>[
                            const SxLoadingMark(),
                            const SizedBox(height: SellOxSpacing.md),
                            Text(
                              strings.safeMeetSpotsLoading,
                              textAlign: TextAlign.center,
                            ),
                          ],
                        ),
                      )
                    : errorMsg != null
                        ? Padding(
                            padding: const EdgeInsets.symmetric(vertical: 32),
                            child: Column(
                              children: <Widget>[
                                const Icon(Icons.location_searching_rounded, size: 36),
                                const SizedBox(height: SellOxSpacing.sm),
                                Text(errorMsg!, textAlign: TextAlign.center),
                                const SizedBox(height: SellOxSpacing.md),
                                FilledButton(
                                  onPressed: () => setSheetState(() {
                                    errorMsg = null;
                                    loading = true;
                                    fetchStarted = false;
                                  }),
                                  child: Text(strings.retry),
                                ),
                              ],
                            ),
                          )
                        : SxSafeMeetSpotPicker(
                            spots: spots,
                            selectedSpotId: _selectedSafeSpotId,
                            locale: locale,
                            onSpotSelected: (spot) {
                              setState(() => _selectedSafeSpotId = spot.id);
                              Navigator.of(sheetCtx).pop();
                              try {
                                _mapController.move(
                                  LatLng(spot.lat, spot.lng),
                                  15,
                                );
                              } on Object {
                                // Ignore if map camera is not yet attached in headless tests.
                              }
                              if (mounted) {
                                ScaffoldMessenger.of(context)
                                  ..hideCurrentSnackBar()
                                  ..clearSnackBars()
                                  ..showSnackBar(
                                    SnackBar(
                                      content: Text(
                                        '${spot.localizedName(locale)} (${spot.spotType.labelFor(AppLocalizations.of(context))})',
                                      ),
                                    ),
                                  );
                              }
                            },
                          ),
              ),
            );
          },
        );
      },
    );
  }

  void _saveLassoArea(Locale locale) {
    final lassoCtrl = ref.read(lassoPolygonControllerProvider.notifier);
    lassoCtrl.closePolygon();
    final geoJson = lassoCtrl.toGeoJsonPolygon();
    if (geoJson == null) return;
    final coords = geoJson['coordinates'] as List<List<List<double>>>;
    ref.read(discoveryFilterProvider.notifier).setPolygon(
          GeoPolygon(
            type: GeoPolygonType.polygon,
            coordinates: coords,
          ),
        );
    final strings = ExploreStrings.forLocale(locale);
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(
        content: Text(strings.lassoAreaApplied),
      ),
    );
  }

  /// Loads exact plot polygons for spiderfied real-estate listings so expanded
  /// cluster items render their plot boundaries just like normal map pins.
  void _fetchSpiderBoundaries(List<ListingCardDto> items) {
    final reItems = items
        .where(
          (item) => item.modeKey == ModeKey.realEstate && item.hasBoundary,
        )
        .toList(growable: false);
    if (reItems.isEmpty) {
      return;
    }

    final mapPins = ref.read(exploreMapControllerProvider).pins;
    final pinsById = <String, MapPinDto>{
      for (final pin in mapPins) pin.listingId: pin,
    };

    var updatedFromPins = false;
    final toFetch = <String>[];
    for (final item in reItems) {
      if (_spiderBoundaryCache.containsKey(item.id)) {
        continue;
      }
      final pin = pinsById[item.id];
      if (pin != null &&
          pin.locationPrecision == LocationPrecision.exact &&
          pin.boundary != null &&
          pin.boundary!.coordinates.isNotEmpty) {
        _spiderBoundaryCache[item.id] = pin.boundary!;
        updatedFromPins = true;
        continue;
      }
      if (!_spiderBoundaryInFlight.contains(item.id)) {
        toFetch.add(item.id);
      }
    }

    if (updatedFromPins && mounted) {
      setState(() {});
    }

    if (toFetch.isEmpty) {
      return;
    }

    final dio = ref.read(apiDioProvider);
    for (final listingId in toFetch) {
      _spiderBoundaryInFlight.add(listingId);
      unawaited(
        dio
            .get<Map<String, dynamic>>(Endpoints.listing(listingId))
            .then((response) {
          final body = response.data;
          final data = body?['data'];
          if (data is! Map<String, dynamic>) {
            return;
          }
          // Strict privacy check: never display boundaries for APPROXIMATE listings.
          if (data['locationPrecision'] != 'EXACT') {
            return;
          }
          final rawBoundary = data['boundary'];
          if (rawBoundary is! Map<String, dynamic>) {
            return;
          }
          final parsed = GeoPolygon.fromJson(rawBoundary);
          if (parsed.coordinates.isEmpty) {
            return;
          }
          _spiderBoundaryCache[listingId] = parsed;
          if (mounted && _spiderItems.any((item) => item.id == listingId)) {
            setState(() {});
          }
        }).catchError((Object _) {
          // Non-fatal: spiderfy pin remains usable without boundary outline.
        }).whenComplete(() {
          _spiderBoundaryInFlight.remove(listingId);
        }),
      );
    }
  }

  List<Polygon> _buildPlotPolygons(
    ExploreMapState mapState,
    SellOxModeThemeExtension ext,
    double cameraZoom,
  ) {
    final renderedIds = <String>{};
    final polygons = <Polygon>[];

    void addBoundaryPolygon({
      required String listingId,
      required GeoPolygon boundary,
      required double effectiveZoom,
    }) {
      if (boundary.coordinates.isEmpty || !renderedIds.add(listingId)) {
        return;
      }
      final unselectedStyle =
          plotBoundaryStyleForZoom(effectiveZoom, isSelected: false);
      if (!unselectedStyle.isVisible) {
        return;
      }
      final selectedStyle =
          plotBoundaryStyleForZoom(effectiveZoom, isSelected: true);
      final outerRing = geoJsonRingToLatLng(boundary.coordinates.first);
      if (outerRing.length < 3) {
        return;
      }
      final holes = boundary.coordinates.length > 1
          ? boundary.coordinates
              .sublist(1)
              .map(geoJsonRingToLatLng)
              .where((ring) => ring.length >= 3)
              .toList(growable: false)
          : null;
      final isSelected = listingId == mapState.selectedListingId;
      final style = isSelected ? selectedStyle : unselectedStyle;
      final baseBorder =
          isSelected ? ext.ctaBg : const Color(0xFF059669);

      polygons.add(
        Polygon(
          points: outerRing,
          holePointsList: holes,
          color: const Color(0xFF059669).withValues(alpha: style.fillAlpha),
          borderColor: baseBorder.withValues(alpha: style.opacity),
          borderStrokeWidth: style.strokeWidth,
          strokeCap: StrokeCap.round,
          strokeJoin: StrokeJoin.round,
        ),
      );
    }

    final exactPins = mapState.exactBoundaryPinsAt(cameraZoom);
    for (final pin in exactPins) {
      addBoundaryPolygon(
        listingId: pin.listingId,
        boundary: pin.boundary!,
        effectiveZoom: cameraZoom,
      );
    }

    // Expanded (spiderfied) cluster real-estate items also display their exact
    // plot boundaries immediately so co-located properties stay visually clear.
    if (_spiderCenter != null && _spiderItems.isNotEmpty) {
      final spiderEffectiveZoom =
          math.max(cameraZoom, kPlotBoundaryMinZoom + 0.7);
      for (final item in _spiderItems) {
        if (item.modeKey != ModeKey.realEstate || !item.hasBoundary) {
          continue;
        }
        final cached = _spiderBoundaryCache[item.id];
        if (cached != null) {
          addBoundaryPolygon(
            listingId: item.id,
            boundary: cached,
            effectiveZoom: spiderEffectiveZoom,
          );
        }
      }
    }

    return polygons;
  }

  List<PlacedMapPin<MapPinDto>> _layoutPinsForZoom(
    ExploreMapState mapState,
    double liveZoom,
  ) {
    final showHint = liveZoom >= 13.0;
    final candidates = mapState.pins.map((pin) {
      final hasExactPlot = pin.modeKey == ModeKey.realEstate &&
          pin.locationPrecision == LocationPrecision.exact &&
          pin.boundary != null &&
          pin.boundary!.coordinates.isNotEmpty;
      final outerRing = hasExactPlot
          ? geoJsonRingToLatLng(pin.boundary!.coordinates.first)
          : const <LatLng>[];
      final anchor =
          liveZoom >= kPlotBoundaryMinZoom && outerRing.length >= 3
              ? computePolygonCentroid(outerRing)
              : LatLng(pin.publicLocation.lat, pin.publicLocation.lng);
      final hint =
          showHint ? SxPricePin.shortHintFromTitle(pin.title) : null;
      return MapPinCandidate<MapPinDto>(
        id: pin.listingId,
        position: anchor,
        isSelected: pin.listingId == mapState.selectedListingId,
        isPromoted: pin.isPromoted,
        widthPx: hint != null ? 124.0 : 112.0,
        heightPx: hint != null ? 58.0 : 52.0,
        verdictRank: switch (pin.priceVerdict) {
          PriceVerdict.good => PinVerdictRank.good,
          PriceVerdict.fair => PinVerdictRank.fair,
          PriceVerdict.high => PinVerdictRank.high,
          PriceVerdict.unknown => PinVerdictRank.unknown,
        },
        payload: pin,
      );
    }).toList(growable: false);

    return MapPinCalloutLayout.layout<MapPinDto>(
      candidates: candidates,
      zoom: liveZoom,
    );
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final locale = Localizations.localeOf(context);
    final strings = ExploreStrings.of(AppLocalizations.of(context));
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final filter = ref.watch(discoveryFilterProvider);
    ref.listen<DiscoveryFilterState>(discoveryFilterProvider, (prev, next) {
      if (prev == null) {
        return;
      }
      final geoChanged = prev.geoScope != next.geoScope ||
          prev.radiusKm != next.radiusKm ||
          prev.selectedState != next.selectedState;
      if (geoChanged && next.isGeoFilterActive) {
        _fitCameraToGeoScope(next);
      }
    });
    final mapState = ref.watch(exploreMapControllerProvider);
    final heatmapState = ref.watch(heatmapOverlayControllerProvider);
    final lassoState = ref.watch(lassoPolygonControllerProvider);
    final catalog = ref.watch(modeConfigProvider);
    final bootstrap = ref.watch(bootstrapProvider).valueOrNull ??
        BootstrapConfig.fallback();

    final tileUrl =
        isDark ? bootstrap.mapDarkTileUrl : bootstrap.mapTileUrl;
    final isAllMode = filter.mode == SellOxModeKey.all;
    final topLevelModes = catalog.enabledModes
        .where((m) => m.key != SellOxModeKey.all.wireKey)
        .toList(growable: false);
    final subCategories = isAllMode
        ? const <CategorySummary>[]
        : catalog.categoriesForMode(filter.mode.wireKey);

    final selectedPin = mapState.selectedPin;
    final showPrivacyCircle = selectedPin != null &&
        selectedPin.locationPrecision == LocationPrecision.approximate;

    final spiderPoints = _spiderCenter != null && _spiderItems.isNotEmpty
        ? _computeSpiderPoints(
            _spiderCenter!,
            _spiderItems.length,
            mapState.zoom.toDouble(),
          )
        : const <LatLng>[];

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: isDark ? SystemUiOverlayStyle.light : SystemUiOverlayStyle.dark,
      child: Scaffold(
      backgroundColor: ext.canvas,
      body: Stack(
        children: <Widget>[
          RepaintBoundary(
            child: FlutterMap(
              mapController: _mapController,
              options: MapOptions(
                initialCenter: filter.center,
                initialZoom: mapState.zoom.toDouble(),
                minZoom: 4,
                maxZoom: 19,
                onTap: (_, latLng) {
                  if (lassoState.isDrawing && !lassoState.isClosed) {
                    ref
                        .read(lassoPolygonControllerProvider.notifier)
                        .addVertex(latLng);
                    return;
                  }
                  if (_spiderCenter != null) {
                    _clearSpiderfy();
                    return;
                  }
                  // Tap directly inside an exact real-estate plot boundary to select it.
                  final hitPlot = findPlotPinAtPoint(
                    latLng,
                    mapState.pins,
                    _mapController.camera.zoom,
                  );
                  if (hitPlot != null) {
                    _handlePinTap(hitPlot, mapState);
                  }
                },
              ),
              children: <Widget>[
                TileLayer(
                  urlTemplate: tileUrl,
                  tileProvider: _tileProvider,
                  userAgentPackageName: 'app.sellox.client',
                ),
                CircleLayer(
                  circles: <CircleMarker>[
                    if (filter.geoScope == GeoScope.radius)
                      CircleMarker(
                        point: filter.center,
                        radius: filter.radiusKm * 1000.0,
                        useRadiusInMeter: true,
                        color: ext.primary.withValues(alpha: 0.06),
                        borderColor: ext.primary.withValues(alpha: 0.35),
                        borderStrokeWidth: 1.5,
                      ),
                    if (_userGpsPosition != null)
                      CircleMarker(
                        point: _userGpsPosition!,
                        radius: (_userGpsAccuracyMeters ?? 45.0).clamp(25.0, 250.0),
                        useRadiusInMeter: true,
                        color: const Color(0xFF2563EB).withValues(alpha: 0.14),
                        borderColor: const Color(0xFF2563EB).withValues(alpha: 0.35),
                        borderStrokeWidth: 1,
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
                // Read the live continuous camera zoom so boundaries scale & fade smoothly.
                Builder(
                  builder: (mapContext) => PolygonLayer(
                    polygons: <Polygon>[
                      ..._buildPlotPolygons(
                        mapState,
                        ext,
                        MapCamera.of(mapContext).zoom,
                      ),
                      if (lassoState.points.length >= 3)
                        Polygon(
                          points: lassoState.points,
                          color: ext.primary.withValues(alpha: 0.18),
                          borderColor: ext.primary,
                          borderStrokeWidth: 2.5,
                        ),
                    ],
                  ),
                ),
                if (lassoState.points.isNotEmpty)
                  PolylineLayer(
                    polylines: <Polyline>[
                      Polyline(
                        points: lassoState.isClosed
                            ? lassoState.closedLatLngs
                            : lassoState.points,
                        color: ext.primary,
                        strokeWidth: 2.5,
                      ),
                    ],
                  ),
                // Pointer leader lines connecting displaced non-overlapping pins back
                // to their exact geographic location when zoomed out.
                Builder(
                  builder: (mapContext) {
                    final liveZoom = MapCamera.of(mapContext).zoom;
                    final placedPins = _layoutPinsForZoom(mapState, liveZoom);
                    final displaced = placedPins
                        .where((p) => p.isDisplaced)
                        .toList(growable: false);
                    if (displaced.isEmpty) {
                      return const SizedBox.shrink();
                    }
                    return PolylineLayer(
                      polylines: <Polyline>[
                        for (final p in displaced)
                          Polyline(
                            points: <LatLng>[
                              p.anchorPosition,
                              p.displayPosition,
                            ],
                            color: p.candidate.isSelected
                                ? ext.ctaBg
                                : ext.primary.withValues(alpha: 0.78),
                            strokeWidth: p.candidate.isSelected ? 2.2 : 1.5,
                          ),
                      ],
                    );
                  },
                ),
                Builder(
                  builder: (mapContext) {
                    final liveZoom = MapCamera.of(mapContext).zoom;
                    final placedPins = _layoutPinsForZoom(mapState, liveZoom);
                    final showHint = liveZoom >= 13.0;
                    // Draw selected pin last so it stays on top of neighboring pills.
                    final orderedPins = <PlacedMapPin<MapPinDto>>[
                      ...placedPins.where((p) => !p.candidate.isSelected),
                      ...placedPins.where((p) => p.candidate.isSelected),
                    ];
                    return MarkerLayer(
                      markers: <Marker>[
                        if (_userGpsPosition != null)
                          Marker(
                            point: _userGpsPosition!,
                            width: 24,
                            height: 24,
                            child: IgnorePointer(
                              child: DecoratedBox(
                                key: const ValueKey<String>(
                                  'explore_user_gps_dot',
                                ),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF2563EB),
                                  shape: BoxShape.circle,
                                  border: Border.all(
                                    color: Colors.white,
                                    width: 3,
                                  ),
                                  boxShadow: const <BoxShadow>[
                                    BoxShadow(
                                      color: Color(0x44000000),
                                      blurRadius: 6,
                                      offset: Offset(0, 2),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        // Exact-location anchor dots for displaced callout pins.
                        for (final placed in orderedPins)
                          if (placed.isDisplaced)
                            Marker(
                              point: placed.anchorPosition,
                              width: 10,
                              height: 10,
                              child: IgnorePointer(
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    color: placed.candidate.isSelected
                                        ? ext.ctaBg
                                        : ext.primary,
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: Colors.white,
                                      width: 1.6,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                        // Non-overlapping, dynamically zoom-scaled single pins.
                        ...orderedPins.map((placed) {
                          final pin = placed.candidate.payload!;
                          final hint = showHint
                              ? SxPricePin.shortHintFromTitle(pin.title)
                              : null;
                          final hasExactPlot =
                              pin.modeKey == ModeKey.realEstate &&
                                  pin.locationPrecision ==
                                      LocationPrecision.exact &&
                                  pin.boundary != null &&
                                  pin.boundary!.coordinates.isNotEmpty;
                          final outerRing = hasExactPlot
                              ? geoJsonRingToLatLng(
                                  pin.boundary!.coordinates.first,
                                )
                              : const <LatLng>[];
                          final holeRings = hasExactPlot &&
                                  pin.boundary!.coordinates.length > 1
                              ? pin.boundary!.coordinates
                                  .sublist(1)
                                  .map(geoJsonRingToLatLng)
                                  .where((r) => r.length >= 3)
                                  .toList(growable: false)
                              : const <List<LatLng>>[];
                          final areaCents = liveZoom >= kPlotAreaLabelMinZoom &&
                                  outerRing.length >= 3
                              ? estimatePolygonAreaCents(
                                  outerRing,
                                  holes: holeRings,
                                )
                              : 0.0;
                          final showAreaBadge = areaCents >= 0.25;
                          final baseWidth = hint != null ? 124.0 : 112.0;
                          final baseHeight = (hint != null ? 58.0 : 52.0) +
                              (showAreaBadge ? 18.0 : 0.0);
                          return Marker(
                            point: placed.displayPosition,
                            width: baseWidth,
                            height: baseHeight,
                            // Sit above the centroid when not displaced so the plot stays clear.
                            alignment: !placed.isDisplaced &&
                                    liveZoom >= 15 &&
                                    hasExactPlot
                                ? Alignment.topCenter
                                : Alignment.center,
                            child: Transform.scale(
                              scale: placed.scale,
                              child: Column(
                                mainAxisSize: MainAxisSize.min,
                                children: <Widget>[
                                  SxPricePin.fromDto(
                                    pin,
                                    itemHint: hint,
                                    isSelected: pin.listingId ==
                                        mapState.selectedListingId,
                                    locale: locale,
                                    onTap: () => _handlePinTap(pin, mapState),
                                  ),
                                  if (showAreaBadge)
                                    Padding(
                                      padding: const EdgeInsets.only(top: 2),
                                      child: DecoratedBox(
                                        decoration: BoxDecoration(
                                          color: const Color(0xFF065F46)
                                              .withValues(alpha: 0.92),
                                          borderRadius:
                                              BorderRadius.circular(8),
                                          border: Border.all(
                                            color: Colors.white,
                                            width: 1,
                                          ),
                                        ),
                                        child: Padding(
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 6,
                                            vertical: 1.5,
                                          ),
                                          child: Text(
                                            formatCompactPlotArea(areaCents),
                                            style: const TextStyle(
                                              color: Colors.white,
                                              fontSize: 9.5,
                                              fontWeight: FontWeight.w700,
                                              height: 1.1,
                                            ),
                                          ),
                                        ),
                                      ),
                                    ),
                                ],
                              ),
                            ),
                          );
                        }),
                        ...mapState.clusters.map(
                          (cluster) {
                            String? label;
                            final minP = cluster.minPriceInr;
                            final medP = cluster.medianPriceInr;
                            if (minP != null && minP > 0) {
                              label = InrFormatter.formatCompact(
                                minP,
                                locale: locale,
                              );
                            } else if (medP != null && medP > 0) {
                              label = InrFormatter.formatCompact(
                                medP,
                                locale: locale,
                              );
                            } else if (minP == 0) {
                              label = strings.clusterFree;
                            }
                            return Marker(
                              point: LatLng(
                                cluster.point.lat,
                                cluster.point.lng,
                              ),
                              width: 76,
                              height: 56,
                              child: Transform.scale(
                                scale: MapPinCalloutLayout.pinScaleForZoom(
                                  liveZoom,
                                ),
                                child: SxClusterMarker(
                                  count: cluster.count,
                                  minPriceLabel: label,
                                  onTap: () => unawaited(
                                    _handleClusterTap(cluster, mapState),
                                  ),
                                ),
                              ),
                            );
                          },
                        ),
                      ],
                    );
                  },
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
                // Spiderfy radial fan-out connector lines + arrow dots + clickable item pills
                if (_spiderCenter != null && spiderPoints.isNotEmpty) ...<Widget>[
                  PolylineLayer(
                    polylines: <Polyline>[
                      for (final pt in spiderPoints)
                        Polyline(
                          points: <LatLng>[_spiderCenter!, pt],
                          strokeWidth: 2.5,
                          color: ext.primary,
                        ),
                    ],
                  ),
                  MarkerLayer(
                    markers: <Marker>[
                      // Center anchor dot (tap to collapse fan-out)
                      Marker(
                        point: _spiderCenter!,
                        width: 34,
                        height: 34,
                        child: GestureDetector(
                          key: const ValueKey<String>('explore_spider_collapse'),
                          onTap: _clearSpiderfy,
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              color: ext.primary,
                              shape: BoxShape.circle,
                              border: Border.all(color: Colors.white, width: 2.5),
                              boxShadow: const <BoxShadow>[
                                BoxShadow(
                                  color: Color(0x44000000),
                                  blurRadius: 6,
                                  offset: Offset(0, 2),
                                ),
                              ],
                            ),
                            child: const Icon(
                              Icons.close_rounded,
                              size: 16,
                              color: Colors.white,
                            ),
                          ),
                        ),
                      ),
                      // Fanned-out individual listing pins matching default single-ad SxPricePin
                      for (var i = 0; i < spiderPoints.length; i++)
                        Marker(
                          point: spiderPoints[i],
                          width: 124,
                          height: 58,
                          alignment: Alignment.center,
                          child: SxPricePin(
                            key: ValueKey<String>(
                              'spider_item_${_spiderItems[i].id}',
                            ),
                            priceInr: _spiderItems[i].price.amountInr,
                            modeKey: SellOxModeKey.fromWire(
                              _spiderItems[i].modeKey.wireValue,
                            ),
                            listingType: _spiderItems[i].listingType,
                            priceVerdict: _spiderItems[i].fairPriceVerdict,
                            shortPriceOverride:
                                _spiderItems[i].price.shortFormatted,
                            hasBoundary: _spiderItems[i].hasBoundary,
                            isPromoted: _spiderItems[i].isPromoted,
                            isSelected:
                                _spiderItems[i].id == mapState.selectedListingId,
                            itemHint: SxPricePin.shortHintFromTitle(
                              _spiderItems[i].title,
                            ),
                            locale: locale,
                            onTap: () => context.push(
                              RoutePaths.listingDetail(_spiderItems[i].id),
                            ),
                          ),
                        ),
                    ],
                  ),
                ],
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
                    onAssistantTap: () async {
                      final ok = await ByoAiGate.ensureConfigured(
                        context,
                        ref,
                        featureName: 'Ask AI',
                      );
                      if (ok && context.mounted) {
                        await context.push(RoutePaths.assistant);
                      }
                    },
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
                // Generalized category rail in All Items mode, sub-category rail in specific modes
                if (isAllMode ? topLevelModes.isNotEmpty : subCategories.isNotEmpty)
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
                              selected: isAllMode || filter.categoryKey == null,
                              selectedColor: ext.primarySoft,
                              materialTapTargetSize:
                                  MaterialTapTargetSize.padded,
                              onSelected: (_) => ref
                                  .read(discoveryFilterProvider.notifier)
                                  .setCategory(null),
                            ),
                          ),
                          if (isAllMode)
                            ...topLevelModes.map((mode) {
                              final modeEnum = SellOxModeKey.fromWire(mode.key);
                              return Padding(
                                padding: const EdgeInsets.only(
                                  right: SellOxSpacing.xs,
                                ),
                                child: FilterChip(
                                  label: Text(
                                    mode.localizedName(locale),
                                    textHeightBehavior:
                                        SellOxTypography.safeTextHeightBehavior,
                                  ),
                                  selected: false,
                                  selectedColor: ext.primarySoft,
                                  materialTapTargetSize:
                                      MaterialTapTargetSize.padded,
                                  onSelected: (_) => unawaited(
                                    ref
                                        .read(activeModeProvider.notifier)
                                        .selectMode(modeEnum),
                                  ),
                                ),
                              );
                            })
                          else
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
                // Radius selector + Phase 2/3 map overlay bar (Heatmap, Lasso, SafeMeetSpots)
                Padding(
                  padding: const EdgeInsets.symmetric(
                    vertical: SellOxSpacing.xs,
                  ),
                  child: SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.md,
                    ),
                    child: Row(
                      children: <Widget>[
                        ActionChip(
                          key: const ValueKey<String>('explore_radius_chip'),
                          avatar: Icon(
                            filter.geoScope == GeoScope.allIndia
                                ? Icons.public_rounded
                                : Icons.radar_rounded,
                            size: 16,
                            color: filter.isGeoFilterActive
                                ? ext.primary
                                : ext.inkSecondary,
                          ),
                          label: Text(
                            switch (filter.geoScope) {
                              GeoScope.viewport => strings.distance,
                              GeoScope.allIndia => strings.allIndiaLabel,
                              GeoScope.state =>
                                filter.selectedState ?? strings.stateScopeLabel,
                              GeoScope.radius => strings.radiusKm(filter.radiusKm),
                            },
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          backgroundColor: filter.isGeoFilterActive
                              ? ext.primarySoft
                              : ext.surfaceElevated,
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onPressed: () => _openRadiusSheet(filter),
                        ),
                        const SizedBox(width: SellOxSpacing.xs),
                        if (mapState.totalInViewport > 0) ...<Widget>[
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
                          const SizedBox(width: SellOxSpacing.xs),
                        ],
                        FilterChip(
                          key: const ValueKey<String>('explore_heatmap_chip'),
                          avatar: Icon(
                            Icons.layers_outlined,
                            size: 16,
                            color: ext.primary,
                          ),
                          label: Text(
                            strings.heatmap,
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          selected: heatmapState.isEnabled,
                          selectedColor: ext.primarySoft,
                          backgroundColor: ext.surfaceElevated,
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onSelected: (_) =>
                              unawaited(_toggleHeatmapOverlay(filter.center)),
                        ),
                        const SizedBox(width: SellOxSpacing.xs),
                        FilterChip(
                          key: const ValueKey<String>('explore_lasso_chip'),
                          avatar: Icon(
                            Icons.polyline_rounded,
                            size: 16,
                            color: ext.primary,
                          ),
                          label: Text(
                            strings.drawArea,
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          selected:
                              lassoState.isDrawing || lassoState.points.isNotEmpty,
                          selectedColor: ext.primarySoft,
                          backgroundColor: ext.surfaceElevated,
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onSelected: (active) {
                            final ctrl = ref.read(
                              lassoPolygonControllerProvider.notifier,
                            );
                            if (active) {
                              ctrl.startDrawing();
                            } else {
                              ctrl.clear();
                              ref
                                  .read(discoveryFilterProvider.notifier)
                                  .setPolygon(null);
                            }
                          },
                        ),
                        const SizedBox(width: SellOxSpacing.xs),
                        ActionChip(
                          key: const ValueKey<String>(
                            'explore_safe_meet_spots_chip',
                          ),
                          avatar: const Icon(
                            Icons.verified_user_outlined,
                            size: 16,
                            color: SellOxColors.verifiedGreen,
                          ),
                          label: Text(
                            strings.safeMeetSpot,
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          backgroundColor: ext.surfaceElevated,
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onPressed: () =>
                              _openSafeMeetSpotSheet(filter.center, locale),
                        ),
                      ],
                    ),
                  ),
                ),
                if (heatmapState.isEnabled)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(
                      SellOxSpacing.md,
                      0,
                      SellOxSpacing.md,
                      SellOxSpacing.xs,
                    ),
                    child: SxHeatmapLegendCard(
                      state: heatmapState,
                      locale: locale,
                      onUnitChanged: (unit) => ref
                          .read(heatmapOverlayControllerProvider.notifier)
                          .setUnit(unit),
                      onToggle: () => ref
                          .read(heatmapOverlayControllerProvider.notifier)
                          .toggle(),
                    ),
                  ),
                if (lassoState.isDrawing || lassoState.points.isNotEmpty)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(
                      SellOxSpacing.md,
                      0,
                      SellOxSpacing.md,
                      SellOxSpacing.xs,
                    ),
                    child: SxLassoActionBar(
                      state: lassoState,
                      locale: locale,
                      onUndo: () => ref
                          .read(lassoPolygonControllerProvider.notifier)
                          .undoVertex(),
                      onCloseRing: () => ref
                          .read(lassoPolygonControllerProvider.notifier)
                          .closePolygon(),
                      onClear: () {
                        ref.read(lassoPolygonControllerProvider.notifier).clear();
                        ref
                            .read(discoveryFilterProvider.notifier)
                            .setPolygon(null);
                      },
                      onSaveArea: () => _saveLassoArea(locale),
                    ),
                  ),
                if (mapState.totalInViewport > mapState.pins.length &&
                    mapState.pins.isNotEmpty &&
                    !mapState.isLoading &&
                    !_isZoomInPromptDismissed)
                  Padding(
                    padding: const EdgeInsets.fromLTRB(
                      SellOxSpacing.md,
                      SellOxSpacing.xs,
                      SellOxSpacing.md,
                      0,
                    ),
                    child: _ExploreZoomInBanner(
                      shownCount: mapState.pins.length,
                      totalCount: mapState.totalInViewport,
                      strings: strings,
                      onZoomIn: () => _zoomInForDenseArea(
                        filter.center,
                        mapState.zoom,
                      ),
                      onViewList: () => context.go(RoutePaths.browse),
                      onDismiss: () => setState(() {
                        _isZoomInPromptDismissed = true;
                      }),
                    ),
                  ),
              ],
            ),
          ),

          // Right controls: My Location + Ask AI + List View parity button
          Positioned(
            right: SellOxSpacing.md,
            bottom: mapState.listings.isNotEmpty ? 224 : 24,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.end,
              children: <Widget>[
                FloatingActionButton.small(
                  key: const ValueKey<String>('explore_my_location_fab'),
                  heroTag: 'explore_my_location_fab',
                  tooltip: strings.myLocation,
                  backgroundColor: ext.surfaceElevated,
                  foregroundColor:
                      _userGpsPosition != null ? ext.primary : ext.inkPrimary,
                  onPressed: _recenterToMyLocation,
                  child: _isLocating
                      ? SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: ext.primary,
                          ),
                        )
                      : Icon(
                          _userGpsPosition != null
                              ? Icons.my_location_rounded
                              : Icons.location_searching_rounded,
                        ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                FilledButton.icon(
                  key: const ValueKey<String>('explore_ask_ai_fab'),
                  onPressed: () async {
                    final ok = await ByoAiGate.ensureConfigured(
                      context,
                      ref,
                      featureName: 'Ask AI',
                    );
                    if (ok && context.mounted) {
                      await context.push(RoutePaths.assistant);
                    }
                  },
                  style: FilledButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                    backgroundColor: ext.ctaBg,
                    foregroundColor: ext.onPrimary,
                  ),
                  icon: const Icon(Icons.auto_awesome_rounded, size: 18),
                  label: Text(
                    strings.askAi,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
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

          // Left action stack above the bottom card: "Search this area", "Zoom Back"
          // and "Zoom to Plot / Ad". Stacked and width-capped so it clears List View.
          if (mapState.showSearchThisArea ||
              mapState.selectedListingId != null ||
              _preZoomCenter != null)
            Positioned(
              left: SellOxSpacing.md,
              bottom: mapState.listings.isNotEmpty ||
                      _showsEmptyCard(mapState, filter)
                  ? 232
                  : 40,
              width: MediaQuery.sizeOf(context).width * 0.55 - SellOxSpacing.md,
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  if (mapState.showSearchThisArea)
                    FilledButton.icon(
                      key: const ValueKey<String>('explore_search_this_area_pill'),
                      onPressed: () {
                        _clearSpiderfy();
                        setState(() {
                          _isEmptyBannerDismissed = false;
                          _isZoomInPromptDismissed = false;
                        });
                        unawaited(
                          ref
                              .read(exploreMapControllerProvider.notifier)
                              .searchThisArea(),
                        );
                      },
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
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  if (mapState.showSearchThisArea &&
                      (mapState.selectedListingId != null ||
                          _preZoomCenter != null))
                    const SizedBox(height: SellOxSpacing.sm),
                  if (mapState.selectedListingId != null ||
                      _preZoomCenter != null)
                    Builder(
                      builder: (context) {
                        final selId = mapState.selectedListingId;
                        var isPlotTarget = false;
                        if (selId != null) {
                          for (final p in mapState.pins) {
                            if (p.listingId == selId) {
                              isPlotTarget =
                                  p.modeKey == ModeKey.realEstate || p.hasBoundary;
                              break;
                            }
                          }
                          if (!isPlotTarget) {
                            for (final l in mapState.listings) {
                              if (l.id == selId) {
                                isPlotTarget = l.modeKey == ModeKey.realEstate;
                                break;
                              }
                            }
                          }
                        }
                        return Column(
                          mainAxisSize: MainAxisSize.min,
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            if (_preZoomCenter != null)
                              FilledButton.tonalIcon(
                                key: const ValueKey<String>('explore_zoom_back_pill'),
                                onPressed: _zoomBackToPreviousView,
                                style: FilledButton.styleFrom(
                                  minimumSize: const Size(0, 40),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 8,
                                  ),
                                  backgroundColor: ext.surfaceElevated,
                                  foregroundColor: ext.inkPrimary,
                                  side: BorderSide(color: ext.borderSubtle),
                                ),
                                icon: const Icon(Icons.undo_rounded, size: 18),
                                label: Text(
                                  strings.zoomBack,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  textHeightBehavior:
                                      SellOxTypography.safeTextHeightBehavior,
                                ),
                              ),
                            if (selId != null && _preZoomCenter != null)
                              const SizedBox(height: SellOxSpacing.sm),
                            if (selId != null)
                              FilledButton.tonalIcon(
                                key: const ValueKey<String>('explore_zoom_to_ad_pill'),
                                onPressed: () =>
                                    _zoomToSelectedListing(mapState, filter.center),
                                style: FilledButton.styleFrom(
                                  minimumSize: const Size(0, 40),
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 12,
                                    vertical: 8,
                                  ),
                                  backgroundColor: ext.surfaceElevated,
                                  foregroundColor: ext.ctaBg,
                                  side: BorderSide(color: ext.ctaBg.withValues(alpha: 0.4)),
                                ),
                                icon: Icon(
                                  isPlotTarget
                                      ? Icons.crop_free_rounded
                                      : Icons.zoom_in_rounded,
                                  size: 18,
                                ),
                                label: Text(
                                  isPlotTarget
                                      ? strings.zoomToPlot
                                      : strings.zoomToAd,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                  textHeightBehavior:
                                      SellOxTypography.safeTextHeightBehavior,
                                ),
                              ),
                          ],
                        );
                      },
                    ),
                ],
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
                  : (_showsEmptyCard(mapState, filter)
                      ? _ExploreEmptyCard(
                          strings: strings,
                          widenLabel: strings.widenButtonLabel(
                            filter.radiusKm,
                            isState: filter.geoScope == GeoScope.state,
                            isAllIndia: filter.geoScope == GeoScope.allIndia,
                          ),
                          showWidenButton: filter.geoScope != GeoScope.allIndia,
                          errorMessage: mapState.errorMessage,
                          onDismiss: () => setState(() {
                            _isEmptyBannerDismissed = true;
                          }),
                          onWiden: () {
                            setState(() => _isEmptyBannerDismissed = false);
                            ref
                                .read(discoveryFilterProvider.notifier)
                                .widenRadius(targetKm: 25);
                          },
                          onClear: () {
                            setState(() => _isEmptyBannerDismissed = false);
                            final notifier =
                                ref.read(discoveryFilterProvider.notifier);
                            notifier.clearFacets();
                            notifier.clearDistanceFilter();
                          },
                          onRetry: () {
                            setState(() => _isEmptyBannerDismissed = false);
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
    ),
    );
  }
}

class _ExploreEmptyCard extends StatelessWidget {
  const _ExploreEmptyCard({
    required this.strings,
    required this.widenLabel,
    required this.showWidenButton,
    required this.onDismiss,
    required this.onWiden,
    required this.onClear,
    required this.onRetry,
    this.errorMessage,
  });

  final ExploreStrings strings;
  final String widenLabel;
  final bool showWidenButton;
  final String? errorMessage;
  final VoidCallback onDismiss;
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
          padding: const EdgeInsets.fromLTRB(
            SellOxSpacing.md,
            SellOxSpacing.sm,
            SellOxSpacing.xs,
            SellOxSpacing.md,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Expanded(
                    child: Padding(
                      padding: const EdgeInsets.only(top: SellOxSpacing.xs),
                      child: Text(
                        isError ? strings.errorLoadingMap : strings.emptyTitle,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.title,
                      ),
                    ),
                  ),
                  IconButton(
                    key: const ValueKey<String>('explore_empty_dismiss_button'),
                    tooltip: strings.hideBannerTooltip,
                    icon: const Icon(Icons.close_rounded, size: 20),
                    visualDensity: VisualDensity.compact,
                    onPressed: onDismiss,
                  ),
                ],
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
                        if (showWidenButton)
                          FilledButton(
                            onPressed: onWiden,
                            style: FilledButton.styleFrom(
                              minimumSize: const Size(
                                SellOxSpacing.touchMin,
                                SellOxSpacing.touchMin,
                              ),
                            ),
                            child: Text(widenLabel),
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

/// Non-blocking prompt shown when a wide map viewport contains more listings
/// than the exact-pin display budget, inviting the user to zoom in for full
/// accuracy or switch to the full List view.
class _ExploreZoomInBanner extends StatelessWidget {
  const _ExploreZoomInBanner({
    required this.shownCount,
    required this.totalCount,
    required this.strings,
    required this.onZoomIn,
    required this.onViewList,
    required this.onDismiss,
  });

  final int shownCount;
  final int totalCount;
  final ExploreStrings strings;
  final VoidCallback onZoomIn;
  final VoidCallback onViewList;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final title = strings.zoomInBannerTitle;
    final subtitle = strings.zoomInBannerSubtitle(shownCount, totalCount);

    return Material(
      key: const ValueKey<String>('explore_zoom_in_overflow_banner'),
      color: ext.surfaceElevated,
      elevation: 4,
      borderRadius: BorderRadius.circular(SellOxRadius.lg),
      child: Container(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(SellOxRadius.lg),
          border: Border.all(
            color: ext.primary.withValues(alpha: 0.35),
          ),
        ),
        padding: const EdgeInsets.fromLTRB(
          SellOxSpacing.md,
          SellOxSpacing.sm,
          SellOxSpacing.xs,
          SellOxSpacing.sm,
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Icon(
                    Icons.zoom_in_map_rounded,
                    size: 18,
                    color: ext.primary,
                  ),
                ),
                const SizedBox(width: SellOxSpacing.xs),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        title,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.body.copyWith(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.caption.copyWith(
                          color: ext.inkSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: strings.dismiss,
                  onPressed: onDismiss,
                  visualDensity: VisualDensity.compact,
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(
                    minWidth: 32,
                    minHeight: 32,
                  ),
                  icon: Icon(
                    Icons.close_rounded,
                    size: 18,
                    color: ext.inkMuted,
                  ),
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Wrap(
              spacing: SellOxSpacing.xs,
              runSpacing: SellOxSpacing.xs,
              children: <Widget>[
                FilledButton.icon(
                  key: const ValueKey<String>('explore_zoom_in_overflow_btn'),
                  onPressed: onZoomIn,
                  style: FilledButton.styleFrom(
                    backgroundColor: ext.ctaBg,
                    foregroundColor: ext.onPrimary,
                    visualDensity: VisualDensity.compact,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                  ),
                  icon: const Icon(Icons.add_rounded, size: 16),
                  label: Text(
                    strings.zoomIn,
                    textHeightBehavior:
                        SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
                OutlinedButton.icon(
                  key: const ValueKey<String>('explore_view_all_list_btn'),
                  onPressed: onViewList,
                  style: OutlinedButton.styleFrom(
                    visualDensity: VisualDensity.compact,
                    padding: const EdgeInsets.symmetric(
                      horizontal: 12,
                      vertical: 8,
                    ),
                  ),
                  icon: const Icon(Icons.list_rounded, size: 16),
                  label: Text(
                    strings.viewAllInList(totalCount),
                    textHeightBehavior:
                        SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
