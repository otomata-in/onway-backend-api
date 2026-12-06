import 'package:flutter/material.dart';
import '../providers/app_mode_provider.dart';
import 'teritory_theme.dart';

/// Per-mode color palette that swaps the app's primary accent, map tint,
/// nav-bar wave colour, and active-disc gradient.
class ModeThemeData {
  final Color primary;
  final Color primaryLight;
  final Color primaryDark;
  final Color waveTint;

  /// Gradient pair for the SeaWaveNavBar active disc.
  final List<Color> activeDiscGradient;

  /// Icon for this mode (used in the mode selector and top bar).
  final IconData icon;

  const ModeThemeData({
    required this.primary,
    required this.primaryLight,
    required this.primaryDark,
    required this.waveTint,
    required this.activeDiscGradient,
    required this.icon,
  });
}

/// Canonical colour scheme for every [TeritoryMode].
class TeritoryModeTheme {
  static const ModeThemeData explorer = ModeThemeData(
    primary: TeritoryColors.primary, // #FF5330 Coral
    primaryLight: TeritoryColors.primaryLight,
    primaryDark: TeritoryColors.primaryDark,
    waveTint: Color(0xFF38BDF8), // Ocean blue
    activeDiscGradient: [Color(0xFFFF5330), Color(0xFFFF7A50)],
    icon: Icons.explore_rounded,
  );

  static const ModeThemeData realEstate = ModeThemeData(
    primary: Color(0xFF059669), // Emerald Green
    primaryLight: Color(0xFFECFDF5),
    primaryDark: Color(0xFF047857),
    waveTint: Color(0xFF34D399), // Green forest
    activeDiscGradient: [Color(0xFF059669), Color(0xFF34D399)],
    icon: Icons.home_work_rounded,
  );

  static const ModeThemeData jobsLabors = ModeThemeData(
    primary: Color(0xFF2563EB), // Royal Blue
    primaryLight: Color(0xFFEFF6FF),
    primaryDark: Color(0xFF1D4ED8),
    waveTint: Color(0xFF60A5FA), // Blue steel
    activeDiscGradient: [Color(0xFF2563EB), Color(0xFF60A5FA)],
    icon: Icons.handyman_rounded,
  );

  static const ModeThemeData constructions = ModeThemeData(
    primary: Color(0xFFD97706), // Amber
    primaryLight: Color(0xFFFEF3C7),
    primaryDark: Color(0xFFB45309),
    waveTint: Color(0xFFFBBF24), // Construction orange
    activeDiscGradient: [Color(0xFFD97706), Color(0xFFFBBF24)],
    icon: Icons.construction_rounded,
  );

  static const ModeThemeData med = ModeThemeData(
    primary: Color(0xFF0891B2), // Medical Cyan
    primaryLight: Color(0xFFECFEFF),
    primaryDark: Color(0xFF0E7490),
    waveTint: Color(0xFF22D3EE),
    activeDiscGradient: [Color(0xFF0891B2), Color(0xFF06B6D4)],
    icon: Icons.local_hospital_rounded,
  );

  /// Look up the theme for a mode.
  static ModeThemeData of(TeritoryMode mode) => switch (mode) {
        TeritoryMode.explorer => explorer,
        TeritoryMode.realEstate => realEstate,
        TeritoryMode.jobsLabors => jobsLabors,
        TeritoryMode.constructions => constructions,
        TeritoryMode.med => med,
      };
}

