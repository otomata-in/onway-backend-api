import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/seller/application/seller_providers.dart';
import 'package:sellox/features/seller/data/seller_repository.dart';
import 'package:sellox/features/seller/domain/seller_models.dart';
import 'package:sellox/features/seller/presentation/seller_strings.dart';
import 'package:sellox/features/seller/seller_p3_exports.dart';

/// Public seller profile screen (`/seller/:id`, `P1-APP-13`).
///
/// Strictly displays public reputation metadata — zero raw phone or email.
class PublicSellerScreen extends ConsumerStatefulWidget {
  const PublicSellerScreen({
    super.key,
    required this.sellerId,
  });

  final String sellerId;

  @override
  ConsumerState<PublicSellerScreen> createState() => _PublicSellerScreenState();
}

class _PublicSellerScreenState extends ConsumerState<PublicSellerScreen> {
  bool? _localBlocked;

  void _requireAuthOrRun(VoidCallback action) {
    if (!ref.read(isAuthenticatedProvider)) {
      context.push(RoutePaths.loginWithFrom(RoutePaths.sellerProfile(widget.sellerId)));
      return;
    }
    action();
  }

  Future<void> _toggleBlock(bool currentlyBlocked, SellerStrings s) async {
    _requireAuthOrRun(() async {
      if (!currentlyBlocked) {
        final ok = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: Text(s.blockSeller),
            content: Text(s.blockConfirmBody),
            actions: <Widget>[
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(false),
                child: Text(s.cancel),
              ),
              FilledButton(
                onPressed: () => Navigator.of(ctx).pop(true),
                child: Text(s.confirm),
              ),
            ],
          ),
        );
        if (ok != true) return;
      }

      final repo = ref.read(sellerRepositoryProvider);
      if (currentlyBlocked) {
        await repo.unblockSeller(widget.sellerId);
        if (mounted) setState(() => _localBlocked = false);
      } else {
        await repo.blockSeller(widget.sellerId);
        if (mounted) setState(() => _localBlocked = true);
      }
    });
  }

  Future<void> _reportSeller(SellerStrings s) async {
    _requireAuthOrRun(() async {
      await ref.read(sellerRepositoryProvider).reportSeller(
            sellerId: widget.sellerId,
            reason: 'SCAM',
          );
      if (mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(content: Text(s.reportSubmitted)),
        );
      }
    });
  }

  String _badgeLabel(String code, SellerStrings s, {required bool isMl}) {
    switch (code.toUpperCase()) {
      case 'PHONE':
        return s.phoneVerified;
      case 'EMAIL':
        return s.emailVerified;
      case 'GOVT_ID':
        return s.idVerified;
      case 'DEALER_GST':
        return isMl ? 'വേരിഫൈഡ് ഡീലർ (GST)' : 'Verified Dealer (GST)';
      default:
        return code;
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final isMl = locale.languageCode == 'ml';
    final s = SellerStrings.of(isMl);
    final currentUser = ref.watch(currentUserProvider);
    final isSelf = currentUser?.id == widget.sellerId;

    final isDark = Theme.of(context).brightness == Brightness.dark;
    final profileAsync = ref.watch(sellerProfileProvider(widget.sellerId));
    final typo = SellOxTypography.forLocale(
      locale,
      inkPrimary: Theme.of(context).colorScheme.onSurface,
      inkSecondary: isDark
          ? SellOxColors.inkSecondaryDark
          : SellOxColors.inkSecondaryLight,
      inkMuted:
          isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight,
    );

    return profileAsync.when(
      loading: () => const Scaffold(
        body: Center(child: SxLoadingMark()),
      ),
      error: (_, __) => Scaffold(
        appBar: AppBar(),
        body: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Text(s.unavailableTitle, style: typo.title),
              const SizedBox(height: 12),
              OutlinedButton(
                onPressed: () =>
                    ref.invalidate(sellerProfileProvider(widget.sellerId)),
                child: Text(s.retry),
              ),
            ],
          ),
        ),
      ),
      data: (profile) {
        final isBlocked = _localBlocked ?? profile.isBlockedByMe;
        return DefaultTabController(
          length: 3,
          child: Scaffold(
            appBar: AppBar(
              title: Text(profile.displayName),
              actions: <Widget>[
                if (!isSelf)
                  PopupMenuButton<String>(
                    onSelected: (val) {
                      if (val == 'report') _reportSeller(s);
                      if (val == 'block') _toggleBlock(isBlocked, s);
                    },
                    itemBuilder: (_) => <PopupMenuEntry<String>>[
                      PopupMenuItem<String>(
                        value: 'report',
                        child: Text(s.reportSeller),
                      ),
                      PopupMenuItem<String>(
                        value: 'block',
                        child: Text(isBlocked ? s.unblockSeller : s.blockSeller),
                      ),
                    ],
                  ),
              ],
            ),
            body: Column(
              children: <Widget>[
                Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          CircleAvatar(
                            radius: 28,
                            backgroundImage: profile.avatarUrl != null
                                ? NetworkImage(profile.avatarUrl!)
                                : null,
                            child: profile.avatarUrl == null
                                ? Text(
                                    profile.displayName.isNotEmpty
                                        ? profile.displayName[0]
                                        : 'S',
                                  )
                                : null,
                          ),
                          const SizedBox(width: 14),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: <Widget>[
                                Text(profile.displayName, style: typo.h2),
                                if (profile.localityName != null)
                                  Text(profile.localityName!, style: typo.bodySm),
                                if (profile.memberSince != null)
                                  Text(
                                    s.memberSince(
                                      IstDateFormatter.formatDate(
                                        profile.memberSince!,
                                        locale: locale,
                                      ),
                                    ),
                                    style: typo.caption,
                                  ),
                              ],
                            ),
                          ),
                        ],
                      ),
                      if (profile.isProSeller ||
                          profile.verifications.isNotEmpty) ...<Widget>[
                        const SizedBox(height: 12),
                        Wrap(
                          spacing: 8,
                          runSpacing: 6,
                          children: <Widget>[
                            if (profile.isProSeller)
                              Chip(
                                avatar: Icon(
                                  Icons.workspace_premium_rounded,
                                  size: 16,
                                  color: isDark
                                      ? SellOxColors.goldAmberTextDark
                                      : SellOxColors.goldAmber,
                                ),
                                backgroundColor: isDark
                                    ? SellOxColors.goldAmberSoftDark
                                    : SellOxColors.goldAmberSoftLight,
                                side: BorderSide(
                                  color: SellOxColors.goldAmberRim.withValues(
                                    alpha: isDark ? 0.55 : 0.45,
                                  ),
                                ),
                                label: Text(
                                  'Pro',
                                  style: typo.caption.copyWith(
                                    color: isDark
                                        ? SellOxColors.goldAmberTextDark
                                        : SellOxColors.goldAmberTextLight,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ),
                            ...profile.verifications.map((v) {
                              return Chip(
                                avatar: Icon(
                                  Icons.verified_rounded,
                                  size: 16,
                                  color: isDark
                                      ? const Color(0xFF6EE7B7)
                                      : SellOxColors.verifiedGreen,
                                ),
                                backgroundColor: isDark
                                    ? SellOxColors.verifiedGreen
                                        .withValues(alpha: 0.18)
                                    : SellOxColors.verifiedGreenSoftLight,
                                side: BorderSide(
                                  color: SellOxColors.verifiedGreen
                                      .withValues(alpha: isDark ? 0.45 : 0.25),
                                ),
                                label: Text(
                                  _badgeLabel(v, s, isMl: isMl),
                                  style: typo.caption.copyWith(
                                    color: isDark
                                        ? const Color(0xFF6EE7B7)
                                        : SellOxColors.verifiedGreen,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              );
                            }),
                          ],
                        ),
                      ],
                      const SizedBox(height: 10),
                      Wrap(
                        spacing: 16,
                        runSpacing: 6,
                        children: <Widget>[
                          Text(
                            '${s.soldCountLabel}: ${profile.soldCount}',
                            style: typo.bodySm,
                          ),
                          if (profile.ratingAvg != null)
                            Text(
                              '★ ${profile.ratingAvg!.toStringAsFixed(1)} (${profile.ratingCount})',
                              style: typo.bodySm,
                            ),
                          Text(
                            profile.responseTimeBandLabel(isMl: isMl),
                            style: typo.bodySm,
                          ),
                        ],
                      ),
                      if (isBlocked) ...<Widget>[
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: SellOxColors.cautionAmberSoftLight,
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Row(
                            children: <Widget>[
                              Expanded(child: Text(s.blockedBanner)),
                              TextButton(
                                onPressed: () => _toggleBlock(true, s),
                                child: Text(s.unblockSeller),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ],
                  ),
                ),
                TabBar(
                  isScrollable: true,
                  tabs: <Tab>[
                    Tab(text: '${s.activeTab} (${profile.activeListingsCount})'),
                    Tab(text: '${s.soldTab} (${profile.soldCount})'),
                    Tab(
                      key: const ValueKey<String>('seller_reviews_tab'),
                      text:
                          '${isMl ? 'റിവ്യൂകൾ' : 'Reviews'} (${profile.ratingCount})',
                    ),
                  ],
                ),
                Expanded(
                  child: TabBarView(
                    children: <Widget>[
                      _SellerListingsTab(
                        sellerId: widget.sellerId,
                        status: 'ACTIVE',
                        emptyText: s.noActiveListings,
                        loadMoreLabel: s.loadMore,
                        locale: locale,
                      ),
                      _SellerListingsTab(
                        sellerId: widget.sellerId,
                        status: 'SOLD',
                        emptyText: s.noSoldListings,
                        loadMoreLabel: s.loadMore,
                        locale: locale,
                      ),
                      _SellerReviewsTab(
                        sellerId: widget.sellerId,
                        locale: locale,
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _SellerListingsTab extends ConsumerWidget {
  const _SellerListingsTab({
    required this.sellerId,
    required this.status,
    required this.emptyText,
    required this.loadMoreLabel,
    required this.locale,
  });

  final String sellerId;
  final String status;
  final String emptyText;
  final String loadMoreLabel;
  final Locale locale;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final query = (sellerId: sellerId, status: status);
    return ref.watch(sellerListingsProvider(query)).when(
          loading: () => const Center(child: SxLoadingMark()),
          error: (_, __) => Center(child: Text(emptyText)),
          data: (page) {
            if (page.items.isEmpty) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(emptyText, textAlign: TextAlign.center),
                ),
              );
            }
            return ListView.builder(
              padding: const EdgeInsets.all(12),
              itemCount: page.items.length + (page.hasMore ? 1 : 0),
              itemBuilder: (ctx, i) {
                if (i >= page.items.length) {
                  return Center(
                    child: TextButton(
                      onPressed: () => ref
                          .read(sellerListingsProvider(query).notifier)
                          .loadMore(),
                      child: Text(loadMoreLabel),
                    ),
                  );
                }
                final SellerListingItem item = page.items[i];
                return Card(
                  child: ListTile(
                    title: Text(item.title, maxLines: 1, overflow: TextOverflow.ellipsis),
                    subtitle: item.localityName != null ? Text(item.localityName!) : null,
                    trailing: Text(
                      InrFormatter.formatListingPrice(
                        item.priceInr,
                        listingType: item.listingType,
                        locale: locale,
                        compact: true,
                      ),
                    ),
                    onTap: () => ctx.push(RoutePaths.listingDetail(item.id)),
                  ),
                );
              },
            );
          },
        );
  }
}

class _SellerReviewsTab extends ConsumerWidget {
  const _SellerReviewsTab({
    required this.sellerId,
    required this.locale,
  });

  final String sellerId;
  final Locale locale;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isMl = locale.languageCode == 'ml';
    return ref.watch(sellerReviewsProvider(sellerId)).when(
          loading: () => const Center(child: SxLoadingMark()),
          error: (_, __) => Center(
            child: Text(
              isMl ? 'റിവ്യൂകൾ ലഭ്യമല്ല' : 'No verified reviews yet.',
            ),
          ),
          data: (reviews) {
            if (reviews.isEmpty) {
              return Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    isMl
                        ? 'ഇതുവരെ വെരിഫൈഡ് ഡീൽ റിവ്യൂകൾ ഇല്ല.'
                        : 'No verified deal reviews yet.',
                    textAlign: TextAlign.center,
                  ),
                ),
              );
            }
            return ListView.separated(
              padding: const EdgeInsets.all(12),
              itemCount: reviews.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (_, index) => SxVerifiedReviewCard(
                review: reviews[index],
                locale: locale,
              ),
            );
          },
        );
  }
}
