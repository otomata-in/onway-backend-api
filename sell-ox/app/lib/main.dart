import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/app.dart';
import 'package:sellox/core/auth/token_vault.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/telemetry/crash_reporter.dart';
import 'package:shared_preferences/shared_preferences.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Android 15 (API 35) edge-to-edge system bar configuration (`PS-06`).
  await SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(
    const SystemUiOverlayStyle(
      statusBarColor: Colors.transparent,
      systemNavigationBarColor: Colors.transparent,
      systemNavigationBarContrastEnforced: false,
    ),
  );

  // Pure-Dart zero-PII crash telemetry hooks (`PS-06`).
  SellOxCrashReporter.install();

  final prefs = await SharedPreferences.getInstance();
  final persistedLang = prefs.getString(SellOxPrefKeys.locale);
  final deviceLocale = WidgetsBinding.instance.platformDispatcher.locale;
  final resolved = SellOxLocales.resolveStartupLocale(
    persistedCode: persistedLang,
    deviceLocale: deviceLocale,
  );
  if (resolved.fallbackFromCode != null) {
    await prefs.setString(SellOxPrefKeys.locale, resolved.locale.languageCode);
    await prefs.setString(
      SellOxPrefKeys.languageFallbackNotice,
      resolved.fallbackFromCode!,
    );
  }
  final initialLocale = resolved.locale;

  runApp(
    ProviderScope(
      overrides: <Override>[
        tokenVaultStoreDelegateOverride,
        prefsProvider.overrideWithValue(prefs),
        initialLocaleProvider.overrideWithValue(initialLocale),
        localePersistenceCallbackProvider.overrideWithValue(
          (Locale next) async {
            await prefs.setString(SellOxPrefKeys.locale, next.languageCode);
          },
        ),
      ],
      child: const SellOxApp(),
    ),
  );
}
