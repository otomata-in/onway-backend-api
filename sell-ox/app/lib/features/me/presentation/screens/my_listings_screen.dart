import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_blurhash_image.dart';
import 'package:sellox/features/me/application/me_controller.dart';
import 'package:sellox/features/me/data/me_repository.dart';
import 'package:sellox/features/me/domain/me_models.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:sellox/features/me/me_p3_exports.dart';
import 'package:sellox/features/me/presentation/me_strings.dart';
import 'package:sellox/features/me/presentation/widgets/me_p2_widgets.dart';

/// `/me/listings` Seller Inventory Dashboard (`P1-APP-17`, `09 §6`).
class MyListingsScreen extends ConsumerWidget {
  const MyListingsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = MeStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final activeTab = ref.watch(myListingsStatusTabProvider);
    final listAsync = ref.watch(myListingsControllerProvider(activeTab));
    final dashboard = ref.watch(meDashboardProvider).valueOrNull;
    final user = ref.watch(currentUserProvider);

    final activeUsed = dashboard?.stats.activeCount ??
        user?.quotas.activeListingsUsed ??
        0;
    final activeLimit = (user?.quotas.activeListingsLimit ?? 0) > 0
        ? user!.quotas.activeListingsLimit
        : ((user?.isProSeller ?? false) ? 200 : 20);
    final stats = dashboard?.stats ?? const MeStats();

    return Scaffold(
      appBar: AppBar(
        title: Text(s.myListingsTitle),
        actions: <Widget>[
          TextButton.icon(
            key: const ValueKey<String>('my_listings_batch_drafts_button'),
            onPressed: () => _showBatchDraftsSheet(context, ref, locale),
            icon: const Icon(Icons.playlist_add_check_rounded, size: 18),
            label: Text(isMl ? 'ബാച്ച് ഡ്രാഫ്റ്റുകൾ' : 'Batch Drafts'),
          ),
          IconButton(
            tooltip: s.newListing,
            onPressed: () => context.push(RoutePaths.sell),
            icon: const Icon(Icons.add_circle_outline_rounded),
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          // Quota & KPI summary header
          Padding(
            padding: const EdgeInsets.fromLTRB(
              SellOxSpacing.lg,
              SellOxSpacing.md,
              SellOxSpacing.lg,
              SellOxSpacing.sm,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                _QuotaBar(
                  used: activeUsed,
                  limit: activeLimit,
                  s: s,
                  ext: ext,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Row(
                  children: <Widget>[
                    Expanded(
                      child: _KpiMiniTile(
                        label: s.statActive,
                        value: '$activeUsed/$activeLimit',
                        ext: ext,
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Expanded(
                      child: _KpiMiniTile(
                        label: s.statViews,
                        value: '${stats.totalViews}',
                        ext: ext,
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Expanded(
                      child: _KpiMiniTile(
                        label: s.statChats,
                        value: '${stats.totalChats}',
                        ext: ext,
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Expanded(
                      child: _KpiMiniTile(
                        label: s.statSold,
                        value: '${stats.soldCount}',
                        ext: ext,
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          // Status filter tabs
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.lg,
              vertical: SellOxSpacing.xs,
            ),
            child: Row(
              children: sellerInventoryTabs.map((status) {
                final selected = status == activeTab;
                return Padding(
                  padding: const EdgeInsets.only(right: SellOxSpacing.sm),
                  child: FilterChip(
                    selected: selected,
                    label: Text(s.statusLabel(status)),
                    onSelected: (_) {
                      ref.read(myListingsStatusTabProvider.notifier).state =
                          status;
                    },
                  ),
                );
              }).toList(growable: false),
            ),
          ),

          const Divider(height: 1),

          // Tab content
          Expanded(
            child: listAsync.when(
              loading: () => const Center(child: CircularProgressIndicator()),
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
                            .read(myListingsControllerProvider(activeTab).notifier)
                            .refresh(),
                        child: Text(s.retry),
                      ),
                    ],
                  ),
                ),
              ),
              data: (state) {
                if (state.items.isEmpty) {
                  return RefreshIndicator(
                    onRefresh: () => ref
                        .read(myListingsControllerProvider(activeTab).notifier)
                        .refresh(),
                    child: ListView(
                      physics: const AlwaysScrollableScrollPhysics(),
                      children: <Widget>[
                        const SizedBox(height: 64),
                        Icon(
                          Icons.inventory_2_outlined,
                          size: 48,
                          color: ext.inkMuted,
                        ),
                        const SizedBox(height: SellOxSpacing.md),
                        Text(
                          s.emptyTabTitle(activeTab),
                          textAlign: TextAlign.center,
                          style: ext.typography.h2,
                        ),
                        const SizedBox(height: SellOxSpacing.md),
                        if (activeTab == ListingStatus.active ||
                            activeTab == ListingStatus.draft)
                          Center(
                            child: FilledButton.icon(
                              onPressed: () => context.push(RoutePaths.sell),
                              icon: const Icon(Icons.add_rounded),
                              label: Text(s.newListing),
                            ),
                          ),
                      ],
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () => ref
                      .read(myListingsControllerProvider(activeTab).notifier)
                      .refresh(),
                  child: ListView.builder(
                    padding: const EdgeInsets.all(SellOxSpacing.lg),
                    itemCount: state.items.length,
                    itemBuilder: (context, index) {
                      final item = state.items[index];
                      return Padding(
                        padding:
                            const EdgeInsets.only(bottom: SellOxSpacing.md),
                        child: _SellerListingCard(
                          item: item,
                          isBusy: state.busyListingId == item.id,
                          locale: locale,
                          s: s,
                          ext: ext,
                          onAction: (action) => _handleAction(
                            context,
                            ref,
                            activeTab,
                            item,
                            action,
                            s,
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
    );
  }

  Future<void> _handleAction(
    BuildContext context,
    WidgetRef ref,
    ListingStatus tab,
    SellerListingItem item,
    _SellerAction action,
    MeStrings s,
  ) async {
    final notifier = ref.read(myListingsControllerProvider(tab).notifier);
    try {
      switch (action) {
        case _SellerAction.edit:
          await context.push(RoutePaths.sellDraft(item.id));
        case _SellerAction.publish:
          await notifier.publish(item.id);
        case _SellerAction.pause:
          await notifier.pause(item.id);
        case _SellerAction.resume:
          await notifier.resume(item.id);
        case _SellerAction.reserve:
          await notifier.reserve(item.id);
        case _SellerAction.renew:
          await notifier.renew(item.id);
        case _SellerAction.releaseReservation:
          await notifier.releaseReservation(item.id);
        case _SellerAction.duplicate:
          final copy = await notifier.duplicate(item);
          if (context.mounted && copy.id.isNotEmpty) {
            await context.push(RoutePaths.sellDraft(copy.id));
          }
        case _SellerAction.markSold:
          await _showMarkSoldSheet(context, ref, tab, item, s);
        case _SellerAction.boost:
          await _showBoostPlanSheet(context, ref, item, s);
        case _SellerAction.delete:
          await _showDeleteDialog(context, notifier, item, s);
      }
    } on Object catch (err) {
      if (context.mounted) {
        var msg = s.actionFailed;
        if (err is DioException) {
          final data = err.response?.data;
          final apiMsg = data is Map
              ? ((data['error'] is Map ? (data['error'] as Map)['message'] : null) ??
                  data['message'])
              : null;
          if (apiMsg is String && apiMsg.trim().isNotEmpty) {
            msg = apiMsg.trim();
          }
        }
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(content: Text(msg)),
        );
      }
    }
  }

  Future<void> _showBoostPlanSheet(
    BuildContext context,
    WidgetRef ref,
    SellerListingItem item,
    MeStrings s,
  ) async {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final paidBoostsEnabled = ref
            .read(bootstrapProvider)
            .valueOrNull
            ?.isFeatureEnabled('paidBoosts') ??
        false;

    if (!paidBoostsEnabled) {
      MeReferralSummary referralSummary;
      try {
        referralSummary = await ref.read(meReferralsProvider.future);
      } on Object {
        referralSummary = MeReferralSummary.empty();
      }
      if (!context.mounted) return;

      final redeemed = await ReferralBoostSheet.show(
        context,
        listingTitle: item.title,
        referralSummary: referralSummary,
        locale: locale,
        onRedeemConfirm: () async {
          await ref
              .read(meReferralsProvider.notifier)
              .redeemBoost(listingId: item.id);
        },
        onViewMilestones: () {
          if (context.mounted) {
            context.push(RoutePaths.meReferrals);
          }
        },
      );

      if (redeemed == true && context.mounted) {
        final days = referralSummary.boostDurationDays > 0
            ? referralSummary.boostDurationDays
            : 5;
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(
            content: Text(
              isMl
                  ? '🎉 ${item.title} ഇപ്പോൾ $days ദിവസത്തേക്ക് സൗജന്യമായി Promoted ആയി!'
                  : '🎉 $days-Day Free Referral Boost activated for ${item.title}!',
            ),
          ),
        );
      }
      return;
    }

    final selected = await BoostPlanPickerSheet.show(
      context,
      listingTitle: item.title,
      locale: locale,
    );
    if (selected == null || !context.mounted) return;
    try {
      await ref.read(meRepositoryProvider).boostListing(
            listingId: item.id,
            planCode: selected.planCode,
          );
    } on Object {
      // Allow sandbox/offline boost preview confirmation.
    }
    if (!context.mounted) return;
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(
        content: Text(
          isMl
              ? '${selected.planCode} ബൂസ്റ്റ് സജീവമാക്കി'
              : '${selected.planCode} boost selected for ${item.title}',
        ),
      ),
    );
  }

  Future<void> _showBatchDraftsSheet(
    BuildContext context,
    WidgetRef ref,
    Locale locale,
  ) async {
    final isMl = locale.languageCode == 'ml';
    const sampleQueue = <BatchDraftQueueItem>[
      BatchDraftQueueItem(
        clientRefId: 'batch_1',
        title: '2022 Honda Activa 6G DLX',
        categoryKey: 'motors.scooter',
        priceInr: 64000,
      ),
      BatchDraftQueueItem(
        clientRefId: 'batch_2',
        title: '2021 Suzuki Access 125 SE',
        categoryKey: 'motors.scooter',
        priceInr: 59000,
      ),
      BatchDraftQueueItem(
        clientRefId: 'batch_3',
        title: '2023 TVS Jupiter ZX Disc',
        categoryKey: 'motors.scooter',
        priceInr: 71000,
      ),
    ];

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        return SingleChildScrollView(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          child: SxDealerBatchDraftQueue(
            items: sampleQueue,
            locale: locale,
            onSubmitSelected: (selected) async {
              final count = await ref
                  .read(meRepositoryProvider)
                  .submitBatchDrafts(selected);
              ref.invalidate(myListingsControllerProvider(ListingStatus.draft));
              if (sheetCtx.mounted) {
                Navigator.of(sheetCtx).pop();
              }
              if (context.mounted) {
                ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
                  SnackBar(
                    content: Text(
                      isMl
                          ? '$count ഡ്രാഫ്റ്റുകൾ ക്യൂവിലേക്ക് ചേർത്തു'
                          : 'Created $count dealer drafts',
                    ),
                  ),
                );
              }
            },
          ),
        );
      },
    );
  }

  Future<void> _showMarkSoldSheet(
    BuildContext context,
    WidgetRef ref,
    ListingStatus tab,
    SellerListingItem item,
    MeStrings s,
  ) async {
    final priceCtrl = TextEditingController(text: '${item.priceInr}');
    String? selectedConversationId;

    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) {
        return StatefulBuilder(
          builder: (ctx, setState) {
            final convosAsync =
                ref.watch(listingConversationsForSoldProvider(item.id));
            return Padding(
              padding: EdgeInsets.only(
                left: SellOxSpacing.lg,
                right: SellOxSpacing.lg,
                top: SellOxSpacing.lg,
                bottom:
                    MediaQuery.viewInsetsOf(sheetCtx).bottom + SellOxSpacing.lg,
              ),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: <Widget>[
                  Text(
                    s.markSoldTitle,
                    style: SellOxModeThemeExtension.of(ctx).typography.h2,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  convosAsync.when(
                    loading: () => const Padding(
                      padding: EdgeInsets.symmetric(vertical: SellOxSpacing.md),
                      child: Center(child: CircularProgressIndicator()),
                    ),
                    error: (_, __) => const SizedBox.shrink(),
                    data: (convos) {
                      return RadioGroup<String?>(
                        groupValue: selectedConversationId,
                        onChanged: (v) =>
                            setState(() => selectedConversationId = v),
                        child: Column(
                          mainAxisSize: MainAxisSize.min,
                          children: <Widget>[
                            RadioListTile<String?>(
                              value: null,
                              title: Text(s.soldOutsideOption),
                            ),
                            ...convos.map(
                              (c) => RadioListTile<String?>(
                                value: c.conversationId,
                                title: Text(c.buyerName),
                                subtitle: c.lastMessagePreview != null
                                    ? Text(
                                        c.lastMessagePreview!,
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      )
                                    : null,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  TextField(
                    controller: priceCtrl,
                    keyboardType: TextInputType.number,
                    decoration: InputDecoration(
                      labelText: s.soldPriceLabel,
                      border: const OutlineInputBorder(),
                    ),
                  ),
                  const SizedBox(height: SellOxSpacing.md),
                  FilledButton(
                    onPressed: () async {
                      final parsedPrice = int.tryParse(priceCtrl.text.trim());
                      await ref
                          .read(myListingsControllerProvider(tab).notifier)
                          .markSold(
                            item.id,
                            buyerConversationId: selectedConversationId,
                            soldPriceInr: parsedPrice,
                          );
                      if (sheetCtx.mounted) {
                        Navigator.of(sheetCtx).pop();
                      }
                    },
                    child: Text(s.confirmMarkSold),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
    priceCtrl.dispose();
  }

  Future<void> _showDeleteDialog(
    BuildContext context,
    MyListingsController notifier,
    SellerListingItem item,
    MeStrings s,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dlgCtx) => AlertDialog(
        title: Text(s.deleteTitle),
        content: Text(s.deleteMessage),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(dlgCtx).pop(false),
            child: Text(s.cancel),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: SellOxColors.dangerRed,
            ),
            onPressed: () => Navigator.of(dlgCtx).pop(true),
            child: Text(s.actionDelete),
          ),
        ],
      ),
    );
    if (confirmed == true) {
      await notifier.deleteListing(item.id);
    }
  }
}

enum _SellerAction {
  edit,
  publish,
  pause,
  resume,
  reserve,
  markSold,
  boost,
  renew,
  releaseReservation,
  duplicate,
  delete,
}

class _QuotaBar extends StatelessWidget {
  const _QuotaBar({
    required this.used,
    required this.limit,
    required this.s,
    required this.ext,
  });

  final int used;
  final int limit;
  final MeStrings s;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    final safeLimit = limit <= 0 ? 20 : limit;
    final ratio = (used / safeLimit).clamp(0.0, 1.0);
    final isFull = used >= safeLimit;
    final isHigh = ratio >= 0.9;
    final color = isFull
        ? SellOxColors.dangerRed
        : (isHigh ? SellOxColors.cautionAmber : ext.primary);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        Text(
          s.quotaLabel(used, safeLimit),
          style: ext.typography.bodySm.copyWith(
            color: isFull ? color : ext.inkPrimary,
            fontWeight: FontWeight.w600,
            fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
          ),
        ),
        const SizedBox(height: SellOxSpacing.xs),
        ClipRRect(
          borderRadius: BorderRadius.circular(SellOxRadius.pill),
          child: LinearProgressIndicator(
            value: ratio,
            minHeight: 7,
            backgroundColor: ext.surfaceMuted,
            valueColor: AlwaysStoppedAnimation<Color>(color),
          ),
        ),
      ],
    );
  }
}

class _KpiMiniTile extends StatelessWidget {
  const _KpiMiniTile({
    required this.label,
    required this.value,
    required this.ext,
  });

  final String label;
  final String value;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.xs,
        vertical: SellOxSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: ext.surfaceMuted,
        borderRadius: BorderRadius.circular(SellOxRadius.sm),
      ),
      child: Column(
        children: <Widget>[
          Text(
            value,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            style: ext.typography.title.copyWith(
              fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
            ),
          ),
          Text(
            label,
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.caption.copyWith(color: ext.inkSecondary),
          ),
        ],
      ),
    );
  }
}

class _SellerListingCard extends StatelessWidget {
  const _SellerListingCard({
    required this.item,
    required this.isBusy,
    required this.locale,
    required this.s,
    required this.ext,
    required this.onAction,
  });

  final SellerListingItem item;
  final bool isBusy;
  final Locale locale;
  final MeStrings s;
  final SellOxModeThemeExtension ext;
  final ValueChanged<_SellerAction> onAction;

  @override
  Widget build(BuildContext context) {
    final daysLeft = item.daysUntilExpiry();
    final expiringSoon = item.isExpiringSoon();
    final resolvedUnit = item.resolveUnitPricing(locale: locale);
    final basePrice = InrFormatter.formatListingPrice(
      item.priceInr,
      listingType: item.listingType.wireValue,
      locale: locale,
      compact: resolvedUnit != null,
    );
    final formattedPrice = resolvedUnit != null
        ? '$basePrice (${resolvedUnit.compactFormatted})'
        : basePrice;

    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        onTap: () {
          if (item.status == ListingStatus.draft ||
              item.status == ListingStatus.rejected) {
            context.push(RoutePaths.sellDraft(item.id));
          } else {
            context.push(RoutePaths.listingDetail(item.id));
          }
        },
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  SxBlurHashImage(
                    imageUrl: item.thumbnailUrl ?? '',
                    blurHash: item.blurHash,
                    width: 72,
                    height: 72,
                    memCacheWidth: 240,
                    borderRadius: BorderRadius.circular(SellOxRadius.sm),
                  ),
                  const SizedBox(width: SellOxSpacing.md),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Wrap(
                          spacing: SellOxSpacing.xs,
                          runSpacing: SellOxSpacing.xs,
                          children: <Widget>[
                            _StatusPill(
                              label: s.statusLabel(item.status),
                              ext: ext,
                            ),
                            if (expiringSoon && daysLeft != null)
                              _StatusPill(
                                label: s.expiresInDays(daysLeft),
                                ext: ext,
                                isWarning: true,
                              ),
                          ],
                        ),
                        const SizedBox(height: SellOxSpacing.xs),
                        Text(
                          item.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: ext.typography.title,
                        ),
                        const SizedBox(height: 2),
                        Wrap(
                          spacing: SellOxSpacing.sm,
                          runSpacing: 2,
                          crossAxisAlignment: WrapCrossAlignment.center,
                          children: <Widget>[
                            Text(
                              formattedPrice,
                              style: ext.typography.body.copyWith(
                                fontWeight: FontWeight.w700,
                                fontFeatures: const <FontFeature>[
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                            ),
                            if (item.publicCode != null)
                              Text(
                                item.publicCode!,
                                style: ext.typography.caption.copyWith(
                                  color: ext.inkMuted,
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.sm),
              // Seller metrics bar
              Wrap(
                spacing: SellOxSpacing.md,
                runSpacing: SellOxSpacing.xs,
                children: <Widget>[
                  _MetricChip(
                    icon: Icons.visibility_outlined,
                    value: '${item.viewsCount}',
                    ext: ext,
                  ),
                  _MetricChip(
                    icon: Icons.favorite_border_rounded,
                    value: '${item.savesCount}',
                    ext: ext,
                  ),
                  _MetricChip(
                    icon: Icons.chat_bubble_outline_rounded,
                    value: '${item.chatsCount}',
                    ext: ext,
                  ),
                ],
              ),
              if (item.status == ListingStatus.rejected &&
                  item.rejectionReason != null &&
                  item.rejectionReason!.isNotEmpty) ...<Widget>[
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  item.rejectionReason!,
                  style: ext.typography.caption.copyWith(
                    color: SellOxColors.dangerRed,
                  ),
                ),
              ],
              const SizedBox(height: SellOxSpacing.sm),
              if (isBusy)
                const LinearProgressIndicator(minHeight: 2)
              else
                Wrap(
                  spacing: SellOxSpacing.xs,
                  runSpacing: SellOxSpacing.xs,
                  children: <Widget>[
                    if (item.canEdit)
                      _ActionButton(
                        label: s.actionEdit,
                        icon: Icons.edit_outlined,
                        onPressed: () => onAction(_SellerAction.edit),
                      ),
                    if (item.canPublish)
                      _ActionButton(
                        label: s.actionPublish,
                        icon: Icons.publish_rounded,
                        isPrimary: true,
                        onPressed: () => onAction(_SellerAction.publish),
                      ),
                    if (item.canPause)
                      _ActionButton(
                        label: s.actionPause,
                        icon: Icons.pause_circle_outline_rounded,
                        onPressed: () => onAction(_SellerAction.pause),
                      ),
                    if (item.canResume)
                      _ActionButton(
                        label: s.actionResume,
                        icon: Icons.play_circle_outline_rounded,
                        isPrimary: true,
                        onPressed: () => onAction(_SellerAction.resume),
                      ),
                    if (item.canReserve)
                      _ActionButton(
                        label: s.actionReserve,
                        icon: Icons.bookmark_border_rounded,
                        onPressed: () => onAction(_SellerAction.reserve),
                      ),
                    if (item.status == ListingStatus.active)
                      _ActionButton(
                        buttonKey: ValueKey<String>('boost_listing_${item.id}'),
                        label: locale.languageCode == 'ml' ? 'ബൂസ്റ്റ്' : 'Boost',
                        icon: Icons.rocket_launch_outlined,
                        isPrimary: true,
                        onPressed: () => onAction(_SellerAction.boost),
                      ),
                    if (item.canReleaseReservation)
                      _ActionButton(
                        label: s.actionReleaseReservation,
                        icon: Icons.lock_open_rounded,
                        isPrimary: true,
                        onPressed: () =>
                            onAction(_SellerAction.releaseReservation),
                      ),
                    if (item.canMarkSold)
                      _ActionButton(
                        label: s.actionMarkSold,
                        icon: Icons.check_circle_outline_rounded,
                        isPrimary: true,
                        onPressed: () => onAction(_SellerAction.markSold),
                      ),
                    if (item.canRenew())
                      _ActionButton(
                        label: s.actionRenew,
                        icon: Icons.autorenew_rounded,
                        onPressed: () => onAction(_SellerAction.renew),
                      ),
                    _ActionButton(
                      label: item.status == ListingStatus.sold
                          ? s.actionRelist
                          : s.actionDuplicate,
                      icon: Icons.copy_outlined,
                      onPressed: () => onAction(_SellerAction.duplicate),
                    ),
                    if (item.canDelete)
                      _ActionButton(
                        label: s.actionDelete,
                        icon: Icons.delete_outline_rounded,
                        isDanger: true,
                        onPressed: () => onAction(_SellerAction.delete),
                      ),
                  ],
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatusPill extends StatelessWidget {
  const _StatusPill({
    required this.label,
    required this.ext,
    this.isWarning = false,
  });

  final String label;
  final SellOxModeThemeExtension ext;
  final bool isWarning;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isWarning
        ? (isDark
            ? SellOxColors.cautionAmberSoftDark
            : SellOxColors.cautionAmberSoftLight)
        : ext.primarySoft;
    final fg = isWarning
        ? (isDark
            ? SellOxColors.cautionAmberTextDark
            : SellOxColors.cautionAmberTextLight)
        : ext.badgeText;
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: 2,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
      ),
      child: Text(
        label,
        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
        style: ext.typography.caption.copyWith(
          color: fg,
          fontWeight: FontWeight.w600,
        ),
      ),
    );
  }
}

class _MetricChip extends StatelessWidget {
  const _MetricChip({
    required this.icon,
    required this.value,
    required this.ext,
  });

  final IconData icon;
  final String value;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Icon(icon, size: 14, color: ext.inkSecondary),
        const SizedBox(width: 4),
        Text(
          value,
          style: ext.typography.caption.copyWith(
            color: ext.inkSecondary,
            fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
          ),
        ),
      ],
    );
  }
}

class _ActionButton extends StatelessWidget {
  const _ActionButton({
    this.buttonKey,
    required this.label,
    required this.icon,
    required this.onPressed,
    this.isPrimary = false,
    this.isDanger = false,
  });

  final Key? buttonKey;
  final String label;
  final IconData icon;
  final VoidCallback onPressed;
  final bool isPrimary;
  final bool isDanger;

  @override
  Widget build(BuildContext context) {
    final fg = isDanger ? SellOxColors.dangerRed : null;
    if (isPrimary) {
      return FilledButton.tonalIcon(
        key: buttonKey,
        onPressed: onPressed,
        icon: Icon(icon, size: 16),
        label: Text(label),
        style: FilledButton.styleFrom(
          minimumSize: const Size(
            SellOxSpacing.touchMin,
            SellOxSpacing.touchMin,
          ),
          padding: const EdgeInsets.symmetric(horizontal: SellOxSpacing.md),
        ),
      );
    }
    return OutlinedButton.icon(
      key: buttonKey,
      onPressed: onPressed,
      icon: Icon(icon, size: 16, color: fg),
      label: Text(label, style: fg != null ? TextStyle(color: fg) : null),
      style: OutlinedButton.styleFrom(
        minimumSize: const Size(
          SellOxSpacing.touchMin,
          SellOxSpacing.touchMin,
        ),
        padding: const EdgeInsets.symmetric(horizontal: SellOxSpacing.md),
      ),
    );
  }
}
