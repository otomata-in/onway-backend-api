import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/listing/application/listing_providers.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/presentation/listing_strings.dart';

/// Fullscreen pinch-zoom media gallery (`/listing/:id/gallery?index=i`, `P1-APP-12`).
class ListingGalleryScreen extends ConsumerStatefulWidget {
  const ListingGalleryScreen({
    super.key,
    required this.listingId,
    this.initialIndex = 0,
    this.preloadedMedia,
  });

  final String listingId;
  final int initialIndex;
  final List<ListingMediaItem>? preloadedMedia;

  @override
  ConsumerState<ListingGalleryScreen> createState() =>
      _ListingGalleryScreenState();
}

class _ListingGalleryScreenState extends ConsumerState<ListingGalleryScreen> {
  late final PageController _pageController;
  late int _currentIndex;

  @override
  void initState() {
    super.initState();
    _currentIndex = widget.initialIndex;
    _pageController = PageController(initialPage: widget.initialIndex);
  }

  @override
  void dispose() {
    _pageController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final s = ListingStrings.of(AppLocalizations.of(context));

    final preloaded = widget.preloadedMedia;
    if (preloaded != null && preloaded.isNotEmpty) {
      return _buildGallery(context, preloaded, s, locale);
    }

    return ref.watch(listingDetailProvider(widget.listingId)).when(
          loading: () => const Scaffold(
            backgroundColor: Color(0xFF020617),
            body: Center(child: SxLoadingMark()),
          ),
          error: (_, __) => Scaffold(
            backgroundColor: const Color(0xFF020617),
            appBar: AppBar(backgroundColor: Colors.transparent),
            body: Center(
              child: Text(
                s.unavailableTitle,
                style: const TextStyle(color: Colors.white),
              ),
            ),
          ),
          data: (listing) => _buildGallery(context, listing.media, s, locale),
        );
  }

  Widget _buildGallery(
    BuildContext context,
    List<ListingMediaItem> media,
    ListingStrings s,
    Locale locale,
  ) {
    if (media.isEmpty) {
      return Scaffold(
        backgroundColor: const Color(0xFF020617),
        appBar: AppBar(backgroundColor: Colors.transparent),
        body: const Center(
          child: Icon(Icons.image_not_supported_outlined, color: Colors.white54),
        ),
      );
    }

    final safeIdx = _currentIndex.clamp(0, media.length - 1);
    final activeItem = media[safeIdx];

    return Scaffold(
      backgroundColor: const Color(0xFF020617),
      body: SafeArea(
        child: Stack(
          fit: StackFit.expand,
          children: <Widget>[
            PageView.builder(
              controller: _pageController,
              itemCount: media.length,
              onPageChanged: (i) => setState(() => _currentIndex = i),
              itemBuilder: (ctx, i) {
                final item = media[i];
                return InteractiveViewer(
                  minScale: 1.0,
                  maxScale: 4.0,
                  child: Center(
                    child: Image.network(
                      item.url,
                      fit: BoxFit.contain,
                      errorBuilder: (_, __, ___) => const Icon(
                        Icons.broken_image_outlined,
                        color: Colors.white54,
                        size: 56,
                      ),
                    ),
                  ),
                );
              },
            ),
            Positioned(
              top: 8,
              left: 8,
              right: 16,
              child: Row(
                children: <Widget>[
                  IconButton(
                    icon: const Icon(Icons.close_rounded, color: Colors.white),
                    onPressed: () => Navigator.of(context).maybePop(),
                  ),
                  const Spacer(),
                  Text(
                    '${safeIdx + 1} / ${media.length}',
                    style: const TextStyle(color: Colors.white, fontSize: 14),
                  ),
                ],
              ),
            ),
            if (activeItem.takenInApp || activeItem.capturedAt != null)
              Positioned(
                left: 16,
                right: 16,
                bottom: 20,
                child: Wrap(
                  spacing: 8,
                  runSpacing: 6,
                  alignment: WrapAlignment.center,
                  children: <Widget>[
                    if (activeItem.takenInApp)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 12,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: SellOxColors.verifiedGreenSoftLight,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: <Widget>[
                            const Icon(
                              Icons.verified_rounded,
                              size: 16,
                              color: SellOxColors.verifiedGreen,
                            ),
                            const SizedBox(width: 6),
                            Text(
                              s.takenInAppBadge,
                              style: const TextStyle(
                                color: SellOxColors.verifiedGreenTextLight,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ),
                      ),
                    if (activeItem.capturedAt != null)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.black54,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          IstDateFormatter.formatDateTime(
                            activeItem.capturedAt!,
                            locale: locale,
                          ),
                          style: const TextStyle(color: Colors.white, fontSize: 12),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
