import 'dart:async';
import 'dart:typed_data';

import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/location/cached_tile_provider.dart';
import 'package:sellox/core/location/location_service.dart';

class _FakeGeolocatorAdapter implements GeolocatorAdapter {
  _FakeGeolocatorAdapter({
    this.serviceEnabled = true,
    this.initialPermission = LocationPermission.whileInUse,
    this.requestedPermission = LocationPermission.whileInUse,
    this.errorToThrow,
  });

  bool serviceEnabled;
  LocationPermission initialPermission;
  LocationPermission requestedPermission;
  Object? errorToThrow;

  int checkPermissionCalls = 0;
  int requestPermissionCalls = 0;
  int getCurrentPositionCalls = 0;
  LocationSettings? lastLocationSettings;

  @override
  Future<bool> isLocationServiceEnabled() async => serviceEnabled;

  @override
  Future<LocationPermission> checkPermission() async {
    checkPermissionCalls++;
    return initialPermission;
  }

  @override
  Future<LocationPermission> requestPermission() async {
    requestPermissionCalls++;
    return requestedPermission;
  }

  @override
  Future<Position> getCurrentPosition({
    LocationSettings? locationSettings,
  }) async {
    getCurrentPositionCalls++;
    lastLocationSettings = locationSettings;
    final err = errorToThrow;
    if (err != null) {
      throw err;
    }
    return Position(
      longitude: 76.8825,
      latitude: 8.5592,
      timestamp: DateTime.utc(2026, 12, 22),
      accuracy: 12.5,
      altitude: 0,
      altitudeAccuracy: 0,
      heading: 0,
      headingAccuracy: 0,
      speed: 0,
      speedAccuracy: 0,
    );
  }
}

void main() {
  group('LocationService', () {
    test('acquires single whileInUse GPS fix when permission granted', () async {
      final adapter = _FakeGeolocatorAdapter();
      final service = LocationService(adapter: adapter);

      final result = await service.acquireCurrentFix();

      expect(result.source, LocationFixSource.gps);
      expect(result.isFallback, isFalse);
      expect(result.failureReason, LocationFailureReason.none);
      expect(result.position.latitude, closeTo(8.5592, 0.0001));
      expect(result.position.longitude, closeTo(76.8825, 0.0001));
      expect(result.accuracyMeters, 12.5);
      expect(result.localityLabel, contains('Kazhakkoottam'));
      expect(service.lastGpsResolution, isNotNull);
      expect(
        inferLocalityForPosition(const LatLng(10.5934, 76.0801)).localityLabel,
        'Guruvayur, Thrissur',
      );
      expect(adapter.getCurrentPositionCalls, 1);
      expect(adapter.requestPermissionCalls, 0);
      expect(adapter.lastLocationSettings?.timeLimit, LocationService.defaultTimeLimit);
    });

    test('prompts once when permission denied and succeeds on whileInUse grant', () async {
      final adapter = _FakeGeolocatorAdapter(
        initialPermission: LocationPermission.denied,
        requestedPermission: LocationPermission.whileInUse,
      );
      final service = LocationService(adapter: adapter);

      final result = await service.acquireCurrentFix();

      expect(adapter.requestPermissionCalls, 1);
      expect(result.source, LocationFixSource.gps);
    });

    test('degrades cleanly to Technopark default when permission denied', () async {
      final adapter = _FakeGeolocatorAdapter(
        initialPermission: LocationPermission.denied,
        requestedPermission: LocationPermission.denied,
      );
      final service = LocationService(adapter: adapter);

      final result = await service.acquireCurrentFix();

      expect(result.source, LocationFixSource.technoparkDefault);
      expect(result.isFallback, isTrue);
      expect(result.failureReason, LocationFailureReason.permissionDenied);
      expect(result.position, kTechnoparkDefaultCenter);
      expect(result.position.latitude, 8.5581);
      expect(result.position.longitude, 76.8816);
      expect(adapter.getCurrentPositionCalls, 0);
    });

    test('degrades to manual locality without prompting on deniedForever', () async {
      final adapter = _FakeGeolocatorAdapter(
        initialPermission: LocationPermission.deniedForever,
      );
      final service = LocationService(adapter: adapter);
      const kowdiar = LatLng(8.5241, 76.9558);
      service.setManualLocality(kowdiar, label: 'Kowdiar');

      final result = await service.acquireCurrentFix();

      expect(adapter.requestPermissionCalls, 0);
      expect(result.source, LocationFixSource.manualLocality);
      expect(result.position, kowdiar);
      expect(result.localityLabel, 'Kowdiar');
      expect(result.failureReason, LocationFailureReason.permissionDeniedForever);

      service.clearManualLocality();
      final cleared = service.currentFallback();
      expect(cleared.source, LocationFixSource.technoparkDefault);
      expect(cleared.position, kTechnoparkDefaultCenter);
    });

    test('degrades cleanly when location services disabled or fix times out', () async {
      final disabledAdapter = _FakeGeolocatorAdapter(serviceEnabled: false);
      final disabledService = LocationService(adapter: disabledAdapter);
      final disabledResult = await disabledService.acquireCurrentFix();
      expect(disabledResult.failureReason, LocationFailureReason.serviceDisabled);
      expect(disabledResult.position, kTechnoparkDefaultCenter);

      final timeoutAdapter = _FakeGeolocatorAdapter(
        errorToThrow: TimeoutException('GPS timeout'),
      );
      final timeoutService = LocationService(adapter: timeoutAdapter);
      final timeoutResult = await timeoutService.acquireCurrentFix();
      expect(timeoutResult.failureReason, LocationFailureReason.timeout);
      expect(timeoutResult.position, kTechnoparkDefaultCenter);
    });
  });

  group('BoundedLruTileCacheStore & CachedTileProvider', () {
    test('evicts least-recently-used entries when maxEntries exceeded', () async {
      final store = BoundedLruTileCacheStore(
        maxEntries: 2,
        maxBytes: 1024,
        stalePeriod: const Duration(days: 7),
      );

      await store.write('tile-a', Uint8List.fromList(<int>[1, 2]));
      await store.write('tile-b', Uint8List.fromList(<int>[3, 4]));
      // Touch tile-a so tile-b becomes least recently used.
      await store.read('tile-a');
      await store.write('tile-c', Uint8List.fromList(<int>[5, 6]));

      expect(store.entryCount, 2);
      expect(await store.read('tile-b'), isNull);
      expect(await store.read('tile-a'), isNotNull);
      expect(await store.read('tile-c'), isNotNull);
    });

    test('evicts oldest entries when maxBytes exceeded and prunes expired', () async {
      var now = DateTime.utc(2026, 12, 22, 10, 0);
      final store = BoundedLruTileCacheStore(
        maxEntries: 10,
        maxBytes: 5,
        stalePeriod: const Duration(minutes: 10),
        clock: () => now,
      );

      await store.write('tile-1', Uint8List.fromList(<int>[1, 2, 3]));
      await store.write('tile-2', Uint8List.fromList(<int>[4, 5, 6]));
      expect(store.entryCount, 1);
      expect(store.totalBytes, 3);
      expect(await store.read('tile-1'), isNull);

      now = now.add(const Duration(minutes: 11));
      final pruned = await store.pruneExpired();
      expect(pruned, 1);
      expect(store.entryCount, 0);
      expect(store.totalBytes, 0);
    });

    test('serves fresh cache hits and falls back to stale tile when offline (J-22)', () async {
      var now = DateTime.utc(2026, 12, 22, 10, 0);
      var fetchCalls = 0;
      var shouldFail = false;

      final store = BoundedLruTileCacheStore(
        maxEntries: 10,
        stalePeriod: const Duration(hours: 1),
        clock: () => now,
      );

      final provider = CachedTileProvider(
        config: const MapTileCacheConfig(stalePeriod: Duration(hours: 1)),
        cacheStore: store,
        clock: () => now,
        fetcher: (url, _) async {
          fetchCalls++;
          if (shouldFail) {
            throw StateError('Offline');
          }
          return Uint8List.fromList(<int>[9, fetchCalls, 7]);
        },
      );

      const url = 'https://tiles.onwaymarket.in/14/11689/7801.png';
      // 1. Miss -> downloads and stores.
      final first = await provider.fetchTileBytes(url);
      expect(first, Uint8List.fromList(<int>[9, 1, 7]));
      expect(fetchCalls, 1);

      // 2. Fresh hit -> zero network calls.
      final second = await provider.fetchTileBytes(url);
      expect(second, first);
      expect(fetchCalls, 1);

      // 3. Stale + offline -> returns stale cached bytes gracefully.
      now = now.add(const Duration(hours: 2));
      shouldFail = true;
      final staleFallback = await provider.fetchTileBytes(url);
      expect(staleFallback, first);
      expect(fetchCalls, 2);

      // 4. Stale + online -> refreshes cache with new bytes.
      shouldFail = false;
      final refreshed = await provider.fetchTileBytes(url);
      expect(refreshed, Uint8List.fromList(<int>[9, 3, 7]));
      expect(fetchCalls, 3);
    });

    test('getImage returns CachedTileImageProvider with resolved flutter_map URL', () {
      final provider = CachedTileProvider(
        cacheStore: BoundedLruTileCacheStore(),
        fetcher: (_, __) async => Uint8List.fromList(<int>[1]),
      );

      final layer = TileLayer(
        urlTemplate: 'https://tiles.onwaymarket.in/{z}/{x}/{y}.png',
      );
      final imageProvider = provider.getImage(
        const TileCoordinates(11689, 7801, 14),
        layer,
      );

      expect(imageProvider, isA<CachedTileImageProvider>());
      expect(
        (imageProvider as CachedTileImageProvider).url,
        'https://tiles.onwaymarket.in/14/11689/7801.png',
      );
    });
  });
}
