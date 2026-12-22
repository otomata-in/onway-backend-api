import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

/// Canonical Technopark (Thiruvananthapuram) fallback coordinates (`01 §3`).
const LatLng kTechnoparkDefaultCenter = LatLng(8.5581, 76.8816);

/// Human-readable default locality label paired with [kTechnoparkDefaultCenter].
const String kTechnoparkDefaultLocality = 'Technopark, Kazhakkoottam';

/// How a resolved coordinate was obtained.
enum LocationFixSource {
  /// Single foreground `whileInUse` GPS fix from the device.
  gps,

  /// Explicit locality chosen manually by the user.
  manualLocality,

  /// Degraded fallback to [kTechnoparkDefaultCenter] (`01 §3`).
  technoparkDefault,
}

/// Reason why a live GPS fix fell back to manual locality or default center.
enum LocationFailureReason {
  none,
  serviceDisabled,
  permissionDenied,
  permissionDeniedForever,
  timeout,
  error,
}

/// Immutable result returned by [LocationService.acquireCurrentFix].
@immutable
class LocationResolution {
  const LocationResolution({
    required this.position,
    required this.source,
    this.accuracyMeters,
    this.localityLabel,
    this.failureReason = LocationFailureReason.none,
  });

  final LatLng position;
  final LocationFixSource source;
  final double? accuracyMeters;
  final String? localityLabel;
  final LocationFailureReason failureReason;

  bool get isFallback => source != LocationFixSource.gps;

  @override
  bool operator ==(Object other) {
    return identical(this, other) ||
        (other is LocationResolution &&
            other.position == position &&
            other.source == source &&
            other.accuracyMeters == accuracyMeters &&
            other.localityLabel == localityLabel &&
            other.failureReason == failureReason);
  }

  @override
  int get hashCode => Object.hash(
        position,
        source,
        accuracyMeters,
        localityLabel,
        failureReason,
      );
}

/// Injectable adapter isolating `geolocator` static calls for unit tests.
///
/// Only foreground `whileInUse` single-fix methods are exposed — background
/// location tracking and continuous streams are intentionally absent (`01 §9.4`).
abstract interface class GeolocatorAdapter {
  Future<bool> isLocationServiceEnabled();

  Future<LocationPermission> checkPermission();

  Future<LocationPermission> requestPermission();

  Future<Position> getCurrentPosition({
    LocationSettings? locationSettings,
  });
}

/// Production [GeolocatorAdapter] delegating to `package:geolocator`.
class DeviceGeolocatorAdapter implements GeolocatorAdapter {
  const DeviceGeolocatorAdapter();

  @override
  Future<bool> isLocationServiceEnabled() {
    return Geolocator.isLocationServiceEnabled();
  }

  @override
  Future<LocationPermission> checkPermission() {
    return Geolocator.checkPermission();
  }

  @override
  Future<LocationPermission> requestPermission() {
    return Geolocator.requestPermission();
  }

  @override
  Future<Position> getCurrentPosition({
    LocationSettings? locationSettings,
  }) {
    return Geolocator.getCurrentPosition(locationSettings: locationSettings);
  }
}

/// Foreground-only location service (`01 §3`, `01 §9.4`, `07 §8`).
///
/// Acquires a single `whileInUse` GPS fix on demand and degrades cleanly to
/// a manually selected locality or [kTechnoparkDefaultCenter] (`8.5581, 76.8816`)
/// when location services are disabled, permission is denied, or the fix times out.
class LocationService {
  LocationService({
    required GeolocatorAdapter adapter,
    LatLng defaultCenter = kTechnoparkDefaultCenter,
    String defaultLocalityLabel = kTechnoparkDefaultLocality,
  })  : _adapter = adapter,
        _defaultCenter = defaultCenter,
        _defaultLocalityLabel = defaultLocalityLabel;

  static const Duration defaultTimeLimit = Duration(seconds: 8);

  final GeolocatorAdapter _adapter;
  final LatLng _defaultCenter;
  final String _defaultLocalityLabel;

  LatLng? _manualPosition;
  String? _manualLocalityLabel;
  LocationResolution? _lastResolution;

  LatLng? get manualPosition => _manualPosition;
  String? get manualLocalityLabel => _manualLocalityLabel;
  LocationResolution? get lastResolution => _lastResolution;

  /// Sets a user-selected manual locality used whenever GPS is unavailable.
  void setManualLocality(LatLng position, {String? label}) {
    _manualPosition = position;
    _manualLocalityLabel = label;
  }

  /// Clears any previously stored manual locality override.
  void clearManualLocality() {
    _manualPosition = null;
    _manualLocalityLabel = null;
  }

  /// Acquires a single foreground `whileInUse` GPS fix.
  ///
  /// Never requests background (`always`) permission and never starts a
  /// continuous location stream.
  Future<LocationResolution> acquireCurrentFix({
    bool requestPermissionIfDenied = true,
    Duration timeLimit = defaultTimeLimit,
    LocationAccuracy accuracy = LocationAccuracy.high,
  }) async {
    try {
      final serviceEnabled = await _adapter.isLocationServiceEnabled();
      if (!serviceEnabled) {
        return _resolveFallback(LocationFailureReason.serviceDisabled);
      }

      var permission = await _adapter.checkPermission();
      if (permission == LocationPermission.denied &&
          requestPermissionIfDenied) {
        permission = await _adapter.requestPermission();
      }

      if (permission == LocationPermission.deniedForever) {
        return _resolveFallback(LocationFailureReason.permissionDeniedForever);
      }

      if (permission != LocationPermission.whileInUse &&
          permission != LocationPermission.always) {
        return _resolveFallback(LocationFailureReason.permissionDenied);
      }

      final position = await _adapter.getCurrentPosition(
        locationSettings: LocationSettings(
          accuracy: accuracy,
          timeLimit: timeLimit,
        ),
      );

      final resolved = LocationResolution(
        position: LatLng(position.latitude, position.longitude),
        source: LocationFixSource.gps,
        accuracyMeters: position.accuracy,
      );
      _lastResolution = resolved;
      return resolved;
    } on TimeoutException {
      return _resolveFallback(LocationFailureReason.timeout);
    } on PermissionDeniedException {
      return _resolveFallback(LocationFailureReason.permissionDenied);
    } on LocationServiceDisabledException {
      return _resolveFallback(LocationFailureReason.serviceDisabled);
    } on Object {
      return _resolveFallback(LocationFailureReason.error);
    }
  }

  /// Returns the current fallback location without prompting the OS.
  LocationResolution currentFallback() {
    return _resolveFallback(LocationFailureReason.none);
  }

  LocationResolution _resolveFallback(LocationFailureReason reason) {
    final manual = _manualPosition;
    final resolved = manual != null
        ? LocationResolution(
            position: manual,
            source: LocationFixSource.manualLocality,
            localityLabel: _manualLocalityLabel,
            failureReason: reason,
          )
        : LocationResolution(
            position: _defaultCenter,
            source: LocationFixSource.technoparkDefault,
            localityLabel: _defaultLocalityLabel,
            failureReason: reason,
          );
    _lastResolution = resolved;
    return resolved;
  }
}

/// Injectable [GeolocatorAdapter] provider (override in tests).
final geolocatorAdapterProvider = Provider<GeolocatorAdapter>((ref) {
  return const DeviceGeolocatorAdapter();
});

/// Canonical foreground-only [LocationService] provider.
final locationServiceProvider = Provider<LocationService>((ref) {
  final adapter = ref.watch(geolocatorAdapterProvider);
  return LocationService(adapter: adapter);
});
