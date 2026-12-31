import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// 5-tier color-blind-safe fair-price verdict badge (`06 §2.3`, `06 §6.3`).
///
/// Always pairs **color + geometric icon + localized text (`en`/`ml`)** so
/// `PriceVerdict` is never communicated by hue alone (WCAG 1.4.1).
class SxFairPriceBadge extends StatelessWidget {
  const SxFairPriceBadge({
    super.key,
    required this.role,
    this.deltaPct,
    this.compact = false,
    this.locale,
    this.outlined = false,
  });

  /// Constructs a badge from wire [PriceVerdict] enum (`GOOD` | `FAIR` | `HIGH` | `UNKNOWN`).
  factory SxFairPriceBadge.fromVerdict(
    PriceVerdict verdict, {
    Key? key,
    double? deltaPct,
    bool hasPriceAnomaly = false,
    bool compact = false,
    Locale? locale,
    bool outlined = false,
  }) {
    return SxFairPriceBadge(
      key: key,
      role: FairPriceVisualRole.fromVerdict(
        verdict.wireValue,
        deltaPct: deltaPct,
        hasPriceAnomaly: hasPriceAnomaly,
      ),
      deltaPct: deltaPct,
      compact: compact,
      locale: locale,
      outlined: outlined,
    );
  }

  /// Constructs a badge from raw tier/verdict string (`GREAT_DEAL`, `FAIR`,
  /// `SLIGHTLY_HIGH`, `OVERPRICED`, `UNKNOWN`, or wire `GOOD`/`HIGH`).
  factory SxFairPriceBadge.fromWire(
    String verdict, {
    Key? key,
    double? deltaPct,
    bool hasPriceAnomaly = false,
    bool compact = false,
    Locale? locale,
    bool outlined = false,
  }) {
    return SxFairPriceBadge(
      key: key,
      role: FairPriceVisualRole.fromVerdict(
        verdict,
        deltaPct: deltaPct,
        hasPriceAnomaly: hasPriceAnomaly,
      ),
      deltaPct: deltaPct,
      compact: compact,
      locale: locale,
      outlined: outlined,
    );
  }

  final FairPriceVisualRole role;
  final double? deltaPct;
  final bool compact;
  final Locale? locale;
  final bool outlined;

  /// Localized label for [role] (`en` or `ml`, never uppercased).
  static String labelForRole(
    FairPriceVisualRole role, {
    required Locale locale,
    bool compact = false,
  }) {
    final isMl = locale.languageCode == 'ml';
    return switch (role) {
      FairPriceVisualRole.greatDeal =>
        isMl ? (compact ? 'മികച്ച വില' : 'മികച്ച ഡീൽ') : (compact ? 'Great' : 'Great Deal'),
      FairPriceVisualRole.fair =>
        isMl ? (compact ? 'ന്യായവില' : 'ന്യായമായ വില') : (compact ? 'Fair' : 'Fair Price'),
      FairPriceVisualRole.slightlyHigh =>
        isMl ? (compact ? 'അൽപ്പം കൂടുതൽ' : 'വിപണിയേക്കാൾ കൂടുതൽ') : (compact ? 'High' : 'Slightly High'),
      FairPriceVisualRole.overpriced =>
        isMl ? 'അമിതവില' : 'Overpriced',
      FairPriceVisualRole.unknown =>
        isMl ? (compact ? 'കണക്കാക്കിയില്ല' : 'വില വിവരം ലഭ്യമല്ല') : (compact ? 'No est.' : 'No Estimate'),
    };
  }

  static String? _formatDelta(double? deltaPct) {
    if (deltaPct == null || !deltaPct.isFinite || deltaPct == 0) {
      return null;
    }
    final rounded = deltaPct.round();
    if (rounded == 0) {
      return null;
    }
    return rounded > 0 ? '+$rounded%' : '$rounded%';
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final l10n = AppLocalizations.of(context);
    final brightness = Theme.of(context).brightness;
    final bg = role.backgroundColor(brightness);
    final fg = role.textColor(brightness);
    final label = switch (role) {
      FairPriceVisualRole.greatDeal =>
        compact ? l10n.shellFairPriceGreatCompact : l10n.shellFairPriceGreat,
      FairPriceVisualRole.fair =>
        compact ? l10n.shellFairPriceFairCompact : l10n.shellFairPriceFair,
      FairPriceVisualRole.slightlyHigh =>
        compact ? l10n.shellFairPriceHighCompact : l10n.shellFairPriceHigh,
      FairPriceVisualRole.overpriced => l10n.shellFairPriceOverpriced,
      FairPriceVisualRole.unknown => compact
          ? l10n.shellFairPriceUnknownCompact
          : l10n.shellFairPriceUnknown,
    };
    final deltaText = _formatDelta(deltaPct);
    final fullText = deltaText != null ? '$label · $deltaText' : label;

    final semanticText = l10n.shellFairPriceSemantic(fullText);

    return Semantics(
      label: semanticText,
      child: ExcludeSemantics(
        child: Container(
          padding: EdgeInsets.symmetric(
            horizontal: compact ? SellOxSpacing.sm : 10,
            vertical: compact ? 3 : 5,
          ),
          decoration: BoxDecoration(
            color: bg,
            borderRadius: BorderRadius.circular(SellOxRadius.xs),
            border: outlined
                ? Border.all(
                    color: role.accentColor.withValues(alpha: 0.45),
                  )
                : null,
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Icon(
                role.icon,
                size: compact ? 13 : 14,
                color: fg,
              ),
              const SizedBox(width: SellOxSpacing.xs),
              Flexible(
                child: Text(
                  fullText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.badge.copyWith(
                    color: fg,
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
