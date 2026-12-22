import 'dart:convert';
import 'dart:io';

import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:path_provider/path_provider.dart';

/// Metadata + JSON payload stored by [DiskJsonCache] (`07 §3.1`, `07 §9.3`).
class CachedJsonEntry {
  const CachedJsonEntry({
    required this.key,
    required this.data,
    required this.updatedAt,
    required this.lastValidatedAt,
    this.etag,
    this.schemaVersion,
  });

  factory CachedJsonEntry.fromEnvelopeJson(Map<String, Object?> json) {
    final updatedRaw = json['updatedAt']?.toString();
    final validatedRaw = json['lastValidatedAt']?.toString();
    final updatedAt = (updatedRaw != null ? DateTime.tryParse(updatedRaw) : null)
            ?.toUtc() ??
        DateTime.fromMillisecondsSinceEpoch(0, isUtc: true);
    final lastValidatedAt =
        (validatedRaw != null ? DateTime.tryParse(validatedRaw) : null)
                ?.toUtc() ??
            updatedAt;
    final rawSchemaVersion = json['schemaVersion'];

    return CachedJsonEntry(
      key: json['key']?.toString() ?? '',
      data: json['data'],
      etag: json['etag'] as String?,
      schemaVersion: rawSchemaVersion is num ? rawSchemaVersion.toInt() : null,
      updatedAt: updatedAt,
      lastValidatedAt: lastValidatedAt,
    );
  }

  final String key;
  final Object? data;
  final String? etag;
  final int? schemaVersion;
  final DateTime updatedAt;
  final DateTime lastValidatedAt;

  bool isExpired(Duration ttl, {DateTime? now}) {
    final referenceNow = (now ?? DateTime.now()).toUtc();
    return referenceNow.difference(updatedAt.toUtc()) > ttl;
  }

  T decode<T>(T Function(Object? raw) mapper) => mapper(data);

  CachedJsonEntry copyWith({
    Object? data,
    String? etag,
    int? schemaVersion,
    DateTime? updatedAt,
    DateTime? lastValidatedAt,
  }) {
    return CachedJsonEntry(
      key: key,
      data: data ?? this.data,
      etag: etag ?? this.etag,
      schemaVersion: schemaVersion ?? this.schemaVersion,
      updatedAt: updatedAt ?? this.updatedAt,
      lastValidatedAt: lastValidatedAt ?? this.lastValidatedAt,
    );
  }

  Map<String, Object?> toEnvelopeJson() {
    return <String, Object?>{
      'key': key,
      'etag': etag,
      if (schemaVersion != null) 'schemaVersion': schemaVersion,
      'updatedAt': updatedAt.toUtc().toIso8601String(),
      'lastValidatedAt': lastValidatedAt.toUtc().toIso8601String(),
      'data': data,
    };
  }
}

/// Atomic disk-backed JSON + ETag SWR cache stored under Application Support
/// (`07 §3.1`, `07 §9.3`), with automatic in-memory fallback for headless
/// widget/unit tests where `path_provider` platform channels are unavailable.
class DiskJsonCache {
  DiskJsonCache({
    this.namespace = 'cache',
    Future<Directory?> Function()? baseDirectoryResolver,
  })  : _baseDirectoryResolver =
            baseDirectoryResolver ?? getApplicationSupportDirectory,
        _forceInMemory = false;

  /// Pure in-memory cache instance for fast unit and widget tests.
  DiskJsonCache.inMemory({
    this.namespace = 'cache',
  })  : _baseDirectoryResolver = null,
        _forceInMemory = true;

  final String namespace;
  final Future<Directory?> Function()? _baseDirectoryResolver;
  final bool _forceInMemory;

  final Map<String, String> _memoryStore = <String, String>{};
  Directory? _resolvedNamespaceDir;
  bool _fallbackToMemory = false;
  int _tmpCounter = 0;

  bool get isUsingInMemoryFallback => _forceInMemory || _fallbackToMemory;

  Future<Directory?> _resolveDirectory() async {
    if (_forceInMemory || _fallbackToMemory) {
      return null;
    }
    if (_resolvedNamespaceDir != null) {
      return _resolvedNamespaceDir;
    }
    final resolver = _baseDirectoryResolver;
    if (resolver == null) {
      _fallbackToMemory = true;
      return null;
    }
    try {
      final baseDir = await resolver();
      if (baseDir == null) {
        _fallbackToMemory = true;
        return null;
      }
      final targetDir = Directory(
        '${baseDir.path}${Platform.pathSeparator}${_sanitizeSegment(namespace)}',
      );
      if (!await targetDir.exists()) {
        await targetDir.create(recursive: true);
      }
      _resolvedNamespaceDir = targetDir;
      return targetDir;
    } on MissingPluginException {
      _fallbackToMemory = true;
      return null;
    } on PlatformException {
      _fallbackToMemory = true;
      return null;
    } on UnsupportedError {
      _fallbackToMemory = true;
      return null;
    } on FileSystemException {
      _fallbackToMemory = true;
      return null;
    }
  }

  static String _sanitizeSegment(String input) {
    final cleaned = input.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    final safe = cleaned.replaceAll('..', '_').trim();
    if (safe.isEmpty) {
      return 'entry';
    }
    return safe;
  }

  static String _fileNameForKey(String key) {
    final base = _sanitizeSegment(key);
    return base.endsWith('.json') ? base : '$base.json';
  }

  /// Reads a cached entry for [key], returning `null` if absent, corrupt, or
  /// older than optional [maxAge].
  Future<CachedJsonEntry?> read(
    String key, {
    Duration? maxAge,
    DateTime? now,
  }) async {
    final dir = await _resolveDirectory();
    String? rawJson;

    if (dir == null) {
      rawJson = _memoryStore[key];
    } else {
      final file = File('${dir.path}${Platform.pathSeparator}${_fileNameForKey(key)}');
      if (!await file.exists()) {
        return null;
      }
      try {
        rawJson = await file.readAsString();
      } on FileSystemException {
        return null;
      }
    }

    if (rawJson == null || rawJson.isEmpty) {
      return null;
    }

    try {
      final decoded = jsonDecode(rawJson);
      if (decoded is! Map<Object?, Object?>) {
        return null;
      }
      final entry = CachedJsonEntry.fromEnvelopeJson(
        Map<String, Object?>.from(decoded),
      );
      if (maxAge != null && entry.isExpired(maxAge, now: now)) {
        return null;
      }
      return entry;
    } on FormatException {
      return null;
    }
  }

  /// Atomically persists [data] + optional [etag] under [key] via temp-file
  /// write + flush + atomic POSIX/OS rename.
  Future<CachedJsonEntry> write(
    String key,
    Object? data, {
    String? etag,
    int? schemaVersion,
    DateTime? now,
  }) async {
    final timestamp = (now ?? DateTime.now()).toUtc();
    final entry = CachedJsonEntry(
      key: key,
      data: data,
      etag: etag,
      schemaVersion: schemaVersion,
      updatedAt: timestamp,
      lastValidatedAt: timestamp,
    );
    await _persistEntry(key, entry);
    return entry;
  }

  /// Updates `lastValidatedAt` (and optional refreshed [etag]) on `304 Not Modified`
  /// without mutating the cached payload or `updatedAt` timestamp (`07 §3.1`).
  Future<CachedJsonEntry?> touchValidated(
    String key, {
    String? etag,
    DateTime? now,
  }) async {
    final existing = await read(key);
    if (existing == null) {
      return null;
    }
    final updated = existing.copyWith(
      etag: etag ?? existing.etag,
      lastValidatedAt: (now ?? DateTime.now()).toUtc(),
    );
    await _persistEntry(key, updated);
    return updated;
  }

  Future<void> _persistEntry(String key, CachedJsonEntry entry) async {
    final serialized = jsonEncode(entry.toEnvelopeJson());
    final dir = await _resolveDirectory();
    if (dir == null) {
      _memoryStore[key] = serialized;
      return;
    }

    final fileName = _fileNameForKey(key);
    final targetPath = '${dir.path}${Platform.pathSeparator}$fileName';
    _tmpCounter = (_tmpCounter + 1) & 0x7fffffff;
    final tmpSuffix = '${DateTime.now().microsecondsSinceEpoch}_$_tmpCounter';
    final tmpFile = File('$targetPath.$tmpSuffix.tmp');

    await tmpFile.writeAsString(serialized, flush: true);
    try {
      await tmpFile.rename(targetPath);
    } on FileSystemException {
      await tmpFile.copy(targetPath);
      if (await tmpFile.exists()) {
        await tmpFile.delete();
      }
    }
  }

  /// Removes [key] from cache if present.
  Future<void> delete(String key) async {
    final dir = await _resolveDirectory();
    if (dir == null) {
      _memoryStore.remove(key);
      return;
    }
    final file = File('${dir.path}${Platform.pathSeparator}${_fileNameForKey(key)}');
    if (await file.exists()) {
      try {
        await file.delete();
      } on FileSystemException {
        // Ignore racing deletion.
      }
    }
  }

  /// Clears all entries within this cache [namespace].
  Future<void> clear() async {
    final dir = await _resolveDirectory();
    if (dir == null) {
      _memoryStore.clear();
      return;
    }
    if (!await dir.exists()) {
      return;
    }
    await for (final entity in dir.list(followLinks: false)) {
      if (entity is File &&
          (entity.path.endsWith('.json') || entity.path.endsWith('.tmp'))) {
        try {
          await entity.delete();
        } on FileSystemException {
          // Ignore racing deletion.
        }
      }
    }
  }
}

/// Default SWR catalog/viewport cache (`AppSupportDir/cache/`).
final diskJsonCacheProvider = Provider<DiskJsonCache>((ref) {
  return DiskJsonCache(namespace: 'cache');
});

/// Dedicated offline Sell Wizard draft store (`AppSupportDir/drafts/`).
final draftDiskJsonCacheProvider = Provider<DiskJsonCache>((ref) {
  return DiskJsonCache(namespace: 'drafts');
});

