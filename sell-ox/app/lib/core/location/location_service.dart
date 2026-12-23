import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:latlong2/latlong.dart';

/// Canonical Technopark (Thiruvananthapuram) fallback coordinates (`01 §3`).
const LatLng kTechnoparkDefaultCenter = LatLng(8.5581, 76.8816);

/// Human-readable default locality label paired with [kTechnoparkDefaultCenter].
const String kTechnoparkDefaultLocality = 'Technopark, Kazhakkoottam';

/// Curated pan-India reference cities & localities for offline nearest-area
/// labeling whenever a live GPS fix is acquired before or without API lookup.
const List<({String name, String district, double lat, double lng})>
    kReferenceIndiaLocalities =
    <({String name, String district, double lat, double lng})>[
  // Kerala
  (name: 'Technopark, Kazhakkoottam', district: 'Thiruvananthapuram', lat: 8.5581, lng: 76.8816),
  (name: 'Kazhakkoottam', district: 'Thiruvananthapuram', lat: 8.5681, lng: 76.8731),
  (name: 'Sreekaryam', district: 'Thiruvananthapuram', lat: 8.5458, lng: 76.9114),
  (name: 'Pattom', district: 'Thiruvananthapuram', lat: 8.5210, lng: 76.9422),
  (name: 'Kowdiar', district: 'Thiruvananthapuram', lat: 8.5249, lng: 76.9609),
  (name: 'Thampanoor', district: 'Thiruvananthapuram', lat: 8.4875, lng: 76.9525),
  (name: 'Attingal', district: 'Thiruvananthapuram', lat: 8.6960, lng: 76.8152),
  (name: 'Kollam', district: 'Kollam', lat: 8.8932, lng: 76.6141),
  (name: 'Alappuzha', district: 'Alappuzha', lat: 9.4981, lng: 76.3388),
  (name: 'Kottayam', district: 'Kottayam', lat: 9.5916, lng: 76.5222),
  (name: 'Kakkanad Infopark', district: 'Ernakulam', lat: 10.0099, lng: 76.3616),
  (name: 'Edappally', district: 'Ernakulam', lat: 10.0261, lng: 76.3125),
  (name: 'MG Road, Kochi', district: 'Ernakulam', lat: 9.9736, lng: 76.2821),
  (name: 'Vyttila', district: 'Ernakulam', lat: 9.9658, lng: 76.3183),
  (name: 'Aluva', district: 'Ernakulam', lat: 10.1004, lng: 76.3570),
  (name: 'Guruvayur', district: 'Thrissur', lat: 10.5946, lng: 76.0411),
  (name: 'Punkunnam', district: 'Thrissur', lat: 10.5398, lng: 76.2016),
  (name: 'Swaraj Round, Thrissur', district: 'Thrissur', lat: 10.5276, lng: 76.2144),
  (name: 'Ollur', district: 'Thrissur', lat: 10.4789, lng: 76.2348),
  (name: 'Palakkad', district: 'Palakkad', lat: 10.7867, lng: 76.6548),
  (name: 'Malappuram', district: 'Malappuram', lat: 11.0510, lng: 76.0711),
  (name: 'Cyberpark, Kozhikode', district: 'Kozhikode', lat: 11.2476, lng: 75.8341),
  (name: 'Mavoor Road, Kozhikode', district: 'Kozhikode', lat: 11.2588, lng: 75.7865),
  (name: 'Nadakkavu', district: 'Kozhikode', lat: 11.2721, lng: 75.7765),
  (name: 'Feroke', district: 'Kozhikode', lat: 11.1833, lng: 75.8336),
  (name: 'Kalpetta', district: 'Wayanad', lat: 11.6103, lng: 76.0828),
  (name: 'Kannur', district: 'Kannur', lat: 11.8745, lng: 75.3704),
  (name: 'Kasaragod', district: 'Kasaragod', lat: 12.4996, lng: 74.9869),
  // Pan-India Major Metros & Cities
  (name: 'RS Puram, Coimbatore', district: 'Coimbatore', lat: 11.0085, lng: 76.9516),
  (name: 'Peelamedu, Coimbatore', district: 'Coimbatore', lat: 11.0283, lng: 77.0028),
  (name: 'Madurai', district: 'Madurai', lat: 9.9252, lng: 78.1198),
  (name: 'Chennai', district: 'Chennai', lat: 13.0827, lng: 80.2707),
  (name: 'Indiranagar, Bengaluru', district: 'Bengaluru', lat: 12.9784, lng: 77.6408),
  (name: 'HSR Layout, Bengaluru', district: 'Bengaluru', lat: 12.9121, lng: 77.6446),
  (name: 'Mangaluru', district: 'Dakshina Kannada', lat: 12.9141, lng: 74.8560),
  (name: 'Mysuru', district: 'Mysuru', lat: 12.2958, lng: 76.6394),
  (name: 'Hyderabad', district: 'Hyderabad', lat: 17.3850, lng: 78.4867),
  (name: 'Visakhapatnam', district: 'Visakhapatnam', lat: 17.6868, lng: 83.2185),
  (name: 'Panaji, Goa', district: 'North Goa', lat: 15.4909, lng: 73.8278),
  (name: 'Pune', district: 'Pune', lat: 18.5204, lng: 73.8567),
  (name: 'Mumbai', district: 'Mumbai', lat: 19.0760, lng: 72.8777),
  (name: 'Nagpur', district: 'Nagpur', lat: 21.1458, lng: 79.0882),
  (name: 'Ahmedabad', district: 'Ahmedabad', lat: 23.0225, lng: 72.5714),
  (name: 'Surat', district: 'Surat', lat: 21.1702, lng: 72.8311),
  (name: 'Indore', district: 'Indore', lat: 22.7196, lng: 75.8577),
  (name: 'Jaipur', district: 'Jaipur', lat: 26.9124, lng: 75.7873),
  (name: 'New Delhi', district: 'New Delhi', lat: 28.6139, lng: 77.2090),
  (name: 'Gurugram', district: 'Gurugram', lat: 28.4595, lng: 77.0266),
  (name: 'Noida', district: 'Gautam Buddha Nagar', lat: 28.5355, lng: 77.3910),
  (name: 'Chandigarh', district: 'Chandigarh', lat: 30.7333, lng: 76.7794),
  (name: 'Lucknow', district: 'Lucknow', lat: 26.8467, lng: 80.9462),
  (name: 'Patna', district: 'Patna', lat: 25.5941, lng: 85.1376),
  (name: 'Bhubaneswar', district: 'Khordha', lat: 20.2961, lng: 85.8245),
  (name: 'Kolkata', district: 'Kolkata', lat: 22.5726, lng: 88.3639),
  (name: 'Guwahati', district: 'Kamrup Metropolitan', lat: 26.1445, lng: 91.7362),
];

/// Infers the nearest known locality & district for a live GPS coordinate pan-India
/// so users outside Thiruvananthapuram never see hardcoded `'Technopark, Kazhakkoottam'`.
({String localityLabel, String district}) inferLocalityForPosition(
  LatLng position,
) {
  const distance = Distance();
  ({String name, String district, double lat, double lng})? nearest;
  var bestMeters = double.infinity;
  for (final item in kReferenceIndiaLocalities) {
    final meters = distance.as(
      LengthUnit.Meter,
      position,
      LatLng(item.lat, item.lng),
    );
    if (meters < bestMeters) {
      bestMeters = meters;
      nearest = item;
    }
  }
  if (nearest != null && bestMeters <= 40000) {
    final label = nearest.name.contains(nearest.district)
        ? nearest.name
        : '${nearest.name}, ${nearest.district}';
    return (localityLabel: label, district: nearest.district);
  }
  return (
    localityLabel:
        'Current Location (${position.latitude.toStringAsFixed(4)}, ${position.longitude.toStringAsFixed(4)})',
    district: 'India',
  );
}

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
  LocationResolution? _lastGpsResolution;

  LatLng? get manualPosition => _manualPosition;
  String? get manualLocalityLabel => _manualLocalityLabel;
  LocationResolution? get lastResolution => _lastResolution;

  /// Most recent real GPS fix (`LocationFixSource.gps`) acquired in this session.
  LocationResolution? get lastGpsResolution => _lastGpsResolution;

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

      final gpsPoint = LatLng(position.latitude, position.longitude);
      final inferred = inferLocalityForPosition(gpsPoint);
      final resolved = LocationResolution(
        position: gpsPoint,
        source: LocationFixSource.gps,
        accuracyMeters: position.accuracy,
        localityLabel: inferred.localityLabel,
      );
      _lastResolution = resolved;
      _lastGpsResolution = resolved;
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
