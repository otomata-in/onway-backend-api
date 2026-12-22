import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/utils/inr_formatter.dart';

/// Phase 1 inline `AlertFrequency` options (`09 §8.1`).
const List<AlertFrequency> phase1AlertFrequencies = <AlertFrequency>[
  AlertFrequency.instant,
  AlertFrequency.daily,
  AlertFrequency.off,
];

/// Dynamic saved-search quota snapshot from `GET /v1/me` (`09 §8.7`).
@immutable
class AlertQuota {
  const AlertQuota({
    this.used = 0,
    this.limit = 25,
  });

  factory AlertQuota.fromMeJson(Map<String, Object?> rawJson) {
    final dataRaw = rawJson['data'];
    final root = dataRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(dataRaw)
        : rawJson;
    final quotasRaw = root['quotas'];
    final quotas = quotasRaw is Map<Object?, Object?>
        ? Map<String, Object?>.from(quotasRaw)
        : const <String, Object?>{};
    return AlertQuota(
      used: _readInt(quotas['savedSearchesUsed'], fallback: 0),
      limit: _readInt(quotas['savedSearchesLimit'], fallback: 25),
    );
  }

  final int used;
  final int limit;

  bool get isReached => limit > 0 && used >= limit;
  double get ratio => limit <= 0 ? 0.0 : (used / limit).clamp(0.0, 1.0);
}

/// Immutable saved search alert model (`09 §8`).
@immutable
class SavedSearchAlert {
  const SavedSearchAlert({
    required this.id,
    required this.name,
    required this.modeKey,
    this.categoryKey,
    this.queryText,
    this.filtersJson = const <String, Object?>{},
    this.centerLat,
    this.centerLng,
    this.radiusKm,
    this.hasPolygon = false,
    this.alertFrequency = AlertFrequency.daily,
    this.isPaused = false,
    this.unreadMatchesCount = 0,
    this.lastMatchedAt,
    required this.createdAt,
  });

  factory SavedSearchAlert.fromDto(SavedSearchDto dto) {
    return SavedSearchAlert(
      id: dto.id,
      name: dto.name,
      modeKey: dto.modeKey.wireValue,
      categoryKey: dto.categoryKey,
      queryText: dto.queryText,
      filtersJson: Map<String, Object?>.from(dto.filtersJson),
      centerLat: dto.center?.lat,
      centerLng: dto.center?.lng,
      radiusKm: dto.radiusKm,
      hasPolygon: dto.polygon != null,
      alertFrequency: dto.alertFrequency,
      isPaused: dto.isPaused,
      unreadMatchesCount: dto.unreadMatchesCount,
      lastMatchedAt: dto.lastMatchedAt != null
          ? DateTime.tryParse(dto.lastMatchedAt!)?.toUtc()
          : null,
      createdAt: DateTime.tryParse(dto.createdAt)?.toUtc() ??
          DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
    );
  }

  factory SavedSearchAlert.fromJson(Map<String, Object?> json) {
    final dto = SavedSearchDto.fromJson(Map<String, dynamic>.from(json));
    return SavedSearchAlert.fromDto(dto);
  }

  final String id;
  final String name;
  final String modeKey;
  final String? categoryKey;
  final String? queryText;
  final Map<String, Object?> filtersJson;
  final double? centerLat;
  final double? centerLng;
  final double? radiusKm;
  final bool hasPolygon;
  final AlertFrequency alertFrequency;
  final bool isPaused;
  final int unreadMatchesCount;
  final DateTime? lastMatchedAt;
  final DateTime createdAt;

  /// Human-readable filter chip summaries extracted from `queryText`,
  /// `categoryKey`, and `filtersJson`.
  List<String> buildFilterChipLabels({required Locale locale}) {
    final chips = <String>[];
    final q = queryText?.trim();
    if (q != null && q.isNotEmpty) {
      chips.add('"$q"');
    }
    final priceMin = _readNullableInt(filtersJson['priceMin']);
    final priceMax = _readNullableInt(filtersJson['priceMax']);
    if (priceMin != null && priceMax != null) {
      chips.add(
        '${InrFormatter.formatCompact(priceMin, locale: locale)}–${InrFormatter.formatCompact(priceMax, locale: locale)}',
      );
    } else if (priceMax != null) {
      chips.add('≤ ${InrFormatter.formatCompact(priceMax, locale: locale)}');
    } else if (priceMin != null) {
      chips.add('≥ ${InrFormatter.formatCompact(priceMin, locale: locale)}');
    }

    final listingType = filtersJson['listingType']?.toString();
    if (listingType != null && listingType.isNotEmpty) {
      chips.add(listingType);
    }

    final condition = filtersJson['condition'];
    if (condition is List<Object?> && condition.isNotEmpty) {
      chips.add(condition.map((e) => e.toString()).join(', '));
    } else if (condition is String && condition.isNotEmpty) {
      chips.add(condition);
    }

    return chips;
  }

  /// Deep link URI opening this saved search in `/browse` (`09 §8.4`).
  Uri buildBrowseUri() {
    final query = _commonQueryParams();
    return Uri(path: '/browse', queryParameters: query);
  }

  /// Deep link URI opening this saved search in `/explore` (`09 §8.4`).
  Uri buildExploreUri() {
    final query = _commonQueryParams();
    return Uri(path: '/explore', queryParameters: query);
  }

  Map<String, String> _commonQueryParams() {
    final params = <String, String>{
      'mode': modeKey,
      if (categoryKey != null && categoryKey!.isNotEmpty)
        'category': categoryKey!,
      if (queryText != null && queryText!.trim().isNotEmpty)
        'q': queryText!.trim(),
      if (centerLat != null) 'lat': centerLat!.toStringAsFixed(5),
      if (centerLng != null) 'lng': centerLng!.toStringAsFixed(5),
      if (radiusKm != null) 'radiusKm': radiusKm!.toStringAsFixed(1),
    };
    final priceMin = _readNullableInt(filtersJson['priceMin']);
    final priceMax = _readNullableInt(filtersJson['priceMax']);
    if (priceMin != null) {
      params['priceMin'] = '$priceMin';
    }
    if (priceMax != null) {
      params['priceMax'] = '$priceMax';
    }
    return params;
  }

  SavedSearchAlert copyWith({
    String? name,
    AlertFrequency? alertFrequency,
    bool? isPaused,
    int? unreadMatchesCount,
  }) {
    return SavedSearchAlert(
      id: id,
      name: name ?? this.name,
      modeKey: modeKey,
      categoryKey: categoryKey,
      queryText: queryText,
      filtersJson: filtersJson,
      centerLat: centerLat,
      centerLng: centerLng,
      radiusKm: radiusKm,
      hasPolygon: hasPolygon,
      alertFrequency: alertFrequency ?? this.alertFrequency,
      isPaused: isPaused ?? this.isPaused,
      unreadMatchesCount: unreadMatchesCount ?? this.unreadMatchesCount,
      lastMatchedAt: lastMatchedAt,
      createdAt: createdAt,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'id': id,
        'name': name,
        'modeKey': modeKey,
        'categoryKey': categoryKey,
        if (queryText != null) 'queryText': queryText,
        'filtersJson': filtersJson,
        if (centerLat != null && centerLng != null)
          'center': <String, Object?>{
            'lat': centerLat,
            'lng': centerLng,
          },
        'radiusKm': radiusKm,
        'alertFrequency': alertFrequency.wireValue,
        'isPaused': isPaused,
        'unreadMatchesCount': unreadMatchesCount,
        'lastMatchedAt': lastMatchedAt?.toUtc().toIso8601String(),
        'createdAt': createdAt.toUtc().toIso8601String(),
      };
}

int _readInt(Object? raw, {int fallback = 0}) {
  if (raw is num) {
    return raw.toInt();
  }
  if (raw is String) {
    return int.tryParse(raw.trim()) ?? fallback;
  }
  return fallback;
}

int? _readNullableInt(Object? raw) {
  if (raw == null) {
    return null;
  }
  if (raw is num) {
    return raw.toInt();
  }
  if (raw is String) {
    return int.tryParse(raw.trim());
  }
  return null;
}
