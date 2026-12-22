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

/// Controller managing `/me/verification` status, Phone OTP link, and Email OTP.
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

  Future<VerificationOtpChallenge?> requestPhoneOtp(String phoneE164) async {
    state = state.copyWith(
      isBusy: true,
      errorMessage: null,
      successMessage: null,
      remainingAttempts: null,
    );
    try {
      final challenge = await _repo.requestPhoneLinkOtp(phoneE164: phoneE164);
      state = state.copyWith(
        isBusy: false,
        activePhoneChallenge: challenge,
      );
      return challenge;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        errorMessage: e.displayMessage,
      );
      return null;
    }
  }

  Future<bool> verifyPhoneOtp(String code) async {
    final challenge = state.activePhoneChallenge;
    if (challenge == null) return false;

    state = state.copyWith(
      isBusy: true,
      errorMessage: null,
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
        errorMessage: e.displayMessage,
        remainingAttempts: _extractRemainingAttempts(e),
      );
      return false;
    }
  }

  Future<VerificationOtpChallenge?> requestEmailOtp(String email) async {
    state = state.copyWith(
      isBusy: true,
      errorMessage: null,
      successMessage: null,
      remainingAttempts: null,
    );
    try {
      final challenge = await _repo.requestEmailOtp(email: email);
      state = state.copyWith(
        isBusy: false,
        activeEmailChallenge: challenge,
      );
      return challenge;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isBusy: false,
        errorMessage: e.displayMessage,
      );
      return null;
    }
  }

  Future<bool> verifyEmailOtp(String code) async {
    final challenge = state.activeEmailChallenge;
    if (challenge == null) return false;

    state = state.copyWith(
      isBusy: true,
      errorMessage: null,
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
        errorMessage: e.displayMessage,
        remainingAttempts: _extractRemainingAttempts(e),
      );
      return false;
    }
  }

  void clearChallenges() {
    state = state.copyWith(
      activeEmailChallenge: null,
      activePhoneChallenge: null,
      errorMessage: null,
      remainingAttempts: null,
    );
  }

  List<VerificationEntry> _markKindVerified(
    List<VerificationEntry> current,
    VerificationKind kind, {
    String? maskedValue,
  }) {
    final next = <VerificationEntry>[];
    var replaced = false;
    for (final e in current) {
      if (e.kind == kind) {
        next.add(
          VerificationEntry(
            kind: kind,
            status: VerificationItemStatus.verified,
            maskedValue: maskedValue ?? e.maskedValue,
            verifiedAt: DateTime.now().toUtc(),
          ),
        );
        replaced = true;
      } else {
        next.add(e);
      }
    }
    if (!replaced) {
      next.add(
        VerificationEntry(
          kind: kind,
          status: VerificationItemStatus.verified,
          maskedValue: maskedValue,
          verifiedAt: DateTime.now().toUtc(),
        ),
      );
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
