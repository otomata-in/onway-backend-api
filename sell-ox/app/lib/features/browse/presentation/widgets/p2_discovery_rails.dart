import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_fair_price_badge.dart';
import 'package:sellox/features/browse/domain/browse_p2_models.dart';

/// Horizontal discovery rails (`Recently viewed` / `Because you saved`)
/// for `features/browse/` (`P2-APP-02`).
class SxDiscoveryRails extends StatelessWidget {
  const SxDiscoveryRails({
    super.key,
    required this.sections,
    required this.onItemTap,
    this.locale,
  });

  final List<DiscoveryRailSection> sections;
  final ValueChanged<DiscoveryRailItem> onItemTap;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final nonEmpty =
        sections.where((section) => section.items.isNotEmpty).toList();
    if (nonEmpty.isEmpty) {
      return const SizedBox.shrink();
    }
    final activeLocale = locale ?? Localizations.localeOf(context);
    final ext = SellOxModeThemeExtension.of(context);

    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        for (var sIdx = 0; sIdx < nonEmpty.length; sIdx++) ...<Widget>[
          if (sIdx > 0) const SizedBox(height: SellOxSpacing.md),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: SellOxSpacing.md),
            child: Text(
              nonEmpty[sIdx].titleForLocale(activeLocale),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.h3,
            ),
          ),
          const SizedBox(height: SellOxSpacing.xs),
          SizedBox(
            height: 128,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding:
                  const EdgeInsets.symmetric(horizontal: SellOxSpacing.md),
              itemCount: nonEmpty[sIdx].items.length,
              separatorBuilder: (_, __) =>
                  const SizedBox(width: SellOxSpacing.sm),
              itemBuilder: (context, index) {
                final item = nonEmpty[sIdx].items[index];
                return _RailCard(
                  item: item,
                  locale: activeLocale,
                  onTap: () => onItemTap(item),
                );
              },
            ),
          ),
        ],
      ],
    );
  }
}

class _RailCard extends StatelessWidget {
  const _RailCard({
    required this.item,
    required this.locale,
    required this.onTap,
  });

  final DiscoveryRailItem item;
  final Locale locale;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final priceText = InrFormatter.formatCompact(
      item.priceInr,
      locale: locale,
    );

    return Semantics(
      button: true,
      label: '${item.title}, $priceText',
      child: ExcludeSemantics(
        child: SizedBox(
          width: 176,
          child: Material(
            color: ext.surface,
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            child: InkWell(
              onTap: onTap,
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              child: Container(
                padding: const EdgeInsets.all(SellOxSpacing.sm),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                  border: Border.all(color: ext.borderSubtle),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: <Widget>[
                    Text(
                      item.title,
                      maxLines: 2,
                      overflow: TextOverflow.ellipsis,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.bodySm.copyWith(
                        color: ext.inkPrimary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: Text(
                            priceText,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                            style: ext.typography.title.copyWith(
                              fontFeatures: const <FontFeature>[
                                FontFeature.tabularFigures(),
                              ],
                            ),
                          ),
                        ),
                        const SizedBox(width: SellOxSpacing.xs),
                        SxFairPriceBadge.fromVerdict(
                          item.priceVerdict,
                          compact: true,
                          locale: locale,
                        ),
                      ],
                    ),
                    if (item.localityName != null &&
                        item.localityName!.isNotEmpty)
                      Text(
                        item.localityName!,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.caption,
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
