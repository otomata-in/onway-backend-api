import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/features/saved/application/saved_controller.dart';
import 'package:sellox/features/saved/domain/saved_models.dart';
import 'package:sellox/features/saved/presentation/saved_strings.dart';
import 'package:sellox/features/saved/presentation/widgets/saved_p2_widgets.dart';

/// `/me/saved` Watchlist screen (`P1-APP-18`, `09 §7`).
class SavedItemsScreen extends ConsumerWidget {
  const SavedItemsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final l10n = AppLocalizations.of(context);
    final s = SavedStrings.of(l10n);
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final watchlistAsync = ref.watch(watchlistControllerProvider);
    final layout = ref.watch(watchlistLayoutProvider);
    final isCompareMode = ref.watch(savedCompareModeProvider);
    final selectedIds = ref.watch(savedCompareSelectionProvider);
    final count = watchlistAsync.valueOrNull?.items.length ?? 0;

    return Scaffold(
      appBar: AppBar(
        title: Text(s.title(count)),
        actions: <Widget>[
          IconButton(
            tooltip: s.toggleLayoutTooltip,
            onPressed: () {
              final next = layout == SavedLayoutMode.grid
                  ? SavedLayoutMode.list
                  : SavedLayoutMode.grid;
              ref.read(watchlistLayoutProvider.notifier).state = next;
            },
            icon: Icon(
              layout == SavedLayoutMode.grid
                  ? Icons.view_list_rounded
                  : Icons.grid_view_rounded,
            ),
          ),
          IconButton(
            tooltip: s.compareToggle,
            onPressed: () {
              final next = !isCompareMode;
              ref.read(savedCompareModeProvider.notifier).state = next;
              if (!next) {
                ref.read(savedCompareSelectionProvider.notifier).clear();
              }
            },
            icon: Icon(
              isCompareMode
                  ? Icons.close_rounded
                  : Icons.compare_arrows_rounded,
              color: isCompareMode ? ext.primary : null,
            ),
          ),
          IconButton(
            tooltip: s.alertsTooltip,
            onPressed: () => context.push(RoutePaths.meAlerts),
            icon: const Icon(Icons.notifications_active_outlined),
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          if (watchlistAsync.valueOrNull?.isOffline == true)
            SxOfflineBanner(
              isOffline: true,
              cachedAt: watchlistAsync.valueOrNull?.cachedAt,
              onRetry: () =>
                  ref.read(watchlistControllerProvider.notifier).refresh(),
            ),
          if (isCompareMode)
            Container(
              width: double.infinity,
              color: ext.primarySoft,
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.lg,
                vertical: SellOxSpacing.sm,
              ),
              child: Text(
                s.compareBanner,
                style: ext.typography.bodySm.copyWith(
                  color: ext.badgeText,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          Expanded(
            child: watchlistAsync.when(
              loading: () => const Center(child: SxLoadingMark()),
              error: (_, __) => Center(
                child: Padding(
                  padding: const EdgeInsets.all(SellOxSpacing.xl),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      const Icon(
                        Icons.error_outline_rounded,
                        size: 40,
                        color: SellOxColors.dangerRed,
                      ),
                      const SizedBox(height: SellOxSpacing.sm),
                      Text(s.loadError, style: ext.typography.title),
                      const SizedBox(height: SellOxSpacing.md),
                      FilledButton(
                        onPressed: () => ref
                            .read(watchlistControllerProvider.notifier)
                            .refresh(),
                        child: Text(s.retry),
                      ),
                    ],
                  ),
                ),
              ),
              data: (state) {
                if (state.items.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(SellOxSpacing.xl),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          Icon(
                            Icons.favorite_border_rounded,
                            size: 48,
                            color: ext.inkMuted,
                          ),
                          const SizedBox(height: SellOxSpacing.md),
                          Text(s.emptyTitle, style: ext.typography.h2),
                          const SizedBox(height: SellOxSpacing.xs),
                          Text(
                            s.emptySubtitle,
                            textAlign: TextAlign.center,
                            style: ext.typography.body
                                .copyWith(color: ext.inkSecondary),
                          ),
                          const SizedBox(height: SellOxSpacing.lg),
                          FilledButton(
                            onPressed: () => context.go(RoutePaths.explore),
                            child: Text(s.exploreNearby),
                          ),
                        ],
                      ),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () =>
                      ref.read(watchlistControllerProvider.notifier).refresh(),
                  child: ListView.builder(
                    padding: const EdgeInsets.all(SellOxSpacing.lg),
                    itemCount: state.items.length,
                    itemBuilder: (context, index) {
                      final entry = state.items[index];
                      final isSelected = selectedIds.contains(entry.listingId);
                      return Padding(
                        padding:
                            const EdgeInsets.only(bottom: SellOxSpacing.md),
                        child: Dismissible(
                          key: ValueKey<String>('saved_${entry.listingId}'),
                          direction: isCompareMode
                              ? DismissDirection.none
                              : DismissDirection.endToStart,
                          background: Container(
                            alignment: AlignmentDirectional.centerEnd,
                            padding: const EdgeInsets.symmetric(
                              horizontal: SellOxSpacing.xl,
                            ),
                            decoration: BoxDecoration(
                              color: SellOxColors.dangerRed,
                              borderRadius:
                                  BorderRadius.circular(SellOxRadius.md),
                            ),
                            child: const Icon(
                              Icons.delete_outline_rounded,
                              color: Colors.white,
                            ),
                          ),
                          onDismissed: (_) =>
                              _unwatchWithUndo(context, ref, entry, s),
                          child: _WatchlistCard(
                            entry: entry,
                            variant: layout == SavedLayoutMode.grid
                                ? SxListingCardVariant.grid
                                : SxListingCardVariant.list,
                            isCompareMode: isCompareMode,
                            isSelected: isSelected,
                            locale: locale,
                            isDark: isDark,
                            s: s,
                            ext: ext,
                            onToggleCompare: () {
                              final ok = ref
                                  .read(savedCompareSelectionProvider.notifier)
                                  .toggle(entry.listingId);
                              if (!ok && context.mounted) {
                                ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
                                  SnackBar(content: Text(s.compareMaxToast)),
                                );
                              }
                            },
                            onRemove: () =>
                                _unwatchWithUndo(context, ref, entry, s),
                            onFindSimilar: () => context.push(
                              entry.buildFindSimilarUri().toString(),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
      bottomNavigationBar: isCompareMode && selectedIds.length >= 2
          ? SafeArea(
              child: Padding(
                padding: const EdgeInsets.all(SellOxSpacing.lg),
                child: FilledButton.icon(
                  onPressed: () => context.push(
                    RoutePaths.compareWithIds(selectedIds),
                  ),
                  icon: const Icon(Icons.compare_arrows_rounded),
                  label: Text(s.compareCta(selectedIds.length)),
                ),
              ),
            )
          : null,
    );
  }

  Future<void> _unwatchWithUndo(
    BuildContext context,
    WidgetRef ref,
    WatchlistEntry entry,
    SavedStrings s,
  ) async {
    try {
      final removed = await ref
          .read(watchlistControllerProvider.notifier)
          .unwatch(entry.listingId);
      if (removed == null || !context.mounted) {
        return;
      }
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(
          SnackBar(
            duration: const Duration(seconds: 5),
            content: Text(s.removedToast),
            action: SnackBarAction(
              label: s.undo,
              onPressed: () {
                ref
                    .read(watchlistControllerProvider.notifier)
                    .restore(removed.$1, index: removed.$2);
              },
            ),
          ),
        );
    } on Object {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(content: Text(s.unwatchError)),
        );
      }
    }
  }
}

class _WatchlistCard extends StatelessWidget {
  const _WatchlistCard({
    required this.entry,
    required this.variant,
    required this.isCompareMode,
    required this.isSelected,
    required this.locale,
    required this.isDark,
    required this.s,
    required this.ext,
    required this.onToggleCompare,
    required this.onRemove,
    required this.onFindSimilar,
  });

  final WatchlistEntry entry;
  final SxListingCardVariant variant;
  final bool isCompareMode;
  final bool isSelected;
  final Locale locale;
  final bool isDark;
  final SavedStrings s;
  final SellOxModeThemeExtension ext;
  final VoidCallback onToggleCompare;
  final VoidCallback onRemove;
  final VoidCallback onFindSimilar;

  @override
  Widget build(BuildContext context) {
    final drop = entry.priceDropDelta;
    final statusBadgeText = entry.isSold
        ? s.statusSold
        : (entry.isExpired
            ? s.statusExpired
            : (entry.isRemoved ? s.statusRemoved : null));

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Stack(
          children: <Widget>[
            Opacity(
              opacity: entry.isUnavailable ? 0.55 : 1.0,
              child: SxListingCard(
                listing: entry.listing.copyWith(isWatched: true),
                variant: variant,
                isSelected: isSelected,
                showModeBadge: true,
                locale: locale,
                onTap: () {
                  if (isCompareMode) {
                    onToggleCompare();
                  } else {
                    context.push(RoutePaths.listingDetail(entry.listingId));
                  }
                },
                onWatchToggle: (_) => onRemove(),
              ),
            ),
            if (isCompareMode)
              Positioned(
                top: SellOxSpacing.sm,
                left: SellOxSpacing.sm,
                child: Checkbox(
                  value: isSelected,
                  onChanged: (_) => onToggleCompare(),
                ),
              ),
          ],
        ),
        if (drop != null) ...<Widget>[
          const SizedBox(height: SellOxSpacing.xs),
          Container(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.xs,
            ),
            decoration: BoxDecoration(
              color: isDark
                  ? SellOxColors.greatDealSoftDark
                  : SellOxColors.greatDealSoftLight,
              borderRadius: BorderRadius.circular(SellOxRadius.sm),
            ),
            child: Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.xs,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                SavedPriceDropBadge(delta: drop, locale: locale),
                Text(
                  s.priceDropSinceSaved(
                    InrFormatter.formatExact(drop.dropInr, locale: locale),
                    drop.dropPct,
                  ),
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption.copyWith(
                    color: isDark
                        ? SellOxColors.greatDealTextDark
                        : SellOxColors.greatDealTextLight,
                    fontWeight: FontWeight.w700,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
                Text(
                  s.wasPrice(
                    InrFormatter.formatExact(
                      drop.priceAtWatchInr,
                      locale: locale,
                    ),
                  ),
                  style: ext.typography.caption.copyWith(
                    color: ext.inkMuted,
                    decoration: TextDecoration.lineThrough,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ],
        if (statusBadgeText != null) ...<Widget>[
          const SizedBox(height: SellOxSpacing.xs),
          Row(
            children: <Widget>[
              Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.sm,
                  vertical: 3,
                ),
                decoration: BoxDecoration(
                  color: const Color(0xCC0F172A),
                  borderRadius: BorderRadius.circular(SellOxRadius.xs),
                ),
                child: Text(
                  statusBadgeText,
                  style: ext.typography.caption.copyWith(
                    color: Colors.white,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
              const SizedBox(width: SellOxSpacing.sm),
              TextButton.icon(
                onPressed: onFindSimilar,
                icon: const Icon(Icons.search_rounded, size: 16),
                label: Text(s.findSimilar),
              ),
              const Spacer(),
              TextButton.icon(
                onPressed: onRemove,
                icon: const Icon(
                  Icons.heart_broken_outlined,
                  size: 16,
                  color: SellOxColors.dangerRed,
                ),
                label: Text(
                  s.remove,
                  style: const TextStyle(color: SellOxColors.dangerRed),
                ),
              ),
            ],
          ),
        ],
      ],
    );
  }
}
