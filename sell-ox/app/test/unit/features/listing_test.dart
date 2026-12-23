import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/features/listing/application/listing_providers.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';

class _MockDio extends Mock implements Dio {}

void main() {
  group('LandAreaConversion', () {
    test('converts cents to sqft, acres, and computes ₹/cent & ₹/sqft', () {
      final conv = LandAreaConversion.fromAttributes(
        <String, Object?>{'area_cents': 10},
        priceInr: 6000000,
      );
      expect(conv, isNotNull);
      expect(conv!.cents, closeTo(10.0, 0.001));
      expect(conv.sqft, closeTo(4356.0, 0.5));
      expect(conv.acres, closeTo(0.1, 0.001));
      expect(conv.inrPerCent, 600000);
      expect(conv.inrPerSqft, (6000000 / 4356.0).round());
    });
  });

  group('MotorsEmiEstimate', () {
    test('computes reducing-balance monthly EMI and zero-rate fallback', () {
      final standard = MotorsEmiEstimate.calculate(
        principalInr: 500000,
        annualRatePercent: 10.0,
        tenureMonths: 36,
      );
      expect(standard.monthlyEmi, greaterThan(15000));
      expect(standard.totalInterest, greaterThan(0));

      final zeroRate = MotorsEmiEstimate.calculate(
        principalInr: 120000,
        annualRatePercent: 0,
        tenureMonths: 12,
      );
      expect(zeroRate.monthlyEmi, 10000);
      expect(zeroRate.totalInterest, 0);
    });
  });

  group('ListingDetailModel', () {
    test('parses public location, media provenance, and viewerContext', () {
      final detail = ListingDetailModel.fromJson(<String, Object?>{
        'id': 'lst-1',
        'publicCode': 'SX-7K3P9Q',
        'modeKey': 'real_estate',
        'categoryKey': 'real_estate.land',
        'title': '10 Cent Plot Kazhakkoottam',
        'description': 'Wide road access',
        'price': <String, Object?>{
          'amountInr': 6000000,
          'listingType': 'SALE',
          'isNegotiable': true,
        },
        'locationPrecision': 'APPROXIMATE',
        'approxRadiusMeters': 400,
        'publicPoint': <String, Object?>{'lat': 8.5581, 'lng': 76.8816},
        'media': <Object?>[
          <String, Object?>{
            'id': 'm1',
            'takenInApp': true,
            'variants': <String, Object?>{
              'full1440': 'https://cdn.onwaymarket.in/m1.webp',
              'card720': 'https://cdn.onwaymarket.in/m1-card.webp',
            },
          },
        ],
        'seller': <String, Object?>{
          'id': 'u1',
          'displayName': 'Arun',
          'verifications': <Object?>['PHONE'],
          'soldCount': 4,
        },
        'viewerContext': <String, Object?>{
          'isWatched': true,
          'isOwner': false,
        },
      });

      expect(detail.isApproximate, isTrue);
      expect(detail.approxRadiusMeters, 400);
      expect(detail.media.first.takenInApp, isTrue);
      expect(detail.isWatched, isTrue);
      expect(detail.isNegotiable, isTrue);
      expect(detail.seller.displayName, 'Arun');
    });
  });

  group('ListingViewTracker', () {
    test('tracks POST /v1/listings/:id/view only once per session and skips owner', () async {
      final dio = _MockDio();
      when(() => dio.post<Object?>(any())).thenAnswer(
        (_) async => Response<Object?>(
          requestOptions: RequestOptions(path: '/v1/listings/lst-1/view'),
          statusCode: 200,
        ),
      );

      final repo = ListingRepository(dio);
      final tracker = ListingViewTracker(repo);

      // Owner view is skipped.
      expect(
        await tracker.trackOnce('lst-1', isOwner: true, isActive: true),
        isFalse,
      );
      // First buyer view is tracked.
      expect(
        await tracker.trackOnce('lst-1', isOwner: false, isActive: true),
        isTrue,
      );
      // Second view in same session is deduplicated.
      expect(
        await tracker.trackOnce('lst-1', isOwner: false, isActive: true),
        isFalse,
      );

      verify(() => dio.post<Object?>('/v1/listings/lst-1/view')).called(1);
    });
  });
}
