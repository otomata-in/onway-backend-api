import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:in_app_review/in_app_review.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:url_launcher/url_launcher.dart';

const String kSellOxAndroidPackageId = 'app.sellox.android';
const String kSellOxMarketUri = 'market://details?id=$kSellOxAndroidPackageId';
const String kSellOxPlayStoreUrl =
    'https://play.google.com/store/apps/details?id=$kSellOxAndroidPackageId';

/// Pure throttle predicate determining whether to trigger an in-app review prompt.
bool shouldRequestReview({
  required int sessionCount,
  required DateTime now,
  DateTime? lastPromptAt,
  int minSessions = 3,
  int cooldownDays = 60,
}) {
  if (sessionCount < minSessions) {
    return false;
  }
  if (lastPromptAt == null) {
    return true;
  }
  final elapsed = now.toUtc().difference(lastPromptAt.toUtc());
  return elapsed.inDays >= cooldownDays;
}

/// Increments the persisted app-session counter once per cold start.
Future<int> recordAppSession(SharedPreferences prefs) async {
  try {
    final next = (prefs.getInt(SellOxPrefKeys.reviewSessionCount) ?? 0) + 1;
    await prefs.setInt(SellOxPrefKeys.reviewSessionCount, next);
    return next;
  } on Object {
    return 0;
  }
}

/// Requests the native in-app review sheet when throttle criteria are met.
/// Errors are swallowed so happy-path flows (publish, mark sold) are never blocked.
Future<void> maybeRequestReview(
  WidgetRef ref, {
  int minSessions = 3,
  int cooldownDays = 60,
}) async {
  try {
    final prefs = ref.read(prefsProvider);
    final sessionCount = prefs.getInt(SellOxPrefKeys.reviewSessionCount) ?? 0;
    final rawLast = prefs.getString(SellOxPrefKeys.reviewLastPromptAt);
    final lastPromptAt = rawLast != null ? DateTime.tryParse(rawLast) : null;
    final now = DateTime.now().toUtc();

    if (!shouldRequestReview(
      sessionCount: sessionCount,
      now: now,
      lastPromptAt: lastPromptAt,
      minSessions: minSessions,
      cooldownDays: cooldownDays,
    )) {
      return;
    }

    final inAppReview = InAppReview.instance;
    if (!await inAppReview.isAvailable()) {
      return;
    }

    await inAppReview.requestReview();
    await prefs.setString(
      SellOxPrefKeys.reviewLastPromptAt,
      now.toIso8601String(),
    );
  } on Object {
    // Non-critical prompt — never disrupt user flow.
  }
}

/// Opens the Sell-Ox Google Play listing via `in_app_review`, falling back to
/// `market://` and then the HTTPS Play Store URL via `url_launcher`.
Future<void> openPlayStoreListing() async {
  try {
    await InAppReview.instance.openStoreListing();
    return;
  } on Object {
    // Fall through to URL launcher fallbacks.
  }

  final marketUri = Uri.parse(kSellOxMarketUri);
  try {
    if (await launchUrl(marketUri, mode: LaunchMode.externalApplication)) {
      return;
    }
  } on Object {
    // Fall through to HTTPS URL.
  }

  final httpsUri = Uri.parse(kSellOxPlayStoreUrl);
  try {
    await launchUrl(httpsUri, mode: LaunchMode.externalApplication);
  } on Object {
    // No store or browser handler available.
  }
}
