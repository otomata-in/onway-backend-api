import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/deals/domain/deals_p3_models.dart';

/// 5-stage `DealStage` visual timeline widget
/// (`INQUIRY -> NEGOTIATING -> VISIT_SCHEDULED -> AGREED -> COMPLETED`, `P3-APP-01`).
class SxDealStageTimeline extends StatelessWidget {
  const SxDealStageTimeline({
    super.key,
    required this.stage,
    this.locale,
  });

  final DealStage stage;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );
    final activeIndex = DealTimelineStep.activeIndexForStage(stage);
    final isCancelled = stage == DealStage.cancelled;

    return Semantics(
      container: true,
      label: isMl
          ? 'ഡീൽ ഘട്ടം: ${stage.wireValue}'
          : 'Deal progress stage: ${stage.wireValue}',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.md),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Flexible(
                  child: Text(
                    isMl ? 'ഡീൽ പുരോഗതി' : 'Deal timeline',
                    style: type.title,
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                ),
                if (isCancelled)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: SxSpacing.sm,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: isDark
                          ? SxColors.dangerRedSoftDark
                          : SxColors.dangerRedSoftLight,
                      borderRadius: BorderRadius.circular(SxRadius.pill),
                    ),
                    child: Text(
                      isMl ? 'റദ്ദാക്കി' : 'Cancelled',
                      style: type.badge.copyWith(
                        color: isDark
                            ? SxColors.dangerRedTextDark
                            : SxColors.dangerRedTextLight,
                      ),
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  )
                else
                  Text(
                    '${activeIndex + 1}/${DealTimelineStep.values.length}',
                    style: type.caption,
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
              ],
            ),
            const SizedBox(height: SxSpacing.sm),
            Wrap(
              spacing: SxSpacing.xs,
              runSpacing: SxSpacing.xs,
              children: List<Widget>.generate(
                DealTimelineStep.values.length,
                (index) {
                  final step = DealTimelineStep.values[index];
                  final isDone = !isCancelled &&
                      (index < activeIndex ||
                          stage == DealStage.completed);
                  final isCurrent = !isCancelled &&
                      index == activeIndex &&
                      stage != DealStage.completed;

                  final Color pillBg;
                  final Color pillFg;
                  final Color pillBorder;
                  final IconData stepIcon;

                  if (isDone) {
                    pillBg = isDark
                        ? SxColors.verifiedGreenSoftDark
                        : SxColors.verifiedGreenSoftLight;
                    pillFg = isDark
                        ? SxColors.verifiedGreenTextDark
                        : SxColors.verifiedGreenTextLight;
                    pillBorder = SxColors.verifiedGreen;
                    stepIcon = Icons.check_circle_rounded;
                  } else if (isCurrent) {
                    pillBg = ext.primarySoft;
                    pillFg = ext.badgeText;
                    pillBorder = ext.primary;
                    stepIcon = step.icon;
                  } else {
                    pillBg = ext.surfaceMuted;
                    pillFg = ext.inkSecondary;
                    pillBorder = ext.borderSubtle;
                    stepIcon = step.icon;
                  }

                  return Container(
                    key: ValueKey<String>('deal_stage_step_${step.wireCode}'),
                    padding: const EdgeInsets.symmetric(
                      horizontal: SxSpacing.sm,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: pillBg,
                      borderRadius: BorderRadius.circular(SxRadius.pill),
                      border: Border.all(
                        color: pillBorder,
                        width: isCurrent ? 1.5 : 1,
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Icon(stepIcon, size: 15, color: pillFg),
                        const SizedBox(width: 4),
                        Flexible(
                          child: Text(
                            step.labelFor(activeLocale),
                            style: type.badge.copyWith(
                              color: pillFg,
                              fontWeight: isCurrent || isDone
                                  ? FontWeight.w700
                                  : FontWeight.w500,
                            ),
                            textHeightBehavior:
                                SxTypography.safeTextHeightBehavior,
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}
