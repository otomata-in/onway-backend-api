import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';

/// Canonical platform locales and availability gating.
abstract final class SellOxLocales {
  static const Locale english = Locale('en');
  static const Locale malayalam = Locale('ml');

  static final List<Locale> supported =
      SellOxLanguages.all.map((l) => l.locale).toList(growable: false);

  /// Normalizes a language tag (`hi`, `ta_IN`, `ml-IN`, etc.) to a supported [Locale].
  ///
  /// When [allowHidden] is `false` (default), incomplete (`LanguageStatus.hidden`)
  /// languages fall back to [fallback] (or [english] if [fallback] is hidden).
  static Locale fromCode(
    String? code, {
    bool allowHidden = false,
    Locale fallback = english,
  }) {
    final lang = SellOxLanguages.byCode(code);
    if (lang == null) {
      return SellOxLanguages.isAvailableCode(fallback.languageCode)
          ? fallback
          : english;
    }
    if (!allowHidden && !lang.isAvailable) {
      return SellOxLanguages.isAvailableCode(fallback.languageCode)
          ? fallback
          : english;
    }
    return lang.locale;
  }

  /// Resolves a startup locale from [persistedCode] and [deviceLocale].
  ///
  /// Returns `(locale, fallbackFromCode)`. When [persistedCode] refers to a
  /// hidden language, chooses Malayalam if the device locale is `ml`, else English.
  static ({Locale locale, String? fallbackFromCode}) resolveStartupLocale({
    required String? persistedCode,
    required Locale deviceLocale,
  }) {
    if (persistedCode == null || persistedCode.trim().isEmpty) {
      return (locale: english, fallbackFromCode: null);
    }
    final lang = SellOxLanguages.byCode(persistedCode);
    if (lang == null) {
      return (locale: english, fallbackFromCode: null);
    }
    if (lang.isAvailable) {
      return (locale: lang.locale, fallbackFromCode: null);
    }
    final fallback = deviceLocale.languageCode == 'ml' ? malayalam : english;
    return (locale: fallback, fallbackFromCode: lang.code);
  }
}

/// Optional persistence callback so `SharedPreferences` / `/v1/me` sync can be
/// injected by downstream storage/auth modules without coupling core L10n to I/O.
typedef LocaleChangedCallback = Future<void> Function(Locale locale);

final localePersistenceCallbackProvider = Provider<LocaleChangedCallback?>((ref) {
  return null;
});

final initialLocaleProvider = Provider<Locale>((ref) {
  return SellOxLocales.english;
});

/// Runtime application locale controller. Refuses hidden (incomplete) locales.
class LocaleNotifier extends Notifier<Locale> {
  @override
  Locale build() {
    return ref.watch(initialLocaleProvider);
  }

  /// Switches active UI locale to [next] if supported and available (100% translated).
  Future<void> setLocale(Locale next) async {
    final lang = SellOxLanguages.byCode(next.languageCode);
    if (lang == null || !lang.isAvailable) {
      return;
    }
    final resolved = lang.locale;
    if (state.languageCode == resolved.languageCode) {
      return;
    }
    state = resolved;
    final onPersist = ref.read(localePersistenceCallbackProvider);
    if (onPersist != null) {
      await onPersist(resolved);
    }
  }

  /// Sets locale from a wire language string (`'en'`, `'ml'`, etc.).
  Future<void> setLanguageCode(String code) async {
    await setLocale(SellOxLocales.fromCode(code));
  }

  /// Toggles directly between English (`en`) and Malayalam (`ml`).
  Future<void> toggleLocale() async {
    final target = state.languageCode == 'ml'
        ? SellOxLocales.english
        : SellOxLocales.malayalam;
    await setLocale(target);
  }
}

final localeProvider = NotifierProvider<LocaleNotifier, Locale>(
  LocaleNotifier.new,
);
