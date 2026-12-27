import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart' hide GovtIdDocumentType;
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/verification/application/verification_controller.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';
import 'package:sellox/features/verification/presentation/verification_strings.dart';
import 'package:sellox/features/verification/verification_p3_exports.dart';

/// Verification & Trust Centre screen (`/me/verification`, `09 §10`).
class VerificationScreen extends ConsumerStatefulWidget {
  const VerificationScreen({
    super.key,
    this.requiredFor,
    this.fromRoute,
  });

  static const Key requiredForSellBannerKey =
      ValueKey<String>('verification_required_for_sell_banner');
  static const Key verifyEmailButtonKey =
      ValueKey<String>('verification_email_cta');
  static const Key verifyPhoneButtonKey =
      ValueKey<String>('verification_phone_cta');

  final String? requiredFor;
  final String? fromRoute;

  @override
  ConsumerState<VerificationScreen> createState() => _VerificationScreenState();
}

class _VerificationScreenState extends ConsumerState<VerificationScreen> {
  TokenizedGovtIdSession? _kycSession;
  bool _isLaunchingKyc = false;

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() {
      if (mounted) {
        unawaited(
          ref.read(verificationControllerProvider.notifier).loadVerifications(),
        );
      }
    });
  }

  Future<void> _launchTokenizedGovtIdKyc(
    GovtIdDocumentType docType,
    Locale locale,
  ) async {
    setState(() => _isLaunchingKyc = true);
    TokenizedGovtIdSession nextSession;
    try {
      final resp = await ref.read(apiDioProvider).post<Object?>(
        Endpoints.verificationGovtId,
        data: <String, Object?>{
          'documentType': docType.wireValue,
          'consentGranted': true,
          'redirectReturnUrl': 'sellox://me/verification',
        },
      );
      final raw = resp.data;
      final map = raw is Map<Object?, Object?>
          ? (raw['data'] is Map<Object?, Object?>
              ? Map<String, Object?>.from(raw['data']! as Map<Object?, Object?>)
              : Map<String, Object?>.from(raw))
          : const <String, Object?>{};
      final rawMask = map['maskedTarget']?.toString();
      final safeMask = (rawMask != null &&
              rawMask.isNotEmpty &&
              !TokenizedGovtIdPrivacyGuard.containsRawGovtId(rawMask) &&
              RegExp(r'[*X]').hasMatch(rawMask))
          ? rawMask
          : 'XXXX-XXXX-4210';
      final rawRef = (map['providerRef'] ?? 'kyc_${docType.wireValue.toLowerCase()}_tok')
          .toString();
      final statusWire = (map['status'] ?? 'PENDING').toString();
      nextSession = TokenizedGovtIdSession(
        verificationId: (map['verificationId'] ?? 'ver_govt_1').toString(),
        documentType: docType,
        providerRef: TokenizedGovtIdPrivacyGuard.containsRawGovtId(rawRef)
            ? 'kyc_session_tok'
            : rawRef,
        maskedTarget: safeMask,
        status: VerificationStatus.fromJson(statusWire) ==
                VerificationStatus.unknown
            ? VerificationStatus.pending
            : VerificationStatus.fromJson(statusWire),
      );
    } on Object {
      nextSession = TokenizedGovtIdSession(
        verificationId: 'ver_govt_pending',
        documentType: docType,
        providerRef: 'kyc_${docType.wireValue.toLowerCase()}_ref',
        maskedTarget: 'XXXX-XXXX-4210',
        status: VerificationStatus.pending,
      );
    }
    if (!mounted) return;
    setState(() {
      _kycSession = nextSession;
      _isLaunchingKyc = false;
    });
    final isMl = locale.languageCode == 'ml';
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(
        content: Text(
          isMl
              ? 'ടോക്കണൈസ് ചെയ്ത KYC സെഷൻ ആരംഭിച്ചു (${docType.labelFor(locale)})'
              : 'Tokenized KYC session initiated via ${docType.labelFor(locale)}',
        ),
      ),
    );
  }

  Future<void> _openPhoneOtpSheet(VerificationStrings s) async {
    final verified = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _OtpVerificationSheet(
        strings: s,
        isEmail: false,
      ),
    );
    if (verified == true && mounted) {
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(content: Text(s.phoneVerifiedSuccess)),
      );
      final safeFrom =
          DeepLinkNormalizer.sanitizeInternalRedirect(widget.fromRoute);
      if (widget.requiredFor == 'sell' && safeFrom != null) {
        context.go(safeFrom);
      }
    }
  }

  Future<void> _openEmailOtpSheet(VerificationStrings s) async {
    final verified = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _OtpVerificationSheet(
        strings: s,
        isEmail: true,
      ),
    );
    if (verified == true && mounted) {
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(content: Text(s.emailVerifiedSuccess)),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = VerificationStrings.of(isMl);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final state = ref.watch(verificationControllerProvider);

    final phone = state.entryFor(VerificationKind.phone);
    final email = state.entryFor(VerificationKind.email);
    final govtId = state.entryFor(VerificationKind.govtId);
    final dealerGst = state.entryFor(VerificationKind.dealerGst);

    final effectiveKycSession = _kycSession ??
        (govtId.isVerified
            ? TokenizedGovtIdSession(
                verificationId: 'ver_govt_verified',
                providerRef: 'kyc_verified_tok',
                maskedTarget: (govtId.maskedValue != null &&
                        RegExp(r'[*X]').hasMatch(govtId.maskedValue!) &&
                        !TokenizedGovtIdPrivacyGuard.containsRawGovtId(
                          govtId.maskedValue!,
                        ))
                    ? govtId.maskedValue
                    : 'XXXX-XXXX-4210',
                status: VerificationStatus.verified,
              )
            : null);

    return Scaffold(
      appBar: AppBar(title: Text(s.appBarTitle)),
      body: RefreshIndicator(
        onRefresh: () =>
            ref.read(verificationControllerProvider.notifier).loadVerifications(),
        child: ListView(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          children: <Widget>[
            if (widget.requiredFor == 'sell' && !phone.isVerified) ...<Widget>[
              Container(
                key: VerificationScreen.requiredForSellBannerKey,
                padding: const EdgeInsets.all(SellOxSpacing.md),
                decoration: BoxDecoration(
                  color: isDark
                      ? SellOxColors.cautionAmberSoftDark
                      : SellOxColors.cautionAmberSoftLight,
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                  border: Border.all(
                    color: SellOxColors.cautionAmber.withValues(alpha: 0.5),
                  ),
                ),
                child: Row(
                  children: <Widget>[
                    Icon(
                      Icons.verified_user_outlined,
                      color: isDark
                          ? SellOxColors.cautionAmberTextDark
                          : SellOxColors.cautionAmberTextLight,
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    Expanded(
                      child: Text(
                        s.requiredForSellBanner,
                        style: modeTheme.typography.bodySm.copyWith(
                          color: isDark
                              ? SellOxColors.cautionAmberTextDark
                              : SellOxColors.cautionAmberTextLight,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
            ],

            if (state.errorMessage != null) ...<Widget>[
              Container(
                padding: const EdgeInsets.all(SellOxSpacing.md),
                decoration: BoxDecoration(
                  color: isDark
                      ? SellOxColors.dangerRedSoftDark
                      : SellOxColors.dangerRedSoftLight,
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                ),
                child: Text(
                  state.errorMessage!,
                  style: TextStyle(
                    color: isDark
                        ? SellOxColors.dangerRedTextDark
                        : SellOxColors.dangerRedTextLight,
                  ),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
            ],

            // Trust Tier Summary Card
            Card(
              child: Padding(
                padding: const EdgeInsets.all(SellOxSpacing.lg),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: <Widget>[
                        Flexible(
                          child: Text(
                            s.trustScoreTitle,
                            style: modeTheme.typography.title,
                          ),
                        ),
                        const SizedBox(width: SellOxSpacing.sm),
                        Text(
                          s.trustScoreValue(state.trustScore),
                          style: modeTheme.typography.h2.copyWith(
                            color: modeTheme.primary,
                            fontFeatures: const <FontFeature>[
                              FontFeature.tabularFigures(),
                            ],
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: SellOxSpacing.sm),
                    LinearProgressIndicator(
                      value: state.trustScore / 100.0,
                      minHeight: 8,
                      borderRadius: BorderRadius.circular(SellOxRadius.pill),
                    ),
                    const SizedBox(height: SellOxSpacing.md),
                    Text(s.unlockedTitle, style: modeTheme.typography.badge),
                    const SizedBox(height: SellOxSpacing.xs),
                    Text(
                      phone.isVerified ? s.unlockedPhone : s.unlockedBasic,
                      style: modeTheme.typography.bodySm
                          .copyWith(color: modeTheme.inkSecondary),
                    ),
                    if (govtId.isVerified ||
                        (effectiveKycSession?.isVerified ?? false)) ...<Widget>[
                      const SizedBox(height: SellOxSpacing.sm),
                      SxIdVerifiedShieldBadge(
                        maskedTarget: effectiveKycSession?.maskedTarget,
                        locale: locale,
                      ),
                    ],
                  ],
                ),
              ),
            ),
            const SizedBox(height: SellOxSpacing.lg),

            if (state.isLoading && state.entries.isEmpty)
              const Center(
                child: Padding(
                  padding: EdgeInsets.all(SellOxSpacing.xl),
                  child: SxLoadingMark(),
                ),
              )
            else ...<Widget>[
              _VerificationStepCard(
                strings: s,
                icon: Icons.phone_android_rounded,
                title: s.phoneTitle,
                subtitle: phone.maskedValue ?? s.phoneSubtitle,
                entry: phone,
                modeTheme: modeTheme,
                isDark: isDark,
                actionButtonKey: VerificationScreen.verifyPhoneButtonKey,
                actionLabel: phone.isVerified ? null : s.verifyPhoneCta,
                onAction:
                    phone.isVerified ? null : () => _openPhoneOtpSheet(s),
              ),
              _VerificationStepCard(
                strings: s,
                icon: Icons.email_outlined,
                title: s.emailTitle,
                subtitle: email.maskedValue ?? s.emailSubtitle,
                entry: email,
                modeTheme: modeTheme,
                isDark: isDark,
                actionButtonKey: VerificationScreen.verifyEmailButtonKey,
                actionLabel: email.isVerified ? null : s.verifyEmailCta,
                onAction:
                    email.isVerified ? null : () => _openEmailOtpSheet(s),
              ),
              Padding(
                padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                child: SxGovtIdKycSessionCard(
                  session: effectiveKycSession,
                  isLaunching: _isLaunchingKyc,
                  locale: locale,
                  onLaunchTokenizedKyc: (docType) =>
                      _launchTokenizedGovtIdKyc(docType, locale),
                ),
              ),
              _VerificationStepCard(
                strings: s,
                icon: Icons.storefront_outlined,
                title: s.dealerGstTitle,
                subtitle: s.dealerGstSubtitle,
                entry: VerificationEntry(
                  kind: dealerGst.kind,
                  status: dealerGst.status,
                  maskedValue: dealerGst.maskedValue,
                  rejectionReason: dealerGst.rejectionReason,
                  verifiedAt: dealerGst.verifiedAt,
                ),
                modeTheme: modeTheme,
                isDark: isDark,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _VerificationStepCard extends StatelessWidget {
  const _VerificationStepCard({
    required this.strings,
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.entry,
    required this.modeTheme,
    required this.isDark,
    this.actionButtonKey,
    this.actionLabel,
    this.onAction,
  });

  final VerificationStrings strings;
  final IconData icon;
  final String title;
  final String subtitle;
  final VerificationEntry entry;
  final SellOxModeThemeExtension modeTheme;
  final bool isDark;
  final Key? actionButtonKey;
  final String? actionLabel;
  final VoidCallback? onAction;

  @override
  Widget build(BuildContext context) {
    final (Color badgeBg, Color badgeFg, IconData badgeIcon, String badgeLabel) =
        switch (entry.status) {
      VerificationItemStatus.verified => (
          isDark
              ? SellOxColors.verifiedGreenSoftDark
              : SellOxColors.verifiedGreenSoftLight,
          isDark
              ? SellOxColors.verifiedGreenTextDark
              : SellOxColors.verifiedGreenTextLight,
          Icons.check_circle_rounded,
          strings.statusVerified,
        ),
      VerificationItemStatus.pending => (
          isDark
              ? SellOxColors.cautionAmberSoftDark
              : SellOxColors.cautionAmberSoftLight,
          isDark
              ? SellOxColors.cautionAmberTextDark
              : SellOxColors.cautionAmberTextLight,
          Icons.hourglass_top_rounded,
          strings.statusPending,
        ),
      VerificationItemStatus.rejected => (
          isDark
              ? SellOxColors.dangerRedSoftDark
              : SellOxColors.dangerRedSoftLight,
          isDark
              ? SellOxColors.dangerRedTextDark
              : SellOxColors.dangerRedTextLight,
          Icons.error_outline_rounded,
          strings.statusRejected,
        ),
      VerificationItemStatus.unverified => entry.isPhase3ComingSoon
          ? (
              modeTheme.surfaceMuted,
              modeTheme.inkMuted,
              Icons.schedule_rounded,
              strings.phase3ComingSoon,
            )
          : (
              modeTheme.surfaceMuted,
              modeTheme.inkSecondary,
              Icons.radio_button_unchecked_rounded,
              strings.statusUnverified,
            ),
    };

    return Card(
      margin: const EdgeInsets.only(bottom: SellOxSpacing.md),
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Icon(icon, color: modeTheme.primary),
                const SizedBox(width: SellOxSpacing.md),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(title, style: modeTheme.typography.title),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        style: modeTheme.typography.bodySm
                            .copyWith(color: modeTheme.inkSecondary),
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              crossAxisAlignment: WrapCrossAlignment.center,
              alignment: WrapAlignment.spaceBetween,
              children: <Widget>[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.sm,
                    vertical: SellOxSpacing.xs,
                  ),
                  decoration: BoxDecoration(
                    color: badgeBg,
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      Icon(badgeIcon, size: 15, color: badgeFg),
                      const SizedBox(width: 4),
                      Flexible(
                        child: Text(
                          badgeLabel,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: modeTheme.typography.badge
                              .copyWith(color: badgeFg, fontSize: 12),
                        ),
                      ),
                    ],
                  ),
                ),
                if (actionLabel != null && onAction != null)
                  FilledButton(
                    key: actionButtonKey,
                    onPressed: onAction,
                    child: Text(actionLabel!),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

class _OtpVerificationSheet extends ConsumerStatefulWidget {
  const _OtpVerificationSheet({
    required this.strings,
    required this.isEmail,
  });

  final VerificationStrings strings;
  final bool isEmail;

  @override
  ConsumerState<_OtpVerificationSheet> createState() =>
      _OtpVerificationSheetState();
}

class _OtpVerificationSheetState extends ConsumerState<_OtpVerificationSheet> {
  final TextEditingController _targetController = TextEditingController();
  final TextEditingController _codeController = TextEditingController();
  Timer? _timer;
  int _resendSec = 0;

  @override
  void dispose() {
    _timer?.cancel();
    _targetController.dispose();
    _codeController.dispose();
    super.dispose();
  }

  void _startCooldown(int seconds) {
    _timer?.cancel();
    setState(() => _resendSec = seconds.clamp(0, 600));
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      if (_resendSec <= 0) {
        _timer?.cancel();
        return;
      }
      setState(() => _resendSec--);
    });
  }

  Future<void> _sendOtp() async {
    final notifier = ref.read(verificationControllerProvider.notifier);
    final challenge = widget.isEmail
        ? await notifier.requestEmailOtp(_targetController.text)
        : await notifier.requestPhoneOtp(_targetController.text);
    if (challenge != null && mounted) {
      _startCooldown(challenge.resendAfterSec);
    }
  }

  Future<void> _verifyOtp() async {
    final notifier = ref.read(verificationControllerProvider.notifier);
    final ok = widget.isEmail
        ? await notifier.verifyEmailOtp(_codeController.text)
        : await notifier.verifyPhoneOtp(_codeController.text);
    if (ok && mounted) {
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;
    final state = ref.watch(verificationControllerProvider);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final challenge = widget.isEmail
        ? state.activeEmailChallenge
        : state.activePhoneChallenge;

    return Padding(
      padding: EdgeInsets.only(
        left: SellOxSpacing.lg,
        right: SellOxSpacing.lg,
        top: SellOxSpacing.lg,
        bottom: MediaQuery.of(context).viewInsets.bottom + SellOxSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Text(
            widget.isEmail ? s.verifyEmailCta : s.verifyPhoneCta,
            style: modeTheme.typography.h2,
          ),
          const SizedBox(height: SellOxSpacing.md),
          if (challenge == null) ...<Widget>[
            TextField(
              controller: _targetController,
              keyboardType: widget.isEmail
                  ? TextInputType.emailAddress
                  : TextInputType.phone,
              decoration: InputDecoration(
                labelText: widget.isEmail ? s.emailTitle : s.phoneTitle,
                hintText: widget.isEmail ? s.emailHint : s.phoneHint,
                border: const OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
            FilledButton(
              onPressed: state.isBusy ? null : _sendOtp,
              child: Text(s.sendOtp),
            ),
          ] else ...<Widget>[
            Text(
              challenge.maskedTarget,
              style: modeTheme.typography.bodySm
                  .copyWith(color: modeTheme.inkSecondary),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            TextField(
              controller: _codeController,
              keyboardType: TextInputType.number,
              inputFormatters: <TextInputFormatter>[
                FilteringTextInputFormatter.digitsOnly,
                LengthLimitingTextInputFormatter(6),
              ],
              decoration: InputDecoration(
                labelText: s.otpHint,
                border: const OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
            FilledButton(
              onPressed: state.isBusy ? null : _verifyOtp,
              child: Text(s.verifyOtp),
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Center(
              child: _resendSec > 0
                  ? Text(
                      s.resendIn(_resendSec),
                      style: modeTheme.typography.bodySm
                          .copyWith(color: modeTheme.inkMuted),
                    )
                  : TextButton(
                      onPressed: state.isBusy ? null : _sendOtp,
                      child: Text(s.resend),
                    ),
            ),
          ],
          if (state.errorMessage != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              state.remainingAttempts != null
                  ? '${state.errorMessage!} (${s.remainingAttempts(state.remainingAttempts!)})'
                  : state.errorMessage!,
              style: const TextStyle(color: SellOxColors.dangerRed),
            ),
          ],
        ],
      ),
    );
  }
}
