import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/features/verification/data/verification_repository.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';

/// Overridable repository provider for tests.
final verificationRepositoryProvider = Provider<VerificationRepository>((ref) {
  return DioVerificationRepository(ref.watch(apiDioProvider));
});

/// Controller managing `/me/verification` status, Phone OTP link, Email OTP,
/// tokenized Govt ID KYC, and Dealer GST/RERA verification.
class VerificationController extends Notifier<VerificationState> {
  @override
  VerificationState build() => const VerificationState();

  VerificationRepository get _repo => ref.read(verificationRepositoryProvider);

  Future<void> loadVerifications() async {
    state = state.copyWith(isLoading: true, errorMessage: null);
    try {
      final entries = await _repo.fetchVerifications();
      state = state.copyWith(
        isLoading: false,
        entries: entries,
        errorMessage: null,
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.displayMessage,
      );
    } on Object catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.toString(),
      );
    }
  }

  Future<void> loadGovtIdStatus() async {
    final repo = _repo;
    if (repo is! KycDealerVerificationRepository) {
      return;
    }
    final kycRepo = repo as KycDealerVerificationRepository;
    try {
      final record = await kycRepo.fetchGovtIdStatus();
      final nextEntries = record == null
          ? state.entries
          : _upsertEntry(
              state.entries,
              VerificationEntry(
                kind: VerificationKind.govtId,
                status: record.status,
                maskedValue: record.maskedTarget,
                rejectionReason: record.rejectedReason,
                verifiedAt: record.verifiedAt,
                expiresAt: record.expiresAt,
              ),
            );
      state = state.copyWith(
        govtIdStatus: record,
        entries: nextEntries,
      );
    } on AppFailure {
      // Non-fatal hydration; top-level verifications list remains visible.
    } on Object {
      // Non-fatal hydration.
    }
  }

  Future<GovtIdVerificationRecord?> initGovtId({
    required String documentType,
    required String redirectReturnUrl,
  }) async {
    final repo = _repo;
    if (repo is! KycDealerVerificationRepository) {
      state = state.copyWith(
        isLaunchingGovtId: false,
        errorMessage: 'Government ID KYC is unavailable in this environment.',
      );
      return null;
    }
    final kycRepo = repo as KycDealerVerificationRepository;
    state = state.copyWith(
      isLaunchingGovtId: true,
      errorMessage: null,
      successMessage: null,
    );
    try {
      final record = await kycRepo.initGovtIdVerification(
        documentType: documentType,
        redirectReturnUrl: redirectReturnUrl,
      );
      final nextEntries = _upsertEntry(
        state.entries,
        VerificationEntry(
          kind: VerificationKind.govtId,
          status: record.status,
          maskedValue: record.maskedTarget,
          rejectionReason: record.rejectedReason,
          verifiedAt: record.verifiedAt,
          expiresAt: record.expiresAt,
        ),
      );
      state = state.copyWith(
        isLaunchingGovtId: false,
        govtIdStatus: record,
        entries: nextEntries,
        errorMessage: null,
      );
      return record;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isLaunchingGovtId: false,
        errorMessage: e.displayMessage,
      );
      return null;
    } on Object catch (e) {
      state = state.copyWith(
        isLaunchingGovtId: false,
        errorMessage: e.toString(),
      );
      return null;
    }
  }

  Future<VerificationOtpChallenge?> requestPhoneOtp(String phoneE164) async {
    state = state.copyWith(
      isBusy: true,
      sheetErrorMessage: null,
      successMessage: null,
      remainingAttempts: null,
    );
    try {
      final challenge = await _repo.requestPhoneLinkOtp(phoneE164: phoneE164);
      state = state.copyWith(
        isBusy: false,
        activePhoneChallenge: challenge,
        sheetErrorMessage: null,
      );
      return challenge;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.displayMessage,
      );
      return null;
    } on Object catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.toString(),
      );
      return null;
    }
  }

  Future<bool> verifyPhoneOtp(String code) async {
    final challenge = state.activePhoneChallenge;
    if (challenge == null) return false;

    state = state.copyWith(
      isBusy: true,
      sheetErrorMessage: null,
      successMessage: null,
    );
    try {
      await _repo.verifyPhoneLinkOtp(
        challengeId: challenge.challengeId,
        code: code,
      );
      final updated = _markKindVerified(
        state.entries,
        VerificationKind.phone,
        maskedValue: challenge.maskedTarget,
      );
      state = state.copyWith(
        isBusy: false,
        entries: updated,
        activePhoneChallenge: null,
        sheetErrorMessage: null,
        successMessage: 'PHONE_VERIFIED',
        remainingAttempts: null,
      );
      // Sync global authStateProvider so appRedirectGuard unlocks /sell & /deals.
      try {
        await ref.read(authStateProvider.notifier).refreshProfile();
      } on Object {
        // Non-fatal if profile refresh lags; local state already updated.
      }
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.displayMessage,
        remainingAttempts: _extractRemainingAttempts(e),
      );
      return false;
    } on Object catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.toString(),
      );
      return false;
    }
  }

  Future<VerificationOtpChallenge?> requestEmailOtp(String email) async {
    state = state.copyWith(
      isBusy: true,
      sheetErrorMessage: null,
      successMessage: null,
      remainingAttempts: null,
    );
    try {
      final challenge = await _repo.requestEmailOtp(email: email);
      state = state.copyWith(
        isBusy: false,
        activeEmailChallenge: challenge,
        sheetErrorMessage: null,
      );
      return challenge;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.displayMessage,
      );
      return null;
    } on Object catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.toString(),
      );
      return null;
    }
  }

  Future<bool> verifyEmailOtp(String code) async {
    final challenge = state.activeEmailChallenge;
    if (challenge == null) return false;

    state = state.copyWith(
      isBusy: true,
      sheetErrorMessage: null,
      successMessage: null,
    );
    try {
      await _repo.verifyEmailOtp(
        challengeId: challenge.challengeId,
        code: code,
      );
      final updated = _markKindVerified(
        state.entries,
        VerificationKind.email,
        maskedValue: challenge.maskedTarget,
      );
      state = state.copyWith(
        isBusy: false,
        entries: updated,
        activeEmailChallenge: null,
        sheetErrorMessage: null,
        successMessage: 'EMAIL_VERIFIED',
        remainingAttempts: null,
      );
      try {
        await ref.read(authStateProvider.notifier).refreshProfile();
      } on Object {
        // Non-fatal sync.
      }
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.displayMessage,
        remainingAttempts: _extractRemainingAttempts(e),
      );
      return false;
    } on Object catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.toString(),
      );
      return false;
    }
  }

  Future<bool> submitDealerVerification({
    required String businessName,
    String? gstin,
    String? reraNumber,
  }) async {
    final repo = _repo;
    if (repo is! KycDealerVerificationRepository) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: 'Dealer verification is unavailable in this environment.',
      );
      return false;
    }
    final kycRepo = repo as KycDealerVerificationRepository;
    state = state.copyWith(
      isBusy: true,
      sheetErrorMessage: null,
      successMessage: null,
    );
    try {
      final entry = await kycRepo.submitDealerVerification(
        businessName: businessName,
        gstin: gstin,
        reraNumber: reraNumber,
      );
      final updated = _upsertEntry(state.entries, entry);
      state = state.copyWith(
        isBusy: false,
        entries: updated,
        sheetErrorMessage: null,
        successMessage: 'DEALER_SUBMITTED',
      );
      try {
        await ref.read(authStateProvider.notifier).refreshProfile();
      } on Object {
        // Non-fatal sync.
      }
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.displayMessage,
      );
      return false;
    } on Object catch (e) {
      state = state.copyWith(
        isBusy: false,
        sheetErrorMessage: e.toString(),
      );
      return false;
    }
  }

  void clearSheetError() {
    state = state.copyWith(
      sheetErrorMessage: null,
      remainingAttempts: null,
    );
  }

  void clearChallenges() {
    state = state.copyWith(
      activeEmailChallenge: null,
      activePhoneChallenge: null,
      sheetErrorMessage: null,
      remainingAttempts: null,
    );
  }

  List<VerificationEntry> _markKindVerified(
    List<VerificationEntry> current,
    VerificationKind kind, {
    String? maskedValue,
  }) {
    final existing = current.where((e) => e.kind == kind).firstOrNull;
    return _upsertEntry(
      current,
      VerificationEntry(
        kind: kind,
        status: VerificationItemStatus.verified,
        maskedValue: maskedValue ?? existing?.maskedValue,
        verifiedAt: DateTime.now().toUtc(),
      ),
    );
  }

  List<VerificationEntry> _upsertEntry(
    List<VerificationEntry> current,
    VerificationEntry replacement,
  ) {
    final next = <VerificationEntry>[];
    var replaced = false;
    for (final e in current) {
      if (e.kind == replacement.kind) {
        next.add(replacement);
        replaced = true;
      } else {
        next.add(e);
      }
    }
    if (!replaced) {
      next.add(replacement);
    }
    return next;
  }

  int? _extractRemainingAttempts(AppFailure failure) {
    for (final d in failure.details) {
      final raw = d.raw;
      if (raw is Map<Object?, Object?>) {
        final v = raw['remainingAttempts'];
        if (v is num) return v.toInt();
      }
    }
    return null;
  }
}

final verificationControllerProvider =
    NotifierProvider<VerificationController, VerificationState>(
  VerificationController.new,
);
