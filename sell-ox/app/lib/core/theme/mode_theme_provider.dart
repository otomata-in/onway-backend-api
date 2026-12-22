import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Canonical theme morphing duration (`260ms`) wired to `MaterialApp` /
/// `AnimatedContainer` (`07 §3.1`).
const Duration sellOxModeThemeAnimationDuration = Duration(milliseconds: 260);

/// Paired light and dark [ThemeData] resolved for the active mode and locale.
@immutable
class SellOxThemePair {
  const SellOxThemePair({
    required this.light,
    required this.dark,
  });

  final ThemeData light;
  final ThemeData dark;
}

/// Reactive Material 3 light [ThemeData] watching `(activeModeProvider, localeProvider)`
/// and live mode config metadata (`06 §2.4`, `07 §3.1`).
final lightModeThemeProvider = Provider<ThemeData>((ref) {
  final activeMode = ref.watch(activeModeProvider);
  final locale = ref.watch(localeProvider);
  final modeDef = ref.watch(
    modeConfigProvider.select((catalog) => catalog.modeFor(activeMode)),
  );

  return buildSellOxTheme(
    modeKey: activeMode.wireKey,
    brightness: Brightness.light,
    locale: locale,
    serverPrimaryHex: modeDef.themePrimary,
    defaultRadiusKm: modeDef.defaultRadiusKm,
  );
});

/// Reactive Material 3 dark [ThemeData] watching `(activeModeProvider, localeProvider)`
/// and live mode config metadata (`06 §2.4`, `07 §3.1`).
final darkModeThemeProvider = Provider<ThemeData>((ref) {
  final activeMode = ref.watch(activeModeProvider);
  final locale = ref.watch(localeProvider);
  final modeDef = ref.watch(
    modeConfigProvider.select((catalog) => catalog.modeFor(activeMode)),
  );

  return buildSellOxTheme(
    modeKey: activeMode.wireKey,
    brightness: Brightness.dark,
    locale: locale,
    serverPrimaryHex: modeDef.themePrimary,
    defaultRadiusKm: modeDef.defaultRadiusKm,
  );
});

/// Combined `(light, dark)` theme pair provider for root `MaterialApp.router` binding.
final modeThemeProvider = Provider<SellOxThemePair>((ref) {
  return SellOxThemePair(
    light: ref.watch(lightModeThemeProvider),
    dark: ref.watch(darkModeThemeProvider),
  );
});
