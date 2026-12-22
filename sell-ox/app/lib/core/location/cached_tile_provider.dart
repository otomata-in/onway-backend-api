import 'dart:async';
import 'dart:ui' as ui;

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/painting.dart';
import 'package:flutter_cache_manager/flutter_cache_manager.dart';
import 'package:flutter_map/flutter_map.dart';

/// Canonical bounded tile cache settings (`07 §8.1`, offline `/explore` `J-22`).
class MapTileCacheConfig {
  const MapTileCacheConfig({
    this.cacheKey = 'sellox_map_tiles',
    this.stalePeriod = const Duration(days: 7),
    this.maxNrOfCacheObjects = 1800,
    this.maxCacheBytes = 120 * 1024 * 1024,
  });

  final String cacheKey;
  final Duration stalePeriod;
  final int maxNrOfCacheObjects;
  final int maxCacheBytes;
}

/// Cached tile payload paired with its creation timestamp.
@immutable
class CachedTileRecord {
  const CachedTileRecord({
    required this.bytes,
    required this.storedAtUtc,
  });

  final Uint8List bytes;
  final DateTime storedAtUtc;

  bool isExpired(DateTime nowUtc, Duration stalePeriod) {
    return nowUtc.difference(storedAtUtc) > stalePeriod;
  }
}

/// Injectable disk/memory tile cache store interface used by [CachedTileProvider].
abstract interface class TileCacheStore {
  Future<CachedTileRecord?> read(String key);

  Future<void> write(String key, Uint8List bytes);

  Future<void> remove(String key);

  Future<void> clear();
}

/// Production [TileCacheStore] backed by `flutter_cache_manager` (`07 §8.1`).
class CacheManagerTileStore implements TileCacheStore {
  CacheManagerTileStore({
    MapTileCacheConfig config = const MapTileCacheConfig(),
    BaseCacheManager? cacheManager,
  }) : _cacheManager = cacheManager ??
            CacheManager(
              Config(
                config.cacheKey,
                stalePeriod: config.stalePeriod,
                maxNrOfCacheObjects: config.maxNrOfCacheObjects,
              ),
            );

  final BaseCacheManager _cacheManager;

  @override
  Future<CachedTileRecord?> read(String key) async {
    final info = await _cacheManager.getFileFromCache(key);
    if (info == null) {
      return null;
    }
    final exists = await info.file.exists();
    if (!exists) {
      return null;
    }
    final bytes = await info.file.readAsBytes();
    final modified = await info.file.lastModified();
    return CachedTileRecord(
      bytes: bytes,
      storedAtUtc: modified.toUtc(),
    );
  }

  @override
  Future<void> write(String key, Uint8List bytes) async {
    await _cacheManager.putFile(
      key,
      bytes,
      fileExtension: 'png',
    );
  }

  @override
  Future<void> remove(String key) async {
    await _cacheManager.removeFile(key);
  }

  @override
  Future<void> clear() async {
    await _cacheManager.emptyCache();
  }
}

/// Deterministic bounded LRU + max-age [TileCacheStore] used for unit tests
/// and lightweight in-memory L1 backing.
class BoundedLruTileCacheStore implements TileCacheStore {
  BoundedLruTileCacheStore({
    this.maxEntries = 1800,
    this.maxBytes = 120 * 1024 * 1024,
    this.stalePeriod = const Duration(days: 7),
    DateTime Function()? clock,
  }) : _clock = clock ?? (() => DateTime.now().toUtc());

  final int maxEntries;
  final int maxBytes;
  final Duration stalePeriod;
  final DateTime Function() _clock;

  // Dart LinkedHashMap preserves insertion order; moving hits to the end gives LRU.
  final Map<String, CachedTileRecord> _entries = <String, CachedTileRecord>{};
  int _totalBytes = 0;

  int get entryCount => _entries.length;
  int get totalBytes => _totalBytes;

  @override
  Future<CachedTileRecord?> read(String key) async {
    final existing = _entries.remove(key);
    if (existing == null) {
      return null;
    }
    // Re-insert as most-recently-used.
    _entries[key] = existing;
    return existing;
  }

  @override
  Future<void> write(String key, Uint8List bytes) async {
    final previous = _entries.remove(key);
    if (previous != null) {
      _totalBytes -= previous.bytes.length;
    }

    if (bytes.length > maxBytes) {
      return;
    }

    _entries[key] = CachedTileRecord(
      bytes: Uint8List.fromList(bytes),
      storedAtUtc: _clock(),
    );
    _totalBytes += bytes.length;
    _evictIfNeeded();
  }

  @override
  Future<void> remove(String key) async {
    final removed = _entries.remove(key);
    if (removed != null) {
      _totalBytes -= removed.bytes.length;
    }
  }

  @override
  Future<void> clear() async {
    _entries.clear();
    _totalBytes = 0;
  }

  /// Drops expired entries based on [stalePeriod].
  Future<int> pruneExpired() async {
    final now = _clock();
    final expiredKeys = <String>[];
    for (final entry in _entries.entries) {
      if (entry.value.isExpired(now, stalePeriod)) {
        expiredKeys.add(entry.key);
      }
    }
    for (final key in expiredKeys) {
      final removed = _entries.remove(key);
      if (removed != null) {
        _totalBytes -= removed.bytes.length;
      }
    }
    return expiredKeys.length;
  }

  void _evictIfNeeded() {
    while (_entries.length > maxEntries || _totalBytes > maxBytes) {
      if (_entries.isEmpty) {
        break;
      }
      final oldestKey = _entries.keys.first;
      final removed = _entries.remove(oldestKey);
      if (removed != null) {
        _totalBytes -= removed.bytes.length;
      }
    }
  }
}

/// Fetches raw tile bytes over HTTP (injectable for offline/unit tests).
typedef TileByteFetcher = Future<Uint8List> Function(
  String url,
  Map<String, String> headers,
);

/// Bounded LRU/age disk-caching [TileProvider] compatible with `flutter_map: ^8.1.1`
/// (`07 §8.1`, `J-22` offline `/explore` resilience).
///
/// Behavior:
/// 1. Serves fresh cached tile bytes immediately when younger than `config.stalePeriod`.
/// 2. Fetches from network when missing or stale, storing in the bounded cache.
/// 3. Falls back to stale cached bytes when offline or the fetch fails.
class CachedTileProvider extends TileProvider {
  CachedTileProvider({
    this.config = const MapTileCacheConfig(),
    TileCacheStore? cacheStore,
    TileByteFetcher? fetcher,
    Dio? dio,
    DateTime Function()? clock,
    super.headers,
  })  : _cacheStore = cacheStore ?? CacheManagerTileStore(config: config),
        _dio = dio,
        _fetcher = fetcher,
        _clock = clock ?? (() => DateTime.now().toUtc());

  final MapTileCacheConfig config;
  final TileCacheStore _cacheStore;
  final Dio? _dio;
  final TileByteFetcher? _fetcher;
  final DateTime Function() _clock;

  /// Resolves raw tile bytes using the bounded cache + stale offline fallback.
  Future<Uint8List> fetchTileBytes(String url) async {
    final now = _clock();
    final cached = await _cacheStore.read(url);
    if (cached != null && !cached.isExpired(now, config.stalePeriod)) {
      return cached.bytes;
    }

    try {
      final bytes = await _downloadBytes(url);
      if (bytes.isEmpty) {
        if (cached != null) {
          return cached.bytes;
        }
        throw StateError('Received empty tile response for $url');
      }
      await _cacheStore.write(url, bytes);
      return bytes;
    } on Object {
      // Offline / transient network failure: serve stale tile if present (`J-22`).
      if (cached != null) {
        return cached.bytes;
      }
      rethrow;
    }
  }

  Future<Uint8List> _downloadBytes(String url) async {
    final customFetcher = _fetcher;
    if (customFetcher != null) {
      return customFetcher(url, headers);
    }
    final client = _dio ?? Dio();
    final response = await client.get<List<int>>(
      url,
      options: Options(
        responseType: ResponseType.bytes,
        headers: headers,
      ),
    );
    final data = response.data;
    if (data == null) {
      return Uint8List(0);
    }
    return Uint8List.fromList(data);
  }

  @override
  ImageProvider getImage(TileCoordinates coordinates, TileLayer options) {
    final url = getTileUrl(coordinates, options);
    return CachedTileImageProvider(
      url: url,
      tileProvider: this,
    );
  }

  /// Clears all cached map tiles from disk/memory.
  Future<void> clearCache() => _cacheStore.clear();
}

/// [ImageProvider] backed by [CachedTileProvider.fetchTileBytes].
@immutable
class CachedTileImageProvider extends ImageProvider<CachedTileImageProvider> {
  const CachedTileImageProvider({
    required this.url,
    required this.tileProvider,
  });

  final String url;
  final CachedTileProvider tileProvider;

  @override
  Future<CachedTileImageProvider> obtainKey(ImageConfiguration configuration) {
    return SynchronousFuture<CachedTileImageProvider>(this);
  }

  @override
  ImageStreamCompleter loadImage(
    CachedTileImageProvider key,
    ImageDecoderCallback decode,
  ) {
    return MultiFrameImageStreamCompleter(
      codec: _loadAsync(key, decode),
      scale: 1.0,
      debugLabel: key.url,
      informationCollector: () => <DiagnosticsNode>[
        DiagnosticsProperty<String>('Tile URL', key.url),
      ],
    );
  }

  Future<ui.Codec> _loadAsync(
    CachedTileImageProvider key,
    ImageDecoderCallback decode,
  ) async {
    final bytes = await key.tileProvider.fetchTileBytes(key.url);
    final buffer = await ui.ImmutableBuffer.fromUint8List(bytes);
    return decode(buffer);
  }

  @override
  bool operator ==(Object other) {
    return identical(this, other) ||
        (other is CachedTileImageProvider &&
            other.url == url &&
            identical(other.tileProvider, tileProvider));
  }

  @override
  int get hashCode => Object.hash(url, identityHashCode(tileProvider));
}
