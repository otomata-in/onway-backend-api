import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/features/listing/application/listing_providers.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/presentation/listing_strings.dart';
import 'package:sellox/features/listing/presentation/widgets/mode_specific_blocks.dart';

/// Listing detail screen (`/listing/:id`, `P1-APP-12`).
class ListingDetailScreen extends ConsumerStatefulWidget {
  const ListingDetailScreen({
    super.key,
    required this.listingId,
  });

  final String listingId;

  @override
  ConsumerState<ListingDetailScreen> createState() =>
      _ListingDetailScreenState();
}

class _ListingDetailScreenState extends ConsumerState<ListingDetailScreen> {
  final PageController _mediaController = PageController();
  int _activeMediaIndex = 0;
  bool? _localWatched;
  bool _viewTracked = false;

  @override
  void dispose() {
    _mediaController.dispose();
    super.dispose();
  }

  void _requireAuthOrRun(VoidCallback action) {
    final isAuth = ref.read(isAuthenticatedProvider);
    if (!isAuth) {
      context.push(RoutePaths.loginWithFrom(RoutePaths.listingDetail(widget.listingId)));
      return;
    }
    action();
  }

  Future<void> _onWatchTap(ListingDetailModel listing) async {
    _requireAuthOrRun(() async {
      final current = _localWatched ?? listing.isWatched;
      final next = !current;
      setState(() => _localWatched = next);
      try {
        await ref.read(listingRepositoryProvider).toggleWatch(
              listing.id,
              watch: next,
            );
      } on Object {
        if (mounted) {
          setState(() => _localWatched = current);
        }
      }
    });
  }

  Future<void> _onChatTap(ListingDetailModel listing) async {
    _requireAuthOrRun(() async {
      final existing = listing.conversationId;
      if (existing != null && existing.isNotEmpty) {
        await context.push(RoutePaths.dealThread(existing));
        return;
      }
      final convId = await ref
          .read(listingRepositoryProvider)
          .createOrGetConversation(listing.id);
      if (mounted) {
        await context.push(RoutePaths.dealThread(convId));
      }
    });
  }

  void _openReportSheet(ListingDetailModel listing, ListingStrings s) {
    _requireAuthOrRun(() {
      String selectedReason = 'SCAM';
      final detailsCtrl = TextEditingController();
      showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        builder: (sheetCtx) {
          return StatefulBuilder(
            builder: (ctx, setSheetState) {
              return Padding(
                padding: EdgeInsets.fromLTRB(
                  20,
                  20,
                  20,
                  MediaQuery.of(ctx).viewInsets.bottom + 20,
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: <Widget>[
                    Text(s.report, style: Theme.of(ctx).textTheme.titleLarge),
                    const SizedBox(height: 12),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: <MapEntry<String, String>>[
                        MapEntry('SCAM', s.reasonScam),
                        MapEntry('MISLEADING', s.reasonMisleading),
                        MapEntry('OFFENSIVE', s.reasonOffensive),
                        MapEntry('OTHER', s.reasonOther),
                      ].map((entry) {
                        return ChoiceChip(
                          label: Text(entry.value),
                          selected: selectedReason == entry.key,
                          onSelected: (_) =>
                              setSheetState(() => selectedReason = entry.key),
                        );
                      }).toList(growable: false),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: detailsCtrl,
                      maxLines: 3,
                      decoration: InputDecoration(
                        labelText: s.detailsOptional,
                        border: const OutlineInputBorder(),
                      ),
                    ),
                    const SizedBox(height: 16),
                    Row(
                      mainAxisAlignment: MainAxisAlignment.end,
                      children: <Widget>[
                        TextButton(
                          onPressed: () => Navigator.of(sheetCtx).pop(),
                          child: Text(s.cancel),
                        ),
                        const SizedBox(width: 8),
                        FilledButton(
                          onPressed: () async {
                            await ref.read(listingRepositoryProvider).submitReport(
                                  targetType: 'LISTING',
                                  targetId: listing.id,
                                  reason: selectedReason,
                                  details: detailsCtrl.text,
                                );
                            if (sheetCtx.mounted) {
                              Navigator.of(sheetCtx).pop();
                            }
                            if (mounted) {
                              ScaffoldMessenger.of(context).showSnackBar(
                                SnackBar(content: Text(s.reportSubmitted)),
                              );
                            }
                          },
                          child: Text(s.submit),
                        ),
                      ],
                    ),
                  ],
                ),
              );
            },
          );
        },
      );
    });
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final s = ListingStrings.of(locale.languageCode == 'ml');
    final detailAsync = ref.watch(listingDetailProvider(widget.listingId));
    final similarAsync = ref.watch(listingSimilarProvider(widget.listingId));

    final typo = SellOxTypography.forLocale(
      locale,
      inkPrimary: Theme.of(context).colorScheme.onSurface,
      inkSecondary: Theme.of(context).colorScheme.onSurfaceVariant,
      inkMuted: Theme.of(context).colorScheme.onSurfaceVariant,
    );

    return detailAsync.when(
      loading: () => const Scaffold(
        body: Center(child: CircularProgressIndicator()),
      ),
      error: (_, __) => Scaffold(
        appBar: AppBar(),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Text(s.unavailableTitle, style: typo.title),
                const SizedBox(height: 16),
                Wrap(
                  spacing: 12,
                  children: <Widget>[
                    OutlinedButton(
                      onPressed: () =>
                          ref.invalidate(listingDetailProvider(widget.listingId)),
                      child: Text(s.retry),
                    ),
                    FilledButton(
                      onPressed: () => context.go(RoutePaths.explore),
                      child: Text(s.browseNearby),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
      data: (listing) {
        if (!_viewTracked) {
          _viewTracked = true;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            ref.read(listingViewTrackerProvider).trackOnce(
                  listing.id,
                  isOwner: listing.isOwner,
                  isActive: listing.isActive,
                );
          });
        }

        final isWatched = _localWatched ?? listing.isWatched;
        final center = LatLng(listing.publicLat, listing.publicLng);

        return Scaffold(
          appBar: AppBar(
            title: Text(listing.publicCode ?? listing.title, maxLines: 1),
            actions: <Widget>[
              IconButton(
                icon: Icon(
                  isWatched ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                  color: isWatched ? SellOxColors.dangerRed : null,
                ),
                onPressed: () => _onWatchTap(listing),
              ),
              PopupMenuButton<String>(
                onSelected: (value) {
                  if (value == 'report') {
                    _openReportSheet(listing, s);
                  }
                },
                itemBuilder: (_) => <PopupMenuEntry<String>>[
                  PopupMenuItem<String>(
                    value: 'report',
                    child: Text(s.report),
                  ),
                ],
              ),
            ],
          ),
          body: ListView(
            padding: const EdgeInsets.only(bottom: 96),
            children: <Widget>[
              _MediaCarousel(
                listing: listing,
                controller: _mediaController,
                activeIndex: _activeMediaIndex,
                strings: s,
                onPageChanged: (i) => setState(() => _activeMediaIndex = i),
                onOpenGallery: (i) => context.push(
                  RoutePaths.listingGallery(listing.id, index: i),
                  extra: listing.media,
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    if (listing.isSold)
                      _StatusBanner(
                        message: s.soldBanner,
                        color: SellOxColors.cautionAmberSoftLight,
                      )
                    else if (listing.status.toUpperCase() == 'RESERVED')
                      _StatusBanner(
                        message: s.reservedBanner,
                        color: SellOxColors.cautionAmberSoftLight,
                      ),
                    Text(
                      InrFormatter.formatListingPrice(
                        listing.priceInr,
                        listingType: listing.listingType,
                        locale: locale,
                      ),
                      style: typo.priceHero,
                    ),
                    const SizedBox(height: 6),
                    Text(listing.title, style: typo.h1),
                    const SizedBox(height: 6),
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: <Widget>[
                        if (listing.isNegotiable)
                          Chip(label: Text(s.negotiable)),
                        if (listing.openToExchange)
                          Chip(label: Text(s.openToExchange)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(
                      [
                        if (listing.localityName.isNotEmpty) listing.localityName,
                        if (listing.distanceMeters != null)
                          InrFormatter.formatDistanceMeters(
                            listing.distanceMeters!,
                            locale: locale,
                          ),
                        if (listing.createdAt != null)
                          IstDateFormatter.formatRelative(
                            listing.createdAt!,
                            locale: locale,
                          ),
                      ].join(' · '),
                      style: typo.bodySm,
                    ),
                    const SizedBox(height: 16),
                    ListingModeExtrasBlock(
                      listing: listing,
                      strings: s,
                      locale: locale,
                    ),
                    if (listing.attributes.isNotEmpty) ...<Widget>[
                      Text(s.specificationsTitle, style: typo.title),
                      const SizedBox(height: 8),
                      ...listing.attributes.entries.map(
                        (e) => Padding(
                          padding: const EdgeInsets.symmetric(vertical: 4),
                          child: Row(
                            children: <Widget>[
                              Expanded(
                                child: Text(
                                  e.key.replaceAll('_', ' '),
                                  style: typo.bodySm,
                                ),
                              ),
                              Expanded(
                                child: Text(
                                  e.value?.toString() ?? '—',
                                  textAlign: TextAlign.end,
                                  style: typo.bodySm.copyWith(
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 16),
                    ],
                    Text(s.descriptionTitle, style: typo.title),
                    const SizedBox(height: 6),
                    Text(listing.description, style: typo.bodyLg),
                    const SizedBox(height: 16),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(12),
                      child: SizedBox(
                        height: 190,
                        child: FlutterMap(
                          options: MapOptions(
                            initialCenter: center,
                            initialZoom: 14,
                            // Frame the plot itself; at town zoom it is a few pixels wide.
                            initialCameraFit: !listing.isApproximate &&
                                    listing.boundary.length >= 3
                                ? CameraFit.coordinates(
                                    coordinates: listing.boundary
                                        .map((p) => LatLng(p.lat, p.lng))
                                        .toList(growable: false),
                                    padding: const EdgeInsets.all(40),
                                    maxZoom: 18,
                                  )
                                : null,
                            interactionOptions: const InteractionOptions(
                              flags: InteractiveFlag.none,
                            ),
                          ),
                          children: <Widget>[
                            TileLayer(
                              urlTemplate:
                                  'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                              userAgentPackageName: 'app.sellox',
                            ),
                            if (listing.isApproximate)
                              CircleLayer(
                                circles: <CircleMarker>[
                                  CircleMarker(
                                    point: center,
                                    radius: listing.approxRadiusMeters.toDouble(),
                                    useRadiusInMeter: true,
                                    color: SellOxColors.locationPuckLight
                                        .withValues(alpha: 0.18),
                                    borderColor: SellOxColors.locationPuckLight,
                                    borderStrokeWidth: 2,
                                  ),
                                ],
                              )
                            else if (listing.boundary.length >= 3)
                              PolygonLayer(
                                polygons: <Polygon>[
                                  Polygon(
                                    points: listing.boundary
                                        .map((p) => LatLng(p.lat, p.lng))
                                        .toList(growable: false),
                                    color: SellOxColors.verifiedGreen
                                        .withValues(alpha: 0.22),
                                    borderColor: SellOxColors.verifiedGreen,
                                    borderStrokeWidth: 2,
                                  ),
                                ],
                              ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      listing.isApproximate
                          ? '${s.approxLocationCaption} (~${listing.approxRadiusMeters}m)'
                          : s.plotBoundaryCaption,
                      style: typo.caption,
                    ),
                    const SizedBox(height: 16),
                    Card(
                      child: ListTile(
                        leading: CircleAvatar(
                          child: Text(
                            listing.seller.displayName.isNotEmpty
                                ? listing.seller.displayName[0]
                                : 'S',
                          ),
                        ),
                        title: Text(listing.seller.displayName),
                        subtitle: Text(
                          [
                            if (listing.seller.ratingAvg != null)
                              '★ ${listing.seller.ratingAvg!.toStringAsFixed(1)}',
                            if (listing.seller.soldCount > 0)
                              '${listing.seller.soldCount} sold',
                            if (listing.seller.verifications.isNotEmpty)
                              listing.seller.verifications.join(' · '),
                          ].join(' · '),
                        ),
                        trailing: Text(s.viewProfile),
                        onTap: listing.seller.id.isNotEmpty
                            ? () => context.push(
                                  RoutePaths.sellerProfile(listing.seller.id),
                                )
                            : null,
                      ),
                    ),
                    const SizedBox(height: 16),
                    similarAsync.when(
                      loading: () => const SizedBox.shrink(),
                      error: (_, __) => const SizedBox.shrink(),
                      data: (items) {
                        if (items.isEmpty) return const SizedBox.shrink();
                        return Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Text(s.similarListingsTitle, style: typo.title),
                            const SizedBox(height: 8),
                            SizedBox(
                              height: 148,
                              child: ListView.separated(
                                scrollDirection: Axis.horizontal,
                                itemCount: items.length,
                                separatorBuilder: (_, __) =>
                                    const SizedBox(width: 10),
                                itemBuilder: (ctx, i) {
                                  final item = items[i];
                                  return SizedBox(
                                    width: 170,
                                    child: Card(
                                      child: InkWell(
                                        onTap: () => ctx.push(
                                          RoutePaths.listingDetail(item.id),
                                        ),
                                        child: Padding(
                                          padding: const EdgeInsets.all(10),
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            mainAxisAlignment:
                                                MainAxisAlignment.spaceBetween,
                                            children: <Widget>[
                                              Text(
                                                item.title,
                                                maxLines: 2,
                                                overflow: TextOverflow.ellipsis,
                                                style: typo.bodySm.copyWith(
                                                  fontWeight: FontWeight.w600,
                                                ),
                                              ),
                                              Text(
                                                InrFormatter.formatListingPrice(
                                                  item.priceInr,
                                                  listingType: item.listingType,
                                                  locale: locale,
                                                  compact: true,
                                                ),
                                                style: typo.title,
                                              ),
                                              if (item.localityName != null)
                                                Text(
                                                  item.localityName!,
                                                  maxLines: 1,
                                                  overflow: TextOverflow.ellipsis,
                                                  style: typo.caption,
                                                ),
                                            ],
                                          ),
                                        ),
                                      ),
                                    ),
                                  );
                                },
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ],
                ),
              ),
            ],
          ),
          bottomNavigationBar: listing.isOwner
              ? null
              : SafeArea(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
                    child: Row(
                      children: <Widget>[
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => _onWatchTap(listing),
                            icon: Icon(
                              isWatched
                                  ? Icons.favorite_rounded
                                  : Icons.favorite_border_rounded,
                            ),
                            label: Text(isWatched ? s.saved : s.save),
                          ),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          flex: 2,
                          child: FilledButton.icon(
                            onPressed: listing.isSold
                                ? null
                                : () => _onChatTap(listing),
                            icon: const Icon(Icons.chat_bubble_outline_rounded),
                            label: Text(s.chatWithSeller),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
        );
      },
    );
  }
}

class _MediaCarousel extends StatelessWidget {
  const _MediaCarousel({
    required this.listing,
    required this.controller,
    required this.activeIndex,
    required this.strings,
    required this.onPageChanged,
    required this.onOpenGallery,
  });

  final ListingDetailModel listing;
  final PageController controller;
  final int activeIndex;
  final ListingStrings strings;
  final ValueChanged<int> onPageChanged;
  final ValueChanged<int> onOpenGallery;

  @override
  Widget build(BuildContext context) {
    final media = listing.media;
    if (media.isEmpty) {
      return Container(
        height: 220,
        color: Theme.of(context).colorScheme.surfaceContainerHighest,
        child: const Center(child: Icon(Icons.image_not_supported_outlined, size: 48)),
      );
    }

    final current = media[activeIndex.clamp(0, media.length - 1)];
    return SizedBox(
      height: 250,
      child: Stack(
        fit: StackFit.expand,
        children: <Widget>[
          PageView.builder(
            controller: controller,
            itemCount: media.length,
            onPageChanged: onPageChanged,
            itemBuilder: (ctx, i) {
              final item = media[i];
              return GestureDetector(
                onTap: () => onOpenGallery(i),
                child: Image.network(
                  item.thumbUrl ?? item.url,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    color: Theme.of(context).colorScheme.surfaceContainerHighest,
                    child: const Icon(Icons.broken_image_outlined, size: 40),
                  ),
                ),
              );
            },
          ),
          if (current.takenInApp)
            Positioned(
              left: 12,
              bottom: 12,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                decoration: BoxDecoration(
                  color: SellOxColors.verifiedGreenSoftLight,
                  borderRadius: BorderRadius.circular(20),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    const Icon(
                      Icons.verified_rounded,
                      size: 14,
                      color: SellOxColors.verifiedGreen,
                    ),
                    const SizedBox(width: 4),
                    Text(
                      strings.takenInAppBadge,
                      style: const TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: SellOxColors.verifiedGreenTextLight,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          Positioned(
            right: 12,
            bottom: 12,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.black54,
                borderRadius: BorderRadius.circular(16),
              ),
              child: Text(
                '${activeIndex + 1} / ${media.length}',
                style: const TextStyle(color: Colors.white, fontSize: 12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusBanner extends StatelessWidget {
  const _StatusBanner({required this.message, required this.color});

  final String message;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      margin: const EdgeInsets.only(bottom: 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: color,
        borderRadius: BorderRadius.circular(8),
      ),
      child: Text(message),
    );
  }
}
