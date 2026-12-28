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

/// Extended repository contract for tokenized Govt ID KYC and Dealer GST/RERA
/// verification flows. Kept as a separate interface so legacy test doubles
/// implementing [VerificationRepository] remain source-compatible.
abstract interface class KycDealerVerificationRepository {
  Future<GovtIdVerificationRecord?> fetchGovtIdStatus();

  Future<GovtIdVerificationRecord> initGovtIdVerification({
    required String documentType,
    required String redirectReturnUrl,
  });

  Future<VerificationEntry> submitDealerVerification({
    required String businessName,
    String? gstin,
    String? reraNumber,
  });
}

/// Concrete Dio implementation hitting `/v1/me/verifications` (with fallback to
/// `/v1/me`), `/v1/verification/phone/*`, `/v1/verification/email/*`,
/// `/v1/verification/govt-id/*`, and `/v1/verification/dealer/*`.
class DioVerificationRepository
    implements VerificationRepository, KycDealerVerificationRepository {
  const DioVerificationRepository(this._dio);

  final Dio _dio;

  static final RegExp _gstinRegex = RegExp(
    r'^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$',
  );

  @override
  Future<List<VerificationEntry>> fetchVerifications() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.meVerifications);
      return parseEntriesFromVerificationsPayload(response.data);
    } on DioException catch (primaryError) {
      final statusCode = primaryError.response?.statusCode;
      if (statusCode == 401 || statusCode == 403) {
        throw AppFailure.fromDioException(primaryError);
      }
      try {
        final fallbackResponse = await _dio.get<Object?>(Endpoints.me);
        return parseEntriesFromMePayload(_asMap(fallbackResponse.data));
      } on DioException catch (fallbackError) {
        throw AppFailure.fromDioException(fallbackError);
      }
    }
  }

  /// Parses `GET /v1/me/verifications` (`{ data: [...] }`) or falls back to
  /// [parseEntriesFromMePayload] when the envelope wraps a `/v1/me` object.
  static List<VerificationEntry> parseEntriesFromVerificationsPayload(
    Object? rawPayload,
  ) {
    List<Object?>? records;
    if (rawPayload is List<Object?>) {
      records = rawPayload;
    } else if (rawPayload is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(rawPayload);
      final data = map['data'];
      if (data is List<Object?>) {
        records = data;
      } else if (data is Map<Object?, Object?>) {
        return parseEntriesFromMePayload(map);
      } else if (map['verifications'] is List<Object?>) {
        return parseEntriesFromMePayload(map);
      }
    }

    if (records == null) {
      return parseEntriesFromMePayload(_asMap(rawPayload));
    }

    final byKind = <VerificationKind, VerificationEntry>{};
    for (final item in records) {
      final entry = _parseRecordItem(item, markPhase3ComingSoon: false);
      if (entry != null) {
        byKind.putIfAbsent(entry.kind, () => entry);
      }
    }

    byKind.putIfAbsent(
      VerificationKind.phone,
      () => const VerificationEntry(kind: VerificationKind.phone),
    );
    byKind.putIfAbsent(
      VerificationKind.email,
      () => const VerificationEntry(kind: VerificationKind.email),
    );
    byKind.putIfAbsent(
      VerificationKind.govtId,
      () => const VerificationEntry(kind: VerificationKind.govtId),
    );
    byKind.putIfAbsent(
      VerificationKind.dealerGst,
      () => const VerificationEntry(kind: VerificationKind.dealerGst),
    );

    return <VerificationEntry>[
      byKind[VerificationKind.phone]!,
      byKind[VerificationKind.email]!,
      byKind[VerificationKind.govtId]!,
      byKind[VerificationKind.dealerGst]!,
    ];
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
        final entry = _parseRecordItem(item, markPhase3ComingSoon: true);
        if (entry != null) {
          byKind.putIfAbsent(entry.kind, () => entry);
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
        expiresAt: curr.expiresAt,
        metadata: curr.metadata,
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

  static VerificationEntry? _parseRecordItem(
    Object? item, {
    required bool markPhase3ComingSoon,
  }) {
    if (item is String) {
      final kind = VerificationKind.fromWire(item);
      if (kind == null) return null;
      return VerificationEntry(
        kind: kind,
        status: VerificationItemStatus.verified,
        isPhase3ComingSoon: markPhase3ComingSoon &&
            (kind == VerificationKind.govtId ||
                kind == VerificationKind.dealerGst),
      );
    }
    if (item is Map<Object?, Object?>) {
      final m = Map<String, Object?>.from(item);
      final kind = VerificationKind.fromWire(m['type']?.toString());
      if (kind == null) return null;
      final rawVerifiedAt = m['verifiedAt']?.toString();
      final rawExpiresAt = m['expiresAt']?.toString();
      final rawMetadata = m['metadata'];
      return VerificationEntry(
        kind: kind,
        status: VerificationItemStatus.fromWire(m['status']?.toString()),
        maskedValue: (m['maskedTarget'] ??
                m['maskedValue'] ??
                m['valueMasked'] ??
                m['target'])
            ?.toString(),
        rejectionReason:
            (m['rejectedReason'] ?? m['rejectionReason'] ?? m['reason'])
                ?.toString(),
        verifiedAt: rawVerifiedAt != null
            ? DateTime.tryParse(rawVerifiedAt)?.toUtc()
            : null,
        expiresAt: rawExpiresAt != null
            ? DateTime.tryParse(rawExpiresAt)?.toUtc()
            : null,
        metadata: rawMetadata is Map<Object?, Object?>
            ? Map<String, Object?>.from(rawMetadata)
            : null,
        isPhase3ComingSoon: markPhase3ComingSoon &&
            (kind == VerificationKind.govtId ||
                kind == VerificationKind.dealerGst),
      );
    }
    return null;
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
        Endpoints.verificationPhoneRequest,
        data: <String, Object?>{
          'phone': normalized,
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
        Endpoints.verificationPhoneVerify,
        data: <String, Object?>{
          'challengeId': challengeId,
          'otp': trimmedCode,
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

  @override
  Future<GovtIdVerificationRecord?> fetchGovtIdStatus() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.verificationGovtIdStatus);
      return _parseGovtIdRecord(_asMap(response.data));
    } on DioException catch (e) {
      if (e.response?.statusCode == 404) {
        return null;
      }
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<GovtIdVerificationRecord> initGovtIdVerification({
    required String documentType,
    required String redirectReturnUrl,
  }) async {
    try {
      final response = await _dio.post<Object?>(
        Endpoints.verificationGovtId,
        data: <String, Object?>{
          'documentType': documentType,
          'consentGranted': true,
          'redirectReturnUrl': redirectReturnUrl,
        },
      );
      return _parseGovtIdRecord(
        _asMap(response.data),
        fallbackDocumentType: documentType,
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<VerificationEntry> submitDealerVerification({
    required String businessName,
    String? gstin,
    String? reraNumber,
  }) async {
    final trimmedBusinessName = businessName.trim();
    if (trimmedBusinessName.isEmpty) {
      throw const ValidationFailure(
        message: 'Enter your registered business name.',
      );
    }
    final trimmedGstin = gstin?.trim().toUpperCase();
    final normalizedGstin =
        (trimmedGstin != null && trimmedGstin.isNotEmpty) ? trimmedGstin : null;
    if (normalizedGstin != null && !_gstinRegex.hasMatch(normalizedGstin)) {
      throw const ValidationFailure(
        message: 'Enter a valid 15-character GSTIN (e.g. 22AAAAA0000A1Z5).',
      );
    }
    final trimmedRera = reraNumber?.trim();
    final normalizedRera =
        (trimmedRera != null && trimmedRera.isNotEmpty) ? trimmedRera : null;

    final payload = <String, Object?>{
      'businessName': trimmedBusinessName,
      if (normalizedGstin != null) 'gstin': normalizedGstin,
      if (normalizedRera != null) 'reraNumber': normalizedRera,
    };

    try {
      final response = await _dio.post<Object?>(
        Endpoints.verificationDealerSubmit,
        data: payload,
      );
      final map = _unwrapDataMap(_asMap(response.data));
      final rawVerifiedAt = map['verifiedAt']?.toString();
      final rawExpiresAt = map['expiresAt']?.toString();
      final rawMetadata = map['metadata'];
      final parsedStatus = VerificationItemStatus.fromWire(
        map['status']?.toString(),
      );
      return VerificationEntry(
        kind: VerificationKind.dealerGst,
        status: parsedStatus == VerificationItemStatus.unverified
            ? VerificationItemStatus.pending
            : parsedStatus,
        maskedValue: (map['maskedTarget'] ??
                map['maskedValue'] ??
                map['valueMasked'] ??
                normalizedGstin ??
                trimmedBusinessName)
            .toString(),
        rejectionReason:
            (map['rejectedReason'] ?? map['rejectionReason'] ?? map['reason'])
                ?.toString(),
        verifiedAt: rawVerifiedAt != null
            ? DateTime.tryParse(rawVerifiedAt)?.toUtc()
            : null,
        expiresAt: rawExpiresAt != null
            ? DateTime.tryParse(rawExpiresAt)?.toUtc()
            : null,
        metadata: rawMetadata is Map<Object?, Object?>
            ? Map<String, Object?>.from(rawMetadata)
            : <String, Object?>{
                'businessName': trimmedBusinessName,
                if (normalizedGstin != null) 'gstin': normalizedGstin,
                if (normalizedRera != null) 'reraNumber': normalizedRera,
              },
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  static GovtIdVerificationRecord _parseGovtIdRecord(
    Map<String, Object?> rawJson, {
    String fallbackDocumentType = 'DIGILOCKER',
  }) {
    final map = _unwrapDataMap(rawJson);
    final rawVerifiedAt = map['verifiedAt']?.toString();
    final rawExpiresAt = map['expiresAt']?.toString();
    final rawSessionUrl = map['providerSessionUrl']?.toString().trim();
    final parsedStatus = VerificationItemStatus.fromWire(
      map['status']?.toString(),
    );
    return GovtIdVerificationRecord(
      verificationId: (map['verificationId'] ?? map['id'] ?? '').toString().trim(),
      documentType:
          (map['documentType']?.toString().trim().isNotEmpty ?? false)
              ? map['documentType'].toString().trim()
              : fallbackDocumentType,
      status: parsedStatus,
      providerRef: (map['providerRef'] ?? '').toString().trim(),
      maskedTarget: (map['maskedTarget'] ?? map['maskedValue'])?.toString(),
      providerSessionUrl:
          (rawSessionUrl != null && rawSessionUrl.isNotEmpty)
              ? rawSessionUrl
              : null,
      verifiedAt: rawVerifiedAt != null
          ? DateTime.tryParse(rawVerifiedAt)?.toUtc()
          : null,
      rejectedReason:
          (map['rejectedReason'] ?? map['rejectionReason'] ?? map['reason'])
              ?.toString(),
      expiresAt: rawExpiresAt != null
          ? DateTime.tryParse(rawExpiresAt)?.toUtc()
          : null,
    );
  }

  static Map<String, Object?> _unwrapDataMap(Map<String, Object?> rawJson) {
    final data = rawJson['data'];
    if (data is Map<Object?, Object?>) {
      return Map<String, Object?>.from(data);
    }
    return rawJson;
  }

  static Map<String, Object?> _asMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      return Map<String, Object?>.from(raw);
    }
    return const <String, Object?>{};
  }
}
