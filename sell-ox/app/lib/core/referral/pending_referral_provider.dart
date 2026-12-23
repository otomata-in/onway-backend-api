import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Persists an incoming `?ref=SX-XXXXXX` referral invite code across app
/// navigation and cold-start sign-in flows (`SharedPreferences`-backed with
/// safe in-memory fallback when `prefsProvider` is not overridden in unit tests).
class PendingReferralCodeNotifier extends Notifier<String?> {
  static final RegExp _validCodeChars = RegExp(r'^[A-Z0-9_-]{3,24}$');

  /// Normalizes a raw referral code (e.g. `sx-abc123` -> `SX-ABC123`), or
  /// returns `null` if blank / invalid.
  static String? sanitizeCode(String? rawCode) {
    if (rawCode == null) {
      return null;
    }
    final upper = rawCode.trim().toUpperCase();
    if (upper.isEmpty || !_validCodeChars.hasMatch(upper)) {
      return null;
    }
    return upper;
  }

  SharedPreferences? _tryReadPrefs() {
    try {
      return ref.read(prefsProvider);
    } on Object {
      return null;
    }
  }

  @override
  String? build() {
    final prefs = _tryReadPrefs();
    final stored = prefs?.getString(SellOxPrefKeys.pendingReferralCode);
    return sanitizeCode(stored);
  }

  /// Stores [rawCode] if valid, persisting to [SharedPreferences] when available.
  void setCode(String? rawCode) {
    final sanitized = sanitizeCode(rawCode);
    if (sanitized == null) {
      clear();
      return;
    }
    if (state == sanitized) {
      return;
    }
    state = sanitized;
    _tryReadPrefs()?.setString(SellOxPrefKeys.pendingReferralCode, sanitized);
  }

  /// Clears any stored pending referral code after authentication or dismissal.
  void clear() {
    state = null;
    _tryReadPrefs()?.remove(SellOxPrefKeys.pendingReferralCode);
  }
}

final pendingReferralCodeProvider =
    NotifierProvider<PendingReferralCodeNotifier, String?>(
  PendingReferralCodeNotifier.new,
);

