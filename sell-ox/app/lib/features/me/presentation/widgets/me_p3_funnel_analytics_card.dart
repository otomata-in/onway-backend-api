import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Supported seller funnel analytics lookback windows (`7d | 30d | 90d`, `P3-APP-02`).
enum SellerAnalyticsWindow {
  w7d('7d'),
  w30d('30d'),
  w90d('90d');

  const SellerAnalyticsWindow(this.wireValue);

  final String wireValue;

  String labelFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      SellerAnalyticsWindow.w7d => isMl ? '7 ദിവസം' : '7d',
      SellerAnalyticsWindow.w30d => isMl ? '30 ദിവസം' : '30d',
      SellerAnalyticsWindow.w90d => isMl ? '90 ദിവസം' : '90d',
    };
  }
}

/// Seller funnel metrics (`views -> saves -> chats -> offers -> deals`) aligned to
/// `SellerFunnelAnalyticsDto` (`packages/contracts/src/dto/p3Modes.ts`, `P3-APP-02`).
@immutable
class SellerFunnelAnalyticsData {
  const SellerFunnelAnalyticsData({
    required this.window,
    required this.views,
    required this.saves,
    required this.chats,
    required this.offers,
    required this.deals,
    this.activeListingsUsed,
    this.activeListingsLimit,
  });

  final SellerAnalyticsWindow window;
  final int views;
  final int saves;
  final int chats;
  final int offers;
  final int deals;
  final int? activeListingsUsed;
  final int? activeListingsLimit;

  double _pct(int num, int den) =>
      den <= 0 ? 0.0 : ((num / den) * 100.0).clamp(0.0, 100.0);

  double get viewToSavePct => _pct(saves, views);
  double get viewToChatPct => _pct(chats, views);
  double get chatToOfferPct => _pct(offers, chats);
  double get offerToDealPct => _pct(deals, offers);
}

/// Seller `7d` / `30d` / `90d` funnel analytics dashboard widget rendering
/// `views -> saves -> chats -> offers -> deals` conversion bars (`P3-APP-02`).
class SxSellerFunnelAnalyticsCard extends StatelessWidget {
  const SxSellerFunnelAnalyticsCard({
    super.key,
    required this.analytics,
    required this.onWindowChanged,
    this.locale,
  });

  final SellerFunnelAnalyticsData analytics;
  final ValueChanged<SellerAnalyticsWindow> onWindowChanged;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );

    final maxMetric = <int>[
      analytics.views,
      analytics.saves,
      analytics.chats,
      analytics.offers,
      analytics.deals,
      1,
    ].reduce((a, b) => a > b ? a : b);

    final stages = <({String key, String label, int count, double? convPct})>[
      (
        key: 'views',
        label: isMl ? 'കാഴ്ചകൾ (Views)' : 'Views',
        count: analytics.views,
        convPct: null,
      ),
      (
        key: 'saves',
        label: isMl ? 'സേവുകൾ (Saves)' : 'Saves',
        count: analytics.saves,
        convPct: analytics.viewToSavePct,
      ),
      (
        key: 'chats',
        label: isMl ? 'ചാറ്റുകൾ (Chats)' : 'Chats',
        count: analytics.chats,
        convPct: analytics.viewToChatPct,
      ),
      (
        key: 'offers',
        label: isMl ? 'ഓഫറുകൾ (Offers)' : 'Offers',
        count: analytics.offers,
        convPct: analytics.chatToOfferPct,
      ),
      (
        key: 'deals',
        label: isMl ? 'ഡീലുകൾ (Deals)' : 'Deals',
        count: analytics.deals,
        convPct: analytics.offerToDealPct,
      ),
    ];

    return Semantics(
      container: true,
      label: isMl ? 'സെല്ലർ ഫണൽ അനലിറ്റിക്സ്' : 'Seller funnel analytics',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.lg),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SxSpacing.sm,
              runSpacing: SxSpacing.xs,
              children: <Widget>[
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Icon(Icons.insights_rounded, size: 20, color: ext.primary),
                    const SizedBox(width: SxSpacing.xs),
                    Flexible(
                      child: Text(
                        isMl ? 'സെല്ലർ ഫണൽ അനലിറ്റിക്സ്' : 'Seller funnel',
                        style: type.title,
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
                Wrap(
                  spacing: SxSpacing.xs,
                  children: SellerAnalyticsWindow.values.map((win) {
                    final selected = win == analytics.window;
                    return ChoiceChip(
                      key: ValueKey<String>('funnel_window_${win.wireValue}'),
                      label: Text(
                        win.labelFor(activeLocale),
                        style: type.bodySm.copyWith(color: ext.inkPrimary),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                      selected: selected,
                      selectedColor: ext.primarySoft,
                      materialTapTargetSize: MaterialTapTargetSize.padded,
                      onSelected: (_) => onWindowChanged(win),
                    );
                  }).toList(growable: false),
                ),
              ],
            ),
            const SizedBox(height: SxSpacing.md),
            for (var i = 0; i < stages.length; i++) ...<Widget>[
              if (i > 0) const SizedBox(height: SxSpacing.sm),
              _FunnelStageBarRow(
                stageKey: stages[i].key,
                label: stages[i].label,
                count: stages[i].count,
                ratio: (stages[i].count / maxMetric).clamp(0.0, 1.0),
                conversionPct: stages[i].convPct,
                ext: ext,
                type: type,
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _FunnelStageBarRow extends StatelessWidget {
  const _FunnelStageBarRow({
    required this.stageKey,
    required this.label,
    required this.count,
    required this.ratio,
    required this.conversionPct,
    required this.ext,
    required this.type,
  });

  final String stageKey;
  final String label;
  final int count;
  final double ratio;
  final double? conversionPct;
  final SellOxModeThemeExtension ext;
  final SellOxTypography type;

  @override
  Widget build(BuildContext context) {
    return Column(
      key: ValueKey<String>('funnel_bar_$stageKey'),
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Flexible(
              child: Text(
                label,
                style: type.bodySm.copyWith(
                  color: ext.inkPrimary,
                  fontWeight: FontWeight.w600,
                ),
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ),
            Row(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                if (conversionPct != null) ...<Widget>[
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: ext.surfaceMuted,
                      borderRadius: BorderRadius.circular(SxRadius.pill),
                    ),
                    child: Text(
                      '${conversionPct!.toStringAsFixed(1)}%',
                      style: type.badge.copyWith(color: ext.inkSecondary),
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ),
                  const SizedBox(width: SxSpacing.xs),
                ],
                Text(
                  '$count',
                  style: type.title.copyWith(
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ],
            ),
          ],
        ),
        const SizedBox(height: 4),
        ClipRRect(
          borderRadius: BorderRadius.circular(SxRadius.pill),
          child: SizedBox(
            height: 8,
            child: LinearProgressIndicator(
              value: ratio,
              backgroundColor: ext.surfaceMuted,
              valueColor: AlwaysStoppedAnimation<Color>(ext.primary),
            ),
          ),
        ),
      ],
    );
  }
}
