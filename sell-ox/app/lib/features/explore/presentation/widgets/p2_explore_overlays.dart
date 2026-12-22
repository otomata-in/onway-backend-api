import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/explore/domain/explore_p2_models.dart';

/// Compact color+icon+text fair-price pin badge (`GOOD`, `FAIR`, `HIGH`, `UNKNOWN`)
/// designed for map overlays and selected pin callouts (`P2-APP-01`).
class SxFairPricePinBadge extends StatelessWidget {
  const SxFairPricePinBadge({
    super.key,
    required this.verdict,
    this.deltaPct,
    this.hasPriceAnomaly = false,
    this.locale,
    this.compact = false,
  });

  final PriceVerdict verdict;
  final double? deltaPct;
  final bool hasPriceAnomaly;
  final Locale? locale;
  final bool compact;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final brightness = Theme.of(context).brightness;
    final style = FairPricePinStyle.resolve(
      verdict,
      deltaPct: deltaPct,
      hasPriceAnomaly: hasPriceAnomaly,
      brightness: brightness,
      locale: activeLocale,
    );

    final deltaSuffix = (deltaPct != null && deltaPct!.isFinite && deltaPct!.round() != 0)
        ? ' ${deltaPct!.round() > 0 ? '+${deltaPct!.round()}' : deltaPct!.round()}%'
        : '';
    final text = '${style.label}$deltaSuffix';

    return Semantics(
      label: text,
      child: ExcludeSemantics(
        child: Container(
          padding: EdgeInsets.symmetric(
            horizontal: compact ? SellOxSpacing.sm : 10,
            vertical: compact ? 4 : 6,
          ),
          decoration: BoxDecoration(
            color: style.backgroundColor,
            borderRadius: BorderRadius.circular(SellOxRadius.pill),
            border: Border.all(
              color: style.accentColor.withValues(alpha: 0.55),
            ),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Icon(style.icon, size: compact ? 13 : 15, color: style.foregroundColor),
              const SizedBox(width: SellOxSpacing.xs),
              Flexible(
                child: Text(
                  text,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.badge.copyWith(
                    color: style.foregroundColor,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Heatmap choropleth legend card showing active unit (`₹/cent` / `₹/sqft`),
/// 5-step color ramp, and k-anonymity suppression disclosure (`P2-APP-01`).
class SxHeatmapLegendCard extends StatelessWidget {
  const SxHeatmapLegendCard({
    super.key,
    required this.state,
    required this.onUnitChanged,
    this.onToggle,
    this.minLabel,
    this.maxLabel,
    this.locale,
  });

  final HeatmapOverlayState state;
  final ValueChanged<HeatmapUnit> onUnitChanged;
  final VoidCallback? onToggle;
  final String? minLabel;
  final String? maxLabel;
  final Locale? locale;

  static const List<Color> rampColors = <Color>[
    Color(0xFF15803D),
    Color(0xFF0F766E),
    Color(0xFFF59E0B),
    Color(0xFFEA580C),
    Color(0xFFDC2626),
  ];

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final title = isMl ? 'വില ഹീറ്റ്മാപ്പ്' : 'Price heatmap';
    final lowText = minLabel ?? (isMl ? 'കുറവ്' : 'Low');
    final highText = maxLabel ?? (isMl ? 'കൂടുതൽ' : 'High');
    final suppressedLabel = state.suppressedCount > 0
        ? (isMl
            ? '${state.suppressedCount} ഭാഗങ്ങൾ സ്വകാര്യതയ്ക്കായി മറച്ചു (< ${state.kAnonymityThreshold})'
            : '${state.suppressedCount} areas hidden for privacy (< ${state.kAnonymityThreshold} comps)')
        : (isMl
            ? 'കുറഞ്ഞത് ${state.kAnonymityThreshold} പരസ്യങ്ങളുള്ള ഭാഗങ്ങൾ മാത്രം'
            : 'Shown only for cells with ${state.kAnonymityThreshold}+ comps');

    return Semantics(
      container: true,
      label: '$title, ${state.unit.labelForLocale(activeLocale)}. $suppressedLabel',
      child: Material(
        color: ext.surfaceElevated,
        elevation: 2,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        child: Container(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            border: Border.all(color: ext.borderSubtle),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Wrap(
                alignment: WrapAlignment.spaceBetween,
                crossAxisAlignment: WrapCrossAlignment.center,
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.xs,
                children: <Widget>[
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      Icon(Icons.layers_rounded, size: 18, color: ext.primary),
                      const SizedBox(width: SellOxSpacing.xs),
                      Flexible(
                        child: Text(
                          title,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                          style: ext.typography.title,
                        ),
                      ),
                    ],
                  ),
                  Wrap(
                    spacing: SellOxSpacing.xs,
                    children: HeatmapUnit.values.map((unit) {
                      final selected = unit == state.unit;
                      return ChoiceChip(
                        key: ValueKey<String>('heatmap_unit_${unit.name}'),
                        label: Text(
                          unit.labelForLocale(activeLocale),
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                        ),
                        selected: selected,
                        selectedColor: ext.primarySoft,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onSelected: (_) => onUnitChanged(unit),
                      );
                    }).toList(growable: false),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.sm),
              ClipRRect(
                borderRadius: BorderRadius.circular(SellOxRadius.pill),
                child: SizedBox(
                  height: 10,
                  child: Row(
                    children: rampColors
                        .map(
                          (color) => Expanded(
                            child: ColoredBox(color: color),
                          ),
                        )
                        .toList(growable: false),
                  ),
                ),
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  Text(
                    lowText,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.caption,
                  ),
                  Text(
                    highText,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.caption,
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Icon(
                    Icons.visibility_off_outlined,
                    size: 14,
                    color: ext.inkMuted,
                  ),
                  const SizedBox(width: SellOxSpacing.xs),
                  Expanded(
                    child: Text(
                      suppressedLabel,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.caption,
                    ),
                  ),
                ],
              ),
              if (onToggle != null) ...<Widget>[
                const SizedBox(height: SellOxSpacing.xs),
                Align(
                  alignment: AlignmentDirectional.centerEnd,
                  child: TextButton(
                    key: const ValueKey<String>('heatmap_toggle_button'),
                    onPressed: onToggle,
                    style: TextButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(
                      state.isEnabled
                          ? (isMl ? 'ഹീറ്റ്മാപ്പ് മറയ്ക്കുക' : 'Hide overlay')
                          : (isMl ? 'ഹീറ്റ്മാപ്പ് കാണിക്കുക' : 'Show overlay'),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Action bar displayed while drawing or after closing a lasso polygon
/// (`"Save this area"`, `Undo`, `Close ring`, `Clear`, `P2-APP-01`).
class SxLassoActionBar extends StatelessWidget {
  const SxLassoActionBar({
    super.key,
    required this.state,
    required this.onSaveArea,
    required this.onClear,
    this.onUndo,
    this.onCloseRing,
    this.locale,
  });

  final LassoPolygonState state;
  final VoidCallback onSaveArea;
  final VoidCallback onClear;
  final VoidCallback? onUndo;
  final VoidCallback? onCloseRing;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final count = state.points.length;

    final statusText = state.isClosed
        ? (isMl
            ? 'പ്രദേശം തിരഞ്ഞെടുത്തു ($count പോയിന്റുകൾ)'
            : 'Area selected ($count points)')
        : (isMl
            ? 'മാപ്പിൽ വരയ്ക്കുക ($count പോയിന്റുകൾ)'
            : 'Draw area on map ($count points)');

    return Semantics(
      container: true,
      label: statusText,
      child: Material(
        color: ext.surfaceElevated,
        elevation: 3,
        borderRadius: BorderRadius.circular(SellOxRadius.lg),
        child: Container(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(SellOxRadius.lg),
            border: Border.all(color: ext.borderSubtle),
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Icon(Icons.polyline_rounded, size: 18, color: ext.primary),
                  const SizedBox(width: SellOxSpacing.xs),
                  Expanded(
                    child: Text(
                      statusText,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.title,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.sm),
              Wrap(
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.xs,
                children: <Widget>[
                  if (onUndo != null && state.points.isNotEmpty)
                    OutlinedButton.icon(
                      key: const ValueKey<String>('lasso_undo_button'),
                      onPressed: onUndo,
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(
                          SellOxSpacing.touchMin,
                          SellOxSpacing.touchMin,
                        ),
                      ),
                      icon: const Icon(Icons.undo_rounded, size: 18),
                      label: Text(isMl ? 'പിൻവലിക്കുക' : 'Undo'),
                    ),
                  if (!state.isClosed && onCloseRing != null && state.hasValidArea)
                    OutlinedButton.icon(
                      key: const ValueKey<String>('lasso_close_button'),
                      onPressed: onCloseRing,
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(
                          SellOxSpacing.touchMin,
                          SellOxSpacing.touchMin,
                        ),
                      ),
                      icon: const Icon(Icons.check_circle_outline_rounded, size: 18),
                      label: Text(isMl ? 'പൂർത്തിയാക്കുക' : 'Close shape'),
                    ),
                  TextButton(
                    key: const ValueKey<String>('lasso_clear_button'),
                    onPressed: onClear,
                    style: TextButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(isMl ? 'മായ്ക്കുക' : 'Clear'),
                  ),
                  FilledButton.icon(
                    key: const ValueKey<String>('lasso_save_area_button'),
                    onPressed: state.hasValidArea ? onSaveArea : null,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                      backgroundColor: ext.ctaBg,
                      foregroundColor: ext.onPrimary,
                    ),
                    icon: const Icon(Icons.bookmark_add_outlined, size: 18),
                    label: Text(
                      isMl ? 'ഈ പ്രദേശം സേവ് ചെയ്യുക' : 'Save this area',
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
