import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_bottom_nav.dart';
import 'package:sellox/features/auth/presentation/screens/login_screen.dart';
import 'package:sellox/features/auth/presentation/screens/otp_verify_screen.dart';
import 'package:sellox/features/auth/presentation/screens/splash_screen.dart';
import 'package:sellox/features/auth/presentation/screens/system_gate_screens.dart';
import 'package:sellox/features/onboarding/application/onboarding_controller.dart';
import 'package:sellox/features/onboarding/presentation/screens/onboarding_screen.dart';

final GlobalKey<NavigatorState> rootNavigatorKey =
    GlobalKey<NavigatorState>(debugLabel: 'sellox_root_nav');

/// Bridges Riverpod auth, bootstrap, and onboarding state changes to
/// `GoRouter.refreshListenable` without recreating the router instance.
class _RouterRefreshNotifier extends ChangeNotifier {
  _RouterRefreshNotifier(Ref ref) {
    ref.listen<AuthState>(authStateProvider, (_, __) => notifyListeners());
    ref.listen<AsyncValue<BootstrapConfig>>(
      bootstrapProvider,
      (_, __) => notifyListeners(),
    );
    ref.listen<bool>(onboardingCompletedProvider, (_, __) => notifyListeners());
  }
}

/// Pure, directly testable redirect guard matching `07 §4.3`.
String? evaluateAppRedirect({
  required bool forceUpdate,
  required AuthState auth,
  required bool onboardingCompleted,
  required String? pendingDeepLink,
  required String matchedLocation,
  required Uri uri,
  VoidCallback? onConsumePendingDeepLink,
}) {
  // 1. Force Update Gate (GET /v1/meta/version)
  if (forceUpdate && matchedLocation != RoutePaths.forceUpdate) {
    return RoutePaths.forceUpdate;
  }

  // 2. Cold-start bootstrap restore
  if (auth is AuthRestoring) {
    return matchedLocation == RoutePaths.splash ? null : RoutePaths.splash;
  }

  // 3. Suspended Account Lock
  if (auth is AuthSuspended && matchedLocation != RoutePaths.suspended) {
    return RoutePaths.suspended;
  }

  // 4. Leaving /splash once bootstrap & auth resolve
  if (matchedLocation == RoutePaths.splash) {
    if (!onboardingCompleted) {
      return RoutePaths.onboarding;
    }
    if (pendingDeepLink != null && pendingDeepLink.isNotEmpty) {
      onConsumePendingDeepLink?.call();
      return pendingDeepLink;
    }
    return RoutePaths.explore;
  }

  // 5. Protected Routes -> /login?from=...
  final isAuthed = auth is AuthAuthenticated;
  if (!isAuthed && RoutePaths.isProtected(matchedLocation)) {
    final safeFrom = Uri.encodeQueryComponent(uri.toString());
    return '${RoutePaths.login}?from=$safeFrom';
  }

  // 6. Authenticated user without verified phone entering /sell
  if (isAuthed &&
      matchedLocation.startsWith(RoutePaths.sell) &&
      !auth.user.hasVerifiedPhone) {
    final safeFrom = Uri.encodeQueryComponent(uri.toString());
    return '${RoutePaths.meVerification}?requiredFor=sell&from=$safeFrom';
  }

  // 7. Authenticated user leaving /login -> sanitized internal `from`
  if (isAuthed && matchedLocation == RoutePaths.login) {
    final rawFrom = uri.queryParameters['from'];
    return DeepLinkNormalizer.sanitizeInternalRedirect(rawFrom) ??
        RoutePaths.explore;
  }

  return null;
}

/// Phase 0 application `GoRouter` provider (`00 §12`, `07 §4`).
final appRouterProvider = Provider<GoRouter>((ref) {
  final refreshNotifier = _RouterRefreshNotifier(ref);
  ref.onDispose(refreshNotifier.dispose);

  final router = GoRouter(
    navigatorKey: rootNavigatorKey,
    initialLocation: RoutePaths.splash,
    refreshListenable: refreshNotifier,
    redirect: (BuildContext context, GoRouterState state) {
      final boot = ref.read(bootstrapProvider);
      final auth = ref.read(authStateProvider);
      final onboarded = ref.read(onboardingCompletedProvider);
      final pendingDeepLink = ref.read(pendingDeepLinkProvider);

      return evaluateAppRedirect(
        forceUpdate: boot.valueOrNull?.forceUpdate == true,
        auth: auth,
        onboardingCompleted: onboarded,
        pendingDeepLink: pendingDeepLink,
        matchedLocation: state.matchedLocation,
        uri: state.uri,
        onConsumePendingDeepLink: () {
          ref.read(pendingDeepLinkProvider.notifier).clear();
        },
      );
    },
    routes: <RouteBase>[
      // -----------------------------------------------------------------------
      // Bootstrap & System Gates
      // -----------------------------------------------------------------------
      GoRoute(
        path: RoutePaths.splash,
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: RoutePaths.onboarding,
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: RoutePaths.forceUpdate,
        builder: (context, state) => const ForceUpdateScreen(),
      ),
      GoRoute(
        path: RoutePaths.suspended,
        builder: (context, state) => const SuspendedAccountScreen(),
      ),

      // -----------------------------------------------------------------------
      // Auth Routes
      // -----------------------------------------------------------------------
      GoRoute(
        path: RoutePaths.login,
        builder: (context, state) => LoginScreen(
          fromRoute: state.uri.queryParameters['from'],
        ),
      ),
      GoRoute(
        path: RoutePaths.loginOtp,
        builder: (context, state) {
          final qp = state.uri.queryParameters;
          return OtpVerifyScreen(
            challengeId: qp['challengeId'] ?? '',
            maskedPhone: qp['maskedPhone'] ?? '',
            fromRoute: qp['from'],
            purpose: qp['purpose'] ?? 'LOGIN',
            initialResendAfterSec:
                int.tryParse(qp['resendAfterSec'] ?? '') ?? 60,
            expiresAtIso: qp['expiresAt'],
          );
        },
      ),

      // -----------------------------------------------------------------------
      // Canonical Redirect Aliases (07 §4.2)
      // -----------------------------------------------------------------------
      GoRoute(
        path: '/auth/login',
        redirect: (_, state) {
          final from = state.uri.queryParameters['from'];
          return RoutePaths.loginWithFrom(from);
        },
      ),
      GoRoute(
        path: '/auth/otp',
        redirect: (_, state) {
          final uri = Uri(
            path: RoutePaths.loginOtp,
            queryParameters: state.uri.queryParameters.isEmpty
                ? null
                : state.uri.queryParameters,
          );
          return uri.toString();
        },
      ),
      GoRoute(
        path: '/deals/agent-actions',
        redirect: (_, __) => RoutePaths.agentActionsInbox,
      ),
      GoRoute(
        path: '/me/notifications',
        redirect: (_, __) => RoutePaths.notifications,
      ),
      GoRoute(
        path: '/me/connect-ai',
        redirect: (_, __) => RoutePaths.meAi,
      ),

      // -----------------------------------------------------------------------
      // 5-Tab StatefulShellRoute (00 §12, 07 §4.1)
      // -----------------------------------------------------------------------
      StatefulShellRoute.indexedStack(
        builder: (context, state, navigationShell) {
          return _SellOxShellScaffold(navigationShell: navigationShell);
        },
        branches: <StatefulShellBranch>[
          StatefulShellBranch(
            routes: <RouteBase>[
              GoRoute(
                path: RoutePaths.explore,
                builder: (context, state) => const _Phase0TabPlaceholder(
                  routeLabel: '/explore',
                  titleKey: 'explore',
                  icon: Icons.map_rounded,
                  showModeTopBar: true,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: <RouteBase>[
              GoRoute(
                path: RoutePaths.browse,
                builder: (context, state) => const _Phase0TabPlaceholder(
                  routeLabel: '/browse',
                  titleKey: 'browse',
                  icon: Icons.view_agenda_rounded,
                  showModeTopBar: true,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: <RouteBase>[
              // Lightweight fallback; bottom nav intercepts index 2 (`07 §4.1`).
              GoRoute(
                path: '/sell-tab',
                redirect: (_, __) => RoutePaths.sell,
              ),
            ],
          ),
          StatefulShellBranch(
            routes: <RouteBase>[
              GoRoute(
                path: RoutePaths.deals,
                builder: (context, state) => const _Phase0TabPlaceholder(
                  routeLabel: '/deals',
                  titleKey: 'deals',
                  icon: Icons.forum_rounded,
                ),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: <RouteBase>[
              GoRoute(
                path: RoutePaths.me,
                builder: (context, state) => const _Phase0TabPlaceholder(
                  routeLabel: '/me',
                  titleKey: 'me',
                  icon: Icons.person_rounded,
                ),
              ),
            ],
          ),
        ],
      ),

      // -----------------------------------------------------------------------
      // Root-Navigator Full-Screen Destinations (Placeholders for Phase 1+)
      // -----------------------------------------------------------------------
      GoRoute(
        path: RoutePaths.sell,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/sell',
          icon: Icons.add_box_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.sellDraftPattern,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => _Phase0ModalPlaceholder(
          routeLabel: '/sell/draft/${state.pathParameters['id'] ?? ''}',
          icon: Icons.edit_note_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.search,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/search',
          icon: Icons.search_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.listingDetailPattern,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => _Phase0ModalPlaceholder(
          routeLabel: '/listing/${state.pathParameters['id'] ?? ''}',
          icon: Icons.article_outlined,
        ),
      ),
      GoRoute(
        path: RoutePaths.dealThreadPattern,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => _Phase0ModalPlaceholder(
          routeLabel: '/deals/${state.pathParameters['conversationId'] ?? ''}',
          icon: Icons.chat_bubble_outline_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.agentActionsInbox,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/inbox/agent-actions',
          icon: Icons.smart_toy_outlined,
        ),
      ),
      GoRoute(
        path: RoutePaths.meAi,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/me/ai',
          icon: Icons.auto_awesome_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.meVerification,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/me/verification',
          icon: Icons.verified_user_outlined,
        ),
      ),
      GoRoute(
        path: RoutePaths.meListings,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/me/listings',
          icon: Icons.inventory_2_outlined,
        ),
      ),
      GoRoute(
        path: RoutePaths.meSaved,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/me/saved',
          icon: Icons.favorite_border_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.meAlerts,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/me/alerts',
          icon: Icons.notifications_active_outlined,
        ),
      ),
      GoRoute(
        path: RoutePaths.meSettings,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/me/settings',
          icon: Icons.settings_outlined,
        ),
      ),
      GoRoute(
        path: RoutePaths.notifications,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/notifications',
          icon: Icons.notifications_none_rounded,
        ),
      ),
      GoRoute(
        path: RoutePaths.assistant,
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const _Phase0ModalPlaceholder(
          routeLabel: '/assistant',
          icon: Icons.auto_awesome_rounded,
        ),
      ),
    ],
  );

  ref.onDispose(router.dispose);
  return router;
});

class _SellOxShellScaffold extends ConsumerWidget {
  const _SellOxShellScaffold({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Scaffold(
      body: navigationShell,
      bottomNavigationBar: SxBottomNav(
        currentIndex: navigationShell.currentIndex,
        onTap: (int index) {
          if (index == SxBottomNav.sellIndex) {
            final auth = ref.read(authStateProvider);
            if (!auth.isAuthenticated) {
              context.push(RoutePaths.loginWithFrom(RoutePaths.sell));
              return;
            }
            final activeMode = ref.read(activeModeProvider);
            context.push('${RoutePaths.sell}?mode=${activeMode.wireKey}');
            return;
          }
          navigationShell.goBranch(
            index,
            initialLocation: index == navigationShell.currentIndex,
          );
        },
      ),
    );
  }
}

class _Phase0TabPlaceholder extends ConsumerWidget {
  const _Phase0TabPlaceholder({
    required this.routeLabel,
    required this.titleKey,
    required this.icon,
    this.showModeTopBar = false,
  });

  final String routeLabel;
  final String titleKey;
  final IconData icon;
  final bool showModeTopBar;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final auth = ref.watch(authStateProvider);

    final title = switch (titleKey) {
      'explore' => l10n.navExplore,
      'browse' => l10n.navBrowse,
      'deals' => l10n.navDeals,
      'me' => l10n.navMe,
      _ => titleKey,
    };

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      appBar: showModeTopBar
          ? ModeTopBar(
              onSearchTap: () => context.push(RoutePaths.search),
              onAssistantTap: () => context.push(RoutePaths.assistant),
              onNotificationsTap: () => context.push(RoutePaths.notifications),
            )
          : AppBar(title: Text(title)),
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(SellOxSpacing.xxl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Icon(icon, size: 48, color: modeTheme.primary),
                const SizedBox(height: SellOxSpacing.md),
                Text(title, style: modeTheme.typography.h1),
                const SizedBox(height: SellOxSpacing.xs),
                Text(
                  routeLabel,
                  style: modeTheme.typography.mono.copyWith(
                    color: modeTheme.inkMuted,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  l10n.placeholderComingSoon,
                  style: modeTheme.typography.body.copyWith(
                    color: modeTheme.inkSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
                if (titleKey == 'me') ...<Widget>[
                  const SizedBox(height: SellOxSpacing.xl),
                  if (auth is AuthAuthenticated)
                    OutlinedButton(
                      onPressed: () =>
                          ref.read(authStateProvider.notifier).logout(),
                      child: const Text('Sign out'),
                    )
                  else
                    FilledButton(
                      onPressed: () => context.push(RoutePaths.login),
                      child: Text(l10n.authSignInTitle),
                    ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _Phase0ModalPlaceholder extends StatelessWidget {
  const _Phase0ModalPlaceholder({
    required this.routeLabel,
    required this.icon,
  });

  final String routeLabel;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      appBar: AppBar(
        leading: IconButton(
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go(RoutePaths.explore);
            }
          },
          icon: const Icon(Icons.arrow_back_rounded),
          tooltip: l10n.actionBack,
        ),
        title: Text(routeLabel),
      ),
      body: SafeArea(
        child: Center(
          child: Padding(
            padding: const EdgeInsets.all(SellOxSpacing.xxl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Icon(icon, size: 48, color: modeTheme.primary),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  routeLabel,
                  style: modeTheme.typography.mono,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  l10n.placeholderComingSoon,
                  style: modeTheme.typography.body.copyWith(
                    color: modeTheme.inkSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
