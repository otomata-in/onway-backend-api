import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';

/// Persisted light / dark / system theme mode preference (`07 §3.1`).
class ThemeModeSettingNotifier extends Notifier<ThemeMode> {
  @override
  ThemeMode build() {
    try {
      final raw = ref.read(prefsProvider).getString(SellOxPrefKeys.themeMode);
      return switch (raw) {
        'light' => ThemeMode.light,
        'dark' => ThemeMode.dark,
        _ => ThemeMode.system,
      };
    } on UnimplementedError {
      return ThemeMode.system;
    }
  }

  Future<void> setThemeMode(ThemeMode mode) async {
    state = mode;
    try {
      final value = switch (mode) {
        ThemeMode.light => 'light',
        ThemeMode.dark => 'dark',
        ThemeMode.system => 'system',
      };
      await ref.read(prefsProvider).setString(SellOxPrefKeys.themeMode, value);
    } on UnimplementedError {
      // Ignore in tests without prefsProvider override.
    }
  }
}

final themeModeSettingProvider =
    NotifierProvider<ThemeModeSettingNotifier, ThemeMode>(
  ThemeModeSettingNotifier.new,
);

/// Root Sell-Ox application widget binding `GoRouter`, mode/locale-driven
/// Material 3 theming, and bilingual `en`/`ml` localizations (`07 §3.1`, `07 §4`).
class SellOxApp extends ConsumerWidget {
  const SellOxApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);
    final locale = ref.watch(localeProvider);
    final themePair = ref.watch(modeThemeProvider);
    final themeMode = ref.watch(themeModeSettingProvider);

    return MaterialApp.router(
      debugShowCheckedModeBanner: false,
      onGenerateTitle: (BuildContext ctx) => AppLocalizations.of(ctx).appTitle,
      routerConfig: router,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      theme: themePair.light,
      darkTheme: themePair.dark,
      themeMode: themeMode,
      themeAnimationDuration: sellOxModeThemeAnimationDuration,
      themeAnimationCurve: SellOxCurves.modeSwitch,
    );
  }
}
