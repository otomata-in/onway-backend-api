import 'package:flutter/material.dart';

/// Canonical neutral, semantic fair-price, trust/safety, spacing, radius,
/// and motion tokens for Sell-Ox (`06 §2`, `06 §4`).
abstract final class SellOxColors {
  // ---------------------------------------------------------------------------
  // Light Neutral Surface & Ink Ramp (WCAG 2.1 AA verified)
  // ---------------------------------------------------------------------------
  /// Logo and splash background, the same in light and dark mode.
  static const Color brand = Color(0xFF7459D9);
  static const Color brandDeep = Color(0xFF2A1760);

  static const Color canvasLight = Color(0xFFF8FAFC);
  static const Color surfaceLight = Color(0xFFFFFFFF);
  static const Color surfaceMutedLight = Color(0xFFF1F5F9);
  static const Color surfaceElevatedLight = Color(0xFFFFFFFF);
  static const Color inkPrimaryLight = Color(0xFF0F172A);
  static const Color inkSecondaryLight = Color(0xFF475569);
  static const Color inkMutedLight = Color(0xFF64748B);
  static const Color borderSubtleLight = Color(0xFFE2E8F0);
  static const Color borderStrongLight = Color(0xFF7A889B);
  static const Color scrimLight = Color(0x7A0F172A);

  // ---------------------------------------------------------------------------
  // Dark Neutral Surface & Ink Ramp (WCAG 2.1 AA verified, zero OLED black smear)
  // ---------------------------------------------------------------------------
  static const Color canvasDark = Color(0xFF0B1120);
  static const Color surfaceDark = Color(0xFF111827);
  static const Color surfaceMutedDark = Color(0xFF1E293B);
  static const Color surfaceElevatedDark = Color(0xFF1F2937);
  static const Color inkPrimaryDark = Color(0xFFF8FAFC);
  static const Color inkSecondaryDark = Color(0xFFCBD5E1);
  static const Color inkMutedDark = Color(0xFF94A3B8);
  static const Color borderSubtleDark = Color(0xFF1E293B);
  static const Color borderStrongDark = Color(0xFF64748B);
  static const Color scrimDark = Color(0xAD020617);

  // ---------------------------------------------------------------------------
  // Fair-Price Verdict Semantic Tokens (`06 §2.3` -> `00 §5` PriceVerdict)
  // Always pair hue with geometric icon + localized text (WCAG 1.4.1).
  // ---------------------------------------------------------------------------
  /// `GREAT_DEAL` (`GOOD`, `<= P25`)
  static const Color greatDeal = Color(0xFF15803D);
  static const Color greatDealSoftLight = Color(0xFFDCFCE7);
  static const Color greatDealTextLight = Color(0xFF166534);
  static const Color greatDealSoftDark = Color(0xFF052E16);
  static const Color greatDealTextDark = Color(0xFF86EFAC);

  /// `FAIR` (`FAIR`, `P25..P75`)
  static const Color fairPrice = Color(0xFF0F766E);
  static const Color fairPriceSoftLight = Color(0xFFCCFBF1);
  static const Color fairPriceTextLight = Color(0xFF115E59);
  static const Color fairPriceSoftDark = Color(0xFF042F2E);
  static const Color fairPriceTextDark = Color(0xFF5EEAD4);

  /// `SLIGHTLY_HIGH` (`HIGH` with `0 < deltaPct <= 25%`)
  static const Color slightlyHigh = Color(0xFFD97706);
  static const Color slightlyHighSoftLight = Color(0xFFFEF3C7);
  static const Color slightlyHighTextLight = Color(0xFF92400E);
  static const Color slightlyHighSoftDark = Color(0xFF451A03);
  static const Color slightlyHighTextDark = Color(0xFFFBBF24);

  /// `OVERPRICED` (`HIGH` with `deltaPct > 25%` or `PRICE_ANOMALY`)
  static const Color overpriced = Color(0xFFDC2626);
  static const Color overpricedSoftLight = Color(0xFFFEE2E2);
  static const Color overpricedTextLight = Color(0xFF991B1B);
  static const Color overpricedSoftDark = Color(0xFF450A0A);
  static const Color overpricedTextDark = Color(0xFFFCA5A5);

  /// `UNKNOWN` (`UNKNOWN`, `< 5` comps or `priceInr == 0`)
  static const Color unknownPrice = Color(0xFF64748B);
  static const Color unknownPriceSoftLight = Color(0xFFF1F5F9);
  static const Color unknownPriceTextLight = Color(0xFF334155);
  static const Color unknownPriceSoftDark = Color(0xFF1E293B);
  static const Color unknownPriceTextDark = Color(0xFFCBD5E1);

  // ---------------------------------------------------------------------------
  // Trust, Safety, Danger & Promoted Semantic Tokens (`06 §2.3`)
  // ---------------------------------------------------------------------------
  static const Color verifiedGreen = Color(0xFF15803D);
  static const Color verifiedGreenSoftLight = Color(0xFFDCFCE7);
  static const Color verifiedGreenTextLight = Color(0xFF166534);
  static const Color verifiedGreenSoftDark = Color(0xFF052E16);
  static const Color verifiedGreenTextDark = Color(0xFF86EFAC);

  static const Color cautionAmber = Color(0xFFD97706);
  static const Color cautionAmberSoftLight = Color(0xFFFEF3C7);
  static const Color cautionAmberTextLight = Color(0xFF92400E);
  static const Color cautionAmberSoftDark = Color(0xFF451A03);
  static const Color cautionAmberTextDark = Color(0xFFFBBF24);

  static const Color dangerRed = Color(0xFFDC2626);
  static const Color dangerRedSoftLight = Color(0xFFFEE2E2);
  static const Color dangerRedTextLight = Color(0xFF991B1B);
  static const Color dangerRedSoftDark = Color(0xFF450A0A);
  static const Color dangerRedTextDark = Color(0xFFFCA5A5);

  static const Color goldAmber = Color(0xFFB45309);
  static const Color goldAmberRim = Color(0xFFF59E0B);
  static const Color goldAmberSoftLight = Color(0xFFFEF3C7);
  static const Color goldAmberTextLight = Color(0xFF78350F);
  static const Color goldAmberSoftDark = Color(0xFF451A03);
  static const Color goldAmberTextDark = Color(0xFFFCD34D);

  // Map user location puck
  static const Color locationPuckLight = Color(0xFF2563EB);
  static const Color locationPuckDark = Color(0xFF60A5FA);
}

/// Alias matching `SxColors` references in `06_UI_DESIGN_SYSTEM.md`.
typedef SxColors = SellOxColors;

/// 5-tier fair-price visual role mapped from `00 §5` `PriceVerdict` + `deltaPct` (`06 §2.3`).
enum FairPriceVisualRole {
  greatDeal,
  fair,
  slightlyHigh,
  overpriced,
  unknown;

  /// Resolves visual role from wire `PriceVerdict` (`GOOD` | `FAIR` | `HIGH` | `UNKNOWN`)
  /// and optional `deltaPct` / `hasPriceAnomaly`.
  static FairPriceVisualRole fromVerdict(
    String verdict, {
    double? deltaPct,
    bool hasPriceAnomaly = false,
  }) {
    switch (verdict.toUpperCase()) {
      case 'GOOD':
      case 'GREAT_DEAL':
        return FairPriceVisualRole.greatDeal;
      case 'FAIR':
        return FairPriceVisualRole.fair;
      case 'HIGH':
      case 'SLIGHTLY_HIGH':
        if (hasPriceAnomaly || (deltaPct != null && deltaPct > 25.0)) {
          return FairPriceVisualRole.overpriced;
        }
        return FairPriceVisualRole.slightlyHigh;
      case 'OVERPRICED':
        return FairPriceVisualRole.overpriced;
      case 'UNKNOWN':
      default:
        return FairPriceVisualRole.unknown;
    }
  }

  Color get accentColor => switch (this) {
        FairPriceVisualRole.greatDeal => SellOxColors.greatDeal,
        FairPriceVisualRole.fair => SellOxColors.fairPrice,
        FairPriceVisualRole.slightlyHigh => SellOxColors.slightlyHigh,
        FairPriceVisualRole.overpriced => SellOxColors.overpriced,
        FairPriceVisualRole.unknown => SellOxColors.unknownPrice,
      };

  Color backgroundColor(Brightness brightness) {
    final isDark = brightness == Brightness.dark;
    return switch (this) {
      FairPriceVisualRole.greatDeal =>
        isDark ? SellOxColors.greatDealSoftDark : SellOxColors.greatDealSoftLight,
      FairPriceVisualRole.fair =>
        isDark ? SellOxColors.fairPriceSoftDark : SellOxColors.fairPriceSoftLight,
      FairPriceVisualRole.slightlyHigh =>
        isDark ? SellOxColors.slightlyHighSoftDark : SellOxColors.slightlyHighSoftLight,
      FairPriceVisualRole.overpriced =>
        isDark ? SellOxColors.overpricedSoftDark : SellOxColors.overpricedSoftLight,
      FairPriceVisualRole.unknown =>
        isDark ? SellOxColors.unknownPriceSoftDark : SellOxColors.unknownPriceSoftLight,
    };
  }

  Color textColor(Brightness brightness) {
    final isDark = brightness == Brightness.dark;
    return switch (this) {
      FairPriceVisualRole.greatDeal =>
        isDark ? SellOxColors.greatDealTextDark : SellOxColors.greatDealTextLight,
      FairPriceVisualRole.fair =>
        isDark ? SellOxColors.fairPriceTextDark : SellOxColors.fairPriceTextLight,
      FairPriceVisualRole.slightlyHigh =>
        isDark ? SellOxColors.slightlyHighTextDark : SellOxColors.slightlyHighTextLight,
      FairPriceVisualRole.overpriced =>
        isDark ? SellOxColors.overpricedTextDark : SellOxColors.overpricedTextLight,
      FairPriceVisualRole.unknown =>
        isDark ? SellOxColors.unknownPriceTextDark : SellOxColors.unknownPriceTextLight,
    };
  }

  /// Paired geometric icon for color-blind safety (`WCAG 1.4.1`, `06 §2.3`).
  IconData get icon => switch (this) {
        FairPriceVisualRole.greatDeal => Icons.trending_down_rounded,
        FairPriceVisualRole.fair => Icons.check_circle_outline_rounded,
        FairPriceVisualRole.slightlyHigh => Icons.trending_up_rounded,
        FairPriceVisualRole.overpriced => Icons.warning_amber_rounded,
        FairPriceVisualRole.unknown => Icons.help_outline_rounded,
      };
}

/// Canonical 4pt base spacing scale (`06 §4.1`).
abstract final class SellOxSpacing {
  static const double xs = 4;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
  static const double xxl = 24;
  static const double xxxl = 32;
  static const double touchMin = 48;
}

typedef SxSpacing = SellOxSpacing;

/// Canonical corner radius scale (`06 §4.2`).
abstract final class SellOxRadius {
  static const double xs = 6;
  static const double sm = 8;
  static const double md = 12;
  static const double lg = 16;
  static const double xl = 20;
  static const double sheet = 24;
  static const double pill = 999;
}

typedef SxRadius = SellOxRadius;

/// Canonical motion durations (`06 §4.5`).
abstract final class SellOxDurations {
  static const Duration pinDeselect = Duration(milliseconds: 140);
  static const Duration microTap = Duration(milliseconds: 160);
  static const Duration pinSelect = Duration(milliseconds: 180);
  static const Duration sheetDismiss = Duration(milliseconds: 240);
  static const Duration modeSwitch = Duration(milliseconds: 280);
  static const Duration hero = Duration(milliseconds: 300);
  static const Duration sheetOpen = Duration(milliseconds: 320);
  static const Duration mapPan = Duration(milliseconds: 350);
  static const Duration newPinPulse = Duration(milliseconds: 1800);
}

typedef SxDurations = SellOxDurations;

/// Canonical motion curves (`06 §4.5`).
abstract final class SellOxCurves {
  static const Curve modeSwitch = Curves.easeOutCubic;
  static const Curve sheetOpen = Curves.easeOutCubic;
  static const Curve sheetDismiss = Curves.easeInCubic;
  static const Curve pinSelect = Curves.easeOutBack;
  static const Curve pinDeselect = Curves.easeOut;
  static const Curve mapPan = Curves.easeInOutCubic;
  static const Curve hero = Curves.fastOutSlowIn;
  static const Curve microTap = Curves.easeOutBack;
}

typedef SxCurves = SellOxCurves;
