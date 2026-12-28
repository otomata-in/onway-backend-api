import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/verification/application/verification_controller.dart';
import 'package:sellox/features/verification/data/verification_repository.dart';
import 'package:sellox/features/verification/domain/verification_models.dart';

class _RecordedRequest {
  _RecordedRequest({
    required this.method,
    required this.path,
    required this.body,
  });

  final String method;
  final String path;
  final Object? body;
}

class _StubHttpClientAdapter implements HttpClientAdapter {
  _StubHttpClientAdapter(this._handler);

  final Future<ResponseBody> Function(RequestOptions options) _handler;
  final List<_RecordedRequest> requests = <_RecordedRequest>[];

  @override
  Future<ResponseBody> fetch(
    RequestOptions options,
    Stream<Uint8List>? requestStream,
    Future<void>? cancelFuture,
  ) async {
    requests.add(
      _RecordedRequest(
        method: options.method,
        path: options.path,
        body: options.data,
      ),
    );
    return _handler(options);
  }

  @override
  void close({bool force = false}) {}
}

ResponseBody _jsonResponse(
  Object? payload, {
  int statusCode = 200,
}) {
  return ResponseBody.fromString(
    jsonEncode(payload),
    statusCode,
    headers: <String, List<String>>{
      Headers.contentTypeHeader: <String>[Headers.jsonContentType],
    },
  );
}

void main() {
  group('DioVerificationRepository KYC & Dealer flows', () {
    test(
      'fetchVerifications calls GET /v1/me/verifications and parses maskedTarget, rejectedReason, expiresAt, metadata',
      () async {
        final adapter = _StubHttpClientAdapter((options) async {
          if (options.path == Endpoints.meVerifications) {
            return _jsonResponse(<String, Object?>{
              'data': <Object?>[
                <String, Object?>{
                  'id': 'ver_phone_1',
                  'type': 'PHONE',
                  'status': 'VERIFIED',
                  'maskedTarget': '+91******4321',
                  'verifiedAt': '2026-12-20T10:00:00.000Z',
                  'rejectedReason': null,
                  'expiresAt': null,
                },
                <String, Object?>{
                  'id': 'ver_dealer_1',
                  'type': 'DEALER_GST',
                  'status': 'REJECTED',
                  'maskedTarget': '32AAAAA0000A1Z5',
                  'rejectedReason': 'GSTIN certificate mismatch',
                  'expiresAt': '2027-01-01T00:00:00.000Z',
                  'metadata': <String, Object?>{
                    'businessName': 'Kochi Auto Hub',
                  },
                },
              ],
            });
          }
          return _jsonResponse(<String, Object?>{}, statusCode: 404);
        });

        final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'))
          ..httpClientAdapter = adapter;
        final repo = DioVerificationRepository(dio);

        final entries = await repo.fetchVerifications();

        expect(adapter.requests, hasLength(1));
        expect(adapter.requests.first.method, 'GET');
        expect(adapter.requests.first.path, Endpoints.meVerifications);

        final phone =
            entries.firstWhere((e) => e.kind == VerificationKind.phone);
        expect(phone.isVerified, isTrue);
        expect(phone.maskedValue, '+91******4321');
        expect(phone.verifiedAt, DateTime.utc(2026, 12, 20, 10));

        final dealer =
            entries.firstWhere((e) => e.kind == VerificationKind.dealerGst);
        expect(dealer.status, VerificationItemStatus.rejected);
        expect(dealer.maskedValue, '32AAAAA0000A1Z5');
        expect(dealer.rejectionReason, 'GSTIN certificate mismatch');
        expect(dealer.expiresAt, DateTime.utc(2027, 1, 1));
        expect(dealer.metadata?['businessName'], 'Kochi Auto Hub');
      },
    );

    test(
      'fetchVerifications safely falls back to GET /v1/me when /v1/me/verifications fails',
      () async {
        final adapter = _StubHttpClientAdapter((options) async {
          if (options.path == Endpoints.meVerifications) {
            return _jsonResponse(
              <String, Object?>{'error': 'not_found'},
              statusCode: 404,
            );
          }
          if (options.path == Endpoints.me) {
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{
                'phoneVerified': true,
                'phoneMasked': '+91******7777',
                'emailVerified': false,
              },
            });
          }
          return _jsonResponse(<String, Object?>{}, statusCode: 404);
        });

        final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'))
          ..httpClientAdapter = adapter;
        final repo = DioVerificationRepository(dio);

        final entries = await repo.fetchVerifications();

        expect(
          adapter.requests.map((r) => r.path).toList(),
          <String>[Endpoints.meVerifications, Endpoints.me],
        );
        final phone =
            entries.firstWhere((e) => e.kind == VerificationKind.phone);
        expect(phone.isVerified, isTrue);
        expect(phone.maskedValue, '+91******7777');
      },
    );

    test(
      'requestPhoneLinkOtp and verifyPhoneLinkOtp call authenticated phone endpoints and send otp key',
      () async {
        final adapter = _StubHttpClientAdapter((options) async {
          if (options.path == Endpoints.verificationPhoneRequest) {
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{
                'challengeId': 'chl_phone_99',
                'maskedPhone': '+91******3210',
                'resendAfterSec': 45,
              },
            });
          }
          if (options.path == Endpoints.verificationPhoneVerify) {
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{
                'type': 'PHONE',
                'status': 'VERIFIED',
                'maskedTarget': '+91******3210',
              },
            });
          }
          return _jsonResponse(<String, Object?>{}, statusCode: 404);
        });

        final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'))
          ..httpClientAdapter = adapter;
        final repo = DioVerificationRepository(dio);

        final challenge =
            await repo.requestPhoneLinkOtp(phoneE164: '+919876543210');
        expect(challenge.challengeId, 'chl_phone_99');
        expect(challenge.maskedTarget, '+91******3210');

        await repo.verifyPhoneLinkOtp(
          challengeId: 'chl_phone_99',
          code: '123456',
        );

        expect(adapter.requests, hasLength(2));
        expect(adapter.requests[0].path, Endpoints.verificationPhoneRequest);
        expect(
          adapter.requests[0].body,
          <String, Object?>{'phone': '+919876543210'},
        );

        expect(adapter.requests[1].path, Endpoints.verificationPhoneVerify);
        expect(
          adapter.requests[1].body,
          <String, Object?>{
            'challengeId': 'chl_phone_99',
            'otp': '123456',
          },
        );
        expect(
          (adapter.requests[1].body! as Map<String, Object?>).containsKey('code'),
          isFalse,
        );
      },
    );

    test(
      'submitDealerVerification posts businessName, gstin, and reraNumber to /v1/verification/dealer/submit',
      () async {
        final adapter = _StubHttpClientAdapter((options) async {
          if (options.path == Endpoints.verificationDealerSubmit) {
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{
                'type': 'DEALER_GST',
                'status': 'PENDING',
                'maskedTarget': '32AAAAA0000A1Z5',
              },
            });
          }
          return _jsonResponse(<String, Object?>{}, statusCode: 404);
        });

        final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'))
          ..httpClientAdapter = adapter;
        final repo = DioVerificationRepository(dio);

        final entry = await repo.submitDealerVerification(
          businessName: 'Kochi Motors Pvt Ltd',
          gstin: '32aaaaa0000a1z5',
          reraNumber: 'K-RERA/AG/0001/2026',
        );

        expect(adapter.requests, hasLength(1));
        expect(adapter.requests.first.method, 'POST');
        expect(adapter.requests.first.path, Endpoints.verificationDealerSubmit);
        expect(
          adapter.requests.first.body,
          <String, Object?>{
            'businessName': 'Kochi Motors Pvt Ltd',
            'gstin': '32AAAAA0000A1Z5',
            'reraNumber': 'K-RERA/AG/0001/2026',
          },
        );
        expect(entry.kind, VerificationKind.dealerGst);
        expect(entry.status, VerificationItemStatus.pending);
        expect(entry.maskedValue, '32AAAAA0000A1Z5');
      },
    );

    test(
      'fetchGovtIdStatus returns null on 404 and initGovtIdVerification posts to /v1/verification/govt-id/init',
      () async {
        final adapter = _StubHttpClientAdapter((options) async {
          if (options.path == Endpoints.verificationGovtIdStatus) {
            return _jsonResponse(
              <String, Object?>{'error': 'not_found'},
              statusCode: 404,
            );
          }
          if (options.path == Endpoints.verificationGovtId) {
            return _jsonResponse(<String, Object?>{
              'data': <String, Object?>{
                'verificationId': 'ver_kyc_1',
                'documentType': 'DIGILOCKER',
                'status': 'PENDING',
                'providerRef': 'kyc_digilocker_tok_123',
                'maskedTarget': 'DIGILOCKER-XXXX-****',
                'providerSessionUrl':
                    'https://digilocker.example.test/oauth/session/123',
              },
            });
          }
          return _jsonResponse(<String, Object?>{}, statusCode: 404);
        });

        final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'))
          ..httpClientAdapter = adapter;
        final repo = DioVerificationRepository(dio);

        final initialStatus = await repo.fetchGovtIdStatus();
        expect(initialStatus, isNull);

        final session = await repo.initGovtIdVerification(
          documentType: 'DIGILOCKER',
          redirectReturnUrl: 'sellox://me/verification',
        );
        expect(session.verificationId, 'ver_kyc_1');
        expect(session.isPending, isTrue);
        expect(
          session.providerSessionUrl,
          'https://digilocker.example.test/oauth/session/123',
        );
      },
    );
  });

  group('VerificationController resilience & sheet error isolation', () {
    test(
      'unexpected exceptions never leave isBusy stuck true and isolate sheetErrorMessage',
      () async {
        final adapter = _StubHttpClientAdapter((options) async {
          throw StateError('Simulated unexpected failure');
        });
        final dio = Dio(BaseOptions(baseUrl: 'https://api.sellox.test'))
          ..httpClientAdapter = adapter;
        final repo = DioVerificationRepository(dio);

        final container = ProviderContainer(
          overrides: [
            verificationRepositoryProvider.overrideWithValue(repo),
          ],
        );
        addTearDown(container.dispose);

        final notifier =
            container.read(verificationControllerProvider.notifier);

        final challenge = await notifier.requestPhoneOtp('+919876543210');
        expect(challenge, isNull);

        final state = container.read(verificationControllerProvider);
        expect(state.isBusy, isFalse);
        expect(state.sheetErrorMessage, isNotNull);
        expect(state.errorMessage, isNull);

        notifier.clearSheetError();
        expect(
          container.read(verificationControllerProvider).sheetErrorMessage,
          isNull,
        );
      },
    );
  });
}
