import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/assistant/application/assistant_controller.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

void main() {
  group('AssistantPromptChip.forListing', () {
    test('returns mode-tailored chips for real_estate, gadgets, motors, and default', () {
      final re = AssistantPromptChip.forListing(
        '10 Cent Plot near Guruvayur',
        modeKey: 'real_estate',
      );
      expect(re.length, 4);
      expect(re.any((c) => c.labelEn.contains('Legal')), isTrue);

      final gadgets = AssistantPromptChip.forListing(
        'iPhone 14 Pro Max 256GB',
        modeKey: 'gadgets',
      );
      expect(gadgets.length, 4);
      expect(gadgets.any((c) => c.labelEn.contains('Device check')), isTrue);

      final motors = AssistantPromptChip.forListing(
        'Maruti Swift VXi 2019',
        modeKey: 'motors',
      );
      expect(motors.length, 4);
      expect(motors.any((c) => c.labelEn.contains('RC')), isTrue);

      final fallback = AssistantPromptChip.forListing(
        'Wooden Study Table',
        modeKey: 'furniture',
      );
      expect(fallback.length, 4);
      expect(fallback.any((c) => c.labelEn.contains('What to check')), isTrue);
    });
  });

  group('AssistantController.formatScopedListingContext', () {
    test('formats grounded snapshot without internal-only keys', () {
      final summary = AssistantController.formatScopedListingContext(<String, dynamic>{
        'title': '10 Cent Plot near Guruvayur',
        'publicCode': 'SX-ABC123',
        'modeKey': 'real_estate',
        'categoryKey': 'real_estate.land',
        'listingType': 'SALE',
        'price': <String, dynamic>{
          'formatted': '₹20,00,000',
          'negotiable': true,
          'pricePerUnit': <String, dynamic>{'formatted': '₹2L / cent'},
        },
        'localityName': 'Guruvayur',
        'district': 'Thrissur',
        'hasBoundary': true,
        'boundaryAreaCent': 10,
        'attributes': <String, dynamic>{
          'area_value': 10,
          'area_unit': 'cents',
          'area_sqft_normalized': 4356,
          'external_video_url': 'https://youtu.be/dQw4w9WgXcQ',
        },
        'description': 'Level plot with tar road access.',
      });

      expect(summary, contains('10 Cent Plot near Guruvayur (SX-ABC123)'));
      expect(summary, contains('₹20,00,000'));
      expect(summary, contains('₹2L / cent'));
      expect(summary, contains('Guruvayur, Thrissur'));
      expect(summary, contains('area_value=10'));
      expect(summary, isNot(contains('area_sqft_normalized')));
      expect(summary, isNot(contains('external_video_url')));
    });
  });
}

