import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/verification/` (`/me/verification`).
class VerificationStrings {
  const VerificationStrings._(this._l);

  factory VerificationStrings.of(AppLocalizations l) =>
      VerificationStrings._(l);

  final AppLocalizations _l;

  AppLocalizations get l10n => _l;

  String get appBarTitle => _l.verificationAppBarTitle;
  String get requiredForSellBanner => _l.verificationRequiredForSellBanner;
  String get trustScoreTitle => _l.verificationTrustScoreTitle;
  String trustScoreValue(int score) => '$score / 100';
  String get unlockedTitle => _l.verificationUnlockedTitle;
  String get unlockedPhone => _l.verificationUnlockedPhone;
  String get unlockedBasic => _l.verificationUnlockedBasic;

  String get phoneTitle => _l.verificationPhoneTitle;
  String get phoneSubtitle => _l.verificationPhoneSubtitle;
  String get verifyPhoneCta => _l.verificationVerifyPhoneCta;

  String get emailTitle => _l.verificationEmailTitle;
  String get emailSubtitle => _l.verificationEmailSubtitle;
  String get verifyEmailCta => _l.verificationVerifyEmailCta;

  String get govtIdTitle => _l.verificationGovtIdTitle;
  String get govtIdSubtitle => _l.verificationGovtIdSubtitle;

  String get dealerGstTitle => _l.verificationDealerGstTitle;
  String get dealerGstSubtitle => _l.verificationDealerGstSubtitle;

  String get phase3ComingSoon => _l.verificationPhase3ComingSoon;
  String get statusVerified => _l.verificationStatusVerified;
  String get statusPending => _l.verificationStatusPending;
  String get statusRejected => _l.verificationStatusRejected;
  String get statusUnverified => _l.verificationStatusUnverified;

  String get sendOtp => _l.verificationSendOtp;
  String get verifyOtp => _l.verificationVerifyOtp;
  String get otpHint => _l.verificationOtpHint;
  String get phoneHint => '+919876543210';
  String get emailHint => 'name@example.com';
  String resendIn(int sec) => _l.verificationResendIn(sec);
  String get resend => _l.verificationResend;
  String get emailVerifiedSuccess => _l.verificationEmailVerifiedSuccess;
  String get phoneVerifiedSuccess => _l.verificationPhoneVerifiedSuccess;
  String remainingAttempts(int n) => _l.verificationRemainingAttempts(n);
}
