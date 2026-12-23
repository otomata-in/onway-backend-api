import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/referral/pending_referral_provider.dart';
import 'package:sellox/features/auth/data/auth_repository.dart';
import 'package:sellox/features/auth/domain/auth_models.dart';

/// Injectable [AuthRepository] provider.
final authRepositoryProvider = Provider<AuthRepository>((ref) {
  return DioAuthRepository(ref.watch(apiDioProvider));
});

/// Injectable [GoogleSignInService] provider (override in tests or once
/// `google_sign_in` plugin is added to `pubspec.yaml`).
final googleSignInServiceProvider = Provider<GoogleSignInService>((ref) {
  return const StubGoogleSignInService();
});

/// UI state for `/login` and `/login/otp` (`08 §3.4–3.6`).
@immutable
class AuthFlowState {
  const AuthFlowState({
    this.isRequestingOtp = false,
    this.isVerifyingOtp = false,
    this.isSigningInWithGoogle = false,
    this.errorFailure,
    this.googleUnavailable = false,
    this.lastChallenge,
    this.lastPhoneE164,
    this.remainingAttempts,
    this.otpExpired = false,
    this.otpLocked = false,
    this.rateLimitSeconds,
  });

  final bool isRequestingOtp;
  final bool isVerifyingOtp;
  final bool isSigningInWithGoogle;
  final AppFailure? errorFailure;
  final bool googleUnavailable;
  final OtpChallengeResponse? lastChallenge;
  final String? lastPhoneE164;
  final int? remainingAttempts;
  final bool otpExpired;
  final bool otpLocked;
  final int? rateLimitSeconds;

  bool get isBusy => isRequestingOtp || isVerifyingOtp || isSigningInWithGoogle;

  AuthFlowState copyWith({
    bool? isRequestingOtp,
    bool? isVerifyingOtp,
    bool? isSigningInWithGoogle,
    AppFailure? errorFailure,
    bool clearError = false,
    bool? googleUnavailable,
    OtpChallengeResponse? lastChallenge,
    String? lastPhoneE164,
    int? remainingAttempts,
    bool clearRemainingAttempts = false,
    bool? otpExpired,
    bool? otpLocked,
    int? rateLimitSeconds,
    bool clearRateLimit = false,
  }) {
    return AuthFlowState(
      isRequestingOtp: isRequestingOtp ?? this.isRequestingOtp,
      isVerifyingOtp: isVerifyingOtp ?? this.isVerifyingOtp,
      isSigningInWithGoogle:
          isSigningInWithGoogle ?? this.isSigningInWithGoogle,
      errorFailure: clearError ? null : (errorFailure ?? this.errorFailure),
      googleUnavailable: googleUnavailable ?? this.googleUnavailable,
      lastChallenge: lastChallenge ?? this.lastChallenge,
      lastPhoneE164: lastPhoneE164 ?? this.lastPhoneE164,
      remainingAttempts: clearRemainingAttempts
          ? null
          : (remainingAttempts ?? this.remainingAttempts),
      otpExpired: otpExpired ?? this.otpExpired,
      otpLocked: otpLocked ?? this.otpLocked,
      rateLimitSeconds:
          clearRateLimit ? null : (rateLimitSeconds ?? this.rateLimitSeconds),
    );
  }
}

/// Manages Phone OTP request/verify/resend and Google Sign-In flows (`08 §3.4`).
class AuthFlowController extends Notifier<AuthFlowState> {
  CancelToken? _activeCancelToken;
  bool _disposed = false;

  @override
  AuthFlowState build() {
    _disposed = false;
    ref.onDispose(() {
      _disposed = true;
      _activeCancelToken?.cancel('AuthFlowController disposed');
    });
    return const AuthFlowState();
  }

  void clearError() {
    if (!state.googleUnavailable && state.errorFailure == null) {
      return;
    }
    state = state.copyWith(clearError: true, googleUnavailable: false);
  }

  CancelToken _nextCancelToken() {
    _activeCancelToken?.cancel('Superseded auth request');
    final token = CancelToken();
    _activeCancelToken = token;
    return token;
  }

  /// Sends `POST /v1/auth/otp/request` for [phoneE164].
  Future<OtpChallengeResponse?> requestOtp({
    required String phoneE164,
    String purpose = 'LOGIN',
  }) async {
    if (state.isBusy) {
      return null;
    }
    state = state.copyWith(
      isRequestingOtp: true,
      clearError: true,
      googleUnavailable: false,
      otpExpired: false,
      otpLocked: false,
      clearRemainingAttempts: true,
      clearRateLimit: true,
    );

    try {
      final challenge = await ref.read(authRepositoryProvider).requestOtp(
            phone: phoneE164,
            purpose: purpose,
            cancelToken: _nextCancelToken(),
          );
      if (_disposed) {
        return null;
      }
      state = state.copyWith(
        isRequestingOtp: false,
        lastChallenge: challenge,
        lastPhoneE164: phoneE164,
        otpExpired: false,
        otpLocked: false,
        clearRemainingAttempts: true,
      );
      return challenge;
    } on AppFailure catch (failure) {
      if (_disposed || failure is CancelledFailure) {
        return null;
      }
      state = state.copyWith(
        isRequestingOtp: false,
        errorFailure: failure,
        rateLimitSeconds: failure.retryAfterSeconds,
      );
      return null;
    } on FormatException catch (err) {
      if (_disposed) {
        return null;
      }
      state = state.copyWith(
        isRequestingOtp: false,
        errorFailure: ServerFailure(
          errorCode: ApiErrorCode.unknown,
          message: err.message,
        ),
      );
      return null;
    }
  }

  /// Sends `POST /v1/auth/otp/verify` with `{ challengeId, otp, deviceName }`.
  Future<AuthVerifyResult?> verifyOtp({
    required String challengeId,
    required String otp,
    String? deviceName,
  }) async {
    if (state.isBusy) {
      return null;
    }
    state = state.copyWith(
      isVerifyingOtp: true,
      clearError: true,
      googleUnavailable: false,
    );

    try {
      final pendingReferral = ref.read(pendingReferralCodeProvider);
      final result = await ref.read(authRepositoryProvider).verifyOtp(
            challengeId: challengeId,
            otp: otp,
            deviceName: deviceName,
            referralCode: pendingReferral,
            cancelToken: _nextCancelToken(),
          );
      if (_disposed) {
        return null;
      }
      if (pendingReferral != null) {
        ref.read(pendingReferralCodeProvider.notifier).clear();
      }
      await ref.read(authStateProvider.notifier).setAuthenticatedSession(
            tokens: result.tokens,
            user: result.user,
          );
      if (result.isNewUser) {
        unawaited(_syncLocaleIfNewUser(result.user.preferredLang));
      }
      if (!_disposed) {
        state = state.copyWith(
          isVerifyingOtp: false,
          clearError: true,
          clearRemainingAttempts: true,
          clearRateLimit: true,
          otpExpired: false,
          otpLocked: false,
        );
      }
      return result;
    } on AppFailure catch (failure) {
      if (_disposed || failure is CancelledFailure) {
        return null;
      }
      if (failure is OtpFailure) {
        final remaining = _extractRemainingAttempts(failure);
        state = state.copyWith(
          isVerifyingOtp: false,
          errorFailure: failure,
          remainingAttempts: remaining,
          clearRemainingAttempts: remaining == null,
          otpExpired: failure.isExpired,
          otpLocked: failure.isTooManyAttempts,
          rateLimitSeconds: failure.retryAfterSeconds,
        );
        return null;
      }
      if (failure is RateLimitFailure) {
        state = state.copyWith(
          isVerifyingOtp: false,
          errorFailure: failure,
          otpLocked: true,
          rateLimitSeconds: failure.retryAfterSeconds,
        );
        return null;
      }
      state = state.copyWith(
        isVerifyingOtp: false,
        errorFailure: failure,
      );
      return null;
    } on FormatException catch (err) {
      if (_disposed) {
        return null;
      }
      state = state.copyWith(
        isVerifyingOtp: false,
        errorFailure: ServerFailure(
          errorCode: ApiErrorCode.unknown,
          message: err.message,
        ),
      );
      return null;
    }
  }

  /// Obtains a Google `idToken` via [googleSignInServiceProvider] and exchanges
  /// it via `POST /v1/auth/google`.
  Future<AuthVerifyResult?> signInWithGoogle({String? deviceName}) async {
    if (state.isBusy) {
      return null;
    }
    state = state.copyWith(
      isSigningInWithGoogle: true,
      clearError: true,
      googleUnavailable: false,
    );

    try {
      final idToken =
          await ref.read(googleSignInServiceProvider).requestIdToken();
      if (_disposed) {
        return null;
      }
      // User dismissed picker cleanly.
      if (idToken == null || idToken.isEmpty) {
        state = state.copyWith(isSigningInWithGoogle: false);
        return null;
      }

      final pendingReferral = ref.read(pendingReferralCodeProvider);
      final result = await ref.read(authRepositoryProvider).signInWithGoogle(
            idToken: idToken,
            deviceName: deviceName,
            referralCode: pendingReferral,
            cancelToken: _nextCancelToken(),
          );
      if (_disposed) {
        return null;
      }
      if (pendingReferral != null) {
        ref.read(pendingReferralCodeProvider.notifier).clear();
      }
      await ref.read(authStateProvider.notifier).setAuthenticatedSession(
            tokens: result.tokens,
            user: result.user,
          );
      if (result.isNewUser) {
        unawaited(_syncLocaleIfNewUser(result.user.preferredLang));
      }
      if (!_disposed) {
        state = state.copyWith(
          isSigningInWithGoogle: false,
          clearError: true,
        );
      }
      return result;
    } on GoogleSignInUnavailableException {
      if (_disposed) {
        return null;
      }
      state = state.copyWith(
        isSigningInWithGoogle: false,
        googleUnavailable: true,
      );
      return null;
    } on AppFailure catch (failure) {
      if (_disposed || failure is CancelledFailure) {
        return null;
      }
      state = state.copyWith(
        isSigningInWithGoogle: false,
        errorFailure: failure,
        rateLimitSeconds: failure.retryAfterSeconds,
      );
      return null;
    } on FormatException catch (err) {
      if (_disposed) {
        return null;
      }
      state = state.copyWith(
        isSigningInWithGoogle: false,
        errorFailure: ServerFailure(
          errorCode: ApiErrorCode.unknown,
          message: err.message,
        ),
      );
      return null;
    }
  }

  int? _extractRemainingAttempts(OtpFailure failure) {
    final msg = failure.message;
    final match = RegExp(r'(\d+)\s+attempt').firstMatch(msg);
    if (match != null) {
      return int.tryParse(match.group(1) ?? '');
    }
    for (final detail in failure.details) {
      if (detail.field == 'remainingAttempts') {
        final parsed = int.tryParse(detail.message ?? '');
        if (parsed != null) return parsed;
      }
    }
    return null;
  }

  Future<void> _syncLocaleIfNewUser(String serverLang) async {
    final localLang = ref.read(localeProvider).languageCode;
    if (localLang != serverLang && (localLang == 'en' || localLang == 'ml')) {
      try {
        await ref.read(apiDioProvider).patch<Object?>(
          Endpoints.me,
          data: <String, Object?>{'preferredLang': localLang},
        );
      } on Object {
        // Best-effort post-login preference sync.
      }
    }
  }
}

final authFlowControllerProvider =
    NotifierProvider<AuthFlowController, AuthFlowState>(
  AuthFlowController.new,
);
