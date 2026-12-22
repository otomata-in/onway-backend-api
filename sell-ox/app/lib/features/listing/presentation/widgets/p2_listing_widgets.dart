import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_fair_price_badge.dart';
import 'package:sellox/core/widgets/sx_safety_nudge_banner.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';

/// Fair-price P25–P75 IQR range bar with `"Why?"` explanation sheet trigger
/// (`P2-APP-03`).
class SxFairPriceIqrBar extends StatelessWidget {
  const SxFairPriceIqrBar({
    super.key,
    required this.listingPriceInr,
    required this.band,
    this.locale,
    this.onWhyTap,
  });

  final int listingPriceInr;
  final FairPriceBand band;
  final Locale? locale;
  final VoidCallback? onWhyTap;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final p25 = band.bandMinInr;
    final p75 = band.bandMaxInr;
    final hasRange = p25 != null && p75 != null && p75 > p25;

    final double normalizedPos;
    if (hasRange) {
      final span = p75 - p25;
      final minScale = p25 - (span * 0.35);
      final maxScale = p75 + (span * 0.35);
      normalizedPos =
          ((listingPriceInr - minScale) / (maxScale - minScale)).clamp(0.0, 1.0);
    } else {
      normalizedPos = 0.5;
    }

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: ext.borderSubtle),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Wrap(
            alignment: WrapAlignment.spaceBetween,
            crossAxisAlignment: WrapCrossAlignment.center,
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            children: <Widget>[
              SxFairPriceBadge.fromVerdict(
                band.verdict,
                deltaPct: band.deltaPct,
                locale: activeLocale,
              ),
              TextButton.icon(
                key: const ValueKey<String>('fair_price_why_button'),
                onPressed: onWhyTap ??
                    () => SxFairPriceWhySheet.show(
                          context,
                          listingPriceInr: listingPriceInr,
                          band: band,
                          locale: activeLocale,
                        ),
                style: TextButton.styleFrom(
                  minimumSize: const Size(
                    SellOxSpacing.touchMin,
                    SellOxSpacing.touchMin,
                  ),
                ),
                icon: const Icon(Icons.help_outline_rounded, size: 18),
                label: Text(
                  isMl ? 'എന്തുകൊണ്ട്?' : 'Why?',
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ),
          if (hasRange) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            SizedBox(
              height: 22,
              child: LayoutBuilder(
                builder: (context, constraints) {
                  final width = constraints.maxWidth;
                  final iqrStart = width * 0.20;
                  final iqrWidth = width * 0.60;
                  final markerLeft =
                      (normalizedPos * (width - 14)).clamp(0.0, width - 14);
                  return Stack(
                    alignment: Alignment.centerLeft,
                    children: <Widget>[
                      Container(
                        height: 8,
                        width: width,
                        decoration: BoxDecoration(
                          color: ext.surfaceMuted,
                          borderRadius: BorderRadius.circular(SellOxRadius.pill),
                        ),
                      ),
                      Positioned(
                        left: iqrStart,
                        width: iqrWidth,
                        child: Container(
                          height: 8,
                          decoration: BoxDecoration(
                            color: SellOxColors.fairPrice.withValues(alpha: 0.45),
                            borderRadius:
                                BorderRadius.circular(SellOxRadius.pill),
                          ),
                        ),
                      ),
                      Positioned(
                        left: markerLeft,
                        child: Container(
                          width: 14,
                          height: 14,
                          decoration: BoxDecoration(
                            color: FairPriceVisualRole.fromVerdict(
                              band.verdict.wireValue,
                              deltaPct: band.deltaPct,
                            ).accentColor,
                            shape: BoxShape.circle,
                            border: Border.all(color: Colors.white, width: 2),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Text(
                  'P25 ${InrFormatter.formatCompact(p25, locale: activeLocale)}',
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption.copyWith(
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
                Text(
                  'P75 ${InrFormatter.formatCompact(p75, locale: activeLocale)}',
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption.copyWith(
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
              ],
            ),
          ] else ...<Widget>[
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              band.explanation,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.bodySm,
            ),
          ],
        ],
      ),
    );
  }
}

/// Modal bottom sheet explaining how the fair-price IQR band was computed.
class SxFairPriceWhySheet extends StatelessWidget {
  const SxFairPriceWhySheet({
    super.key,
    required this.listingPriceInr,
    required this.band,
    this.locale,
  });

  final int listingPriceInr;
  final FairPriceBand band;
  final Locale? locale;

  static Future<void> show(
    BuildContext context, {
    required int listingPriceInr,
    required FairPriceBand band,
    Locale? locale,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (_) => SxFairPriceWhySheet(
        listingPriceInr: listingPriceInr,
        band: band,
        locale: locale,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';

    return Container(
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
      ),
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(
              isMl ? 'വില വിലയിരുത്തൽ എങ്ങനെ?' : 'How this price is estimated',
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.h2,
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              band.explanation,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.body,
            ),
            const SizedBox(height: SellOxSpacing.md),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              children: <Widget>[
                _FactChip(
                  label: isMl
                      ? '${band.comparableCount} സമാന പരസ്യങ്ങൾ'
                      : '${band.comparableCount} comparables',
                ),
                _FactChip(
                  label: isMl
                      ? '${band.radiusKm.toStringAsFixed(0)} കി.മീ ചുറ്റളവ്'
                      : '${band.radiusKm.toStringAsFixed(0)} km radius',
                ),
                _FactChip(
                  label: isMl
                      ? 'കഴിഞ്ഞ ${band.windowDays} ദിവസം'
                      : 'Last ${band.windowDays} days',
                ),
                if (band.medianInr != null)
                  _FactChip(
                    label:
                        '${isMl ? 'മധ്യവില' : 'Median'}: ${InrFormatter.formatCompact(band.medianInr!, locale: activeLocale)}',
                  ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.md),
            FilledButton(
              onPressed: () => Navigator.of(context).pop(),
              style: FilledButton.styleFrom(
                minimumSize: const Size(
                  SellOxSpacing.touchMin,
                  SellOxSpacing.touchMin,
                ),
              ),
              child: Text(isMl ? 'മനസ്സിലായി' : 'Got it'),
            ),
          ],
        ),
      ),
    );
  }
}

class _FactChip extends StatelessWidget {
  const _FactChip({required this.label});

  final String label;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: ext.surfaceMuted,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
      ),
      child: Text(
        label,
        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
        style: ext.typography.caption.copyWith(color: ext.inkPrimary),
      ),
    );
  }
}

/// Collapsible price / relist history timeline widget (`P2-APP-03`).
class SxPriceHistoryTimeline extends StatefulWidget {
  const SxPriceHistoryTimeline({
    super.key,
    required this.events,
    this.initiallyExpanded = false,
    this.locale,
  });

  final List<PriceHistoryEvent> events;
  final bool initiallyExpanded;
  final Locale? locale;

  @override
  State<SxPriceHistoryTimeline> createState() => _SxPriceHistoryTimelineState();
}

class _SxPriceHistoryTimelineState extends State<SxPriceHistoryTimeline> {
  late bool _expanded;

  @override
  void initState() {
    super.initState();
    _expanded = widget.initiallyExpanded;
  }

  @override
  Widget build(BuildContext context) {
    if (widget.events.isEmpty) {
      return const SizedBox.shrink();
    }
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final title = isMl
        ? 'വില ചരിത്രം (${widget.events.length})'
        : 'Price history (${widget.events.length})';

    return Container(
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: ext.borderSubtle),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          InkWell(
            key: const ValueKey<String>('price_history_toggle'),
            onTap: () => setState(() => _expanded = !_expanded),
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            child: ConstrainedBox(
              constraints: const BoxConstraints(
                minHeight: SellOxSpacing.touchMin,
              ),
              child: Padding(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.sm,
                ),
                child: Row(
                  children: <Widget>[
                    Icon(Icons.history_rounded, size: 18, color: ext.primary),
                    const SizedBox(width: SellOxSpacing.sm),
                    Expanded(
                      child: Text(
                        title,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.title,
                      ),
                    ),
                    Icon(
                      _expanded
                          ? Icons.expand_less_rounded
                          : Icons.expand_more_rounded,
                      color: ext.inkSecondary,
                    ),
                  ],
                ),
              ),
            ),
          ),
          if (_expanded) ...<Widget>[
            Divider(height: 1, color: ext.borderSubtle),
            Padding(
              padding: const EdgeInsets.all(SellOxSpacing.md),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: widget.events.map((event) {
                  final label = switch (event.kind) {
                    PriceHistoryEventKind.listed =>
                      isMl ? 'പരസ്യം ചെയ്തു' : 'Listed',
                    PriceHistoryEventKind.priceDrop =>
                      isMl ? 'വില കുറച്ചു' : 'Price dropped',
                    PriceHistoryEventKind.priceIncrease =>
                      isMl ? 'വില കൂട്ടി' : 'Price raised',
                    PriceHistoryEventKind.relisted =>
                      isMl ? 'വീണ്ടും പോസ്റ്റ് ചെയ്തു' : 'Relisted',
                    PriceHistoryEventKind.statusChange =>
                      isMl ? 'നില മാറ്റി' : 'Status updated',
                  };
                  final color = switch (event.kind) {
                    PriceHistoryEventKind.priceDrop => SellOxColors.greatDeal,
                    PriceHistoryEventKind.priceIncrease =>
                      SellOxColors.slightlyHigh,
                    PriceHistoryEventKind.relisted => SellOxColors.cautionAmber,
                    _ => ext.primary,
                  };
                  return Padding(
                    padding: const EdgeInsets.only(bottom: SellOxSpacing.sm),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Container(
                          margin: const EdgeInsets.only(top: 5),
                          width: 8,
                          height: 8,
                          decoration: BoxDecoration(
                            color: color,
                            shape: BoxShape.circle,
                          ),
                        ),
                        const SizedBox(width: SellOxSpacing.sm),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              Text(
                                label,
                                textHeightBehavior:
                                    SellOxTypography.safeTextHeightBehavior,
                                style: ext.typography.bodySm.copyWith(
                                  color: ext.inkPrimary,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              Text(
                                IstDateFormatter.formatDate(
                                  event.occurredAt,
                                  locale: activeLocale,
                                ),
                                textHeightBehavior:
                                    SellOxTypography.safeTextHeightBehavior,
                                style: ext.typography.caption,
                              ),
                            ],
                          ),
                        ),
                        Text(
                          InrFormatter.formatCompact(
                            event.priceInr,
                            locale: activeLocale,
                          ),
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                          style: ext.typography.title.copyWith(
                            fontFeatures: const <FontFeature>[
                              FontFeature.tabularFigures(),
                            ],
                          ),
                        ),
                      ],
                    ),
                  );
                }).toList(growable: false),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

/// Non-dismissible safety banner driven by listing `RiskSignal` (`P2-APP-03`).
class SxRiskSignalBanner extends StatelessWidget {
  const SxRiskSignalBanner({
    super.key,
    required this.signal,
    this.onReportTap,
    this.locale,
  });

  final ListingRiskSignal signal;
  final VoidCallback? onReportTap;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final tone = switch (signal.severity) {
      RiskSignalSeverity.info => SxSafetyBannerTone.info,
      RiskSignalSeverity.warning => SxSafetyBannerTone.warning,
      RiskSignalSeverity.critical => SxSafetyBannerTone.danger,
    };

    return SxSafetyNudgeBanner(
      key: ValueKey<String>('risk_signal_${signal.code}'),
      tone: tone,
      title: signal.titleFor(isMl),
      body: signal.bodyFor(isMl),
      dismissible: false,
      onReportTap: onReportTap,
      locale: activeLocale,
    );
  }
}

/// Public Q&A thread widget with buyer ask, owner answer badge, and
/// `"Ask AI"` handoff chip (`P2-APP-03`).
class SxPublicQaThread extends StatelessWidget {
  const SxPublicQaThread({
    super.key,
    required this.items,
    this.onAskQuestion,
    this.onAskAi,
    this.locale,
  });

  final List<ListingQaItem> items;
  final VoidCallback? onAskQuestion;
  final VoidCallback? onAskAi;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Wrap(
          alignment: WrapAlignment.spaceBetween,
          crossAxisAlignment: WrapCrossAlignment.center,
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: <Widget>[
            Text(
              isMl ? 'ചോദ്യോത്തരങ്ങൾ (${items.length})' : 'Public Q&A (${items.length})',
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.h3,
            ),
            if (onAskAi != null)
              ActionChip(
                key: const ValueKey<String>('qa_ask_ai_chip'),
                avatar: Icon(Icons.auto_awesome_rounded, size: 16, color: ext.primary),
                label: Text(
                  isMl ? 'AI-യോട് ചോദിക്കുക' : 'Ask AI',
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
                materialTapTargetSize: MaterialTapTargetSize.padded,
                onPressed: onAskAi,
              ),
          ],
        ),
        const SizedBox(height: SellOxSpacing.sm),
        if (items.isEmpty)
          Text(
            isMl
                ? 'ഇതുവരെ ചോദ്യങ്ങളൊന്നുമില്ല. ആദ്യം ചോദിക്കുക.'
                : 'No questions yet. Ask the seller a public question.',
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.bodySm,
          )
        else
          ...items.map(
            (item) => Container(
              margin: const EdgeInsets.only(bottom: SellOxSpacing.sm),
              padding: const EdgeInsets.all(SellOxSpacing.md),
              decoration: BoxDecoration(
                color: ext.surface,
                borderRadius: BorderRadius.circular(SellOxRadius.md),
                border: Border.all(color: ext.borderSubtle),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    'Q: ${item.question}',
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.bodySm.copyWith(
                      color: ext.inkPrimary,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    item.askerName,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.caption,
                  ),
                  if (item.isAnswered) ...<Widget>[
                    const SizedBox(height: SellOxSpacing.xs),
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        if (item.answeredByOwner) ...<Widget>[
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 6,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: ext.primarySoft,
                              borderRadius:
                                  BorderRadius.circular(SellOxRadius.xs),
                            ),
                            child: Text(
                              isMl ? 'ഉടമ' : 'Owner',
                              textHeightBehavior:
                                  SellOxTypography.safeTextHeightBehavior,
                              style: ext.typography.badge.copyWith(
                                color: ext.badgeText,
                              ),
                            ),
                          ),
                          const SizedBox(width: SellOxSpacing.xs),
                        ],
                        Expanded(
                          child: Text(
                            item.answer!,
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                            style: ext.typography.bodySm,
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
        if (onAskQuestion != null) ...<Widget>[
          const SizedBox(height: SellOxSpacing.xs),
          Align(
            alignment: AlignmentDirectional.centerStart,
            child: OutlinedButton.icon(
              key: const ValueKey<String>('qa_ask_question_button'),
              onPressed: onAskQuestion,
              style: OutlinedButton.styleFrom(
                minimumSize: const Size(
                  SellOxSpacing.touchMin,
                  SellOxSpacing.touchMin,
                ),
              ),
              icon: const Icon(Icons.question_answer_outlined, size: 18),
              label: Text(
                isMl ? 'ഒരു ചോദ്യം ചോദിക്കുക' : 'Ask a question',
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              ),
            ),
          ),
        ],
      ],
    );
  }
}
