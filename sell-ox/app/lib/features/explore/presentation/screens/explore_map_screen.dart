import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart' show Geolocator;
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart' hide SafeMeetSpotType;
import 'package:sellox/core/api/generated/models.dart' hide SafeMeetSpotDto;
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
import 'package:sellox/features/explore/application/explore_p2_controllers.dart';
import 'package:sellox/features/explore/domain/explore_p2_models.dart';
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
  LatLng? _userGpsPosition;
  double? _userGpsAccuracyMeters;
  String? _selectedSafeSpotId;

  static const List<SafeMeetSpotDto> _kFallbackSafeMeetSpots = <SafeMeetSpotDto>[
    SafeMeetSpotDto(
      id: 'spot_tvm_technopark',
      nameEn: 'Technopark Main Gate Police Aid Post',
      nameMl: 'ടെക്നോപാർക്ക് മെയിൻ ഗേറ്റ് പോലീസ് എയ്ഡ്',
      spotType: SafeMeetSpotType.policeAid,
      address: 'NH 66 Bypass, Kazhakkoottam, Thiruvananthapuram',
      lat: 8.5581,
      lng: 76.8816,
      distanceMeters: 350,
      hasCctv: true,
      is24Hours: true,
    ),
    SafeMeetSpotDto(
      id: 'spot_tvm_lulu',
      nameEn: 'Lulu Mall Main Atrium Security Desk',
      nameMl: 'ലുലു മാൾ മെയിൻ ഗേറ്റ് സെക്യൂരിറ്റി',
      spotType: SafeMeetSpotType.mall,
      address: 'Akkulam, Thiruvananthapuram',
      lat: 8.5227,
      lng: 76.9001,
      distanceMeters: 1800,
      hasCctv: true,
    ),
    SafeMeetSpotDto(
      id: 'spot_tvm_infopark',
      nameEn: 'Technopark Phase 3 Security Plaza',
      nameMl: 'ടെക്നോപാർക്ക് ഫേസ് 3 ഗേറ്റ്',
      spotType: SafeMeetSpotType.techparkGate,
      address: 'Kulathoor, Kazhakkoottam',
      lat: 8.5465,
      lng: 76.8797,
      distanceMeters: 920,
      hasCctv: true,
      is24Hours: true,
    ),
  ];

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
        final isMl = Localizations.localeOf(context).languageCode == 'ml';
        final isServiceOff =
            fix.failureReason == LocationFailureReason.serviceDisabled;
        final isPermBlocked =
            fix.failureReason == LocationFailureReason.permissionDenied ||
                fix.failureReason ==
                    LocationFailureReason.permissionDeniedForever;
        final msg = isServiceOff
            ? (isMl
                ? 'ഫോണിലെ ലൊക്കേഷൻ (GPS) ഓൺ ചെയ്യുക.'
                : 'Turn on device Location (GPS) to center on your position.')
            : (isPermBlocked
                ? (isMl
                    ? 'Sell-Ox-ന് ലൊക്കേഷൻ അനുമതി നൽകുക.'
                    : 'Allow Location permission to show listings near you.')
                : (isMl
                    ? 'നിലവിലെ GPS സ്ഥാനം ലഭ്യമായില്ല.'
                    : 'Could not acquire GPS fix right now.'));
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..showSnackBar(
            SnackBar(
              content: Text(msg),
              action: (isServiceOff ||
                      fix.failureReason ==
                          LocationFailureReason.permissionDeniedForever)
                  ? SnackBarAction(
                      label: isMl ? 'സെറ്റിംഗ്സ്' : 'Settings',
                      onPressed: () {
                        if (isServiceOff) {
                          unawaited(Geolocator.openLocationSettings());
                        } else {
                          unawaited(Geolocator.openAppSettings());
                        }
                      },
                    )
                  : null,
            ),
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

  Future<void> _openRadiusSheet(int currentRadiusKm) async {
    final selected = await SxRadiusSelectorSheet.show(
      context,
      initialRadiusKm: currentRadiusKm,
    );
    if (selected != null && mounted) {
      ref.read(discoveryFilterProvider.notifier).setRadiusKm(selected);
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
    var spots = _kFallbackSafeMeetSpots;
    try {
      final resp = await ref.read(apiDioProvider).get<Object?>(
        Endpoints.safeMeetSpots,
        queryParameters: <String, Object?>{
          'lat': center.latitude,
          'lng': center.longitude,
        },
      );
      final raw = resp.data;
      List<Object?>? list;
      if (raw is Map<Object?, Object?>) {
        final data = raw['data'];
        if (data is List<Object?>) {
          list = data;
        } else if (data is Map<Object?, Object?> &&
            data['spots'] is List<Object?>) {
          list = data['spots'] as List<Object?>;
        } else if (raw['spots'] is List<Object?>) {
          list = raw['spots'] as List<Object?>;
        }
      }
      if (list != null && list.isNotEmpty) {
        final parsed = list
            .whereType<Map<Object?, Object?>>()
            .map((item) {
              final m = Map<String, Object?>.from(item);
              final pt = m['point'] ?? m['location'];
              var lat = (m['lat'] as num?)?.toDouble() ?? center.latitude;
              var lng = (m['lng'] as num?)?.toDouble() ?? center.longitude;
              if (pt is Map<Object?, Object?>) {
                lat = (pt['lat'] as num?)?.toDouble() ?? lat;
                lng = (pt['lng'] as num?)?.toDouble() ?? lng;
              }
              return SafeMeetSpotDto(
                id: (m['id'] ?? 'spot').toString(),
                nameEn: (m['nameEn'] ?? m['name'] ?? 'SafeMeetSpot').toString(),
                nameMl: (m['nameMl'] ?? m['name'] ?? 'സുരക്ഷിത മീറ്റ് സ്പോട്ട്')
                    .toString(),
                spotType: SafeMeetSpotType.fromWire(m['spotType'] ?? m['type']),
                address: (m['address'] ?? m['localityName'] ?? 'Kerala')
                    .toString(),
                lat: lat,
                lng: lng,
                distanceMeters: (m['distanceMeters'] as num?)?.toInt(),
                hasCctv: m['hasCctv'] != false,
                is24Hours: m['is24Hours'] == true,
              );
            })
            .toList(growable: false);
        if (parsed.isNotEmpty) {
          spots = parsed;
        }
      }
    } on Object {
      // Keep curated fallback spots when offline.
    }

    if (!mounted) return;
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        return DraggableScrollableSheet(
          expand: false,
          initialChildSize: 0.72,
          minChildSize: 0.45,
          maxChildSize: 0.92,
          builder: (_, scrollCtrl) => SingleChildScrollView(
            controller: scrollCtrl,
            padding: const EdgeInsets.all(SellOxSpacing.md),
            child: SxSafeMeetSpotPicker(
              spots: spots,
              selectedSpotId: _selectedSafeSpotId,
              locale: locale,
              onSpotSelected: (spot) {
                setState(() => _selectedSafeSpotId = spot.id);
                Navigator.of(sheetCtx).pop();
                try {
                  _mapController.move(LatLng(spot.lat, spot.lng), 15);
                } on Object {
                  // Ignore if map camera is not yet attached in headless tests.
                }
                if (mounted) {
                  ScaffoldMessenger.of(context).showSnackBar(
                    SnackBar(
                      content: Text(
                        '${spot.localizedName(locale)} (${spot.spotType.labelFor(locale)})',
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
    final isMl = locale.languageCode == 'ml';
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(
          isMl
              ? 'തിരഞ്ഞെടുത്ത പ്രദേശത്തിനുള്ളിൽ തിരയുന്നു'
              : 'Custom polygon area applied to search',
        ),
      ),
    );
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
    final heatmapState = ref.watch(heatmapOverlayControllerProvider);
    final lassoState = ref.watch(lassoPolygonControllerProvider);
    final catalog = ref.watch(modeConfigProvider);
    final isMl = locale.languageCode == 'ml';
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
                onTap: (_, latLng) {
                  if (lassoState.isDrawing && !lassoState.isClosed) {
                    ref
                        .read(lassoPolygonControllerProvider.notifier)
                        .addVertex(latLng);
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
                // Read the live camera so every kind of zoom shows the plots.
                Builder(
                  builder: (mapContext) => PolygonLayer(
                    polygons: <Polygon>[
                      ..._buildPlotPolygons(
                        mapState,
                        ext,
                        MapCamera.of(mapContext).zoom.round(),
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
                Builder(
                  builder: (mapContext) => MarkerLayer(
                  markers: <Marker>[
                    if (_userGpsPosition != null)
                      Marker(
                        point: _userGpsPosition!,
                        width: 24,
                        height: 24,
                        child: IgnorePointer(
                          child: DecoratedBox(
                            key: const ValueKey<String>('explore_user_gps_dot'),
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
                            isMl ? 'ഹീറ്റ്മാപ്പ്' : 'Heatmap',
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
                            isMl ? 'പ്രദേശം വരയ്ക്കുക' : 'Draw area',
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
                            isMl ? 'സുരക്ഷിത സ്പോട്ട്' : 'SafeMeetSpot',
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
              ],
            ),
          ),

          // Right controls: My Location + Ask AI + List View parity button
          Positioned(
            right: SellOxSpacing.md,
            bottom: mapState.listings.isNotEmpty ? 212 : 24,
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
                  onPressed: () => context.push(RoutePaths.assistant),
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
                    isMl ? 'AI-യോട് ചോദിക്കുക' : 'Ask AI',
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
