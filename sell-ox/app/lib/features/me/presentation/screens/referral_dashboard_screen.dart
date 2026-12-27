import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:intl/intl.dart';
import 'package:sellox/core/api/app_failure.dart';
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

  Future<void> _copyCode(String code, bool isMl) async {
    await Clipboard.setData(ClipboardData(text: code));
    if (!mounted) return;
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(
        content: Text(
          isMl
              ? 'റഫറൽ കോഡ് $code പകർത്തി!'
              : 'Referral code $code copied!',
        ),
      ),
    );
  }

  Future<void> _shareInvite(MeReferralSummary summary, bool isMl) async {
    final msg = summary.shareMessage.resolve(isMl: isMl);
    await Share.share(msg);
  }

  Future<void> _shareViaWhatsApp(MeReferralSummary summary, bool isMl) async {
    final msg = summary.shareMessage.resolve(isMl: isMl);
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

  Future<void> _submitClaim(bool isMl) async {
    final sanitized =
        PendingReferralCodeNotifier.sanitizeCode(_claimController.text);
    if (sanitized == null || _isClaiming) {
      if (sanitized == null && mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(
            content: Text(
              isMl
                  ? 'സാധുവായ റഫറൽ കോഡ് നൽകുക (ഉദാ. SX-ABC123)'
                  : 'Enter a valid referral code (e.g. SX-ABC123)',
            ),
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
                : (isMl
                    ? 'റഫറൽ കോഡ് വിജയകരമായി ചേർത്തു!'
                    : 'Referral code applied successfully!'),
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
                : (isMl
                    ? 'റഫറൽ കോഡ് ചേർക്കാനായില്ല'
                    : 'Could not apply referral code.'),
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
          content: Text(
            isMl
                ? 'റഫറൽ കോഡ് ചേർക്കാനായില്ല'
                : 'Could not apply referral code.',
          ),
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
    final isMl = locale.languageCode == 'ml';
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final referralsAsync = ref.watch(meReferralsProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(
          isMl ? 'റഫറൽ & സൗജന്യ ബൂസ്റ്റുകൾ' : 'Refer & Free Boosts',
        ),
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
                  isMl
                      ? 'റഫറൽ വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല'
                      : 'Could not load referral rewards',
                  style: ext.typography.title,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.md),
                FilledButton(
                  onPressed: () =>
                      ref.read(meReferralsProvider.notifier).refresh(),
                  child: Text(isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry'),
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
                  isMl: isMl,
                  isDark: isDark,
                  ext: ext,
                  onCopyCode: () => _copyCode(summary.referralCode, isMl),
                  onShareLink: () => _shareInvite(summary, isMl),
                  onShareWhatsApp: () => _shareViaWhatsApp(summary, isMl),
                ),

                const SizedBox(height: SellOxSpacing.md),

                // 2. Live Rewards Summary Strip
                _LiveRewardsSummaryCard(
                  summary: summary,
                  isMl: isMl,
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
                    isMl: isMl,
                    ext: ext,
                    onApply: () => _submitClaim(isMl),
                  ),
                ] else if (summary.referredByCode != null &&
                    summary.referredByCode!.isNotEmpty) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  _ReferredByPill(
                    referredByCode: summary.referredByCode!,
                    isMl: isMl,
                    isDark: isDark,
                    ext: ext,
                  ),
                ],

                const SizedBox(height: SellOxSpacing.lg),

                // 4. 3-Step Visual Milestone Ladder
                Text(
                  isMl ? '3-ഘട്ട റഫറൽ നേട്ടങ്ങൾ' : '3-Step Reward Milestones',
                  style: ext.typography.h2,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                for (final m in milestones) ...<Widget>[
                  _MilestoneCard(
                    milestone: m,
                    isMl: isMl,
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
                    isMl ? 'അടുത്തിടെ ചേർന്ന സുഹൃത്തുക്കൾ' : 'Recent Referrals',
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
                            isMl: isMl,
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
    required this.isMl,
    required this.isDark,
    required this.ext,
    required this.onCopyCode,
    required this.onShareLink,
    required this.onShareWhatsApp,
  });

  final MeReferralSummary summary;
  final bool isMl;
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
                  isMl
                      ? 'സുഹൃത്തുക്കളെ ക്ഷണിക്കൂ, സൗജന്യ ബൂസ്റ്റുകൾ നേടൂ'
                      : 'Invite Friends & Unlock Free Boosts',
                  style: ext.typography.h2,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              isMl
                  ? 'സുഹൃത്തുക്കൾ ഫോൺ നമ്പർ സ്ഥിരീകരിച്ച് Sell-Ox-ൽ ചേരുമ്പോൾ നിങ്ങൾക്ക് മാസം 60 പരസ്യങ്ങൾ വരെയും 5 സൗജന്യ 5-ദിവസത്തെ Promoted ബൂസ്റ്റുകളും ലഭിക്കും!'
                  : 'When your friends join Sell-Ox and verify their phone, you get +5 ads/month for each friend (up to 255) and 3 free 5-day boosts for every 3rd friend!',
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
                          isMl ? 'നിങ്ങളുടെ റഫറൽ കോഡ്' : 'YOUR REFERRAL CODE',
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
                            isMl ? 'കോഡ് പകർത്തുക' : 'Copy Code',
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
                isMl ? 'ക്ഷണ ലിങ്ക് പങ്കിടുക' : 'Share Invite Link',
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
                isMl ? 'WhatsApp വഴി പങ്കിടുക' : 'Share via WhatsApp',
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
    required this.isMl,
    required this.isDark,
    required this.ext,
    required this.locale,
  });

  final MeReferralSummary summary;
  final bool isMl;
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
              isMl ? 'നിങ്ങളുടെ റിവാർഡ് സംഗ്രഹം' : 'Your Live Rewards',
              style: ext.typography.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.md),

            // Metric 1: Monthly Ad Limit (20 -> 50 -> 60)
            _SummaryRow(
              icon: Icons.inventory_2_outlined,
              iconColor: ext.primary,
              label: isMl ? 'പ്രതിമാസ പരസ്യ പരിധി' : 'Monthly Ad Limit',
              value: isMl
                  ? '${summary.monthlyAdsLimit} / മാസം'
                  : '${summary.monthlyAdsLimit} / month',
              subtitle: summary.monthlyAdsBonus > 0 && formattedExpiry != null
                  ? (isMl
                      ? '+${summary.monthlyAdsBonus}/മാസം ബോണസ് $formattedExpiry വരെ സജീവം'
                      : '+${summary.monthlyAdsBonus}/mo bonus active until $formattedExpiry')
                  : (isMl
                      ? '5 പരസ്യങ്ങൾ / മാസം + സുഹൃത്തിന് 5'
                      : '5 ads / month + 5 per friend'),
              ext: ext,
            ),
            const Divider(height: SellOxSpacing.xl),

            // Metric 2: Free 5-Day Boost Credits
            _SummaryRow(
              icon: Icons.rocket_launch_outlined,
              iconColor: SellOxColors.goldAmber,
              label: isMl
                  ? 'സൗജന്യ ${summary.boostDurationDays}-ദിവസ ബൂസ്റ്റുകൾ'
                  : 'Free ${summary.boostDurationDays}-Day Boost Credits',
              value: isMl
                  ? '${summary.boostCreditsAvailable} ലഭ്യമാണ്'
                  : '${summary.boostCreditsAvailable} available',
              subtitle: isMl
                  ? 'ആകെ നേടിയത്: ${summary.boostCreditsTotal}'
                  : 'Out of ${summary.boostCreditsTotal} unlocked',
              ext: ext,
            ),
            const Divider(height: SellOxSpacing.xl),

            // Metric 3: Verified Referrals
            _SummaryRow(
              icon: Icons.verified_user_outlined,
              iconColor: SellOxColors.verifiedGreen,
              label: isMl ? 'സ്ഥിരീകരിച്ച റഫറലുകൾ' : 'Verified Referrals',
              value: isMl
                  ? '${summary.qualifiedReferralsCount} ചേർന്നു'
                  : '${summary.qualifiedReferralsCount} joined',
              subtitle: summary.pendingReferralsCount > 0
                  ? (isMl
                      ? '+${summary.pendingReferralsCount} ഫോൺ സ്ഥിരീകരണം ബാക്കി'
                      : '+${summary.pendingReferralsCount} pending phone verification')
                  : (isMl
                      ? 'ഫോൺ സ്ഥിരീകരിച്ച സുഹൃത്തുക്കൾ'
                      : 'Phone-verified friends'),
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
    required this.isMl,
    required this.ext,
    required this.onApply,
  });

  final TextEditingController controller;
  final bool isClaiming;
  final bool isMl;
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
              isMl
                  ? 'സുഹൃത്തിന്റെ റഫറൽ കോഡ് ഉണ്ടോ?'
                  : "Claim a Friend's Referral Code",
              style: ext.typography.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              isMl
                  ? 'നിങ്ങളെ ക്ഷണിച്ച സുഹൃത്തിന്റെ SX-XXXXXX കോഡ് ഇവിടെ നൽകുക.'
                  : 'Enter the SX-XXXXXX invite code shared by your friend.',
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
                labelText: isMl ? 'റഫറൽ കോഡ്' : 'Referral Code',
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
                isMl ? 'കോഡ് പ്രയോഗിക്കുക' : 'Apply Code',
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
    required this.isMl,
    required this.isDark,
    required this.ext,
  });

  final String referredByCode;
  final bool isMl;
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
              isMl
                  ? 'റഫറൽ കോഡ് ഉപയോഗിച്ചു: $referredByCode'
                  : 'Referred with code: $referredByCode',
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
    required this.isMl,
    required this.isDark,
    required this.ext,
    required this.locale,
  });

  final ReferralMilestone milestone;
  final bool isMl;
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
          isMl ? 'അൺലോക്ക് ചെയ്തു ✓' : 'Unlocked ✓',
          SellOxColors.verifiedGreen,
        ),
      ReferralMilestoneStatus.inProgress => (
          isDark
              ? SellOxColors.goldAmberSoftDark
              : SellOxColors.goldAmberSoftLight,
          isDark
              ? SellOxColors.goldAmberTextDark
              : SellOxColors.goldAmberTextLight,
          isMl
              ? 'പുരോഗതിയിൽ (${milestone.currentProgress}/${milestone.requiredReferrals})'
              : 'In Progress (${milestone.currentProgress}/${milestone.requiredReferrals})',
          SellOxColors.goldAmber,
        ),
      ReferralMilestoneStatus.locked => (
          ext.surfaceMuted,
          ext.inkSecondary,
          isMl ? 'ലോക്ക് ചെയ്തിരിക്കുന്നു' : 'Locked',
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
                    isMl
                        ? 'ഘട്ടം ${milestone.tier}'
                        : 'Step ${milestone.tier}',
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
              milestone.title.resolve(isMl: isMl),
              style: ext.typography.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              milestone.description.resolve(isMl: isMl),
              style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            if (expiryText != null) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                isMl
                    ? 'കാലാവധി: $expiryText വരെ'
                    : 'Active until $expiryText',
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
    required this.isMl,
    required this.isDark,
    required this.ext,
    required this.locale,
  });

  final RecentReferralEntry entry;
  final bool isMl;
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
        ? (isMl ? 'സ്ഥിരീകരിച്ചു' : 'Verified')
        : (isMl ? 'ഫോൺ ബാക്കി' : 'Pending Phone');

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
