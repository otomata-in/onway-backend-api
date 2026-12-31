import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/referral/pending_referral_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/me/application/me_controller.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';

/// `/me/referrals` Referral & Free-Boost Rewards Hub (`en` & `ml`, dark & light
/// mode safe, `2.0x` text-scale overflow-safe).
class ReferralDashboardScreen extends ConsumerStatefulWidget {
  const ReferralDashboardScreen({
    super.key,
    this.initialClaimCode,
  });

  static const Key copyCodeButtonKey =
      ValueKey<String>('referral_copy_code_btn');
  static const Key shareLinkButtonKey =
      ValueKey<String>('referral_share_link_btn');
  static const Key shareWhatsappButtonKey =
      ValueKey<String>('referral_share_whatsapp_btn');
  static const Key claimInputFieldKey =
      ValueKey<String>('referral_claim_input_field');
  static const Key claimApplyButtonKey =
      ValueKey<String>('referral_claim_apply_btn');

  final String? initialClaimCode;

  @override
  ConsumerState<ReferralDashboardScreen> createState() =>
      _ReferralDashboardScreenState();
}

class _ReferralDashboardScreenState
    extends ConsumerState<ReferralDashboardScreen> {
  final TextEditingController _claimController = TextEditingController();
  bool _isClaiming = false;

  @override
  void initState() {
    super.initState();
    final prefilled = PendingReferralCodeNotifier.sanitizeCode(
          widget.initialClaimCode,
        ) ??
        ref.read(pendingReferralCodeProvider);
    if (prefilled != null && prefilled.isNotEmpty) {
      _claimController.text = prefilled;
    }
  }

  @override
  void dispose() {
    _claimController.dispose();
    super.dispose();
  }

  Future<void> _copyCode(String code, AppLocalizations l10n) async {
    await Clipboard.setData(ClipboardData(text: code));
    if (!mounted) return;
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(
        content: Text(l10n.meReferralCodeCopied(code)),
      ),
    );
  }

  Future<void> _shareInvite(
    MeReferralSummary summary,
    AppLocalizations l10n,
  ) async {
    final msg = summary.shareMessage.resolve(l10n);
    await Share.share(msg);
  }

  Future<void> _shareViaWhatsApp(
    MeReferralSummary summary,
    AppLocalizations l10n,
  ) async {
    final msg = summary.shareMessage.resolve(l10n);
    final waUri = Uri.parse(
      'https://wa.me/?text=${Uri.encodeComponent(msg)}',
    );
    try {
      final launched = await launchUrl(
        waUri,
        mode: LaunchMode.externalApplication,
      );
      if (!launched) {
        await Share.share(msg);
      }
    } on Object {
      await Share.share(msg);
    }
  }

  Future<void> _submitClaim(AppLocalizations l10n) async {
    final sanitized =
        PendingReferralCodeNotifier.sanitizeCode(_claimController.text);
    if (sanitized == null || _isClaiming) {
      if (sanitized == null && mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(
            content: Text(l10n.meReferralCodeInvalid),
          ),
        );
      }
      return;
    }

    setState(() => _isClaiming = true);
    try {
      final res =
          await ref.read(meReferralsProvider.notifier).claimCode(sanitized);
      ref.read(pendingReferralCodeProvider.notifier).clear();
      _claimController.clear();
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(
          content: Text(
            res.message.isNotEmpty
                ? res.message
                : l10n.meReferralCodeApplied,
          ),
        ),
      );
    } on AppFailure catch (failure) {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(
          content: Text(
            failure.displayMessage.isNotEmpty
                ? failure.displayMessage
                : l10n.meReferralCodeApplyError,
          ),
        ),
      );
    } on Object {
      if (!mounted) return;
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(
          content: Text(l10n.meReferralCodeApplyError),
        ),
      );
    } finally {
      if (mounted) {
        setState(() => _isClaiming = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final l10n = AppLocalizations.of(context);
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final referralsAsync = ref.watch(meReferralsProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(l10n.meTileReferrals),
      ),
      body: referralsAsync.when(
        loading: () => const Center(child: SxLoadingMark()),
        error: (_, __) => Center(
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.xl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                const Icon(
                  Icons.error_outline_rounded,
                  size: 40,
                  color: SellOxColors.dangerRed,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  l10n.meReferralLoadError,
                  style: ext.typography.title,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.md),
                FilledButton(
                  onPressed: () =>
                      ref.read(meReferralsProvider.notifier).refresh(),
                  child: Text(l10n.meRetry),
                ),
              ],
            ),
          ),
        ),
        data: (summary) {
          final milestones = summary.milestones.isNotEmpty
              ? summary.milestones
              : ReferralMilestone.defaultLadder(
                  qualifiedReferralsCount: summary.qualifiedReferralsCount,
                  tier3ExpiresAt: summary.monthlyAdsBonusExpiresAt,
                );

          return RefreshIndicator(
            onRefresh: () => ref.read(meReferralsProvider.notifier).refresh(),
            child: ListView(
              physics: const AlwaysScrollableScrollPhysics(),
              padding: const EdgeInsets.all(SellOxSpacing.lg),
              children: <Widget>[
                // 1. Invite Hero Card
                _InviteHeroCard(
                  summary: summary,
                  l10n: l10n,
                  isDark: isDark,
                  ext: ext,
                  onCopyCode: () => _copyCode(summary.referralCode, l10n),
                  onShareLink: () => _shareInvite(summary, l10n),
                  onShareWhatsApp: () => _shareViaWhatsApp(summary, l10n),
                ),

                const SizedBox(height: SellOxSpacing.md),

                // 2. Live Rewards Summary Strip
                _LiveRewardsSummaryCard(
                  summary: summary,
                  l10n: l10n,
                  isDark: isDark,
                  ext: ext,
                  locale: locale,
                ),

                // 3. Optional Claim Friend's Code Card (when canClaimCode == true)
                if (summary.canClaimCode) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  _ClaimCodeCard(
                    controller: _claimController,
                    isClaiming: _isClaiming,
                    l10n: l10n,
                    ext: ext,
                    onApply: () => _submitClaim(l10n),
                  ),
                ] else if (summary.referredByCode != null &&
                    summary.referredByCode!.isNotEmpty) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  _ReferredByPill(
                    referredByCode: summary.referredByCode!,
                    l10n: l10n,
                    isDark: isDark,
                    ext: ext,
                  ),
                ],

                const SizedBox(height: SellOxSpacing.lg),

                // 4. 3-Step Visual Milestone Ladder
                Text(
                  l10n.meReferralMilestonesTitle,
                  style: ext.typography.h2,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                for (final m in milestones) ...<Widget>[
                  _MilestoneCard(
                    milestone: m,
                    l10n: l10n,
                    isDark: isDark,
                    ext: ext,
                    locale: locale,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                ],

                // 5. Recent Referrals List (when non-empty)
                if (summary.recentReferrals.isNotEmpty) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  Text(
                    l10n.meReferralRecentTitle,
                    style: ext.typography.h2,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  Card(
                    margin: EdgeInsets.zero,
                    child: Column(
                      children: <Widget>[
                        for (var i = 0;
                            i < summary.recentReferrals.length;
                            i++) ...<Widget>[
                          if (i > 0) const Divider(height: 1),
                          _RecentReferralTile(
                            entry: summary.recentReferrals[i],
                            l10n: l10n,
                            isDark: isDark,
                            ext: ext,
                            locale: locale,
                          ),
                        ],
                      ],
                    ),
                  ),
                ],

                const SizedBox(height: SellOxSpacing.xxl),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _InviteHeroCard extends StatelessWidget {
  const _InviteHeroCard({
    required this.summary,
    required this.l10n,
    required this.isDark,
    required this.ext,
    required this.onCopyCode,
    required this.onShareLink,
    required this.onShareWhatsApp,
  });

  final MeReferralSummary summary;
  final AppLocalizations l10n;
  final bool isDark;
  final SellOxModeThemeExtension ext;
  final VoidCallback onCopyCode;
  final VoidCallback onShareLink;
  final VoidCallback onShareWhatsApp;

  @override
  Widget build(BuildContext context) {
    final amberSoft = isDark
        ? SellOxColors.goldAmberSoftDark
        : SellOxColors.goldAmberSoftLight;
    final amberText = isDark
        ? SellOxColors.goldAmberTextDark
        : SellOxColors.goldAmberTextLight;

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.xs,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                Container(
                  padding: const EdgeInsets.all(SellOxSpacing.sm),
                  decoration: BoxDecoration(
                    color: amberSoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                  ),
                  child: Icon(
                    Icons.card_giftcard_rounded,
                    color: amberText,
                    size: 24,
                  ),
                ),
                Text(
                  l10n.meReferralHeroTitle,
                  style: ext.typography.h2,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              l10n.meReferralHeroSubtitle,
              style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.lg),

            // Large Referral Code Pill with one-tap Copy
            InkWell(
              key: ReferralDashboardScreen.copyCodeButtonKey,
              onTap: onCopyCode,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.lg,
                  vertical: SellOxSpacing.md,
                ),
                decoration: BoxDecoration(
                  color: ext.primarySoft,
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                  border: Border.all(
                    color: ext.primary.withValues(alpha: 0.4),
                    width: 1.5,
                  ),
                ),
                child: Wrap(
                  alignment: WrapAlignment.spaceBetween,
                  crossAxisAlignment: WrapCrossAlignment.center,
                  spacing: SellOxSpacing.sm,
                  runSpacing: SellOxSpacing.xs,
                  children: <Widget>[
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Text(
                          l10n.meReferralYourCodeLabel,
                          style: ext.typography.caption.copyWith(
                            color: ext.badgeText,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          summary.referralCode,
                          style: ext.typography.mono.copyWith(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.5,
                            color: ext.badgeText,
                          ),
                        ),
                      ],
                    ),
                    Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Icon(
                          Icons.copy_rounded,
                          size: 18,
                          color: ext.badgeText,
                        ),
                        const SizedBox(width: SellOxSpacing.xs),
                        Flexible(
                          child: Text(
                            l10n.meReferralCopyCode,
                            style: ext.typography.title.copyWith(
                              color: ext.badgeText,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),

            const SizedBox(height: SellOxSpacing.md),

            // Share Invite Link + Share via WhatsApp
            FilledButton.icon(
              key: ReferralDashboardScreen.shareLinkButtonKey,
              onPressed: onShareLink,
              style: FilledButton.styleFrom(
                minimumSize:
                    const Size(double.infinity, SellOxSpacing.touchMin),
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.md,
                ),
              ),
              icon: const Icon(Icons.share_rounded),
              label: Text(
                l10n.meReferralShareInviteLink,
                textAlign: TextAlign.center,
              ),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            OutlinedButton.icon(
              key: ReferralDashboardScreen.shareWhatsappButtonKey,
              onPressed: onShareWhatsApp,
              style: OutlinedButton.styleFrom(
                minimumSize:
                    const Size(double.infinity, SellOxSpacing.touchMin),
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.md,
                ),
              ),
              icon: const Icon(
                Icons.chat_rounded,
                color: SellOxColors.verifiedGreen,
              ),
              label: Text(
                l10n.meReferralShareWhatsApp,
                textAlign: TextAlign.center,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LiveRewardsSummaryCard extends StatelessWidget {
  const _LiveRewardsSummaryCard({
    required this.summary,
    required this.l10n,
    required this.isDark,
    required this.ext,
    required this.locale,
  });

  final MeReferralSummary summary;
  final AppLocalizations l10n;
  final bool isDark;
  final SellOxModeThemeExtension ext;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final bonusExpiry = summary.monthlyAdsBonusExpiresAt;
    final formattedExpiry = bonusExpiry != null
        ? DateFormat.yMMMd(locale.languageCode).format(bonusExpiry.toLocal())
        : null;

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(
              l10n.meReferralLiveRewardsTitle,
              style: ext.typography.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.md),

            // Metric 1: Monthly Ad Limit (20 -> 50 -> 60)
            _SummaryRow(
              icon: Icons.inventory_2_outlined,
              iconColor: ext.primary,
              label: l10n.meReferralMonthlyAdLimitLabel,
              value: l10n.meReferralMonthlyAdLimitValue(summary.monthlyAdsLimit),
              subtitle: summary.monthlyAdsBonus > 0 && formattedExpiry != null
                  ? l10n.meReferralBonusActiveUntil(
                      summary.monthlyAdsBonus,
                      formattedExpiry,
                    )
                  : l10n.meReferralBaseLimitSubtitle,
              ext: ext,
            ),
            const Divider(height: SellOxSpacing.xl),

            // Metric 2: Free 5-Day Boost Credits
            _SummaryRow(
              icon: Icons.rocket_launch_outlined,
              iconColor: SellOxColors.goldAmber,
              label: l10n.meReferralFreeBoostCreditsLabel(
                summary.boostDurationDays,
              ),
              value: l10n.meReferralBoostCreditsAvailable(
                summary.boostCreditsAvailable,
              ),
              subtitle: l10n.meReferralBoostCreditsTotal(
                summary.boostCreditsTotal,
              ),
              ext: ext,
            ),
            const Divider(height: SellOxSpacing.xl),

            // Metric 3: Verified Referrals
            _SummaryRow(
              icon: Icons.verified_user_outlined,
              iconColor: SellOxColors.verifiedGreen,
              label: l10n.meReferralVerifiedLabel,
              value: l10n.meReferralJoinedCount(
                summary.qualifiedReferralsCount,
              ),
              subtitle: summary.pendingReferralsCount > 0
                  ? l10n.meReferralPendingVerification(
                      summary.pendingReferralsCount,
                    )
                  : l10n.meReferralPhoneVerifiedFriends,
              ext: ext,
            ),
          ],
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  const _SummaryRow({
    required this.icon,
    required this.iconColor,
    required this.label,
    required this.value,
    required this.subtitle,
    required this.ext,
  });

  final IconData icon;
  final Color iconColor;
  final String label;
  final String value;
  final String subtitle;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Container(
          width: 38,
          height: 38,
          decoration: BoxDecoration(
            color: iconColor.withValues(alpha: 0.14),
            borderRadius: BorderRadius.circular(SellOxRadius.sm),
          ),
          child: Icon(icon, color: iconColor, size: 20),
        ),
        const SizedBox(width: SellOxSpacing.md),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                spacing: SellOxSpacing.sm,
                runSpacing: 2,
                children: <Widget>[
                  Text(
                    label,
                    style: ext.typography.bodySm.copyWith(
                      fontWeight: FontWeight.w600,
                    ),
                    textHeightBehavior:
                        SellOxTypography.safeTextHeightBehavior,
                  ),
                  Text(
                    value,
                    style: ext.typography.title.copyWith(
                      fontFeatures: const <FontFeature>[
                        FontFeature.tabularFigures(),
                      ],
                    ),
                    textHeightBehavior:
                        SellOxTypography.safeTextHeightBehavior,
                  ),
                ],
              ),
              const SizedBox(height: 2),
              Text(
                subtitle,
                style: ext.typography.caption.copyWith(
                  color: ext.inkSecondary,
                ),
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _ClaimCodeCard extends StatelessWidget {
  const _ClaimCodeCard({
    required this.controller,
    required this.isClaiming,
    required this.l10n,
    required this.ext,
    required this.onApply,
  });

  final TextEditingController controller;
  final bool isClaiming;
  final AppLocalizations l10n;
  final SellOxModeThemeExtension ext;
  final VoidCallback onApply;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(
              l10n.meReferralClaimTitle,
              style: ext.typography.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              l10n.meReferralClaimSubtitle,
              style: ext.typography.caption.copyWith(color: ext.inkSecondary),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.md),
            TextField(
              key: ReferralDashboardScreen.claimInputFieldKey,
              controller: controller,
              enabled: !isClaiming,
              textCapitalization: TextCapitalization.characters,
              style: ext.typography.mono,
              decoration: InputDecoration(
                hintText: 'SX-XXXXXX',
                labelText: l10n.meReferralCodeFieldLabel,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                ),
              ),
              onSubmitted: (_) => onApply(),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            FilledButton.tonalIcon(
              key: ReferralDashboardScreen.claimApplyButtonKey,
              onPressed: isClaiming ? null : onApply,
              style: FilledButton.styleFrom(
                minimumSize:
                    const Size(double.infinity, SellOxSpacing.touchMin),
              ),
              icon: isClaiming
                  ? const SizedBox(
                      width: 16,
                      height: 16,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Icon(Icons.check_circle_outline_rounded, size: 18),
              label: Text(
                l10n.meReferralApplyCode,
                textAlign: TextAlign.center,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ReferredByPill extends StatelessWidget {
  const _ReferredByPill({
    required this.referredByCode,
    required this.l10n,
    required this.isDark,
    required this.ext,
  });

  final String referredByCode;
  final AppLocalizations l10n;
  final bool isDark;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? SellOxColors.verifiedGreenSoftDark
        : SellOxColors.verifiedGreenSoftLight;
    final fg = isDark
        ? SellOxColors.verifiedGreenTextDark
        : SellOxColors.verifiedGreenTextLight;

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
      ),
      child: Row(
        children: <Widget>[
          Icon(Icons.verified_rounded, size: 18, color: fg),
          const SizedBox(width: SellOxSpacing.sm),
          Expanded(
            child: Text(
              l10n.meReferralReferredWith(referredByCode),
              style: ext.typography.bodySm.copyWith(
                color: fg,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MilestoneCard extends StatelessWidget {
  const _MilestoneCard({
    required this.milestone,
    required this.l10n,
    required this.isDark,
    required this.ext,
    required this.locale,
  });

  final ReferralMilestone milestone;
  final AppLocalizations l10n;
  final bool isDark;
  final SellOxModeThemeExtension ext;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final status = milestone.status;
    final (badgeBg, badgeFg, badgeLabel, barColor) = switch (status) {
      ReferralMilestoneStatus.unlocked => (
          isDark
              ? SellOxColors.verifiedGreenSoftDark
              : SellOxColors.verifiedGreenSoftLight,
          isDark
              ? SellOxColors.verifiedGreenTextDark
              : SellOxColors.verifiedGreenTextLight,
          l10n.meReferralMilestoneUnlocked,
          SellOxColors.verifiedGreen,
        ),
      ReferralMilestoneStatus.inProgress => (
          isDark
              ? SellOxColors.goldAmberSoftDark
              : SellOxColors.goldAmberSoftLight,
          isDark
              ? SellOxColors.goldAmberTextDark
              : SellOxColors.goldAmberTextLight,
          l10n.meReferralMilestoneInProgress(
            milestone.currentProgress,
            milestone.requiredReferrals,
          ),
          SellOxColors.goldAmber,
        ),
      ReferralMilestoneStatus.locked => (
          ext.surfaceMuted,
          ext.inkSecondary,
          l10n.meReferralMilestoneLocked,
          ext.inkMuted,
        ),
    };

    final expiryText = milestone.expiresAt != null
        ? DateFormat.yMMMd(locale.languageCode)
            .format(milestone.expiresAt!.toLocal())
        : null;

    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.xs,
              children: <Widget>[
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.sm,
                    vertical: 2,
                  ),
                  decoration: BoxDecoration(
                    color: ext.primarySoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                  child: Text(
                    l10n.meReferralMilestoneStep(milestone.tier),
                    style: ext.typography.caption.copyWith(
                      color: ext.badgeText,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.sm,
                    vertical: 3,
                  ),
                  decoration: BoxDecoration(
                    color: badgeBg,
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                  child: Text(
                    badgeLabel,
                    style: ext.typography.caption.copyWith(
                      color: badgeFg,
                      fontWeight: FontWeight.w700,
                      fontFeatures: const <FontFeature>[
                        FontFeature.tabularFigures(),
                      ],
                    ),
                    textHeightBehavior:
                        SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              milestone.title.resolve(l10n),
              style: ext.typography.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              milestone.description.resolve(l10n),
              style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            if (expiryText != null) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                l10n.meReferralActiveUntil(expiryText),
                style: ext.typography.caption.copyWith(
                  color: badgeFg,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
            const SizedBox(height: SellOxSpacing.md),
            ClipRRect(
              borderRadius: BorderRadius.circular(SellOxRadius.pill),
              child: LinearProgressIndicator(
                value: milestone.progressRatio,
                minHeight: 7,
                backgroundColor: ext.surfaceMuted,
                valueColor: AlwaysStoppedAnimation<Color>(barColor),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _RecentReferralTile extends StatelessWidget {
  const _RecentReferralTile({
    required this.entry,
    required this.l10n,
    required this.isDark,
    required this.ext,
    required this.locale,
  });

  final RecentReferralEntry entry;
  final AppLocalizations l10n;
  final bool isDark;
  final SellOxModeThemeExtension ext;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final qualified = entry.isQualified;
    final chipBg = qualified
        ? (isDark
            ? SellOxColors.verifiedGreenSoftDark
            : SellOxColors.verifiedGreenSoftLight)
        : (isDark
            ? SellOxColors.cautionAmberSoftDark
            : SellOxColors.cautionAmberSoftLight);
    final chipFg = qualified
        ? (isDark
            ? SellOxColors.verifiedGreenTextDark
            : SellOxColors.verifiedGreenTextLight)
        : (isDark
            ? SellOxColors.cautionAmberTextDark
            : SellOxColors.cautionAmberTextLight);
    final chipLabel = qualified
        ? l10n.meReferralStatusVerified
        : l10n.meReferralStatusPendingPhone;

    final rawDate = entry.qualifiedAt ?? entry.createdAt;
    final dateText = rawDate != null
        ? DateFormat.yMMMd(locale.languageCode).format(rawDate.toLocal())
        : null;

    return Padding(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      child: Row(
        children: <Widget>[
          CircleAvatar(
            radius: 18,
            backgroundColor: ext.primarySoft,
            child: Icon(
              qualified
                  ? Icons.how_to_reg_rounded
                  : Icons.hourglass_top_rounded,
              size: 18,
              color: ext.primary,
            ),
          ),
          const SizedBox(width: SellOxSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  entry.inviteeDisplayNameMasked,
                  style: ext.typography.title,
                ),
                if (dateText != null)
                  Text(
                    dateText,
                    style: ext.typography.caption.copyWith(
                      color: ext.inkSecondary,
                    ),
                  ),
              ],
            ),
          ),
          const SizedBox(width: SellOxSpacing.sm),
          Flexible(
            child: Container(
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.sm,
                vertical: 3,
              ),
              decoration: BoxDecoration(
                color: chipBg,
                borderRadius: BorderRadius.circular(SellOxRadius.pill),
              ),
              child: Text(
                chipLabel,
                style: ext.typography.caption.copyWith(
                  color: chipFg,
                  fontWeight: FontWeight.w700,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
