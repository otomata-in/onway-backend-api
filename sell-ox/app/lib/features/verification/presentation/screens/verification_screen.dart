import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/generated/enums.dart' hide GovtIdDocumentType;
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/verification/application/verification_controller.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';
import 'package:sellox/features/verification/presentation/verification_strings.dart';
import 'package:sellox/features/verification/verification_p3_exports.dart';
import 'package:url_launcher/url_launcher.dart';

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
  static const Key verifyDealerButtonKey =
      ValueKey<String>('verification_dealer_cta');

  final String? requiredFor;
  final String? fromRoute;

  @override
  ConsumerState<VerificationScreen> createState() => _VerificationScreenState();
}

class _VerificationScreenState extends ConsumerState<VerificationScreen>
    with WidgetsBindingObserver {
  bool _showManualReviewBanner = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    Future<void>.microtask(() {
      if (mounted) {
        unawaited(_refreshAll());
      }
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed && mounted) {
      unawaited(_refreshAll());
    }
  }

  Future<void> _refreshAll() async {
    final notifier = ref.read(verificationControllerProvider.notifier);
    await Future.wait<void>(<Future<void>>[
      notifier.loadVerifications(),
      notifier.loadGovtIdStatus(),
    ]);
  }

  Future<void> _launchTokenizedGovtIdKyc(
    GovtIdDocumentType docType,
    Locale locale,
  ) async {
    final isMl = locale.languageCode == 'ml';
    final record =
        await ref.read(verificationControllerProvider.notifier).initGovtId(
              documentType: docType.wireValue,
              redirectReturnUrl: 'sellox://me/verification',
            );
    if (!mounted) return;

    if (record == null) {
      final err = ref.read(verificationControllerProvider).errorMessage ??
          (isMl
              ? 'KYC സെഷൻ ആരംഭിക്കാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.'
              : 'Could not start KYC verification. Please try again.');
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..clearSnackBars()
        ..showSnackBar(SnackBar(content: Text(err)));
      return;
    }

    final sessionUrl = record.providerSessionUrl?.trim();
    if (sessionUrl != null && sessionUrl.isNotEmpty) {
      final uri = Uri.tryParse(sessionUrl);
      if (uri != null) {
        final launched = await launchUrl(
          uri,
          mode: LaunchMode.externalApplication,
        );
        if (!mounted) return;
        if (!launched) {
          ScaffoldMessenger.of(context)
            ..hideCurrentSnackBar()
            ..clearSnackBars()
            ..showSnackBar(
              SnackBar(
                content: Text(
                  isMl
                      ? 'ബ്രൗസർ തുറക്കാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.'
                      : 'Unable to open verification browser. Please try again.',
                ),
              ),
            );
        }
        return;
      }
    }

    // Manual-review PENDING mode (providerSessionUrl == null).
    setState(() => _showManualReviewBanner = true);
    ScaffoldMessenger.of(context)
      ..hideCurrentSnackBar()
      ..clearSnackBars()
      ..showSnackBar(
        SnackBar(
          content: Text(
            isMl
                ? 'പരിശോധനാ അഭ്യർത്ഥന സമർപ്പിച്ചു — അവലോകനത്തിലാണ്. അംഗീകരിച്ചാലുടൻ അറിയിക്കും.'
                : "Verification request submitted — under review. You'll be notified once approved.",
          ),
        ),
      );
  }

  Future<void> _openPhoneOtpSheet(VerificationStrings s) async {
    ref.read(verificationControllerProvider.notifier).clearSheetError();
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
    ref.read(verificationControllerProvider.notifier).clearSheetError();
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

  Future<void> _openDealerVerificationSheet(
    VerificationStrings s,
    bool isMl,
  ) async {
    ref.read(verificationControllerProvider.notifier).clearSheetError();
    final submitted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _DealerVerificationSheet(isMl: isMl),
    );
    if (submitted == true && mounted) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..clearSnackBars()
        ..showSnackBar(
          SnackBar(
            content: Text(
              isMl
                  ? 'ഡീലർ പരിശോധനാ അഭ്യർത്ഥന സമർപ്പിച്ചു — അവലോകനത്തിലാണ്.'
                  : 'Dealer verification submitted — under review.',
            ),
          ),
        );
    }
  }

  TokenizedGovtIdSession? _buildKycSession(
    GovtIdVerificationRecord? record,
    VerificationEntry govtIdEntry,
  ) {
    if (record != null) {
      final docType = _parseDocType(record.documentType);
      final safeRef = _sanitizeProviderRef(
        record.providerRef,
        fallback: 'kyc_${docType.wireValue.toLowerCase()}_tok',
      );
      final safeMask = _sanitizeMaskedTarget(record.maskedTarget);
      return TokenizedGovtIdSession(
        verificationId: record.verificationId.isNotEmpty
            ? record.verificationId
            : 'ver_govt_1',
        documentType: docType,
        providerRef: safeRef,
        maskedTarget: safeMask,
        providerSessionUrl: record.providerSessionUrl,
        verifiedAt: record.verifiedAt,
        rejectedReason: record.rejectedReason,
        status: _mapItemStatusToWireStatus(record.status),
      );
    }

    if (govtIdEntry.status == VerificationItemStatus.unverified) {
      return null;
    }

    final safeMask = _sanitizeMaskedTarget(govtIdEntry.maskedValue);
    return TokenizedGovtIdSession(
      verificationId: 'ver_govt_${govtIdEntry.status.wireValue.toLowerCase()}',
      providerRef: 'kyc_${govtIdEntry.status.wireValue.toLowerCase()}_tok',
      maskedTarget: safeMask,
      verifiedAt: govtIdEntry.verifiedAt,
      rejectedReason: govtIdEntry.rejectionReason,
      status: _mapItemStatusToWireStatus(govtIdEntry.status),
    );
  }

  GovtIdDocumentType _parseDocType(String raw) {
    final upper = raw.trim().toUpperCase();
    for (final t in GovtIdDocumentType.values) {
      if (t.wireValue == upper) return t;
    }
    return GovtIdDocumentType.digilocker;
  }

  VerificationStatus _mapItemStatusToWireStatus(VerificationItemStatus status) {
    return switch (status) {
      VerificationItemStatus.verified => VerificationStatus.verified,
      VerificationItemStatus.pending => VerificationStatus.pending,
      VerificationItemStatus.rejected => VerificationStatus.rejected,
      VerificationItemStatus.unverified => VerificationStatus.unknown,
    };
  }

  String _sanitizeProviderRef(String raw, {required String fallback}) {
    final trimmed = raw.trim();
    if (trimmed.length >= 4 &&
        trimmed.length <= 128 &&
        !TokenizedGovtIdPrivacyGuard.containsRawGovtId(trimmed)) {
      return trimmed;
    }
    return fallback;
  }

  String? _sanitizeMaskedTarget(String? raw) {
    if (raw == null) return null;
    final trimmed = raw.trim();
    if (trimmed.isEmpty) return null;
    if (!TokenizedGovtIdPrivacyGuard.containsRawGovtId(trimmed) &&
        RegExp(r'[*X]').hasMatch(trimmed)) {
      return trimmed;
    }
    return null;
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

    final effectiveKycSession = _buildKycSession(state.govtIdStatus, govtId);
    final showManualReviewConfirmation = _showManualReviewBanner ||
        (state.govtIdStatus != null &&
            state.govtIdStatus!.isPending &&
            state.govtIdStatus!.providerSessionUrl == null);

    final canSubmitDealer = !dealerGst.isVerified &&
        dealerGst.status != VerificationItemStatus.pending;
    final dealerActionLabel = dealerGst.status == VerificationItemStatus.rejected
        ? (isMl ? 'വീണ്ടും സമർപ്പിക്കുക' : 'Resubmit')
        : (isMl ? 'ഡീലറായി സ്ഥിരീകരിക്കുക' : 'Verify as Dealer');

    return Scaffold(
      appBar: AppBar(title: Text(s.appBarTitle)),
      body: RefreshIndicator(
        onRefresh: _refreshAll,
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
                child: Row(
                  children: <Widget>[
                    Expanded(
                      child: Text(
                        state.errorMessage!,
                        style: TextStyle(
                          color: isDark
                              ? SellOxColors.dangerRedTextDark
                              : SellOxColors.dangerRedTextLight,
                        ),
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    TextButton(
                      onPressed: state.isLoading ? null : _refreshAll,
                      child: Text(isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry'),
                    ),
                  ],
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
              if (showManualReviewConfirmation) ...<Widget>[
                Container(
                  margin: const EdgeInsets.only(bottom: SellOxSpacing.sm),
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  decoration: BoxDecoration(
                    color: isDark
                        ? SellOxColors.cautionAmberSoftDark
                        : SellOxColors.cautionAmberSoftLight,
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    border: Border.all(
                      color: SellOxColors.cautionAmber.withValues(alpha: 0.45),
                    ),
                  ),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Icon(
                        Icons.hourglass_top_rounded,
                        size: 18,
                        color: isDark
                            ? SellOxColors.cautionAmberTextDark
                            : SellOxColors.cautionAmberTextLight,
                      ),
                      const SizedBox(width: SellOxSpacing.sm),
                      Expanded(
                        child: Text(
                          isMl
                              ? 'പരിശോധനാ അഭ്യർത്ഥന സമർപ്പിച്ചു — അവലോകനത്തിലാണ്. അംഗീകരിച്ചാലുടൻ അറിയിക്കും.'
                              : "Verification request submitted — under review. You'll be notified once approved.",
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
              ],
              Padding(
                padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                child: SxGovtIdKycSessionCard(
                  session: effectiveKycSession,
                  isLaunching: state.isLaunchingGovtId,
                  locale: locale,
                  onLaunchTokenizedKyc: (docType) =>
                      _launchTokenizedGovtIdKyc(docType, locale),
                ),
              ),
              _VerificationStepCard(
                strings: s,
                icon: Icons.storefront_outlined,
                title: s.dealerGstTitle,
                subtitle: dealerGst.maskedValue ?? s.dealerGstSubtitle,
                entry: VerificationEntry(
                  kind: dealerGst.kind,
                  status: dealerGst.status,
                  maskedValue: dealerGst.maskedValue,
                  rejectionReason: dealerGst.rejectionReason,
                  verifiedAt: dealerGst.verifiedAt,
                  expiresAt: dealerGst.expiresAt,
                  metadata: dealerGst.metadata,
                ),
                modeTheme: modeTheme,
                isDark: isDark,
                actionButtonKey: VerificationScreen.verifyDealerButtonKey,
                actionLabel: canSubmitDealer ? dealerActionLabel : null,
                onAction: canSubmitDealer
                    ? () => _openDealerVerificationSheet(s, isMl)
                    : null,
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

    final rejectionText = entry.rejectionReason?.trim();
    final showRejectionReason =
        entry.status == VerificationItemStatus.rejected &&
            rejectionText != null &&
            rejectionText.isNotEmpty;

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
            if (showRejectionReason) ...<Widget>[
              const SizedBox(height: SellOxSpacing.sm),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(SellOxSpacing.sm),
                decoration: BoxDecoration(
                  color: isDark
                      ? SellOxColors.dangerRedSoftDark
                      : SellOxColors.dangerRedSoftLight,
                  borderRadius: BorderRadius.circular(SellOxRadius.sm),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Icon(
                      Icons.info_outline_rounded,
                      size: 16,
                      color: isDark
                          ? SellOxColors.dangerRedTextDark
                          : SellOxColors.dangerRedTextLight,
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Expanded(
                      child: Text(
                        rejectionText,
                        style: modeTheme.typography.bodySm.copyWith(
                          color: isDark
                              ? SellOxColors.dangerRedTextDark
                              : SellOxColors.dangerRedTextLight,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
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

  void _changeTarget() {
    _timer?.cancel();
    _codeController.clear();
    setState(() => _resendSec = 0);
    ref.read(verificationControllerProvider.notifier).clearChallenges();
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

  Widget _buildCtaChild({
    required bool isBusy,
    required String label,
    required Color spinnerColor,
  }) {
    if (!isBusy) return Text(label);
    return Row(
      mainAxisSize: MainAxisSize.min,
      mainAxisAlignment: MainAxisAlignment.center,
      children: <Widget>[
        SizedBox(
          width: 16,
          height: 16,
          child: CircularProgressIndicator(
            strokeWidth: 2,
            color: spinnerColor,
          ),
        ),
        const SizedBox(width: SellOxSpacing.sm),
        Text(label),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;
    final state = ref.watch(verificationControllerProvider);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final challenge = widget.isEmail
        ? state.activeEmailChallenge
        : state.activePhoneChallenge;
    final changeTargetLabel = widget.isEmail
        ? (s.isMl ? 'ഇമെയിൽ മാറ്റുക' : 'Change email')
        : (s.isMl ? 'നമ്പർ മാറ്റുക' : 'Change number');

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
              child: _buildCtaChild(
                isBusy: state.isBusy,
                label: s.sendOtp,
                spinnerColor: modeTheme.onPrimary,
              ),
            ),
          ] else ...<Widget>[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Expanded(
                  child: Text(
                    challenge.maskedTarget,
                    style: modeTheme.typography.bodySm
                        .copyWith(color: modeTheme.inkSecondary),
                  ),
                ),
                TextButton(
                  onPressed: state.isBusy ? null : _changeTarget,
                  child: Text(changeTargetLabel),
                ),
              ],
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
              child: _buildCtaChild(
                isBusy: state.isBusy,
                label: s.verifyOtp,
                spinnerColor: modeTheme.onPrimary,
              ),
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
          if (state.sheetErrorMessage != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              state.remainingAttempts != null
                  ? '${state.sheetErrorMessage!} (${s.remainingAttempts(state.remainingAttempts!)})'
                  : state.sheetErrorMessage!,
              style: const TextStyle(color: SellOxColors.dangerRed),
            ),
          ],
        ],
      ),
    );
  }
}

class _DealerVerificationSheet extends ConsumerStatefulWidget {
  const _DealerVerificationSheet({required this.isMl});

  final bool isMl;

  @override
  ConsumerState<_DealerVerificationSheet> createState() =>
      _DealerVerificationSheetState();
}

class _DealerVerificationSheetState
    extends ConsumerState<_DealerVerificationSheet> {
  final TextEditingController _businessNameController = TextEditingController();
  final TextEditingController _gstinController = TextEditingController();
  final TextEditingController _reraController = TextEditingController();

  @override
  void dispose() {
    _businessNameController.dispose();
    _gstinController.dispose();
    _reraController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final ok = await ref
        .read(verificationControllerProvider.notifier)
        .submitDealerVerification(
          businessName: _businessNameController.text,
          gstin: _gstinController.text,
          reraNumber: _reraController.text,
        );
    if (ok && mounted) {
      Navigator.of(context).pop(true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final isMl = widget.isMl;
    final state = ref.watch(verificationControllerProvider);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return Padding(
      padding: EdgeInsets.only(
        left: SellOxSpacing.lg,
        right: SellOxSpacing.lg,
        top: SellOxSpacing.lg,
        bottom: MediaQuery.of(context).viewInsets.bottom + SellOxSpacing.lg,
      ),
      child: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(
              isMl ? 'ഡീലർ GST / RERA പരിശോധന' : 'Dealer GST / RERA Verification',
              style: modeTheme.typography.h2,
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              isMl
                  ? 'പ്രോ സ്റ്റോർഫ്രണ്ട് ബാഡ്ജും ഉയർന്ന ലിസ്റ്റിംഗ് പരിധിയും ലഭിക്കാൻ ബിസിനസ്സ് വിവരങ്ങൾ നൽകുക.'
                  : 'Submit your business details to unlock the Pro storefront badge and higher listing limits.',
              style: modeTheme.typography.bodySm
                  .copyWith(color: modeTheme.inkSecondary),
            ),
            const SizedBox(height: SellOxSpacing.md),
            TextField(
              controller: _businessNameController,
              textCapitalization: TextCapitalization.words,
              decoration: InputDecoration(
                labelText: isMl ? 'ബിസിനസ്സിന്റെ പേര് *' : 'Business Name *',
                hintText: isMl
                    ? 'ഉദാ. കൊച്ചി മോട്ടോഴ്സ് പ്രൈവറ്റ് ലിമിറ്റഡ്'
                    : 'e.g. Kochi Motors Pvt Ltd',
                border: const OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
            TextField(
              controller: _gstinController,
              textCapitalization: TextCapitalization.characters,
              inputFormatters: <TextInputFormatter>[
                LengthLimitingTextInputFormatter(15),
                FilteringTextInputFormatter.allow(RegExp(r'[a-zA-Z0-9]')),
              ],
              decoration: InputDecoration(
                labelText: isMl ? 'GSTIN (ഐച്ഛികം)' : 'GSTIN (Optional)',
                hintText: '22AAAAA0000A1Z5',
                helperText: isMl
                    ? '15-അക്ഷര GSTIN നമ്പർ'
                    : '15-character GSTIN format (e.g. 22AAAAA0000A1Z5)',
                border: const OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
            TextField(
              controller: _reraController,
              textCapitalization: TextCapitalization.characters,
              decoration: InputDecoration(
                labelText: isMl
                    ? 'RERA രജിസ്ട്രേഷൻ ID (ഐച്ഛികം)'
                    : 'RERA Registration ID (Optional)',
                hintText: 'K-RERA/AG/0001/2026',
                border: const OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
            FilledButton(
              onPressed: state.isBusy ? null : _submit,
              child: state.isBusy
                  ? Row(
                      mainAxisSize: MainAxisSize.min,
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: <Widget>[
                        SizedBox(
                          width: 16,
                          height: 16,
                          child: CircularProgressIndicator(
                            strokeWidth: 2,
                            color: modeTheme.onPrimary,
                          ),
                        ),
                        const SizedBox(width: SellOxSpacing.sm),
                        Text(isMl ? 'സമർപ്പിക്കുന്നു...' : 'Submitting...'),
                      ],
                    )
                  : Text(
                      isMl ? 'പരിശോധനയ്ക്കായി സമർപ്പിക്കുക' : 'Submit for Verification',
                    ),
            ),
            if (state.sheetErrorMessage != null) ...<Widget>[
              const SizedBox(height: SellOxSpacing.sm),
              Text(
                state.sheetErrorMessage!,
                style: const TextStyle(color: SellOxColors.dangerRed),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
