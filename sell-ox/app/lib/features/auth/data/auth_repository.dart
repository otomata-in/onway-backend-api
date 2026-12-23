import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/auth/domain/auth_models.dart';

/// Auth REST repository contract (`04 §2.2`, `08 §3.5`).
abstract interface class AuthRepository {
  Future<OtpChallengeResponse> requestOtp({
    required String phone,
    String purpose = 'LOGIN',
    CancelToken? cancelToken,
  });

  Future<AuthVerifyResult> verifyOtp({
    required String challengeId,
    required String otp,
    String? deviceName,
    String? referralCode,
    CancelToken? cancelToken,
  });

  Future<AuthVerifyResult> signInWithGoogle({
    required String idToken,
    String? deviceName,
    String? referralCode,
    CancelToken? cancelToken,
  });
}

/// Concrete [AuthRepository] backed by `apiDioProvider`.
class DioAuthRepository implements AuthRepository {
  const DioAuthRepository(this._dio);

  final Dio _dio;

  @override
  Future<OtpChallengeResponse> requestOtp({
    required String phone,
    String purpose = 'LOGIN',
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.post<Object?>(
        Endpoints.authOtpRequest,
        data: <String, Object?>{
          'phone': phone,
          'purpose': purpose,
        },
        cancelToken: cancelToken,
        options: Options(extra: const <String, Object?>{'skipAuth': true}),
      );
      final raw = response.data;
      if (raw is Map<Object?, Object?>) {
        return OtpChallengeResponse.fromJson(Map<String, Object?>.from(raw));
      }
      throw const FormatException('Unexpected /v1/auth/otp/request payload.');
    } on DioException catch (err) {
      throw AppFailure.fromDioException(err);
    }
  }

  @override
  Future<AuthVerifyResult> verifyOtp({
    required String challengeId,
    required String otp,
    String? deviceName,
    String? referralCode,
    CancelToken? cancelToken,
  }) async {
    try {
      final cleanRef = referralCode?.trim();
      final response = await _dio.post<Object?>(
        Endpoints.authOtpVerify,
        data: <String, Object?>{
          'challengeId': challengeId,
          'otp': otp,
          if (deviceName != null && deviceName.isNotEmpty)
            'deviceName': deviceName,
          if (cleanRef != null && cleanRef.isNotEmpty) 'referralCode': cleanRef,
        },
        cancelToken: cancelToken,
        options: Options(extra: const <String, Object?>{'skipAuth': true}),
      );
      final raw = response.data;
      if (raw is Map<Object?, Object?>) {
        return AuthVerifyResult.fromJson(Map<String, Object?>.from(raw));
      }
      throw const FormatException('Unexpected /v1/auth/otp/verify payload.');
    } on DioException catch (err) {
      throw AppFailure.fromDioException(err);
    }
  }

  @override
  Future<AuthVerifyResult> signInWithGoogle({
    required String idToken,
    String? deviceName,
    String? referralCode,
    CancelToken? cancelToken,
  }) async {
    try {
      final cleanRef = referralCode?.trim();
      final response = await _dio.post<Object?>(
        Endpoints.authGoogle,
        data: <String, Object?>{
          'idToken': idToken,
          if (deviceName != null && deviceName.isNotEmpty)
            'deviceName': deviceName,
          if (cleanRef != null && cleanRef.isNotEmpty) 'referralCode': cleanRef,
        },
        cancelToken: cancelToken,
        options: Options(extra: const <String, Object?>{'skipAuth': true}),
      );
      final raw = response.data;
      if (raw is Map<Object?, Object?>) {
        return AuthVerifyResult.fromJson(Map<String, Object?>.from(raw));
      }
      throw const FormatException('Unexpected /v1/auth/google payload.');
    } on DioException catch (err) {
      throw AppFailure.fromDioException(err);
    }
  }
}

/// Default injectable [GoogleSignInService] stub used when `google_sign_in`
/// is not present in `pubspec.yaml`. Override `googleSignInServiceProvider`
/// once the native plugin is added or in tests.
class StubGoogleSignInService implements GoogleSignInService {
  const StubGoogleSignInService();

  @override
  Future<String?> requestIdToken() async {
    throw const GoogleSignInUnavailableException();
  }
}
