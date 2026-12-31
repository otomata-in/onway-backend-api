import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/verification/application/verification_controller.dart';
import 'package:sellox/features/verification/data/verification_repository.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';
import 'package:sellox/features/verification/presentation/screens/verification_screen.dart';
import 'package:sellox/features/verification/verification_p3_exports.dart';

class _FakeVerificationRepository implements VerificationRepository {
  List<VerificationEntry> entries = const <VerificationEntry>[
    VerificationEntry(
      kind: VerificationKind.phone,
      status: VerificationItemStatus.unverified,
    ),
    VerificationEntry(
      kind: VerificationKind.email,
      status: VerificationItemStatus.unverified,
    ),
    VerificationEntry(
      kind: VerificationKind.govtId,
      status: VerificationItemStatus.unverified,
      isPhase3ComingSoon: true,
    ),
    VerificationEntry(
      kind: VerificationKind.dealerGst,
      status: VerificationItemStatus.unverified,
      isPhase3ComingSoon: true,
    ),
  ];

  @override
  Future<List<VerificationEntry>> fetchVerifications() async => entries;

  @override
  Future<VerificationOtpChallenge> requestPhoneLinkOtp({
    required String phoneE164,
  }) async {
    return const VerificationOtpChallenge(
      challengeId: 'chl_phone_1',
      maskedTarget: '+91******3210',
      resendAfterSec: 60,
    );
  }

  @override
  Future<void> verifyPhoneLinkOtp({
    required String challengeId,
    required String code,
  }) async {
    if (code != '123456') {
      throw Exception('Invalid OTP');
    }
  }

  @override
  Future<VerificationOtpChallenge> requestEmailOtp({
    required String email,
  }) async {
    return const VerificationOtpChallenge(
      challengeId: 'chl_email_1',
      maskedTarget: 'a***@example.com',
      resendAfterSec: 60,
    );
  }

  @override
  Future<void> verifyEmailOtp({
    required String challengeId,
    required String code,
  }) async {
    if (code != '654321') {
      throw Exception('Invalid email OTP');
    }
  }
}

void main() {
  group('P1-APP-06 verification unit tests', () {
    test('Email OTP request/verify flow marks email verified and adds +5 trust',
        () async {
      final repo = _FakeVerificationRepository();
      final container = ProviderContainer(
        overrides: [
          verificationRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      await container
          .read(verificationControllerProvider.notifier)
          .loadVerifications();
      expect(container.read(verificationControllerProvider).trustScore, 20);

      final challenge = await container
          .read(verificationControllerProvider.notifier)
          .requestEmailOtp('akhil@example.com');
      expect(challenge?.challengeId, 'chl_email_1');

      final ok = await container
          .read(verificationControllerProvider.notifier)
          .verifyEmailOtp('654321');
      expect(ok, isTrue);

      final state = container.read(verificationControllerProvider);
      expect(state.hasVerifiedEmail, isTrue);
      expect(state.entryFor(VerificationKind.email).maskedValue, 'a***@example.com');
      expect(state.trustScore, 25);
    });

    test('parseEntriesFromMePayload marks Phase 3 badges for GOVT_ID & DEALER_GST',
        () {
      final parsed = DioVerificationRepository.parseEntriesFromMePayload(
        const <String, Object?>{
          'data': <String, Object?>{
            'phoneVerified': true,
            'phoneMasked': '+91******9999',
            'verifications': <Object?>['PHONE'],
          },
        },
      );
      expect(
        parsed.firstWhere((e) => e.kind == VerificationKind.phone).isVerified,
        isTrue,
      );
      expect(
        parsed
            .firstWhere((e) => e.kind == VerificationKind.govtId)
            .isPhase3ComingSoon,
        isTrue,
      );
      expect(
        parsed
            .firstWhere((e) => e.kind == VerificationKind.dealerGst)
            .isPhase3ComingSoon,
        isTrue,
      );
    });
  });

  group('P1-APP-06 VerificationScreen widget sanity', () {
    testWidgets('shows requiredFor=sell banner and Phase 3 badges',
        (tester) async {
      tester.view.physicalSize = const Size(430, 1400);
      tester.view.devicePixelRatio = 1.0;
      addTearDown(tester.view.resetPhysicalSize);
      addTearDown(tester.view.resetDevicePixelRatio);

      final repo = _FakeVerificationRepository();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            verificationRepositoryProvider.overrideWithValue(repo),
          ],
          child: MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
            theme: buildSellOxTheme(
              modeKey: 'all',
              brightness: Brightness.light,
            ),
            home: const VerificationScreen(
              requiredFor: 'sell',
              fromRoute: '/sell',
            ),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(
        find.byKey(VerificationScreen.requiredForSellBannerKey),
        findsOneWidget,
      );
      expect(find.byType(SxGovtIdKycSessionCard), findsOneWidget);
      expect(find.text('Coming in Phase 3'), findsNothing);
      expect(find.byKey(VerificationScreen.verifyPhoneButtonKey), findsOneWidget);
      expect(find.byKey(VerificationScreen.verifyEmailButtonKey), findsOneWidget);
    });
  });
}
