import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';

/// Horizontal bottom peek carousel synced bidirectionally with map pins
/// (`06 §6.2 #9`, `07 §8.3`, `08 §5.3`).
class SxMapPeekCarousel extends StatelessWidget {
  const SxMapPeekCarousel({
    super.key,
    required this.pageController,
    required this.listings,
    required this.selectedListingId,
    required this.isProgrammaticScroll,
    required this.onPageChanged,
    required this.onCardTap,
    this.onWatchToggle,
    this.lowDataMode = false,
  });

  final PageController pageController;
  final List<ListingCardDto> listings;
  final String? selectedListingId;
  final bool isProgrammaticScroll;
  final ValueChanged<int> onPageChanged;
  final ValueChanged<ListingCardDto> onCardTap;
  final void Function(ListingCardDto listing, bool isWatched)? onWatchToggle;
  final bool lowDataMode;

  @override
  Widget build(BuildContext context) {
    if (listings.isEmpty) {
      return const SizedBox.shrink();
    }

    final locale = Localizations.localeOf(context);
    final needsExtraMalayalamHeight =
        locale.languageCode == const Locale('ml').languageCode;
    final textScale = MediaQuery.textScalerOf(context).scale(1.0);
    // Auto-expand height so location/date footer never clips when spec chips wrap.
    final baseHeight =
        (needsExtraMalayalamHeight || textScale > 1.3) ? 216.0 : 196.0;
    final expandedHeight =
        textScale > 1.6 ? baseHeight + ((textScale - 1.3) * 48.0) : baseHeight;

    return SizedBox(
      height: expandedHeight,
      child: PageView.builder(
        controller: pageController,
        itemCount: listings.length,
        onPageChanged: (index) {
          if (isProgrammaticScroll) {
            return;
          }
          onPageChanged(index);
        },
        itemBuilder: (context, index) {
          final listing = listings[index];
          final isSelected = listing.id == selectedListingId;
          return Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.xs,
              vertical: SellOxSpacing.xs,
            ),
            child: RepaintBoundary(
              child: SxListingCard(
                key: ValueKey<String>('peek_${listing.id}'),
                listing: listing,
                variant: SxListingCardVariant.carousel,
                isSelected: isSelected,
                lowDataMode: lowDataMode,
                locale: locale,
                onTap: () => onCardTap(listing),
                onWatchToggle: onWatchToggle == null
                    ? null
                    : (watched) => onWatchToggle!(listing, watched),
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Compact server cluster marker bubble displaying count + optional minimum price.
class SxClusterMarker extends StatelessWidget {
  const SxClusterMarker({
    super.key,
    required this.count,
    required this.minPriceLabel,
    required this.onTap,
  });

  final int count;
  final String? minPriceLabel;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    return RepaintBoundary(
      child: Semantics(
        button: true,
        label: minPriceLabel != null
            ? '$count listings, starting $minPriceLabel'
            : '$count listings cluster',
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onTap: onTap,
          child: ConstrainedBox(
            constraints: const BoxConstraints(
              minWidth: SellOxSpacing.touchMin,
              minHeight: SellOxSpacing.touchMin,
            ),
            child: Center(
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 10,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: ext.ctaBg,
                  borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  border: Border.all(color: Colors.white, width: 2),
                  boxShadow: const <BoxShadow>[
                    BoxShadow(
                      color: Color(0x330F172A),
                      blurRadius: 10,
                      offset: Offset(0, 3),
                    ),
                  ],
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Text(
                      '$count',
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.caption.copyWith(
                        color: ext.onPrimary,
                        fontWeight: FontWeight.w700,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                    if (minPriceLabel != null)
                      Text(
                        minPriceLabel!,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.badge.copyWith(
                          color: ext.onPrimary.withValues(alpha: 0.92),
                          fontFeatures: const <FontFeature>[
                            FontFeature.tabularFigures(),
                          ],
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
