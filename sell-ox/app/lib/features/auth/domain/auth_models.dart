import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/auth/auth_state.dart';

/// Parsed response from `POST /v1/auth/otp/request` (`04 §2.2`, `08 §3.4`).
@immutable
class OtpChallengeResponse {
  const OtpChallengeResponse({
    required this.challengeId,
    required this.expiresAt,
    required this.resendAfterSec,
    required this.maskedPhone,
  });

  factory OtpChallengeResponse.fromJson(Map<String, Object?> rawJson) {
    Map<String, Object?> json = rawJson;
    final dataNode = rawJson['data'];
    if (dataNode is Map<Object?, Object?>) {
      json = Map<String, Object?>.from(dataNode);
    }

    final challengeId = (json['challengeId']?.toString() ?? '').trim();
    if (challengeId.isEmpty) {
      throw const FormatException(
        'OTP request response missing non-empty challengeId.',
      );
    }

    final rawExpiry = json['expiresAt']?.toString();
    final expiresAt = (rawExpiry != null && rawExpiry.isNotEmpty)
        ? (DateTime.tryParse(rawExpiry)?.toUtc() ??
            DateTime.now().toUtc().add(const Duration(minutes: 5)))
        : DateTime.now().toUtc().add(const Duration(minutes: 5));

    final rawResend = json['resendAfterSec'];
    final resendAfterSec = rawResend is num
        ? rawResend.toInt().clamp(0, 600)
        : (int.tryParse(rawResend?.toString() ?? '')?.clamp(0, 600) ?? 60);

    final maskedPhone = (json['maskedPhone']?.toString() ?? '').trim();

    return OtpChallengeResponse(
      challengeId: challengeId,
      expiresAt: expiresAt,
      resendAfterSec: resendAfterSec,
      maskedPhone: maskedPhone,
    );
  }

  final String challengeId;
  final DateTime expiresAt;
  final int resendAfterSec;
  final String maskedPhone;
}

/// Parsed response from `POST /v1/auth/otp/verify` or `POST /v1/auth/google`.
@immutable
class AuthVerifyResult {
  const AuthVerifyResult({
    required this.tokens,
    required this.user,
    this.isNewUser = false,
  });

  factory AuthVerifyResult.fromJson(Map<String, Object?> rawJson) {
    Map<String, Object?> data = rawJson;
    final dataNode = rawJson['data'];
    if (dataNode is Map<Object?, Object?>) {
      data = Map<String, Object?>.from(dataNode);
    }

    final tokens = AuthTokens.fromJson(rawJson);
    final user = AuthUserSummary.fromJson(rawJson);
    final isNewUser = data['isNewUser'] == true;

    return AuthVerifyResult(
      tokens: tokens,
      user: user,
      isNewUser: isNewUser,
    );
  }

  final AuthTokens tokens;
  final AuthUserSummary user;
  final bool isNewUser;
}

/// Injectable abstraction for Google Sign-In so `google_sign_in` plugin wiring
/// stays cleanly behind a testable boundary (`P0-APP-06`).
abstract interface class GoogleSignInService {
  /// Returns a Google `idToken`, or `null` if the user cancelled the picker.
  Future<String?> requestIdToken();
}

/// Thrown by the default [StubGoogleSignInService] when the native
/// `google_sign_in` plugin is not yet added to `pubspec.yaml`.
class GoogleSignInUnavailableException implements Exception {
  const GoogleSignInUnavailableException([
    this.message = 'Google Sign-In is not configured on this build.',
  ]);

  final String message;

  @override
  String toString() => message;
}

/// Utility helpers for E.164 phone normalization and validation (`08 §3.4`).
abstract final class PhoneNumberUtils {
  static final RegExp _e164Regex = RegExp(r'^\+[1-9]\d{7,14}$');
  static final RegExp _nonDigitsRegex = RegExp(r'\D');

  /// Strips whitespace/punctuation and prepends [dialCode] (default `+91`).
  static String normalizeToE164(
    String rawInput, {
    String dialCode = '+91',
  }) {
    final trimmed = rawInput.trim();
    if (trimmed.startsWith('+')) {
      final digits = trimmed.substring(1).replaceAll(_nonDigitsRegex, '');
      return '+$digits';
    }
    final digits = trimmed.replaceAll(_nonDigitsRegex, '');
    final codeDigits = dialCode.replaceAll(_nonDigitsRegex, '');
    if (digits.isEmpty) {
      return '';
    }
    return '+$codeDigits$digits';
  }

  /// Validates that [e164Phone] conforms to `^\+[1-9]\d{7,14}$`.
  static bool isValidE164(String e164Phone) => _e164Regex.hasMatch(e164Phone);
}
