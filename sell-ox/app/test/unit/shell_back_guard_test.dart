import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/router/app_router.dart';

void main() {
  group('ShellBackGuard', () {
    test('switches non-home tab back to Explore without exiting', () {
      final guard = ShellBackGuard();
      expect(
        guard.onBackPressed(currentTabIndex: 1),
        ShellBackAction.switchToHomeTab,
      );
      expect(
        guard.onBackPressed(currentTabIndex: 3),
        ShellBackAction.switchToHomeTab,
      );
      expect(
        guard.onBackPressed(currentTabIndex: 4),
        ShellBackAction.switchToHomeTab,
      );
    });

    test('requires double-back within 2 seconds on Explore tab', () {
      final guard = ShellBackGuard(exitWindow: const Duration(seconds: 2));
      final t0 = DateTime.utc(2026, 12, 27, 4, 0, 0);

      expect(
        guard.onBackPressed(currentTabIndex: 0, now: t0),
        ShellBackAction.showExitHint,
      );
      expect(
        guard.onBackPressed(
          currentTabIndex: 0,
          now: t0.add(const Duration(milliseconds: 1200)),
        ),
        ShellBackAction.exitApp,
      );
    });

    test('resets exit window after timeout or switching tabs', () {
      final guard = ShellBackGuard(exitWindow: const Duration(seconds: 2));
      final t0 = DateTime.utc(2026, 12, 27, 4, 0, 0);

      expect(
        guard.onBackPressed(currentTabIndex: 0, now: t0),
        ShellBackAction.showExitHint,
      );
      expect(
        guard.onBackPressed(
          currentTabIndex: 0,
          now: t0.add(const Duration(seconds: 3)),
        ),
        ShellBackAction.showExitHint,
      );
      expect(
        guard.onBackPressed(
          currentTabIndex: 1,
          now: t0.add(const Duration(seconds: 3, milliseconds: 500)),
        ),
        ShellBackAction.switchToHomeTab,
      );
      expect(
        guard.onBackPressed(
          currentTabIndex: 0,
          now: t0.add(const Duration(seconds: 4)),
        ),
        ShellBackAction.showExitHint,
      );
    });
  });
}

