import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Monotonically increasing counter incremented strictly on user-initiated or
/// programmatic mode switches (`07 §3.2`).
///
/// Explore and Browse facet controllers watch [modeSwitchEpochProvider] to
/// reset mode-scoped filters (`categoryKey`, `attr.*`, `listingType`, `radiusKm`)
/// while leaving Sell drafts (`sellDraftControllerProvider(draftId)`) and Chat
/// threads (`chatThreadControllerProvider(conversationId)`) completely untouched.
final modeSwitchEpochProvider = StateProvider<int>((ref) => 0);

/// Persisted active marketplace mode controller (`07 §3.1–3.2`).
class ActiveModeNotifier extends Notifier<SellOxModeKey> {
  @override
  SellOxModeKey build() {
    final prefs = _tryReadPrefs();
    final persistedWire = prefs?.getString(SellOxPrefKeys.activeMode);
    final candidate = SellOxModeKey.tryFromWire(persistedWire);
    if (candidate == null) {
      return SellOxModeKey.all;
    }

    // Only restore an enabled MVP (or server-enabled) mode on cold start.
    if (candidate.isMvp || _isServerModeEnabled(candidate)) {
      return candidate;
    }
    return SellOxModeKey.all;
  }

  /// Current mode-switch epoch value (`0` prior to any switch).
  int get modeSwitchEpoch => ref.read(modeSwitchEpochProvider);

  /// Switches the active mode to [next], persists to `SharedPreferences`, and
  /// increments [modeSwitchEpochProvider] when the mode changes.
  ///
  /// Disabled Phase 3 modes are ignored (`returns false`) unless explicitly
  /// enabled in [modeConfigProvider] or [allowDisabled] is `true`.
  Future<bool> selectMode(
    SellOxModeKey next, {
    bool allowDisabled = false,
  }) async {
    final isEnabled =
        allowDisabled || next.isMvp || _isServerModeEnabled(next);
    if (!isEnabled) {
      return false;
    }
    if (state == next) {
      return false;
    }

    state = next;
    ref.read(modeSwitchEpochProvider.notifier).state++;

    final prefs = _tryReadPrefs();
    if (prefs != null) {
      await prefs.setString(SellOxPrefKeys.activeMode, next.wireKey);
    }
    return true;
  }

  /// Convenience helper accepting a wire mode key string (e.g. `'real_estate'`).
  Future<bool> selectByWireKey(
    String wireKey, {
    bool allowDisabled = false,
  }) async {
    final parsed = SellOxModeKey.tryFromWire(wireKey);
    if (parsed == null) {
      return false;
    }
    return selectMode(parsed, allowDisabled: allowDisabled);
  }

  bool _isServerModeEnabled(SellOxModeKey key) {
    final catalog = ref.read(modeConfigProvider);
    for (final mode in catalog.modes) {
      if (mode.key == key.wireKey) {
        return mode.enabled;
      }
    }
    return key.isMvp;
  }

  SharedPreferences? _tryReadPrefs() {
    try {
      return ref.read(prefsProvider);
    } on UnimplementedError {
      return null;
    }
  }
}

/// Global active marketplace mode provider (`default: SellOxModeKey.all`).
final activeModeProvider = NotifierProvider<ActiveModeNotifier, SellOxModeKey>(
  ActiveModeNotifier.new,
);
