import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:share_plus/share_plus.dart';

/// Boost plan model aligned to `packages/contracts/src/dto/boosts.ts`
/// (`P2-APP-09`).
@immutable
class BoostPlanOption {
  const BoostPlanOption({
    required this.planCode,
    required this.nameEn,
    required this.nameMl,
    required this.durationDays,
    required this.priceInr,
    required this.features,
    this.recommended = false,
  });

  final String planCode;
  final String nameEn;
  final String nameMl;
  final int durationDays;
  final int priceInr;
  final List<String> features;
  final bool recommended;

  String localizedName(Locale locale) =>
      locale.languageCode == 'ml' ? nameMl : nameEn;

  static const List<BoostPlanOption> defaults = <BoostPlanOption>[
    BoostPlanOption(
      planCode: 'BOOST_3D',
      nameEn: '3-Day Boost',
      nameMl: '3 ദിവസത്തെ ബൂസ്റ്റ്',
      durationDays: 3,
      priceInr: 99,
      features: <String>['Higher placement in browse & search'],
    ),
    BoostPlanOption(
      planCode: 'BOOST_7D',
      nameEn: '7-Day Boost',
      nameMl: '7 ദിവസത്തെ ബൂസ്റ്റ്',
      durationDays: 7,
      priceInr: 199,
      recommended: true,
      features: <String>[
        'Priority placement for 7 days',
        'Promoted label on cards',
      ],
    ),
    BoostPlanOption(
      planCode: 'TOP_7D',
      nameEn: 'Top Slot (7 Days)',
      nameMl: 'ടോപ്പ് സ്ലോട്ട് (7 ദിവസം)',
      durationDays: 7,
      priceInr: 349,
      features: <String>[
        'Top sponsored slot rotation',
        'Maximum local visibility',
      ],
    ),
  ];
}

/// Compact `"Coming soon"` pill badge for features not yet enabled for users.
class ComingSoonBadge extends StatelessWidget {
  const ComingSoonBadge({
    super.key,
    this.locale = const Locale('en'),
  });

  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark
        ? SellOxColors.goldAmberSoftDark
        : SellOxColors.goldAmberSoftLight;
    final fg = isDark
        ? SellOxColors.goldAmberTextDark
        : SellOxColors.goldAmberTextLight;
    final label = locale.languageCode == 'ml' ? 'ഉടൻ വരുന്നു' : 'Coming soon';
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: 3,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(
          color: SellOxColors.goldAmberRim.withValues(alpha: 0.5),
        ),
      ),
      child: Text(
        label,
        style: type.badge.copyWith(color: fg, fontSize: 11),
        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
      ),
    );
  }
}

/// `"Promoted"` badge styled with Sell-Ox gold-amber tokens (`P2-APP-09`).
class PromotedBadge extends StatelessWidget {
  const PromotedBadge({
    super.key,
    this.locale = const Locale('en'),
  });

  /// Fairness cap shown alongside promoted placement copy.
  static const int maxPerPage = 2;

  static String pageCapNotice({Locale locale = const Locale('en')}) =>
      locale.languageCode == 'ml'
          ? 'ഓരോ പേജിലും പരമാവധി <= $maxPerPage പ്രമോട്ട് ചെയ്ത ലിസ്റ്റിംഗുകൾ മാത്രം.'
          : 'Promoted listings are capped at <= $maxPerPage per page.';

  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark
        ? SellOxColors.goldAmberSoftDark
        : SellOxColors.goldAmberSoftLight;
    final fg = isDark
        ? SellOxColors.goldAmberTextDark
        : SellOxColors.goldAmberTextLight;
    final label = locale.languageCode == 'ml' ? 'പ്രമോട്ട്' : 'Promoted';
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );

    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: SellOxSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(
          color: SellOxColors.goldAmberRim.withValues(alpha: 0.65),
        ),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(Icons.campaign_outlined, size: 14, color: fg),
          const SizedBox(width: SellOxSpacing.xs),
          Text(
            label,
            style: type.badge.copyWith(color: fg),
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
        ],
      ),
    );
  }
}

/// Boost plan picker & checkout sheet (`BOOST_3D`, `BOOST_7D`, `TOP_7D`) with
/// `"Promoted"` badge and `<= 2`/page cap notice (`P2-APP-09`).
class BoostPlanPickerSheet extends StatefulWidget {
  const BoostPlanPickerSheet({
    super.key,
    required this.listingTitle,
    required this.onConfirm,
    this.plans = BoostPlanOption.defaults,
    this.initialPlanCode = 'BOOST_7D',
    this.locale = const Locale('en'),
  });

  final String listingTitle;
  final List<BoostPlanOption> plans;
  final String initialPlanCode;
  final ValueChanged<BoostPlanOption> onConfirm;
  final Locale locale;

  static Future<BoostPlanOption?> show(
    BuildContext context, {
    required String listingTitle,
    List<BoostPlanOption> plans = BoostPlanOption.defaults,
    String initialPlanCode = 'BOOST_7D',
    Locale locale = const Locale('en'),
  }) {
    return showModalBottomSheet<BoostPlanOption>(
      context: context,
      isScrollControlled: true,
      builder: (sheetContext) => BoostPlanPickerSheet(
        listingTitle: listingTitle,
        plans: plans,
        initialPlanCode: initialPlanCode,
        locale: locale,
        onConfirm: (plan) => Navigator.of(sheetContext).pop(plan),
      ),
    );
  }

  @override
  State<BoostPlanPickerSheet> createState() => _BoostPlanPickerSheetState();
}

class _BoostPlanPickerSheetState extends State<BoostPlanPickerSheet> {
  late String _selectedCode;

  @override
  void initState() {
    super.initState();
    final hasInitial =
        widget.plans.any((p) => p.planCode == widget.initialPlanCode);
    _selectedCode =
        hasInitial ? widget.initialPlanCode : widget.plans.first.planCode;
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isMl = widget.locale.languageCode == 'ml';
    final surface =
        isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final type = SellOxTypography.forLocale(
      widget.locale,
      inkPrimary:
          isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight,
      inkSecondary: isDark
          ? SellOxColors.inkSecondaryDark
          : SellOxColors.inkSecondaryLight,
      inkMuted: isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight,
    );

    return SafeArea(
      child: Material(
        color: surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      isMl ? 'ലിസ്റ്റിംഗ് ബൂസ്റ്റ് ചെയ്യുക' : 'Boost listing',
                      style: type.h2,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ),
                  PromotedBadge(locale: widget.locale),
                ],
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                widget.listingTitle,
                style: type.bodySm,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                PromotedBadge.pageCapNotice(locale: widget.locale),
                style: type.caption,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              ),
              const SizedBox(height: SellOxSpacing.md),
              for (final plan in widget.plans) ...<Widget>[
                _BoostPlanTile(
                  plan: plan,
                  selected: plan.planCode == _selectedCode,
                  border: border,
                  locale: widget.locale,
                  type: type,
                  onTap: () => setState(() => _selectedCode = plan.planCode),
                ),
                const SizedBox(height: SellOxSpacing.sm),
              ],
              const SizedBox(height: SellOxSpacing.sm),
              FilledButton(
                onPressed: null,
                style: FilledButton.styleFrom(
                  minimumSize:
                      const Size(double.infinity, SellOxSpacing.touchMin),
                ),
                child: Text(
                  isMl
                      ? 'പണമടച്ച ബൂസ്റ്റ് · ഉടൻ വരുന്നു'
                      : 'Paid Boost Checkout · Coming soon',
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BoostPlanTile extends StatelessWidget {
  const _BoostPlanTile({
    required this.plan,
    required this.selected,
    required this.border,
    required this.locale,
    required this.type,
    required this.onTap,
  });

  final BoostPlanOption plan;
  final bool selected;
  final Color border;
  final Locale locale;
  final SellOxTypography type;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    const accent = SellOxColors.goldAmber;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(SellOxRadius.md),
      child: Container(
        constraints: const BoxConstraints(minHeight: SellOxSpacing.touchMin),
        padding: const EdgeInsets.all(SellOxSpacing.md),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(
            color: selected ? accent : border,
            width: selected ? 2 : 1,
          ),
        ),
        child: Row(
          children: <Widget>[
            Icon(
              selected
                  ? Icons.radio_button_checked_rounded
                  : Icons.radio_button_off_rounded,
              color: selected ? accent : type.caption.color,
            ),
            const SizedBox(width: SellOxSpacing.md),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    '${plan.localizedName(locale)} (${plan.planCode})',
                    style: type.title,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  if (plan.features.isNotEmpty)
                    Text(
                      plan.features.first,
                      style: type.caption,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                ],
              ),
            ),
            const SizedBox(width: SellOxSpacing.sm),
            Text(
              InrFormatter.formatExact(plan.priceInr, locale: locale),
              style: type.title.copyWith(fontFeatures: const <FontFeature>[
                FontFeature.tabularFigures(),
              ]),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ],
        ),
      ),
    );
  }
}

/// Seller price-drop nudge card recommending a competitive price cut
/// (`P2-APP-09`).
class SellerPriceDropNudgeCard extends StatelessWidget {
  const SellerPriceDropNudgeCard({
    super.key,
    required this.currentPriceInr,
    required this.suggestedPriceInr,
    required this.onApply,
    this.onDismiss,
    this.watchersCount = 0,
    this.locale = const Locale('en'),
  });

  final int currentPriceInr;
  final int suggestedPriceInr;
  final VoidCallback onApply;
  final VoidCallback? onDismiss;
  final int watchersCount;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isMl = locale.languageCode == 'ml';
    final bg = isDark
        ? SellOxColors.greatDealSoftDark
        : SellOxColors.greatDealSoftLight;
    final fg = isDark
        ? SellOxColors.greatDealTextDark
        : SellOxColors.greatDealTextLight;
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );
    final dropInr = currentPriceInr - suggestedPriceInr;
    final formattedDrop =
        InrFormatter.formatExact(dropInr > 0 ? dropInr : 0, locale: locale);
    final formattedSuggested =
        InrFormatter.formatExact(suggestedPriceInr, locale: locale);

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(
          color: SellOxColors.greatDeal.withValues(alpha: 0.35),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(Icons.trending_down_rounded, color: fg, size: 20),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Text(
                  isMl
                      ? 'വില $formattedDrop കുറച്ചാൽ കൂടുതൽ വാങ്ങുന്നവർ എത്തും'
                      : 'Lower price by $formattedDrop to reach more buyers',
                  style: type.title,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Text(
            watchersCount > 0
                ? (isMl
                    ? 'നിർദേശിച്ച വില: $formattedSuggested • $watchersCount വാച്ചർമാർക്ക് അറിയിപ്പ് ലഭിക്കും.'
                    : 'Suggested: $formattedSuggested • Notifies $watchersCount watchers.')
                : (isMl
                    ? 'നിർദേശിച്ച വില: $formattedSuggested'
                    : 'Suggested price: $formattedSuggested'),
            style: type.bodySm,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
          const SizedBox(height: SellOxSpacing.md),
          Row(
            children: <Widget>[
              FilledButton(
                onPressed: onApply,
                style: FilledButton.styleFrom(
                  backgroundColor: SellOxColors.greatDeal,
                  foregroundColor: Colors.white,
                  minimumSize: const Size(0, SellOxSpacing.touchMin),
                ),
                child: Text(isMl ? 'വില അപ്ഡേറ്റ് ചെയ്യുക' : 'Apply price drop'),
              ),
              if (onDismiss != null) ...<Widget>[
                const SizedBox(width: SellOxSpacing.sm),
                TextButton(
                  onPressed: onDismiss,
                  style: TextButton.styleFrom(
                    foregroundColor: fg,
                    minimumSize: const Size(0, SellOxSpacing.touchMin),
                  ),
                  child: Text(isMl ? 'വേണ്ട' : 'Dismiss'),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }
}

/// Free 5-Day Referral Boost redemption & invite-to-unlock sheet shown when
/// `paidBoosts` is disabled (`false` by default). Displays **zero INR pricing**
/// and either redeems 1 earned boost credit (`boostCreditsAvailable > 0`) or
/// prompts sharing the referral invite link (`boostCreditsAvailable == 0`).
class ReferralBoostSheet extends StatefulWidget {
  const ReferralBoostSheet({
    super.key,
    required this.listingTitle,
    required this.referralSummary,
    this.onRedeemConfirm,
    this.onShareInvite,
    this.onViewMilestones,
    this.locale = const Locale('en'),
  });

  static const Key redeemButtonKey =
      ValueKey<String>('referral_boost_redeem_btn');
  static const Key shareButtonKey =
      ValueKey<String>('referral_boost_share_btn');
  static const Key milestonesButtonKey =
      ValueKey<String>('referral_boost_milestones_btn');

  final String listingTitle;
  final MeReferralSummary referralSummary;
  final Future<void> Function()? onRedeemConfirm;
  final VoidCallback? onShareInvite;
  final VoidCallback? onViewMilestones;
  final Locale locale;

  static Future<bool?> show(
    BuildContext context, {
    required String listingTitle,
    required MeReferralSummary referralSummary,
    required Future<void> Function() onRedeemConfirm,
    VoidCallback? onShareInvite,
    VoidCallback? onViewMilestones,
    Locale locale = const Locale('en'),
  }) {
    return showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetContext) => ReferralBoostSheet(
        listingTitle: listingTitle,
        referralSummary: referralSummary,
        locale: locale,
        onRedeemConfirm: () async {
          await onRedeemConfirm();
          if (sheetContext.mounted) {
            Navigator.of(sheetContext).pop(true);
          }
        },
        onShareInvite: onShareInvite,
        onViewMilestones: () {
          Navigator.of(sheetContext).pop(false);
          onViewMilestones?.call();
        },
      ),
    );
  }

  @override
  State<ReferralBoostSheet> createState() => _ReferralBoostSheetState();
}

class _ReferralBoostSheetState extends State<ReferralBoostSheet> {
  bool _isRedeeming = false;

  Future<void> _handleRedeem() async {
    if (_isRedeeming || widget.onRedeemConfirm == null) return;
    setState(() => _isRedeeming = true);
    try {
      await widget.onRedeemConfirm!();
    } finally {
      if (mounted) {
        setState(() => _isRedeeming = false);
      }
    }
  }

  void _handleShare() {
    if (widget.onShareInvite != null) {
      widget.onShareInvite!();
      return;
    }
    final isMl = widget.locale.languageCode == 'ml';
    final msg = widget.referralSummary.shareMessage.resolve(isMl: isMl);
    Share.share(msg);
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isMl = widget.locale.languageCode == 'ml';
    final surface =
        isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final amberSoft = isDark
        ? SellOxColors.goldAmberSoftDark
        : SellOxColors.goldAmberSoftLight;
    final amberText = isDark
        ? SellOxColors.goldAmberTextDark
        : SellOxColors.goldAmberTextLight;
    final greenSoft = isDark
        ? SellOxColors.verifiedGreenSoftDark
        : SellOxColors.verifiedGreenSoftLight;
    final greenText = isDark
        ? SellOxColors.verifiedGreenTextDark
        : SellOxColors.verifiedGreenTextLight;

    final type = SellOxTypography.forLocale(
      widget.locale,
      inkPrimary:
          isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight,
      inkSecondary: isDark
          ? SellOxColors.inkSecondaryDark
          : SellOxColors.inkSecondaryLight,
      inkMuted: isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight,
    );

    final summary = widget.referralSummary;
    final available = summary.boostCreditsAvailable;
    final days = summary.boostDurationDays > 0 ? summary.boostDurationDays : 5;
    final hasCredits = available > 0;
    final progressToBoosts = summary.qualifiedReferralsCount.clamp(0, 3);

    return SafeArea(
      child: Material(
        color: surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              // Header with title + gold Promoted badge (Wrap-safe for 2.0x text scale)
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.xs,
                children: <Widget>[
                  Text(
                    hasCredits
                        ? (isMl
                            ? '$days ദിവസത്തെ സൗജന്യ റഫറൽ ബൂസ്റ്റ്'
                            : '$days-Day Free Referral Boost')
                        : (isMl
                            ? 'സൗജന്യ പരസ്യ ബൂസ്റ്റുകൾ നേടൂ!'
                            : 'Unlock 5 Free 5-Day Ad Boosts by Referring Friends!'),
                    style: type.h2,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  PromotedBadge(locale: widget.locale),
                ],
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                widget.listingTitle,
                style: type.bodySm,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              ),
              const SizedBox(height: SellOxSpacing.md),

              if (hasCredits) ...<Widget>[
                Container(
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  decoration: BoxDecoration(
                    color: greenSoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    border: Border.all(
                      color: SellOxColors.goldAmberRim.withValues(alpha: 0.45),
                    ),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Wrap(
                        spacing: SellOxSpacing.sm,
                        runSpacing: SellOxSpacing.xs,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: <Widget>[
                          Icon(
                            Icons.rocket_launch_rounded,
                            size: 20,
                            color: greenText,
                          ),
                          Text(
                            isMl
                                ? 'സൗജന്യം · 1 ബൂസ്റ്റ് ക്രെഡിറ്റ് ഉപയോഗിക്കുന്നു · $available ബാക്കി'
                                : 'FREE · Uses 1 Boost Credit · $available left',
                            style: type.title.copyWith(color: greenText),
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                        ],
                      ),
                      const SizedBox(height: SellOxSpacing.sm),
                      Text(
                        isMl
                            ? 'നിങ്ങളുടെ പരസ്യത്തിന് $days മുഴുവൻ ദിവസത്തേക്ക് ഗോൾഡ് Promoted ബാഡ്ജും തിരച്ചിലിൽ മുൻഗണനയും ലഭിക്കും.'
                            : 'Your ad gets the gold Promoted badge & top placement in browse and search for $days full days.',
                        style: type.bodySm,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  PromotedBadge.pageCapNotice(locale: widget.locale),
                  style: type.caption,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
                const SizedBox(height: SellOxSpacing.lg),
                FilledButton.icon(
                  key: ReferralBoostSheet.redeemButtonKey,
                  onPressed: _isRedeeming ? null : _handleRedeem,
                  style: FilledButton.styleFrom(
                    minimumSize:
                        const Size(double.infinity, SellOxSpacing.touchMin),
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.md,
                      vertical: SellOxSpacing.md,
                    ),
                  ),
                  icon: _isRedeeming
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(strokeWidth: 2),
                        )
                      : const Icon(Icons.bolt_rounded),
                  label: Text(
                    isMl
                        ? '$days ദിവസത്തെ സൗജന്യ ബൂസ്റ്റ് സജീവമാക്കുക'
                        : 'Activate $days-Day Free Boost',
                    textAlign: TextAlign.center,
                  ),
                ),
              ] else ...<Widget>[
                Container(
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  decoration: BoxDecoration(
                    color: amberSoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    border: Border.all(color: border),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        isMl
                            ? '3 സുഹൃത്തുക്കളെ Sell-Ox-ലേക്ക് ക്ഷണിക്കൂ — 5 ദിവസത്തെ 5 സൗജന്യ Promoted ബൂസ്റ്റുകൾ നേടൂ!'
                            : 'Refer 3 verified friends to unlock 5 free 5-day Promoted boosts with top local visibility.',
                        style: type.bodySm.copyWith(color: amberText),
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                      const SizedBox(height: SellOxSpacing.md),
                      Wrap(
                        alignment: WrapAlignment.spaceBetween,
                        spacing: SellOxSpacing.sm,
                        runSpacing: SellOxSpacing.xs,
                        children: <Widget>[
                          Text(
                            isMl
                                ? '$progressToBoosts / 3 സുഹൃത്തുക്കൾ ചേർന്നു'
                                : '$progressToBoosts / 3 friends referred',
                            style: type.title.copyWith(
                              color: amberText,
                              fontFeatures: const <FontFeature>[
                                FontFeature.tabularFigures(),
                              ],
                            ),
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          Text(
                            summary.referralCode,
                            style: type.mono.copyWith(
                              color: amberText,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: SellOxSpacing.sm),
                      ClipRRect(
                        borderRadius:
                            BorderRadius.circular(SellOxRadius.pill),
                        child: LinearProgressIndicator(
                          value: (progressToBoosts / 3).clamp(0.0, 1.0),
                          minHeight: 8,
                          backgroundColor: surface,
                          valueColor: const AlwaysStoppedAnimation<Color>(
                            SellOxColors.goldAmber,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: SellOxSpacing.lg),
                FilledButton.icon(
                  key: ReferralBoostSheet.shareButtonKey,
                  onPressed: _handleShare,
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
                    isMl
                        ? 'ഇപ്പോൾ ക്ഷണ ലിങ്ക് പങ്കിടുക'
                        : 'Share Invite Link Now',
                    textAlign: TextAlign.center,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                OutlinedButton.icon(
                  key: ReferralBoostSheet.milestonesButtonKey,
                  onPressed: widget.onViewMilestones,
                  style: OutlinedButton.styleFrom(
                    minimumSize:
                        const Size(double.infinity, SellOxSpacing.touchMin),
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.md,
                      vertical: SellOxSpacing.md,
                    ),
                  ),
                  icon: const Icon(Icons.emoji_events_outlined),
                  label: Text(
                    isMl
                        ? 'റഫറൽ നേട്ടങ്ങൾ കാണുക'
                        : 'View Referral Milestones',
                    textAlign: TextAlign.center,
                  ),
                ),
              ],
              const SizedBox(height: SellOxSpacing.md),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.sm,
                ),
                decoration: BoxDecoration(
                  color: isDark
                      ? SellOxColors.surfaceMutedDark
                      : SellOxColors.surfaceMutedLight,
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                  border: Border.all(color: border),
                ),
                child: Row(
                  children: <Widget>[
                    Icon(
                      Icons.payments_outlined,
                      size: 18,
                      color: isDark
                          ? SellOxColors.inkMutedDark
                          : SellOxColors.inkMutedLight,
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    Expanded(
                      child: Text(
                        isMl
                            ? 'പണമടച്ച ബൂസ്റ്റ് പ്ലാനുകൾ (3/7 ദിവസം)'
                            : 'Paid boost plans (3-day / 7-day / Top Slot)',
                        style: type.caption,
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    ComingSoonBadge(locale: widget.locale),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
