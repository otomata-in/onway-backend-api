import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/features/saved/application/saved_controller.dart';
import 'package:sellox/features/saved/domain/saved_models.dart';
import 'package:sellox/features/saved/presentation/saved_strings.dart';
import 'package:sellox/features/saved/saved_routes.dart';

ListingCardDto _sampleListing({
  required String id,
  required int priceInr,
  ListingStatus status = ListingStatus.active,
  ModeKey modeKey = ModeKey.motors,
  String categoryKey = 'motors.scooter',
}) {
  return ListingCardDto(
    cardSpecs: const <ListingCardSpecDto>[],
    categoryKey: categoryKey,
    district: 'Thiruvananthapuram',
    fairPriceVerdict: PriceVerdict.fair,
    hasBoundary: false,
    id: id,
    isPromoted: false,
    listingType: ListingType.sale,
    localityName: 'Kazhakkoottam',
    locationPrecision: LocationPrecision.approximate,
    mediaCount: 2,
    modeKey: modeKey,
    openToExchange: false,
    price: PriceDisplay(
      amountInr: priceInr,
      formatted: '₹$priceInr',
      listingType: ListingType.sale,
      negotiable: true,
      shortFormatted: '₹$priceInr',
    ),
    publicCode: 'SX-TEST01',
    publicPoint: const GeoPoint(lat: 8.568, lng: 76.873),
    seller: const ListingSellerSummaryDto(
      displayName: 'Anu K',
      id: 'usr-1',
      verifications: <VerificationType>[VerificationType.phone],
    ),
    status: status,
    title: 'Honda Activa 6G',
  );
}

void main() {
  group('WatchlistEntry.priceDropDelta', () {
    test('computes delta and percentage when price dropped', () {
      final entry = WatchlistEntry(
        listingId: 'lst-1',
        listing: _sampleListing(id: 'lst-1', priceInr: 54000),
        priceAtWatchInr: 60000,
        currentPriceInr: 54000,
        watchedAt: DateTime.utc(2026, 12, 1),
      );
      final delta = entry.priceDropDelta;
      expect(delta, isNotNull);
      expect(delta!.dropInr, 6000);
      expect(delta.dropPct, 10);
      expect(delta.priceAtWatchInr, 60000);
    });

    test('returns null for GIVEAWAY (priceAtWatchInr == 0)', () {
      final entry = WatchlistEntry(
        listingId: 'lst-free',
        listing: _sampleListing(id: 'lst-free', priceInr: 0),
        priceAtWatchInr: 0,
        currentPriceInr: 0,
        watchedAt: DateTime.utc(2026, 12, 1),
      );
      expect(entry.priceDropDelta, isNull);
    });

    test('returns null when price increased since saved', () {
      final entry = WatchlistEntry(
        listingId: 'lst-up',
        listing: _sampleListing(id: 'lst-up', priceInr: 65000),
        priceAtWatchInr: 60000,
        currentPriceInr: 65000,
        watchedAt: DateTime.utc(2026, 12, 1),
      );
      expect(entry.priceDropDelta, isNull);
    });

    test('returns null when listing is SOLD or EXPIRED', () {
      final sold = WatchlistEntry(
        listingId: 'lst-sold',
        listing: _sampleListing(
          id: 'lst-sold',
          priceInr: 50000,
          status: ListingStatus.sold,
        ),
        priceAtWatchInr: 60000,
        currentPriceInr: 50000,
        watchedAt: DateTime.utc(2026, 12, 1),
      );
      expect(sold.isSold, isTrue);
      expect(sold.isUnavailable, isTrue);
      expect(sold.priceDropDelta, isNull);

      final expired = WatchlistEntry(
        listingId: 'lst-exp',
        listing: _sampleListing(
          id: 'lst-exp',
          priceInr: 50000,
          status: ListingStatus.expired,
        ),
        priceAtWatchInr: 60000,
        currentPriceInr: 50000,
        watchedAt: DateTime.utc(2026, 12, 1),
      );
      expect(expired.isExpired, isTrue);
      expect(expired.priceDropDelta, isNull);
    });

    test('buildFindSimilarUri builds /browse URI with mode, category, priceMax', () {
      final entry = WatchlistEntry(
        listingId: 'lst-1',
        listing: _sampleListing(id: 'lst-1', priceInr: 50000),
        priceAtWatchInr: 55000,
        currentPriceInr: 50000,
        watchedAt: DateTime.utc(2026, 12, 1),
      );
      final uri = entry.buildFindSimilarUri();
      expect(uri.path, '/browse');
      expect(uri.queryParameters['mode'], 'motors');
      expect(uri.queryParameters['category'], 'motors.scooter');
      expect(uri.queryParameters['priceMax'], '60000');
    });
  });

  group('SavedCompareSelectionNotifier', () {
    test('allows selecting up to 4 items and rejects a 5th', () {
      final container = ProviderContainer();
      addTearDown(container.dispose);

      final notifier = container.read(savedCompareSelectionProvider.notifier);
      expect(notifier.toggle('a'), isTrue);
      expect(notifier.toggle('b'), isTrue);
      expect(notifier.toggle('c'), isTrue);
      expect(notifier.toggle('d'), isTrue);
      expect(notifier.toggle('e'), isFalse);
      expect(container.read(savedCompareSelectionProvider).length, 4);

      // Deselecting works
      expect(notifier.toggle('b'), isTrue);
      expect(container.read(savedCompareSelectionProvider), <String>['a', 'c', 'd']);

      notifier.clear();
      expect(container.read(savedCompareSelectionProvider), isEmpty);
    });
  });

  group('savedRoutes and SavedStrings', () {
    test('exports /me/saved route', () {
      expect(savedRoutes.map((r) => r.path), contains('/me/saved'));
    });

    test('renders bilingual price drop copy', () {
      final en = SavedStrings.of(lookupAppLocalizations(const Locale('en')));
      final ml = SavedStrings.of(lookupAppLocalizations(const Locale('ml')));
      expect(en.priceDropSinceSaved('₹5,000', 10), '-₹5,000 since saved (-10%)');
      expect(ml.priceDropSinceSaved('₹5,000', 10), contains('₹5,000'));
    });
  });
}
