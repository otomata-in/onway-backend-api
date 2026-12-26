import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/widgets/sx_price_pin.dart';

void main() {
  group('SxPricePin.shortHintFromTitle', () {
    test('strips noisy leading words like Apple and extracts concise hint', () {
      expect(
        SxPricePin.shortHintFromTitle('Apple iPhone 14 128GB Midnight — 89% Battery'),
        'iPhone 14',
      );
      expect(
        SxPricePin.shortHintFromTitle('OnePlus 12 256GB Flowy Emerald'),
        'OnePlus 12',
      );
    });

    test('handles cars, plots, and long titles cleanly', () {
      expect(
        SxPricePin.shortHintFromTitle('2022 Hyundai Creta SX(O) IVT Automatic'),
        '2022 Hyundai',
      );
      expect(
        SxPricePin.shortHintFromTitle('6 Cent Residential Plot with 20ft Road'),
        '6 Cent',
      );
      expect(
        SxPricePin.shortHintFromTitle('Kuthampully Handloom Tissue Kasavu Saree'),
        'Kuthampully',
      );
    });

    test('returns null for null or blank titles', () {
      expect(SxPricePin.shortHintFromTitle(null), isNull);
      expect(SxPricePin.shortHintFromTitle('   '), isNull);
    });
  });
}

