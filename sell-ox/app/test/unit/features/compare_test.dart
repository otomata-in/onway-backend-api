import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/compare/application/compare_tray_provider.dart';
import 'package:sellox/features/compare/domain/compare_models.dart';
import 'package:sellox/features/compare/presentation/compare_strings.dart';
import 'package:shared_preferences/shared_preferences.dart';

void main() {
  setUp(() {
    SharedPreferences.setMockInitialValues(<String, Object>{});
  });

  CompareTrayItem makeItem(String id, {String mode = 'real_estate', int price = 5000000}) {
    return CompareTrayItem(
      id: id,
      publicCode: 'SX-$id',
      modeKey: mode,
      title: 'Listing $id',
      priceInr: price,
    );
  }

  group('CompareTrayNotifier', () {
    test('enforces max 4 items and returns limitReached on 5th', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(compareTrayProvider.notifier);
      expect(notifier.addItem(makeItem('1')), CompareTrayAddOutcome.added);
      expect(notifier.addItem(makeItem('2')), CompareTrayAddOutcome.added);
      expect(notifier.addItem(makeItem('3')), CompareTrayAddOutcome.added);
      expect(notifier.addItem(makeItem('4')), CompareTrayAddOutcome.added);

      expect(container.read(compareTrayProvider).isFull, isTrue);
      expect(
        notifier.addItem(makeItem('5')),
        CompareTrayAddOutcome.limitReached,
      );
      expect(container.read(compareTrayProvider).count, 4);
    });

    test('warns on cross-mode add and sets hasCrossModeItems', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(compareTrayProvider.notifier);
      expect(
        notifier.addItem(makeItem('1', mode: 'real_estate')),
        CompareTrayAddOutcome.added,
      );
      expect(
        notifier.addItem(makeItem('2', mode: 'motors')),
        CompareTrayAddOutcome.addedCrossModeWarning,
      );
      expect(container.read(compareTrayProvider).hasCrossModeItems, isTrue);
    });

    test('deduplicates duplicates and removes items cleanly', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(compareTrayProvider.notifier);
      expect(notifier.addItem(makeItem('1')), CompareTrayAddOutcome.added);
      expect(
        notifier.addItem(makeItem('1')),
        CompareTrayAddOutcome.alreadyInTray,
      );
      notifier.removeById('1');
      expect(container.read(compareTrayProvider).count, 0);
    });

    test('normalizes deep-link IDs capped at 4 and deduplicated', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final ids = container
          .read(compareTrayProvider.notifier)
          .normalizeDeepLinkIds('a, b, a, c, d, e');
      expect(ids, <String>['a', 'b', 'c', 'd']);
    });
  });

  group('CompareMatrixDto', () {
    test('detects differing rows and best ₹/cent & ₹/km values', () {
      final matrix = CompareMatrixDto.fromJson(<String, Object?>{
        'listings': <Object?>[
          <String, Object?>{
            'id': 'l1',
            'publicCode': 'SX-1',
            'modeKey': 'real_estate',
            'title': 'Plot A',
            'priceInr': 6000000,
            'inrPerCent': 600000,
            'inrPerKm': 120,
          },
          <String, Object?>{
            'id': 'l2',
            'publicCode': 'SX-2',
            'modeKey': 'real_estate',
            'title': 'Plot B',
            'priceInr': 5200000,
            'inrPerCent': 520000,
            'inrPerKm': 95,
          },
        ],
        'attributeRows': <Object?>[
          <String, Object?>{
            'key': 'road_width_ft',
            'label': 'Road width',
            'bestListingId': 'l2',
            'values': <String, Object?>{'l1': '12 ft', 'l2': '20 ft'},
          },
          <String, Object?>{
            'key': 'water_source',
            'label': 'Water',
            'values': <String, Object?>{'l1': 'Well', 'l2': 'Well'},
          },
        ],
      });

      expect(matrix.lowestPriceId, 'l2');
      expect(matrix.bestInrPerCentId, 'l2');
      expect(matrix.bestInrPerKmId, 'l2');
      expect(matrix.attributeRows[0].hasDifference, isTrue);
      expect(matrix.attributeRows[1].hasDifference, isFalse);
      expect(matrix.hasCrossMode, isFalse);
    });

    test('provides bilingual en/ml strings', () {
      expect(CompareStrings.of(lookupAppLocalizations(const Locale('en'))).maxFourToast, contains('4'));
      expect(CompareStrings.of(lookupAppLocalizations(const Locale('ml'))).maxFourToast, contains('4'));
    });
  });
}
