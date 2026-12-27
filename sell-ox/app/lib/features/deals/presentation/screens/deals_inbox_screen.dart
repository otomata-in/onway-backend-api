import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/features/deals/application/deals_inbox_controller.dart';
import 'package:sellox/features/deals/application/focus_deals_provider.dart';
import 'package:sellox/features/deals/domain/deals_models.dart';
import 'package:sellox/features/deals/presentation/deals_strings.dart';

/// Unified All / Buying / Selling Deals Hub (`/deals`, `P1-APP-16`, `09 §2`).
class DealsInboxScreen extends ConsumerStatefulWidget {
  const DealsInboxScreen({super.key, this.initialRole});

  final String? initialRole;

  @override
  ConsumerState<DealsInboxScreen> createState() => _DealsInboxScreenState();
}

class _DealsInboxScreenState extends ConsumerState<DealsInboxScreen> {
  final ScrollController _scrollController = ScrollController();
  bool _outOfFocusExpanded = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!mounted) return;
      final notifier = ref.read(dealsInboxControllerProvider.notifier);
      final parsedRole = DealsRoleFilter.fromQuery(widget.initialRole);
      if (parsedRole != DealsRoleFilter.all) {
        notifier.setRoleFilter(parsedRole);
      } else {
        notifier.loadInitial();
      }
    });
  }

  void _onScroll() {
    if (_scrollController.position.pixels >=
        _scrollController.position.maxScrollExtent - 300) {
      ref.read(dealsInboxControllerProvider.notifier).loadMore();
    }
  }

  @override
  void dispose() {
    _scrollController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = DealsStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final state = ref.watch(dealsInboxControllerProvider);
    final notifier = ref.read(dealsInboxControllerProvider.notifier);
    final activeMode = ref.watch(activeModeProvider);
    final modeDef = ref.watch(
      modeConfigProvider.select((c) => c.modeFor(activeMode)),
    );

    return Scaffold(
      appBar: ModeTopBar(
        unreadNotificationsCount: state.unread.unreadNotifications,
        onSearchTap: () => context.push(RoutePaths.search),
        onAssistantTap: () async {
          final ok = await ByoAiGate.ensureConfigured(
            context,
            ref,
            featureName: 'Ask AI',
          );
          if (ok && context.mounted) {
            await context.push(RoutePaths.assistant);
          }
        },
        onNotificationsTap: () => context.push(RoutePaths.notifications),
        extraActions: <Widget>[
          IconButton(
            key: const ValueKey<String>('deals_appbar_ai_approvals_button'),
            tooltip: isMl ? 'AI അനുമതികൾ' : 'AI Approvals',
            constraints: const BoxConstraints(
              minWidth: SellOxSpacing.touchMin,
              minHeight: SellOxSpacing.touchMin,
            ),
            onPressed: () => context.push(RoutePaths.agentActionsInbox),
            icon: Badge(
              isLabelVisible: state.unread.pendingAgentActions > 0,
              label: Text('${state.unread.pendingAgentActions}'),
              child: Icon(
                Icons.fact_check_outlined,
                size: 22,
                color: ext.primary,
              ),
            ),
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          SxOfflineBanner(
            isOffline: state.isOffline,
            onRetry: notifier.refresh,
          ),
          if (state.unread.pendingAgentActions > 0)
            _AgentActionPendingBanner(
              label: s.pendingAgentBanner(state.unread.pendingAgentActions),
              ctaLabel: s.review,
              onTap: () => context.push(RoutePaths.agentActionsInbox),
            ),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.sm,
            ),
            child: Row(
              children: <Widget>[
                ChoiceChip(
                  label: Text(s.roleAll),
                  selected: state.role == DealsRoleFilter.all,
                  onSelected: (_) => notifier.setRoleFilter(DealsRoleFilter.all),
                ),
                const SizedBox(width: SellOxSpacing.xs),
                ChoiceChip(
                  label: Text(s.roleBuying),
                  selected: state.role == DealsRoleFilter.buyer,
                  onSelected: (_) =>
                      notifier.setRoleFilter(DealsRoleFilter.buyer),
                ),
                const SizedBox(width: SellOxSpacing.xs),
                ChoiceChip(
                  label: Text(s.roleSelling),
                  selected: state.role == DealsRoleFilter.seller,
                  onSelected: (_) =>
                      notifier.setRoleFilter(DealsRoleFilter.seller),
                ),
                const SizedBox(width: SellOxSpacing.sm),
                FilterChip(
                  label: Text(
                    state.status == DealsInboxStatusFilter.open
                        ? s.statusOpen
                        : s.statusArchived,
                  ),
                  selected: state.status == DealsInboxStatusFilter.archived,
                  onSelected: (arch) => notifier.setStatusFilter(
                    arch
                        ? DealsInboxStatusFilter.archived
                        : DealsInboxStatusFilter.open,
                  ),
                ),
                if (activeMode.wireKey != 'all') ...<Widget>[
                  const SizedBox(width: SellOxSpacing.xs),
                  FilterChip(
                    label: Text(s.filterByMode(modeDef.localizedName(locale))),
                    selected: state.scopedModeKey == activeMode.wireKey,
                    onSelected: (_) => notifier.toggleModeScope(activeMode.wireKey),
                  ),
                ],
                const SizedBox(width: SellOxSpacing.xs),
                ActionChip(
                  key: const ValueKey<String>('deals_ai_approvals_chip'),
                  avatar: Icon(
                    Icons.fact_check_outlined,
                    size: 16,
                    color: ext.primary,
                  ),
                  label: Text(isMl ? 'AI അനുമതികൾ' : 'AI Approvals'),
                  onPressed: () => context.push(RoutePaths.agentActionsInbox),
                ),
              ],
            ),
          ),
          Expanded(
            child: _buildBody(
              state: state,
              notifier: notifier,
              strings: s,
              ext: ext,
              locale: locale,
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildBody({
    required DealsInboxState state,
    required DealsInboxController notifier,
    required DealsStrings strings,
    required SellOxModeThemeExtension ext,
    required Locale locale,
  }) {
    if (state.isLoading && state.items.isEmpty) {
      return const Center(child: SxLoadingMark());
    }

    if (state.errorMessage != null && state.items.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Text(state.errorMessage!, textAlign: TextAlign.center),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton(
                onPressed: notifier.refresh,
                child: Text(strings.retry),
              ),
            ],
          ),
        ),
      );
    }

    if (state.items.isEmpty) {
      final emptyText = switch ((state.status, state.role)) {
        (DealsInboxStatusFilter.archived, _) => strings.emptyArchived,
        (_, DealsRoleFilter.buyer) => strings.emptyBuying,
        (_, DealsRoleFilter.seller) => strings.emptySelling,
        _ => strings.emptyAllTitle,
      };
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Icon(Icons.chat_bubble_outline_rounded, size: 48, color: ext.inkMuted),
              const SizedBox(height: SellOxSpacing.sm),
              Text(emptyText, style: ext.typography.title),
              if (state.role == DealsRoleFilter.all &&
                  state.status == DealsInboxStatusFilter.open) ...<Widget>[
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  strings.emptyAllSubtitle,
                  textAlign: TextAlign.center,
                  style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
                ),
                const SizedBox(height: SellOxSpacing.md),
                FilledButton(
                  onPressed: () => context.go(RoutePaths.explore),
                  child: Text(strings.exploreNearby),
                ),
              ],
            ],
          ),
        ),
      );
    }

    final focusIds = ref.watch(focusDealsProvider);
    final outOfFocusIds = ref.watch(outOfFocusDealsProvider);
    final focusedItems = state.items
        .where((c) => focusIds.contains(c.id))
        .toList(growable: false);
    final outOfFocusItems = state.items
        .where((c) => outOfFocusIds.contains(c.id) && !focusIds.contains(c.id))
        .toList(growable: false);
    final regularItems = state.items
        .where((c) => !focusIds.contains(c.id) && !outOfFocusIds.contains(c.id))
        .toList(growable: false);

    Future<void> handleToggleFocus(ConversationSummary conv) async {
      final added = await ref.read(focusDealsProvider.notifier).toggle(conv.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..clearSnackBars()
        ..showSnackBar(
          SnackBar(
            duration: const Duration(seconds: 2),
            content: Text(
              added
                  ? (strings.isMl
                      ? 'പ്രധാന ഫോക്കസ് ഡീലുകളിലേക്ക് മാറ്റി'
                      : 'Moved to Main Focus Deals')
                  : (strings.isMl
                      ? 'ഫോക്കസ് ഡീലുകളിൽ നിന്ന് നീക്കം ചെയ്തു'
                      : 'Removed from Main Focus Deals'),
            ),
          ),
        );
    }

    Future<void> handleToggleOutOfFocus(ConversationSummary conv) async {
      final movedOut =
          await ref.read(outOfFocusDealsProvider.notifier).toggle(conv.id);
      if (!mounted) return;
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..clearSnackBars()
        ..showSnackBar(
          SnackBar(
            duration: const Duration(seconds: 2),
            content: Text(
              movedOut
                  ? (strings.isMl
                      ? 'ഔട്ട് ഓഫ് ഫോക്കസ് ഡീലുകളിലേക്ക് മാറ്റി'
                      : 'Moved to Out-of-Focus Deals')
                  : (strings.isMl
                      ? 'സാധാരണ ചാറ്റുകളിലേക്ക് തിരികെ മാറ്റി'
                      : 'Restored to All Conversations'),
            ),
          ),
        );
    }

    Widget buildDismissibleTile(
      ConversationSummary conv, {
      required bool isFocused,
      required bool isOutOfFocus,
    }) {
      final willArchive = state.status == DealsInboxStatusFilter.open;
      return Dismissible(
        key: ValueKey<String>(conv.id),
        direction: DismissDirection.endToStart,
        background: Container(
          color: ext.primarySoft,
          alignment: AlignmentDirectional.centerEnd,
          padding: const EdgeInsets.symmetric(horizontal: SellOxSpacing.lg),
          child: Icon(
            willArchive ? Icons.archive_outlined : Icons.unarchive_outlined,
            color: ext.badgeText,
          ),
        ),
        onDismissed: (_) async {
          await notifier.archiveConversation(conv.id, archived: willArchive);
          if (!mounted) return;
          ScaffoldMessenger.of(context)
            ..hideCurrentSnackBar()
            ..clearSnackBars()
            ..showSnackBar(
              SnackBar(
                content: Text(strings.archivedToast),
                action: SnackBarAction(
                  label: strings.undo,
                  onPressed: () => notifier.archiveConversation(
                    conv.id,
                    archived: !willArchive,
                  ),
                ),
              ),
            );
        },
        child: _ConversationTile(
          conversation: conv,
          locale: locale,
          isFocused: isFocused,
          isOutOfFocus: isOutOfFocus,
          onToggleFocus: () => handleToggleFocus(conv),
          onToggleOutOfFocus: () => handleToggleOutOfFocus(conv),
          onTap: () => context.push(RoutePaths.dealThread(conv.id)),
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: notifier.refresh,
      child: ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        controller: _scrollController,
        children: <Widget>[
          _FocusDealsSectionHeader(
            count: focusedItems.length,
            isMl: strings.isMl,
            ext: ext,
          ),
          if (focusedItems.isNotEmpty) ...<Widget>[
            for (var i = 0; i < focusedItems.length; i++) ...<Widget>[
              buildDismissibleTile(
                focusedItems[i],
                isFocused: true,
                isOutOfFocus: false,
              ),
              if (i < focusedItems.length - 1)
                Divider(height: 1, color: ext.borderSubtle),
            ],
            Padding(
              padding: const EdgeInsets.fromLTRB(
                SellOxSpacing.md,
                SellOxSpacing.md,
                SellOxSpacing.md,
                SellOxSpacing.xs,
              ),
              child: Text(
                strings.isMl ? 'എല്ലാ ചാറ്റുകളും' : 'All Conversations',
                style: ext.typography.badge.copyWith(color: ext.inkMuted),
              ),
            ),
          ],
          for (var i = 0; i < regularItems.length; i++) ...<Widget>[
            buildDismissibleTile(
              regularItems[i],
              isFocused: false,
              isOutOfFocus: false,
            ),
            if (i < regularItems.length - 1)
              Divider(height: 1, color: ext.borderSubtle),
          ],
          if (outOfFocusItems.isNotEmpty) ...<Widget>[
            const SizedBox(height: SellOxSpacing.md),
            _OutOfFocusHeader(
              count: outOfFocusItems.length,
              unreadReplies: outOfFocusItems
                  .where((c) => c.unreadCount > 0)
                  .length,
              expanded: _outOfFocusExpanded,
              isMl: strings.isMl,
              ext: ext,
              onTap: () =>
                  setState(() => _outOfFocusExpanded = !_outOfFocusExpanded),
            ),
            if (_outOfFocusExpanded)
              for (var i = 0; i < outOfFocusItems.length; i++) ...<Widget>[
                buildDismissibleTile(
                  outOfFocusItems[i],
                  isFocused: false,
                  isOutOfFocus: true,
                ),
                if (i < outOfFocusItems.length - 1)
                  Divider(height: 1, color: ext.borderSubtle),
              ],
          ],
          if (state.isLoadingMore)
            const Padding(
              padding: EdgeInsets.all(SellOxSpacing.md),
              child: Center(child: SxLoadingMark(size: 40, showGlow: false)),
            ),
        ],
      ),
    );
  }
}

class _AgentActionPendingBanner extends StatelessWidget {
  const _AgentActionPendingBanner({
    required this.label,
    required this.ctaLabel,
    required this.onTap,
  });

  final String label;
  final String ctaLabel;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    return Container(
      width: double.infinity,
      color: SellOxColors.cautionAmberSoftLight,
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.md,
        vertical: SellOxSpacing.sm,
      ),
      child: Row(
        children: <Widget>[
          const Icon(
            Icons.auto_awesome_rounded,
            size: 18,
            color: SellOxColors.cautionAmberTextLight,
          ),
          const SizedBox(width: SellOxSpacing.sm),
          Expanded(
            child: Text(
              label,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.bodySm.copyWith(
                color: SellOxColors.cautionAmberTextLight,
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          TextButton(
            onPressed: onTap,
            style: TextButton.styleFrom(
              minimumSize: const Size(
                SellOxSpacing.touchMin,
                SellOxSpacing.touchMin,
              ),
            ),
            child: Text(ctaLabel),
          ),
        ],
      ),
    );
  }
}

class _FocusDealsSectionHeader extends StatelessWidget {
  const _FocusDealsSectionHeader({
    required this.count,
    required this.isMl,
    required this.ext,
  });

  final int count;
  final bool isMl;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg = isDark
        ? SellOxColors.goldAmberSoftDark
        : SellOxColors.goldAmberSoftLight;
    final fg = isDark
        ? SellOxColors.goldAmberTextDark
        : SellOxColors.goldAmberTextLight;

    return Container(
      margin: const EdgeInsets.fromLTRB(
        SellOxSpacing.md,
        SellOxSpacing.sm,
        SellOxSpacing.md,
        SellOxSpacing.xs,
      ),
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.md,
        vertical: SellOxSpacing.sm,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(
          color: SellOxColors.goldAmberRim.withValues(alpha: 0.45),
        ),
      ),
      child: Row(
        children: <Widget>[
          Icon(Icons.star_rounded, size: 18, color: fg),
          const SizedBox(width: SellOxSpacing.xs),
          Expanded(
            child: Text(
              count > 0
                  ? (isMl
                      ? 'പ്രധാന ഫോക്കസ് ഡീലുകൾ ($count)'
                      : 'Main Focus Deals ($count)')
                  : (isMl
                      ? 'പ്രധാന ഫോക്കസ് ഡീലുകൾ · ⭐ അമർത്തി ഇവിടെ പിൻ ചെയ്യൂ'
                      : 'Main Focus Deals · Tap ☆ on any chat to pin here'),
              style: ext.typography.badge.copyWith(color: fg),
            ),
          ),
        ],
      ),
    );
  }
}

class _OutOfFocusHeader extends StatelessWidget {
  const _OutOfFocusHeader({
    required this.count,
    required this.unreadReplies,
    required this.expanded,
    required this.isMl,
    required this.ext,
    required this.onTap,
  });

  final int count;
  final int unreadReplies;
  final bool expanded;
  final bool isMl;
  final SellOxModeThemeExtension ext;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.fromLTRB(
          SellOxSpacing.md,
          SellOxSpacing.xs,
          SellOxSpacing.md,
          SellOxSpacing.xs,
        ),
        padding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.md,
          vertical: SellOxSpacing.sm,
        ),
        decoration: BoxDecoration(
          color: ext.surfaceMuted,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Row(
          children: <Widget>[
            Icon(
              Icons.visibility_off_outlined,
              size: 18,
              color: ext.inkMuted,
            ),
            const SizedBox(width: SellOxSpacing.xs),
            Expanded(
              child: Text(
                isMl
                    ? 'ഔട്ട് ഓഫ് ഫോക്കസ് ഡീലുകൾ ($count)'
                    : 'Out-of-Focus Deals ($count)',
                style: ext.typography.badge.copyWith(color: ext.inkSecondary),
              ),
            ),
            if (unreadReplies > 0) ...<Widget>[
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: SellOxColors.verifiedGreen,
                  borderRadius: BorderRadius.circular(SellOxRadius.pill),
                ),
                child: Text(
                  '$unreadReplies reply',
                  style: ext.typography.badge.copyWith(
                    color: Colors.white,
                    fontSize: 10,
                  ),
                ),
              ),
              const SizedBox(width: 6),
            ],
            Icon(
              expanded ? Icons.expand_less_rounded : Icons.expand_more_rounded,
              size: 20,
              color: ext.inkMuted,
            ),
          ],
        ),
      ),
    );
  }
}

class _ConversationTile extends StatelessWidget {
  const _ConversationTile({
    required this.conversation,
    required this.locale,
    required this.onTap,
    required this.onToggleFocus,
    required this.onToggleOutOfFocus,
    this.isFocused = false,
    this.isOutOfFocus = false,
  });

  final ConversationSummary conversation;
  final Locale locale;
  final VoidCallback onTap;
  final VoidCallback onToggleFocus;
  final VoidCallback onToggleOutOfFocus;
  final bool isFocused;
  final bool isOutOfFocus;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final listing = conversation.listing;
    final priceText = InrFormatter.formatCompact(
      listing.priceInr,
      locale: locale,
      isGiveaway: listing.listingType == ListingType.giveaway,
      isRent: listing.listingType == ListingType.rent,
    );
    final timeText = conversation.lastMessageAt != null
        ? IstDateFormatter.formatRelative(
            conversation.lastMessageAt!,
            locale: locale,
          )
        : '';

    return InkWell(
      onTap: onTap,
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: 84),
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.md,
            vertical: SellOxSpacing.sm + 2,
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              ClipRRect(
                borderRadius: BorderRadius.circular(10),
                child: SizedBox(
                  width: 56,
                  height: 56,
                  child: listing.thumbUrl != null
                      ? Image.network(listing.thumbUrl!, fit: BoxFit.cover)
                      : ColoredBox(
                          color: ext.primarySoft,
                          child: Icon(Icons.image_outlined, color: ext.badgeText),
                        ),
                ),
              ),
              const SizedBox(width: SellOxSpacing.sm + 4),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: Row(
                            children: <Widget>[
                              Flexible(
                                child: Text(
                                  conversation.counterparty.displayName,
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: ext.typography.title,
                                ),
                              ),
                              if (conversation.counterparty.phoneVerified) ...<Widget>[
                                const SizedBox(width: 4),
                                Icon(
                                  Icons.verified_rounded,
                                  size: 14,
                                  color: ext.primary,
                                ),
                              ],
                            ],
                          ),
                        ),
                        if (timeText.isNotEmpty)
                          Text(
                            timeText,
                            style: ext.typography.caption.copyWith(
                              color: ext.inkMuted,
                            ),
                          ),
                        const SizedBox(width: 4),
                        InkWell(
                          key: ValueKey<String>(
                            'deal_out_of_focus_toggle_${conversation.id}',
                          ),
                          borderRadius: BorderRadius.circular(20),
                          onTap: onToggleOutOfFocus,
                          child: Padding(
                            padding: const EdgeInsets.all(4),
                            child: Icon(
                              isOutOfFocus
                                  ? Icons.visibility_off_rounded
                                  : Icons.visibility_off_outlined,
                              size: 18,
                              color: isOutOfFocus
                                  ? ext.primary
                                  : ext.inkMuted.withValues(alpha: 0.7),
                            ),
                          ),
                        ),
                        InkWell(
                          key: ValueKey<String>(
                            'deal_focus_toggle_${conversation.id}',
                          ),
                          borderRadius: BorderRadius.circular(20),
                          onTap: onToggleFocus,
                          child: Padding(
                            padding: const EdgeInsets.all(4),
                            child: Icon(
                              isFocused
                                  ? Icons.star_rounded
                                  : Icons.star_outline_rounded,
                              size: 20,
                              color: isFocused
                                  ? SellOxColors.goldAmber
                                  : ext.inkMuted,
                            ),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 2),
                    Text(
                      '${listing.title} · $priceText',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: ext.typography.bodySm.copyWith(
                        color: ext.inkSecondary,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                    const SizedBox(height: 4),
                    Row(
                      children: <Widget>[
                        Expanded(
                          child: Text(
                            conversation.lastMessagePreview ?? '—',
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: ext.typography.bodySm.copyWith(
                              color: conversation.unreadCount > 0
                                  ? ext.inkPrimary
                                  : ext.inkMuted,
                              fontWeight: conversation.unreadCount > 0
                                  ? FontWeight.w600
                                  : FontWeight.w400,
                            ),
                          ),
                        ),
                        if (conversation.unreadCount > 0) ...<Widget>[
                          const SizedBox(width: SellOxSpacing.xs),
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 7,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: ext.ctaBg,
                              borderRadius: BorderRadius.circular(12),
                            ),
                            child: Text(
                              '${conversation.unreadCount}',
                              style: ext.typography.badge.copyWith(
                                color: ext.onPrimary,
                                fontFeatures: const <FontFeature>[
                                  FontFeature.tabularFigures(),
                                ],
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
