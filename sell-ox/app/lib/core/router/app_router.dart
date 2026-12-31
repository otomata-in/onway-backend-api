import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/referral/pending_referral_provider.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/widgets/sx_bottom_nav.dart';
import 'package:sellox/features/agent_actions/agent_actions_routes.dart';
import 'package:sellox/features/ai_connect/ai_connect_routes.dart';
import 'package:sellox/features/alerts/alerts_routes.dart';
import 'package:sellox/features/assistant/assistant_routes.dart';
import 'package:sellox/features/auth/presentation/screens/login_screen.dart';
import 'package:sellox/features/auth/presentation/screens/otp_verify_screen.dart';
import 'package:sellox/features/auth/presentation/screens/splash_screen.dart';
import 'package:sellox/features/auth/presentation/screens/system_gate_screens.dart';
import 'package:sellox/features/browse/browse_routes.dart';
import 'package:sellox/features/compare/compare_routes.dart';
import 'package:sellox/features/deals/deals_routes.dart';
import 'package:sellox/features/explore/explore_routes.dart';
import 'package:sellox/features/listing/listing_routes.dart';
import 'package:sellox/features/me/me_routes.dart';
import 'package:sellox/features/notifications/notifications_routes.dart';
import 'package:sellox/features/onboarding/application/onboarding_controller.dart';
import 'package:sellox/features/onboarding/presentation/screens/onboarding_screen.dart';
import 'package:sellox/features/saved/saved_routes.dart';
import 'package:sellox/features/search/presentation/screens/visual_image_search_screen.dart';
import 'package:sellox/features/search/search_routes.dart';
import 'package:sellox/features/sell/sell_routes.dart';
import 'package:sellox/features/seller/seller_routes.dart';
import 'package:sellox/features/settings/settings_routes.dart';
import 'package:sellox/features/verification/verification_routes.dart';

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

/// Re-wraps a feature-exported [GoRoute] so it pushes onto [rootNavigatorKey]
/// (full-screen above the 5-tab persistent shell bottom navigation bar).
GoRoute _onRootNavigator(GoRoute route) => GoRoute(
      path: route.path,
      name: route.name,
      builder: route.builder,
      pageBuilder: route.pageBuilder,
      parentNavigatorKey: rootNavigatorKey,
      redirect: route.redirect,
      routes: route.routes,
    );

/// Pure, directly testable redirect guard matching `07 §4.3`.
String? evaluateAppRedirect({
  required bool forceUpdate,
  required AuthState auth,
  required bool onboardingCompleted,
  required String? pendingDeepLink,
  required String matchedLocation,
  required Uri uri,
  VoidCallback? onConsumePendingDeepLink,
  ValueChanged<String>? onDeferDeepLink,
}) {
  // 0. OS deep links arrive as full URIs; turn them into app paths. A cold
  //    start is still restoring the session, so hold the path until splash ends.
  if (uri.hasScheme) {
    final path = DeepLinkNormalizer.toRouterPath(uri);
    if (auth is AuthRestoring) {
      onDeferDeepLink?.call(path);
      return RoutePaths.splash;
    }
    return path;
  }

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
      return DeepLinkNormalizer.normalize(pendingDeepLink);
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

  // 7. Authenticated user leaving /login -> sanitized internal `from` (or `/me/referrals?ref=...`)
  if (isAuthed && matchedLocation == RoutePaths.login) {
    final rawRef =
        PendingReferralCodeNotifier.sanitizeCode(uri.queryParameters['ref']);
    if (rawRef != null) {
      return '${RoutePaths.meReferrals}?ref=${Uri.encodeQueryComponent(rawRef)}';
    }
    final rawFrom = uri.queryParameters['from'];
    return DeepLinkNormalizer.sanitizeInternalRedirect(rawFrom) ??
        RoutePaths.explore;
  }

  return null;
}

/// Phase 1 application `GoRouter` provider composing all 15 feature route
/// modules plus auth/onboarding/system gates, redirect aliases, and cold-start
/// deep links (`00 §12`, `07 §4`, `P1-APP-20`).
final appRouterProvider = Provider<GoRouter>((ref) {
  final refreshNotifier = _RouterRefreshNotifier(ref);
  ref.onDispose(refreshNotifier.dispose);

  final dealsTabRoutes =
      dealsRoutes.where((r) => r.path == RoutePaths.deals).toList();
  final dealsRootRoutes = dealsRoutes
      .where((r) => r.path != RoutePaths.deals)
      .map(_onRootNavigator)
      .toList();

  final meTabRoutes = meRoutes.where((r) => r.path == RoutePaths.me).toList();
  final meRootRoutes = meRoutes
      .where((r) => r.path != RoutePaths.me)
      .map(_onRootNavigator)
      .toList();

  final router = GoRouter(
    navigatorKey: rootNavigatorKey,
    initialLocation: RoutePaths.splash,
    refreshListenable: refreshNotifier,
    redirect: (BuildContext context, GoRouterState state) {
      final boot = ref.read(bootstrapProvider);
      final auth = ref.read(authStateProvider);
      final onboarded = ref.read(onboardingCompletedProvider);
      final pendingDeepLink = ref.read(pendingDeepLinkProvider);

      final incomingRef = PendingReferralCodeNotifier.sanitizeCode(
        state.uri.queryParameters['ref'],
      );
      if (incomingRef != null) {
        Future<void>.microtask(
          () => ref.read(pendingReferralCodeProvider.notifier).setCode(
                incomingRef,
              ),
        );
      }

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
        onDeferDeepLink: (path) {
          // Providers must not change while the router is still building.
          Future<void>.microtask(
            () => ref.read(pendingDeepLinkProvider.notifier).captureRaw(path),
          );
        },
      );
    },
    routes: <RouteBase>[
      // -----------------------------------------------------------------------
      // Bootstrap & System Gates
      // -----------------------------------------------------------------------
      GoRoute(
        path: RoutePaths.splash,
        name: 'splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: RoutePaths.onboarding,
        name: 'onboarding',
        builder: (context, state) => const OnboardingScreen(),
      ),
      GoRoute(
        path: RoutePaths.forceUpdate,
        name: 'forceUpdate',
        builder: (context, state) => const ForceUpdateScreen(),
      ),
      GoRoute(
        path: RoutePaths.suspended,
        name: 'suspended',
        builder: (context, state) => const SuspendedAccountScreen(),
      ),

      // -----------------------------------------------------------------------
      // Auth Routes
      // -----------------------------------------------------------------------
      GoRoute(
        path: RoutePaths.login,
        name: 'login',
        builder: (context, state) => LoginScreen(
          fromRoute: state.uri.queryParameters['from'],
          initialReferralCode: state.uri.queryParameters['ref'],
        ),
      ),
      GoRoute(
        path: RoutePaths.loginOtp,
        name: 'loginOtp',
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
      // Canonical Redirect Aliases (07 §4.2, DEC-001 PCC-12-Flutter)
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
            routes: exploreRoutes,
          ),
          StatefulShellBranch(
            routes: browseRoutes,
          ),
          StatefulShellBranch(
            routes: <RouteBase>[
              // Lightweight fallback; bottom nav intercepts index 2 (`07 §4.1`)
              // and pushes `/sell` onto `rootNavigatorKey`.
              GoRoute(
                path: '/sell-tab',
                redirect: (_, __) => RoutePaths.sell,
              ),
            ],
          ),
          StatefulShellBranch(
            routes: dealsTabRoutes,
          ),
          StatefulShellBranch(
            routes: meTabRoutes,
          ),
        ],
      ),

      // -----------------------------------------------------------------------
      // Root-Navigator Full-Screen Feature Routes (above the 5-tab shell)
      // -----------------------------------------------------------------------
      ...sellRoutes.map(_onRootNavigator),
      ...searchRoutes.map(_onRootNavigator),
      ...compareRoutes.map(_onRootNavigator),
      ...listingRoutes.map(_onRootNavigator),
      ...sellerRoutes.map(_onRootNavigator),
      ...dealsRootRoutes,
      ...meRootRoutes,
      ...savedRoutes.map(_onRootNavigator),
      ...alertsRoutes.map(_onRootNavigator),
      ...aiConnectRoutes.map(_onRootNavigator),
      ...verificationRoutes.map(_onRootNavigator),
      ...settingsRoutes.map(_onRootNavigator),
      ...notificationRoutes.map(_onRootNavigator),

      // -----------------------------------------------------------------------
      // Phase 2–4 Feature Routes (canonical 00 §12 paths)
      // -----------------------------------------------------------------------
      ...agentActionsRoutes
          .whereType<GoRoute>()
          .map(_onRootNavigator),
      ...assistantRoutes
          .whereType<GoRoute>()
          .map(_onRootNavigator),
      GoRoute(
        path: RoutePaths.searchImage,
        name: 'searchImage',
        parentNavigatorKey: rootNavigatorKey,
        builder: (context, state) => const VisualImageSearchScreen(),
      ),
    ],
  );

  ref.onDispose(router.dispose);
  return router;
});

/// Result of a root-shell back button press (`PopScope`).
enum ShellBackAction {
  /// Switch from a non-home bottom tab back to the Explore (index 0) tab.
  switchToHomeTab,

  /// First back press on Explore: show "Press back again to exit" hint.
  showExitHint,

  /// Second back press within [exitWindow]: exit/minimize the app.
  exitApp,
}

/// Stateful helper that enforces standard Android root-shell back behavior:
/// non-home tab → Explore, Explore 1st back → toast hint, 2nd back within 2s → exit.
class ShellBackGuard {
  ShellBackGuard({this.exitWindow = const Duration(seconds: 2)});

  final Duration exitWindow;
  DateTime? _lastExitAttemptAt;

  ShellBackAction onBackPressed({
    required int currentTabIndex,
    DateTime? now,
  }) {
    if (currentTabIndex != 0) {
      _lastExitAttemptAt = null;
      return ShellBackAction.switchToHomeTab;
    }
    final currentTime = now ?? DateTime.now();
    final previous = _lastExitAttemptAt;
    if (previous != null && currentTime.difference(previous) <= exitWindow) {
      _lastExitAttemptAt = null;
      return ShellBackAction.exitApp;
    }
    _lastExitAttemptAt = currentTime;
    return ShellBackAction.showExitHint;
  }
}

class _SellOxShellScaffold extends ConsumerStatefulWidget {
  const _SellOxShellScaffold({required this.navigationShell});

  final StatefulNavigationShell navigationShell;

  @override
  ConsumerState<_SellOxShellScaffold> createState() =>
      _SellOxShellScaffoldState();
}

class _SellOxShellScaffoldState extends ConsumerState<_SellOxShellScaffold> {
  final ShellBackGuard _backGuard = ShellBackGuard();
  bool _exitDialogOpen = false;
  bool _checkedLangFallbackNotice = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) => _maybeShowLangFallback());
  }

  Future<void> _maybeShowLangFallback() async {
    if (_checkedLangFallbackNotice || !mounted) return;
    _checkedLangFallbackNotice = true;
    try {
      final prefs = ref.read(prefsProvider);
      final hiddenCode = prefs.getString(SellOxPrefKeys.languageFallbackNotice);
      if (hiddenCode == null || hiddenCode.isEmpty) return;
      await prefs.remove(SellOxPrefKeys.languageFallbackNotice);
      if (!mounted) return;
      final hiddenName =
          SellOxLanguages.byCode(hiddenCode)?.englishName ?? hiddenCode;
      final activeCode = ref.read(localeProvider).languageCode;
      final fallbackName =
          SellOxLanguages.byCode(activeCode)?.englishName ?? 'English';
      final l10n = AppLocalizations.of(context);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(l10n.languageFallbackNotice(hiddenName, fallbackName)),
          duration: const Duration(seconds: 4),
        ),
      );
    } on UnimplementedError {
      // prefsProvider may be unoverridden in minimal widget tests.
    }
  }

  Future<void> _showExitConfirmDialog() async {
    if (_exitDialogOpen || !mounted) {
      return;
    }
    _exitDialogOpen = true;
    var dontAskAgain = false;
    final isMl = Localizations.localeOf(context).languageCode == 'ml';
    try {
      final shouldExit = await showDialog<bool>(
        context: context,
        builder: (ctx) => StatefulBuilder(
          builder: (ctx, setStateDialog) => AlertDialog(
            title: Text(
              isMl ? 'Sell-Ox-ൽ നിന്ന് പുറത്തുകടക്കണോ?' : 'Exit Sell-Ox?',
            ),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(
                  isMl
                      ? 'നിങ്ങൾക്ക് ആപ്പിൽ നിന്ന് പുറത്തുകടക്കണോ?'
                      : 'Do you want to exit the app?',
                ),
                const SizedBox(height: 8),
                CheckboxListTile(
                  value: dontAskAgain,
                  onChanged: (v) =>
                      setStateDialog(() => dontAskAgain = v == true),
                  title: Text(isMl ? 'വീണ്ടും ചോദിക്കരുത്' : "Don't ask again"),
                  contentPadding: EdgeInsets.zero,
                  controlAffinity: ListTileControlAffinity.leading,
                ),
              ],
            ),
            actions: <Widget>[
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(false),
                child: Text(isMl ? 'റദ്ദാക്കുക' : 'Cancel'),
              ),
              FilledButton(
                onPressed: () => Navigator.of(ctx).pop(true),
                child: Text(isMl ? 'പുറത്തുകടക്കുക' : 'Exit'),
              ),
            ],
          ),
        ),
      );
      if (shouldExit == true) {
        if (dontAskAgain) {
          await ref.read(confirmExitEnabledProvider.notifier).setEnabled(false);
        }
        await SystemNavigator.pop();
      }
    } finally {
      _exitDialogOpen = false;
    }
  }

  void _handlePopInvoked(bool didPop, Object? _) {
    if (didPop) {
      return;
    }
    final currentTab = widget.navigationShell.currentIndex;
    if (currentTab == 0 && ref.read(confirmExitEnabledProvider)) {
      _showExitConfirmDialog();
      return;
    }
    final action = _backGuard.onBackPressed(currentTabIndex: currentTab);
    switch (action) {
      case ShellBackAction.switchToHomeTab:
        widget.navigationShell.goBranch(0);
      case ShellBackAction.showExitHint:
        final isMl = Localizations.localeOf(context).languageCode == 'ml';
        final messenger = ScaffoldMessenger.maybeOf(context);
        messenger
          ?..hideCurrentSnackBar()
          ..showSnackBar(
            SnackBar(
              content: Text(
                isMl
                    ? 'പുറത്തുകടക്കാൻ വീണ്ടും ബാക്ക് അമർത്തുക'
                    : 'Press back again to exit',
              ),
              duration: _backGuard.exitWindow,
              behavior: SnackBarBehavior.floating,
            ),
          );
      case ShellBackAction.exitApp:
        ScaffoldMessenger.maybeOf(context)?.hideCurrentSnackBar();
        SystemNavigator.pop();
    }
  }

  @override
  Widget build(BuildContext context) {
    final navigationShell = widget.navigationShell;
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: _handlePopInvoked,
      child: Scaffold(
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
      ),
    );
  }
}
