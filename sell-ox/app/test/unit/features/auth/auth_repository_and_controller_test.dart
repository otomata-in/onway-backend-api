import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/auth/token_vault.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/auth/application/auth_controller.dart';
import 'package:sellox/features/auth/data/auth_repository.dart';
import 'package:sellox/features/auth/domain/auth_models.dart';

class _MockAuthRepository extends Mock implements AuthRepository {}

class _FakeGoogleSignInService implements GoogleSignInService {
  _FakeGoogleSignInService({this.token, this.shouldThrow = false});

  final String? token;
  final bool shouldThrow;

  @override
  Future<String?> requestIdToken() async {
    if (shouldThrow) {
      throw const GoogleSignInUnavailableException();
    }
    return token;
  }
}

void main() {
  group('PhoneNumberUtils', () {
    test('normalizes 10-digit Indian mobile number to E.164', () {
      expect(PhoneNumberUtils.normalizeToE164('98765 43210'), '+919876543210');
      expect(PhoneNumberUtils.isValidE164('+919876543210'), isTrue);
      expect(PhoneNumberUtils.isValidE164('+9112345'), isFalse);
      expect(PhoneNumberUtils.normalizeToE164(''), '');
    });
  });

  group('Response parsing', () {
    test('parses POST /v1/auth/otp/request envelope', () {
      final parsed = OtpChallengeResponse.fromJson(<String, Object?>{
        'data': <String, Object?>{
          'challengeId': 'ch-123',
          'expiresAt': '2026-12-22T12:00:00Z',
          'resendAfterSec': 60,
          'maskedPhone': '+91******3210',
        },
      });
      expect(parsed.challengeId, 'ch-123');
      expect(parsed.resendAfterSec, 60);
      expect(parsed.maskedPhone, '+91******3210');
      expect(parsed.expiresAt.isUtc, isTrue);
    });

    test('parses POST /v1/auth/otp/verify envelope', () {
      final parsed = AuthVerifyResult.fromJson(<String, Object?>{
        'data': <String, Object?>{
          'accessToken': 'acc-token',
          'refreshToken': 'ref-token',
          'isNewUser': true,
          'user': <String, Object?>{
            'id': 'usr-1',
            'displayName': 'Asha',
            'phoneVerified': true,
            'preferredLang': 'ml',
          },
        },
      });
      expect(parsed.tokens.accessToken, 'acc-token');
      expect(parsed.tokens.refreshToken, 'ref-token');
      expect(parsed.isNewUser, isTrue);
      expect(parsed.user.id, 'usr-1');
      expect(parsed.user.phoneVerified, isTrue);
      expect(parsed.user.preferredLang, 'ml');
    });
  });

  group('AuthFlowController', () {
    late _MockAuthRepository repo;
    late InMemorySecureKeyValueStore secureStore;

    setUp(() {
      repo = _MockAuthRepository();
      secureStore = InMemorySecureKeyValueStore();
    });

    ProviderContainer makeContainer({GoogleSignInService? googleService}) {
      final container = ProviderContainer(
        overrides: <Override>[
          authRepositoryProvider.overrideWithValue(repo),
          secureKeyValueStoreProvider.overrideWithValue(secureStore),
          tokenVaultStoreDelegateOverride,
          diskJsonCacheProvider.overrideWithValue(
            DiskJsonCache.inMemory(),
          ),
          if (googleService != null)
            googleSignInServiceProvider.overrideWithValue(googleService),
        ],
      );
      addTearDown(container.dispose);
      return container;
    }

    test('requests OTP and stores challenge', () async {
      when(
        () => repo.requestOtp(
          phone: '+919876543210',
          purpose: 'LOGIN',
          cancelToken: any(named: 'cancelToken'),
        ),
      ).thenAnswer(
        (_) async => OtpChallengeResponse(
          challengeId: 'ch-1',
          expiresAt: DateTime.now().toUtc().add(const Duration(minutes: 5)),
          resendAfterSec: 60,
          maskedPhone: '+91******3210',
        ),
      );

      final container = makeContainer();
      final result = await container
          .read(authFlowControllerProvider.notifier)
          .requestOtp(phoneE164: '+919876543210');

      expect(result?.challengeId, 'ch-1');
      final state = container.read(authFlowControllerProvider);
      expect(state.lastChallenge?.challengeId, 'ch-1');
      expect(state.lastPhoneE164, '+919876543210');
      expect(state.isRequestingOtp, isFalse);
      expect(state.errorFailure, isNull);
    });

    test('verifies OTP and sets authenticated session in TokenVault', () async {
      when(
        () => repo.verifyOtp(
          challengeId: 'ch-1',
          otp: '123456',
          deviceName: any(named: 'deviceName'),
          referralCode: any(named: 'referralCode'),
          cancelToken: any(named: 'cancelToken'),
        ),
      ).thenAnswer(
        (_) async => const AuthVerifyResult(
          tokens: AuthTokens(
            accessToken: 'acc-1',
            refreshToken: 'ref-1',
          ),
          user: AuthUserSummary(
            id: 'usr-1',
            displayName: 'Asha',
            phoneVerified: true,
          ),
        ),
      );

      final container = makeContainer();
      final res = await container
          .read(authFlowControllerProvider.notifier)
          .verifyOtp(challengeId: 'ch-1', otp: '123456');

      expect(res, isNotNull);
      final authState = container.read(authStateProvider);
      expect(authState, isA<AuthAuthenticated>());
      expect(await container.read(tokenVaultProvider).readAccessToken(), 'acc-1');
    });

    test('handles 400 OTP_INVALID with remaining attempts', () async {
      when(
        () => repo.verifyOtp(
          challengeId: 'ch-1',
          otp: '000000',
          deviceName: any(named: 'deviceName'),
          referralCode: any(named: 'referralCode'),
          cancelToken: any(named: 'cancelToken'),
        ),
      ).thenThrow(
        const OtpFailure(
          errorCode: ApiErrorCode.otpInvalid,
          message: 'Invalid OTP. 3 attempts left.',
          statusCode: 400,
        ),
      );

      final container = makeContainer();
      final res = await container
          .read(authFlowControllerProvider.notifier)
          .verifyOtp(challengeId: 'ch-1', otp: '000000');

      expect(res, isNull);
      final state = container.read(authFlowControllerProvider);
      expect(state.remainingAttempts, 3);
      expect(state.otpLocked, isFalse);
      expect(state.otpExpired, isFalse);
    });

    test('handles 429 OTP_TOO_MANY_ATTEMPTS and locks challenge', () async {
      when(
        () => repo.verifyOtp(
          challengeId: 'ch-1',
          otp: '000000',
          deviceName: any(named: 'deviceName'),
          referralCode: any(named: 'referralCode'),
          cancelToken: any(named: 'cancelToken'),
        ),
      ).thenThrow(
        const OtpFailure(
          errorCode: ApiErrorCode.otpTooManyAttempts,
          message: 'Too many attempts.',
          statusCode: 429,
          retryAfterSeconds: 840,
        ),
      );

      final container = makeContainer();
      final res = await container
          .read(authFlowControllerProvider.notifier)
          .verifyOtp(challengeId: 'ch-1', otp: '000000');

      expect(res, isNull);
      final state = container.read(authFlowControllerProvider);
      expect(state.otpLocked, isTrue);
      expect(state.rateLimitSeconds, 840);
    });

    test('Google Sign-In authenticates via injectable service', () async {
      when(
        () => repo.signInWithGoogle(
          idToken: 'google-id-token',
          deviceName: any(named: 'deviceName'),
          referralCode: any(named: 'referralCode'),
          cancelToken: any(named: 'cancelToken'),
        ),
      ).thenAnswer(
        (_) async => const AuthVerifyResult(
          tokens: AuthTokens(accessToken: 'g-acc', refreshToken: 'g-ref'),
          user: AuthUserSummary(
            id: 'usr-g',
            displayName: 'Google User',
            emailVerified: true,
          ),
        ),
      );

      final container = makeContainer(
        googleService: _FakeGoogleSignInService(token: 'google-id-token'),
      );
      final res = await container
          .read(authFlowControllerProvider.notifier)
          .signInWithGoogle();

      expect(res, isNotNull);
      expect(container.read(authStateProvider), isA<AuthAuthenticated>());
      expect(
        (container.read(authStateProvider) as AuthAuthenticated)
            .user
            .hasVerifiedPhone,
        isFalse,
      );
    });

    test('Google Sign-In sets googleUnavailable when stub throws', () async {
      final container = makeContainer(
        googleService: _FakeGoogleSignInService(shouldThrow: true),
      );
      final res = await container
          .read(authFlowControllerProvider.notifier)
          .signInWithGoogle();

      expect(res, isNull);
      expect(container.read(authFlowControllerProvider).googleUnavailable, isTrue);
    });

    test('DioAuthRepository sends {challengeId, otp} body to verify endpoint',
        () async {
      final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'));
      Map<String, Object?>? capturedBody;
      String? capturedPath;

      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            capturedPath = options.path;
            capturedBody = options.data as Map<String, Object?>?;
            handler.resolve(
              Response<Object?>(
                requestOptions: options,
                statusCode: 200,
                data: <String, Object?>{
                  'data': <String, Object?>{
                    'accessToken': 'a',
                    'refreshToken': 'r',
                    'user': <String, Object?>{'id': 'u1', 'displayName': 'U1'},
                  },
                },
              ),
            );
          },
        ),
      );

      final repoImpl = DioAuthRepository(dio);
      final res = await repoImpl.verifyOtp(challengeId: 'ch-9', otp: '654321');
      expect(capturedPath, '/v1/auth/otp/verify');
      expect(capturedBody, <String, Object?>{
        'challengeId': 'ch-9',
        'otp': '654321',
      });
      expect(res.tokens.accessToken, 'a');
    });
  });
}
