import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/utils/throttle_debounce.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/search/data/search_repository.dart';

const Object _kUnset = Object();

/// Immutable UI state for `SearchScreen` (`08 §7`).
@immutable
class SearchState {
  const SearchState({
    this.query = '',
    this.recentSearches = const <String>[],
    this.localitySuggestions = const <LocalityDto>[],
    this.isSearchingLocalities = false,
    this.hasSubmitted = false,
    this.isLoading = false,
    this.isLoadingMore = false,
    this.parsedFilters,
    this.chips = const <ParsedSearchChip>[],
    this.explanations = const <String>[],
    this.parserSource,
    this.usedParseFallback = false,
    this.results = const <ListingCardDto>[],
    this.totalApprox,
    this.nextCursor,
    this.hasMore = false,
    this.errorMessage,
  });

  final String query;
  final List<String> recentSearches;
  final List<LocalityDto> localitySuggestions;
  final bool isSearchingLocalities;
  final bool hasSubmitted;
  final bool isLoading;
  final bool isLoadingMore;
  final NlParsedFiltersDto? parsedFilters;
  final List<ParsedSearchChip> chips;
  final List<String> explanations;
  final NlParserSource? parserSource;
  final bool usedParseFallback;
  final List<ListingCardDto> results;
  final int? totalApprox;
  final String? nextCursor;
  final bool hasMore;
  final String? errorMessage;

  SearchState copyWith({
    String? query,
    List<String>? recentSearches,
    List<LocalityDto>? localitySuggestions,
    bool? isSearchingLocalities,
    bool? hasSubmitted,
    bool? isLoading,
    bool? isLoadingMore,
    Object? parsedFilters = _kUnset,
    List<ParsedSearchChip>? chips,
    List<String>? explanations,
    Object? parserSource = _kUnset,
    bool? usedParseFallback,
    List<ListingCardDto>? results,
    Object? totalApprox = _kUnset,
    Object? nextCursor = _kUnset,
    bool? hasMore,
    Object? errorMessage = _kUnset,
  }) {
    return SearchState(
      query: query ?? this.query,
      recentSearches: recentSearches ?? this.recentSearches,
      localitySuggestions: localitySuggestions ?? this.localitySuggestions,
      isSearchingLocalities:
          isSearchingLocalities ?? this.isSearchingLocalities,
      hasSubmitted: hasSubmitted ?? this.hasSubmitted,
      isLoading: isLoading ?? this.isLoading,
      isLoadingMore: isLoadingMore ?? this.isLoadingMore,
      parsedFilters: identical(parsedFilters, _kUnset)
          ? this.parsedFilters
          : parsedFilters as NlParsedFiltersDto?,
      chips: chips ?? this.chips,
      explanations: explanations ?? this.explanations,
      parserSource: identical(parserSource, _kUnset)
          ? this.parserSource
          : parserSource as NlParserSource?,
      usedParseFallback: usedParseFallback ?? this.usedParseFallback,
      results: results ?? this.results,
      totalApprox: identical(totalApprox, _kUnset)
          ? this.totalApprox
          : totalApprox as int?,
      nextCursor: identical(nextCursor, _kUnset)
          ? this.nextCursor
          : nextCursor as String?,
      hasMore: hasMore ?? this.hasMore,
      errorMessage: identical(errorMessage, _kUnset)
          ? this.errorMessage
          : errorMessage as String?,
    );
  }
}

/// Manages unified search lifecycle: recent searches, debounced
/// `GET /v1/localities/search?q=` autocomplete, `POST /v1/search/parse` with
/// editable/removable parsed chips, graceful raw keyword fallback, and
/// `GET /v1/search` execution (`08 §7.4`).
class SearchController extends Notifier<SearchState> {
  static const Duration autocompleteDebounce = Duration(milliseconds: 250);

  late final Debouncer _localityDebouncer;
  CancelToken? _localityToken;
  CancelToken? _searchToken;
  int _searchGeneration = 0;
  bool _disposed = false;

  @override
  SearchState build() {
    _disposed = false;
    _localityDebouncer = Debouncer(delay: autocompleteDebounce);
    final recent = ref.read(recentSearchesStoreProvider).load();

    ref.onDispose(() {
      _disposed = true;
      _localityDebouncer.dispose();
      _cancelLocality();
      _cancelSearch();
    });

    return SearchState(recentSearches: recent);
  }

  /// Updates the active query text and triggers debounced locality autocomplete.
  void onQueryChanged(String value) {
    state = state.copyWith(query: value);
    final trimmed = value.trim();
    if (trimmed.length < 2) {
      _localityDebouncer.cancel();
      _cancelLocality();
      state = state.copyWith(
        localitySuggestions: const <LocalityDto>[],
        isSearchingLocalities: false,
      );
      return;
    }

    _localityDebouncer.run(() {
      if (!_disposed) {
        unawaited(_fetchLocalities(trimmed));
      }
    });
  }

  Future<void> _fetchLocalities(String query) async {
    _cancelLocality();
    final token = CancelToken();
    _localityToken = token;
    state = state.copyWith(isSearchingLocalities: true);

    try {
      final results = await ref
          .read(searchRepositoryProvider)
          .searchLocalities(query: query, limit: 6, cancelToken: token);
      if (_disposed || token.isCancelled) {
        return;
      }
      state = state.copyWith(
        localitySuggestions: results,
        isSearchingLocalities: false,
      );
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel) {
        return;
      }
      if (!_disposed) {
        state = state.copyWith(isSearchingLocalities: false);
      }
    } on Object {
      if (!_disposed) {
        state = state.copyWith(isSearchingLocalities: false);
      }
    }
  }

  /// Clears search input and returns to pre-submit discovery suggestions.
  void clearQuery() {
    _localityDebouncer.cancel();
    _cancelLocality();
    _cancelSearch();
    state = state.copyWith(
      query: '',
      hasSubmitted: false,
      isLoading: false,
      isLoadingMore: false,
      parsedFilters: null,
      chips: const <ParsedSearchChip>[],
      explanations: const <String>[],
      parserSource: null,
      usedParseFallback: false,
      results: const <ListingCardDto>[],
      localitySuggestions: const <LocalityDto>[],
      totalApprox: null,
      nextCursor: null,
      hasMore: false,
      errorMessage: null,
    );
  }

  /// Submits a multi-clause NL/keyword/Manglish/Malayalam query to
  /// `POST /v1/search/parse` and drives `GET /v1/search` with parsed chips.
  Future<void> submitQuery(String rawQuery) async {
    final trimmed = rawQuery.trim();
    if (trimmed.isEmpty) {
      return;
    }

    _localityDebouncer.cancel();
    _cancelLocality();
    _cancelSearch();

    final token = CancelToken();
    _searchToken = token;
    final generation = ++_searchGeneration;

    final updatedRecent =
        await ref.read(recentSearchesStoreProvider).add(trimmed);
    final shared = ref.read(discoveryFilterProvider);
    final repo = ref.read(searchRepositoryProvider);

    state = state.copyWith(
      query: trimmed,
      recentSearches: updatedRecent,
      hasSubmitted: true,
      isLoading: true,
      isLoadingMore: false,
      localitySuggestions: const <LocalityDto>[],
      usedParseFallback: false,
      errorMessage: null,
    );

    NlParsedFiltersDto? parsed;
    var chips = const <ParsedSearchChip>[];
    var explanations = const <String>[];
    NlParserSource? parserSource;
    var usedFallback = false;

    try {
      final parseResp = await repo.parseNaturalLanguage(
        query: trimmed,
        modeHint: ModeKey.fromJson(shared.mode.wireKey),
        lat: shared.center.latitude,
        lng: shared.center.longitude,
        cancelToken: token,
      );
      if (_disposed || generation != _searchGeneration || token.isCancelled) {
        return;
      }
      parsed = parseResp.parsed;
      chips = parseResp.chips.isNotEmpty
          ? parseResp.chips
          : _synthesizeChipsFromParsed(parsed);
      explanations = parseResp.explanations;
      parserSource = parseResp.parserSource;
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || generation != _searchGeneration) {
        return;
      }
      usedFallback = true;
    } on Object {
      if (generation != _searchGeneration) {
        return;
      }
      usedFallback = true;
    }

    state = state.copyWith(
      parsedFilters: parsed,
      chips: chips,
      explanations: explanations,
      parserSource: parserSource,
      usedParseFallback: usedFallback,
    );

    await _runSearch(
      rawQuery: trimmed,
      parsed: parsed,
      cursor: null,
      generation: generation,
      token: token,
    );
  }

  /// Selects a locality autocomplete suggestion and executes a nearby search.
  Future<void> selectLocality(LocalityDto locality) async {
    final shared = ref.read(discoveryFilterProvider);
    final location = NlParsedLocationDto(
      lat: locality.center.lat,
      lng: locality.center.lng,
      localityId: locality.id,
      name: locality.name,
      names: locality.names,
      radiusKm: locality.defaultRadiusKm,
    );
    final currentParsed = state.parsedFilters ??
        NlParsedFiltersDto(
          mode: ModeKey.fromJson(shared.mode.wireKey),
          remainingTextQuery: '',
        );
    final nextParsed = currentParsed.copyWith(location: location);
    final nextChips = _synthesizeChipsFromParsed(nextParsed);

    ref.read(discoveryFilterProvider.notifier).setCenter(
          LatLng(locality.center.lat, locality.center.lng),
          localityName: locality.name,
        );

    _cancelSearch();
    final token = CancelToken();
    _searchToken = token;
    final generation = ++_searchGeneration;

    state = state.copyWith(
      query: locality.name,
      hasSubmitted: true,
      isLoading: true,
      localitySuggestions: const <LocalityDto>[],
      parsedFilters: nextParsed,
      chips: nextChips,
      usedParseFallback: false,
      errorMessage: null,
    );

    await _runSearch(
      rawQuery: '',
      parsed: nextParsed,
      cursor: null,
      generation: generation,
      token: token,
    );
  }

  /// Removes a parsed filter chip and re-runs `GET /v1/search` without
  /// re-calling `POST /v1/search/parse` (`US-05.02 AC-2`).
  Future<void> removeChip(ParsedSearchChip chip) async {
    final parsed = state.parsedFilters;
    if (parsed == null) {
      return;
    }

    NlParsedFiltersDto updated = parsed;
    switch (chip.kind) {
      case ParsedSearchChipKind.category:
        updated = updated.copyWith(category: null);
      case ParsedSearchChipKind.mode:
        updated = updated.copyWith(mode: null);
      case ParsedSearchChipKind.price:
        if (chip.key == 'priceMax') {
          updated = updated.copyWith(priceMax: null);
        } else if (chip.key == 'priceMin') {
          updated = updated.copyWith(priceMin: null);
        } else {
          updated = updated.copyWith(priceMin: null, priceMax: null);
        }
      case ParsedSearchChipKind.listingType:
        updated = updated.copyWith(listingType: null);
      case ParsedSearchChipKind.locality:
        updated = updated.copyWith(location: null);
      case ParsedSearchChipKind.condition:
        updated = updated.copyWith(condition: null);
      case ParsedSearchChipKind.attribute:
        final nextAttrs = Map<String, dynamic>.of(updated.attributes);
        nextAttrs.remove(chip.key);
        if (chip.key.startsWith('attr.')) {
          nextAttrs.remove(chip.key.substring(5));
        }
        updated = updated.copyWith(attributes: nextAttrs);
      case ParsedSearchChipKind.keyword:
        updated = updated.copyWith(remainingTextQuery: '');
      case ParsedSearchChipKind.unknown:
        break;
    }

    final nextChips = state.chips
        .where((c) => !(c.key == chip.key && c.kind == chip.kind))
        .toList(growable: false);

    _cancelSearch();
    final token = CancelToken();
    _searchToken = token;
    final generation = ++_searchGeneration;

    state = state.copyWith(
      parsedFilters: updated,
      chips: nextChips,
      isLoading: true,
      errorMessage: null,
    );

    await _runSearch(
      rawQuery: state.query,
      parsed: updated,
      cursor: null,
      generation: generation,
      token: token,
    );
  }

  /// Edits the parsed `priceMax` chip inline and re-runs `GET /v1/search`.
  Future<void> editPriceMax(int? nextPriceMax) async {
    final parsed = state.parsedFilters ?? const NlParsedFiltersDto();
    final updated = parsed.copyWith(priceMax: nextPriceMax);
    final nextChips = _synthesizeChipsFromParsed(updated);

    _cancelSearch();
    final token = CancelToken();
    _searchToken = token;
    final generation = ++_searchGeneration;

    state = state.copyWith(
      parsedFilters: updated,
      chips: nextChips,
      isLoading: true,
      errorMessage: null,
    );

    await _runSearch(
      rawQuery: state.query,
      parsed: updated,
      cursor: null,
      generation: generation,
      token: token,
    );
  }

  /// Removes a single recent search entry.
  Future<void> removeRecentSearch(String query) async {
    final next = await ref.read(recentSearchesStoreProvider).remove(query);
    if (!_disposed) {
      state = state.copyWith(recentSearches: next);
    }
  }

  /// Clears all saved recent searches.
  Future<void> clearRecentSearches() async {
    await ref.read(recentSearchesStoreProvider).clear();
    if (!_disposed) {
      state = state.copyWith(recentSearches: const <String>[]);
    }
  }

  /// Pushes active parsed filters into shared [discoveryFilterProvider] before
  /// handing off to `/explore` ("View on Map") or `/browse` ("Open in Browse").
  void applyToSharedDiscovery() {
    final parsed = state.parsedFilters;
    if (parsed != null) {
      ref.read(discoveryFilterProvider.notifier).applyParsedFilters(parsed);
    } else if (state.query.trim().isNotEmpty) {
      ref.read(discoveryFilterProvider.notifier).setQuery(state.query.trim());
    }
  }

  /// Loads the next page of search results using cursor pagination.
  Future<void> loadMore() async {
    if (state.isLoading || state.isLoadingMore || !state.hasMore) {
      return;
    }
    final cursor = state.nextCursor;
    if (cursor == null || cursor.isEmpty) {
      return;
    }
    final token = CancelToken();
    _searchToken = token;
    final generation = _searchGeneration;

    state = state.copyWith(isLoadingMore: true);
    await _runSearch(
      rawQuery: state.query,
      parsed: state.parsedFilters,
      cursor: cursor,
      generation: generation,
      token: token,
      append: true,
    );
  }

  Future<void> _runSearch({
    required String rawQuery,
    required NlParsedFiltersDto? parsed,
    required String? cursor,
    required int generation,
    required CancelToken token,
    bool append = false,
  }) async {
    final params = _buildSearchQueryParams(
      rawQuery: rawQuery,
      parsed: parsed,
      cursor: cursor,
    );

    try {
      final page = await ref.read(searchRepositoryProvider).searchListings(
            queryParameters: params,
            cancelToken: token,
          );
      if (_disposed || generation != _searchGeneration || token.isCancelled) {
        return;
      }

      List<ListingCardDto> nextItems;
      if (append) {
        final seen = <String>{for (final item in state.results) item.id};
        final merged = List<ListingCardDto>.of(state.results);
        for (final item in page.items) {
          if (seen.add(item.id)) {
            merged.add(item);
          }
        }
        nextItems = List<ListingCardDto>.unmodifiable(merged);
      } else {
        nextItems = List<ListingCardDto>.unmodifiable(page.items);
      }

      state = state.copyWith(
        results: nextItems,
        totalApprox: page.totalApprox ?? nextItems.length,
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
        isLoading: false,
        isLoadingMore: false,
        errorMessage: null,
      );
    } on DioException catch (e) {
      if (e.type == DioExceptionType.cancel || generation != _searchGeneration) {
        return;
      }
      state = state.copyWith(
        isLoading: false,
        isLoadingMore: false,
        errorMessage: e.message ?? 'Search failed',
      );
    } on Object catch (e) {
      if (generation != _searchGeneration) {
        return;
      }
      state = state.copyWith(
        isLoading: false,
        isLoadingMore: false,
        errorMessage: e.toString(),
      );
    }
  }

  Map<String, Object?> _buildSearchQueryParams({
    required String rawQuery,
    required NlParsedFiltersDto? parsed,
    required String? cursor,
  }) {
    final shared = ref.read(discoveryFilterProvider);
    final params = <String, Object?>{
      'limit': 20,
      'sort': SortOrder.relevance.wireValue,
      if (cursor != null && cursor.isNotEmpty) 'cursor': cursor,
    };

    if (parsed == null) {
      params['mode'] = shared.mode.wireKey;
      params['lat'] = shared.center.latitude;
      params['lng'] = shared.center.longitude;
      params['radiusKm'] = shared.radiusKm;
      if (rawQuery.trim().isNotEmpty) {
        params['q'] = rawQuery.trim();
      }
      return params;
    }

    params['mode'] = (parsed.mode?.wireValue ?? shared.mode.wireKey);
    if (parsed.category != null && parsed.category!.isNotEmpty) {
      params['category'] = parsed.category;
    }
    if (parsed.listingType != null) {
      params['listingType'] = parsed.listingType!.wireValue;
    }
    if (parsed.priceMin != null) {
      params['priceMin'] = parsed.priceMin;
    }
    if (parsed.priceMax != null) {
      params['priceMax'] = parsed.priceMax;
    }
    if (parsed.condition != null && parsed.condition!.isNotEmpty) {
      params['condition'] =
          parsed.condition!.map((c) => c.wireValue).join(',');
    }
    if (parsed.location != null) {
      params['lat'] = parsed.location!.lat;
      params['lng'] = parsed.location!.lng;
      params['radiusKm'] = parsed.location!.radiusKm.round().clamp(1, 50);
    } else {
      params['lat'] = shared.center.latitude;
      params['lng'] = shared.center.longitude;
      params['radiusKm'] = shared.radiusKm;
    }
    if (parsed.remainingTextQuery.trim().isNotEmpty) {
      params['q'] = parsed.remainingTextQuery.trim();
    }
    for (final entry in parsed.attributes.entries) {
      final rawKey = entry.key.startsWith('attr.')
          ? entry.key
          : 'attr.${entry.key}';
      final val = entry.value;
      if (val is Map) {
        if (val['min'] != null) {
          params['$rawKey.min'] = val['min'];
        }
        if (val['max'] != null) {
          params['$rawKey.max'] = val['max'];
        }
      } else if (val != null) {
        params[rawKey] = val;
      }
    }
    return params;
  }

  List<ParsedSearchChip> _synthesizeChipsFromParsed(NlParsedFiltersDto parsed) {
    final chips = <ParsedSearchChip>[];
    if (parsed.mode != null && parsed.mode != ModeKey.all) {
      chips.add(
        ParsedSearchChip(
          key: 'mode',
          kind: ParsedSearchChipKind.mode,
          label: SellOxModeKey.fromWire(parsed.mode!.wireValue).labelEn,
          value: parsed.mode!.wireValue,
        ),
      );
    }
    if (parsed.category != null && parsed.category!.isNotEmpty) {
      chips.add(
        ParsedSearchChip(
          key: 'category',
          kind: ParsedSearchChipKind.category,
          label: parsed.category!,
          value: parsed.category,
        ),
      );
    }
    if (parsed.priceMax != null) {
      chips.add(
        ParsedSearchChip(
          key: 'priceMax',
          kind: ParsedSearchChipKind.price,
          label: 'Under ₹${parsed.priceMax}',
          value: parsed.priceMax,
        ),
      );
    }
    if (parsed.priceMin != null) {
      chips.add(
        ParsedSearchChip(
          key: 'priceMin',
          kind: ParsedSearchChipKind.price,
          label: 'Above ₹${parsed.priceMin}',
          value: parsed.priceMin,
        ),
      );
    }
    if (parsed.location != null) {
      chips.add(
        ParsedSearchChip(
          key: 'locality',
          kind: ParsedSearchChipKind.locality,
          label: 'Near ${parsed.location!.name}',
          value: parsed.location!.name,
        ),
      );
    }
    for (final entry in parsed.attributes.entries) {
      final attrKey = entry.key.startsWith('attr.')
          ? entry.key
          : 'attr.${entry.key}';
      chips.add(
        ParsedSearchChip(
          key: attrKey,
          kind: ParsedSearchChipKind.attribute,
          label: '${entry.key}: ${entry.value}',
          value: entry.value,
        ),
      );
    }
    return List<ParsedSearchChip>.unmodifiable(chips);
  }

  void _cancelLocality() {
    final token = _localityToken;
    if (token != null && !token.isCancelled) {
      token.cancel('superseded');
    }
    _localityToken = null;
  }

  void _cancelSearch() {
    final token = _searchToken;
    if (token != null && !token.isCancelled) {
      token.cancel('superseded');
    }
    _searchToken = null;
  }
}

/// Canonical Riverpod provider for `SearchScreen`.
final searchControllerProvider =
    NotifierProvider<SearchController, SearchState>(
  SearchController.new,
);
