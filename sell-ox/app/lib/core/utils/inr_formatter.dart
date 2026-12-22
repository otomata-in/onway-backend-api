import 'package:flutter/widgets.dart';

/// Indian numbering (`2,2,3` Lakh/Crore grouping), integer INR (`00 D-21`),
/// land/rent unit rate, and metric distance formatter (`06 §3.3`).
abstract final class InrFormatter {
  static const String rupeeSymbol = '₹';

  /// Formats an integer rupee amount with exact Indian `2,2,3` digit grouping
  /// (e.g. `120000` -> `'₹1,20,000'`, `4250000` -> `'₹42,50,000'`).
  ///
  /// When [isGiveaway] is `true` and [priceInr] == `0`, returns `'Free'` (`en`)
  /// or `'സൗജന്യം'` (`ml`) per `00 D-21` & `06 §3.3`.
  static String formatExact(
    int priceInr, {
    Locale locale = const Locale('en'),
    bool isGiveaway = false,
    bool isRent = false,
  }) {
    if (priceInr == 0 && isGiveaway) {
      return freeLabel(locale);
    }
    final base = '$rupeeSymbol${groupIndianDigits(priceInr)}';
    if (isRent) {
      return '$base${rentMonthSuffix(locale)}';
    }
    return base;
  }

  /// Formats card / carousel compact INR (`06 §3.3`):
  /// - `0` + `GIVEAWAY` -> `'Free'` / `'സൗജന്യം'`
  /// - `< 1,00,000` -> exact `'₹45,000'`
  /// - `1L .. 99.99L` -> `'₹42.5 L'` (strips trailing `.0` -> `'₹12 L'`)
  /// - `>= 1,00,00,000` -> `'₹1.35 Cr'` (up to 2 decimals, strips trailing zeros)
  static String formatCompact(
    int priceInr, {
    Locale locale = const Locale('en'),
    bool isGiveaway = false,
    bool isRent = false,
  }) {
    if (priceInr == 0 && isGiveaway) {
      return freeLabel(locale);
    }

    final isNegative = priceInr < 0;
    final absVal = priceInr.abs();
    final sign = isNegative ? '-' : '';

    String formatted;
    if (absVal >= 10000000) {
      final crores = absVal / 10000000.0;
      formatted = '$sign$rupeeSymbol${_trimDecimals(crores, 2)} Cr';
    } else if (absVal >= 100000) {
      final lakhs = absVal / 100000.0;
      formatted = '$sign$rupeeSymbol${_trimDecimals(lakhs, 1)} L';
    } else {
      formatted = '$sign$rupeeSymbol${groupIndianDigits(absVal)}';
    }

    if (isRent) {
      return '$formatted${rentMonthSuffix(locale)}';
    }
    return formatted;
  }

  /// Formats ultra-short map pin price labels (`06 §3.3` `shortPrice`):
  /// - `0` + `GIVEAWAY` -> `'Free'` / `'സൗജന്യം'`
  /// - `< 1,000` -> `'₹850'`
  /// - `1,000 .. 9,999` -> `'₹8.5K'`
  /// - `10,000 .. 99,999` -> `'₹55K'`
  /// - `>= 1,00,000` -> `'₹4.2 L'` / `'₹1.35 Cr'`
  static String formatPin(
    int priceInr, {
    Locale locale = const Locale('en'),
    bool isGiveaway = false,
    bool isRent = false,
  }) {
    if (priceInr == 0 && isGiveaway) {
      return freeLabel(locale);
    }

    final isNegative = priceInr < 0;
    final absVal = priceInr.abs();
    final sign = isNegative ? '-' : '';

    String formatted;
    if (absVal >= 10000000) {
      formatted = '$sign$rupeeSymbol${_trimDecimals(absVal / 10000000.0, 2)} Cr';
    } else if (absVal >= 100000) {
      formatted = '$sign$rupeeSymbol${_trimDecimals(absVal / 100000.0, 1)} L';
    } else if (absVal >= 10000) {
      formatted = '$sign$rupeeSymbol${(absVal / 1000.0).round()}K';
    } else if (absVal >= 1000) {
      formatted = '$sign$rupeeSymbol${_trimDecimals(absVal / 1000.0, 1)}K';
    } else {
      formatted = '$sign$rupeeSymbol$absVal';
    }

    if (isRent) {
      return '$formatted/m';
    }
    return formatted;
  }

  /// Formats listing price by canonical `00 §5` `listingType` (`SALE` | `RENT` | `GIVEAWAY`).
  static String formatListingPrice(
    int priceInr, {
    String listingType = 'SALE',
    Locale locale = const Locale('en'),
    bool compact = false,
  }) {
    final normalizedType = listingType.toUpperCase();
    final isGiveaway = normalizedType == 'GIVEAWAY';
    final isRent = normalizedType == 'RENT';

    if (compact) {
      return formatCompact(
        priceInr,
        locale: locale,
        isGiveaway: isGiveaway,
        isRent: isRent,
      );
    }
    return formatExact(
      priceInr,
      locale: locale,
      isGiveaway: isGiveaway,
      isRent: isRent,
    );
  }

  /// Formats land / property unit rate (e.g. `650000`, `'cent'` -> `'₹6.5 L/cent'` / `'₹6.5 L/സെന്റ്'`).
  static String formatUnitRate(
    int amountPerUnitInr, {
    required String unit,
    Locale locale = const Locale('en'),
  }) {
    final base = formatCompact(amountPerUnitInr, locale: locale);
    return '$base${unitSuffix(unit, locale)}';
  }

  /// Formats distance in metres (`00 D-22`, `06 §3.3`):
  /// - `< 1000m` -> `'450 m'` / `'450 മീ'`
  /// - `1.0 .. 9.9 km` -> `'1.2 km'` / `'1.2 കി.മീ'`
  /// - `>= 10 km` -> `'14 km'` / `'14 കി.മീ'`
  static String formatDistanceMeters(
    num meters, {
    Locale locale = const Locale('en'),
  }) {
    final isMl = locale.languageCode == 'ml';
    final clamped = meters < 0 ? 0 : meters;
    if (clamped < 1000) {
      return '${clamped.round()} ${isMl ? 'മീ' : 'm'}';
    }
    final km = clamped / 1000.0;
    final kmText = km < 10.0 ? _trimDecimals(km, 1) : km.round().toString();
    return '$kmText ${isMl ? 'കി.മീ' : 'km'}';
  }

  /// Formats Indian `2,2,3` digit grouping using Western Arabic numerals (`0–9`).
  static String groupIndianDigits(int value) {
    final isNegative = value < 0;
    final digits = value.abs().toString();
    if (digits.length <= 3) {
      return isNegative ? '-$digits' : digits;
    }

    final lastThree = digits.substring(digits.length - 3);
    final head = digits.substring(0, digits.length - 3);
    final groups = <String>[];

    var end = head.length;
    while (end > 0) {
      final start = end - 2 >= 0 ? end - 2 : 0;
      groups.add(head.substring(start, end));
      end = start;
    }

    final joined = '${groups.reversed.join(',')},$lastThree';
    return isNegative ? '-$joined' : joined;
  }

  static String freeLabel(Locale locale) =>
      locale.languageCode == 'ml' ? 'സൗജന്യം' : 'Free';

  static String rentMonthSuffix(Locale locale) =>
      locale.languageCode == 'ml' ? '/മാസം' : '/mo';

  static String unitSuffix(String unit, Locale locale) {
    final isMl = locale.languageCode == 'ml';
    switch (unit.trim().toLowerCase()) {
      case 'cent':
      case 'cents':
        return isMl ? '/സെന്റ്' : '/cent';
      case 'sqft':
      case 'sq_ft':
        return isMl ? '/ച.അടി' : '/sqft';
      case 'acre':
      case 'acres':
        return isMl ? '/ഏക്കർ' : '/acre';
      case 'sqm':
      case 'sq_m':
        return isMl ? '/ച.മീ' : '/sqm';
      case 'month':
      case 'mo':
        return rentMonthSuffix(locale);
      default:
        return '/$unit';
    }
  }

  static String _trimDecimals(double value, int maxDecimals) {
    final fixed = value.toStringAsFixed(maxDecimals);
    if (!fixed.contains('.')) {
      return fixed;
    }
    return fixed
        .replaceFirst(RegExp(r'0+$'), '')
        .replaceFirst(RegExp(r'\.$'), '');
  }
}

/// Alias matching `SxInrFormatter` references in `06_UI_DESIGN_SYSTEM.md`.
typedef SxInrFormatter = InrFormatter;
