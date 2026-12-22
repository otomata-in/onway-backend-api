import 'package:flutter/widgets.dart';

/// Deterministic UTC -> `Asia/Kolkata` (`IST`, `UTC+05:30`) date/time and
/// bilingual (`en`/`ml`) relative-age formatter (`00 D-23`).
///
/// India observes a fixed `+05:30` offset year-round with zero DST transitions,
/// so shifting from `timestamp.toUtc()` guarantees identical IST output across
/// devices, emulators, and CI runners regardless of host OS timezone.
abstract final class IstDateFormatter {
  static const Duration istOffset = Duration(hours: 5, minutes: 30);

  static const List<String> _monthsEn = <String>[
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  static const List<String> _monthsMl = <String>[
    'ജനു',
    'ഫെബ്രു',
    'മാർ',
    'ഏപ്രി',
    'മേയ്',
    'ജൂൺ',
    'ജൂലൈ',
    'ഓഗ',
    'സെപ്റ്റം',
    'ഒക്ടോ',
    'നവം',
    'ഡിസം',
  ];

  /// Converts any [DateTime] (UTC or local) into a UTC-flagged representation
  /// whose `.year/.month/.day/.hour/.minute` reflect `Asia/Kolkata` (`+05:30`).
  static DateTime toIst(DateTime timestamp) {
    return timestamp.toUtc().add(istOffset);
  }

  /// Parses an ISO-8601 wire string and converts to IST components.
  static DateTime parseToIst(String iso8601Utc) {
    return toIst(DateTime.parse(iso8601Utc));
  }

  /// Formats short calendar date in IST (e.g. `'13 Dec 2026'` / `'13 ഡിസം 2026'`).
  static String formatDate(
    DateTime timestamp, {
    Locale locale = const Locale('en'),
    bool includeYear = true,
  }) {
    final ist = toIst(timestamp);
    final month = _monthLabel(ist.month, locale);
    if (!includeYear) {
      return '${ist.day} $month';
    }
    return '${ist.day} $month ${ist.year}';
  }

  /// Formats 12-hour clock time in IST (e.g. `'7:30 PM'` / `'7:30 PM'`, optionally `'IST'`).
  static String formatTime(
    DateTime timestamp, {
    bool includeZoneLabel = false,
  }) {
    final ist = toIst(timestamp);
    final isPm = ist.hour >= 12;
    final hour12 = ist.hour % 12 == 0 ? 12 : ist.hour % 12;
    final minutePadded = ist.minute.toString().padLeft(2, '0');
    final period = isPm ? 'PM' : 'AM';
    final base = '$hour12:$minutePadded $period';
    return includeZoneLabel ? '$base IST' : base;
  }

  /// Formats combined IST date & time (e.g. `'13 Dec 2026 · 7:30 PM IST'`).
  static String formatDateTime(
    DateTime timestamp, {
    Locale locale = const Locale('en'),
    bool includeZoneLabel = true,
  }) {
    final datePart = formatDate(timestamp, locale: locale);
    final timePart = formatTime(timestamp, includeZoneLabel: includeZoneLabel);
    return '$datePart · $timePart';
  }

  /// Formats bilingual relative age (`"5m ago"` / `"5 മിനിറ്റ് മുമ്പ്"`),
  /// falling back to short IST calendar date after 7 days.
  static String formatRelative(
    DateTime timestamp, {
    DateTime? now,
    Locale locale = const Locale('en'),
  }) {
    final refUtc = (now ?? DateTime.now()).toUtc();
    final targetUtc = timestamp.toUtc();
    final diff = refUtc.difference(targetUtc);
    final isMl = locale.languageCode == 'ml';

    if (diff.inSeconds < 45) {
      return isMl ? 'ഇപ്പോൾ' : 'Just now';
    }
    if (diff.inMinutes < 60) {
      final mins = diff.inMinutes < 1 ? 1 : diff.inMinutes;
      return isMl ? '$mins മിനിറ്റ് മുമ്പ്' : '${mins}m ago';
    }
    if (diff.inHours < 24) {
      final hrs = diff.inHours;
      return isMl ? '$hrs മണിക്കൂർ മുമ്പ്' : '${hrs}h ago';
    }
    if (diff.inDays < 7) {
      final days = diff.inDays;
      return isMl ? '$days ദിവസം മുമ്പ്' : '${days}d ago';
    }

    final refIst = toIst(refUtc);
    final targetIst = toIst(targetUtc);
    final sameYear = refIst.year == targetIst.year;
    return formatDate(
      targetUtc,
      locale: locale,
      includeYear: !sameYear,
    );
  }

  static String _monthLabel(int month, Locale locale) {
    final idx = (month - 1).clamp(0, 11);
    return locale.languageCode == 'ml' ? _monthsMl[idx] : _monthsEn[idx];
  }
}
