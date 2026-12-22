import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

/// Non-blocking banner displaying pre-publish quality & price hints (`P2-APP-04`).
class PrePublishHintsBanner extends StatelessWidget {
  const PrePublishHintsBanner({
    super.key,
    required this.hints,
    this.locale,
  });

  final List<PrePublishHint> hints;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    if (hints.isEmpty) {
      return const SizedBox.shrink();
    }

    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';

    final hasError = hints.any((h) => h.severity == PrePublishHintSeverity.error);
    final hasWarning =
        hints.any((h) => h.severity == PrePublishHintSeverity.warning);

    final Color bg;
    final Color fg;
    final Color border;
    final IconData icon;

    if (hasError) {
      bg = isDark
          ? SellOxColors.dangerRedSoftDark
          : SellOxColors.dangerRedSoftLight;
      fg = isDark
          ? SellOxColors.dangerRedTextDark
          : SellOxColors.dangerRedTextLight;
      border = SellOxColors.dangerRed.withValues(alpha: 0.6);
      icon = Icons.error_outline_rounded;
    } else if (hasWarning) {
      bg = isDark
          ? SellOxColors.cautionAmberSoftDark
          : SellOxColors.cautionAmberSoftLight;
      fg = isDark
          ? SellOxColors.cautionAmberTextDark
          : SellOxColors.cautionAmberTextLight;
      border = SellOxColors.cautionAmber.withValues(alpha: 0.6);
      icon = Icons.tips_and_updates_outlined;
    } else {
      bg = ext.primarySoft;
      fg = ext.badgeText;
      border = ext.primary.withValues(alpha: 0.4);
      icon = Icons.lightbulb_outline_rounded;
    }

    return Semantics(
      container: true,
      liveRegion: hasError,
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(SellOxSpacing.md),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(color: border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              children: <Widget>[
                Icon(icon, size: 20, color: fg),
                const SizedBox(width: SellOxSpacing.sm),
                Expanded(
                  child: Text(
                    isMl
                        ? 'പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പുള്ള നിർദ്ദേശങ്ങൾ'
                        : 'Before you publish',
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.title.copyWith(color: fg),
                  ),
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            for (final hint in hints) ...<Widget>[
              Padding(
                padding: const EdgeInsets.only(bottom: SellOxSpacing.xs),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      '• ${hint.titleFor(isMl)}',
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.bodySm.copyWith(
                        color: fg,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    Padding(
                      padding: const EdgeInsets.only(left: SellOxSpacing.md),
                      child: Text(
                        hint.bodyFor(isMl),
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.caption.copyWith(color: fg),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

