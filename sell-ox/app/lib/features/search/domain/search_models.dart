import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';

/// Paginated response wrapper for `GET /v1/search`.
@immutable
class SearchResultsPage {
  const SearchResultsPage({
    required this.items,
    this.nextCursor,
    required this.hasMore,
    this.totalApprox,
  });

  final List<ListingCardDto> items;
  final String? nextCursor;
  final bool hasMore;
  final int? totalApprox;
}

/// Pure Dart interface for `features/search/` local recent query storage.
abstract interface class RecentSearchesStore {
  List<String> load();
  Future<List<String>> add(String query);
  Future<List<String>> remove(String query);
  Future<void> clear();
}

/// Abstract repository contract for `features/search/` (`07 §2.1`).
abstract interface class SearchRepository {
  Future<List<LocalityDto>> searchLocalities({
    required String query,
    int limit = 6,
    Object? cancelToken,
  });

  Future<NlSearchParseResponse> parseNaturalLanguage({
    required String query,
    ModeKey? modeHint,
    double? lat,
    double? lng,
    Object? cancelToken,
  });

  Future<SearchResultsPage> searchListings({
    required Map<String, Object?> queryParameters,
    Object? cancelToken,
  });
}
