import 'package:flutter/material.dart';

/// 13-token dual-script (`en` + `ml`) typography scale (`06 §3.2`).
///
/// Enforces:
/// - `NotoSansMalayalam` fallback stack across all tokens
/// - `1.38–1.55` line-heights and zero positive tracking in Malayalam (`ml`) to
///   prevent clipping stacked conjuncts, vowel loops, and *chillu* glyphs
/// - `FontFeature.tabularFigures()` on monetary, pin, distance, and code tokens
@immutable
class SellOxTypography {
  const SellOxTypography({
    required this.displayLg,
    required this.h1,
    required this.h2,
    required this.h3,
    required this.title,
    required this.bodyLg,
    required this.body,
    required this.bodySm,
    required this.caption,
    required this.priceHero,
    required this.pricePin,
    required this.badge,
    required this.mono,
  });

  static const String displayFamily = 'PlusJakartaSans';
  static const String bodyFamily = 'PlusJakartaSans';
  static const String malayalamFamily = 'NotoSansMalayalam';
  static const String monoFamily = 'JetBrainsMono';

  static const List<String> sansFallback = <String>[
    malayalamFamily,
    'sans-serif',
  ];

  static const List<String> monoFallback = <String>[
    malayalamFamily,
    'monospace',
  ];

  static const TextHeightBehavior safeTextHeightBehavior = TextHeightBehavior(
    applyHeightToFirstAscent: false,
  );

  static final RegExp _malayalamBlockRegex = RegExp(r'[\u0D00-\u0D7F]');

  /// Returns `true` if [text] contains any glyph in the Malayalam Unicode block.
  static bool containsMalayalam(String text) => _malayalamBlockRegex.hasMatch(text);

  final TextStyle displayLg;
  final TextStyle h1;
  final TextStyle h2;
  final TextStyle h3;
  final TextStyle title;
  final TextStyle bodyLg;
  final TextStyle body;
  final TextStyle bodySm;
  final TextStyle caption;
  final TextStyle priceHero;
  final TextStyle pricePin;
  final TextStyle badge;
  final TextStyle mono;

  /// Builds the complete 13-token type ramp adapted for [locale] (`en` or `ml`).
  factory SellOxTypography.forLocale(
    Locale locale, {
    required Color inkPrimary,
    required Color inkSecondary,
    required Color inkMuted,
  }) {
    final isMl = locale.languageCode == 'ml';
    final primaryFamily = isMl ? malayalamFamily : displayFamily;
    const tabular = <FontFeature>[FontFeature.tabularFigures()];

    return SellOxTypography(
      displayLg: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 28,
        fontWeight: FontWeight.w700,
        height: isMl ? 1.42 : 1.20,
        letterSpacing: isMl ? 0.0 : -0.4,
        color: inkPrimary,
      ),
      h1: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 22,
        fontWeight: FontWeight.w700,
        height: isMl ? 1.42 : 1.25,
        letterSpacing: isMl ? 0.0 : -0.3,
        color: inkPrimary,
      ),
      h2: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 18,
        fontWeight: FontWeight.w700,
        height: isMl ? 1.44 : 1.28,
        letterSpacing: isMl ? 0.0 : -0.2,
        color: inkPrimary,
      ),
      h3: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 16,
        fontWeight: FontWeight.w600,
        height: isMl ? 1.45 : 1.30,
        letterSpacing: isMl ? 0.0 : -0.1,
        color: inkPrimary,
      ),
      title: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 15,
        fontWeight: FontWeight.w600,
        height: isMl ? 1.46 : 1.33,
        letterSpacing: 0.0,
        color: inkPrimary,
      ),
      bodyLg: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 16,
        fontWeight: FontWeight.w400,
        height: isMl ? 1.52 : 1.45,
        letterSpacing: 0.0,
        color: inkPrimary,
      ),
      body: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 14,
        fontWeight: FontWeight.w400,
        height: isMl ? 1.50 : 1.43,
        letterSpacing: 0.0,
        color: inkPrimary,
      ),
      bodySm: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 13,
        fontWeight: FontWeight.w400,
        height: isMl ? 1.48 : 1.38,
        letterSpacing: 0.0,
        color: inkSecondary,
      ),
      caption: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 12,
        fontWeight: FontWeight.w500,
        height: isMl ? 1.45 : 1.33,
        letterSpacing: isMl ? 0.0 : 0.1,
        color: inkMuted,
        fontFeatures: tabular,
      ),
      priceHero: TextStyle(
        fontFamily: displayFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 24,
        fontWeight: FontWeight.w800,
        height: isMl ? 1.42 : 1.15,
        letterSpacing: isMl ? 0.0 : -0.4,
        color: inkPrimary,
        fontFeatures: tabular,
      ),
      pricePin: TextStyle(
        fontFamily: displayFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 12,
        fontWeight: FontWeight.w700,
        height: isMl ? 1.42 : 1.15,
        letterSpacing: isMl ? 0.0 : -0.1,
        color: inkPrimary,
        fontFeatures: tabular,
      ),
      badge: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: sansFallback,
        fontSize: 11,
        fontWeight: FontWeight.w600,
        height: isMl ? 1.44 : 1.20,
        letterSpacing: isMl ? 0.0 : 0.2,
        color: inkPrimary,
      ),
      mono: TextStyle(
        fontFamily: monoFamily,
        fontFamilyFallback: monoFallback,
        fontSize: 12.5,
        fontWeight: FontWeight.w500,
        height: isMl ? 1.48 : 1.40,
        letterSpacing: 0.0,
        color: inkPrimary,
        fontFeatures: tabular,
      ),
    );
  }

  /// Maps Sell-Ox typography tokens onto Flutter's Material 3 [TextTheme].
  TextTheme toMaterialTextTheme() {
    return TextTheme(
      displayLarge: displayLg,
      headlineLarge: h1,
      headlineMedium: h2,
      headlineSmall: h3,
      titleLarge: h2,
      titleMedium: title,
      titleSmall: bodySm.copyWith(fontWeight: FontWeight.w600),
      bodyLarge: bodyLg,
      bodyMedium: body,
      bodySmall: bodySm,
      labelLarge: title,
      labelMedium: caption,
      labelSmall: badge,
    );
  }
}

/// Alias matching `SxTypography` references in `06_UI_DESIGN_SYSTEM.md`.
typedef SxTypography = SellOxTypography;
