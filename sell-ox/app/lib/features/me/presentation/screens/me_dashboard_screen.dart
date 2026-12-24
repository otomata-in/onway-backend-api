import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/features/me/application/me_controller.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:sellox/features/me/me_p3_exports.dart';
import 'package:sellox/features/me/presentation/me_strings.dart';

/// `/me` Profile Hub screen (`P1-APP-17`, `09 §5`).
///
/// Renders a guest CTA teaser when unauthenticated, or full identity card,
/// verification badges, listing quota meter, trust stats, AI connection status
/// pill, and Malayalam-safe 2-column quick-grid shortcuts when authenticated.
class MeDashboardScreen extends ConsumerWidget {
  const MeDashboardScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = MeStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final authState = ref.watch(authStateProvider);
    final dashboardAsync = ref.watch(meDashboardProvider);
    final activeWindow = ref.watch(sellerAnalyticsWindowProvider);
    final funnelAsync = authState.isAuthenticated
        ? ref.watch(sellerFunnelAnalyticsProvider)
        : null;
    final referralsSummary = authState.isAuthenticated
        ? ref.watch(meReferralsProvider).valueOrNull
        : null;
    final fallbackStats =
        dashboardAsync.valueOrNull?.stats ??
        const SellerFunnelAnalyticsData(
          window: SellerAnalyticsWindow.w30d,
          views: 0,
          saves: 0,
          chats: 0,
          offers: 0,
          deals: 0,
        );
    final funnelData = funnelAsync?.valueOrNull ??
        (fallbackStats is SellerFunnelAnalyticsData
            ? fallbackStats
            : SellerFunnelAnalyticsData(
                window: activeWindow,
                views: dashboardAsync.valueOrNull?.stats.totalViews ?? 0,
                saves: dashboardAsync.valueOrNull?.stats.totalSaves ?? 0,
                chats: dashboardAsync.valueOrNull?.stats.totalChats ?? 0,
                offers: 0,
                deals: dashboardAsync.valueOrNull?.stats.soldCount ?? 0,
              ));

    return Scaffold(
      appBar: SxModeSwitcherBar(
        unreadNotificationsCount:
            dashboardAsync.valueOrNull?.unread.unreadNotifications ?? 0,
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
      ),
      body: authState.isAuthenticated
          ? _AuthenticatedMeBody(
              dashboardAsync: dashboardAsync,
              fallbackUser: authState.userOrNull!,
              referralSummary: referralsSummary,
              funnelAnalytics: funnelData,
              onFunnelWindowChanged: (next) =>
                  ref.read(sellerAnalyticsWindowProvider.notifier).state = next,
              s: s,
              ext: ext,
              locale: locale,
              onRefresh: () async {
                ref.invalidate(meReferralsProvider);
                await ref.read(meDashboardProvider.notifier).refresh();
              },
              onEditName: (name) => ref
                  .read(meDashboardProvider.notifier)
                  .updateDisplayName(name),
            )
          : _GuestMeBody(s: s, ext: ext),
    );
  }
}

class _GuestMeBody extends StatelessWidget {
  const _GuestMeBody({
    required this.s,
    required this.ext,
  });

  final MeStrings s;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      children: <Widget>[
        Card(
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.xl),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    color: ext.primarySoft,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.person_outline_rounded,
                    size: 30,
                    color: ext.primary,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  s.guestTitle,
                  style: ext.typography.h1,
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  s.guestSubtitle,
                  style: ext.typography.body.copyWith(color: ext.inkSecondary),
                ),
                const SizedBox(height: SellOxSpacing.lg),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: () => context.push(
                      RoutePaths.loginWithFrom(RoutePaths.me),
                    ),
                    icon: const Icon(Icons.login_rounded),
                    label: Text(s.signInCta),
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: SellOxSpacing.md),
        _QuickGridTile(
          icon: Icons.settings_outlined,
          label: s.tileSettings,
          ext: ext,
          onTap: () => context.push(RoutePaths.meSettings),
        ),
      ],
    );
  }
}

class _AuthenticatedMeBody extends ConsumerWidget {
  const _AuthenticatedMeBody({
    required this.dashboardAsync,
    required this.fallbackUser,
    required this.referralSummary,
    required this.funnelAnalytics,
    required this.onFunnelWindowChanged,
    required this.s,
    required this.ext,
    required this.locale,
    required this.onRefresh,
    required this.onEditName,
  });

  final AsyncValue<MeDashboardState> dashboardAsync;
  final AuthUserSummary fallbackUser;
  final MeReferralSummary? referralSummary;
  final SellerFunnelAnalyticsData funnelAnalytics;
  final ValueChanged<SellerAnalyticsWindow> onFunnelWindowChanged;
  final MeStrings s;
  final SellOxModeThemeExtension ext;
  final Locale locale;
  final Future<void> Function() onRefresh;
  final Future<AuthUserSummary> Function(String) onEditName;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final data = dashboardAsync.valueOrNull ??
        MeDashboardState(profile: fallbackUser);
    final user = data.profile ?? fallbackUser;
    final stats = data.stats;
    final mcp = data.mcpStatus;
    final unread = data.unread;
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final activeUsed = stats.activeCount > 0
        ? stats.activeCount
        : user.quotas.activeListingsUsed;
    final activeLimit = user.quotas.activeListingsLimit > 0
        ? user.quotas.activeListingsLimit
        : (user.isProSeller ? 200 : 20);
    final ratio = (activeUsed / activeLimit).clamp(0.0, 1.0);
    final isQuotaFull = activeUsed >= activeLimit;
    final isQuotaHigh = ratio >= 0.9;

    final quotaColor = isQuotaFull
        ? SellOxColors.dangerRed
        : (isQuotaHigh ? SellOxColors.cautionAmber : ext.primary);
    final quotaIcon = isQuotaFull
        ? Icons.error_outline_rounded
        : (isQuotaHigh
            ? Icons.warning_amber_rounded
            : Icons.inventory_2_outlined);

    return RefreshIndicator(
      onRefresh: onRefresh,
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: <Widget>[
          if (data.isOffline)
            SliverToBoxAdapter(
              child: SxOfflineBanner(
                isOffline: true,
                cachedAt: data.cachedAt,
                onRetry: onRefresh,
              ),
            ),
          SliverPadding(
            padding: const EdgeInsets.all(SellOxSpacing.lg),
            sliver: SliverList.list(
              children: <Widget>[
                // Identity card
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(SellOxSpacing.lg),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Row(
                          children: <Widget>[
                            CircleAvatar(
                              radius: 30,
                              backgroundColor: ext.primarySoft,
                              backgroundImage: (user.avatarUrl != null &&
                                      user.avatarUrl!.isNotEmpty)
                                  ? NetworkImage(user.avatarUrl!)
                                  : null,
                              child: (user.avatarUrl == null ||
                                      user.avatarUrl!.isEmpty)
                                  ? Text(
                                      user.displayName.isNotEmpty
                                          ? user.displayName
                                              .substring(0, 1)
                                              .toUpperCase()
                                          : 'S',
                                      style: ext.typography.h1
                                          .copyWith(color: ext.primary),
                                    )
                                  : null,
                            ),
                            const SizedBox(width: SellOxSpacing.md),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: <Widget>[
                                  Text(
                                    user.displayName,
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis,
                                    style: ext.typography.h2,
                                  ),
                                  if (user.phoneMasked != null &&
                                      user.phoneMasked!.isNotEmpty)
                                    Text(
                                      user.phoneMasked!,
                                      style: ext.typography.bodySm.copyWith(
                                        color: ext.inkSecondary,
                                        fontFeatures: const <FontFeature>[
                                          FontFeature.tabularFigures(),
                                        ],
                                      ),
                                    ),
                                ],
                              ),
                            ),
                            TextButton.icon(
                              onPressed: () =>
                                  _showEditProfileSheet(context, user),
                              icon: const Icon(Icons.edit_outlined, size: 18),
                              label: Text(s.editProfile),
                              style: TextButton.styleFrom(
                                minimumSize: const Size(
                                  SellOxSpacing.touchMin,
                                  SellOxSpacing.touchMin,
                                ),
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: SellOxSpacing.md),
                        Wrap(
                          spacing: SellOxSpacing.sm,
                          runSpacing: SellOxSpacing.xs,
                          children: <Widget>[
                            _TrustChip(
                              label: s.phoneVerified,
                              verified: user.phoneVerified,
                              icon: Icons.phone_android_rounded,
                              ext: ext,
                              isDark: isDark,
                              onTap: () =>
                                  context.push(RoutePaths.meVerification),
                            ),
                            _TrustChip(
                              label: s.emailVerified,
                              verified: user.emailVerified,
                              icon: Icons.mail_outline_rounded,
                              ext: ext,
                              isDark: isDark,
                              onTap: () =>
                                  context.push(RoutePaths.meVerification),
                            ),
                            if (user.govtIdVerified)
                              _TrustChip(
                                label: s.idVerified,
                                verified: true,
                                icon: Icons.verified_user_rounded,
                                ext: ext,
                                isDark: isDark,
                                onTap: () =>
                                    context.push(RoutePaths.meVerification),
                              ),
                            if (user.isProSeller)
                              _ProChip(
                                label: s.proBadge,
                                ext: ext,
                                isDark: isDark,
                              ),
                          ],
                        ),
                        if (user.id.isNotEmpty) ...<Widget>[
                          const SizedBox(height: SellOxSpacing.sm),
                          TextButton.icon(
                            onPressed: () => context.push(
                              RoutePaths.sellerProfile(user.id),
                            ),
                            icon: const Icon(Icons.visibility_outlined, size: 18),
                            label: Text(s.viewPublicProfile),
                            style: TextButton.styleFrom(
                              padding: EdgeInsets.zero,
                              minimumSize: const Size(
                                SellOxSpacing.touchMin,
                                SellOxSpacing.touchMin,
                              ),
                            ),
                          ),
                        ],
                      ],
                    ),
                  ),
                ),

                if (!user.phoneVerified) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  _VerifyPhoneBanner(
                    message: s.verifyPhoneNudge,
                    ext: ext,
                    isDark: isDark,
                    onTap: () => context.push(RoutePaths.meVerification),
                  ),
                ],

                const SizedBox(height: SellOxSpacing.md),

                // Quota meter card
                Card(
                  child: InkWell(
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    onTap: () => context.push(RoutePaths.meListings),
                    child: Padding(
                      padding: const EdgeInsets.all(SellOxSpacing.lg),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Row(
                            children: <Widget>[
                              Icon(quotaIcon, size: 18, color: quotaColor),
                              const SizedBox(width: SellOxSpacing.sm),
                              Expanded(
                                child: Text(
                                  s.quotaLabel(activeUsed, activeLimit),
                                  style: ext.typography.bodySm.copyWith(
                                    color: isQuotaFull
                                        ? quotaColor
                                        : ext.inkPrimary,
                                    fontWeight: FontWeight.w600,
                                    fontFeatures: const <FontFeature>[
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: SellOxSpacing.sm),
                          ClipRRect(
                            borderRadius: BorderRadius.circular(SellOxRadius.pill),
                            child: LinearProgressIndicator(
                              value: ratio,
                              minHeight: 8,
                              backgroundColor: ext.surfaceMuted,
                              valueColor:
                                  AlwaysStoppedAnimation<Color>(quotaColor),
                            ),
                          ),
                          if (isQuotaFull) ...<Widget>[
                            const SizedBox(height: SellOxSpacing.xs),
                            Text(
                              s.quotaFull,
                              style: ext.typography.caption.copyWith(
                                color: SellOxColors.dangerRed,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: SellOxSpacing.md),

                // Prominent "Refer & Unlock Free Ad Boosts" banner card right below Quota meter card
                _ReferralHeroBannerCard(
                  monthlyLimit: referralSummary?.monthlyAdsLimit ??
                      (user.quotas.monthlyListingsLimit > 0
                          ? user.quotas.monthlyListingsLimit
                          : activeLimit),
                  boostCreditsAvailable: referralSummary
                          ?.boostCreditsAvailable ??
                      user.quotas.referralBoostCreditsAvailable,
                  s: s,
                  ext: ext,
                  isDark: isDark,
                  onTap: () => context.push(RoutePaths.meReferrals),
                ),

                const SizedBox(height: SellOxSpacing.md),

                // Trust & activity stats row (4 compact tiles)
                IntrinsicHeight(
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: <Widget>[
                      Expanded(
                        child: _StatTile(
                          label: s.statActive,
                          value: '$activeUsed',
                          ext: ext,
                        ),
                      ),
                      const SizedBox(width: SellOxSpacing.sm),
                      Expanded(
                        child: _StatTile(
                          label: s.statSold,
                          value: '${stats.soldCount}',
                          ext: ext,
                        ),
                      ),
                      const SizedBox(width: SellOxSpacing.sm),
                      Expanded(
                        child: _StatTile(
                          label: s.statRating,
                          value: stats.ratingAvg != null
                              ? '${stats.ratingAvg!.toStringAsFixed(1)}★'
                              : '—',
                          ext: ext,
                        ),
                      ),
                      const SizedBox(width: SellOxSpacing.sm),
                      Expanded(
                        child: _StatTile(
                          label: s.statAvgReply,
                          value: stats.avgResponseTimeMinutes != null
                              ? '${stats.avgResponseTimeMinutes}m'
                              : '—',
                          ext: ext,
                        ),
                      ),
                    ],
                  ),
                ),

                const SizedBox(height: SellOxSpacing.md),

                // Seller 7d / 30d / 90d funnel analytics card (P3-APP-02)
                SxSellerFunnelAnalyticsCard(
                  analytics: funnelAnalytics,
                  onWindowChanged: onFunnelWindowChanged,
                  locale: locale,
                ),

                const SizedBox(height: SellOxSpacing.md),

                // AI connection status pill
                Card(
                  color: ext.primarySoft,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    onTap: () => context.push(RoutePaths.meAi),
                    child: Padding(
                      padding: const EdgeInsets.all(SellOxSpacing.lg),
                      child: Row(
                        children: <Widget>[
                          Icon(
                            mcp.isConnected
                                ? Icons.auto_awesome_rounded
                                : Icons.hub_outlined,
                            color: ext.primary,
                          ),
                          const SizedBox(width: SellOxSpacing.md),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: <Widget>[
                                Text(
                                  mcp.isConnected
                                      ? s.mcpConnected(
                                          mcp.activePatCount,
                                          mcp.dailyUsed,
                                          mcp.dailyLimit,
                                        )
                                      : s.mcpDisconnected,
                                  style: ext.typography.bodySm.copyWith(
                                    color: ext.badgeText,
                                    fontWeight: FontWeight.w600,
                                    fontFeatures: const <FontFeature>[
                                      FontFeature.tabularFigures(),
                                    ],
                                  ),
                                ),
                                if (mcp.pendingAgentActions > 0 ||
                                    unread.pendingAgentActions > 0) ...<Widget>[
                                  const SizedBox(height: SellOxSpacing.xs),
                                  Text(
                                    s.pendingActions(
                                      mcp.pendingAgentActions > 0
                                          ? mcp.pendingAgentActions
                                          : unread.pendingAgentActions,
                                    ),
                                    style: ext.typography.caption.copyWith(
                                      color: isDark
                                          ? SellOxColors.cautionAmberTextDark
                                          : SellOxColors.cautionAmberTextLight,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                          Icon(
                            Icons.chevron_right_rounded,
                            color: ext.badgeText,
                          ),
                        ],
                      ),
                    ),
                  ),
                ),

                const SizedBox(height: SellOxSpacing.lg),

                // 2-column quick-grid using IntrinsicHeight rows for Malayalam safety
                _QuickGridRow(
                  left: _QuickGridTile(
                    icon: Icons.inventory_2_outlined,
                    label: s.tileListings,
                    badge: '$activeUsed/$activeLimit',
                    ext: ext,
                    onTap: () => context.push(RoutePaths.meListings),
                  ),
                  right: _QuickGridTile(
                    icon: Icons.favorite_border_rounded,
                    label: s.tileSaved,
                    badge: unread.savedCount > 0 ? '${unread.savedCount}' : null,
                    ext: ext,
                    onTap: () => context.push(RoutePaths.meSaved),
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                _QuickGridRow(
                  left: _QuickGridTile(
                    icon: Icons.notifications_active_outlined,
                    label: s.tileAlerts,
                    badge: unread.savedSearchesCount > 0
                        ? '${unread.savedSearchesCount}'
                        : null,
                    ext: ext,
                    onTap: () => context.push(RoutePaths.meAlerts),
                  ),
                  right: _QuickGridTile(
                    icon: Icons.auto_awesome_outlined,
                    label: s.tileAi,
                    badge: mcp.activePatCount > 0
                        ? '${mcp.activePatCount}'
                        : null,
                    ext: ext,
                    onTap: () => context.push(RoutePaths.meAi),
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                _QuickGridRow(
                  left: _QuickGridTile(
                    icon: Icons.verified_user_outlined,
                    label: s.tileVerification,
                    ext: ext,
                    onTap: () => context.push(RoutePaths.meVerification),
                  ),
                  right: _QuickGridTile(
                    icon: Icons.notifications_outlined,
                    label: s.tileNotifications,
                    badge: unread.unreadNotifications > 0
                        ? '${unread.unreadNotifications}'
                        : null,
                    ext: ext,
                    onTap: () => context.push(RoutePaths.notifications),
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                _QuickGridRow(
                  left: _QuickGridTile(
                    tileKey: const ValueKey<String>('me_tile_assistant'),
                    icon: Icons.assistant_outlined,
                    label: s.isMl ? 'AI സഹായി' : 'AI Assistant',
                    ext: ext,
                    onTap: () async {
                      final ok = await ByoAiGate.ensureConfigured(
                        context,
                        ref,
                        featureName: 'Ask AI',
                      );
                      if (ok && context.mounted) {
                        await context.push(RoutePaths.assistant);
                      }
                    },
                  ),
                  right: _QuickGridTile(
                    tileKey: const ValueKey<String>('me_tile_agent_approvals'),
                    icon: Icons.fact_check_outlined,
                    label: s.isMl
                        ? 'AI അനുമതികൾ'
                        : 'Agent Action Approvals',
                    badge: (mcp.pendingAgentActions > 0
                                ? mcp.pendingAgentActions
                                : unread.pendingAgentActions) >
                            0
                        ? '${mcp.pendingAgentActions > 0 ? mcp.pendingAgentActions : unread.pendingAgentActions}'
                        : null,
                    ext: ext,
                    onTap: () => context.push(RoutePaths.agentActionsInbox),
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                _QuickGridTile(
                  icon: Icons.settings_outlined,
                  label: s.tileSettings,
                  ext: ext,
                  onTap: () => context.push(RoutePaths.meSettings),
                ),
                const SizedBox(height: SellOxSpacing.xxl),
              ],
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _showEditProfileSheet(
    BuildContext context,
    AuthUserSummary user,
  ) async {
    final controller = TextEditingController(text: user.displayName);
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (sheetCtx) {
        return Padding(
          padding: EdgeInsets.only(
            left: SellOxSpacing.lg,
            right: SellOxSpacing.lg,
            top: SellOxSpacing.lg,
            bottom: MediaQuery.viewInsetsOf(sheetCtx).bottom + SellOxSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(s.editProfileTitle, style: ext.typography.h2),
              const SizedBox(height: SellOxSpacing.md),
              TextField(
                controller: controller,
                maxLength: 60,
                decoration: InputDecoration(
                  labelText: s.displayNameLabel,
                  border: const OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
              Row(
                mainAxisAlignment: MainAxisAlignment.end,
                children: <Widget>[
                  TextButton(
                    onPressed: () => Navigator.of(sheetCtx).pop(),
                    child: Text(s.cancel),
                  ),
                  const SizedBox(width: SellOxSpacing.sm),
                  FilledButton(
                    onPressed: () async {
                      final trimmed = controller.text.trim();
                      if (trimmed.length < 2) {
                        return;
                      }
                      await onEditName(trimmed);
                      if (sheetCtx.mounted) {
                        Navigator.of(sheetCtx).pop();
                      }
                    },
                    child: Text(s.save),
                  ),
                ],
              ),
            ],
          ),
        );
      },
    );
    controller.dispose();
  }
}

class _TrustChip extends StatelessWidget {
  const _TrustChip({
    required this.label,
    required this.verified,
    required this.icon,
    required this.ext,
    required this.isDark,
    required this.onTap,
  });

  final String label;
  final bool verified;
  final IconData icon;
  final SellOxModeThemeExtension ext;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final bg = verified
        ? (isDark
            ? SellOxColors.verifiedGreenSoftDark
            : SellOxColors.verifiedGreenSoftLight)
        : ext.surfaceMuted;
    final fg = verified
        ? (isDark
            ? SellOxColors.verifiedGreenTextDark
            : SellOxColors.verifiedGreenTextLight)
        : ext.inkSecondary;

    return InkWell(
      borderRadius: BorderRadius.circular(SellOxRadius.pill),
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.md,
          vertical: SellOxSpacing.xs,
        ),
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(SellOxRadius.pill),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Icon(
              verified ? Icons.check_circle_rounded : icon,
              size: 14,
              color: fg,
            ),
            const SizedBox(width: SellOxSpacing.xs),
            Text(
              label,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.caption.copyWith(
                color: fg,
                fontWeight: FontWeight.w600,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ProChip extends StatelessWidget {
  const _ProChip({
    required this.label,
    required this.ext,
    required this.isDark,
  });

  final String label;
  final SellOxModeThemeExtension ext;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.md,
        vertical: SellOxSpacing.xs,
      ),
      decoration: BoxDecoration(
        color: isDark
            ? SellOxColors.goldAmberSoftDark
            : SellOxColors.goldAmberSoftLight,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Icon(
            Icons.workspace_premium_rounded,
            size: 14,
            color: isDark
                ? SellOxColors.goldAmberTextDark
                : SellOxColors.goldAmberTextLight,
          ),
          const SizedBox(width: SellOxSpacing.xs),
          Text(
            label,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.caption.copyWith(
              color: isDark
                  ? SellOxColors.goldAmberTextDark
                  : SellOxColors.goldAmberTextLight,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}

class _VerifyPhoneBanner extends StatelessWidget {
  const _VerifyPhoneBanner({
    required this.message,
    required this.ext,
    required this.isDark,
    required this.onTap,
  });

  final String message;
  final SellOxModeThemeExtension ext;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? SellOxColors.cautionAmberSoftDark
        : SellOxColors.cautionAmberSoftLight;
    final fg = isDark
        ? SellOxColors.cautionAmberTextDark
        : SellOxColors.cautionAmberTextLight;

    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(SellOxRadius.md),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          child: Row(
            children: <Widget>[
              Icon(Icons.warning_amber_rounded, color: fg),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Text(
                  message,
                  style: ext.typography.bodySm.copyWith(
                    color: fg,
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: fg),
            ],
          ),
        ),
      ),
    );
  }
}

class _StatTile extends StatelessWidget {
  const _StatTile({
    required this.label,
    required this.value,
    required this.ext,
  });

  final String label;
  final String value;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: EdgeInsets.zero,
      child: Padding(
        padding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.sm,
          vertical: SellOxSpacing.md,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: <Widget>[
            Text(
              value,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: ext.typography.h2.copyWith(
                fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
              ),
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              label,
              textAlign: TextAlign.center,
              maxLines: 2,
              overflow: TextOverflow.ellipsis,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.caption.copyWith(color: ext.inkSecondary),
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickGridRow extends StatelessWidget {
  const _QuickGridRow({
    required this.left,
    required this.right,
  });

  final Widget left;
  final Widget right;

  @override
  Widget build(BuildContext context) {
    return IntrinsicHeight(
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Expanded(child: left),
          const SizedBox(width: SellOxSpacing.sm),
          Expanded(child: right),
        ],
      ),
    );
  }
}

class _ReferralHeroBannerCard extends StatelessWidget {
  const _ReferralHeroBannerCard({
    required this.monthlyLimit,
    required this.boostCreditsAvailable,
    required this.s,
    required this.ext,
    required this.isDark,
    required this.onTap,
  });

  final int monthlyLimit;
  final int boostCreditsAvailable;
  final MeStrings s;
  final SellOxModeThemeExtension ext;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final amberSoft = isDark
        ? SellOxColors.goldAmberSoftDark
        : SellOxColors.goldAmberSoftLight;
    final amberText = isDark
        ? SellOxColors.goldAmberTextDark
        : SellOxColors.goldAmberTextLight;

    return Card(
      key: const ValueKey<String>('me_referral_hero_banner'),
      color: amberSoft,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        side: BorderSide(
          color: SellOxColors.goldAmberRim.withValues(alpha: 0.55),
        ),
      ),
      child: InkWell(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Row(
            children: <Widget>[
              Container(
                width: 44,
                height: 44,
                decoration: BoxDecoration(
                  color: SellOxColors.goldAmber.withValues(alpha: 0.2),
                  borderRadius: BorderRadius.circular(SellOxRadius.sm),
                ),
                child: Icon(
                  Icons.card_giftcard_rounded,
                  color: amberText,
                ),
              ),
              const SizedBox(width: SellOxSpacing.md),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      s.referralBannerTitle,
                      style: ext.typography.title.copyWith(color: amberText),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      s.referralBannerSubtitle(
                        monthlyLimit,
                        boostCreditsAvailable,
                      ),
                      style: ext.typography.caption.copyWith(
                        color: amberText,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ],
                ),
              ),
              Icon(Icons.chevron_right_rounded, color: amberText),
            ],
          ),
        ),
      ),
    );
  }
}

class _QuickGridTile extends StatelessWidget {
  const _QuickGridTile({
    this.tileKey,
    required this.icon,
    required this.label,
    required this.ext,
    required this.onTap,
    this.badge,
  });

  final Key? tileKey;
  final IconData icon;
  final String label;
  final String? badge;
  final SellOxModeThemeExtension ext;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Card(
      key: tileKey,
      margin: EdgeInsets.zero,
      child: InkWell(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        onTap: onTap,
        child: ConstrainedBox(
          constraints: const BoxConstraints(minHeight: 84),
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.md),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: <Widget>[
                Row(
                  children: <Widget>[
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        color: ext.primarySoft,
                        borderRadius: BorderRadius.circular(SellOxRadius.sm),
                      ),
                      child: Icon(icon, size: 20, color: ext.primary),
                    ),
                    const Spacer(),
                    if (badge != null && badge!.isNotEmpty)
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: SellOxSpacing.sm,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: ext.surfaceMuted,
                          borderRadius: BorderRadius.circular(SellOxRadius.pill),
                        ),
                        child: Text(
                          badge!,
                          style: ext.typography.caption.copyWith(
                            color: ext.inkPrimary,
                            fontWeight: FontWeight.w700,
                            fontFeatures: const <FontFeature>[
                              FontFeature.tabularFigures(),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  label,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.title,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
