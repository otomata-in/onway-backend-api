import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/assistant/application/assistant_controller.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

void main() {
  group('AssistantPromptChip.forListing', () {
    test('returns mode-tailored chips for all 10 modes and default fallback', () {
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

      final appliances = AssistantPromptChip.forListing(
        'LG 55 inch 4K Smart TV',
        modeKey: 'appliances',
      );
      expect(appliances.length, 4);
      expect(appliances.any((c) => c.labelEn.contains('Appliance check')), isTrue);

      final furniture = AssistantPromptChip.forListing(
        'Wooden Study Table',
        modeKey: 'furniture',
      );
      expect(furniture.length, 4);
      expect(furniture.any((c) => c.labelEn.contains('Wood & build')), isTrue);

      final fashion = AssistantPromptChip.forListing(
        'Kanchipuram Silk Saree',
        modeKey: 'fashion',
      );
      expect(fashion.length, 4);
      expect(fashion.any((c) => c.labelEn.contains('Size & authenticity')), isTrue);

      final hobbies = AssistantPromptChip.forListing(
        'Yamaha F310 Acoustic Guitar',
        modeKey: 'hobbies',
      );
      expect(hobbies.length, 4);
      expect(hobbies.any((c) => c.labelEn.contains('Condition & parts')), isTrue);

      final pets = AssistantPromptChip.forListing(
        'Labrador Puppy for Adoption',
        modeKey: 'pets',
      );
      expect(pets.length, 4);
      expect(pets.any((c) => c.labelEn.contains('Vaccination')), isTrue);

      final commercial = AssistantPromptChip.forListing(
        'Commercial Espresso Machine',
        modeKey: 'commercial',
      );
      expect(commercial.length, 4);
      expect(commercial.any((c) => c.labelEn.contains('Specs & bill')), isTrue);

      final fallback = AssistantPromptChip.forListing(
        'Misc Item',
        modeKey: 'unknown_mode',
      );
      expect(fallback.length, 4);
      expect(fallback.any((c) => c.labelEn.contains('What to check')), isTrue);
    });

    test('returns pickup-focused chips for free mode without price/offer prompts', () {
      final freeChips = AssistantPromptChip.forListing(
        'Used Engineering Textbooks',
        modeKey: 'free',
      );
      expect(freeChips.length, 4);
      expect(freeChips.any((c) => c.labelEn == 'Still available?'), isTrue);
      expect(freeChips.any((c) => c.labelEn == 'Pickup timing'), isTrue);
      expect(freeChips.any((c) => c.labelEn == 'Condition check'), isTrue);
      expect(freeChips.any((c) => c.labelEn == 'Exact area'), isTrue);

      for (final chip in freeChips) {
        final combined =
            '${chip.labelEn} ${chip.labelMl} ${chip.promptEn} ${chip.promptMl}'
                .toLowerCase();
        expect(combined, isNot(contains('fair price')));
        expect(combined, isNot(contains('suggest an offer')));
        expect(combined, isNot(contains('send_offer')));
      }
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

