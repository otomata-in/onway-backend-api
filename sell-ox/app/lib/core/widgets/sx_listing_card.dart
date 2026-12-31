import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/utils/unit_pricing.dart';
import 'package:sellox/core/widgets/sx_blurhash_image.dart';
import 'package:sellox/core/widgets/sx_fair_price_badge.dart';

/// Display layout variants for [SxListingCard] (`06 §6.2 #10`, `06 §6.3 #15–16`).
enum SxListingCardVariant {
  grid,
  list,
  carousel,
}

/// Shared schema-driven listing card (`grid`, `list`, and `carousel` variants)
/// rendering up to 3 `cardSpecs` slots, `InrFormatter`, `IstDateFormatter`,
/// optimistic watch heart (`>= 48dp`), `SxBlurHashImage`, and `RepaintBoundary`
/// isolation (`06 §6.3`, `07 §10.3`).
class SxListingCard extends StatefulWidget {
  const SxListingCard({
    super.key,
    required this.listing,
    this.variant = SxListingCardVariant.grid,
    this.lowDataMode = false,
    this.isSelected = false,
    this.showModeBadge = false,
    this.showFairPriceBadge = true,
    this.locale,
    this.now,
    this.onTap,
    this.onWatchToggle,
  });

  final ListingCardDto listing;
  final SxListingCardVariant variant;
  final bool lowDataMode;
  final bool isSelected;
  final bool showModeBadge;
  final bool showFairPriceBadge;
  final Locale? locale;
  final DateTime? now;
  final VoidCallback? onTap;

  /// Invoked optimistically with the toggled `isWatched` state.
  final ValueChanged<bool>? onWatchToggle;

  @override
  State<SxListingCard> createState() => _SxListingCardState();
}

class _SxListingCardState extends State<SxListingCard> {
  late bool _isWatched;
  double _heartScale = 1.0;

  @override
  void initState() {
    super.initState();
    _isWatched = widget.listing.isWatched ?? false;
  }

  @override
  void didUpdateWidget(covariant SxListingCard oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.listing.id != widget.listing.id ||
        oldWidget.listing.isWatched != widget.listing.isWatched) {
      _isWatched = widget.listing.isWatched ?? false;
    }
  }

  void _handleWatchTap() {
    final next = !_isWatched;
    setState(() {
      _isWatched = next;
      _heartScale = 1.25;
    });
    widget.onWatchToggle?.call(next);
    Future<void>.delayed(SellOxDurations.microTap, () {
      if (!mounted) {
        return;
      }
      setState(() {
        _heartScale = 1.0;
      });
    });
  }

  String _resolveImageUrl() {
    final variants = widget.listing.thumbnail?.variants;
    if (variants == null) {
      return '';
    }
    if (widget.lowDataMode) {
      return variants.thumb320 ?? variants.card720 ?? '';
    }
    return switch (widget.variant) {
      SxListingCardVariant.grid => variants.card720 ?? variants.thumb320 ?? '',
      SxListingCardVariant.list ||
      SxListingCardVariant.carousel =>
        variants.card720 ?? variants.thumb320 ?? '',
    };
  }

  String _resolveFormattedPrice(Locale locale) {
    final price = widget.listing.price;
    return InrFormatter.formatListingPrice(
      price.amountInr,
      listingType: price.listingType.wireValue,
      locale: locale,
      compact: true,
    );
  }

  ResolvedUnitPrice? _resolveCardUnitPrice(Locale locale) {
    return UnitPricingResolver.resolve(
      categoryKey: widget.listing.categoryKey,
      listingType: widget.listing.price.listingType.wireValue,
      priceInr: widget.listing.price.amountInr,
      serverPricePerUnit: widget.listing.price.pricePerUnit,
      locale: locale,
    );
  }

  Widget _buildPriceBlock({
    required AppLocalizations l10n,
    required SellOxModeThemeExtension ext,
    required Locale locale,
    required String formattedPrice,
    Widget? trailingBadge,
  }) {
    final resolvedUnit = _resolveCardUnitPrice(locale);
    final isLandPrimary =
        widget.listing.categoryKey.trim().toLowerCase() == 'real_estate.land' &&
            resolvedUnit != null;

    if (isLandPrimary) {
      final totalCaption = l10n.shellListingTotalPrice(formattedPrice);
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: <Widget>[
              Text(
                resolvedUnit.compactFormatted,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.h2.copyWith(
                  fontFeatures: const <FontFeature>[
                    FontFeature.tabularFigures(),
                  ],
                ),
              ),
              if (trailingBadge != null) trailingBadge,
            ],
          ),
          const SizedBox(height: 2),
          Text(
            totalCaption,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.bodySm.copyWith(
              color: ext.inkSecondary,
              fontWeight: FontWeight.w600,
              fontFeatures: const <FontFeature>[
                FontFeature.tabularFigures(),
              ],
            ),
          ),
        ],
      );
    }

    if (resolvedUnit != null) {
      return Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            crossAxisAlignment: WrapCrossAlignment.center,
            children: <Widget>[
              Text(
                formattedPrice,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.h2.copyWith(
                  fontFeatures: const <FontFeature>[
                    FontFeature.tabularFigures(),
                  ],
                ),
              ),
              if (trailingBadge != null) trailingBadge,
            ],
          ),
          const SizedBox(height: 2),
          Text(
            resolvedUnit.compactFormatted,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.caption.copyWith(
              color: ext.inkSecondary,
              fontWeight: FontWeight.w600,
              fontFeatures: const <FontFeature>[
                FontFeature.tabularFigures(),
              ],
            ),
          ),
        ],
      );
    }

    if (trailingBadge != null) {
      return Wrap(
        spacing: SellOxSpacing.sm,
        runSpacing: SellOxSpacing.xs,
        crossAxisAlignment: WrapCrossAlignment.center,
        children: <Widget>[
          Text(
            formattedPrice,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.h2.copyWith(
              fontFeatures: const <FontFeature>[
                FontFeature.tabularFigures(),
              ],
            ),
          ),
          trailingBadge,
        ],
      );
    }

    return Text(
      formattedPrice,
      maxLines: 1,
      overflow: TextOverflow.ellipsis,
      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
      style: ext.typography.h2.copyWith(
        fontFeatures: const <FontFeature>[
          FontFeature.tabularFigures(),
        ],
      ),
    );
  }

  String _resolveMetaLine(Locale locale) {
    final parts = <String>[widget.listing.localityName];
    final dist = widget.listing.distanceMeters;
    if (dist != null) {
      parts.add(InrFormatter.formatDistanceMeters(dist, locale: locale));
    }
    final publishedIso = widget.listing.publishedAt;
    if (publishedIso != null && publishedIso.isNotEmpty) {
      final parsed = DateTime.tryParse(publishedIso);
      if (parsed != null) {
        parts.add(
          IstDateFormatter.formatRelative(
            parsed,
            now: widget.now,
            locale: locale,
          ),
        );
      }
    }
    return parts.join(' · ');
  }

  Widget _buildWatchButton({
    required bool overlaid,
    required AppLocalizations l10n,
    required SellOxModeThemeExtension ext,
  }) {
    final label =
        _isWatched ? l10n.shellWatchlistRemove : l10n.shellWatchlistAdd;
    final disableAnimations = MediaQuery.disableAnimationsOf(context);

    final icon = AnimatedScale(
      scale: _heartScale,
      duration: disableAnimations ? Duration.zero : SellOxDurations.microTap,
      curve: SellOxCurves.microTap,
      child: Icon(
        _isWatched ? Icons.favorite_rounded : Icons.favorite_border_rounded,
        size: 20,
        color: _isWatched
            ? SellOxColors.dangerRed
            : (overlaid ? Colors.white : ext.inkSecondary),
      ),
    );

    return Semantics(
      button: true,
      toggled: _isWatched,
      label: label,
      child: ExcludeSemantics(
        child: Material(
          color: Colors.transparent,
          child: InkWell(
            onTap: _handleWatchTap,
            customBorder: const CircleBorder(),
            child: SizedBox(
              width: SellOxSpacing.touchMin,
              height: SellOxSpacing.touchMin,
              child: Center(
                child: overlaid
                    ? Container(
                        width: 32,
                        height: 32,
                        decoration: const BoxDecoration(
                          color: Color(0x880F172A),
                          shape: BoxShape.circle,
                        ),
                        child: Center(child: icon),
                      )
                    : icon,
              ),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildSpecSlots(SellOxModeThemeExtension ext) {
    final slots = widget.listing.cardSpecs.take(3).toList(growable: false);
    if (slots.isEmpty) {
      return const SizedBox.shrink();
    }
    return Wrap(
      spacing: SellOxSpacing.xs,
      runSpacing: SellOxSpacing.xs,
      children: slots.map((spec) {
        return Container(
          padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
          decoration: BoxDecoration(
            color: ext.surfaceMuted,
            borderRadius: BorderRadius.circular(SellOxRadius.xs),
          ),
          child: Row(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              if (spec.iconKey != null && spec.iconKey!.isNotEmpty) ...<Widget>[
                Icon(
                  SellOxModeKey.iconForKey(spec.iconKey),
                  size: 12,
                  color: ext.inkSecondary,
                ),
                const SizedBox(width: 3),
              ],
              Flexible(
                child: Text(
                  spec.valueText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption.copyWith(
                    color: ext.inkSecondary,
                  ),
                ),
              ),
            ],
          ),
        );
      }).toList(growable: false),
    );
  }

  Widget _buildTopBadge({
    required AppLocalizations l10n,
    required Locale locale,
    required SellOxModeThemeExtension ext,
    required Brightness brightness,
  }) {
    final isDark = brightness == Brightness.dark;

    if (widget.listing.status == ListingStatus.sold) {
      return _MicroTag(
        label: l10n.statusSold,
        bg: const Color(0xCC0F172A),
        fg: Colors.white,
        typography: ext.typography,
      );
    }
    if (widget.listing.status == ListingStatus.reserved) {
      return _MicroTag(
        label: l10n.shellListingReserved,
        bg: const Color(0xCC0F172A),
        fg: Colors.white,
        typography: ext.typography,
      );
    }
    if (widget.listing.isPromoted) {
      return _MicroTag(
        label: l10n.badgePromoted,
        bg: isDark
            ? SellOxColors.goldAmberSoftDark
            : SellOxColors.goldAmberSoftLight,
        fg: isDark
            ? SellOxColors.goldAmberTextDark
            : SellOxColors.goldAmberTextLight,
        icon: Icons.star_rounded,
        typography: ext.typography,
      );
    }
    if (widget.showModeBadge) {
      final mode = SellOxModeKey.fromWire(widget.listing.modeKey.wireValue);
      return _MicroTag(
        label: mode.labelForLocale(locale),
        bg: ext.badgeBg,
        fg: ext.badgeText,
        icon: mode.icon,
        typography: ext.typography,
      );
    }
    return const SizedBox.shrink();
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final l10n = AppLocalizations.of(context);
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final formattedPrice = _resolveFormattedPrice(activeLocale);
    final metaLine = _resolveMetaLine(activeLocale);
    final isDimmed = widget.listing.status == ListingStatus.sold ||
        widget.listing.status == ListingStatus.reserved;
    final showVerdict = widget.showFairPriceBadge &&
        widget.listing.fairPriceVerdict != PriceVerdict.unknown;

    final cardDecoration = BoxDecoration(
      color: widget.variant == SxListingCardVariant.carousel
          ? ext.surfaceElevated
          : ext.surface,
      borderRadius: BorderRadius.circular(
        widget.variant == SxListingCardVariant.carousel
            ? SellOxRadius.lg
            : SellOxRadius.md,
      ),
      border: Border.all(
        color: widget.isSelected ? ext.primary : ext.borderSubtle,
        width: widget.isSelected ? 1.75 : 1.0,
      ),
      boxShadow: isDark
          ? null
          : <BoxShadow>[
              BoxShadow(
                color: widget.variant == SxListingCardVariant.carousel
                    ? const Color(0x220F172A)
                    : const Color(0x0F0F172A),
                blurRadius:
                    widget.variant == SxListingCardVariant.carousel ? 16 : 10,
                offset: Offset(
                  0,
                  widget.variant == SxListingCardVariant.carousel ? 6 : 2,
                ),
              ),
            ],
    );

    final inner = switch (widget.variant) {
      SxListingCardVariant.grid => _buildGridContent(
          l10n: l10n,
          ext: ext,
          brightness: brightness,
          locale: activeLocale,
          formattedPrice: formattedPrice,
          metaLine: metaLine,
          isDimmed: isDimmed,
          showVerdict: showVerdict,
        ),
      SxListingCardVariant.list ||
      SxListingCardVariant.carousel =>
        _buildHorizontalContent(
          l10n: l10n,
          ext: ext,
          brightness: brightness,
          locale: activeLocale,
          formattedPrice: formattedPrice,
          metaLine: metaLine,
          isDimmed: isDimmed,
          showVerdict: showVerdict,
        ),
    };

    return RepaintBoundary(
      child: Material(
        color: Colors.transparent,
        child: Ink(
          decoration: cardDecoration,
          child: InkWell(
            onTap: widget.onTap,
            borderRadius: BorderRadius.circular(
              widget.variant == SxListingCardVariant.carousel
                  ? SellOxRadius.lg
                  : SellOxRadius.md,
            ),
            child: inner,
          ),
        ),
      ),
    );
  }

  Widget _buildGridContent({
    required AppLocalizations l10n,
    required SellOxModeThemeExtension ext,
    required Brightness brightness,
    required Locale locale,
    required String formattedPrice,
    required String metaLine,
    required bool isDimmed,
    required bool showVerdict,
  }) {
    final topBadge = _buildTopBadge(
      l10n: l10n,
      locale: locale,
      ext: ext,
      brightness: brightness,
    );
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        AspectRatio(
          aspectRatio: 4 / 3,
          child: Stack(
            fit: StackFit.expand,
            children: <Widget>[
              Opacity(
                opacity: isDimmed ? 0.55 : 1.0,
                child: SxBlurHashImage(
                  imageUrl: _resolveImageUrl(),
                  blurHash: widget.listing.thumbnail?.blurHash,
                  lowDataMode: widget.lowDataMode,
                  memCacheWidth: widget.lowDataMode ? 320 : 720,
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(SellOxRadius.md - 1),
                  ),
                ),
              ),
              Positioned(
                top: SellOxSpacing.sm,
                left: SellOxSpacing.sm,
                child: topBadge,
              ),
              Positioned(
                top: 0,
                right: 0,
                child: _buildWatchButton(
                  overlaid: true,
                  l10n: l10n,
                  ext: ext,
                ),
              ),
              if (showVerdict)
                Positioned(
                  left: SellOxSpacing.sm,
                  bottom: SellOxSpacing.sm,
                  right: SellOxSpacing.sm,
                  child: Align(
                    alignment: AlignmentDirectional.bottomStart,
                    child: SxFairPriceBadge.fromVerdict(
                      widget.listing.fairPriceVerdict,
                      compact: true,
                      locale: locale,
                    ),
                  ),
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              _buildPriceBlock(
                l10n: l10n,
                ext: ext,
                locale: locale,
                formattedPrice: formattedPrice,
              ),
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                widget.listing.title,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.title,
              ),
              if (widget.listing.cardSpecs.isNotEmpty) ...<Widget>[
                const SizedBox(height: SellOxSpacing.sm),
                _buildSpecSlots(ext),
              ],
              const SizedBox(height: SellOxSpacing.sm),
              Text(
                metaLine,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.caption,
              ),
              const SizedBox(height: SellOxSpacing.xs),
              _SellerFooter(
                seller: widget.listing.seller,
                ext: ext,
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildHorizontalContent({
    required AppLocalizations l10n,
    required SellOxModeThemeExtension ext,
    required Brightness brightness,
    required Locale locale,
    required String formattedPrice,
    required String metaLine,
    required bool isDimmed,
    required bool showVerdict,
  }) {
    final thumbSize =
        widget.variant == SxListingCardVariant.carousel ? 104.0 : 112.0;
    final topBadge = _buildTopBadge(
      l10n: l10n,
      locale: locale,
      ext: ext,
      brightness: brightness,
    );

    return Padding(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          SizedBox(
            width: thumbSize,
            height: thumbSize,
            child: Stack(
              fit: StackFit.expand,
              children: <Widget>[
                Opacity(
                  opacity: isDimmed ? 0.55 : 1.0,
                  child: SxBlurHashImage(
                    imageUrl: _resolveImageUrl(),
                    blurHash: widget.listing.thumbnail?.blurHash,
                    width: thumbSize,
                    height: thumbSize,
                    lowDataMode: widget.lowDataMode,
                    memCacheWidth: widget.lowDataMode ? 320 : 360,
                    borderRadius: BorderRadius.circular(10),
                  ),
                ),
                Positioned(
                  top: 6,
                  left: 6,
                  right: 6,
                  child: Align(
                    alignment: AlignmentDirectional.topStart,
                    child: topBadge,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(width: SellOxSpacing.md),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Expanded(
                      child: _buildPriceBlock(
                        l10n: l10n,
                        ext: ext,
                        locale: locale,
                        formattedPrice: formattedPrice,
                        trailingBadge: showVerdict
                            ? SxFairPriceBadge.fromVerdict(
                                widget.listing.fairPriceVerdict,
                                compact: true,
                                locale: locale,
                              )
                            : null,
                      ),
                    ),
                    _buildWatchButton(
                      overlaid: false,
                      l10n: l10n,
                      ext: ext,
                    ),
                  ],
                ),
                Text(
                  widget.listing.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.title,
                ),
                if (widget.listing.cardSpecs.isNotEmpty) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.xs),
                  _buildSpecSlots(ext),
                ],
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  metaLine,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption,
                ),
                const SizedBox(height: SellOxSpacing.xs),
                _SellerFooter(
                  seller: widget.listing.seller,
                  ext: ext,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _MicroTag extends StatelessWidget {
  const _MicroTag({
    required this.label,
    required this.bg,
    required this.fg,
    required this.typography,
    this.icon,
  });

  final String label;
  final Color bg;
  final Color fg;
  final SellOxTypography typography;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 3),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.xs),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          if (icon != null) ...<Widget>[
            Icon(icon, size: 11, color: fg),
            const SizedBox(width: 3),
          ],
          Flexible(
            child: Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: typography.badge.copyWith(color: fg),
            ),
          ),
        ],
      ),
    );
  }
}

class _SellerFooter extends StatelessWidget {
  const _SellerFooter({
    required this.seller,
    required this.ext,
  });

  final ListingSellerSummaryDto seller;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    final isVerified = seller.verifications.isNotEmpty;
    return Row(
      children: <Widget>[
        if (isVerified) ...<Widget>[
          const Icon(
            Icons.verified_rounded,
            size: 14,
            color: SellOxColors.verifiedGreen,
          ),
          const SizedBox(width: 4),
        ],
        Expanded(
          child: Text(
            seller.displayName,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.caption.copyWith(
              color: ext.inkSecondary,
            ),
          ),
        ),
        if (seller.ratingAvg != null) ...<Widget>[
          const SizedBox(width: 4),
          const Icon(
            Icons.star_rounded,
            size: 13,
            color: SellOxColors.goldAmberRim,
          ),
          const SizedBox(width: 2),
          Text(
            seller.ratingAvg!.toStringAsFixed(1),
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.caption.copyWith(
              color: ext.inkSecondary,
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
          ),
        ],
      ],
    );
  }
}
