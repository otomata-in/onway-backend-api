import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Visual tone for [SxSafetyNudgeBanner] (`06 §6.5 #30`).
enum SxSafetyBannerTone {
  info,
  warning,
  danger,
}

/// Bilingual (`en`/`ml`) protective safety and anti-scam nudge banner (`06 §6.5 #30`).
///
/// Features:
/// - `info`, `warning`, and `danger` tones with WCAG AA contrast in light & dark modes
/// - Unlimited vertical growth (`maxLines: null`) so Malayalam copy never truncates
/// - `>= 48×48dp` dismiss and report CTAs
/// - `danger` tone is non-dismissible by default for high-risk scam warnings
/// - `Semantics(liveRegion: true)` for immediate screen-reader announcements
class SxSafetyNudgeBanner extends StatelessWidget {
  const SxSafetyNudgeBanner({
    super.key,
    required this.tone,
    required this.title,
    required this.body,
    this.reportLabel,
    this.onReportTap,
    this.onDismiss,
    this.dismissible,
    this.locale,
  });

  final SxSafetyBannerTone tone;
  final String title;
  final String body;
  final String? reportLabel;
  final VoidCallback? onReportTap;
  final VoidCallback? onDismiss;

  /// Defaults to `false` for [SxSafetyBannerTone.danger] and `true` otherwise.
  final bool? dismissible;
  final Locale? locale;

  bool get _canDismiss =>
      onDismiss != null && (dismissible ?? (tone != SxSafetyBannerTone.danger));

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';

    final ({Color bg, Color border, Color fg, Color iconColor, IconData icon})
        palette = switch (tone) {
      SxSafetyBannerTone.info => (
          bg: ext.primarySoft,
          border: ext.primary.withValues(alpha: 0.45),
          fg: ext.badgeText,
          iconColor: ext.primary,
          icon: Icons.info_outline_rounded,
        ),
      SxSafetyBannerTone.warning => (
          bg: isDark
              ? SellOxColors.cautionAmberSoftDark
              : SellOxColors.cautionAmberSoftLight,
          border: SellOxColors.cautionAmber.withValues(alpha: 0.55),
          fg: isDark
              ? SellOxColors.cautionAmberTextDark
              : SellOxColors.cautionAmberTextLight,
          iconColor: isDark
              ? SellOxColors.cautionAmberTextDark
              : SellOxColors.cautionAmber,
          icon: Icons.shield_outlined,
        ),
      SxSafetyBannerTone.danger => (
          bg: isDark
              ? SellOxColors.dangerRedSoftDark
              : SellOxColors.dangerRedSoftLight,
          border: SellOxColors.dangerRed.withValues(alpha: 0.65),
          fg: isDark
              ? SellOxColors.dangerRedTextDark
              : SellOxColors.dangerRedTextLight,
          iconColor: isDark
              ? SellOxColors.dangerRedTextDark
              : SellOxColors.dangerRed,
          icon: Icons.warning_amber_rounded,
        ),
    };

    final resolvedReportLabel =
        reportLabel ?? (isMl ? 'റിപ്പോർട്ട് ചെയ്യുക' : 'Report');
    final dismissTooltip = isMl ? 'മുന്നറിയിപ്പ് അടയ്ക്കുക' : 'Dismiss warning';
    final semanticPrefix = switch (tone) {
      SxSafetyBannerTone.info => isMl ? 'സുരക്ഷാ നിർദ്ദേശം' : 'Safety tip',
      SxSafetyBannerTone.warning =>
        isMl ? 'ജാഗ്രതാ മുന്നറിയിപ്പ്' : 'Safety caution',
      SxSafetyBannerTone.danger => isMl ? 'സുരക്ഷാ മുന്നറിയിപ്പ്' : 'Safety warning',
    };

    return Semantics(
      liveRegion: true,
      container: true,
      label: '$semanticPrefix: $title. $body',
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(SellOxSpacing.md),
        decoration: BoxDecoration(
          color: palette.bg,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(color: palette.border, width: 1.5),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Padding(
                  padding: const EdgeInsets.only(top: 2),
                  child: Icon(
                    palette.icon,
                    size: 20,
                    color: palette.iconColor,
                  ),
                ),
                const SizedBox(width: SellOxSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        title,
                        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.title.copyWith(color: palette.fg),
                      ),
                      const SizedBox(height: SellOxSpacing.xs),
                      Text(
                        body,
                        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.bodySm.copyWith(color: palette.fg),
                      ),
                    ],
                  ),
                ),
                if (_canDismiss)
                  IconButton(
                    tooltip: dismissTooltip,
                    onPressed: onDismiss,
                    constraints: const BoxConstraints(
                      minWidth: SellOxSpacing.touchMin,
                      minHeight: SellOxSpacing.touchMin,
                    ),
                    icon: Icon(
                      Icons.close_rounded,
                      size: 20,
                      color: palette.fg,
                    ),
                  ),
              ],
            ),
            if (onReportTap != null) ...<Widget>[
              const SizedBox(height: SellOxSpacing.sm),
              Align(
                alignment: AlignmentDirectional.centerEnd,
                child: TextButton.icon(
                  onPressed: onReportTap,
                  style: TextButton.styleFrom(
                    foregroundColor: palette.fg,
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.md,
                      vertical: SellOxSpacing.sm,
                    ),
                    side: BorderSide(
                      color: palette.border,
                    ),
                    shape: RoundedRectangleBorder(
                      borderRadius: BorderRadius.circular(SellOxRadius.pill),
                    ),
                  ),
                  icon: Icon(
                    Icons.flag_outlined,
                    size: 16,
                    color: palette.fg,
                  ),
                  label: Text(
                    resolvedReportLabel,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.bodySm.copyWith(
                      color: palette.fg,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
