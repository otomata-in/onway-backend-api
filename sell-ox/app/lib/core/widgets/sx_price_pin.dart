import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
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
    this.distanceMeters,
    this.locale,
    this.onTap,
  });

  /// Constructs a pin directly from a canonical [MapPinDto].
  factory SxPricePin.fromDto(
    MapPinDto pin, {
    Key? key,
    bool isSelected = false,
    bool showFairPriceDot = false,
    IconData? categoryIcon,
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
  final int? distanceMeters;
  final Locale? locale;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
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

    final semanticParts = <String>[
      priceLabel,
      modeKey.labelForLocale(activeLocale),
      if (hasBoundary) (isMl ? 'അതിർത്തി സഹിതം' : 'with plot boundary'),
      if (isPromoted) (isMl ? 'പ്രൊമോട്ട് ചെയ്തത്' : 'promoted'),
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
            padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
            decoration: BoxDecoration(
              color: bgColor,
              borderRadius: BorderRadius.circular(radius),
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
            child: Row(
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
          ),
          if (isNewSince)
            Positioned(
              top: -2,
              right: -2,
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
