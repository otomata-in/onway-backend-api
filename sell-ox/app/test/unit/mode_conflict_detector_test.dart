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
      expect(ac?.suggestedCategoryKey, 'appliances.air_conditioner');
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

    test('detects fashion, hobbies, commercial, and free modes', () {
      final saree = ModeConflictDetector.detectMismatch(
        currentModeKey: 'gadgets',
        title: 'Kanchipuram silk saree worn once',
      );
      expect(saree?.suggestedModeKey, 'fashion');
      expect(saree?.suggestedCategoryKey, 'fashion.ethnic_bridal');

      final sneakers = ModeConflictDetector.detectMismatch(
        currentModeKey: 'furniture',
        title: 'Nike Air Force sneakers size 9',
      );
      expect(sneakers?.suggestedModeKey, 'fashion');
      expect(sneakers?.suggestedCategoryKey, 'fashion.footwear');

      final handbag = ModeConflictDetector.detectMismatch(
        currentModeKey: 'gadgets',
        title: 'Leather handbag gently used',
      );
      expect(handbag?.suggestedModeKey, 'fashion');
      expect(handbag?.suggestedCategoryKey, 'fashion.bags_accessories');

      final guitar = ModeConflictDetector.detectMismatch(
        currentModeKey: 'gadgets',
        title: 'Yamaha F310 acoustic guitar with bag',
      );
      expect(guitar?.suggestedModeKey, 'hobbies');
      expect(guitar?.suggestedCategoryKey, 'hobbies.musical_instruments');

      final treadmill = ModeConflictDetector.detectMismatch(
        currentModeKey: 'furniture',
        title: 'Motorized treadmill barely used',
      );
      expect(treadmill?.suggestedModeKey, 'hobbies');
      expect(treadmill?.suggestedCategoryKey, 'hobbies.sports_fitness');

      final cycle = ModeConflictDetector.detectMismatch(
        currentModeKey: 'furniture',
        title: 'Firefox gear bicycle 21 speed',
      );
      expect(cycle?.suggestedModeKey, 'hobbies');
      expect(cycle?.suggestedCategoryKey, 'hobbies.cycles_outdoor');

      final cnc = ModeConflictDetector.detectMismatch(
        currentModeKey: 'gadgets',
        title: 'Industrial CNC machine 3 axis',
      );
      expect(cnc?.suggestedModeKey, 'commercial');
      expect(cnc?.suggestedCategoryKey, 'commercial.machinery');

      final kitchen = ModeConflictDetector.detectMismatch(
        currentModeKey: 'appliances',
        title: 'Commercial kitchen setup and restaurant equipment',
      );
      expect(kitchen?.suggestedModeKey, 'commercial');
      expect(kitchen?.suggestedCategoryKey, 'commercial.restaurant_kitchen');

      final tractor = ModeConflictDetector.detectMismatch(
        currentModeKey: 'motors',
        title: 'Mahindra 575 DI tractor with rotavator',
      );
      expect(tractor?.suggestedModeKey, 'commercial');
      expect(tractor?.suggestedCategoryKey, 'commercial.agricultural');

      final giveaway = ModeConflictDetector.detectMismatch(
        currentModeKey: 'furniture',
        title: 'Old bookshelf giveaway free pickup',
      );
      expect(giveaway?.suggestedModeKey, 'free');
      expect(giveaway?.suggestedCategoryKey, 'free.household');
    });

    test('in free mode allows legitimate giveaways but flags priced sales and real estate/vehicles', () {
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'free',
          title: 'Old wooden study table free pickup',
        ),
        isNull,
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'free',
          title: 'Used sofa set moving out donating for free',
        ),
        isNull,
      );

      final pricedPhone = ModeConflictDetector.detectMismatch(
        currentModeKey: 'free',
        title: 'iPhone 14 Pro Max 30000',
      );
      expect(pricedPhone?.suggestedModeKey, 'gadgets');
      expect(pricedPhone?.suggestedCategoryKey, 'gadgets.mobile');

      final pricedTable = ModeConflictDetector.detectMismatch(
        currentModeKey: 'free',
        title: 'Teak dining table ₹5000',
      );
      expect(pricedTable?.suggestedModeKey, 'furniture');
      expect(pricedTable?.suggestedCategoryKey, 'furniture.dining');

      final pricedCar = ModeConflictDetector.detectMismatch(
        currentModeKey: 'free',
        title: 'Honda City 2018 5 lakh',
      );
      expect(pricedCar?.suggestedModeKey, 'motors');
      expect(pricedCar?.suggestedCategoryKey, 'motors.car');

      final unpricedCar = ModeConflictDetector.detectMismatch(
        currentModeKey: 'free',
        title: 'Maruti Swift VXi 2019 single owner',
      );
      expect(unpricedCar?.suggestedModeKey, 'motors');
      expect(unpricedCar?.suggestedCategoryKey, 'motors.car');

      final plotInFree = ModeConflictDetector.detectMismatch(
        currentModeKey: 'free',
        title: '10 cent residential plot near temple',
      );
      expect(plotInFree?.suggestedModeKey, 'real_estate');
      expect(plotInFree?.suggestedCategoryKey, 'real_estate.land');
    });

    test('maps refined subcategories across gadgets, appliances, furniture, and pets', () {
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'Apple iPad Pro 11 inch M2',
        )?.suggestedCategoryKey,
        'gadgets.tablet',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'Canon EOS 1500D DSLR camera',
        )?.suggestedCategoryKey,
        'gadgets.camera',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'Sony PS5 Disc Edition with 2 controllers',
        )?.suggestedCategoryKey,
        'gadgets.gaming',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'fashion',
          title: 'Apple Watch Series 9 GPS 45mm',
        )?.suggestedCategoryKey,
        'gadgets.smartwatch',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'Apple AirPods Pro 2nd Gen',
        )?.suggestedCategoryKey,
        'gadgets.audio',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'Samsung 253L double door fridge',
        )?.suggestedCategoryKey,
        'appliances.refrigerator',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'LG 7kg front load washing machine',
        )?.suggestedCategoryKey,
        'appliances.washing_machine',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'furniture',
          title: 'Sony Bravia 55 inch LED TV',
        )?.suggestedCategoryKey,
        'appliances.television',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: '3 seater L-shaped sofa good condition',
        )?.suggestedCategoryKey,
        'furniture.sofa',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: 'Queen size wooden bed with mattress',
        )?.suggestedCategoryKey,
        'furniture.bed',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: '3 door teak wood wardrobe',
        )?.suggestedCategoryKey,
        'furniture.wardrobe',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: '6 seater solid wood dining table',
        )?.suggestedCategoryKey,
        'furniture.dining',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: 'White Persian cat kitten 3 months old',
        )?.suggestedCategoryKey,
        'pets.cats',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: '3 feet glass aquarium with fish and filter',
        )?.suggestedCategoryKey,
        'pets.fish_aquarium',
      );
      expect(
        ModeConflictDetector.detectMismatch(
          currentModeKey: 'gadgets',
          title: 'Golden retriever puppy vaccinated',
        )?.suggestedCategoryKey,
        'pets.dogs',
      );
    });
  });
}

