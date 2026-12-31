import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Canonical `SharedPreferences` keys for lightweight non-secret settings (`07 §9.3`).
///
/// Auth tokens MUST NEVER be stored in `SharedPreferences` (`00 D-20`).
abstract final class SellOxPrefKeys {
  static const String activeMode = 'sellox.active_mode';
  static const String locale = 'sellox.locale';
  static const String themeMode = 'sellox.theme_mode';
  static const String lowDataMode = 'sellox.low_data_mode';
  static const String onboardingCompleted = 'sellox.onboarding_completed';
  static const String recentSearches = 'sellox.recent_searches';
  static const String installDeviceId = 'sellox.install_device_id';
  static const String pendingReferralCode = 'sellox.pending_referral_code';
  static const String confirmExit = 'sellox_confirm_exit_v1';
  static const String languageFallbackNotice =
      'sellox_lang_fallback_notice_v1';
  static const String reviewSessionCount = 'sellox_review_session_count_v1';
  static const String reviewLastPromptAt = 'sellox_review_last_prompt_at_v1';
}

/// Async loader used during app bootstrap prior to `ProviderScope` override.
final sharedPreferencesFutureProvider = FutureProvider<SharedPreferences>((ref) {
  return SharedPreferences.getInstance();
});

/// Synchronously preloaded [SharedPreferences] instance injected via
/// `ProviderScope(overrides: [prefsProvider.overrideWithValue(prefs)])` in
/// `main.dart` (`07 §3.1`), eliminating cold-start mode/locale splash flicker.
final prefsProvider = Provider<SharedPreferences>((ref) {
  throw UnimplementedError(
    'prefsProvider must be overridden in ProviderScope with a preloaded '
    'SharedPreferences instance before reading synchronously.',
  );
});

/// Idiomatic alias for [prefsProvider].
final sharedPreferencesProvider = prefsProvider;

/// Persists whether Android back-press on the Explore tab shows the
/// "Exit Sell-Ox?" confirmation dialog (default `true`).
class ConfirmExitEnabledNotifier extends Notifier<bool> {
  @override
  bool build() {
    try {
      return ref.watch(prefsProvider).getBool(SellOxPrefKeys.confirmExit) ??
          true;
    } on UnimplementedError {
      return true;
    }
  }

  Future<void> setEnabled(bool enabled) async {
    state = enabled;
    try {
      await ref.read(prefsProvider).setBool(SellOxPrefKeys.confirmExit, enabled);
    } on UnimplementedError {
      // Allow in-memory toggle when prefsProvider is not overridden in tests.
    }
  }
}

final confirmExitEnabledProvider =
    NotifierProvider<ConfirmExitEnabledNotifier, bool>(
  ConfirmExitEnabledNotifier.new,
);

