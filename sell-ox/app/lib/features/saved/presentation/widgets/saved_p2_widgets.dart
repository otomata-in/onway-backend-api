import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/saved/domain/saved_models.dart';

/// Phase 2 formatting helpers for watchlist price-drop badges (`P2-APP-08`).
abstract final class SavedPriceDropBadgeHelper {
  /// Returns a compact, color-blind-safe label for [delta]
  /// (e.g., `'▼ ₹1,500 (-15%)'`).
  static String formatLabel(
    PriceDropDelta delta, {
    Locale locale = const Locale('en'),
  }) {
    final amount = InrFormatter.formatExact(delta.dropInr, locale: locale);
    return '▼ $amount (-${delta.dropPct}%)';
  }

  /// Returns an accessible screen-reader description for [delta].
  static String formatSemanticLabel(
    PriceDropDelta delta, {
    Locale locale = const Locale('en'),
  }) {
    final amount = InrFormatter.formatExact(delta.dropInr, locale: locale);
    final original =
        InrFormatter.formatExact(delta.priceAtWatchInr, locale: locale);
    if (locale.languageCode == 'ml') {
      return 'വില കുറഞ്ഞു: $amount (${delta.dropPct}%), മുമ്പ് $original';
    }
    return 'Price dropped by $amount (${delta.dropPct}%), down from $original';
  }

  /// Resolves the badge text when [entry] has an active price drop, or `null`.
  static String? labelForEntry(
    WatchlistEntry entry, {
    Locale locale = const Locale('en'),
  }) {
    final delta = entry.priceDropDelta;
    if (delta == null) {
      return null;
    }
    return formatLabel(delta, locale: locale);
  }
}

/// Pill badge displaying a listing's price-drop delta since watchlist save.
class SavedPriceDropBadge extends StatelessWidget {
  const SavedPriceDropBadge({
    super.key,
    required this.delta,
    this.locale = const Locale('en'),
  });

  final PriceDropDelta delta;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final bg = isDark
        ? SellOxColors.greatDealSoftDark
        : SellOxColors.greatDealSoftLight;
    final fg = isDark
        ? SellOxColors.greatDealTextDark
        : SellOxColors.greatDealTextLight;
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );

    return Semantics(
      label: SavedPriceDropBadgeHelper.formatSemanticLabel(
        delta,
        locale: locale,
      ),
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.sm,
          vertical: SellOxSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(SellOxRadius.pill),
          border: Border.all(
            color: SellOxColors.greatDeal.withValues(alpha: 0.35),
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Icon(
              Icons.trending_down_rounded,
              size: 14,
              color: fg,
            ),
            const SizedBox(width: SellOxSpacing.xs),
            Text(
              SavedPriceDropBadgeHelper.formatLabel(delta, locale: locale),
              style: type.badge.copyWith(color: fg),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ],
        ),
      ),
    );
  }
}

/// Compact chip indicating a saved item or search falls inside a custom
/// polygon area (`P2-APP-08`).
class SavedPolygonAreaChip extends StatelessWidget {
  const SavedPolygonAreaChip({
    super.key,
    this.label,
    this.vertexCount,
    this.locale = const Locale('en'),
    this.onTap,
  });

  final String? label;
  final int? vertexCount;
  final Locale locale;
  final VoidCallback? onTap;

  String _resolvedLabel() {
    final trimmed = label?.trim();
    if (trimmed != null && trimmed.isNotEmpty) {
      return trimmed;
    }
    final isMl = locale.languageCode == 'ml';
    if (vertexCount != null && vertexCount! >= 3) {
      return isMl
          ? 'പ്രദേശം ($vertexCount പോയിന്റ്)'
          : 'Custom area ($vertexCount pts)';
    }
    return isMl ? 'തിരഞ്ഞെടുത്ത പ്രദേശം' : 'Custom area';
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg =
        isDark ? SellOxColors.surfaceMutedDark : SellOxColors.surfaceMutedLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final fg =
        isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight;
    final accent =
        isDark ? SellOxColors.locationPuckDark : SellOxColors.locationPuckLight;
    final text = _resolvedLabel();
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: fg,
      inkSecondary: fg,
      inkMuted: fg,
    );

    final chip = Container(
      constraints: const BoxConstraints(
        minHeight: SellOxSpacing.touchMin,
      ),
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.md,
        vertical: SellOxSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(color: border),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            Icons.pentagon_outlined,
            size: 16,
            color: accent,
          ),
          const SizedBox(width: SellOxSpacing.xs),
          Text(
            text,
            style: type.badge.copyWith(color: fg),
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
        ],
      ),
    );

    if (onTap == null) {
      return Semantics(label: text, child: chip);
    }

    return Semantics(
      button: true,
      label: text,
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        child: chip,
      ),
    );
  }
}
