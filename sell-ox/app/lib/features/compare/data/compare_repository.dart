import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/compare/domain/compare_models.dart';

/// Repository talking to `GET /v1/listings/compare`.
class CompareRepository {
  const CompareRepository(this._dio);

  final Dio _dio;

  Future<CompareMatrixDto> fetchCompareMatrix(
    List<String> ids, {
    CancelToken? cancelToken,
  }) async {
    final trimmed = ids
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .take(kMaxCompareItems)
        .toList(growable: false);

    final response = await _dio.get<Object?>(
      Endpoints.listingsCompare,
      queryParameters: <String, Object?>{
        'ids': trimmed.join(','),
      },
      cancelToken: cancelToken,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final nested = map['data'];
      if (nested is Map<Object?, Object?>) {
        return CompareMatrixDto.fromJson(Map<String, Object?>.from(nested));
      }
      return CompareMatrixDto.fromJson(map);
    }

    throw const FormatException('Unexpected /v1/listings/compare response payload.');
  }
}

final compareRepositoryProvider = Provider<CompareRepository>((ref) {
  return CompareRepository(ref.watch(apiDioProvider));
});
