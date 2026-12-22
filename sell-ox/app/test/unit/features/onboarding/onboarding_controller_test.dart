import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/features/onboarding/application/onboarding_controller.dart';
import 'package:sellox/features/onboarding/domain/onboarding_state.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _FakeLocationRequester implements OnboardingLocationRequester {
  _FakeLocationRequester(this.result);

  final OnboardingGpsResult result;

  @override
  Future<OnboardingGpsResult> requestSingleFix() async => result;

  @override
  Future<void> openAppSettings() async {}
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();

  Future<ProviderContainer> makeContainer({
    OnboardingGpsResult? gpsResult,
  }) async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    final prefs = await SharedPreferences.getInstance();
    final container = ProviderContainer(
      overrides: <Override>[
        prefsProvider.overrideWithValue(prefs),
        if (gpsResult != null)
          onboardingLocationRequesterProvider.overrideWithValue(
            _FakeLocationRequester(gpsResult),
          ),
      ],
    );
    addTearDown(container.dispose);
    return container;
  }

  group('OnboardingController', () {
    test('defaults to Technopark Phase 1 coordinates (8.5581, 76.8816)', () async {
      final container = await makeContainer();
      final origin = container.read(onboardingControllerProvider).origin;
      expect(origin.lat, 8.5581);
      expect(origin.lng, 76.8816);
      expect(origin.source, LocationOriginSource.defaultTechnopark);
    });

    test('resolves single selected mode as activeMode, 0 or 2+ as all', () async {
      final container = await makeContainer();
      final ctrl = container.read(onboardingControllerProvider.notifier);

      expect(container.read(onboardingControllerProvider).resolvedActiveMode,
          SellOxModeKey.all);

      ctrl.toggleMode('motors');
      expect(container.read(onboardingControllerProvider).resolvedActiveMode,
          SellOxModeKey.motors);

      ctrl.toggleMode('real_estate');
      expect(container.read(onboardingControllerProvider).resolvedActiveMode,
          SellOxModeKey.all);

      ctrl.toggleMode('real_estate');
      final resolved = await ctrl.completeOnboarding();
      expect(resolved, SellOxModeKey.motors);
      expect(container.read(activeModeProvider), SellOxModeKey.motors);
      expect(container.read(onboardingCompletedProvider), isTrue);
    });

    test('handles GPS permission denied cleanly without throwing', () async {
      final container = await makeContainer(
        gpsResult: const OnboardingGpsResult(denied: true, deniedForever: true),
      );
      final granted = await container
          .read(onboardingControllerProvider.notifier)
          .requestGpsLocation();
      expect(granted, isFalse);
      final state = container.read(onboardingControllerProvider);
      expect(state.locationDenied, isTrue);
      expect(state.locationDeniedForever, isTrue);
    });

    test('saves Technopark fallback explicitly', () async {
      final container = await makeContainer();
      await container
          .read(onboardingControllerProvider.notifier)
          .useTechnoparkDefault();
      final saved = container.read(defaultExploreOriginProvider);
      expect(saved.lat, 8.5581);
      expect(saved.lng, 76.8816);
    });
  });
}
