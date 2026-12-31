import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/review/review_prompt_service.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  group('shouldRequestReview', () {
    final now = DateTime.utc(2026, 12, 31, 12, 0, 0);

    test('returns false when sessionCount is below minSessions', () {
      expect(shouldRequestReview(sessionCount: 0, now: now), isFalse);
      expect(shouldRequestReview(sessionCount: 1, now: now), isFalse);
      expect(shouldRequestReview(sessionCount: 2, now: now), isFalse);
    });

    test('returns true when sessionCount >= 3 and never prompted before', () {
      expect(shouldRequestReview(sessionCount: 3, now: now), isTrue);
      expect(shouldRequestReview(sessionCount: 10, now: now), isTrue);
    });

    test('returns false within 60-day cooldown window', () {
      final recent = now.subtract(const Duration(days: 59));
      expect(
        shouldRequestReview(
          sessionCount: 5,
          now: now,
          lastPromptAt: recent,
        ),
        isFalse,
      );
    });

    test('returns true at or after 60-day cooldown window', () {
      final exact = now.subtract(const Duration(days: 60));
      final older = now.subtract(const Duration(days: 90));
      expect(
        shouldRequestReview(
          sessionCount: 5,
          now: now,
          lastPromptAt: exact,
        ),
        isTrue,
      );
      expect(
        shouldRequestReview(
          sessionCount: 5,
          now: now,
          lastPromptAt: older,
        ),
        isTrue,
      );
    });
  });

  group('recordAppSession', () {
    test('increments persisted session count', () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();

      expect(await recordAppSession(prefs), 1);
      expect(await recordAppSession(prefs), 2);
      expect(prefs.getInt(SellOxPrefKeys.reviewSessionCount), 2);
    });
  });

  group('confirmExitEnabledProvider', () {
    test('defaults to true and persists false to SharedPreferences', () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();
      final container = ProviderContainer(
        overrides: [prefsProvider.overrideWithValue(prefs)],
      );
      addTearDown(container.dispose);

      expect(container.read(confirmExitEnabledProvider), isTrue);

      await container.read(confirmExitEnabledProvider.notifier).setEnabled(false);

      expect(container.read(confirmExitEnabledProvider), isFalse);
      expect(prefs.getBool(SellOxPrefKeys.confirmExit), isFalse);

      // Fresh container reads persisted value
      final container2 = ProviderContainer(
        overrides: [prefsProvider.overrideWithValue(prefs)],
      );
      addTearDown(container2.dispose);
      expect(container2.read(confirmExitEnabledProvider), isFalse);
    });
  });
}
