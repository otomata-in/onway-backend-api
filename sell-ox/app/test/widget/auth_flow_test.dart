import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/features/auth/application/auth_controller.dart';
import 'package:sellox/features/auth/data/auth_repository.dart';
import 'package:sellox/features/auth/domain/auth_models.dart';
import 'package:sellox/features/auth/presentation/screens/login_screen.dart';
import 'package:sellox/features/auth/presentation/screens/otp_verify_screen.dart';
import 'package:sellox/features/onboarding/presentation/screens/onboarding_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _StubAuthRepo implements AuthRepository {
  _StubAuthRepo({this.throwRateLimit = false});

  final bool throwRateLimit;

  @override
  Future<OtpChallengeResponse> requestOtp({
    required String phone,
    String purpose = 'LOGIN',
    dynamic cancelToken,
  }) async {
    if (throwRateLimit) {
      throw const RateLimitFailure(
        errorCode: ApiErrorCode.rateLimited,
        message: 'Too many OTP requests.',
        statusCode: 429,
        retryAfterSeconds: 120,
      );
    }
    return OtpChallengeResponse(
      challengeId: 'ch-test',
      expiresAt: DateTime.now().toUtc().add(const Duration(minutes: 5)),
      resendAfterSec: 60,
      maskedPhone: '+91******3210',
    );
  }

  @override
  Future<AuthVerifyResult> verifyOtp({
    required String challengeId,
    required String otp,
    String? deviceName,
    String? referralCode,
    dynamic cancelToken,
  }) async {
    throw const OtpFailure(
      errorCode: ApiErrorCode.otpInvalid,
      message: 'Incorrect code. 4 attempts left.',
    );
  }

  @override
  Future<AuthVerifyResult> signInWithGoogle({
    required String idToken,
    String? deviceName,
    String? referralCode,
    dynamic cancelToken,
  }) async {
    throw UnimplementedError();
  }
}

void main() {
  group('evaluateAppRedirect guards', () {
    test('forceUpdate locks to /force-update', () {
      final result = evaluateAppRedirect(
        forceUpdate: true,
        auth: const AuthGuest(),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.explore,
        uri: Uri.parse('/explore'),
      );
      expect(result, RoutePaths.forceUpdate);
    });

    test('AuthRestoring holds on /splash', () {
      expect(
        evaluateAppRedirect(
          forceUpdate: false,
          auth: const AuthRestoring(),
          onboardingCompleted: true,
          pendingDeepLink: null,
          matchedLocation: RoutePaths.explore,
          uri: Uri.parse('/explore'),
        ),
        RoutePaths.splash,
      );
      expect(
        evaluateAppRedirect(
          forceUpdate: false,
          auth: const AuthRestoring(),
          onboardingCompleted: true,
          pendingDeepLink: null,
          matchedLocation: RoutePaths.splash,
          uri: Uri.parse('/splash'),
        ),
        isNull,
      );
    });

    test('AuthSuspended locks to /suspended', () {
      final result = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthSuspended(),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.explore,
        uri: Uri.parse('/explore'),
      );
      expect(result, RoutePaths.suspended);
    });

    test('leaving /splash routes to /onboarding if not onboarded', () {
      final result = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthGuest(),
        onboardingCompleted: false,
        pendingDeepLink: '/listing/SX-123',
        matchedLocation: RoutePaths.splash,
        uri: Uri.parse('/splash'),
      );
      expect(result, RoutePaths.onboarding);
    });

    test('leaving /splash consumes pendingDeepLink if onboarded', () {
      var consumed = false;
      final result = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthGuest(),
        onboardingCompleted: true,
        pendingDeepLink: '/listing/SX-123',
        matchedLocation: RoutePaths.splash,
        uri: Uri.parse('/splash'),
        onConsumePendingDeepLink: () => consumed = true,
      );
      expect(result, '/listing/SX-123');
      expect(consumed, isTrue);
    });

    test('protected route redirects guest to /login?from=...', () {
      final result = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthGuest(),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.deals,
        uri: Uri.parse('/deals'),
      );
      expect(result, '/login?from=%2Fdeals');
    });

    test('unverified-phone user entering /sell redirects to /me/verification', () {
      final result = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthAuthenticated(
          user: AuthUserSummary(
            id: 'u1',
            displayName: 'Google User',
            phoneVerified: false,
          ),
        ),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.sell,
        uri: Uri.parse('/sell'),
      );
      expect(result, '/me/verification?requiredFor=sell&from=%2Fsell');
    });

    test('authenticated user leaving /login rejects open redirect //evil.com',
        () {
      final unsafe = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthAuthenticated(
          user: AuthUserSummary(id: 'u1', displayName: 'User'),
        ),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.login,
        uri: Uri.parse('/login?from=//evil.com'),
      );
      expect(unsafe, RoutePaths.explore);

      final safe = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthAuthenticated(
          user: AuthUserSummary(id: 'u1', displayName: 'User'),
        ),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.login,
        uri: Uri.parse('/login?from=/deals/conv-1'),
      );
      expect(safe, '/deals/conv-1');
    });
  });

  group('Auth & Onboarding widgets', () {
    testWidgets('LoginScreen handles 429 rate limit and renders Malayalam 2.0x without overflow',
        (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();

      await tester.pumpWidget(
        ProviderScope(
          overrides: <Override>[
            prefsProvider.overrideWithValue(prefs),
            authRepositoryProvider.overrideWithValue(
              _StubAuthRepo(throwRateLimit: true),
            ),
            initialLocaleProvider.overrideWithValue(SellOxLocales.malayalam),
          ],
          child: Consumer(
            builder: (context, ref, _) {
              final locale = ref.watch(localeProvider);
              final pair = ref.watch(modeThemeProvider);
              return MaterialApp(
                locale: locale,
                supportedLocales: AppLocalizations.supportedLocales,
                localizationsDelegates: AppLocalizations.localizationsDelegates,
                theme: pair.light,
                home: const MediaQuery(
                  data: MediaQueryData(textScaler: TextScaler.linear(2.0)),
                  child: LoginScreen(fromRoute: '/sell'),
                ),
              );
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.enterText(find.byKey(LoginScreen.phoneFieldKey), '9876543210');
      await tester.ensureVisible(find.byKey(LoginScreen.sendOtpButtonKey));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(LoginScreen.sendOtpButtonKey));
      await tester.pumpAndSettle();

      expect(find.textContaining('120'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });

    testWidgets('LoginScreen navigates to OtpVerifyScreen on OTP request success',
        (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();

      final router = GoRouter(
        initialLocation: RoutePaths.login,
        routes: <RouteBase>[
          GoRoute(
            path: RoutePaths.login,
            builder: (context, state) => const LoginScreen(),
          ),
          GoRoute(
            path: RoutePaths.loginOtp,
            builder: (context, state) => OtpVerifyScreen(
              challengeId: state.uri.queryParameters['challengeId'] ?? '',
              maskedPhone: state.uri.queryParameters['maskedPhone'] ?? '',
            ),
          ),
        ],
      );

      await tester.pumpWidget(
        ProviderScope(
          overrides: <Override>[
            prefsProvider.overrideWithValue(prefs),
            authRepositoryProvider.overrideWithValue(_StubAuthRepo()),
          ],
          child: MaterialApp.router(
            routerConfig: router,
            supportedLocales: AppLocalizations.supportedLocales,
            localizationsDelegates: AppLocalizations.localizationsDelegates,
          ),
        ),
      );
      await tester.pumpAndSettle();

      await tester.enterText(find.byKey(LoginScreen.phoneFieldKey), '9876543210');
      await tester.ensureVisible(find.byKey(LoginScreen.sendOtpButtonKey));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(LoginScreen.sendOtpButtonKey));
      await tester.pumpAndSettle();

      expect(find.byKey(OtpVerifyScreen.otpFieldKey), findsOneWidget);
      expect(find.textContaining('+91******3210'), findsOneWidget);
    });

    testWidgets('OnboardingScreen toggles live Malayalam locale and overflows zero at 2.0x',
        (tester) async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();

      await tester.pumpWidget(
        ProviderScope(
          overrides: <Override>[
            prefsProvider.overrideWithValue(prefs),
          ],
          child: Consumer(
            builder: (context, ref, _) {
              final locale = ref.watch(localeProvider);
              final pair = ref.watch(modeThemeProvider);
              return MaterialApp(
                locale: locale,
                supportedLocales: AppLocalizations.supportedLocales,
                localizationsDelegates: AppLocalizations.localizationsDelegates,
                theme: pair.light,
                home: const MediaQuery(
                  data: MediaQueryData(textScaler: TextScaler.linear(2.0)),
                  child: OnboardingScreen(),
                ),
              );
            },
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.text('Choose your language'), findsOneWidget);
      await tester.ensureVisible(find.byKey(OnboardingScreen.langMlTileKey));
      await tester.pumpAndSettle();
      await tester.tap(find.byKey(OnboardingScreen.langMlTileKey));
      await tester.pumpAndSettle();

      expect(find.text('നിങ്ങളുടെ ഭാഷ തിരഞ്ഞെടുക്കുക'), findsOneWidget);
      expect(tester.takeException(), isNull);
    });
  });
}
