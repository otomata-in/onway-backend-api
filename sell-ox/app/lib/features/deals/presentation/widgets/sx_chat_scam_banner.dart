import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/deals/domain/deals_p2_models.dart';

/// Non-blocking, high-contrast bilingual `SYSTEM` risk warning banner (`P2-APP-05`).
class SxChatScamBanner extends StatelessWidget {
  const SxChatScamBanner({
    super.key,
    required this.warning,
    this.onReportTap,
    this.locale,
  });

  final ChatScamWarning warning;
  final VoidCallback? onReportTap;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final l10n = AppLocalizations.of(context);
    final isHigh = warning.level == ChatScamRiskLevel.high;

    final bg = isHigh
        ? (isDark
            ? SellOxColors.dangerRedSoftDark
            : SellOxColors.dangerRedSoftLight)
        : (isDark
            ? SellOxColors.cautionAmberSoftDark
            : SellOxColors.cautionAmberSoftLight);
    final fg = isHigh
        ? (isDark
            ? SellOxColors.dangerRedTextDark
            : SellOxColors.dangerRedTextLight)
        : (isDark
            ? SellOxColors.cautionAmberTextDark
            : SellOxColors.cautionAmberTextLight);
    final border = isHigh
        ? SellOxColors.dangerRed.withValues(alpha: 0.75)
        : SellOxColors.cautionAmber.withValues(alpha: 0.75);

    final title = warning.titleFor(l10n);
    final body = warning.bodyFor(l10n);

    return Semantics(
      liveRegion: true,
      container: true,
      label: '${l10n.dealsSafetyWarningLabel}: $title. $body',
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.all(SellOxSpacing.md),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(color: border, width: 1.5),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Icon(
              isHigh ? Icons.warning_amber_rounded : Icons.shield_outlined,
              size: 22,
              color: fg,
            ),
            const SizedBox(width: SellOxSpacing.sm),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Text(
                    title,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.title.copyWith(
                      color: fg,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.xs),
                  Text(
                    body,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.bodySm.copyWith(color: fg),
                  ),
                  if (onReportTap != null) ...<Widget>[
                    const SizedBox(height: SellOxSpacing.xs),
                    TextButton.icon(
                      onPressed: onReportTap,
                      style: TextButton.styleFrom(
                        foregroundColor: fg,
                        minimumSize: const Size(
                          SellOxSpacing.touchMin,
                          SellOxSpacing.touchMin,
                        ),
                        padding: const EdgeInsets.symmetric(
                          horizontal: SellOxSpacing.sm,
                        ),
                      ),
                      icon: Icon(Icons.flag_outlined, size: 16, color: fg),
                      label: Text(
                        l10n.dealsReport,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

