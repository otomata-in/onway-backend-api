import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/deals/domain/deals_p3_models.dart';

/// Visit scheduling card with turn-taking confirm/reschedule/cancel actions,
/// `.ics` calendar export, safety trip summary share trigger, and strict
/// `CONFIRMED`-only exact-location reveal privacy guard (`P3-APP-01`).
class SxVisitScheduleCard extends StatelessWidget {
  const SxVisitScheduleCard({
    super.key,
    required this.visit,
    required this.currentUserId,
    this.onConfirm,
    this.onReschedule,
    this.onCancel,
    this.onExportIcs,
    this.onShareSafetySummary,
    this.locale,
  });

  final VisitScheduleState visit;
  final String currentUserId;
  final VoidCallback? onConfirm;
  final VoidCallback? onReschedule;
  final VoidCallback? onCancel;
  final ValueChanged<String>? onExportIcs;
  final ValueChanged<String>? onShareSafetySummary;
  final Locale? locale;

  String _formatIstDateTime(DateTime dt) {
    final ist = dt.toUtc().add(const Duration(hours: 5, minutes: 30));
    String two(int n) => n.toString().padLeft(2, '0');
    return '${ist.year}-${two(ist.month)}-${two(ist.day)} • ${two(ist.hour)}:${two(ist.minute)} IST';
  }

  ({Color bg, Color fg, Color border, IconData icon, String label})
      _resolveStatusStyle(Brightness brightness, AppLocalizations l10n) {
    final isDark = brightness == Brightness.dark;
    return switch (visit.status) {
      VisitStatus.confirmed => (
          bg: isDark
              ? SxColors.verifiedGreenSoftDark
              : SxColors.verifiedGreenSoftLight,
          fg: isDark
              ? SxColors.verifiedGreenTextDark
              : SxColors.verifiedGreenTextLight,
          border: SxColors.verifiedGreen,
          icon: Icons.check_circle_outline_rounded,
          label: l10n.dealsVisitConfirmed,
        ),
      VisitStatus.cancelled || VisitStatus.noShow => (
          bg: isDark ? SxColors.dangerRedSoftDark : SxColors.dangerRedSoftLight,
          fg: isDark ? SxColors.dangerRedTextDark : SxColors.dangerRedTextLight,
          border: SxColors.dangerRed,
          icon: Icons.cancel_outlined,
          label: visit.status == VisitStatus.noShow
              ? l10n.dealsVisitNoShow
              : l10n.dealsCancelled,
        ),
      VisitStatus.completed => (
          bg: isDark ? SxColors.fairPriceSoftDark : SxColors.fairPriceSoftLight,
          fg: isDark ? SxColors.fairPriceTextDark : SxColors.fairPriceTextLight,
          border: SxColors.fairPrice,
          icon: Icons.task_alt_rounded,
          label: l10n.dealsVisitCompleted,
        ),
      VisitStatus.rescheduled => (
          bg: isDark
              ? SxColors.cautionAmberSoftDark
              : SxColors.cautionAmberSoftLight,
          fg: isDark
              ? SxColors.cautionAmberTextDark
              : SxColors.cautionAmberTextLight,
          border: SxColors.cautionAmber,
          icon: Icons.update_rounded,
          label: l10n.dealsVisitRescheduled,
        ),
      _ => (
          bg: isDark
              ? SxColors.cautionAmberSoftDark
              : SxColors.cautionAmberSoftLight,
          fg: isDark
              ? SxColors.cautionAmberTextDark
              : SxColors.cautionAmberTextLight,
          border: SxColors.cautionAmber,
          icon: Icons.schedule_rounded,
          label: l10n.dealsVisitProposed,
        ),
    };
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final brightness = Theme.of(context).brightness;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final l10n = AppLocalizations.of(context);
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );
    final statusStyle = _resolveStatusStyle(brightness, l10n);
    final canConfirm = visit.canConfirmBy(currentUserId) && onConfirm != null;
    final canMutate = visit.canRescheduleOrCancel;

    final locationDisplay = visit.displayLocation(locale: activeLocale);
    final privacyCaption = visit.safeMeetSpot != null
        ? l10n.dealsPrivacySafeMeetSpot(
            visit.safeMeetSpot!.spotType.labelFor(l10n),
          )
        : (visit.exactLocationRevealed
            ? l10n.dealsPrivacyRevealed
            : l10n.dealsPrivacyHidden);

    return Semantics(
      container: true,
      label:
          '${l10n.dealsVisitScheduleLabel}: ${statusStyle.label}, $locationDisplay',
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
                    Icon(Icons.event_note_rounded, size: 20, color: ext.primary),
                    const SizedBox(width: SxSpacing.xs),
                    Flexible(
                      child: Text(
                        l10n.dealsVisitScheduledTitle,
                        style: type.title,
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
                Container(
                  key: ValueKey<String>('visit_status_${visit.status.wireValue}'),
                  padding: const EdgeInsets.symmetric(
                    horizontal: SxSpacing.sm,
                    vertical: SxSpacing.xs,
                  ),
                  decoration: BoxDecoration(
                    color: statusStyle.bg,
                    borderRadius: BorderRadius.circular(SxRadius.pill),
                    border: Border.all(
                      color: statusStyle.border.withValues(alpha: 0.55),
                    ),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      Icon(statusStyle.icon, size: 14, color: statusStyle.fg),
                      const SizedBox(width: SxSpacing.xs),
                      Text(
                        statusStyle.label,
                        style: type.badge.copyWith(color: statusStyle.fg),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: SxSpacing.sm),
            Text(
              _formatIstDateTime(visit.scheduledAt),
              style: type.body.copyWith(
                fontWeight: FontWeight.w600,
                fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
              ),
              textHeightBehavior: SxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SxSpacing.xs),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Icon(
                  visit.safeMeetSpot != null
                      ? visit.safeMeetSpot!.spotType.icon
                      : (visit.exactLocationRevealed
                          ? Icons.location_on_rounded
                          : Icons.shield_outlined),
                  size: 18,
                  color: visit.exactLocationRevealed
                      ? SxColors.verifiedGreen
                      : ext.inkSecondary,
                ),
                const SizedBox(width: SxSpacing.xs),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        locationDisplay,
                        key: const ValueKey<String>('visit_location_text'),
                        style: type.bodySm.copyWith(color: ext.inkPrimary),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                      const SizedBox(height: 2),
                      Text(
                        privacyCaption,
                        key: const ValueKey<String>('visit_privacy_caption'),
                        style: type.caption,
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ],
                  ),
                ),
              ],
            ),
            if (visit.notes != null && visit.notes!.trim().isNotEmpty) ...<Widget>[
              const SizedBox(height: SxSpacing.sm),
              Text(
                visit.notes!.trim(),
                style: type.bodySm,
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ],
            if (visit.status == VisitStatus.cancelled &&
                visit.cancelReason != null &&
                visit.cancelReason!.trim().isNotEmpty) ...<Widget>[
              const SizedBox(height: SxSpacing.sm),
              Text(
                l10n.dealsVisitCancelReason(visit.cancelReason!.trim()),
                style: type.caption,
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ],
            const SizedBox(height: SxSpacing.md),
            Wrap(
              spacing: SxSpacing.sm,
              runSpacing: SxSpacing.xs,
              children: <Widget>[
                if (canConfirm)
                  FilledButton.icon(
                    key: const ValueKey<String>('visit_confirm_button'),
                    onPressed: onConfirm,
                    style: FilledButton.styleFrom(
                      backgroundColor: ext.ctaBg,
                      foregroundColor: ext.onPrimary,
                      minimumSize:
                          const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                    ),
                    icon: const Icon(Icons.check_rounded, size: 18),
                    label: Text(
                      l10n.dealsVisitConfirm,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ),
                if (canMutate && onReschedule != null)
                  OutlinedButton.icon(
                    key: const ValueKey<String>('visit_reschedule_button'),
                    onPressed: onReschedule,
                    style: OutlinedButton.styleFrom(
                      minimumSize:
                          const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                    ),
                    icon: const Icon(Icons.edit_calendar_rounded, size: 18),
                    label: Text(
                      l10n.dealsVisitReschedule,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ),
                if (canMutate && onCancel != null)
                  TextButton.icon(
                    key: const ValueKey<String>('visit_cancel_button'),
                    onPressed: onCancel,
                    style: TextButton.styleFrom(
                      foregroundColor: brightness == Brightness.dark
                          ? SxColors.dangerRedTextDark
                          : SxColors.dangerRed,
                      minimumSize:
                          const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                    ),
                    icon: const Icon(Icons.close_rounded, size: 18),
                    label: Text(
                      l10n.dealsCancel,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ),
                if (onExportIcs != null)
                  OutlinedButton.icon(
                    key: const ValueKey<String>('visit_export_ics_button'),
                    onPressed: () => onExportIcs!(
                      VisitIcsExporter.generateIcs(
                        visit,
                        locale: activeLocale,
                      ),
                    ),
                    style: OutlinedButton.styleFrom(
                      minimumSize:
                          const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                    ),
                    icon: const Icon(Icons.calendar_month_outlined, size: 18),
                    label: Text(
                      l10n.dealsVisitAddToCalendar,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ),
                if (onShareSafetySummary != null)
                  TextButton.icon(
                    key: const ValueKey<String>('visit_share_safety_button'),
                    onPressed: () => onShareSafetySummary!(
                      VisitIcsExporter.formatSafetyTripSummary(
                        visit,
                        l10n: l10n,
                        locale: activeLocale,
                      ),
                    ),
                    style: TextButton.styleFrom(
                      minimumSize:
                          const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                    ),
                    icon: const Icon(Icons.share_outlined, size: 18),
                    label: Text(
                      l10n.dealsVisitShareSafety,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
