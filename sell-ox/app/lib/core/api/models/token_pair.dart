import 'dart:async';

/// Immutable JWT access + rotating opaque refresh token pair (`00 D-20`).
class AuthTokens {
  const AuthTokens({
    required this.accessToken,
    required this.refreshToken,
    this.accessExpiresAt,
    this.refreshExpiresAt,
  });

  /// Parses token pairs from `/v1/auth/refresh`, `/v1/auth/otp/verify`, or
  /// `/v1/auth/google` response envelopes (`{ data: { tokens: {...} } }`,
  /// `{ data: { accessToken, refreshToken } }`, or flat `{ accessToken, refreshToken }`).
  factory AuthTokens.fromJson(Map<String, Object?> json) {
    Map<String, Object?> candidate = json;
    final rawData = json['data'];
    if (rawData is Map<Object?, Object?>) {
      candidate = Map<String, Object?>.from(rawData);
    }
    final rawTokens = candidate['tokens'];
    if (rawTokens is Map<Object?, Object?>) {
      candidate = Map<String, Object?>.from(rawTokens);
    }

    final access = (candidate['accessToken']?.toString() ?? '').trim();
    final refresh = (candidate['refreshToken']?.toString() ?? '').trim();
    if (access.isEmpty || refresh.isEmpty) {
      throw const FormatException(
        'AuthTokens response missing non-empty accessToken or refreshToken.',
      );
    }

    return AuthTokens(
      accessToken: access,
      refreshToken: refresh,
      accessExpiresAt: _parseOptionalUtc(candidate['accessExpiresAt']),
      refreshExpiresAt: _parseOptionalUtc(candidate['refreshExpiresAt']),
    );
  }

  static DateTime? _parseOptionalUtc(Object? raw) {
    if (raw is String && raw.isNotEmpty) {
      return DateTime.tryParse(raw)?.toUtc();
    }
    return null;
  }

  final String accessToken;
  final String refreshToken;
  final DateTime? accessExpiresAt;
  final DateTime? refreshExpiresAt;

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'accessToken': accessToken,
      'refreshToken': refreshToken,
      if (accessExpiresAt != null)
        'accessExpiresAt': accessExpiresAt!.toUtc().toIso8601String(),
      if (refreshExpiresAt != null)
        'refreshExpiresAt': refreshExpiresAt!.toUtc().toIso8601String(),
    };
  }
}

/// Alias matching file name `token_pair.dart` for ergonomic downstream imports.
typedef TokenPair = AuthTokens;

/// Reason reported when single-flight refresh determines the session has ended.
enum SessionExpiredReason {
  /// `/v1/auth/refresh` returned `401` (`UNAUTHORIZED` / `TOKEN_EXPIRED`).
  refreshRejected,

  /// Rotating refresh token reuse/family revocation detected (`00 D-20`, `RC-03`).
  tokenReused,

  /// An authenticated request hit `401` while no refresh token was stored.
  missingRefreshToken,

  /// `/v1/auth/refresh` returned `403 FORBIDDEN` (e.g. account suspended).
  accountSuspended,
}

/// Decoupled credential store & lifecycle hook consumed by `AuthBearerInterceptor`
/// and `QueuedTokenRefreshInterceptor` so Wave `W2` `TokenVault` + `AuthStateNotifier`
/// plug directly into `apiDioProvider` without circular imports.
abstract interface class TokenStoreDelegate {
  FutureOr<String?> readAccessToken();

  FutureOr<String?> readRefreshToken();

  Future<void> saveTokens(AuthTokens tokens);

  Future<void> clearTokens();

  /// Invoked after a successful token rotation (e.g. to emit Socket.IO `auth:refresh`).
  FutureOr<void> onTokenRefreshed(AuthTokens tokens);

  /// Invoked **at most once** per expired session when refresh fails with `401`/`403`.
  FutureOr<void> onSessionExpired(SessionExpiredReason reason);
}

/// Callback-backed [TokenStoreDelegate] adapter for lightweight wiring.
class CallbackTokenStoreDelegate implements TokenStoreDelegate {
  CallbackTokenStoreDelegate({
    required FutureOr<String?> Function() readAccessToken,
    required FutureOr<String?> Function() readRefreshToken,
    required Future<void> Function(AuthTokens tokens) saveTokens,
    required Future<void> Function() clearTokens,
    FutureOr<void> Function(AuthTokens tokens)? onTokenRefreshed,
    FutureOr<void> Function(SessionExpiredReason reason)? onSessionExpired,
  })  : _readAccessToken = readAccessToken,
        _readRefreshToken = readRefreshToken,
        _saveTokens = saveTokens,
        _clearTokens = clearTokens,
        _onTokenRefreshed = onTokenRefreshed,
        _onSessionExpired = onSessionExpired;

  final FutureOr<String?> Function() _readAccessToken;
  final FutureOr<String?> Function() _readRefreshToken;
  final Future<void> Function(AuthTokens tokens) _saveTokens;
  final Future<void> Function() _clearTokens;
  final FutureOr<void> Function(AuthTokens tokens)? _onTokenRefreshed;
  final FutureOr<void> Function(SessionExpiredReason reason)? _onSessionExpired;

  @override
  FutureOr<String?> readAccessToken() => _readAccessToken();

  @override
  FutureOr<String?> readRefreshToken() => _readRefreshToken();

  @override
  Future<void> saveTokens(AuthTokens tokens) => _saveTokens(tokens);

  @override
  Future<void> clearTokens() => _clearTokens();

  @override
  FutureOr<void> onTokenRefreshed(AuthTokens tokens) =>
      _onTokenRefreshed?.call(tokens);

  @override
  FutureOr<void> onSessionExpired(SessionExpiredReason reason) =>
      _onSessionExpired?.call(reason);
}

/// In-memory [TokenStoreDelegate] used as the default unauthenticated fallback
/// prior to `TokenVault` override and in unit tests.
class InMemoryTokenStoreDelegate implements TokenStoreDelegate {
  InMemoryTokenStoreDelegate({
    AuthTokens? initialTokens,
    this.onRefreshedCallback,
    this.onSessionExpiredCallback,
  }) : _tokens = initialTokens;

  AuthTokens? _tokens;
  final FutureOr<void> Function(AuthTokens tokens)? onRefreshedCallback;
  final FutureOr<void> Function(SessionExpiredReason reason)?
      onSessionExpiredCallback;

  AuthTokens? get currentTokens => _tokens;

  @override
  String? readAccessToken() => _tokens?.accessToken;

  @override
  String? readRefreshToken() => _tokens?.refreshToken;

  @override
  Future<void> saveTokens(AuthTokens tokens) async {
    _tokens = tokens;
  }

  @override
  Future<void> clearTokens() async {
    _tokens = null;
  }

  @override
  FutureOr<void> onTokenRefreshed(AuthTokens tokens) =>
      onRefreshedCallback?.call(tokens);

  @override
  FutureOr<void> onSessionExpired(SessionExpiredReason reason) =>
      onSessionExpiredCallback?.call(reason);
}

