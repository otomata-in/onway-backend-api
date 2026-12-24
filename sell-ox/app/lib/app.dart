import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/fallback_delegates.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/core/realtime/push_router.dart';
import 'package:sellox/core/realtime/realtime_controller.dart';
import 'package:sellox/core/router/app_router.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/mode_theme_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/widgets/sx_force_update_gate.dart';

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
/// Material 3 theming, bilingual `en`/`ml` localizations, Socket.IO `/rt`
/// lifecycle observation, and FCM [PushRouter] wiring (`07 §3.1`, `07 §4`, `07 §9`).
class SellOxApp extends ConsumerStatefulWidget {
  const SellOxApp({super.key});

  @override
  ConsumerState<SellOxApp> createState() => _SellOxAppState();
}

class _SellOxAppState extends ConsumerState<SellOxApp>
    with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    ref.read(realtimeControllerProvider).onAppLifecycleStateChanged(state);
  }

  @override
  Widget build(BuildContext context) {
    final router = ref.watch(appRouterProvider);
    final locale = ref.watch(localeProvider);
    final themePair = ref.watch(modeThemeProvider);
    final themeMode = ref.watch(themeModeSettingProvider);

    // Keep realtime socket lifecycle and FCM push router wired to the app shell.
    ref.watch(realtimeControllerProvider);
    ref.watch(pushRouterProvider);

    return MaterialApp.router(
      debugShowCheckedModeBanner: false,
      onGenerateTitle: (BuildContext ctx) => AppLocalizations.of(ctx).appTitle,
      routerConfig: router,
      locale: locale,
      supportedLocales: AppLocalizations.supportedLocales,
      localizationsDelegates: <LocalizationsDelegate<dynamic>>[
        AppLocalizations.delegate,
        ...sellOxFrameworkDelegates,
      ],
      theme: themePair.light,
      darkTheme: themePair.dark,
      themeMode: themeMode,
      themeAnimationDuration: sellOxModeThemeAnimationDuration,
      themeAnimationCurve: SellOxCurves.modeSwitch,
      builder: (BuildContext context, Widget? child) {
        return Directionality(
          textDirection: SellOxLanguages.isRtl(locale.languageCode)
              ? TextDirection.rtl
              : TextDirection.ltr,
          child: SxForceUpdateGate(
            child: child ?? const SizedBox.shrink(),
          ),
        );
      },
    );
  }
}
