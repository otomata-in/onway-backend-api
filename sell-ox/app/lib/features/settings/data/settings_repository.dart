import 'package:dio/dio.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';

/// Abstract repository contract for `/me/settings` (`09 §11.4`).
abstract interface class SettingsRepository {
  Future<void> patchMe({
    String? language,
    Map<String, Object?>? preferences,
  });

  Future<void> syncDeviceLocale({
    required String locale,
  });

  Future<List<BlockedUserDto>> fetchBlockedUsers();

  Future<void> unblockUser(String userId);

  Future<DataExportResult> requestDataExport();

  Future<void> deleteAccount({
    required String confirmText,
  });

  Future<LegalInfoDto> fetchLegalInfo();
}

/// Concrete Dio implementation hitting `/v1/me`, `/v1/me/blocks`,
/// `/v1/users/:id/block`, `/v1/me/export`, and `/v1/meta/legal`.
class DioSettingsRepository implements SettingsRepository {
  const DioSettingsRepository(this._dio);

  static const String metaLegalPath = '/v1/meta/legal';

  final Dio _dio;

  @override
  Future<void> patchMe({
    String? language,
    Map<String, Object?>? preferences,
  }) async {
    try {
      await _dio.patch<Object?>(
        Endpoints.me,
        data: <String, Object?>{
          if (language != null) 'language': language,
          if (preferences != null) 'preferences': preferences,
        },
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<void> syncDeviceLocale({
    required String locale,
  }) async {
    try {
      await _dio.post<Object?>(
        Endpoints.meDevices,
        data: <String, Object?>{
          'locale': locale,
        },
      );
    } on Object {
      // Best-effort device push locale sync; never block UI language switch.
    }
  }

  @override
  Future<List<BlockedUserDto>> fetchBlockedUsers() async {
    try {
      final response = await _dio.get<Object?>(Endpoints.meBlocks);
      return _extractList(response.data)
          .map(BlockedUserDto.fromJson)
          .toList(growable: false);
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<void> unblockUser(String userId) async {
    try {
      await _dio.delete<Object?>(Endpoints.userBlock(userId));
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<DataExportResult> requestDataExport() async {
    try {
      final response = await _dio.post<Object?>(Endpoints.meExport);
      return DataExportResult.fromJson(_asMap(response.data));
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<void> deleteAccount({
    required String confirmText,
  }) async {
    if (confirmText.trim() != 'DELETE') {
      throw const ValidationFailure(
        message: 'Type DELETE in uppercase to confirm account erasure.',
      );
    }
    try {
      await _dio.delete<Object?>(
        Endpoints.me,
        data: const <String, Object?>{
          'confirmText': 'DELETE',
        },
      );
    } on DioException catch (e) {
      throw AppFailure.fromDioException(e);
    }
  }

  @override
  Future<LegalInfoDto> fetchLegalInfo() async {
    try {
      final response = await _dio.get<Object?>(metaLegalPath);
      return LegalInfoDto.fromJson(_asMap(response.data));
    } on Object {
      // Offline/404 fallback keeps statutory IT Rules 2021 contact visible.
      return LegalInfoDto.defaults;
    }
  }

  static Map<String, Object?> _asMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      return Map<String, Object?>.from(raw);
    }
    return const <String, Object?>{};
  }

  static List<Map<String, Object?>> _extractList(Object? raw) {
    if (raw is List<Object?>) {
      return raw
          .whereType<Map<Object?, Object?>>()
          .map(Map<String, Object?>.from)
          .toList(growable: false);
    }
    if (raw is Map<Object?, Object?>) {
      final data = raw['data'];
      if (data is List<Object?>) {
        return data
            .whereType<Map<Object?, Object?>>()
            .map(Map<String, Object?>.from)
            .toList(growable: false);
      }
    }
    return const <Map<String, Object?>>[];
  }
}
