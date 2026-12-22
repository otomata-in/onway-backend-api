import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/models/token_pair.dart';

/// Injectable encrypted key-value storage abstraction backing [TokenVault] (`07 §5`).
///
/// Production builds use [FlutterSecureKeyValueStore] (`FlutterSecureStorage` —
/// Android Keystore / iOS Keychain; never `SharedPreferences` per `00 D-20`).
/// Headless unit and widget tests inject [InMemorySecureKeyValueStore].
abstract interface class SecureKeyValueStore {
  Future<String?> read(String key);

  Future<void> write(String key, String value);

  Future<void> delete(String key);
}

/// Production [SecureKeyValueStore] backed by [FlutterSecureStorage].
class FlutterSecureKeyValueStore implements SecureKeyValueStore {
  const FlutterSecureKeyValueStore({
    FlutterSecureStorage? storage,
  }) : _storage = storage ??
            const FlutterSecureStorage(
              aOptions: AndroidOptions(encryptedSharedPreferences: true),
            );

  final FlutterSecureStorage _storage;

  @override
  Future<String?> read(String key) => _storage.read(key: key);

  @override
  Future<void> write(String key, String value) =>
      _storage.write(key: key, value: value);

  @override
  Future<void> delete(String key) => _storage.delete(key: key);
}

/// Deterministic in-memory [SecureKeyValueStore] for fast headless unit tests.
class InMemorySecureKeyValueStore implements SecureKeyValueStore {
  InMemorySecureKeyValueStore([Map<String, String>? seed])
      : _store = seed != null
            ? Map<String, String>.from(seed)
            : <String, String>{};

  final Map<String, String> _store;

  Map<String, String> get snapshot => Map<String, String>.unmodifiable(_store);

  @override
  Future<String?> read(String key) async => _store[key];

  @override
  Future<void> write(String key, String value) async {
    _store[key] = value;
  }

  @override
  Future<void> delete(String key) async {
    _store.remove(key);
  }
}

/// Atomic persisted credential record stored inside [TokenVault].
@immutable
class StoredAuthSession {
  const StoredAuthSession({
    required this.tokens,
    this.userId,
  });

  factory StoredAuthSession.fromJson(Map<String, Object?> json) {
    final tokens = AuthTokens.fromJson(json);
    final rawUserId = json['userId']?.toString().trim();
    return StoredAuthSession(
      tokens: tokens,
      userId: (rawUserId != null && rawUserId.isNotEmpty) ? rawUserId : null,
    );
  }

  final AuthTokens tokens;
  final String? userId;

  Map<String, Object?> toJson() {
    return <String, Object?>{
      ...tokens.toJson(),
      if (userId != null && userId!.isNotEmpty) 'userId': userId,
    };
  }
}

/// Encrypted credential vault implementing [TokenStoreDelegate] (`00 D-20`, `07 §5`).
///
/// Persists `(accessToken, refreshToken, userId)` atomically under a single
/// JSON envelope key inside [SecureKeyValueStore] so partial/torn token states
/// cannot occur across process restarts or rotating refresh writes.
class TokenVault implements TokenStoreDelegate {
  TokenVault({
    required SecureKeyValueStore storage,
  }) : _storage = storage;

  /// Canonical single-entry atomic secure-storage key (`00 D-20`).
  static const String sessionStorageKey = 'sellox.auth.session_v1';

  final SecureKeyValueStore _storage;
  final List<FutureOr<void> Function(AuthTokens tokens)> _refreshedListeners =
      <FutureOr<void> Function(AuthTokens tokens)>[];
  final List<FutureOr<void> Function(SessionExpiredReason reason)>
      _expiredListeners =
      <FutureOr<void> Function(SessionExpiredReason reason)>[];

  StoredAuthSession? _cachedSession;
  bool _hydrated = false;
  Future<StoredAuthSession?>? _hydratingFuture;

  /// Synchronously accessible cached session after [hydrate] or [saveSession].
  StoredAuthSession? get cachedSession => _cachedSession;

  /// Synchronously accessible cached user ID if hydrated.
  String? get cachedUserId => _cachedSession?.userId;

  /// Loads persisted credentials from [SecureKeyValueStore] into memory once.
  Future<StoredAuthSession?> hydrate() {
    if (_hydrated) {
      return Future<StoredAuthSession?>.value(_cachedSession);
    }
    final inFlight = _hydratingFuture;
    if (inFlight != null) {
      return inFlight;
    }

    final future = _loadFromStorage();
    _hydratingFuture = future;
    return future;
  }

  Future<StoredAuthSession?> _loadFromStorage() async {
    try {
      final raw = await _storage.read(sessionStorageKey);
      if (raw == null || raw.trim().isEmpty) {
        _cachedSession = null;
        _hydrated = true;
        return null;
      }
      final decoded = jsonDecode(raw);
      if (decoded is! Map<Object?, Object?>) {
        await _storage.delete(sessionStorageKey);
        _cachedSession = null;
        _hydrated = true;
        return null;
      }
      final parsed = StoredAuthSession.fromJson(
        Map<String, Object?>.from(decoded),
      );
      _cachedSession = parsed;
      _hydrated = true;
      return parsed;
    } on FormatException {
      await _storage.delete(sessionStorageKey);
      _cachedSession = null;
      _hydrated = true;
      return null;
    } finally {
      _hydratingFuture = null;
    }
  }

  /// Atomically persists `(accessToken, refreshToken, userId)` in one write.
  Future<void> saveSession({
    required AuthTokens tokens,
    String? userId,
  }) async {
    final normalizedId = userId?.trim();
    final effectiveUserId = (normalizedId != null && normalizedId.isNotEmpty)
        ? normalizedId
        : _cachedSession?.userId;
    final next = StoredAuthSession(
      tokens: tokens,
      userId: effectiveUserId,
    );
    _cachedSession = next;
    _hydrated = true;
    await _storage.write(sessionStorageKey, jsonEncode(next.toJson()));
  }

  /// Updates the associated `userId` atomically alongside existing tokens.
  Future<void> saveUserId(String userId) async {
    final session = _hydrated ? _cachedSession : await hydrate();
    if (session == null) {
      return;
    }
    await saveSession(tokens: session.tokens, userId: userId);
  }

  /// Reads the stored `userId` (hydrating from secure storage if needed).
  FutureOr<String?> readUserId() {
    if (_hydrated) {
      return _cachedSession?.userId;
    }
    return hydrate().then((session) => session?.userId);
  }

  @override
  FutureOr<String?> readAccessToken() {
    if (_hydrated) {
      return _cachedSession?.tokens.accessToken;
    }
    return hydrate().then((session) => session?.tokens.accessToken);
  }

  @override
  FutureOr<String?> readRefreshToken() {
    if (_hydrated) {
      return _cachedSession?.tokens.refreshToken;
    }
    return hydrate().then((session) => session?.tokens.refreshToken);
  }

  @override
  Future<void> saveTokens(AuthTokens tokens) async {
    if (!_hydrated) {
      await hydrate();
    }
    await saveSession(tokens: tokens, userId: _cachedSession?.userId);
  }

  @override
  Future<void> clearTokens() async {
    _cachedSession = null;
    _hydrated = true;
    await _storage.delete(sessionStorageKey);
  }

  /// Subscribes to token-rotation notifications (`QueuedTokenRefreshInterceptor`).
  VoidCallback addOnTokenRefreshedListener(
    FutureOr<void> Function(AuthTokens tokens) listener,
  ) {
    _refreshedListeners.add(listener);
    return () => _refreshedListeners.remove(listener);
  }

  /// Subscribes to terminal refresh failures (`401` / `403` session expiry).
  VoidCallback addOnSessionExpiredListener(
    FutureOr<void> Function(SessionExpiredReason reason) listener,
  ) {
    _expiredListeners.add(listener);
    return () => _expiredListeners.remove(listener);
  }

  @override
  Future<void> onTokenRefreshed(AuthTokens tokens) async {
    final listeners =
        List<FutureOr<void> Function(AuthTokens)>.of(_refreshedListeners);
    for (final listener in listeners) {
      await listener(tokens);
    }
  }

  @override
  Future<void> onSessionExpired(SessionExpiredReason reason) async {
    final listeners = List<FutureOr<void> Function(SessionExpiredReason)>.of(
      _expiredListeners,
    );
    for (final listener in listeners) {
      await listener(reason);
    }
  }

  void dispose() {
    _refreshedListeners.clear();
    _expiredListeners.clear();
  }
}

/// Injectable [SecureKeyValueStore] provider (override with
/// [InMemorySecureKeyValueStore] in unit/widget tests).
final secureKeyValueStoreProvider = Provider<SecureKeyValueStore>((ref) {
  return const FlutterSecureKeyValueStore();
});

/// Canonical [TokenVault] provider (`07 §5`).
final tokenVaultProvider = Provider<TokenVault>((ref) {
  final storage = ref.watch(secureKeyValueStoreProvider);
  final vault = TokenVault(storage: storage);
  ref.onDispose(vault.dispose);
  return vault;
});

/// Convenience Riverpod [Override] wiring [tokenVaultProvider] directly into
/// [tokenStoreDelegateProvider] so `apiDioProvider` uses [TokenVault].
final Override tokenVaultStoreDelegateOverride =
    tokenStoreDelegateProvider.overrideWith(
  (ref) => ref.watch(tokenVaultProvider),
);
