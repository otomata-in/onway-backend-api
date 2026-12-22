import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

/// Canonical bilingual locales supported from day one (`00 D-24`).
abstract final class SellOxLocales {
  static const Locale english = Locale('en');
  static const Locale malayalam = Locale('ml');

  static const List<Locale> supported = <Locale>[
    english,
    malayalam,
  ];

  /// Normalizes a language tag (`en`, `ml`, `ml_IN`, etc.) to a supported [Locale].
  static Locale fromCode(String? code) {
    if (code == null || code.isEmpty) {
      return english;
    }
    final normalized = code.trim().toLowerCase();
    if (normalized == 'ml' || normalized.startsWith('ml_') || normalized.startsWith('ml-')) {
      return malayalam;
    }
    return english;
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

/// Runtime application locale controller (`Locale('en')` | `Locale('ml')`).
class LocaleNotifier extends Notifier<Locale> {
  @override
  Locale build() {
    return ref.watch(initialLocaleProvider);
  }

  /// Switches active UI locale to [next] if supported (`en` or `ml`).
  Future<void> setLocale(Locale next) async {
    final resolved = SellOxLocales.fromCode(next.languageCode);
    if (state.languageCode == resolved.languageCode) {
      return;
    }
    state = resolved;
    final onPersist = ref.read(localePersistenceCallbackProvider);
    if (onPersist != null) {
      await onPersist(resolved);
    }
  }

  /// Sets locale from a wire language string (`'en'` or `'ml'`).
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
