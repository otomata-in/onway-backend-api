import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/sell/domain/mode_conflict_detector.dart';

void main() {
  group('ModeConflictDetector', () {
    test('detects smartphone and laptop posted inside real_estate mode', () {
      final phone = ModeConflictDetector.detectMismatch(
        currentModeKey: 'real_estate',
        title: 'iPhone 14 Pro Max 256GB full original parts',
      );
      expect(phone?.suggestedModeKey, 'gadgets');
      expect(phone?.suggestedCategoryKey, 'gadgets.mobile');

      final laptop = ModeConflictDetector.detectMismatch(
        currentModeKey: 'real_estate',
        title: 'Dell Latitude 7440 i5 8th gen good condition',
      );
      expect(laptop?.suggestedModeKey, 'gadgets');
      expect(laptop?.suggestedCategoryKey, 'gadgets.laptop');
    });

    test('detects car and appliance posted inside real_estate mode', () {
      final car = ModeConflictDetector.detectMismatch(
        currentModeKey: 'real_estate',
        title: 'Maruti Swift VXi 2019 single owner',
      );
      expect(car?.suggestedModeKey, 'motors');
      expect(car?.suggestedCategoryKey, 'motors.car');

      final ac = ModeConflictDetector.detectMismatch(
        currentModeKey: 'real_estate',
        title: 'LG 1.5 Ton Split AC 2 years old',
      );
      expect(ac?.suggestedModeKey, 'appliances');
    });

    test('detects plot posted inside gadgets mode', () {
      final plot = ModeConflictDetector.detectMismatch(
        currentModeKey: 'gadgets',
        title: '10 cent residential plot near Guruvayur temple',
      );
      expect(plot?.suggestedModeKey, 'real_estate');
      expect(plot?.suggestedCategoryKey, 'real_estate.land');
    });

    test('avoids false positives for legitimate real estate listings', () {
      final shop = ModeConflictDetector.detectMismatch(
        currentModeKey: 'real_estate',
        title: 'Commercial space ideal for mobile phone shop',
      );
      expect(shop, isNull);

      final villa = ModeConflictDetector.detectMismatch(
        currentModeKey: 'real_estate',
        title: '4BHK Villa on 6 cents with car parking and AC',
      );
      expect(villa, isNull);
    });
  });
}

