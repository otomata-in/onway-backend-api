import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Partner inspection metadata for listing detail trust attribution (`P3-APP-03`).
@immutable
class PartnerInspectionSummary {
  const PartnerInspectionSummary({
    required this.partnerName,
    required this.inspectedAt,
    this.reportId,
    this.checkpointsPassed,
    this.totalCheckpoints,
    this.summaryNoteEn,
    this.summaryNoteMl,
  });

  final String partnerName;
  final DateTime inspectedAt;
  final String? reportId;
  final int? checkpointsPassed;
  final int? totalCheckpoints;
  final String? summaryNoteEn;
  final String? summaryNoteMl;

  String? localizedNote(Locale locale) =>
      locale.languageCode == 'ml' &&
              summaryNoteMl != null &&
              summaryNoteMl!.trim().isNotEmpty
          ? summaryNoteMl
          : summaryNoteEn;
}

/// Partner `"Inspected"` trust badge widget for listing detail (`P3-APP-03`).
///
/// Supports both a compact pill (`compact: true`) and a rich listing-detail
/// trust card showing partner attribution and checkpoint score.
class SxPartnerInspectedBadge extends StatelessWidget {
  const SxPartnerInspectedBadge({
    super.key,
    required this.inspection,
    this.compact = false,
    this.onViewReport,
    this.locale,
  });

  final PartnerInspectionSummary inspection;
  final bool compact;
  final VoidCallback? onViewReport;
  final Locale? locale;

  String _formatDate(DateTime dt) {
    final u = dt.toUtc();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${u.year}-${two(u.month)}-${two(u.day)}';
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final greenBg = isDark
        ? SxColors.verifiedGreenSoftDark
        : SxColors.verifiedGreenSoftLight;
    final greenFg = isDark
        ? SxColors.verifiedGreenTextDark
        : SxColors.verifiedGreenTextLight;
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );

    final badgeTitle = isMl ? 'പരിശോധിച്ചത്' : 'Inspected';
    final hasScore = inspection.checkpointsPassed != null &&
        inspection.totalCheckpoints != null &&
        inspection.totalCheckpoints! > 0;
    final scoreText = hasScore
        ? '${inspection.checkpointsPassed}/${inspection.totalCheckpoints}'
        : null;

    if (compact) {
      return Semantics(
        label: '$badgeTitle • ${inspection.partnerName}',
        child: ExcludeSemantics(
          child: Container(
            padding: const EdgeInsets.symmetric(
              horizontal: SxSpacing.sm,
              vertical: 4,
            ),
            decoration: BoxDecoration(
              color: greenBg,
              borderRadius: BorderRadius.circular(SxRadius.pill),
              border: Border.all(
                color: SxColors.verifiedGreen.withValues(alpha: 0.55),
              ),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Icon(Icons.fact_check_outlined, size: 14, color: greenFg),
                const SizedBox(width: SxSpacing.xs),
                Flexible(
                  child: Text(
                    badgeTitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: type.badge.copyWith(color: greenFg),
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
          ),
        ),
      );
    }

    final note = inspection.localizedNote(activeLocale);

    return Semantics(
      container: true,
      label: '$badgeTitle by ${inspection.partnerName}',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.md),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(
            color: SxColors.verifiedGreen.withValues(alpha: 0.45),
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SxSpacing.sm,
              runSpacing: SxSpacing.xs,
              children: <Widget>[
                Container(
                  key: const ValueKey<String>('partner_inspected_pill'),
                  padding: const EdgeInsets.symmetric(
                    horizontal: SxSpacing.sm,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: greenBg,
                    borderRadius: BorderRadius.circular(SxRadius.pill),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      Icon(Icons.fact_check_rounded, size: 15, color: greenFg),
                      const SizedBox(width: SxSpacing.xs),
                      Text(
                        badgeTitle,
                        style: type.badge.copyWith(color: greenFg),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ],
                  ),
                ),
                if (scoreText != null)
                  Text(
                    isMl
                        ? '$scoreText പരിശോധനകൾ വിജയിച്ചു'
                        : '$scoreText checkpoints passed',
                    style: type.caption.copyWith(color: greenFg),
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
              ],
            ),
            const SizedBox(height: SxSpacing.sm),
            Text(
              isMl
                  ? 'പങ്കാളി: ${inspection.partnerName} • ${_formatDate(inspection.inspectedAt)}'
                  : 'Partner: ${inspection.partnerName} • ${_formatDate(inspection.inspectedAt)}',
              style: type.bodySm.copyWith(
                color: ext.inkPrimary,
                fontWeight: FontWeight.w600,
              ),
              textHeightBehavior: SxTypography.safeTextHeightBehavior,
            ),
            if (note != null && note.trim().isNotEmpty) ...<Widget>[
              const SizedBox(height: 4),
              Text(
                note.trim(),
                style: type.bodySm,
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ],
            if (onViewReport != null) ...<Widget>[
              const SizedBox(height: SxSpacing.xs),
              TextButton.icon(
                key: const ValueKey<String>('partner_inspected_report_button'),
                onPressed: onViewReport,
                style: TextButton.styleFrom(
                  minimumSize:
                      const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                ),
                icon: const Icon(Icons.description_outlined, size: 18),
                label: Text(
                  isMl ? 'പരിശോധനാ റിപ്പോർട്ട് കാണുക' : 'View inspection report',
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
