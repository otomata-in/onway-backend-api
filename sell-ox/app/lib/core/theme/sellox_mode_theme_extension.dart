import 'dart:math' as math;

import 'package:flutter/material.dart';

import 'sellox_colors.dart';
import 'sellox_typography.dart';

/// Immutable raw definition for a canonical mode palette (`00 §4.1`, `06 §2.2`).
@immutable
class _ModePaletteSpec {
  const _ModePaletteSpec({
    required this.modeKey,
    required this.defaultRadiusKm,
    required this.iconKey,
    required this.icon,
    required this.primaryLight,
    required this.primarySoftLight,
    required this.primaryDarkLight,
    required this.ctaBgLight,
    required this.onPrimaryLight,
    required this.badgeTextLight,
    required this.gradientEndLight,
    required this.darkPrimary,
    required this.darkPrimarySoft,
    required this.darkBadgeText,
  });

  final String modeKey;
  final int defaultRadiusKm;
  final String iconKey;
  final IconData icon;

  final Color primaryLight;
  final Color primarySoftLight;
  final Color primaryDarkLight;
  final Color ctaBgLight;
  final Color onPrimaryLight;
  final Color badgeTextLight;
  final Color gradientEndLight;

  final Color darkPrimary;
  final Color darkPrimarySoft;
  final Color darkBadgeText;
}

/// Per-mode Material 3 [ThemeExtension] encoding all 11 canonical modes from
/// `00 §4.1` and `06 §2.2`, including WCAG 2.1 AA `ctaBg` contrast step-downs
/// and dark-mode overrides.
@immutable
class SellOxModeThemeExtension extends ThemeExtension<SellOxModeThemeExtension> {
  const SellOxModeThemeExtension({
    required this.modeKey,
    required this.defaultRadiusKm,
    required this.iconKey,
    required this.icon,
    required this.primary,
    required this.primarySoft,
    required this.primaryDark,
    required this.ctaBg,
    required this.onPrimary,
    required this.pinBg,
    required this.pinBorder,
    required this.badgeBg,
    required this.badgeText,
    required this.gradientStart,
    required this.gradientEnd,
    required this.canvas,
    required this.surface,
    required this.surfaceMuted,
    required this.surfaceElevated,
    required this.inkPrimary,
    required this.inkSecondary,
    required this.inkMuted,
    required this.borderSubtle,
    required this.borderStrong,
    required this.typography,
  });

  final String modeKey;
  final int defaultRadiusKm;
  final String iconKey;
  final IconData icon;

  /// Canonical `00 §4.1` brand primary (light) or luminous `darkPrimary` (dark).
  final Color primary;

  /// Soft mode-tinted container background.
  final Color primarySoft;

  /// Pressed / dark step-down shade.
  final Color primaryDark;

  /// WCAG AA (`>= 4.5:1`) solid fill for filled CTAs and selected pins with small text.
  final Color ctaBg;

  /// High-contrast foreground text/icon color on [ctaBg].
  final Color onPrimary;

  /// Unselected map price pin background fill.
  final Color pinBg;

  /// Unselected map price pin border color.
  final Color pinBorder;

  /// Mode badge pill fill.
  final Color badgeBg;

  /// Mode badge pill foreground text (`>= 4.5:1` on [badgeBg]).
  final Color badgeText;

  final Color gradientStart;
  final Color gradientEnd;

  // Brightness-resolved neutral tokens
  final Color canvas;
  final Color surface;
  final Color surfaceMuted;
  final Color surfaceElevated;
  final Color inkPrimary;
  final Color inkSecondary;
  final Color inkMuted;
  final Color borderSubtle;
  final Color borderStrong;

  /// Dual-script (`en`/`ml`) 13-token typography scale.
  final SellOxTypography typography;

  /// All 11 canonical mode keys in display order (`00 §4.1`).
  static const List<String> canonicalModeKeys = <String>[
    'all',
    'real_estate',
    'motors',
    'gadgets',
    'appliances',
    'furniture',
    'fashion',
    'hobbies',
    'pets',
    'commercial',
    'free',
  ];

  /// 6 MVP enabled mode keys (`00 D-11`, `00 §4.1`).
  static const List<String> mvpModeKeys = <String>[
    'all',
    'real_estate',
    'motors',
    'gadgets',
    'appliances',
    'furniture',
  ];

  static const Map<String, _ModePaletteSpec> _specs = <String, _ModePaletteSpec>{
    'all': _ModePaletteSpec(
      modeKey: 'all',
      defaultRadiusKm: 5,
      iconKey: 'ox_all',
      icon: Icons.grid_view_rounded,
      primaryLight: Color(0xFF4F46E5),
      primarySoftLight: Color(0xFFEEF2FF),
      primaryDarkLight: Color(0xFF3730A3),
      ctaBgLight: Color(0xFF4F46E5),
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF3730A3),
      gradientEndLight: Color(0xFF6366F1),
      darkPrimary: Color(0xFF818CF8),
      darkPrimarySoft: Color(0xFF1E1B4B),
      darkBadgeText: Color(0xFFC7D2FE),
    ),
    'real_estate': _ModePaletteSpec(
      modeKey: 'real_estate',
      defaultRadiusKm: 10,
      iconKey: 'home_work',
      icon: Icons.home_work_rounded,
      primaryLight: Color(0xFF059669),
      primarySoftLight: Color(0xFFECFDF5),
      primaryDarkLight: Color(0xFF047857),
      ctaBgLight: Color(0xFF047857), // AA step-down (5.48:1 with #FFFFFF)
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF065F46),
      gradientEndLight: Color(0xFF10B981),
      darkPrimary: Color(0xFF34D399),
      darkPrimarySoft: Color(0xFF064E3B),
      darkBadgeText: Color(0xFFA7F3D0),
    ),
    'motors': _ModePaletteSpec(
      modeKey: 'motors',
      defaultRadiusKm: 15,
      iconKey: 'directions_car',
      icon: Icons.directions_car_rounded,
      primaryLight: Color(0xFFDC2626),
      primarySoftLight: Color(0xFFFEF2F2),
      primaryDarkLight: Color(0xFFB91C1C),
      ctaBgLight: Color(0xFFDC2626),
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF991B1B),
      gradientEndLight: Color(0xFFEF4444),
      darkPrimary: Color(0xFFF87171),
      darkPrimarySoft: Color(0xFF450A0A),
      darkBadgeText: Color(0xFFFECACA),
    ),
    'gadgets': _ModePaletteSpec(
      modeKey: 'gadgets',
      defaultRadiusKm: 5,
      iconKey: 'smartphone',
      icon: Icons.smartphone_rounded,
      primaryLight: Color(0xFF7C3AED),
      primarySoftLight: Color(0xFFF5F3FF),
      primaryDarkLight: Color(0xFF6D28D9),
      ctaBgLight: Color(0xFF7C3AED),
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF5B21B6),
      gradientEndLight: Color(0xFF8B5CF6),
      darkPrimary: Color(0xFFA78BFA),
      darkPrimarySoft: Color(0xFF2E1065),
      darkBadgeText: Color(0xFFDDD6FE),
    ),
    'appliances': _ModePaletteSpec(
      modeKey: 'appliances',
      defaultRadiusKm: 5,
      iconKey: 'kitchen',
      icon: Icons.kitchen_rounded,
      primaryLight: Color(0xFF0891B2),
      primarySoftLight: Color(0xFFECFEFF),
      primaryDarkLight: Color(0xFF0E7490),
      ctaBgLight: Color(0xFF0E7490), // AA step-down (5.36:1 with #FFFFFF)
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF155E75),
      gradientEndLight: Color(0xFF06B6D4),
      darkPrimary: Color(0xFF22D3EE),
      darkPrimarySoft: Color(0xFF083344),
      darkBadgeText: Color(0xFFA5F3FC),
    ),
    'furniture': _ModePaletteSpec(
      modeKey: 'furniture',
      defaultRadiusKm: 5,
      iconKey: 'chair',
      icon: Icons.chair_rounded,
      primaryLight: Color(0xFFB45309),
      primarySoftLight: Color(0xFFFFFBEB),
      primaryDarkLight: Color(0xFF92400E),
      ctaBgLight: Color(0xFFB45309),
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF78350F),
      gradientEndLight: Color(0xFFD97706),
      darkPrimary: Color(0xFFFBBF24),
      darkPrimarySoft: Color(0xFF451A03),
      darkBadgeText: Color(0xFFFDE68A),
    ),
    'fashion': _ModePaletteSpec(
      modeKey: 'fashion',
      defaultRadiusKm: 5,
      iconKey: 'checkroom',
      icon: Icons.checkroom_rounded,
      primaryLight: Color(0xFFDB2777),
      primarySoftLight: Color(0xFFFDF2F8),
      primaryDarkLight: Color(0xFFBE185D),
      ctaBgLight: Color(0xFFDB2777),
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF9D174D),
      gradientEndLight: Color(0xFFEC4899),
      darkPrimary: Color(0xFFF472B6),
      darkPrimarySoft: Color(0xFF500724),
      darkBadgeText: Color(0xFFFBCFE8),
    ),
    'hobbies': _ModePaletteSpec(
      modeKey: 'hobbies',
      defaultRadiusKm: 10,
      iconKey: 'sports_esports',
      icon: Icons.sports_esports_rounded,
      primaryLight: Color(0xFF0D9488),
      primarySoftLight: Color(0xFFF0FDFA),
      primaryDarkLight: Color(0xFF0F766E),
      ctaBgLight: Color(0xFF0F766E), // AA step-down (5.47:1 with #FFFFFF)
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF115E59),
      gradientEndLight: Color(0xFF14B8A6),
      darkPrimary: Color(0xFF2DD4BF),
      darkPrimarySoft: Color(0xFF042F2E),
      darkBadgeText: Color(0xFF99F6E4),
    ),
    'pets': _ModePaletteSpec(
      modeKey: 'pets',
      defaultRadiusKm: 15,
      iconKey: 'pets',
      icon: Icons.pets_rounded,
      primaryLight: Color(0xFFD97706),
      primarySoftLight: Color(0xFFFFFBEB),
      primaryDarkLight: Color(0xFFB45309),
      ctaBgLight: Color(0xFFB45309), // AA step-down (5.02:1 with #FFFFFF)
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF92400E),
      gradientEndLight: Color(0xFFF59E0B),
      darkPrimary: Color(0xFFFBBF24),
      darkPrimarySoft: Color(0xFF451A03),
      darkBadgeText: Color(0xFFFDE68A),
    ),
    'commercial': _ModePaletteSpec(
      modeKey: 'commercial',
      defaultRadiusKm: 25,
      iconKey: 'factory',
      icon: Icons.factory_rounded,
      primaryLight: Color(0xFF475569),
      primarySoftLight: Color(0xFFF1F5F9),
      primaryDarkLight: Color(0xFF334155),
      ctaBgLight: Color(0xFF475569),
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF1E293B),
      gradientEndLight: Color(0xFF64748B),
      darkPrimary: Color(0xFF94A3B8),
      darkPrimarySoft: Color(0xFF1E293B),
      darkBadgeText: Color(0xFFE2E8F0),
    ),
    'free': _ModePaletteSpec(
      modeKey: 'free',
      defaultRadiusKm: 3,
      iconKey: 'card_giftcard',
      icon: Icons.card_giftcard_rounded,
      primaryLight: Color(0xFF16A34A),
      primarySoftLight: Color(0xFFF0FDF4),
      primaryDarkLight: Color(0xFF15803D),
      ctaBgLight: Color(0xFF15803D), // AA step-down (5.02:1 with #FFFFFF)
      onPrimaryLight: Color(0xFFFFFFFF),
      badgeTextLight: Color(0xFF166534),
      gradientEndLight: Color(0xFF22C55E),
      darkPrimary: Color(0xFF4ADE80),
      darkPrimarySoft: Color(0xFF052E16),
      darkBadgeText: Color(0xFFBBF7D0),
    ),
  };

  /// Looks up the active [SellOxModeThemeExtension] from [BuildContext].
  static SellOxModeThemeExtension of(BuildContext context) {
    final ext = Theme.of(context).extension<SellOxModeThemeExtension>();
    return ext ??
        SellOxModeThemeExtension.resolve(
          modeKey: 'all',
          brightness: Theme.of(context).brightness,
        );
  }

  /// Resolves a canonical mode palette by [modeKey], [brightness], and [locale],
  /// falling back to HSL contrast synthesis if the server introduces a new future mode.
  factory SellOxModeThemeExtension.resolve({
    required String modeKey,
    required Brightness brightness,
    Locale locale = const Locale('en'),
    String? serverPrimaryHex,
    int? defaultRadiusKm,
  }) {
    final spec = _specs[modeKey];
    if (spec != null) {
      return _fromSpec(
        spec: spec,
        brightness: brightness,
        locale: locale,
        overrideRadiusKm: defaultRadiusKm,
      );
    }

    if (serverPrimaryHex != null && serverPrimaryHex.isNotEmpty) {
      return SellOxModeThemeExtension.fromHex(
        modeKey: modeKey,
        hexColor: serverPrimaryHex,
        brightness: brightness,
        locale: locale,
        defaultRadiusKm: defaultRadiusKm ?? 5,
      );
    }

    return _fromSpec(
      spec: _specs['all']!,
      brightness: brightness,
      locale: locale,
      overrideRadiusKm: defaultRadiusKm,
    );
  }

  /// Dynamically derives WCAG AA-safe light/dark tokens for an unknown future server mode (`06 §2.4`).
  factory SellOxModeThemeExtension.fromHex({
    required String modeKey,
    required String hexColor,
    required Brightness brightness,
    Locale locale = const Locale('en'),
    int defaultRadiusKm = 5,
    String iconKey = 'category',
    IconData icon = Icons.category_rounded,
  }) {
    final baseColor = _parseHexColor(hexColor) ?? const Color(0xFF4F46E5);
    final hsl = HSLColor.fromColor(baseColor);
    final isDark = brightness == Brightness.dark;

    final canvas = isDark ? SellOxColors.canvasDark : SellOxColors.canvasLight;
    final surface = isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final surfaceMuted =
        isDark ? SellOxColors.surfaceMutedDark : SellOxColors.surfaceMutedLight;
    final surfaceElevated =
        isDark ? SellOxColors.surfaceElevatedDark : SellOxColors.surfaceElevatedLight;
    final inkPrimary =
        isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight;
    final inkSecondary =
        isDark ? SellOxColors.inkSecondaryDark : SellOxColors.inkSecondaryLight;
    final inkMuted = isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight;
    final borderSubtle =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final borderStrong =
        isDark ? SellOxColors.borderStrongDark : SellOxColors.borderStrongLight;

    final typography = SellOxTypography.forLocale(
      locale,
      inkPrimary: inkPrimary,
      inkSecondary: inkSecondary,
      inkMuted: inkMuted,
    );

    if (isDark) {
      final darkPrimary = hsl
          .withLightness(math.max(0.68, hsl.lightness))
          .withSaturation(math.min(0.90, hsl.saturation))
          .toColor();
      final darkSoft = hsl.withLightness(0.16).toColor();
      final darkBadge = hsl.withLightness(0.86).toColor();

      return SellOxModeThemeExtension(
        modeKey: modeKey,
        defaultRadiusKm: defaultRadiusKm,
        iconKey: iconKey,
        icon: icon,
        primary: darkPrimary,
        primarySoft: darkSoft,
        primaryDark: baseColor,
        ctaBg: darkPrimary,
        onPrimary: SellOxColors.canvasDark,
        pinBg: SellOxColors.surfaceElevatedDark,
        pinBorder: darkPrimary,
        badgeBg: darkSoft,
        badgeText: darkBadge,
        gradientStart: darkPrimary,
        gradientEnd: hsl.withLightness(0.76).toColor(),
        canvas: canvas,
        surface: surface,
        surfaceMuted: surfaceMuted,
        surfaceElevated: surfaceElevated,
        inkPrimary: inkPrimary,
        inkSecondary: inkSecondary,
        inkMuted: inkMuted,
        borderSubtle: borderSubtle,
        borderStrong: borderStrong,
        typography: typography,
      );
    }

    final primarySoft = hsl.withLightness(0.96).toColor();
    final primaryDark =
        hsl.withLightness(math.max(0.26, hsl.lightness - 0.14)).toColor();
    final ctaBg =
        _contrastRatio(baseColor, Colors.white) >= 4.5 ? baseColor : _ensureWhiteAa(hsl);
    final badgeText = hsl.withLightness(0.24).toColor();
    final gradientEnd =
        hsl.withLightness(math.min(0.62, hsl.lightness + 0.08)).toColor();

    return SellOxModeThemeExtension(
      modeKey: modeKey,
      defaultRadiusKm: defaultRadiusKm,
      iconKey: iconKey,
      icon: icon,
      primary: baseColor,
      primarySoft: primarySoft,
      primaryDark: primaryDark,
      ctaBg: ctaBg,
      onPrimary: Colors.white,
      pinBg: Colors.white,
      pinBorder: baseColor,
      badgeBg: primarySoft,
      badgeText: badgeText,
      gradientStart: baseColor,
      gradientEnd: gradientEnd,
      canvas: canvas,
      surface: surface,
      surfaceMuted: surfaceMuted,
      surfaceElevated: surfaceElevated,
      inkPrimary: inkPrimary,
      inkSecondary: inkSecondary,
      inkMuted: inkMuted,
      borderSubtle: borderSubtle,
      borderStrong: borderStrong,
      typography: typography,
    );
  }

  static SellOxModeThemeExtension _fromSpec({
    required _ModePaletteSpec spec,
    required Brightness brightness,
    required Locale locale,
    int? overrideRadiusKm,
  }) {
    final isDark = brightness == Brightness.dark;
    final canvas = isDark ? SellOxColors.canvasDark : SellOxColors.canvasLight;
    final surface = isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final surfaceMuted =
        isDark ? SellOxColors.surfaceMutedDark : SellOxColors.surfaceMutedLight;
    final surfaceElevated =
        isDark ? SellOxColors.surfaceElevatedDark : SellOxColors.surfaceElevatedLight;
    final inkPrimary =
        isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight;
    final inkSecondary =
        isDark ? SellOxColors.inkSecondaryDark : SellOxColors.inkSecondaryLight;
    final inkMuted = isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight;
    final borderSubtle =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final borderStrong =
        isDark ? SellOxColors.borderStrongDark : SellOxColors.borderStrongLight;

    final typography = SellOxTypography.forLocale(
      locale,
      inkPrimary: inkPrimary,
      inkSecondary: inkSecondary,
      inkMuted: inkMuted,
    );

    if (isDark) {
      return SellOxModeThemeExtension(
        modeKey: spec.modeKey,
        defaultRadiusKm: overrideRadiusKm ?? spec.defaultRadiusKm,
        iconKey: spec.iconKey,
        icon: spec.icon,
        primary: spec.darkPrimary,
        primarySoft: spec.darkPrimarySoft,
        primaryDark: spec.primaryDarkLight,
        ctaBg: spec.darkPrimary,
        onPrimary: SellOxColors.canvasDark,
        pinBg: SellOxColors.surfaceElevatedDark,
        pinBorder: spec.darkPrimary,
        badgeBg: spec.darkPrimarySoft,
        badgeText: spec.darkBadgeText,
        gradientStart: spec.darkPrimary,
        gradientEnd: spec.gradientEndLight,
        canvas: canvas,
        surface: surface,
        surfaceMuted: surfaceMuted,
        surfaceElevated: surfaceElevated,
        inkPrimary: inkPrimary,
        inkSecondary: inkSecondary,
        inkMuted: inkMuted,
        borderSubtle: borderSubtle,
        borderStrong: borderStrong,
        typography: typography,
      );
    }

    return SellOxModeThemeExtension(
      modeKey: spec.modeKey,
      defaultRadiusKm: overrideRadiusKm ?? spec.defaultRadiusKm,
      iconKey: spec.iconKey,
      icon: spec.icon,
      primary: spec.primaryLight,
      primarySoft: spec.primarySoftLight,
      primaryDark: spec.primaryDarkLight,
      ctaBg: spec.ctaBgLight,
      onPrimary: spec.onPrimaryLight,
      pinBg: SellOxColors.surfaceLight,
      pinBorder: spec.primaryLight,
      badgeBg: spec.primarySoftLight,
      badgeText: spec.badgeTextLight,
      gradientStart: spec.primaryLight,
      gradientEnd: spec.gradientEndLight,
      canvas: canvas,
      surface: surface,
      surfaceMuted: surfaceMuted,
      surfaceElevated: surfaceElevated,
      inkPrimary: inkPrimary,
      inkSecondary: inkSecondary,
      inkMuted: inkMuted,
      borderSubtle: borderSubtle,
      borderStrong: borderStrong,
      typography: typography,
    );
  }

  static Color? _parseHexColor(String raw) {
    final cleaned = raw.trim().replaceFirst('#', '');
    if (cleaned.length != 6) {
      return null;
    }
    final parsed = int.tryParse('FF$cleaned', radix: 16);
    return parsed != null ? Color(parsed) : null;
  }

  static double _contrastRatio(Color a, Color b) {
    final lumA = a.computeLuminance();
    final lumB = b.computeLuminance();
    final lighter = math.max(lumA, lumB);
    final darker = math.min(lumA, lumB);
    return (lighter + 0.05) / (darker + 0.05);
  }

  static Color _ensureWhiteAa(HSLColor hsl) {
    var lightness = hsl.lightness;
    while (lightness > 0.15) {
      final candidate = hsl.withLightness(lightness).toColor();
      if (_contrastRatio(candidate, Colors.white) >= 4.5) {
        return candidate;
      }
      lightness -= 0.03;
    }
    return hsl.withLightness(0.18).toColor();
  }

  @override
  SellOxModeThemeExtension copyWith({
    String? modeKey,
    int? defaultRadiusKm,
    String? iconKey,
    IconData? icon,
    Color? primary,
    Color? primarySoft,
    Color? primaryDark,
    Color? ctaBg,
    Color? onPrimary,
    Color? pinBg,
    Color? pinBorder,
    Color? badgeBg,
    Color? badgeText,
    Color? gradientStart,
    Color? gradientEnd,
    Color? canvas,
    Color? surface,
    Color? surfaceMuted,
    Color? surfaceElevated,
    Color? inkPrimary,
    Color? inkSecondary,
    Color? inkMuted,
    Color? borderSubtle,
    Color? borderStrong,
    SellOxTypography? typography,
  }) {
    return SellOxModeThemeExtension(
      modeKey: modeKey ?? this.modeKey,
      defaultRadiusKm: defaultRadiusKm ?? this.defaultRadiusKm,
      iconKey: iconKey ?? this.iconKey,
      icon: icon ?? this.icon,
      primary: primary ?? this.primary,
      primarySoft: primarySoft ?? this.primarySoft,
      primaryDark: primaryDark ?? this.primaryDark,
      ctaBg: ctaBg ?? this.ctaBg,
      onPrimary: onPrimary ?? this.onPrimary,
      pinBg: pinBg ?? this.pinBg,
      pinBorder: pinBorder ?? this.pinBorder,
      badgeBg: badgeBg ?? this.badgeBg,
      badgeText: badgeText ?? this.badgeText,
      gradientStart: gradientStart ?? this.gradientStart,
      gradientEnd: gradientEnd ?? this.gradientEnd,
      canvas: canvas ?? this.canvas,
      surface: surface ?? this.surface,
      surfaceMuted: surfaceMuted ?? this.surfaceMuted,
      surfaceElevated: surfaceElevated ?? this.surfaceElevated,
      inkPrimary: inkPrimary ?? this.inkPrimary,
      inkSecondary: inkSecondary ?? this.inkSecondary,
      inkMuted: inkMuted ?? this.inkMuted,
      borderSubtle: borderSubtle ?? this.borderSubtle,
      borderStrong: borderStrong ?? this.borderStrong,
      typography: typography ?? this.typography,
    );
  }

  @override
  SellOxModeThemeExtension lerp(
    covariant ThemeExtension<SellOxModeThemeExtension>? other,
    double t,
  ) {
    if (other is! SellOxModeThemeExtension) {
      return this;
    }
    return SellOxModeThemeExtension(
      modeKey: t < 0.5 ? modeKey : other.modeKey,
      defaultRadiusKm: t < 0.5 ? defaultRadiusKm : other.defaultRadiusKm,
      iconKey: t < 0.5 ? iconKey : other.iconKey,
      icon: t < 0.5 ? icon : other.icon,
      primary: Color.lerp(primary, other.primary, t)!,
      primarySoft: Color.lerp(primarySoft, other.primarySoft, t)!,
      primaryDark: Color.lerp(primaryDark, other.primaryDark, t)!,
      ctaBg: Color.lerp(ctaBg, other.ctaBg, t)!,
      onPrimary: Color.lerp(onPrimary, other.onPrimary, t)!,
      pinBg: Color.lerp(pinBg, other.pinBg, t)!,
      pinBorder: Color.lerp(pinBorder, other.pinBorder, t)!,
      badgeBg: Color.lerp(badgeBg, other.badgeBg, t)!,
      badgeText: Color.lerp(badgeText, other.badgeText, t)!,
      gradientStart: Color.lerp(gradientStart, other.gradientStart, t)!,
      gradientEnd: Color.lerp(gradientEnd, other.gradientEnd, t)!,
      canvas: Color.lerp(canvas, other.canvas, t)!,
      surface: Color.lerp(surface, other.surface, t)!,
      surfaceMuted: Color.lerp(surfaceMuted, other.surfaceMuted, t)!,
      surfaceElevated: Color.lerp(surfaceElevated, other.surfaceElevated, t)!,
      inkPrimary: Color.lerp(inkPrimary, other.inkPrimary, t)!,
      inkSecondary: Color.lerp(inkSecondary, other.inkSecondary, t)!,
      inkMuted: Color.lerp(inkMuted, other.inkMuted, t)!,
      borderSubtle: Color.lerp(borderSubtle, other.borderSubtle, t)!,
      borderStrong: Color.lerp(borderStrong, other.borderStrong, t)!,
      typography: t < 0.5 ? typography : other.typography,
    );
  }
}

/// Alias matching `SxModeTheme` references in `06_UI_DESIGN_SYSTEM.md`.
typedef SxModeTheme = SellOxModeThemeExtension;

/// Builds the complete Material 3 [ThemeData] for [modeKey], [brightness], and [locale]
/// (`06 §2.4`, `07 §3.1`).
ThemeData buildSellOxTheme({
  required String modeKey,
  required Brightness brightness,
  Locale locale = const Locale('en'),
  String? serverPrimaryHex,
  int? defaultRadiusKm,
}) {
  final isDark = brightness == Brightness.dark;
  final modeTheme = SellOxModeThemeExtension.resolve(
    modeKey: modeKey,
    brightness: brightness,
    locale: locale,
    serverPrimaryHex: serverPrimaryHex,
    defaultRadiusKm: defaultRadiusKm,
  );

  final colorScheme = ColorScheme(
    brightness: brightness,
    primary: modeTheme.ctaBg,
    onPrimary: modeTheme.onPrimary,
    primaryContainer: modeTheme.primarySoft,
    onPrimaryContainer: modeTheme.badgeText,
    secondary: modeTheme.primary,
    onSecondary: modeTheme.onPrimary,
    secondaryContainer: modeTheme.surfaceMuted,
    onSecondaryContainer: modeTheme.inkPrimary,
    error: isDark ? SellOxColors.dangerRedTextDark : SellOxColors.dangerRed,
    onError: isDark ? SellOxColors.canvasDark : Colors.white,
    surface: modeTheme.surface,
    onSurface: modeTheme.inkPrimary,
    onSurfaceVariant: modeTheme.inkSecondary,
    surfaceContainerLowest: modeTheme.canvas,
    surfaceContainerLow: modeTheme.surface,
    surfaceContainer: modeTheme.surfaceMuted,
    surfaceContainerHigh: modeTheme.surfaceElevated,
    outline: modeTheme.borderStrong,
    outlineVariant: modeTheme.borderSubtle,
    scrim: isDark ? SellOxColors.scrimDark : SellOxColors.scrimLight,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: brightness,
    colorScheme: colorScheme,
    scaffoldBackgroundColor: modeTheme.canvas,
    dividerColor: modeTheme.borderSubtle,
    fontFamily: locale.languageCode == 'ml'
        ? SellOxTypography.malayalamFamily
        : SellOxTypography.displayFamily,
    textTheme: modeTheme.typography.toMaterialTextTheme(),
    materialTapTargetSize: MaterialTapTargetSize.padded,
    extensions: <ThemeExtension<dynamic>>[modeTheme],
    appBarTheme: AppBarTheme(
      backgroundColor: modeTheme.surface,
      foregroundColor: modeTheme.inkPrimary,
      elevation: 0,
      scrolledUnderElevation: 0.5,
      titleTextStyle: modeTheme.typography.h2,
    ),
    cardTheme: CardThemeData(
      color: modeTheme.surface,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        side: BorderSide(color: modeTheme.borderSubtle),
      ),
    ),
    chipTheme: ChipThemeData(
      backgroundColor: modeTheme.surface,
      selectedColor: modeTheme.primarySoft,
      side: BorderSide(color: modeTheme.borderSubtle),
      shape: const StadiumBorder(),
      labelStyle: modeTheme.typography.bodySm.copyWith(color: modeTheme.inkPrimary),
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.md,
        vertical: SellOxSpacing.xs,
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: modeTheme.ctaBg,
        foregroundColor: modeTheme.onPrimary,
        minimumSize: const Size(SellOxSpacing.touchMin, SellOxSpacing.touchMin),
        padding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.xl,
          vertical: SellOxSpacing.md,
        ),
        textStyle: modeTheme.typography.title,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.pill),
        ),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: modeTheme.inkPrimary,
        minimumSize: const Size(SellOxSpacing.touchMin, SellOxSpacing.touchMin),
        side: BorderSide(color: modeTheme.borderStrong),
        padding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.xl,
          vertical: SellOxSpacing.md,
        ),
        textStyle: modeTheme.typography.title,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.pill),
        ),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: modeTheme.surface,
      contentPadding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.lg,
        vertical: SellOxSpacing.md,
      ),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        borderSide: BorderSide(color: modeTheme.borderStrong),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        borderSide: BorderSide(color: modeTheme.borderStrong),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        borderSide: BorderSide(color: modeTheme.primary, width: 2),
      ),
    ),
  );
}
