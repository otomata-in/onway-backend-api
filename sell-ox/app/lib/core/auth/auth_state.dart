import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/models/token_pair.dart';

/// User listing and saved-search quota snapshot from `GET /v1/me` (`00 §14`, `DEC-001 REC-02`).
@immutable
class AuthUserQuotas {
  const AuthUserQuotas({
    this.activeListingsUsed = 0,
    this.activeListingsLimit = 20,
    this.monthlyListingsUsed = 0,
    this.monthlyListingsLimit = 20,
    this.referralBoostCreditsAvailable = 0,
    this.referralBoostCreditsTotal = 0,
    this.savedSearchesUsed = 0,
    this.savedSearchesLimit = 25,
  });

  factory AuthUserQuotas.fromJson(Map<String, Object?>? json) {
    if (json == null) {
      return const AuthUserQuotas();
    }
    final activeLimit = _readInt(json['activeListingsLimit'], fallback: 20);
    return AuthUserQuotas(
      activeListingsUsed: _readInt(json['activeListingsUsed'], fallback: 0),
      activeListingsLimit: activeLimit,
      monthlyListingsUsed: _readInt(json['monthlyListingsUsed'], fallback: 0),
      monthlyListingsLimit:
          _readInt(json['monthlyListingsLimit'], fallback: activeLimit),
      referralBoostCreditsAvailable:
          _readInt(json['referralBoostCreditsAvailable'], fallback: 0),
      referralBoostCreditsTotal:
          _readInt(json['referralBoostCreditsTotal'], fallback: 0),
      savedSearchesUsed: _readInt(json['savedSearchesUsed'], fallback: 0),
      savedSearchesLimit: _readInt(json['savedSearchesLimit'], fallback: 25),
    );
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

  final int activeListingsUsed;
  final int activeListingsLimit;
  final int monthlyListingsUsed;
  final int monthlyListingsLimit;
  final int referralBoostCreditsAvailable;
  final int referralBoostCreditsTotal;
  final int savedSearchesUsed;
  final int savedSearchesLimit;

  int get remainingActiveListings =>
      (activeListingsLimit - activeListingsUsed).clamp(0, activeListingsLimit);

  int get remainingSavedSearches =>
      (savedSearchesLimit - savedSearchesUsed).clamp(0, savedSearchesLimit);

  AuthUserQuotas copyWith({
    int? activeListingsUsed,
    int? activeListingsLimit,
    int? monthlyListingsUsed,
    int? monthlyListingsLimit,
    int? referralBoostCreditsAvailable,
    int? referralBoostCreditsTotal,
    int? savedSearchesUsed,
    int? savedSearchesLimit,
  }) {
    return AuthUserQuotas(
      activeListingsUsed: activeListingsUsed ?? this.activeListingsUsed,
      activeListingsLimit: activeListingsLimit ?? this.activeListingsLimit,
      monthlyListingsUsed: monthlyListingsUsed ?? this.monthlyListingsUsed,
      monthlyListingsLimit: monthlyListingsLimit ?? this.monthlyListingsLimit,
      referralBoostCreditsAvailable:
          referralBoostCreditsAvailable ?? this.referralBoostCreditsAvailable,
      referralBoostCreditsTotal:
          referralBoostCreditsTotal ?? this.referralBoostCreditsTotal,
      savedSearchesUsed: savedSearchesUsed ?? this.savedSearchesUsed,
      savedSearchesLimit: savedSearchesLimit ?? this.savedSearchesLimit,
    );
  }

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'activeListingsUsed': activeListingsUsed,
      'activeListingsLimit': activeListingsLimit,
      'monthlyListingsUsed': monthlyListingsUsed,
      'monthlyListingsLimit': monthlyListingsLimit,
      'referralBoostCreditsAvailable': referralBoostCreditsAvailable,
      'referralBoostCreditsTotal': referralBoostCreditsTotal,
      'savedSearchesUsed': savedSearchesUsed,
      'savedSearchesLimit': savedSearchesLimit,
    };
  }

  @override
  bool operator ==(Object other) {
    return identical(this, other) ||
        (other is AuthUserQuotas &&
            other.activeListingsUsed == activeListingsUsed &&
            other.activeListingsLimit == activeListingsLimit &&
            other.monthlyListingsUsed == monthlyListingsUsed &&
            other.monthlyListingsLimit == monthlyListingsLimit &&
            other.referralBoostCreditsAvailable ==
                referralBoostCreditsAvailable &&
            other.referralBoostCreditsTotal == referralBoostCreditsTotal &&
            other.savedSearchesUsed == savedSearchesUsed &&
            other.savedSearchesLimit == savedSearchesLimit);
  }

  @override
  int get hashCode => Object.hash(
        activeListingsUsed,
        activeListingsLimit,
        monthlyListingsUsed,
        monthlyListingsLimit,
        referralBoostCreditsAvailable,
        referralBoostCreditsTotal,
        savedSearchesUsed,
        savedSearchesLimit,
      );
}

/// Lightweight authenticated user summary decoupled from OpenAPI codegen (`04 §2.2`, `07 §5`).
@immutable
class AuthUserSummary {
  const AuthUserSummary({
    required this.id,
    required this.displayName,
    this.phoneVerified = false,
    this.emailVerified = false,
    this.govtIdVerified = false,
    this.role = 'USER',
    this.preferredLang = 'en',
    this.preferredMode,
    this.avatarUrl,
    this.phoneMasked,
    this.status = 'ACTIVE',
    this.isProSeller = false,
    this.quotas = const AuthUserQuotas(),
  });

  /// Parses user payloads from `GET /v1/me`, `POST /v1/auth/otp/verify`,
  /// `POST /v1/auth/google`, or local `DiskJsonCache` snapshots.
  factory AuthUserSummary.fromJson(Map<String, Object?> rawJson) {
    Map<String, Object?> json = rawJson;
    final dataNode = rawJson['data'];
    if (dataNode is Map<Object?, Object?>) {
      json = Map<String, Object?>.from(dataNode);
    }
    final userNode = json['user'];
    if (userNode is Map<Object?, Object?>) {
      json = Map<String, Object?>.from(userNode);
    }

    final verifiedTypes = _extractVerifiedTypes(json['verifications']);
    final phoneVerified = json['phoneVerified'] == true ||
        verifiedTypes.contains('PHONE');
    final emailVerified = json['emailVerified'] == true ||
        verifiedTypes.contains('EMAIL');
    final govtIdVerified = json['govtIdVerified'] == true ||
        verifiedTypes.contains('GOVT_ID');

    final rawLang =
        (json['preferredLang'] ?? json['language'])?.toString().trim().toLowerCase();
    final preferredLang = (rawLang == 'ml') ? 'ml' : 'en';

    String? preferredMode = json['preferredMode']?.toString().trim();
    final rawPrefs = json['preferences'];
    if ((preferredMode == null || preferredMode.isEmpty) &&
        rawPrefs is Map<Object?, Object?>) {
      preferredMode = rawPrefs['preferredMode']?.toString().trim();
    }

    Map<String, Object?>? quotasMap;
    final rawQuotas = json['quotas'];
    if (rawQuotas is Map<Object?, Object?>) {
      quotasMap = Map<String, Object?>.from(rawQuotas);
    }

    return AuthUserSummary(
      id: (json['id']?.toString() ?? '').trim(),
      displayName: (json['displayName']?.toString() ?? 'Sell-Ox User').trim(),
      phoneVerified: phoneVerified,
      emailVerified: emailVerified,
      govtIdVerified: govtIdVerified,
      role: (json['role']?.toString() ?? 'USER').trim().toUpperCase(),
      preferredLang: preferredLang,
      preferredMode:
          (preferredMode != null && preferredMode.isNotEmpty) ? preferredMode : null,
      avatarUrl: json['avatarUrl']?.toString(),
      phoneMasked: json['phoneMasked']?.toString(),
      status: (json['status']?.toString() ?? 'ACTIVE').trim().toUpperCase(),
      isProSeller: json['isProSeller'] == true,
      quotas: AuthUserQuotas.fromJson(quotasMap),
    );
  }

  /// Extracts verified badge types from either `["PHONE", "EMAIL"]` (`/v1/auth/*`)
  /// or `[{ "type": "PHONE", "status": "VERIFIED" }]` (`/v1/me`).
  static Set<String> _extractVerifiedTypes(Object? rawVerifications) {
    final result = <String>{};
    if (rawVerifications is! List<Object?>) {
      return result;
    }
    for (final item in rawVerifications) {
      if (item is String && item.trim().isNotEmpty) {
        result.add(item.trim().toUpperCase());
      } else if (item is Map<Object?, Object?>) {
        final type = item['type']?.toString().trim().toUpperCase();
        final status = item['status']?.toString().trim().toUpperCase();
        if (type != null &&
            type.isNotEmpty &&
            (status == null || status == 'VERIFIED')) {
          result.add(type);
        }
      }
    }
    return result;
  }

  final String id;
  final String displayName;
  final bool phoneVerified;
  final bool emailVerified;
  final bool govtIdVerified;
  final String role;
  final String preferredLang;
  final String? preferredMode;
  final String? avatarUrl;
  final String? phoneMasked;
  final String status;
  final bool isProSeller;
  final AuthUserQuotas quotas;

  /// Alias used by router guards (`07 §4.3`).
  bool get hasVerifiedPhone => phoneVerified;

  bool get isSuspendedStatus => status.toUpperCase() == 'SUSPENDED';

  AuthUserSummary copyWith({
    String? id,
    String? displayName,
    bool? phoneVerified,
    bool? emailVerified,
    bool? govtIdVerified,
    String? role,
    String? preferredLang,
    String? preferredMode,
    String? avatarUrl,
    String? phoneMasked,
    String? status,
    bool? isProSeller,
    AuthUserQuotas? quotas,
  }) {
    return AuthUserSummary(
      id: id ?? this.id,
      displayName: displayName ?? this.displayName,
      phoneVerified: phoneVerified ?? this.phoneVerified,
      emailVerified: emailVerified ?? this.emailVerified,
      govtIdVerified: govtIdVerified ?? this.govtIdVerified,
      role: role ?? this.role,
      preferredLang: preferredLang ?? this.preferredLang,
      preferredMode: preferredMode ?? this.preferredMode,
      avatarUrl: avatarUrl ?? this.avatarUrl,
      phoneMasked: phoneMasked ?? this.phoneMasked,
      status: status ?? this.status,
      isProSeller: isProSeller ?? this.isProSeller,
      quotas: quotas ?? this.quotas,
    );
  }

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'id': id,
      'displayName': displayName,
      'phoneVerified': phoneVerified,
      'emailVerified': emailVerified,
      'govtIdVerified': govtIdVerified,
      'role': role,
      'preferredLang': preferredLang,
      if (preferredMode != null) 'preferredMode': preferredMode,
      if (avatarUrl != null) 'avatarUrl': avatarUrl,
      if (phoneMasked != null) 'phoneMasked': phoneMasked,
      'status': status,
      'isProSeller': isProSeller,
      'quotas': quotas.toJson(),
    };
  }

  @override
  bool operator ==(Object other) {
    return identical(this, other) ||
        (other is AuthUserSummary &&
            other.id == id &&
            other.displayName == displayName &&
            other.phoneVerified == phoneVerified &&
            other.emailVerified == emailVerified &&
            other.govtIdVerified == govtIdVerified &&
            other.role == role &&
            other.preferredLang == preferredLang &&
            other.preferredMode == preferredMode &&
            other.avatarUrl == avatarUrl &&
            other.phoneMasked == phoneMasked &&
            other.status == status &&
            other.isProSeller == isProSeller &&
            other.quotas == quotas);
  }

  @override
  int get hashCode => Object.hash(
        id,
        displayName,
        phoneVerified,
        emailVerified,
        govtIdVerified,
        role,
        preferredLang,
        preferredMode,
        avatarUrl,
        phoneMasked,
        status,
        isProSeller,
        quotas,
      );
}

/// Sealed session lifecycle union driving shell chrome and router guards (`07 §4.3`, `07 §5`).
@immutable
sealed class AuthState {
  const AuthState();

  bool get isBootstrapping => this is AuthBootstrapping;
  bool get isGuest => this is AuthGuest;
  bool get isAuthenticated => this is AuthAuthenticated;
  bool get isSuspended => this is AuthSuspended;

  AuthUserSummary? get userOrNull => switch (this) {
        AuthAuthenticated(:final user) => user,
        AuthSuspended(:final user) => user,
        _ => null,
      };
}

/// Initial cold-start state while [TokenVault] and `/v1/me` session restore completes.
final class AuthBootstrapping extends AuthState {
  const AuthBootstrapping();

  @override
  bool operator ==(Object other) => other is AuthBootstrapping;

  @override
  int get hashCode => (AuthBootstrapping).hashCode;
}

/// Alias matching `AuthRestoring` in `07 §4.3` route-guard snippets.
typedef AuthRestoring = AuthBootstrapping;

/// Unauthenticated visitor state (optional [expiredReason] if prior session ended).
final class AuthGuest extends AuthState {
  const AuthGuest({
    this.expiredReason,
  });

  final SessionExpiredReason? expiredReason;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AuthGuest && other.expiredReason == expiredReason);

  @override
  int get hashCode => Object.hash(AuthGuest, expiredReason);
}

/// Active signed-in user session.
final class AuthAuthenticated extends AuthState {
  const AuthAuthenticated({
    required this.user,
    this.isOfflineRestored = false,
  });

  final AuthUserSummary user;
  final bool isOfflineRestored;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AuthAuthenticated &&
          other.user == user &&
          other.isOfflineRestored == isOfflineRestored);

  @override
  int get hashCode => Object.hash(AuthAuthenticated, user, isOfflineRestored);
}

/// Locked state when `/v1/me` or `/v1/auth/refresh` reports a suspended account (`403`).
final class AuthSuspended extends AuthState {
  const AuthSuspended({
    this.user,
    this.reasonMessage,
  });

  final AuthUserSummary? user;
  final String? reasonMessage;

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AuthSuspended &&
          other.user == user &&
          other.reasonMessage == reasonMessage);

  @override
  int get hashCode => Object.hash(AuthSuspended, user, reasonMessage);
}
