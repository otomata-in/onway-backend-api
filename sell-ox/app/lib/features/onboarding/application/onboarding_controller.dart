import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:geolocator/geolocator.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/features/onboarding/domain/onboarding_state.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Preference key for the saved Explore origin JSON (`08 §2.5`).
const String _defaultExploreOriginPrefKey = 'sellox.default_explore_origin_v1';

/// Tracks whether the first-run onboarding carousel has been completed (`07 §4.3`).
class OnboardingCompletedNotifier extends Notifier<bool> {
  @override
  bool build() {
    final prefs = _tryReadPrefs();
    return prefs?.getBool(SellOxPrefKeys.onboardingCompleted) ?? false;
  }

  Future<void> markCompleted() async {
    state = true;
    final prefs = _tryReadPrefs();
    if (prefs != null) {
      await prefs.setBool(SellOxPrefKeys.onboardingCompleted, true);
    }
  }

  Future<void> reset() async {
    state = false;
    final prefs = _tryReadPrefs();
    if (prefs != null) {
      await prefs.setBool(SellOxPrefKeys.onboardingCompleted, false);
    }
  }

  SharedPreferences? _tryReadPrefs() {
    try {
      return ref.read(prefsProvider);
    } on UnimplementedError {
      return null;
    }
  }
}

final onboardingCompletedProvider =
    NotifierProvider<OnboardingCompletedNotifier, bool>(
  OnboardingCompletedNotifier.new,
);

/// Holds the persisted Explore map origin chosen during onboarding.
class DefaultExploreOriginNotifier extends Notifier<ExploreOrigin> {
  @override
  ExploreOrigin build() {
    final prefs = _tryReadPrefs();
    final raw = prefs?.getString(_defaultExploreOriginPrefKey);
    if (raw != null && raw.isNotEmpty) {
      try {
        final decoded = jsonDecode(raw);
        if (decoded is Map<Object?, Object?>) {
          return ExploreOrigin.fromJson(Map<String, Object?>.from(decoded));
        }
      } on FormatException {
        // Fall through to Technopark default.
      }
    }
    return ExploreOrigin.technoparkDefault;
  }

  Future<void> setOrigin(ExploreOrigin origin) async {
    state = origin;
    final prefs = _tryReadPrefs();
    if (prefs != null) {
      await prefs.setString(
        _defaultExploreOriginPrefKey,
        jsonEncode(origin.toJson()),
      );
    }
  }

  SharedPreferences? _tryReadPrefs() {
    try {
      return ref.read(prefsProvider);
    } on UnimplementedError {
      return null;
    }
  }
}

final defaultExploreOriginProvider =
    NotifierProvider<DefaultExploreOriginNotifier, ExploreOrigin>(
  DefaultExploreOriginNotifier.new,
);

/// Injectable foreground location requester so tests can stub GPS permissions.
abstract interface class OnboardingLocationRequester {
  Future<OnboardingGpsResult> requestSingleFix();

  Future<void> openAppSettings();
}

@immutable
class OnboardingGpsResult {
  const OnboardingGpsResult({
    this.origin,
    this.denied = false,
    this.deniedForever = false,
  });

  final ExploreOrigin? origin;
  final bool denied;
  final bool deniedForever;
}

class GeolocatorOnboardingRequester implements OnboardingLocationRequester {
  const GeolocatorOnboardingRequester();

  @override
  Future<OnboardingGpsResult> requestSingleFix() async {
    try {
      var permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        return const OnboardingGpsResult(denied: true, deniedForever: true);
      }
      if (permission == LocationPermission.denied) {
        return const OnboardingGpsResult(denied: true);
      }
      final position = await Geolocator.getCurrentPosition(
        locationSettings: const LocationSettings(
          accuracy: LocationAccuracy.medium,
          timeLimit: Duration(seconds: 8),
        ),
      );
      return OnboardingGpsResult(
        origin: ExploreOrigin(
          lat: position.latitude,
          lng: position.longitude,
          label: 'Current Location',
          source: LocationOriginSource.gps,
        ),
      );
    } on Object {
      return const OnboardingGpsResult(denied: true);
    }
  }

  @override
  Future<void> openAppSettings() async {
    try {
      await Geolocator.openAppSettings();
    } on Object {
      // Ignore if platform doesn't support opening settings.
    }
  }
}

final onboardingLocationRequesterProvider =
    Provider<OnboardingLocationRequester>((ref) {
  return const GeolocatorOnboardingRequester();
});

/// UI state for the 4-step Onboarding carousel (`08 §2.3–2.6`).
@immutable
class OnboardingState {
  const OnboardingState({
    this.stepIndex = 0,
    this.selectedModeKeys = const <String>{},
    this.origin = ExploreOrigin.technoparkDefault,
    this.isRequestingLocation = false,
    this.locationDenied = false,
    this.locationDeniedForever = false,
    this.isSearchingLocalities = false,
    this.localitySearchOffline = false,
    this.localitySearchError = false,
    this.localityQuery = '',
    this.localityResults = const <LocalityOption>[],
  });

  final int stepIndex;
  final Set<String> selectedModeKeys;
  final ExploreOrigin origin;
  final bool isRequestingLocation;
  final bool locationDenied;
  final bool locationDeniedForever;
  final bool isSearchingLocalities;
  final bool localitySearchOffline;
  final bool localitySearchError;
  final String localityQuery;
  final List<LocalityOption> localityResults;

  /// Resolves the initial `activeMode` from selected chips (`08 §2.4 Step 3`):
  /// - Exactly 1 selected mode -> that mode.
  /// - 0 or >= 2 selected modes -> `SellOxModeKey.all`.
  SellOxModeKey get resolvedActiveMode {
    if (selectedModeKeys.length == 1) {
      return SellOxModeKey.fromWire(selectedModeKeys.first);
    }
    return SellOxModeKey.all;
  }

  OnboardingState copyWith({
    int? stepIndex,
    Set<String>? selectedModeKeys,
    ExploreOrigin? origin,
    bool? isRequestingLocation,
    bool? locationDenied,
    bool? locationDeniedForever,
    bool? isSearchingLocalities,
    bool? localitySearchOffline,
    bool? localitySearchError,
    String? localityQuery,
    List<LocalityOption>? localityResults,
  }) {
    return OnboardingState(
      stepIndex: stepIndex ?? this.stepIndex,
      selectedModeKeys: selectedModeKeys ?? this.selectedModeKeys,
      origin: origin ?? this.origin,
      isRequestingLocation: isRequestingLocation ?? this.isRequestingLocation,
      locationDenied: locationDenied ?? this.locationDenied,
      locationDeniedForever:
          locationDeniedForever ?? this.locationDeniedForever,
      isSearchingLocalities:
          isSearchingLocalities ?? this.isSearchingLocalities,
      localitySearchOffline:
          localitySearchOffline ?? this.localitySearchOffline,
      localitySearchError: localitySearchError ?? this.localitySearchError,
      localityQuery: localityQuery ?? this.localityQuery,
      localityResults: localityResults ?? this.localityResults,
    );
  }
}

class OnboardingController extends Notifier<OnboardingState> {
  CancelToken? _localityCancelToken;
  Timer? _debounceTimer;
  bool _disposed = false;

  @override
  OnboardingState build() {
    _disposed = false;
    ref.onDispose(() {
      _disposed = true;
      _debounceTimer?.cancel();
      _localityCancelToken?.cancel('OnboardingController disposed');
    });
    return OnboardingState(
      origin: ref.read(defaultExploreOriginProvider),
    );
  }

  void setStep(int index) {
    final clamped = index.clamp(0, 3);
    if (state.stepIndex != clamped) {
      state = state.copyWith(stepIndex: clamped);
    }
  }

  void toggleMode(String modeKey) {
    final next = Set<String>.from(state.selectedModeKeys);
    if (next.contains(modeKey)) {
      next.remove(modeKey);
    } else {
      next.add(modeKey);
    }
    state = state.copyWith(selectedModeKeys: Set<String>.unmodifiable(next));
  }

  Future<bool> requestGpsLocation() async {
    state = state.copyWith(
      isRequestingLocation: true,
      locationDenied: false,
      locationDeniedForever: false,
    );
    final result =
        await ref.read(onboardingLocationRequesterProvider).requestSingleFix();
    if (_disposed) {
      return false;
    }
    if (result.origin != null) {
      await ref
          .read(defaultExploreOriginProvider.notifier)
          .setOrigin(result.origin!);
      state = state.copyWith(
        origin: result.origin,
        isRequestingLocation: false,
        locationDenied: false,
        locationDeniedForever: false,
      );
      return true;
    }
    state = state.copyWith(
      isRequestingLocation: false,
      locationDenied: result.denied,
      locationDeniedForever: result.deniedForever,
    );
    return false;
  }

  Future<void> openAppSettings() {
    return ref.read(onboardingLocationRequesterProvider).openAppSettings();
  }

  Future<void> useTechnoparkDefault() async {
    await ref
        .read(defaultExploreOriginProvider.notifier)
        .setOrigin(ExploreOrigin.technoparkDefault);
    if (!_disposed) {
      state = state.copyWith(
        origin: ExploreOrigin.technoparkDefault,
        locationDenied: false,
        locationDeniedForever: false,
      );
    }
  }

  Future<void> selectLocality(LocalityOption option) async {
    final origin = option.toExploreOrigin();
    await ref.read(defaultExploreOriginProvider.notifier).setOrigin(origin);
    if (!_disposed) {
      state = state.copyWith(
        origin: origin,
        localityQuery: option.name,
        locationDenied: false,
        locationDeniedForever: false,
      );
    }
  }

  void searchLocalitiesDebounced(String rawQuery) {
    _debounceTimer?.cancel();
    final query = rawQuery.trim();
    state = state.copyWith(
      localityQuery: rawQuery,
      localitySearchError: false,
    );
    if (query.isEmpty) {
      _localityCancelToken?.cancel('Cleared query');
      state = state.copyWith(
        isSearchingLocalities: false,
        localitySearchOffline: false,
        localityResults: const <LocalityOption>[],
      );
      return;
    }
    _debounceTimer = Timer(
      const Duration(milliseconds: 250),
      () => unawaited(searchLocalities(query)),
    );
  }

  Future<void> searchLocalities(String rawQuery) async {
    final query = rawQuery.trim();
    if (query.isEmpty) {
      return;
    }
    _localityCancelToken?.cancel('Superseded locality search');
    final cancelToken = CancelToken();
    _localityCancelToken = cancelToken;

    state = state.copyWith(
      isSearchingLocalities: true,
      localitySearchOffline: false,
      localitySearchError: false,
    );

    try {
      final dio = ref.read(apiDioProvider);
      final response = await dio.get<Object?>(
        Endpoints.localitiesSearch,
        queryParameters: <String, Object?>{
          'q': query,
          'limit': 10,
        },
        cancelToken: cancelToken,
        options: Options(extra: const <String, Object?>{'skipAuth': true}),
      );
      if (_disposed || cancelToken.isCancelled) {
        return;
      }
      final results = _parseLocalities(response.data);
      state = state.copyWith(
        isSearchingLocalities: false,
        localityResults: results,
        localitySearchOffline: false,
        localitySearchError: false,
      );
    } on DioException catch (err) {
      if (err.type == DioExceptionType.cancel || _disposed) {
        return;
      }
      final isOffline = err.type == DioExceptionType.connectionError ||
          err.type == DioExceptionType.connectionTimeout ||
          err.type == DioExceptionType.receiveTimeout;
      final q = query.toLowerCase();
      final filteredPresets = LocalityOption.offlinePresets
          .where((p) => p.name.toLowerCase().contains(q))
          .toList(growable: false);
      state = state.copyWith(
        isSearchingLocalities: false,
        localitySearchOffline: isOffline,
        localitySearchError: !isOffline,
        localityResults: isOffline
            ? (filteredPresets.isNotEmpty
                ? filteredPresets
                : LocalityOption.offlinePresets)
            : const <LocalityOption>[],
      );
    }
  }

  List<LocalityOption> _parseLocalities(Object? raw) {
    Object? listCandidate = raw;
    if (raw is Map<Object?, Object?>) {
      listCandidate = raw['data'] ?? raw['items'] ?? raw['localities'];
    }
    if (listCandidate is! List<Object?>) {
      return const <LocalityOption>[];
    }
    return listCandidate
        .whereType<Map<Object?, Object?>>()
        .map((item) => LocalityOption.fromJson(Map<String, Object?>.from(item)))
        .where((opt) => opt.name.isNotEmpty)
        .toList(growable: false);
  }

  /// Persists selected mode + onboarding completion and returns the resolved mode.
  Future<SellOxModeKey> completeOnboarding() async {
    final resolved = state.resolvedActiveMode;
    await ref.read(activeModeProvider.notifier).selectMode(resolved);
    await ref.read(onboardingCompletedProvider.notifier).markCompleted();
    return resolved;
  }
}

final onboardingControllerProvider =
    NotifierProvider<OnboardingController, OnboardingState>(
  OnboardingController.new,
);
