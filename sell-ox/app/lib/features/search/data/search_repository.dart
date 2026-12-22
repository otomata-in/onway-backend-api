import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/features/search/domain/search_models.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Persists up to [maxEntries] recent search queries in `SharedPreferences`.
class PrefsRecentSearchesStore implements RecentSearchesStore {
  PrefsRecentSearchesStore(this._prefs, {this.maxEntries = 10});

  final SharedPreferences? _prefs;
  final int maxEntries;
  final List<String> _memory = <String>[];

  @override
  List<String> load() {
    final prefs = _prefs;
    if (prefs == null) {
      return List<String>.unmodifiable(_memory);
    }
    return List<String>.unmodifiable(
      prefs.getStringList(SellOxPrefKeys.recentSearches) ?? const <String>[],
    );
  }

  @override
  Future<List<String>> add(String query) async {
    final trimmed = query.trim();
    if (trimmed.isEmpty) {
      return load();
    }
    final current = List<String>.of(load());
    current.removeWhere(
      (item) => item.toLowerCase() == trimmed.toLowerCase(),
    );
    current.insert(0, trimmed);
    if (current.length > maxEntries) {
      current.removeRange(maxEntries, current.length);
    }
    final prefs = _prefs;
    if (prefs != null) {
      await prefs.setStringList(SellOxPrefKeys.recentSearches, current);
    } else {
      _memory
        ..clear()
        ..addAll(current);
    }
    return List<String>.unmodifiable(current);
  }

  @override
  Future<List<String>> remove(String query) async {
    final current = List<String>.of(load())
      ..removeWhere((item) => item == query);
    final prefs = _prefs;
    if (prefs != null) {
      await prefs.setStringList(SellOxPrefKeys.recentSearches, current);
    } else {
      _memory
        ..clear()
        ..addAll(current);
    }
    return List<String>.unmodifiable(current);
  }

  @override
  Future<void> clear() async {
    final prefs = _prefs;
    if (prefs != null) {
      await prefs.remove(SellOxPrefKeys.recentSearches);
    } else {
      _memory.clear();
    }
  }
}

/// Concrete [SearchRepository] backed by `apiDioProvider`.
class SearchRepositoryImpl implements SearchRepository {
  SearchRepositoryImpl({required Dio dio}) : _dio = dio;

  final Dio _dio;

  @override
  Future<List<LocalityDto>> searchLocalities({
    required String query,
    int limit = 6,
    Object? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.localitiesSearch,
      queryParameters: <String, Object?>{
        'q': query.trim(),
        'limit': limit,
      },
      cancelToken: cancelToken is CancelToken ? cancelToken : null,
    );

    final raw = response.data;
    List<Object?> list = const <Object?>[];
    if (raw is List<Object?>) {
      list = raw;
    } else if (raw is Map<Object?, Object?> && raw['data'] is List<Object?>) {
      list = raw['data'] as List<Object?>;
    }

    return list
        .whereType<Map<Object?, Object?>>()
        .map((item) => LocalityDto.fromJson(Map<String, dynamic>.from(item)))
        .toList(growable: false);
  }

  @override
  Future<NlSearchParseResponse> parseNaturalLanguage({
    required String query,
    ModeKey? modeHint,
    double? lat,
    double? lng,
    Object? cancelToken,
  }) async {
    final body = NlSearchParseBody(
      query: query.trim(),
      modeHint: modeHint,
      lat: lat,
      lng: lng,
    );
    final response = await _dio.post<Object?>(
      Endpoints.searchParse,
      data: body.toJson(),
      cancelToken: cancelToken is CancelToken ? cancelToken : null,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final data = raw['data'];
      final payload = data is Map<Object?, Object?>
          ? Map<String, dynamic>.from(data)
          : Map<String, dynamic>.from(raw);
      return NlSearchParseResponse.fromJson(payload);
    }
    throw const FormatException('Invalid search/parse response envelope.');
  }

  @override
  Future<SearchResultsPage> searchListings({
    required Map<String, Object?> queryParameters,
    Object? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.search,
      queryParameters: queryParameters,
      cancelToken: cancelToken is CancelToken ? cancelToken : null,
    );

    final raw = response.data;
    if (raw is Map<Object?, Object?>) {
      final parsed = SearchListingsResponse.fromJson(
        Map<String, dynamic>.from(raw),
      );
      return SearchResultsPage(
        items: parsed.data,
        nextCursor: parsed.meta.nextCursor,
        hasMore: parsed.meta.hasMore,
        totalApprox: parsed.meta.totalApprox,
      );
    }
    throw const FormatException('Invalid search response envelope.');
  }
}

/// Overridable [RecentSearchesStore] provider.
final recentSearchesStoreProvider = Provider<RecentSearchesStore>((ref) {
  SharedPreferences? prefs;
  try {
    prefs = ref.watch(prefsProvider);
  } on UnimplementedError {
    prefs = null;
  }
  return PrefsRecentSearchesStore(prefs);
});

/// Overridable [SearchRepository] provider.
final searchRepositoryProvider = Provider<SearchRepository>((ref) {
  return SearchRepositoryImpl(dio: ref.watch(apiDioProvider));
});
