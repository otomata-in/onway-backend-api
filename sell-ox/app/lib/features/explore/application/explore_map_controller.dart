import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/utils/throttle_debounce.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/data/explore_repository.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/domain/explore_models.dart';
import 'package:sellox/features/explore/domain/plot_boundary_geometry.dart';

const Object _kUnset = Object();

/// How the currently selected listing was chosen (prevents carousel <-> map loops).
enum ExploreSelectionSource {
  none,
  pinTap,
  carouselSwipe,
}

/// Immutable UI state for `ExploreMapScreen` (`08 §5`).
@immutable
class ExploreMapState {
  const ExploreMapState({
    this.clusters = const <MapClusterDto>[],
    this.pins = const <MapPinDto>[],
    this.listings = const <ListingCardDto>[],
    this.totalInViewport = 0,
    this.zoom = 14,
    this.selectedListingId,
    this.selectionSource = ExploreSelectionSource.none,
    this.isLoading = false,
    this.isOfflineCache = false,
    this.cachedAtUtc,
    this.errorMessage,
    this.showSearchThisArea = false,
    this.isProgrammaticScroll = false,
    this.isProgrammaticMove = false,
    this.lastFetchedBounds,
  });

  final List<MapClusterDto> clusters;
  final List<MapPinDto> pins;
  final List<ListingCardDto> listings;
  final int totalInViewport;
  final int zoom;
  final String? selectedListingId;
  final ExploreSelectionSource selectionSource;
  final bool isLoading;
  final bool isOfflineCache;
  final DateTime? cachedAtUtc;
  final String? errorMessage;
  final bool showSearchThisArea;

  /// Guard preventing `PageView.onPageChanged` from re-selecting a pin during
  /// programmatic scroll (`07 §8.3`).
  final bool isProgrammaticScroll;

  /// Guard preventing `MapEventMoveEnd` from triggering a redundant refetch
  /// during programmatic camera pan (`07 §8.3`).
  final bool isProgrammaticMove;
  final GeoBoundsDto? lastFetchedBounds;

  /// Selected [MapPinDto] if currently loaded in the viewport.
  MapPinDto? get selectedPin {
    final id = selectedListingId;
    if (id == null) {
      return null;
    }
    for (final pin in pins) {
      if (pin.listingId == id) {
        return pin;
      }
    }
    return null;
  }

  /// Index of the selected listing inside [listings] (or `-1` if absent).
  int get selectedListingIndex {
    final id = selectedListingId;
    if (id == null) {
      return -1;
    }
    for (var i = 0; i < listings.length; i++) {
      if (listings[i].id == id) {
        return i;
      }
    }
    return -1;
  }

  /// Real-estate `EXACT` plot polygons visible starting at `zoom >= 14` (`00 D-26`, `08 §5.4 #4`).
  List<MapPinDto> get visibleExactBoundaryPins =>
      exactBoundaryPinsAt(zoom.toDouble());

  /// Same rule for the live continuous camera zoom, which can be ahead of [zoom].
  List<MapPinDto> exactBoundaryPinsAt(num cameraZoom) {
    if (cameraZoom < kPlotBoundaryMinZoom) {
      return const <MapPinDto>[];
    }
    return pins
        .where(
          (pin) =>
              pin.modeKey == ModeKey.realEstate &&
              pin.hasBoundary &&
              pin.locationPrecision == LocationPrecision.exact &&
              pin.boundary != null &&
              pin.boundary!.coordinates.isNotEmpty,
        )
        .toList(growable: false);
  }

  ExploreMapState copyWith({
    List<MapClusterDto>? clusters,
    List<MapPinDto>? pins,
    List<ListingCardDto>? listings,
    int? totalInViewport,
    int? zoom,
    Object? selectedListingId = _kUnset,
    ExploreSelectionSource? selectionSource,
    bool? isLoading,
    bool? isOfflineCache,
    Object? cachedAtUtc = _kUnset,
    Object? errorMessage = _kUnset,
    bool? showSearchThisArea,
    bool? isProgrammaticScroll,
    bool? isProgrammaticMove,
    Object? lastFetchedBounds = _kUnset,
  }) {
    return ExploreMapState(
      clusters: clusters ?? this.clusters,
      pins: pins ?? this.pins,
      listings: listings ?? this.listings,
      totalInViewport: totalInViewport ?? this.totalInViewport,
      zoom: zoom ?? this.zoom,
      selectedListingId: identical(selectedListingId, _kUnset)
          ? this.selectedListingId
          : selectedListingId as String?,
      selectionSource: selectionSource ?? this.selectionSource,
      isLoading: isLoading ?? this.isLoading,
      isOfflineCache: isOfflineCache ?? this.isOfflineCache,
      cachedAtUtc: identical(cachedAtUtc, _kUnset)
          ? this.cachedAtUtc
          : cachedAtUtc as DateTime?,
      errorMessage: identical(errorMessage, _kUnset)
          ? this.errorMessage
          : errorMessage as String?,
      showSearchThisArea: showSearchThisArea ?? this.showSearchThisArea,
      isProgrammaticScroll: isProgrammaticScroll ?? this.isProgrammaticScroll,
      isProgrammaticMove: isProgrammaticMove ?? this.isProgrammaticMove,
      lastFetchedBounds: identical(lastFetchedBounds, _kUnset)
          ? this.lastFetchedBounds
          : lastFetchedBounds as GeoBoundsDto?,
    );
  }
}

/// Manages map viewport fetches (`300ms` pan debounce + `CancelToken`), offline
/// cached area fallback, and loop-guarded pin <-> carousel selection (`07 §8.2–8.3`).
class ExploreMapController extends Notifier<ExploreMapState> {
  static const Duration panDebounceDuration = Duration(milliseconds: 300);
  static const Duration autoSearchDelay = Duration(milliseconds: 1500);

  late final Debouncer _panDebouncer;
  late final Debouncer _autoSearchDebouncer;
  CancelToken? _activeCancelToken;
  int _fetchGeneration = 0;
  GeoBoundsDto? _pendingCameraBounds;
  int _pendingCameraZoom = 14;
  int? _lastFetchedZoom;
  bool _disposed = false;

  @override
  ExploreMapState build() {
    _disposed = false;
    _panDebouncer = Debouncer(delay: panDebounceDuration);
    _autoSearchDebouncer = Debouncer(delay: autoSearchDelay);

    ref.listen<DiscoveryFilterState>(discoveryFilterProvider, (prev, next) {
      if (prev == null) {
        return;
      }
      final modeChanged = prev.mode != next.mode;
      final scopeChanged = prev.radiusKm != next.radiusKm ||
          prev.geoScope != next.geoScope ||
          prev.selectedState != next.selectedState ||
          prev.center != next.center;
      final filterChanged = prev.categoryKey != next.categoryKey ||
          prev.listingType != next.listingType ||
          prev.priceMin != next.priceMin ||
          prev.priceMax != next.priceMax ||
          prev.query != next.query ||
          prev.conditions != next.conditions ||
          !mapEquals(prev.attributes, next.attributes);
      if (modeChanged || scopeChanged || filterChanged) {
        _cancelInFlight();
        if (modeChanged) {
          state = state.copyWith(
            clusters: const <MapClusterDto>[],
            pins: const <MapPinDto>[],
            listings: const <ListingCardDto>[],
            selectedListingId: null,
            showSearchThisArea: false,
          );
          unawaited(loadCachedArea());
        }
        // When an explicit radius/state/All India scope changes, query the NEW
        // scope's true bounding box & zoom; when returning to free viewport mode,
        // keep the current map camera bounds.
        final useScopeBounds = scopeChanged && next.isGeoFilterActive;
        final bounds = useScopeBounds
            ? next.boundsForScope()
            : (_pendingCameraBounds ?? state.lastFetchedBounds ?? next.boundsForScope());
        final targetZoom = useScopeBounds ? next.zoomForScope() : _pendingCameraZoom;
        unawaited(fetchViewport(bounds: bounds, zoom: targetZoom));
      }
    });

    ref.onDispose(() {
      _disposed = true;
      _panDebouncer.dispose();
      _autoSearchDebouncer.dispose();
      _cancelInFlight();
    });

    return const ExploreMapState();
  }

  /// Hydrates the last cached viewport for the active mode (`08 §5.4 #1`).
  Future<void> loadCachedArea() async {
    final filter = ref.read(discoveryFilterProvider);
    final repo = ref.read(exploreRepositoryProvider);
    final snapshot = await repo.readCachedViewport(filter.mode.wireKey);
    if (_disposed || snapshot == null) {
      return;
    }
    if (state.pins.isEmpty && state.clusters.isEmpty) {
      _lastFetchedZoom = snapshot.viewport.zoom;
      state = state.copyWith(
        clusters: snapshot.viewport.clusters,
        pins: snapshot.viewport.pins,
        listings: snapshot.listings,
        totalInViewport: snapshot.viewport.totalInViewport,
        zoom: snapshot.viewport.zoom,
        // Hydrate cache silently during startup so online launches never flash
        // a misleading "Offline" banner before the live response arrives.
        isOfflineCache: false,
        cachedAtUtc: snapshot.savedAtUtc,
      );
    }
  }

  /// Marks the next camera move as programmatic so `onCameraMoveEnd` does not
  /// schedule a redundant auto-search timer.
  void markProgrammaticMove() {
    _panDebouncer.cancel();
    _autoSearchDebouncer.cancel();
    if (!state.isProgrammaticMove) {
      state = state.copyWith(isProgrammaticMove: true);
    }
  }

  /// Called when the user starts panning the map.
  void onUserPanStart() {
    _panDebouncer.cancel();
    _autoSearchDebouncer.cancel();
    _cancelInFlight();
  }

  /// Called when the map camera settles after a user drag/zoom.
  /// - Fast-path (`300ms`): initial fetch, explicit `autoFetch`, or crossing
  ///   real-estate plot-boundary zoom tiers (`z14+`, `z16+`, `z18+`).
  /// - Idle auto-search (`1.5s`): automatically invokes "Search this area"
  ///   once the user stops moving the map for 1.5 seconds.
  void onCameraMoveEnd({
    required GeoBoundsDto bounds,
    required int zoom,
    bool autoFetch = false,
  }) {
    _pendingCameraBounds = bounds;
    _pendingCameraZoom = zoom;

    if (state.isProgrammaticMove) {
      state = state.copyWith(isProgrammaticMove: false, zoom: zoom);
      return;
    }

    _panDebouncer.cancel();
    _autoSearchDebouncer.cancel();

    final needsBoundaryRefresh = shouldAutoFetchPlotBoundaries(
      nextZoom: zoom,
      lastFetchedZoom: _lastFetchedZoom,
      pins: state.pins,
    );
    if (autoFetch || state.lastFetchedBounds == null || needsBoundaryRefresh) {
      _panDebouncer.run(() {
        if (_disposed) {
          return;
        }
        unawaited(fetchViewport(bounds: bounds, zoom: zoom));
      });
      return;
    }

    state = state.copyWith(
      zoom: zoom,
      showSearchThisArea: true,
    );
    _autoSearchDebouncer.run(() {
      if (_disposed) {
        return;
      }
      unawaited(fetchViewport(bounds: bounds, zoom: zoom));
    });
  }

  /// Explicitly triggers a viewport refresh for the current settled camera bounds.
  Future<void> searchThisArea() async {
    _panDebouncer.cancel();
    _autoSearchDebouncer.cancel();
    final bounds = _pendingCameraBounds ?? state.lastFetchedBounds;
    if (bounds == null) {
      return;
    }
    state = state.copyWith(showSearchThisArea: false);
    await fetchViewport(bounds: bounds, zoom: _pendingCameraZoom);
  }

  /// Fetches `/v1/map/listings` and carousel cards for [bounds] and [zoom],
  /// cancelling any stale in-flight request via [CancelToken].
  Future<void> fetchViewport({
    required GeoBoundsDto bounds,
    required int zoom,
  }) async {
    _panDebouncer.cancel();
    _autoSearchDebouncer.cancel();
    _cancelInFlight();
    final token = CancelToken();
    _activeCancelToken = token;
    final generation = ++_fetchGeneration;
    final clampedZoom = zoom.clamp(1, 20);
    _pendingCameraBounds = bounds;
    _pendingCameraZoom = clampedZoom;

    final filter = ref.read(discoveryFilterProvider);
    final repo = ref.read(exploreRepositoryProvider);

    state = state.copyWith(
      isLoading: true,
      errorMessage: null,
      showSearchThisArea: false,
      zoom: clampedZoom,
    );

    try {
      // At very wide zoom-out (e.g. entire India), skip the bottom carousel query
      // to avoid doubling backend load with 20 scattered country-wide items.
      final skipCarousel = clampedZoom <= 6;
      final viewportFuture = repo.fetchViewport(
        filter: filter,
        bounds: bounds,
        zoom: clampedZoom,
        cancelToken: token,
      );
      final listingsFuture = skipCarousel
          ? Future<List<ListingCardDto>>.value(const <ListingCardDto>[])
          : repo.fetchCarouselListings(
              filter: filter,
              bounds: bounds,
              limit: 20,
              cancelToken: token,
            );
      final results = await Future.wait<Object>(<Future<Object>>[
        viewportFuture,
        listingsFuture,
      ]);

      if (_disposed || generation != _fetchGeneration || token.isCancelled) {
        return;
      }

      final viewport = results[0] as MapViewportResponse;
      final listings = results[1] as List<ListingCardDto>;

      // Enforce client-side promoted pin safety cap (`<= 30`, `AGENTS.md §4`).
      final cappedPins = _enforcePromotedCap(viewport.pins);
      final nowUtc = DateTime.now().toUtc();
      _lastFetchedZoom = viewport.zoom;

      state = state.copyWith(
        clusters: viewport.clusters,
        pins: cappedPins,
        listings: listings,
        totalInViewport: viewport.totalInViewport,
        zoom: viewport.zoom,
        isLoading: false,
        isOfflineCache: false,
        cachedAtUtc: nowUtc,
        errorMessage: null,
        showSearchThisArea: false,
        lastFetchedBounds: bounds,
      );

      unawaited(
        repo.writeCachedViewport(
          filter.mode.wireKey,
          ExploreViewportCacheSnapshot(
            viewport: viewport.copyWith(pins: cappedPins),
            listings: listings,
            savedAtUtc: nowUtc,
          ),
        ),
      );
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || generation != _fetchGeneration) {
        return;
      }
      final isNetworkOffline =
          e.type == DioExceptionType.connectionError ||
          e.type == DioExceptionType.connectionTimeout ||
          e.type == DioExceptionType.receiveTimeout ||
          e.type == DioExceptionType.sendTimeout ||
          (e.response?.statusCode ?? 0) >= 500;
      await _handleFetchFailure(
        repo,
        filter.mode.wireKey,
        e.message,
        isNetworkOffline: isNetworkOffline,
      );
    } on Object catch (e) {
      if (generation != _fetchGeneration) {
        return;
      }
      await _handleFetchFailure(
        repo,
        filter.mode.wireKey,
        e.toString(),
        isNetworkOffline: false,
      );
    }
  }

  Future<void> _handleFetchFailure(
    ExploreRepository repo,
    String modeKey,
    String? message, {
    required bool isNetworkOffline,
  }) async {
    if (isNetworkOffline) {
      final cached = await repo.readCachedViewport(modeKey);
      if (_disposed) {
        return;
      }
      if (cached != null && state.pins.isEmpty && state.clusters.isEmpty) {
        state = state.copyWith(
          clusters: cached.viewport.clusters,
          pins: cached.viewport.pins,
          listings: cached.listings,
          totalInViewport: cached.viewport.totalInViewport,
          zoom: cached.viewport.zoom,
          isLoading: false,
          isOfflineCache: true,
          cachedAtUtc: cached.savedAtUtc,
          errorMessage: null,
        );
        return;
      }
      state = state.copyWith(
        isLoading: false,
        isOfflineCache: cached != null,
        errorMessage: message ?? 'Network error',
      );
      return;
    }

    if (_disposed) {
      return;
    }
    // Non-network API errors (e.g. 400/422/429) must never masquerade as "Offline".
    state = state.copyWith(
      isLoading: false,
      isOfflineCache: false,
      errorMessage: message ?? 'Could not load listings right now',
    );
  }

  List<MapPinDto> _enforcePromotedCap(List<MapPinDto> pins) {
    const maxPromoted = 30;
    var promotedCount = 0;
    final out = <MapPinDto>[];
    for (final pin in pins) {
      if (pin.isPromoted) {
        if (promotedCount >= maxPromoted) {
          continue;
        }
        promotedCount++;
      }
      out.add(pin);
    }
    return List<MapPinDto>.unmodifiable(out);
  }

  /// Selects a listing from a map pin tap and sets the loop guard so the
  /// carousel's programmatic scroll does not echo back (`07 §8.3`).
  void selectFromPin(String listingId) {
    if (state.selectedListingId == listingId &&
        state.selectionSource == ExploreSelectionSource.pinTap) {
      return;
    }
    state = state.copyWith(
      selectedListingId: listingId,
      selectionSource: ExploreSelectionSource.pinTap,
      isProgrammaticScroll: true,
    );
  }

  /// Called once the carousel's programmatic `animateToPage` finishes.
  void clearProgrammaticScrollGuard() {
    if (state.isProgrammaticScroll) {
      state = state.copyWith(isProgrammaticScroll: false);
    }
  }

  /// Called when the user swipes the bottom carousel (`07 §8.3`).
  /// Returns `true` if a camera pan should be initiated by the screen.
  bool selectFromCarouselIndex(int index) {
    if (state.isProgrammaticScroll) {
      return false;
    }
    if (index < 0 || index >= state.listings.length) {
      return false;
    }
    final listing = state.listings[index];
    if (state.selectedListingId == listing.id) {
      return false;
    }
    state = state.copyWith(
      selectedListingId: listing.id,
      selectionSource: ExploreSelectionSource.carouselSwipe,
      isProgrammaticMove: true,
    );
    return true;
  }

  /// Clears the programmatic move guard after camera animation completes.
  void clearProgrammaticMoveGuard() {
    if (state.isProgrammaticMove) {
      state = state.copyWith(isProgrammaticMove: false);
    }
  }

  void _cancelInFlight() {
    final token = _activeCancelToken;
    if (token != null && !token.isCancelled) {
      token.cancel('superseded');
    }
    _activeCancelToken = null;
  }
}

/// Returns `true` when zooming into `zoom >= kPlotBoundaryMinZoom` (14) should
/// automatically refresh the viewport so real-estate plot boundaries load
/// dynamically without requiring a manual "Search this area" tap.
bool shouldAutoFetchPlotBoundaries({
  required int nextZoom,
  required int? lastFetchedZoom,
  required List<MapPinDto> pins,
}) {
  if (nextZoom < kPlotBoundaryMinZoom) {
    return false;
  }

  final hasUnloadedPlotBoundary = pins.any(
    (pin) =>
        pin.modeKey == ModeKey.realEstate &&
        pin.hasBoundary &&
        pin.locationPrecision == LocationPrecision.exact &&
        (pin.boundary == null || pin.boundary!.coordinates.isEmpty),
  );
  if (hasUnloadedPlotBoundary) {
    return true;
  }

  // Crossed upward from zoomed-out (< 14) into plot-boundary zoom (>= 14).
  if (lastFetchedZoom != null && lastFetchedZoom < kPlotBoundaryMinZoom) {
    return true;
  }

  // Upgraded into a sharper PostGIS boundary simplification tier (z16 / z18)
  // while exact real-estate plot boundaries are present.
  final hasAnyExactPlot = pins.any(
    (pin) =>
        pin.modeKey == ModeKey.realEstate &&
        pin.hasBoundary &&
        pin.locationPrecision == LocationPrecision.exact,
  );
  if (hasAnyExactPlot && lastFetchedZoom != null) {
    if (lastFetchedZoom < 16 && nextZoom >= 16) {
      return true;
    }
    if (lastFetchedZoom < 18 && nextZoom >= 18) {
      return true;
    }
  }
  return false;
}

/// Canonical Riverpod provider for `ExploreMapScreen`.
final exploreMapControllerProvider =
    NotifierProvider<ExploreMapController, ExploreMapState>(
  ExploreMapController.new,
);
