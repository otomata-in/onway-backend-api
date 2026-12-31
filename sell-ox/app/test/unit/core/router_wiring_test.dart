import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/onboarding/application/onboarding_controller.dart';

class _StubAuthNotifier extends AuthStateNotifier {
  _StubAuthNotifier(this._initial);

  final AuthState _initial;

  @override
  AuthState build() => _initial;
}

class _StubOnboardingNotifier extends OnboardingCompletedNotifier {
  _StubOnboardingNotifier(this._completed);

  final bool _completed;

  @override
  bool build() => _completed;
}

class _StubBootstrapNotifier extends BootstrapConfigNotifier {
  _StubBootstrapNotifier(this._config);

  final BootstrapConfig _config;

  @override
  Future<BootstrapConfig> build() async => _config;
}

AuthUserSummary _makeUser({required bool hasVerifiedPhone}) {
  return AuthUserSummary(
    id: 'usr_test_01',
    displayName: 'Test User',
    phoneVerified: hasVerifiedPhone,
    phoneMasked: hasVerifiedPhone ? '+91 ••••••3210' : null,
  );
}

Set<String> _collectRoutePaths(List<RouteBase> routes) {
  final paths = <String>{};
  for (final route in routes) {
    if (route is GoRoute) {
      paths.add(route.path);
      paths.addAll(_collectRoutePaths(route.routes));
    } else if (route is StatefulShellRoute) {
      for (final branch in route.branches) {
        paths.addAll(_collectRoutePaths(branch.routes));
      }
    } else if (route is ShellRoute) {
      paths.addAll(_collectRoutePaths(route.routes));
    }
  }
  return paths;
}

GoRoute? _findGoRoute(List<RouteBase> routes, String path) {
  for (final route in routes) {
    if (route is GoRoute) {
      if (route.path == path) {
        return route;
      }
      final nested = _findGoRoute(route.routes, path);
      if (nested != null) {
        return nested;
      }
    } else if (route is StatefulShellRoute) {
      for (final branch in route.branches) {
        final nested = _findGoRoute(branch.routes, path);
        if (nested != null) {
          return nested;
        }
      }
    } else if (route is ShellRoute) {
      final nested = _findGoRoute(route.routes, path);
      if (nested != null) {
        return nested;
      }
    }
  }
  return null;
}

void main() {
  ProviderContainer createContainer({
    AuthState auth = const AuthGuest(),
    bool onboardingCompleted = true,
    bool forceUpdate = false,
  }) {
    return ProviderContainer(
      overrides: <Override>[
        authStateProvider.overrideWith(() => _StubAuthNotifier(auth)),
        onboardingCompletedProvider
            .overrideWith(() => _StubOnboardingNotifier(onboardingCompleted)),
        bootstrapProvider.overrideWith(
          () => _StubBootstrapNotifier(
            BootstrapConfig(
              forceUpdate: forceUpdate,
              mapTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              mapDarkTileUrl: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
              mapTileAttribution: 'OSM',
            ),
          ),
        ),
      ],
    );
  }

  group('Phase 1 GoRouter composition (P1-APP-20)', () {
    test('registers all canonical 00 §12 static and parameterized routes', () {
      final container = createContainer();
      addTearDown(container.dispose);

      final router = container.read(appRouterProvider);
      final registered = _collectRoutePaths(router.configuration.routes);

      final expectedCanonical = <String>[
        ...RoutePaths.staticRoutes,
        RoutePaths.listingDetailPattern,
        RoutePaths.listingGalleryPattern,
        RoutePaths.sellerProfilePattern,
        RoutePaths.sellDraftPattern,
        RoutePaths.dealThreadPattern,
      ];

      for (final path in expectedCanonical) {
        expect(
          registered,
          contains(path),
          reason: 'Expected canonical route "$path" to be registered in GoRouter',
        );
      }
    });

    test('registers all 5 canonical StatefulShellRoute branches', () {
      final container = createContainer();
      addTearDown(container.dispose);

      final router = container.read(appRouterProvider);
      final shell = router.configuration.routes
          .whereType<StatefulShellRoute>()
          .single;

      expect(shell.branches.length, 5);
      expect(
        _collectRoutePaths(shell.branches[0].routes),
        contains(RoutePaths.explore),
      );
      expect(
        _collectRoutePaths(shell.branches[1].routes),
        contains(RoutePaths.browse),
      );
      expect(
        _collectRoutePaths(shell.branches[2].routes),
        contains('/sell-tab'),
      );
      expect(
        _collectRoutePaths(shell.branches[3].routes),
        contains(RoutePaths.deals),
      );
      expect(
        _collectRoutePaths(shell.branches[4].routes),
        contains(RoutePaths.me),
      );
    });

    test('pushes + Sell and full-screen feature routes onto rootNavigatorKey', () {
      final container = createContainer();
      addTearDown(container.dispose);

      final router = container.read(appRouterProvider);
      final rootRoutes = <String>[
        RoutePaths.sell,
        RoutePaths.sellDraftPattern,
        RoutePaths.search,
        RoutePaths.searchImage,
        RoutePaths.compare,
        RoutePaths.listingDetailPattern,
        RoutePaths.listingGalleryPattern,
        RoutePaths.sellerProfilePattern,
        RoutePaths.dealThreadPattern,
        RoutePaths.agentActionsInbox,
        RoutePaths.meListings,
        RoutePaths.meReferrals,
        RoutePaths.meSaved,
        RoutePaths.meAlerts,
        RoutePaths.meAi,
        RoutePaths.meVerification,
        RoutePaths.meSettings,
        RoutePaths.notifications,
        RoutePaths.assistant,
      ];

      for (final path in rootRoutes) {
        final route = _findGoRoute(router.configuration.routes, path);
        expect(route, isNotNull, reason: 'Route $path must exist');
        expect(
          route!.parentNavigatorKey,
          equals(rootNavigatorKey),
          reason: 'Route $path must push above shell onto rootNavigatorKey',
        );
      }
    });

    test('registers all canonical redirect aliases', () {
      final container = createContainer();
      addTearDown(container.dispose);

      final router = container.read(appRouterProvider);
      final registered = _collectRoutePaths(router.configuration.routes);

      // GoRouter-registered redirect routes (07 §4.2, DEC-001 PCC-12-Flutter).
      const expectedRouterAliases = <String>[
        '/auth/login',
        '/auth/otp',
        '/deals/agent-actions',
        '/me/notifications',
        '/me/connect-ai',
      ];
      for (final alias in expectedRouterAliases) {
        expect(
          registered,
          contains(alias),
          reason: 'Redirect alias "$alias" must be registered in GoRouter',
        );
      }

      // All canonical aliases (including deep-link shorthands like /agent-actions
      // and /actions) must normalize to their target route via DeepLinkNormalizer.
      for (final entry in RoutePaths.redirectAliases.entries) {
        expect(
          DeepLinkNormalizer.normalize(entry.key),
          equals(entry.value),
          reason: 'Alias "${entry.key}" must normalize to "${entry.value}"',
        );
      }
    });
  });

  group('Route guards & deep-link normalization', () {
    test('redirects guest users on protected routes to /login?from=...', () {
      final protectedUris = <String>[
        '/sell',
        '/sell/draft/draft_1',
        '/deals',
        '/deals/conv_123',
        '/inbox/agent-actions',
        '/me/listings',
        '/me/referrals',
        '/me/saved',
        '/me/alerts',
        '/me/ai',
        '/me/verification',
        '/notifications',
      ];

      for (final target in protectedUris) {
        final redirect = evaluateAppRedirect(
          forceUpdate: false,
          auth: const AuthGuest(),
          onboardingCompleted: true,
          pendingDeepLink: null,
          matchedLocation: Uri.parse(target).path,
          uri: Uri.parse(target),
        );
        expect(
          redirect,
          equals('${RoutePaths.login}?from=${Uri.encodeQueryComponent(target)}'),
          reason: 'Guest hitting $target must redirect to /login?from=...',
        );
      }
    });

    test('allows guest users on public routes including /me teaser', () {
      const publicPaths = <String>[
        '/explore',
        '/browse',
        '/search',
        '/compare',
        '/listing/SX-100',
        '/seller/usr_1',
        '/me',
        '/me/settings',
      ];

      for (final target in publicPaths) {
        final redirect = evaluateAppRedirect(
          forceUpdate: false,
          auth: const AuthGuest(),
          onboardingCompleted: true,
          pendingDeepLink: null,
          matchedLocation: target,
          uri: Uri.parse(target),
        );
        expect(redirect, isNull, reason: 'Guest should access $target freely');
      }
    });

    test('redirects authenticated user without verified phone entering /sell', () {
      final unverified = AuthAuthenticated(user: _makeUser(hasVerifiedPhone: false));
      final redirect = evaluateAppRedirect(
        forceUpdate: false,
        auth: unverified,
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.sell,
        uri: Uri.parse('/sell?mode=motors'),
      );

      expect(
        redirect,
        equals(
          '${RoutePaths.meVerification}?requiredFor=sell&from=${Uri.encodeQueryComponent('/sell?mode=motors')}',
        ),
      );
    });

    test('consumes and normalizes cold-start sellox:// deep link after splash', () {
      var consumed = false;
      final redirect = evaluateAppRedirect(
        forceUpdate: false,
        auth: AuthAuthenticated(user: _makeUser(hasVerifiedPhone: true)),
        onboardingCompleted: true,
        pendingDeepLink: 'sellox://listing/SX-7K3P9Q',
        matchedLocation: RoutePaths.splash,
        uri: Uri.parse(RoutePaths.splash),
        onConsumePendingDeepLink: () => consumed = true,
      );

      expect(consumed, isTrue);
      expect(redirect, equals('/listing/SX-7K3P9Q'));
    });

    test('canonicalizes redirect aliases via DeepLinkNormalizer', () {
      expect(
        DeepLinkNormalizer.normalize('/deals/agent-actions'),
        equals(RoutePaths.agentActionsInbox),
      );
      expect(
        DeepLinkNormalizer.normalize('/me/connect-ai'),
        equals(RoutePaths.meAi),
      );
      expect(
        DeepLinkNormalizer.normalize('/me/notifications'),
        equals(RoutePaths.notifications),
      );
      expect(
        DeepLinkNormalizer.normalize('/auth/login'),
        equals(RoutePaths.login),
      );
      expect(
        DeepLinkNormalizer.normalize('/auth/otp?challengeId=ch_1'),
        equals('/login/otp?challengeId=ch_1'),
      );
    });

    test('blocks open redirects on /login?from=...', () {
      final authed = AuthAuthenticated(user: _makeUser(hasVerifiedPhone: true));
      final redirect = evaluateAppRedirect(
        forceUpdate: false,
        auth: authed,
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.login,
        uri: Uri.parse('/login?from=%2F%2Fevil.example'),
      );

      expect(redirect, equals(RoutePaths.explore));
    });
  });
}
