import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';

/// Map price pin pill supporting standard, selected, promoted, real-estate
/// boundary tag, and giveaway variants (`06 §5.1`, `06 §6.2 #6`, `07 §10.3`).
///
/// Wrapped in [RepaintBoundary] and enforces a `>= 48×48dp` interactive hit box
/// with explicit `Semantics` announcements in `en` and `ml`.
class SxPricePin extends StatelessWidget {
  const SxPricePin({
    super.key,
    required this.priceInr,
    required this.modeKey,
    this.listingType = ListingType.sale,
    this.priceVerdict = PriceVerdict.unknown,
    this.shortPriceOverride,
    this.hasBoundary = false,
    this.isPromoted = false,
    this.isSelected = false,
    this.isNewSince = false,
    this.showFairPriceDot = false,
    this.categoryIcon,
    this.itemHint,
    this.distanceMeters,
    this.locale,
    this.onTap,
  });

  /// Extracts a compact 1–2 word scannable item hint from a listing title for
  /// map pins (e.g. `"Apple iPhone 14 128GB Midnight"` -> `"iPhone 14"`,
  /// `"2022 Hyundai Creta SX(O) IVT"` -> `"Hyundai Creta"`).
  static String? shortHintFromTitle(String? rawTitle, {int maxChars = 16}) {
    if (rawTitle == null) return null;
    final cleaned = rawTitle
        .replaceAll(RegExp(r'\([^)]*\)'), ' ')
        .replaceAll(RegExp(r'[—–|,·/]+'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ')
        .trim();
    if (cleaned.isEmpty) return null;

    const skipLeading = <String>{
      'apple',
      'new',
      'used',
      'brand',
      'mint',
      'fresh',
      'urgent',
      'sale',
      'for',
      'rent',
      'sell',
      'almost',
      'single',
      'owner',
      'verified',
    };
    final tokens = cleaned.split(' ').where((t) => t.isNotEmpty).toList();
    // Skip noisy leading words like "Apple" or "New" (but keep if only 1 token left)
    while (tokens.length > 2 &&
        skipLeading.contains(tokens.first.toLowerCase())) {
      tokens.removeAt(0);
    }
    if (tokens.isEmpty) return null;

    final first = tokens.first;
    final second = tokens.length >= 2 ? tokens[1] : null;
    final combined = second != null ? '$first $second' : first;
    if (combined.length <= maxChars) return combined;
    if (first.length <= maxChars) return first;
    return '${first.substring(0, maxChars - 1)}…';
  }

  /// Constructs a pin directly from a canonical [MapPinDto].
  factory SxPricePin.fromDto(
    MapPinDto pin, {
    Key? key,
    bool isSelected = false,
    bool showFairPriceDot = false,
    IconData? categoryIcon,
    String? itemHint,
    Locale? locale,
    VoidCallback? onTap,
  }) {
    return SxPricePin(
      key: key ?? ValueKey<String>(pin.listingId),
      priceInr: pin.priceInr,
      modeKey: SellOxModeKey.fromWire(pin.modeKey.wireValue),
      listingType: pin.listingType,
      priceVerdict: pin.priceVerdict,
      shortPriceOverride: pin.shortPrice,
      hasBoundary: pin.hasBoundary,
      isPromoted: pin.isPromoted,
      isSelected: isSelected,
      isNewSince: pin.isNewSince,
      showFairPriceDot: showFairPriceDot,
      categoryIcon: categoryIcon,
      itemHint: itemHint,
      distanceMeters: pin.distanceMeters,
      locale: locale,
      onTap: onTap,
    );
  }

  final int priceInr;
  final SellOxModeKey modeKey;
  final ListingType listingType;
  final PriceVerdict priceVerdict;
  final String? shortPriceOverride;
  final bool hasBoundary;
  final bool isPromoted;
  final bool isSelected;
  final bool isNewSince;
  final bool showFairPriceDot;
  final IconData? categoryIcon;
  /// Optional short 1–2 word item hint rendered as a compact second line
  /// below the price at closer zoom levels (`zoom >= 13`) and inside spiderfy.
  final String? itemHint;
  final int? distanceMeters;
  final Locale? locale;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final activeLocale = locale ?? Localizations.localeOf(context);
    final l10n = AppLocalizations.of(context);
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final disableAnimations = MediaQuery.disableAnimationsOf(context);

    final pinTheme = SellOxModeThemeExtension.resolve(
      modeKey: modeKey.wireKey,
      brightness: brightness,
      locale: activeLocale,
    );

    final isGiveaway = listingType == ListingType.giveaway && priceInr == 0;
    final isRent = listingType == ListingType.rent;
    final priceLabel = isGiveaway
        ? InrFormatter.freeLabel(activeLocale)
        : (shortPriceOverride != null && shortPriceOverride!.trim().isNotEmpty
            ? shortPriceOverride!.trim()
            : InrFormatter.formatPin(
                priceInr,
                locale: activeLocale,
                isGiveaway: isGiveaway,
                isRent: isRent,
              ));

    final bgColor = isSelected ? pinTheme.ctaBg : pinTheme.pinBg;
    final fgColor = isSelected ? pinTheme.onPrimary : pinTheme.inkPrimary;
    final iconColor = isSelected ? pinTheme.onPrimary : pinTheme.primary;
    final borderColor = isSelected
        ? Colors.white
        : (isPromoted ? SellOxColors.goldAmberRim : pinTheme.pinBorder);
    final borderWidth = isSelected ? 2.5 : (isPromoted ? 1.75 : 1.75);
    final radius = hasBoundary ? SellOxRadius.sm : SellOxRadius.pill;

    final verdictRole = FairPriceVisualRole.fromVerdict(priceVerdict.wireValue);
    final shouldShowDot = showFairPriceDot && priceVerdict != PriceVerdict.unknown;

    final trimmedHint = itemHint?.trim();
    final hasHint = trimmedHint != null && trimmedHint.isNotEmpty;

    final semanticParts = <String>[
      if (hasHint) trimmedHint,
      priceLabel,
      modeKey.labelForLocale(activeLocale),
      if (hasBoundary) l10n.shellPricePinWithBoundary,
      if (isPromoted) l10n.shellPricePinPromoted,
      if (distanceMeters != null)
        InrFormatter.formatDistanceMeters(distanceMeters!, locale: activeLocale),
    ];

    final pill = AnimatedScale(
      scale: isSelected ? 1.14 : 1.0,
      duration: disableAnimations
          ? Duration.zero
          : (isSelected
              ? SellOxDurations.pinSelect
              : SellOxDurations.pinDeselect),
      curve: isSelected ? SellOxCurves.pinSelect : SellOxCurves.pinDeselect,
      child: Stack(
        clipBehavior: Clip.none,
        children: <Widget>[
          AnimatedContainer(
            duration:
                disableAnimations ? Duration.zero : SellOxDurations.pinDeselect,
            padding: EdgeInsets.symmetric(
              horizontal: 9,
              vertical: hasHint ? 4 : 5,
            ),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(hasHint ? SellOxRadius.md : radius),
              border: Border.all(color: borderColor, width: borderWidth),
              boxShadow: isDark
                  ? (isSelected
                      ? <BoxShadow>[
                          BoxShadow(
                            color: pinTheme.primary.withValues(alpha: 0.35),
                            blurRadius: 10,
                          ),
                        ]
                      : null)
                  : <BoxShadow>[
                      BoxShadow(
                        color: isSelected
                            ? pinTheme.primary.withValues(alpha: 0.30)
                            : const Color(0x280F172A),
                        blurRadius: isSelected ? 12 : 8,
                        offset: const Offset(0, 3),
                      ),
                    ],
            ),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    if (shouldShowDot) ...<Widget>[
                      Container(
                        width: 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: verdictRole.accentColor,
                          shape: BoxShape.circle,
                          border: Border.all(color: Colors.white, width: 1.5),
                        ),
                      ),
                      const SizedBox(width: 4),
                    ],
                    Icon(
                      categoryIcon ?? modeKey.icon,
                      size: 14,
                      color: iconColor,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      priceLabel,
                      maxLines: 1,
                      textDirection: TextDirection.ltr,
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: pinTheme.typography.pricePin.copyWith(
                        color: fgColor,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                    if (isPromoted) ...<Widget>[
                      const SizedBox(width: 3),
                      Icon(
                        Icons.star_rounded,
                        size: 12,
                        color: isSelected
                            ? pinTheme.onPrimary
                            : SellOxColors.goldAmber,
                      ),
                    ],
                  ],
                ),
                if (hasHint)
                  Padding(
                    padding: const EdgeInsets.only(top: 1),
                    child: Text(
                      trimmedHint,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: pinTheme.typography.badge.copyWith(
                        fontSize: 9.5,
                        height: 1.1,
                        fontWeight: FontWeight.w600,
                        color: isSelected
                            ? pinTheme.onPrimary.withValues(alpha: 0.92)
                            : pinTheme.inkSecondary,
                      ),
                    ),
                  ),
              ],
            ),
          ),
          if (isNewSince)
            PositionedDirectional(
              top: -2,
              end: -2,
              child: Container(
                width: 8,
                height: 8,
                decoration: BoxDecoration(
                  color: pinTheme.primary,
                  shape: BoxShape.circle,
                  border: Border.all(color: Colors.white, width: 1.5),
                ),
              ),
            ),
        ],
      ),
    );

    return RepaintBoundary(
      child: Semantics(
        button: true,
        selected: isSelected,
        label: semanticParts.join(', '),
        child: ExcludeSemantics(
          child: GestureDetector(
            behavior: HitTestBehavior.opaque,
            onTap: onTap,
            child: ConstrainedBox(
              constraints: const BoxConstraints(
                minWidth: SellOxSpacing.touchMin,
                minHeight: SellOxSpacing.touchMin,
              ),
              child: Center(
                widthFactor: 1.0,
                heightFactor: 1.0,
                child: pill,
              ),
            ),
          ),
        ),
      ),
    );
  }
}
