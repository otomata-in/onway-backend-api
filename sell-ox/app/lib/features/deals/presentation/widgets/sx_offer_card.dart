import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/deals/domain/deals_p2_models.dart';

/// Inline structured Offer card (`P2-APP-05`).
///
/// Supports Send / Counter / Accept / Decline / Withdraw actions,
/// displays a `48h` expiry countdown, and renders an optional exchange note.
class SxOfferCard extends StatelessWidget {
  const SxOfferCard({
    super.key,
    required this.offer,
    required this.isFromMe,
    this.now,
    this.onSend,
    this.onCounter,
    this.onAccept,
    this.onDecline,
    this.onWithdraw,
    this.locale,
  });

  final DealOffer offer;
  final bool isFromMe;
  final DateTime? now;
  final VoidCallback? onSend;
  final VoidCallback? onCounter;
  final VoidCallback? onAccept;
  final VoidCallback? onDecline;
  final VoidCallback? onWithdraw;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final effectiveNow = now ?? DateTime.now().toUtc();
    final expired = offer.isExpiredAt(effectiveNow);
    final isPending = offer.status == DealOfferStatus.pending && !expired;
    final isDraft = offer.status == DealOfferStatus.draft;

    final statusPalette = _statusColors(offer.status, expired, isDark, ext);
    final headerLabel = isDraft
        ? (isMl ? 'പുതിയ ഓഫർ' : 'Draft Offer')
        : isFromMe
            ? (isMl ? 'നിങ്ങളുടെ ഓഫർ' : 'Your Offer')
            : (isMl ? 'ലഭിച്ച ഓഫർ' : 'Received Offer');

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight,
        borderRadius: BorderRadius.circular(SellOxRadius.lg),
        border: Border.all(
          color: statusPalette.border,
          width: 1.5,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(
                Icons.local_offer_outlined,
                size: 18,
                color: ext.primary,
              ),
              const SizedBox(width: SellOxSpacing.xs),
              Expanded(
                child: Text(
                  headerLabel,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.bodySm.copyWith(
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.sm,
                  vertical: 4,
                ),
                decoration: BoxDecoration(
                  color: statusPalette.bg,
                  borderRadius: BorderRadius.circular(SellOxRadius.pill),
                ),
                child: Text(
                  offer.formattedCountdown(effectiveNow, isMl: isMl),
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption.copyWith(
                    color: statusPalette.fg,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.sm),
          Text(
            InrFormatter.formatExact(offer.amountInr, locale: activeLocale),
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.h2.copyWith(
              color: isDark
                  ? SellOxColors.inkPrimaryDark
                  : SellOxColors.inkPrimaryLight,
            ),
          ),
          if (offer.exchangeNote != null &&
              offer.exchangeNote!.trim().isNotEmpty) ...<Widget>[
            const SizedBox(height: SellOxSpacing.xs),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Icon(
                  Icons.swap_horiz_rounded,
                  size: 16,
                  color: isDark
                      ? SellOxColors.inkSecondaryDark
                      : SellOxColors.inkSecondaryLight,
                ),
                const SizedBox(width: SellOxSpacing.xs),
                Expanded(
                  child: Text(
                    offer.exchangeNote!.trim(),
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.bodySm.copyWith(
                      color: isDark
                          ? SellOxColors.inkSecondaryDark
                          : SellOxColors.inkSecondaryLight,
                    ),
                  ),
                ),
              ],
            ),
          ],
          if (isDraft && onSend != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.md),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: onSend,
                style: FilledButton.styleFrom(
                  backgroundColor: ext.primary,
                  minimumSize: const Size(
                    SellOxSpacing.touchMin,
                    SellOxSpacing.touchMin,
                  ),
                ),
                icon: const Icon(Icons.send_rounded, size: 18),
                label: Text(isMl ? 'ഓഫർ അയയ്ക്കുക' : 'Send Offer'),
              ),
            ),
          ] else if (isPending) ...<Widget>[
            const SizedBox(height: SellOxSpacing.md),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              children: <Widget>[
                if (!isFromMe && onAccept != null)
                  FilledButton(
                    onPressed: onAccept,
                    style: FilledButton.styleFrom(
                      backgroundColor: SellOxColors.verifiedGreen,
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(isMl ? 'സ്വീകരിക്കുക' : 'Accept'),
                  ),
                if (onCounter != null)
                  OutlinedButton(
                    onPressed: onCounter,
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(isMl ? 'പുതിയ വില' : 'Counter'),
                  ),
                if (!isFromMe && onDecline != null)
                  TextButton(
                    onPressed: onDecline,
                    style: TextButton.styleFrom(
                      foregroundColor: SellOxColors.dangerRed,
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(isMl ? 'നിരസിക്കുക' : 'Decline'),
                  ),
                if (isFromMe && onWithdraw != null)
                  TextButton(
                    onPressed: onWithdraw,
                    style: TextButton.styleFrom(
                      foregroundColor: SellOxColors.dangerRed,
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(isMl ? 'പിൻവലിക്കുക' : 'Withdraw'),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }

  ({Color bg, Color fg, Color border}) _statusColors(
    DealOfferStatus status,
    bool expired,
    bool isDark,
    SellOxModeThemeExtension ext,
  ) {
    if (status == DealOfferStatus.accepted) {
      return (
        bg: isDark
            ? SellOxColors.verifiedGreenSoftDark
            : SellOxColors.verifiedGreenSoftLight,
        fg: isDark
            ? SellOxColors.verifiedGreenTextDark
            : SellOxColors.verifiedGreenTextLight,
        border: SellOxColors.verifiedGreen.withValues(alpha: 0.6),
      );
    }
    if (status == DealOfferStatus.declined ||
        status == DealOfferStatus.withdrawn ||
        expired) {
      return (
        bg: isDark
            ? SellOxColors.dangerRedSoftDark
            : SellOxColors.dangerRedSoftLight,
        fg: isDark
            ? SellOxColors.dangerRedTextDark
            : SellOxColors.dangerRedTextLight,
        border: SellOxColors.dangerRed.withValues(alpha: 0.45),
      );
    }
    return (
      bg: ext.primarySoft,
      fg: ext.badgeText,
      border: ext.primary.withValues(alpha: 0.45),
    );
  }
}
