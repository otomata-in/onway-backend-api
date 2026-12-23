import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/referral/pending_referral_provider.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/me/application/me_controller.dart';
import 'package:sellox/features/me/domain/referral_models.dart';
import 'package:sellox/features/me/presentation/screens/referral_dashboard_screen.dart';
import 'package:sellox/features/me/presentation/widgets/me_p2_widgets.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _StubMeReferralsController extends MeReferralsController {
  _StubMeReferralsController(this._summary, {this.onClaim});

  final MeReferralSummary _summary;
  final Future<ReferralClaimResult> Function(String code)? onClaim;

  @override
  Future<MeReferralSummary> build() async => _summary;

  @override
  Future<ReferralClaimResult> claimCode(String code) async {
    if (onClaim != null) {
      return onClaim!(code);
    }
    return ReferralClaimResult(
      claimed: true,
      status: 'CLAIMED',
      referralCode: code,
      message: 'Applied $code',
    );
  }
}

Widget _wrapWithTheme({
  required Widget home,
  Locale locale = const Locale('en'),
  double textScale = 1.0,
  Brightness brightness = Brightness.light,
  List<Override> overrides = const <Override>[],
}) {
  return ProviderScope(
    key: UniqueKey(),
    overrides: overrides,
    child: MaterialApp(
      locale: locale,
      supportedLocales: const <Locale>[Locale('en'), Locale('ml')],
      localizationsDelegates: const <LocalizationsDelegate<dynamic>>[
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: buildSellOxTheme(
        modeKey: 'motors',
        brightness: brightness,
      ),
      home: MediaQuery(
        data: MediaQueryData(
          size: const Size(412, 915),
          textScaler: TextScaler.linear(textScale),
        ),
        child: home,
      ),
    ),
  );
}

MeReferralSummary _sampleSummary({
  int qualified = 3,
  int pending = 1,
  int boostAvailable = 4,
  int boostTotal = 5,
  bool canClaim = true,
  int monthlyLimit = 50,
  int monthlyBonus = 0,
  DateTime? bonusExpiresAt,
}) {
  return MeReferralSummary.fromJson(<String, Object?>{
    'data': <String, Object?>{
      'referralCode': 'SX-ABC123',
      'shareUrl': 'https://onwaymarket.in/invite/SX-ABC123',
      'shareMessage': <String, Object?>{
        'en': 'Join Sell-Ox with SX-ABC123: https://onwaymarket.in/invite/SX-ABC123',
        'ml': 'SX-ABC123 ഉപയോഗിച്ച് Sell-Ox-ൽ ചേരൂ: https://onwaymarket.in/invite/SX-ABC123',
      },
      'qualifiedReferralsCount': qualified,
      'pendingReferralsCount': pending,
      'canClaimCode': canClaim,
      'monthlyAdsLimit': monthlyLimit,
      'monthlyAdsBase': 20,
      'monthlyAdsBonus': monthlyBonus,
      if (bonusExpiresAt != null)
        'monthlyAdsBonusExpiresAt': bonusExpiresAt.toUtc().toIso8601String(),
      'monthlyAdsUsed': 6,
      'boostCreditsTotal': boostTotal,
      'boostCreditsUsed': boostTotal - boostAvailable,
      'boostCreditsAvailable': boostAvailable,
      'boostDurationDays': 5,
      'paidBoostsEnabled': false,
      'recentReferrals': <Object?>[
        <String, Object?>{
          'id': 'ref_1',
          'inviteeDisplayNameMasked': 'Ar***n',
          'status': 'QUALIFIED',
          'qualifiedAt': '2026-12-20T10:00:00Z',
          'createdAt': '2026-12-20T09:50:00Z',
        },
        <String, Object?>{
          'id': 'ref_2',
          'inviteeDisplayNameMasked': 'Me***a',
          'status': 'PENDING',
          'createdAt': '2026-12-22T11:30:00Z',
        },
      ],
    },
  });
}

void main() {
  group('Endpoints, BootstrapConfig & AuthUserQuotas referral fields', () {
    test('defines canonical referral & boost-redeem endpoints', () {
      expect(Endpoints.meReferrals, '/v1/me/referrals');
      expect(Endpoints.meReferralsClaim, '/v1/me/referrals/claim');
      expect(Endpoints.boostsRedeemReferral, '/v1/boosts/redeem-referral');
      expect(
        Endpoints.referralCodeLookup('SX-ABC123'),
        '/v1/referrals/code/SX-ABC123',
      );
      expect(RoutePaths.meReferrals, '/me/referrals');
    });

    test('BootstrapConfig defaults paidBoosts=false and referralBoosts=true', () {
      final fallback = BootstrapConfig.fallback();
      expect(fallback.isFeatureEnabled('paidBoosts'), isFalse);
      expect(fallback.isFeatureEnabled('referralBoosts'), isTrue);
    });

    test('AuthUserQuotas parses monthly and referral boost credit fields', () {
      final quotas = AuthUserQuotas.fromJson(<String, Object?>{
        'activeListingsUsed': 5,
        'activeListingsLimit': 50,
        'monthlyListingsUsed': 12,
        'monthlyListingsLimit': 60,
        'referralBoostCreditsAvailable': 4,
        'referralBoostCreditsTotal': 5,
      });
      expect(quotas.activeListingsLimit, 50);
      expect(quotas.monthlyListingsUsed, 12);
      expect(quotas.monthlyListingsLimit, 60);
      expect(quotas.referralBoostCreditsAvailable, 4);
      expect(quotas.referralBoostCreditsTotal, 5);
    });
  });

  group('Invite DeepLinkNormalizer & PendingReferralCodeNotifier', () {
    test('normalizes https://onwaymarket.in/invite/SX-ABC123 and sellox://invite/SX-ABC123 preserving SX-ABC123', () {
      final webNormalized = DeepLinkNormalizer.normalize(
        'https://onwaymarket.in/invite/SX-ABC123',
      );
      expect(webNormalized, '/login?ref=SX-ABC123');

      final schemeNormalized = DeepLinkNormalizer.normalize(
        'sellox://invite/SX-ABC123',
      );
      expect(schemeNormalized, '/login?ref=SX-ABC123');

      // Authenticated user hitting `/login?ref=SX-ABC123` redirects cleanly to `/me/referrals?ref=SX-ABC123`
      final authedRedirect = evaluateAppRedirect(
        forceUpdate: false,
        auth: const AuthAuthenticated(
          user: AuthUserSummary(
            id: 'usr_1',
            displayName: 'Test Seller',
            phoneVerified: true,
          ),
        ),
        onboardingCompleted: true,
        pendingDeepLink: null,
        matchedLocation: RoutePaths.login,
        uri: Uri.parse('/login?ref=SX-ABC123'),
      );
      expect(authedRedirect, '/me/referrals?ref=SX-ABC123');
    });

    test('PendingReferralCodeNotifier stores and clears referral codes in SharedPreferences', () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();

      final container = ProviderContainer(
        overrides: <Override>[
          prefsProvider.overrideWithValue(prefs),
        ],
      );
      addTearDown(container.dispose);

      expect(container.read(pendingReferralCodeProvider), isNull);

      container.read(pendingReferralCodeProvider.notifier).setCode('sx-abc123');
      expect(container.read(pendingReferralCodeProvider), 'SX-ABC123');
      expect(
        prefs.getString(SellOxPrefKeys.pendingReferralCode),
        'SX-ABC123',
      );

      container.read(pendingReferralCodeProvider.notifier).clear();
      expect(container.read(pendingReferralCodeProvider), isNull);
      expect(prefs.getString(SellOxPrefKeys.pendingReferralCode), isNull);
    });
  });

  group('ReferralBoostSheet (zero INR pricing, 2.0x text scale, en & ml)', () {
    testWidgets('shows zero INR pricing and activates 5-day boost when credits > 0',
        (tester) async {
      var redeemed = false;

      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        await tester.pumpWidget(
          _wrapWithTheme(
            locale: locale,
            textScale: 2.0,
            home: Scaffold(
              body: ReferralBoostSheet(
                listingTitle: '2022 Honda Activa 6G DLX',
                referralSummary: _sampleSummary(boostAvailable: 3),
                locale: locale,
                onRedeemConfirm: () async {
                  redeemed = true;
                },
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        // Must never render ₹99 / ₹199 / ₹349 / ₹399 or any ₹ pricing symbol
        expect(find.textContaining('₹'), findsNothing);
        expect(find.byType(PromotedBadge), findsOneWidget);

        if (locale.languageCode == 'en') {
          expect(find.textContaining('5-Day Free Referral Boost'), findsOneWidget);
          expect(find.textContaining('3 left'), findsOneWidget);
        } else {
          expect(find.textContaining('5 ദിവസത്തെ സൗജന്യ റഫറൽ ബൂസ്റ്റ്'), findsOneWidget);
          expect(find.textContaining('3 ബാക്കി'), findsOneWidget);
        }

        await tester.ensureVisible(
          find.byKey(ReferralBoostSheet.redeemButtonKey),
        );
        await tester.pumpAndSettle();
        await tester.tap(find.byKey(ReferralBoostSheet.redeemButtonKey));
        await tester.pumpAndSettle();

        expect(redeemed, isTrue);
        expect(tester.takeException(), isNull);
        redeemed = false;
      }
    });

    testWidgets('prompts sharing invite link and milestones when credits == 0 at 2.0x text scale',
        (tester) async {
      var shared = false;
      var viewedMilestones = false;

      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        await tester.pumpWidget(
          _wrapWithTheme(
            locale: locale,
            textScale: 2.0,
            home: Scaffold(
              body: ReferralBoostSheet(
                listingTitle: 'MacBook Air M2 8GB/256GB',
                referralSummary: _sampleSummary(
                  qualified: 1,
                  boostAvailable: 0,
                  boostTotal: 0,
                ),
                locale: locale,
                onShareInvite: () => shared = true,
                onViewMilestones: () => viewedMilestones = true,
              ),
            ),
          ),
        );
        await tester.pumpAndSettle();

        expect(find.textContaining('₹'), findsNothing);
        expect(find.text('SX-ABC123'), findsOneWidget);

        if (locale.languageCode == 'en') {
          expect(find.textContaining('1 / 3 friends referred'), findsOneWidget);
        } else {
          expect(find.textContaining('1 / 3 സുഹൃത്തുക്കൾ ചേർന്നു'), findsOneWidget);
        }

        await tester.ensureVisible(find.byKey(ReferralBoostSheet.shareButtonKey));
        await tester.tap(find.byKey(ReferralBoostSheet.shareButtonKey));
        await tester.pumpAndSettle();
        expect(shared, isTrue);

        await tester.ensureVisible(
          find.byKey(ReferralBoostSheet.milestonesButtonKey),
        );
        await tester.tap(find.byKey(ReferralBoostSheet.milestonesButtonKey));
        await tester.pumpAndSettle();
        expect(viewedMilestones, isTrue);
        expect(tester.takeException(), isNull);

        shared = false;
        viewedMilestones = false;
      }
    });
  });

  group('ReferralDashboardScreen (/me/referrals)', () {
    testWidgets('renders Invite Hero, Live Rewards, Claim card, all 3 milestones, and Recent Referrals in en & ml at 2.0x text scale',
        (tester) async {
      tester.view.physicalSize = const Size(430, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      String? claimedCode;
      final summary = _sampleSummary(
        qualified: 3,
        pending: 1,
        boostAvailable: 4,
        boostTotal: 5,
        canClaim: true,
        monthlyLimit: 60,
        monthlyBonus: 10,
        bonusExpiresAt: DateTime.utc(2027, 3, 23),
      );

      for (final locale in const <Locale>[Locale('en'), Locale('ml')]) {
        await tester.pumpWidget(
          _wrapWithTheme(
            locale: locale,
            textScale: 2.0,
            overrides: <Override>[
              meReferralsProvider.overrideWith(
                () => _StubMeReferralsController(
                  summary,
                  onClaim: (code) async {
                    claimedCode = code;
                    return ReferralClaimResult(
                      claimed: true,
                      status: 'CLAIMED',
                      referralCode: code,
                      message: 'Applied $code',
                    );
                  },
                ),
              ),
            ],
            home: const ReferralDashboardScreen(initialClaimCode: 'SX-FRIEND9'),
          ),
        );
        await tester.pumpAndSettle();

        // Referral code hero pill
        expect(find.text('SX-ABC123'), findsOneWidget);

        final listScrollable = find
            .descendant(
              of: find.byType(ListView),
              matching: find.byType(Scrollable),
            )
            .first;

        // Claim code card prefilled with SX-FRIEND9
        final claimButton =
            find.byKey(ReferralDashboardScreen.claimApplyButtonKey);
        await tester.scrollUntilVisible(
          claimButton,
          300,
          scrollable: listScrollable,
        );
        await tester.ensureVisible(claimButton);
        await tester.pumpAndSettle();
        await tester.tap(claimButton);
        await tester.pumpAndSettle();
        expect(claimedCode, 'SX-FRIEND9');

        // Scroll through all 3 milestones & recent referrals
        final step3Text = locale.languageCode == 'ml' ? 'ഘട്ടം 3' : 'Step 3';
        await tester.scrollUntilVisible(
          find.text(step3Text),
          350,
          scrollable: listScrollable,
        );
        expect(find.text(step3Text), findsOneWidget);

        await tester.scrollUntilVisible(
          find.text('Ar***n'),
          300,
          scrollable: listScrollable,
        );
        expect(find.text('Ar***n'), findsOneWidget);
        expect(find.text('Me***a'), findsOneWidget);
        expect(tester.takeException(), isNull);
        claimedCode = null;
      }
    });
  });
}
