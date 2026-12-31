import 'package:flutter/material.dart';

/// Per-script font family, fallback stack, line-height, and tracking metrics.
@immutable
class ScriptMetrics {
  const ScriptMetrics({
    required this.primaryFamily,
    required this.fallbackFamilies,
    required this.lineHeight,
    required this.letterSpacing,
    this.isLatin = false,
  });

  final String primaryFamily;
  final List<String> fallbackFamilies;
  final double lineHeight;
  final double letterSpacing;
  final bool isLatin;

  static const ScriptMetrics latin = ScriptMetrics(
    primaryFamily: SellOxTypography.displayFamily,
    fallbackFamilies: SellOxTypography.sansFallback,
    lineHeight: 1.20,
    letterSpacing: 0.0,
    isLatin: true,
  );

  static const ScriptMetrics malayalam = ScriptMetrics(
    primaryFamily: SellOxTypography.malayalamFamily,
    fallbackFamilies: SellOxTypography.sansFallback,
    lineHeight: 1.42,
    letterSpacing: 0.0,
  );

  static const ScriptMetrics indic = ScriptMetrics(
    primaryFamily: SellOxTypography.displayFamily,
    fallbackFamilies: SellOxTypography.sansFallback,
    lineHeight: 1.42,
    letterSpacing: 0.0,
  );

  static const ScriptMetrics olChiki = ScriptMetrics(
    primaryFamily: SellOxTypography.olChikiFamily,
    fallbackFamilies: SellOxTypography.sansFallback,
    lineHeight: 1.35,
    letterSpacing: 0.0,
  );

  static const ScriptMetrics meeteiMayek = ScriptMetrics(
    primaryFamily: SellOxTypography.meeteiMayekFamily,
    fallbackFamilies: SellOxTypography.sansFallback,
    lineHeight: 1.40,
    letterSpacing: 0.0,
  );

  static const ScriptMetrics persoArabic = ScriptMetrics(
    primaryFamily: SellOxTypography.displayFamily,
    fallbackFamilies: SellOxTypography.sansFallback,
    lineHeight: 1.60,
    letterSpacing: 0.0,
  );

  static const Set<String> _indicCodes = <String>{
    'hi',
    'mr',
    'mai',
    'ne',
    'kok',
    'doi',
    'brx',
    'sa',
    'bn',
    'as',
    'ta',
    'te',
    'kn',
    'gu',
    'pa',
    'or',
  };

  static const Set<String> _persoArabicCodes = <String>{
    'ur',
    'ks',
    'sd',
  };

  /// Returns script typography metrics for a BCP-47 language [code].
  static ScriptMetrics forLanguage(String code) {
    final normalized = code.trim().toLowerCase().split(RegExp(r'[-_]')).first;
    if (normalized == 'ml') return malayalam;
    if (normalized == 'sat') return olChiki;
    if (normalized == 'mni') return meeteiMayek;
    if (_persoArabicCodes.contains(normalized)) return persoArabic;
    if (_indicCodes.contains(normalized)) return indic;
    return latin;
  }
}

/// 13-token multi-script typography scale (`06 §3.2`).
///
/// Enforces:
/// - Bundled `NotoSansMalayalam`, `NotoSansOlChiki`, and `NotoSansMeeteiMayek`
///   families and fallback stacks across all tokens
/// - Per-script line-heights and zero positive tracking for non-Latin scripts
///   to prevent clipping stacked conjuncts, vowel loops, and *chillu* glyphs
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
  static const String olChikiFamily = 'NotoSansOlChiki';
  static const String meeteiMayekFamily = 'NotoSansMeeteiMayek';
  static const String monoFamily = 'JetBrainsMono';

  static const List<String> sansFallback = <String>[
    malayalamFamily,
    olChikiFamily,
    meeteiMayekFamily,
    'sans-serif',
  ];

  static const List<String> monoFallback = <String>[
    malayalamFamily,
    olChikiFamily,
    meeteiMayekFamily,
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

  /// Builds the complete 13-token type ramp adapted for [locale] using [ScriptMetrics].
  factory SellOxTypography.forLocale(
    Locale locale, {
    required Color inkPrimary,
    required Color inkSecondary,
    required Color inkMuted,
  }) {
    final metrics = ScriptMetrics.forLanguage(locale.languageCode);
    final isLatin = metrics.isLatin;
    final primaryFamily = metrics.primaryFamily;
    final fallbacks = metrics.fallbackFamilies;
    const tabular = <FontFeature>[FontFeature.tabularFigures()];

    double h(double latinHeight, [double scriptExtra = 0.0]) =>
        isLatin ? latinHeight : metrics.lineHeight + scriptExtra;
    double ls(double latinTracking) =>
        isLatin ? latinTracking : metrics.letterSpacing;

    return SellOxTypography(
      displayLg: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 28,
        fontWeight: FontWeight.w700,
        height: h(1.20),
        letterSpacing: ls(-0.4),
        color: inkPrimary,
      ),
      h1: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 22,
        fontWeight: FontWeight.w700,
        height: h(1.25),
        letterSpacing: ls(-0.3),
        color: inkPrimary,
      ),
      h2: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 18,
        fontWeight: FontWeight.w700,
        height: h(1.28, 0.02),
        letterSpacing: ls(-0.2),
        color: inkPrimary,
      ),
      h3: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 16,
        fontWeight: FontWeight.w600,
        height: h(1.30, 0.03),
        letterSpacing: ls(-0.1),
        color: inkPrimary,
      ),
      title: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 15,
        fontWeight: FontWeight.w600,
        height: h(1.33, 0.04),
        letterSpacing: 0.0,
        color: inkPrimary,
      ),
      bodyLg: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 16,
        fontWeight: FontWeight.w400,
        height: h(1.45, 0.10),
        letterSpacing: 0.0,
        color: inkPrimary,
      ),
      body: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 14,
        fontWeight: FontWeight.w400,
        height: h(1.43, 0.08),
        letterSpacing: 0.0,
        color: inkPrimary,
      ),
      bodySm: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 13,
        fontWeight: FontWeight.w400,
        height: h(1.38, 0.06),
        letterSpacing: 0.0,
        color: inkSecondary,
      ),
      caption: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 12,
        fontWeight: FontWeight.w500,
        height: h(1.33, 0.03),
        letterSpacing: ls(0.1),
        color: inkMuted,
        fontFeatures: tabular,
      ),
      priceHero: TextStyle(
        fontFamily: displayFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 24,
        fontWeight: FontWeight.w800,
        height: h(1.15),
        letterSpacing: ls(-0.4),
        color: inkPrimary,
        fontFeatures: tabular,
      ),
      pricePin: TextStyle(
        fontFamily: displayFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 12,
        fontWeight: FontWeight.w700,
        height: h(1.15),
        letterSpacing: ls(-0.1),
        color: inkPrimary,
        fontFeatures: tabular,
      ),
      badge: TextStyle(
        fontFamily: primaryFamily,
        fontFamilyFallback: fallbacks,
        fontSize: 11,
        fontWeight: FontWeight.w600,
        height: h(1.20, 0.02),
        letterSpacing: ls(0.2),
        color: inkPrimary,
      ),
      mono: TextStyle(
        fontFamily: monoFamily,
        fontFamilyFallback: monoFallback,
        fontSize: 12.5,
        fontWeight: FontWeight.w500,
        height: h(1.40, 0.06),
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
