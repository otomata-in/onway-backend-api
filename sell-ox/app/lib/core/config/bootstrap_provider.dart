import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/config/app_env.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';

/// Bootstrap configuration resolved from `GET /v1/meta/version` with resilient
/// offline/compile-time fallbacks from [AppEnv] (`00 §7`, `00 §13`, `04 §2.1`).
@immutable
class BootstrapConfig {
  const BootstrapConfig({
    required this.mapTileUrl,
    required this.mapDarkTileUrl,
    required this.mapTileAttribution,
    this.forceUpdate = false,
    this.defaultLat = kazhakkoottamDefaultLat,
    this.defaultLng = kazhakkoottamDefaultLng,
    this.defaultZoom = 14,
    this.minSupportedVersion = const <String, String>{},
    this.latestVersion = const <String, String>{},
    this.sellAllowedDistricts = const <String>['ALL_INDIA'],
    this.browseRestricted = false,
    this.features = defaultFeatures,
  });

  /// Canonical Phase 1 launch center: Kazhakkoottam / Technopark (`04 §2.1`).
  static const double kazhakkoottamDefaultLat = 8.5581;
  static const double kazhakkoottamDefaultLng = 76.8816;

  static const Map<String, bool> defaultFeatures = <String, bool>{
    'aiListingDraft': false,
    'fairPriceBands': false,
    'structuredOffers': false,
    'maskedCalls': false,
    'visits': false,
    'boosts': false,
    'paidBoosts': false,
    'referralBoosts': true,
    'mcpWrites': false,
    'videoUploads': false,
  };

  /// Safe compile-time fallback derived directly from [AppEnv] (`00 §13`).
  factory BootstrapConfig.fallback() {
    return BootstrapConfig(
      mapTileUrl: AppEnv.mapTileUrl,
      mapDarkTileUrl: AppEnv.mapDarkTileUrl,
      mapTileAttribution: AppEnv.mapTileAttribution,
    );
  }

  /// Parses `/v1/meta/version` envelope (`{ data: { ... } }`) or flat JSON map.
  factory BootstrapConfig.fromJson(Map<String, Object?> rawJson) {
    Map<String, Object?> json = rawJson;
    final dataNode = rawJson['data'];
    if (dataNode is Map<Object?, Object?>) {
      json = Map<String, Object?>.from(dataNode);
    }

    final mapNode = json['map'];
    final mapConfig = mapNode is Map<Object?, Object?>
        ? Map<String, Object?>.from(mapNode)
        : const <String, Object?>{};

    final centerNode = mapConfig['defaultCenter'];
    final centerMap = centerNode is Map<Object?, Object?>
        ? Map<String, Object?>.from(centerNode)
        : const <String, Object?>{};

    final tileUrl = _nonEmptyString(
          mapConfig['tileUrl'] ?? json['mapTileUrl'],
        ) ??
        AppEnv.mapTileUrl;
    final darkTileUrl = _nonEmptyString(
          mapConfig['darkTileUrl'] ?? json['mapDarkTileUrl'],
        ) ??
        AppEnv.mapDarkTileUrl;
    final attribution = _nonEmptyString(
          mapConfig['attribution'] ?? json['mapTileAttribution'],
        ) ??
        AppEnv.mapTileAttribution;

    final defaultLat = _readDouble(
      centerMap['lat'] ?? json['defaultLat'],
      fallback: kazhakkoottamDefaultLat,
    );
    final defaultLng = _readDouble(
      centerMap['lng'] ?? json['defaultLng'],
      fallback: kazhakkoottamDefaultLng,
    );
    final defaultZoom = _readInt(
      mapConfig['defaultZoom'] ?? json['defaultZoom'],
      fallback: 14,
    );

    final serviceNode = json['serviceArea'];
    final serviceMap = serviceNode is Map<Object?, Object?>
        ? Map<String, Object?>.from(serviceNode)
        : const <String, Object?>{};
    final rawDistricts = serviceMap['sellAllowedDistricts'];
    final districts = rawDistricts is List<Object?>
        ? rawDistricts
            .map((e) => e?.toString().trim() ?? '')
            .where((e) => e.isNotEmpty)
            .toList(growable: false)
        : const <String>['ALL_INDIA'];

    final parsedFeatures = <String, bool>{...defaultFeatures};
    final rawFeatures = json['features'];
    if (rawFeatures is Map<Object?, Object?>) {
      for (final entry in rawFeatures.entries) {
        final key = entry.key?.toString().trim();
        if (key != null && key.isNotEmpty && entry.value is bool) {
          parsedFeatures[key] = entry.value as bool;
        }
      }
    }

    return BootstrapConfig(
      mapTileUrl: tileUrl,
      mapDarkTileUrl: darkTileUrl,
      mapTileAttribution: attribution,
      forceUpdate: json['forceUpdate'] == true,
      defaultLat: defaultLat,
      defaultLng: defaultLng,
      defaultZoom: defaultZoom,
      minSupportedVersion: _readStringMap(json['minSupportedVersion']),
      latestVersion: _readStringMap(json['latestVersion']),
      sellAllowedDistricts: districts.isEmpty
          ? const <String>['ALL_INDIA']
          : districts,
      browseRestricted: serviceMap['browseRestricted'] == true,
      features: Map<String, bool>.unmodifiable(parsedFeatures),
    );
  }

  static String? _nonEmptyString(Object? raw) {
    final text = raw?.toString().trim();
    return (text != null && text.isNotEmpty) ? text : null;
  }

  static double _readDouble(Object? raw, {required double fallback}) {
    if (raw is num) {
      return raw.toDouble();
    }
    if (raw is String) {
      return double.tryParse(raw.trim()) ?? fallback;
    }
    return fallback;
  }

  static int _readInt(Object? raw, {required int fallback}) {
    if (raw is num) {
      return raw.toInt();
    }
    if (raw is String) {
      return int.tryParse(raw.trim()) ?? fallback;
    }
    return fallback;
  }

  static Map<String, String> _readStringMap(Object? raw) {
    if (raw is! Map<Object?, Object?>) {
      return const <String, String>{};
    }
    final result = <String, String>{};
    for (final entry in raw.entries) {
      final k = entry.key?.toString().trim();
      final v = entry.value?.toString().trim();
      if (k != null && k.isNotEmpty && v != null && v.isNotEmpty) {
        result[k] = v;
      }
    }
    return Map<String, String>.unmodifiable(result);
  }

  final String mapTileUrl;
  final String mapDarkTileUrl;
  final String mapTileAttribution;
  final bool forceUpdate;
  final double defaultLat;
  final double defaultLng;
  final int defaultZoom;
  final Map<String, String> minSupportedVersion;
  final Map<String, String> latestVersion;
  final List<String> sellAllowedDistricts;
  final bool browseRestricted;
  final Map<String, bool> features;

  bool isFeatureEnabled(String featureKey) => features[featureKey] == true;

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'forceUpdate': forceUpdate,
      'map': <String, Object?>{
        'tileUrl': mapTileUrl,
        'darkTileUrl': mapDarkTileUrl,
        'attribution': mapTileAttribution,
        'defaultCenter': <String, Object?>{
          'lat': defaultLat,
          'lng': defaultLng,
        },
        'defaultZoom': defaultZoom,
      },
      'minSupportedVersion': minSupportedVersion,
      'latestVersion': latestVersion,
      'serviceArea': <String, Object?>{
        'sellAllowedDistricts': sellAllowedDistricts,
        'browseRestricted': browseRestricted,
      },
      'features': features,
    };
  }
}

/// Fetches `GET /v1/meta/version` with disk caching and [AppEnv] fallback (`07 §2`).
class BootstrapConfigNotifier extends AsyncNotifier<BootstrapConfig> {
  static const String cacheKey = 'meta_version_v1';

  @override
  Future<BootstrapConfig> build() async {
    return _fetchWithFallback();
  }

  /// Explicitly refreshes `/v1/meta/version` from the server.
  Future<BootstrapConfig> refresh() async {
    final next = await _fetchWithFallback();
    state = AsyncData<BootstrapConfig>(next);
    return next;
  }

  Future<BootstrapConfig> _fetchWithFallback() async {
    final diskCache = ref.read(diskJsonCacheProvider);
    final dio = ref.read(apiDioProvider);
    final platformMeta = ref.read(clientPlatformMetadataProvider);
    final cachedEntry = await diskCache.read(cacheKey);

    try {
      final response = await dio.get<Object?>(
        Endpoints.metaVersion,
        queryParameters: <String, Object?>{
          'platform': platformMeta.platform,
          'appVersion': platformMeta.appVersion.split('+').first,
        },
        options: Options(
          extra: const <String, Object?>{'skipAuth': true},
        ),
      );
      final raw = response.data;
      if (raw is Map<Object?, Object?>) {
        final map = Map<String, Object?>.from(raw);
        final config = BootstrapConfig.fromJson(map);
        await diskCache.write(
          cacheKey,
          config.toJson(),
          etag: response.headers.value('etag'),
        );
        return config;
      }
    } on Object {
      // Fall back to last cached config or AppEnv compile-time defaults.
    }

    final cachedData = cachedEntry?.data;
    if (cachedData is Map<Object?, Object?>) {
      return BootstrapConfig.fromJson(Map<String, Object?>.from(cachedData));
    }

    return BootstrapConfig.fallback();
  }
}

/// Canonical bootstrap configuration provider (`GET /v1/meta/version`).
final bootstrapConfigProvider =
    AsyncNotifierProvider<BootstrapConfigNotifier, BootstrapConfig>(
  BootstrapConfigNotifier.new,
);

/// Alias matching `bootstrapProvider` references in `07 §4.3`.
final bootstrapProvider = bootstrapConfigProvider;
