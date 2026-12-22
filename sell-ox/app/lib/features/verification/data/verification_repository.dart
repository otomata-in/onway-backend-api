import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';

/// Abstract repository contract for `/me/verification` (`09 §10.5`).
abstract interface class VerificationRepository {
  Future<List<VerificationEntry>> fetchVerifications();

  Future<VerificationOtpChallenge> requestPhoneLinkOtp({
    required String phoneE164,
  });

  Future<void> verifyPhoneLinkOtp({
    required String challengeId,
    required String code,
  });

  Future<VerificationOtpChallenge> requestEmailOtp({
    required String email,
  });

  Future<void> verifyEmailOtp({
    required String challengeId,
    required String code,
  });
}

/// Concrete Dio implementation hitting `/v1/me`, `/v1/auth/otp/*`, and
/// `/v1/verification/email/*`.
class DioVerificationRepository implements VerificationRepository {
  const DioVerificationRepository(this._dio);

  final Dio _dio;

  @override
  Future<List<VerificationEntry>> fetchVerifications() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.me);
      return parseEntriesFromMePayload(_asMap(response.data));
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  static List<VerificationEntry> parseEntriesFromMePayload(
    Map<String, Object?> rawJson,
  ) {
    final json = rawJson['data'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawJson['data']! as Map<Object?, Object?>)
        : rawJson;

    final byKind = <VerificationKind, VerificationEntry>{};
    final rawVerifications = json['verifications'];
    if (rawVerifications is List<Object?>) {
      for (final item in rawVerifications) {
        if (item is String) {
          final kind = VerificationKind.fromWire(item);
          if (kind != null) {
            byKind[kind] = VerificationEntry(
              kind: kind,
              status: VerificationItemStatus.verified,
              isPhase3ComingSoon: kind == VerificationKind.govtId ||
                  kind == VerificationKind.dealerGst,
            );
          }
        } else if (item is Map<Object?, Object?>) {
          final m = Map<String, Object?>.from(item);
          final kind = VerificationKind.fromWire(m['type']?.toString());
          if (kind == null) continue;
          final rawVerifiedAt = m['verifiedAt']?.toString();
          byKind[kind] = VerificationEntry(
            kind: kind,
            status: VerificationItemStatus.fromWire(m['status']?.toString()),
            maskedValue:
                (m['maskedValue'] ?? m['valueMasked'] ?? m['target'])?.toString(),
            rejectionReason:
                (m['rejectionReason'] ?? m['reason'])?.toString(),
            verifiedAt: rawVerifiedAt != null
                ? DateTime.tryParse(rawVerifiedAt)?.toUtc()
                : null,
            isPhase3ComingSoon: kind == VerificationKind.govtId ||
                kind == VerificationKind.dealerGst,
          );
        }
      }
    }

    // Fallback booleans from top-level /v1/me projection.
    final phoneMasked = json['phoneMasked']?.toString();
    final emailMasked = (json['emailMasked'] ?? json['email'])?.toString();
    if (!byKind.containsKey(VerificationKind.phone)) {
      byKind[VerificationKind.phone] = VerificationEntry(
        kind: VerificationKind.phone,
        status: json['phoneVerified'] == true
            ? VerificationItemStatus.verified
            : VerificationItemStatus.unverified,
        maskedValue: phoneMasked,
      );
    } else if (byKind[VerificationKind.phone]!.maskedValue == null &&
        phoneMasked != null) {
      final curr = byKind[VerificationKind.phone]!;
      byKind[VerificationKind.phone] = VerificationEntry(
        kind: curr.kind,
        status: curr.status,
        maskedValue: phoneMasked,
        rejectionReason: curr.rejectionReason,
        verifiedAt: curr.verifiedAt,
      );
    }

    if (!byKind.containsKey(VerificationKind.email)) {
      byKind[VerificationKind.email] = VerificationEntry(
        kind: VerificationKind.email,
        status: json['emailVerified'] == true
            ? VerificationItemStatus.verified
            : VerificationItemStatus.unverified,
        maskedValue: emailMasked,
      );
    }

    byKind.putIfAbsent(
      VerificationKind.govtId,
      () => VerificationEntry(
        kind: VerificationKind.govtId,
        status: json['govtIdVerified'] == true
            ? VerificationItemStatus.verified
            : VerificationItemStatus.unverified,
        isPhase3ComingSoon: true,
      ),
    );

    byKind.putIfAbsent(
      VerificationKind.dealerGst,
      () => const VerificationEntry(
        kind: VerificationKind.dealerGst,
        status: VerificationItemStatus.unverified,
        isPhase3ComingSoon: true,
      ),
    );

    return <VerificationEntry>[
      byKind[VerificationKind.phone]!,
      byKind[VerificationKind.email]!,
      byKind[VerificationKind.govtId]!,
      byKind[VerificationKind.dealerGst]!,
    ];
  }

  @override
  Future<VerificationOtpChallenge> requestPhoneLinkOtp({
    required String phoneE164,
  }) async {
    final normalized = phoneE164.trim();
    if (!RegExp(r'^\+91[6-9]\d{9}$').hasMatch(normalized)) {
      throw const ValidationFailure(
        message: 'Enter a valid +91 10-digit Indian mobile number.',
      );
    }
    try {
      final response = await _dio.post<Object?>(
        Endpoints.authOtpRequest,
        data: <String, Object?>{
          'phone': normalized,
          'purpose': 'PHONE_CHANGE',
        },
      );
      return VerificationOtpChallenge.fromJson(
        _asMap(response.data),
        fallbackTarget: normalized,
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<void> verifyPhoneLinkOtp({
    required String challengeId,
    required String code,
  }) async {
    final trimmedCode = code.trim();
    if (!RegExp(r'^\d{6}$').hasMatch(trimmedCode)) {
      throw const ValidationFailure(
        message: 'Enter the 6-digit OTP code.',
      );
    }
    try {
      await _dio.post<Object?>(
        Endpoints.authOtpVerify,
        data: <String, Object?>{
          'challengeId': challengeId,
          'code': trimmedCode,
        },
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<VerificationOtpChallenge> requestEmailOtp({
    required String email,
  }) async {
    final trimmedEmail = email.trim().toLowerCase();
    if (!RegExp(r'^[^@\s]+@[^@\s]+\.[^@\s]+$').hasMatch(trimmedEmail)) {
      throw const ValidationFailure(
        message: 'Enter a valid email address.',
      );
    }
    try {
      final response = await _dio.post<Object?>(
        Endpoints.verificationEmailRequest,
        data: <String, Object?>{
          'email': trimmedEmail,
        },
      );
      return VerificationOtpChallenge.fromJson(
        _asMap(response.data),
        fallbackTarget: trimmedEmail,
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<void> verifyEmailOtp({
    required String challengeId,
    required String code,
  }) async {
    final trimmedCode = code.trim();
    if (!RegExp(r'^\d{6}$').hasMatch(trimmedCode)) {
      throw const ValidationFailure(
        message: 'Enter the 6-digit email verification code.',
      );
    }
    try {
      await _dio.post<Object?>(
        Endpoints.verificationEmailVerify,
        data: <String, Object?>{
          'challengeId': challengeId,
          'code': trimmedCode,
        },
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  static Map<String, Object?> _asMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      return Map<String, Object?>.from(raw);
    }
    return const <String, Object?>{};
  }
}
