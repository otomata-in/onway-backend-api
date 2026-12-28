/// Pure Dart domain models for **Verification Centre** (`/me/verification`, `09 §10`).
///
/// Strictly free of `flutter/material.dart`, `Dio`, and `data/` imports (`07 §2.1`).
library;

enum VerificationKind {
  phone('PHONE'),
  email('EMAIL'),
  govtId('GOVT_ID'),
  dealerGst('DEALER_GST');

  const VerificationKind(this.wireValue);

  final String wireValue;

  static VerificationKind? fromWire(String? raw) {
    if (raw == null) return null;
    final upper = raw.trim().toUpperCase();
    for (final kind in VerificationKind.values) {
      if (kind.wireValue == upper) return kind;
    }
    return null;
  }
}

enum VerificationItemStatus {
  unverified('UNVERIFIED'),
  pending('PENDING'),
  verified('VERIFIED'),
  rejected('REJECTED');

  const VerificationItemStatus(this.wireValue);

  final String wireValue;

  static VerificationItemStatus fromWire(String? raw) {
    if (raw == null) return VerificationItemStatus.unverified;
    return switch (raw.trim().toUpperCase()) {
      'VERIFIED' => VerificationItemStatus.verified,
      'PENDING' => VerificationItemStatus.pending,
      'REJECTED' => VerificationItemStatus.rejected,
      _ => VerificationItemStatus.unverified,
    };
  }
}

class VerificationEntry {
  const VerificationEntry({
    required this.kind,
    this.status = VerificationItemStatus.unverified,
    this.maskedValue,
    this.rejectionReason,
    this.verifiedAt,
    this.expiresAt,
    this.metadata,
    this.isPhase3ComingSoon = false,
  });

  final VerificationKind kind;
  final VerificationItemStatus status;
  final String? maskedValue;
  final String? rejectionReason;
  final DateTime? verifiedAt;
  final DateTime? expiresAt;
  final Map<String, Object?>? metadata;
  final bool isPhase3ComingSoon;

  bool get isVerified => status == VerificationItemStatus.verified;
}

class GovtIdVerificationRecord {
  const GovtIdVerificationRecord({
    required this.verificationId,
    required this.status,
    required this.providerRef,
    this.documentType = 'DIGILOCKER',
    this.maskedTarget,
    this.providerSessionUrl,
    this.verifiedAt,
    this.rejectedReason,
    this.expiresAt,
  });

  final String verificationId;
  final String documentType;
  final VerificationItemStatus status;
  final String providerRef;
  final String? maskedTarget;
  final String? providerSessionUrl;
  final DateTime? verifiedAt;
  final String? rejectedReason;
  final DateTime? expiresAt;

  bool get isVerified => status == VerificationItemStatus.verified;
  bool get isPending => status == VerificationItemStatus.pending;
  bool get isRejected => status == VerificationItemStatus.rejected;
}

class VerificationOtpChallenge {
  const VerificationOtpChallenge({
    required this.challengeId,
    required this.maskedTarget,
    this.expiresAt,
    this.resendAfterSec = 60,
  });

  factory VerificationOtpChallenge.fromJson(
    Map<String, Object?> rawJson, {
    required String fallbackTarget,
  }) {
    final json = rawJson['data'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawJson['data']! as Map<Object?, Object?>)
        : rawJson;
    final rawResend = json['resendAfterSec'] ?? json['resendAfterSeconds'];
    final resend = rawResend is num ? rawResend.toInt() : 60;
    final rawExpires = json['expiresAt']?.toString();
    return VerificationOtpChallenge(
      challengeId: (json['challengeId']?.toString() ?? '').trim(),
      maskedTarget: (json['maskedEmail'] ??
              json['maskedPhone'] ??
              json['maskedTarget'] ??
              fallbackTarget)
          .toString()
          .trim(),
      expiresAt: rawExpires != null ? DateTime.tryParse(rawExpires)?.toUtc() : null,
      resendAfterSec: resend.clamp(0, 600),
    );
  }

  final String challengeId;
  final String maskedTarget;
  final DateTime? expiresAt;
  final int resendAfterSec;
}

class VerificationState {
  const VerificationState({
    this.isLoading = false,
    this.isBusy = false,
    this.isLaunchingGovtId = false,
    this.entries = const <VerificationEntry>[],
    this.activeEmailChallenge,
    this.activePhoneChallenge,
    this.govtIdStatus,
    this.errorMessage,
    this.sheetErrorMessage,
    this.successMessage,
    this.remainingAttempts,
  });

  final bool isLoading;
  final bool isBusy;
  final bool isLaunchingGovtId;
  final List<VerificationEntry> entries;
  final VerificationOtpChallenge? activeEmailChallenge;
  final VerificationOtpChallenge? activePhoneChallenge;
  final GovtIdVerificationRecord? govtIdStatus;
  final String? errorMessage;
  final String? sheetErrorMessage;
  final String? successMessage;
  final int? remainingAttempts;

  VerificationEntry entryFor(VerificationKind kind) {
    for (final e in entries) {
      if (e.kind == kind) return e;
    }
    return VerificationEntry(
      kind: kind,
      isPhase3ComingSoon:
          kind == VerificationKind.govtId || kind == VerificationKind.dealerGst,
    );
  }

  bool get hasVerifiedPhone => entryFor(VerificationKind.phone).isVerified;
  bool get hasVerifiedEmail => entryFor(VerificationKind.email).isVerified;
  bool get hasVerifiedGovtId =>
      entryFor(VerificationKind.govtId).isVerified ||
      (govtIdStatus?.isVerified ?? false);

  /// Trust score formula matching `09 §10.3` (base 50 + 5 Email + 20 Govt ID).
  int get trustScore {
    var score = hasVerifiedPhone ? 50 : 20;
    if (hasVerifiedEmail) score += 5;
    if (hasVerifiedGovtId) score += 20;
    return score.clamp(0, 100);
  }

  VerificationState copyWith({
    bool? isLoading,
    bool? isBusy,
    bool? isLaunchingGovtId,
    List<VerificationEntry>? entries,
    Object? activeEmailChallenge = _sentinel,
    Object? activePhoneChallenge = _sentinel,
    Object? govtIdStatus = _sentinel,
    Object? errorMessage = _sentinel,
    Object? sheetErrorMessage = _sentinel,
    Object? successMessage = _sentinel,
    Object? remainingAttempts = _sentinel,
  }) {
    return VerificationState(
      isLoading: isLoading ?? this.isLoading,
      isBusy: isBusy ?? this.isBusy,
      isLaunchingGovtId: isLaunchingGovtId ?? this.isLaunchingGovtId,
      entries: entries ?? this.entries,
      activeEmailChallenge: identical(activeEmailChallenge, _sentinel)
          ? this.activeEmailChallenge
          : activeEmailChallenge as VerificationOtpChallenge?,
      activePhoneChallenge: identical(activePhoneChallenge, _sentinel)
          ? this.activePhoneChallenge
          : activePhoneChallenge as VerificationOtpChallenge?,
      govtIdStatus: identical(govtIdStatus, _sentinel)
          ? this.govtIdStatus
          : govtIdStatus as GovtIdVerificationRecord?,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
      sheetErrorMessage: identical(sheetErrorMessage, _sentinel)
          ? this.sheetErrorMessage
          : sheetErrorMessage as String?,
      successMessage: identical(successMessage, _sentinel)
          ? this.successMessage
          : successMessage as String?,
      remainingAttempts: identical(remainingAttempts, _sentinel)
          ? this.remainingAttempts
          : remainingAttempts as int?,
    );
  }
}

const Object _sentinel = Object();
