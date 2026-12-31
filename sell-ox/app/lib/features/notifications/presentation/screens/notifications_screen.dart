import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/notifications/application/notifications_providers.dart';
import 'package:sellox/features/notifications/domain/notification_models.dart';
import 'package:sellox/features/notifications/presentation/notifications_strings.dart';

/// Notifications centre screen (`/notifications`, `P1-APP-14`).
class NotificationsScreen extends ConsumerStatefulWidget {
  const NotificationsScreen({super.key});

  @override
  ConsumerState<NotificationsScreen> createState() =>
      _NotificationsScreenState();
}

class _NotificationsScreenState extends ConsumerState<NotificationsScreen> {
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
  }

  void _onScroll() {
    if (!_scrollController.hasClients) return;
    final pos = _scrollController.position;
    if (pos.pixels >= pos.maxScrollExtent * 0.8) {
      ref.read(notificationsControllerProvider.notifier).loadMore();
    }
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  IconData _iconFor(NotificationType? type) {
    switch (type) {
      case NotificationType.newMatch:
        return Icons.saved_search_rounded;
      case NotificationType.priceDrop:
        return Icons.trending_down_rounded;
      case NotificationType.newMessage:
        return Icons.chat_bubble_outline_rounded;
      case NotificationType.offerReceived:
      case NotificationType.offerUpdated:
        return Icons.local_offer_outlined;
      case NotificationType.visitRequested:
      case NotificationType.visitUpdated:
      case NotificationType.visitReminder:
        return Icons.event_outlined;
      case NotificationType.listingExpiring:
      case NotificationType.listingExpired:
        return Icons.hourglass_bottom_rounded;
      case NotificationType.listingApproved:
        return Icons.verified_outlined;
      case NotificationType.listingRejected:
        return Icons.error_outline_rounded;
      case NotificationType.listingSoldWatched:
        return Icons.sell_outlined;
      case NotificationType.agentActionPending:
      case NotificationType.agentActionResult:
        return Icons.smart_toy_outlined;
      case NotificationType.reviewReceived:
        return Icons.star_outline_rounded;
      case NotificationType.safetyAlert:
        return Icons.shield_outlined;
      case NotificationType.system:
      case NotificationType.unknown:
      case null:
        return Icons.notifications_none_rounded;
    }
  }

  Color _colorFor(NotificationType? type, Color primary) {
    switch (type) {
      case NotificationType.priceDrop:
      case NotificationType.listingApproved:
        return SellOxColors.verifiedGreen;
      case NotificationType.listingRejected:
      case NotificationType.safetyAlert:
        return SellOxColors.dangerRed;
      case NotificationType.listingExpiring:
      case NotificationType.listingExpired:
      case NotificationType.agentActionPending:
        return SellOxColors.cautionAmber;
      case NotificationType.reviewReceived:
        return SellOxColors.goldAmber;
      default:
        return primary;
    }
  }

  Future<void> _onMarkAllRead(NotificationsStrings s) async {
    final ok =
        await ref.read(notificationsControllerProvider.notifier).markAllRead();
    if (!ok && mounted) {
      ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
        SnackBar(content: Text(s.markAllError)),
      );
    }
  }

  Future<void> _onTapItem(AppNotificationItem item) async {
    await ref.read(notificationsControllerProvider.notifier).markAsRead(item);
    if (!mounted) return;
    final target = item.resolveTargetRoute();
    if (target != null &&
        target.isNotEmpty &&
        target != RoutePaths.notifications) {
      await context.push(target);
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final l10n = AppLocalizations.of(context);
    final s = NotificationsStrings.of(l10n);
    final unreadOnly = ref.watch(notificationsUnreadOnlyProvider);
    final unreadCount = ref.watch(unreadNotificationCountProvider);
    final modeTheme = Theme.of(context).extension<SellOxModeThemeExtension>();
    final primary = modeTheme?.primary ?? Theme.of(context).colorScheme.primary;
    final primarySoft =
        modeTheme?.primarySoft ?? Theme.of(context).colorScheme.primaryContainer;

    final notifAsync = ref.watch(notificationsControllerProvider);
    final hasAnyUnread = unreadCount > 0 ||
        (notifAsync.valueOrNull?.items.any((i) => !i.isRead) ?? false);

    return Scaffold(
      appBar: AppBar(
        title: Text(s.title),
        actions: <Widget>[
          TextButton(
            onPressed: hasAnyUnread ? () => _onMarkAllRead(s) : null,
            child: Text(s.markAllRead),
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 8),
            child: Wrap(
              spacing: 8,
              children: <Widget>[
                ChoiceChip(
                  label: Text(s.filterAll),
                  selected: !unreadOnly,
                  onSelected: (_) =>
                      ref.read(notificationsUnreadOnlyProvider.notifier).state =
                          false,
                ),
                ChoiceChip(
                  label: Text(
                    unreadCount > 0
                        ? '${s.filterUnread} ($unreadCount)'
                        : s.filterUnread,
                  ),
                  selected: unreadOnly,
                  onSelected: (_) =>
                      ref.read(notificationsUnreadOnlyProvider.notifier).state =
                          true,
                ),
              ],
            ),
          ),
          Expanded(
            child: notifAsync.when(
              loading: () => const Center(child: SxLoadingMark()),
              error: (_, __) => Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Text(s.loadError),
                    const SizedBox(height: 12),
                    OutlinedButton(
                      onPressed: () =>
                          ref.invalidate(notificationsControllerProvider),
                      child: Text(s.retry),
                    ),
                  ],
                ),
              ),
              data: (page) {
                if (page.items.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          const Icon(Icons.notifications_off_outlined, size: 48),
                          const SizedBox(height: 12),
                          Text(
                            s.emptyTitle,
                            style: Theme.of(context).textTheme.titleMedium,
                          ),
                          const SizedBox(height: 6),
                          Text(s.emptySubtitle, textAlign: TextAlign.center),
                        ],
                      ),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async =>
                      ref.invalidate(notificationsControllerProvider),
                  child: ListView.separated(
                    controller: _scrollController,
                    itemCount: page.items.length,
                    separatorBuilder: (_, __) => const Divider(height: 1),
                    itemBuilder: (ctx, i) {
                      final item = page.items[i];
                      final accent = _colorFor(item.type, primary);
                      final ctaLabel = item.actionLabel(l10n);
                      return Dismissible(
                        key: ValueKey<String>('notif_${item.id}'),
                        direction: DismissDirection.endToStart,
                        background: Container(
                          color: SellOxColors.dangerRed,
                          alignment: AlignmentDirectional.centerEnd,
                          padding: const EdgeInsets.symmetric(horizontal: 20),
                          child: const Icon(
                            Icons.delete_outline_rounded,
                            color: Colors.white,
                          ),
                        ),
                        onDismissed: (_) {
                          ref
                              .read(notificationsControllerProvider.notifier)
                              .deleteNotification(item);
                        },
                        child: ColoredBox(
                          color: item.isRead
                              ? Colors.transparent
                              : primarySoft.withValues(alpha: 0.35),
                          child: ListTile(
                            minVerticalPadding: 12,
                            leading: CircleAvatar(
                              backgroundColor: accent.withValues(alpha: 0.14),
                              child: Icon(_iconFor(item.type), color: accent),
                            ),
                            title: Text(
                              item.title,
                              style: TextStyle(
                                fontWeight: item.isRead
                                    ? FontWeight.w500
                                    : FontWeight.w700,
                              ),
                            ),
                            subtitle: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              mainAxisSize: MainAxisSize.min,
                              children: <Widget>[
                                Text(
                                  item.body,
                                  maxLines: 3,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                if (ctaLabel != null) ...<Widget>[
                                  const SizedBox(height: 6),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 8,
                                      vertical: 3,
                                    ),
                                    decoration: BoxDecoration(
                                      color: accent.withValues(alpha: 0.12),
                                      borderRadius: BorderRadius.circular(12),
                                    ),
                                    child: Row(
                                      mainAxisSize: MainAxisSize.min,
                                      children: <Widget>[
                                        Text(
                                          ctaLabel,
                                          style: Theme.of(ctx)
                                              .textTheme
                                              .labelSmall
                                              ?.copyWith(
                                                color: accent,
                                                fontWeight: FontWeight.w600,
                                              ),
                                        ),
                                        const SizedBox(width: 2),
                                        Icon(
                                          Icons.chevron_right_rounded,
                                          size: 14,
                                          color: accent,
                                        ),
                                      ],
                                    ),
                                  ),
                                ],
                              ],
                            ),
                            trailing: Column(
                              mainAxisAlignment: MainAxisAlignment.center,
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: <Widget>[
                                Text(
                                  IstDateFormatter.formatRelative(
                                    item.createdAt,
                                    locale: locale,
                                  ),
                                  style: Theme.of(ctx).textTheme.bodySmall,
                                ),
                                if (!item.isRead) ...<Widget>[
                                  const SizedBox(height: 6),
                                  Container(
                                    width: 8,
                                    height: 8,
                                    decoration: BoxDecoration(
                                      color: primary,
                                      shape: BoxShape.circle,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                            onTap: () => _onTapItem(item),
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
}
