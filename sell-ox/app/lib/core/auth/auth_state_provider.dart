import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/token_vault.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';

/// Session lifecycle controller managing cold-start credential hydration,
/// profile refresh, single-flight expiry transitions, and best-effort logout (`07 §5`).
class AuthStateNotifier extends Notifier<AuthState> {
  static const String cachedUserKey = 'auth_user_v1';

  bool _disposed = false;

  @override
  AuthState build() {
    _disposed = false;
    final vault = ref.watch(tokenVaultProvider);
    final unsubscribe = vault.addOnSessionExpiredListener((reason) {
      unawaited(handleSessionExpired(reason));
    });
    ref.onDispose(() {
      _disposed = true;
      unsubscribe();
    });
    return const AuthBootstrapping();
  }

  TokenVault get _vault => ref.read(tokenVaultProvider);
  DiskJsonCache get _diskCache => ref.read(diskJsonCacheProvider);
  Dio get _dio => ref.read(apiDioProvider);

  /// Restores any persisted session from [TokenVault] on app launch (`07 §4.3`, `07 §5`).
  ///
  /// - Missing or incomplete tokens -> transitions immediately to [AuthGuest].
  /// - Valid stored tokens -> validates `GET /v1/me` (triggering automatic 401
  ///   token rotation via `QueuedTokenRefreshInterceptor` if the access JWT expired).
  /// - Offline transport error with stored tokens -> restores cached [AuthUserSummary]
  ///   from [DiskJsonCache] (`isOfflineRestored: true`) so airplane-mode launches
  ///   never wipe an authenticated user's session.
  Future<AuthState> restoreSession() async {
    final stored = await _vault.hydrate();
    if (stored == null ||
        stored.tokens.accessToken.isEmpty ||
        stored.tokens.refreshToken.isEmpty) {
      await _vault.clearTokens();
      return _setState(const AuthGuest());
    }

    try {
      final user = await _fetchMeProfile();
      await _vault.saveUserId(user.id);
      await _diskCache.write(cachedUserKey, user.toJson());
      await _syncPreferredLocale(user.preferredLang);

      if (user.isSuspendedStatus) {
        return _setState(AuthSuspended(user: user));
      }
      return _setState(AuthAuthenticated(user: user));
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      if (failure is AuthFailure) {
        await _wipeLocalSession();
        return _setState(
          const AuthGuest(expiredReason: SessionExpiredReason.refreshRejected),
        );
      }
      if (failure is PermissionFailure) {
        final cachedUser = await _readCachedUser();
        await _wipeLocalSession();
        return _setState(
          AuthSuspended(
            user: cachedUser,
            reasonMessage: failure.displayMessage,
          ),
        );
      }

      // Offline / transient upstream error: preserve stored tokens and restore
      // last cached user summary if available.
      final cachedUser = await _readCachedUser();
      if (cachedUser != null) {
        return _setState(
          AuthAuthenticated(
            user: cachedUser,
            isOfflineRestored: true,
          ),
        );
      }
      final fallbackUserId = stored.userId;
      if (fallbackUserId != null && fallbackUserId.isNotEmpty) {
        return _setState(
          AuthAuthenticated(
            user: AuthUserSummary(
              id: fallbackUserId,
              displayName: 'Sell-Ox User',
            ),
            isOfflineRestored: true,
          ),
        );
      }
      return _setState(const AuthGuest());
    }
  }

  /// Atomically stores `(accessToken, refreshToken, userId)` after OTP or
  /// Google sign-in and transitions to [AuthAuthenticated] (or [AuthSuspended]).
  Future<void> setAuthenticatedSession({
    required AuthTokens tokens,
    required AuthUserSummary user,
  }) async {
    await _vault.saveSession(tokens: tokens, userId: user.id);
    await _diskCache.write(cachedUserKey, user.toJson());
    await _syncPreferredLocale(user.preferredLang);

    if (user.isSuspendedStatus) {
      _setState(AuthSuspended(user: user));
      return;
    }
    _setState(AuthAuthenticated(user: user));
  }

  /// Re-fetches `GET /v1/me` to sync verification badges, display name, and quotas.
  Future<AuthUserSummary?> refreshProfile() async {
    try {
      final user = await _fetchMeProfile();
      await _vault.saveUserId(user.id);
      await _diskCache.write(cachedUserKey, user.toJson());
      if (user.isSuspendedStatus) {
        _setState(AuthSuspended(user: user));
      } else {
        _setState(AuthAuthenticated(user: user));
      }
      return user;
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      if (failure is AuthFailure) {
        await handleSessionExpired(SessionExpiredReason.refreshRejected);
        return null;
      }
      if (failure is PermissionFailure) {
        await handleSessionExpired(SessionExpiredReason.accountSuspended);
        return null;
      }
      rethrow;
    }
  }

  /// Invoked when `QueuedTokenRefreshInterceptor` or `/v1/me` detects an
  /// unrecoverable `401` / `403` session termination (`00 D-20`, `07 §5.2`).
  Future<void> handleSessionExpired(SessionExpiredReason reason) async {
    final previousUser = state.userOrNull;
    await _wipeLocalSession();

    if (reason == SessionExpiredReason.accountSuspended) {
      _setState(AuthSuspended(user: previousUser));
      return;
    }
    _setState(AuthGuest(expiredReason: reason));
  }

  /// Executes best-effort `POST /v1/auth/logout` and unconditionally wipes
  /// [TokenVault] + cached profile (`04 §2.2`, `07 §5`).
  Future<void> logout({
    bool allDevices = false,
  }) async {
    final refreshToken = await _vault.readRefreshToken();
    final deviceId = ref.read(clientPlatformMetadataProvider).deviceId;

    if (refreshToken != null && refreshToken.isNotEmpty) {
      try {
        await _dio.post<Map<String, Object?>>(
          Endpoints.authLogout,
          data: <String, Object?>{
            'refreshToken': refreshToken,
            'allDevices': allDevices,
            if (deviceId != null && deviceId.isNotEmpty) 'deviceId': deviceId,
          },
        );
      } on Object {
        // Best-effort remote revocation: never block local credential wipe on
        // offline transport errors or already-expired tokens.
      }
    }

    await _wipeLocalSession();
    _setState(const AuthGuest());
  }

  Future<AuthUserSummary> _fetchMeProfile() async {
    final response = await _dio.get<Object?>(Endpoints.me);
    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      return AuthUserSummary.fromJson(Map<String, Object?>.from(raw));
    }
    throw const FormatException('Unexpected /v1/me response payload.');
  }

  Future<AuthUserSummary?> _readCachedUser() async {
    final entry = await _diskCache.read(cachedUserKey);
    final data = entry?.data;
    if (data is Map<Object?, Object?>) {
      final parsed = AuthUserSummary.fromJson(Map<String, Object?>.from(data));
      if (parsed.id.isNotEmpty) {
        return parsed;
      }
    }
    return null;
  }

  Future<void> _wipeLocalSession() async {
    await _vault.clearTokens();
    await _diskCache.delete(cachedUserKey);
  }

  Future<void> _syncPreferredLocale(String preferredLang) async {
    if (preferredLang == 'en' || preferredLang == 'ml') {
      await ref.read(localeProvider.notifier).setLanguageCode(preferredLang);
    }
  }

  AuthState _setState(AuthState next) {
    if (!_disposed) {
      state = next;
    }
    return next;
  }
}

/// Global authentication lifecycle provider (`07 §4.3`, `07 §5`).
final authStateProvider = NotifierProvider<AuthStateNotifier, AuthState>(
  AuthStateNotifier.new,
);

/// Convenience boolean selector indicating an active signed-in session.
final isAuthenticatedProvider = Provider<bool>((ref) {
  return ref.watch(authStateProvider).isAuthenticated;
});

/// Convenience selector returning the active [AuthUserSummary], or `null` for guests.
final currentUserProvider = Provider<AuthUserSummary?>((ref) {
  return ref.watch(authStateProvider).userOrNull;
});
