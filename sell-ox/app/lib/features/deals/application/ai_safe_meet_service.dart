import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/features/deals/domain/deals_p3_models.dart';

/// Resolves location-aware public **Safe-Meet Spots** anywhere in India by
/// combining nearby curated backend spots with live on-device BYO-AI
/// suggestions for the exact [LatLng] coordinate.
///
/// Always gate UI entrypoints with `ByoAiGate.ensureConfigured(...)` so users
/// without AI/MCP connected see the setup prompt instead of hardcoded city spots.
class AiSafeMeetService {
  AiSafeMeetService({
    required Dio dio,
    required ByoAiService byoAiService,
  })  : _dio = dio,
        _byoAiService = byoAiService;

  final Dio _dio;
  final ByoAiService _byoAiService;

  /// Fetches live Safe-Meet Spots near [center].
  ///
  /// 1. Queries `GET /v1/safe-meet-spots?lat=...&lng=...` for DB-curated spots.
  /// 2. If BYO-AI is connected on-device, asks the user's AI provider for
  ///    real, well-known public meeting spots near the inferred locality and
  ///    merges unique results cleanly.
  Future<List<SafeMeetSpotDto>> fetchSpots({
    required LatLng center,
    String? localityHint,
    int radiusKm = 15,
  }) async {
    final inferred = inferLocalityForPosition(center);
    final areaLabel = (localityHint != null && localityHint.trim().isNotEmpty)
        ? localityHint.trim()
        : inferred.localityLabel;

    final results = <SafeMeetSpotDto>[];
    final seenNames = <String>{};

    // 1. Try curated backend spots near this exact location
    try {
      final resp = await _dio.get<Object?>(
        Endpoints.safeMeetSpots,
        queryParameters: <String, Object?>{
          'lat': center.latitude,
          'lng': center.longitude,
          'radiusKm': radiusKm,
        },
      );
      final parsedApi = _parseApiSpots(resp.data, center);
      for (final spot in parsedApi) {
        if (seenNames.add(spot.nameEn.toLowerCase())) {
          results.add(spot);
        }
      }
    } on Object {
      // Proceed to AI suggestions even if backend endpoint returns empty/error.
    }

    // 2. Ask the user's connected BYO-AI for live location-aware suggestions
    final config = await _byoAiService.loadConfig();
    if (config.isConnected) {
      final aiSpots = await _fetchAiSpots(
        center: center,
        areaLabel: areaLabel,
        district: inferred.district,
        radiusKm: radiusKm,
      );
      for (final spot in aiSpots) {
        if (seenNames.add(spot.nameEn.toLowerCase())) {
          results.add(spot);
        }
      }
    }

    return results;
  }

  List<SafeMeetSpotDto> _parseApiSpots(Object? raw, LatLng center) {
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
    if (list == null || list.isEmpty) return const <SafeMeetSpotDto>[];

    const distance = Distance();
    return list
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
          final dist = (m['distanceMeters'] as num?)?.toInt() ??
              distance
                  .as(LengthUnit.Meter, center, LatLng(lat, lng))
                  .round();
          return SafeMeetSpotDto(
            id: (m['id'] ?? 'spot').toString(),
            nameEn: (m['nameEn'] ?? m['name'] ?? 'Safe Meet Spot').toString(),
            nameMl: (m['nameMl'] ?? m['name'] ?? 'സുരക്ഷിത മീറ്റ് സ്പോട്ട്')
                .toString(),
            spotType: SafeMeetSpotType.fromWire(m['spotType'] ?? m['type']),
            address: (m['address'] ?? m['localityName'] ?? '').toString(),
            lat: lat,
            lng: lng,
            distanceMeters: dist,
            hasCctv: m['hasCctv'] != false,
            is24Hours: m['is24Hours'] == true,
          );
        })
        // Exclude spots far outside the user's current region (> 50 km)
        .where((s) => (s.distanceMeters ?? 0) <= 50000)
        .toList(growable: false);
  }

  Future<List<SafeMeetSpotDto>> _fetchAiSpots({
    required LatLng center,
    required String areaLabel,
    required String district,
    required int radiusKm,
  }) async {
    final prompt = '''
Suggest 4 real, well-known, well-lit PUBLIC safe meeting spots for a buyer and seller to meet in person within $radiusKm km of:
- Locality: $areaLabel
- District/Region: $district
- Coordinates: ${center.latitude.toStringAsFixed(4)}, ${center.longitude.toStringAsFixed(4)}

Prioritize police stations/aid posts, metro/railway/bus stations, major shopping malls, or busy public landmarks.
Include accurate numeric "lat" and "lng" coordinates for each suggested spot near the center coordinates above (within $radiusKm km).
Respond with ONLY a valid JSON array (no markdown, no explanation) matching this exact schema:
[
  {
    "nameEn": "Exact real landmark name",
    "nameMl": "Malayalam name or same English name",
    "spotType": "POLICE_AID | METRO | MALL | TECHPARK_GATE | FUEL_STATION | PUBLIC_LANDMARK",
    "address": "Short street/area address near $areaLabel",
    "lat": ${center.latitude.toStringAsFixed(4)},
    "lng": ${center.longitude.toStringAsFixed(4)},
    "approxDistanceMeters": 1200,
    "hasCctv": true,
    "is24Hours": false,
    "hoursNote": "Open 6 AM - 10 PM"
  }
]
''';

    final reply = await _byoAiService.generateChatReply(
      message: prompt,
      history: const <({String role, String content})>[],
      systemPrompt:
          'You are an India local safety assistant. Output ONLY a valid JSON array of 4 safe public meeting spots near the given Indian location. Never invent places from other cities.',
      maxTokens: 700,
    );

    final cleaned = _extractJsonArray(reply);
    if (cleaned == null) return const <SafeMeetSpotDto>[];

    try {
      final decoded = jsonDecode(cleaned);
      if (decoded is! List<Object?>) return const <SafeMeetSpotDto>[];

      const distance = Distance();
      const maxValidCoordDistanceMeters = 15000.0;

      final out = <SafeMeetSpotDto>[];
      for (var i = 0; i < decoded.length; i++) {
        final raw = decoded[i];
        if (raw is! Map) continue;
        final m = Map<String, Object?>.from(raw);
        final nameEn = (m['nameEn'] ?? '').toString().trim();
        if (nameEn.isEmpty) continue;
        final address = (m['address'] ?? areaLabel).toString().trim();

        final parsedLat = m['lat'] is num
            ? (m['lat']! as num).toDouble()
            : double.tryParse(m['lat']?.toString() ?? '');
        final parsedLng = m['lng'] is num
            ? (m['lng']! as num).toDouble()
            : double.tryParse(m['lng']?.toString() ?? '');

        var lat = center.latitude;
        var lng = center.longitude;
        int? computedDistanceMeters;

        if (parsedLat != null &&
            parsedLng != null &&
            parsedLat.isFinite &&
            parsedLng.isFinite &&
            parsedLat >= -90 &&
            parsedLat <= 90 &&
            parsedLng >= -180 &&
            parsedLng <= 180) {
          final dist = distance.as(
            LengthUnit.Meter,
            center,
            LatLng(parsedLat, parsedLng),
          );
          if (dist.isFinite && dist <= maxValidCoordDistanceMeters) {
            lat = parsedLat;
            lng = parsedLng;
            computedDistanceMeters = dist.round();
          }
        }

        out.add(
          SafeMeetSpotDto(
            id: 'ai_spot_${i}_${nameEn.hashCode.abs().toRadixString(16)}',
            nameEn: nameEn,
            nameMl: (m['nameMl'] ?? nameEn).toString().trim(),
            spotType: SafeMeetSpotType.fromWire(m['spotType']),
            address: address.isEmpty ? areaLabel : address,
            lat: lat,
            lng: lng,
            distanceMeters:
                (m['approxDistanceMeters'] as num?)?.round() ??
                computedDistanceMeters,
            hasCctv: m['hasCctv'] != false,
            is24Hours: m['is24Hours'] == true,
            hoursNote: m['hoursNote']?.toString().trim(),
          ),
        );
      }
      return out;
    } on Object {
      return const <SafeMeetSpotDto>[];
    }
  }

  String? _extractJsonArray(String text) {
    final trimmed = text.trim();
    final start = trimmed.indexOf('[');
    final end = trimmed.lastIndexOf(']');
    if (start == -1 || end == -1 || end <= start) return null;
    return trimmed.substring(start, end + 1);
  }
}

final aiSafeMeetServiceProvider = Provider<AiSafeMeetService>((ref) {
  return AiSafeMeetService(
    dio: ref.watch(apiDioProvider),
    byoAiService: ref.watch(byoAiServiceProvider),
  );
});

