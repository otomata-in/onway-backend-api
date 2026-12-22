import 'package:flutter/foundation.dart';

/// Canonical source for the user's initial Explore map center picked during
/// onboarding (`08 §2.4`).
enum LocationOriginSource {
  gps,
  manual,
  defaultTechnopark,
}

/// Persisted initial Explore map origin selected during onboarding (`08 §2.5`).
@immutable
class ExploreOrigin {
  const ExploreOrigin({
    required this.lat,
    required this.lng,
    required this.label,
    required this.source,
    this.localityId,
  });

  /// Canonical Technopark Phase 1 fallback (`08 §2.2`, `04 §2.1`).
  static const double technoparkLat = 8.5581;
  static const double technoparkLng = 76.8816;

  static const ExploreOrigin technoparkDefault = ExploreOrigin(
    lat: technoparkLat,
    lng: technoparkLng,
    label: 'Technopark Phase 1',
    source: LocationOriginSource.defaultTechnopark,
  );

  factory ExploreOrigin.fromJson(Map<String, Object?> json) {
    final rawSource = json['source']?.toString() ?? '';
    final source = switch (rawSource) {
      'gps' => LocationOriginSource.gps,
      'manual' => LocationOriginSource.manual,
      _ => LocationOriginSource.defaultTechnopark,
    };
    final lat = (json['lat'] is num)
        ? (json['lat'] as num).toDouble()
        : technoparkLat;
    final lng = (json['lng'] is num)
        ? (json['lng'] as num).toDouble()
        : technoparkLng;
    final label = (json['label']?.toString() ?? 'Technopark Phase 1').trim();
    final localityId = json['localityId']?.toString().trim();
    return ExploreOrigin(
      lat: lat,
      lng: lng,
      label: label.isEmpty ? 'Technopark Phase 1' : label,
      source: source,
      localityId:
          (localityId != null && localityId.isNotEmpty) ? localityId : null,
    );
  }

  final double lat;
  final double lng;
  final String label;
  final LocationOriginSource source;
  final String? localityId;

  Map<String, Object?> toJson() => <String, Object?>{
        'lat': lat,
        'lng': lng,
        'label': label,
        'source': switch (source) {
          LocationOriginSource.gps => 'gps',
          LocationOriginSource.manual => 'manual',
          LocationOriginSource.defaultTechnopark => 'default',
        },
        if (localityId != null) 'localityId': localityId,
      };

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ExploreOrigin &&
          other.lat == lat &&
          other.lng == lng &&
          other.label == label &&
          other.source == source &&
          other.localityId == localityId);

  @override
  int get hashCode => Object.hash(lat, lng, label, source, localityId);
}

/// Offline/quick locality suggestion for onboarding Step 2 (`08 §2.6`).
@immutable
class LocalityOption {
  const LocalityOption({
    required this.id,
    required this.name,
    required this.lat,
    required this.lng,
    this.subtitle,
  });

  factory LocalityOption.fromJson(Map<String, Object?> json) {
    final center = json['center'];
    double lat = ExploreOrigin.technoparkLat;
    double lng = ExploreOrigin.technoparkLng;
    if (center is Map<Object?, Object?>) {
      final rawLat = center['lat'];
      final rawLng = center['lng'];
      if (rawLat is num) lat = rawLat.toDouble();
      if (rawLng is num) lng = rawLng.toDouble();
    } else {
      if (json['lat'] is num) lat = (json['lat'] as num).toDouble();
      if (json['lng'] is num) lng = (json['lng'] as num).toDouble();
    }
    return LocalityOption(
      id: (json['id']?.toString() ?? '').trim(),
      name: (json['name']?.toString() ?? '').trim(),
      lat: lat,
      lng: lng,
      subtitle: json['district']?.toString() ?? json['city']?.toString(),
    );
  }

  final String id;
  final String name;
  final double lat;
  final double lng;
  final String? subtitle;

  ExploreOrigin toExploreOrigin() => ExploreOrigin(
        lat: lat,
        lng: lng,
        label: name,
        source: LocationOriginSource.manual,
        localityId: id.isEmpty ? null : id,
      );

  static const List<LocalityOption> offlinePresets = <LocalityOption>[
    LocalityOption(
      id: 'preset_technopark',
      name: 'Technopark',
      lat: ExploreOrigin.technoparkLat,
      lng: ExploreOrigin.technoparkLng,
      subtitle: 'Thiruvananthapuram',
    ),
    LocalityOption(
      id: 'preset_kazhakkoottam',
      name: 'Kazhakkoottam',
      lat: 8.5667,
      lng: 76.8732,
      subtitle: 'Thiruvananthapuram',
    ),
    LocalityOption(
      id: 'preset_sreekaryam',
      name: 'Sreekaryam',
      lat: 8.5495,
      lng: 76.9173,
      subtitle: 'Thiruvananthapuram',
    ),
    LocalityOption(
      id: 'preset_kulathoor',
      name: 'Kulathoor',
      lat: 8.5476,
      lng: 76.8891,
      subtitle: 'Thiruvananthapuram',
    ),
  ];
}
