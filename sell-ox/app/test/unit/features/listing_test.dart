import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/generated/enums.dart';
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

  group('fetchPriceInsight', () {
    Map<String, Object?> insight({required bool suppressed}) =>
        <String, Object?>{
          'verdict': suppressed ? 'UNKNOWN' : 'GOOD',
          'suggestedMinInr': null,
          'suggestedMaxInr': null,
          'medianInr': suppressed ? null : 67000,
          'p25Inr': suppressed ? null : 62000,
          'p75Inr': suppressed ? null : 72000,
          'deltaPct': suppressed ? null : -4.2,
          'sampleCount': suppressed ? 2 : 14,
          'suppressed': suppressed,
          'confidence': 0.7,
          'radiusKm': 25,
          'windowDays': 90,
          'summaryText': 'From the server',
        };

    ListingRepository repositoryReturning(Map<String, Object?> data) {
      final dio = _MockDio();
      when(
        () => dio.get<Object?>(any(), cancelToken: any(named: 'cancelToken')),
      ).thenAnswer(
        (_) async => Response<Object?>(
          requestOptions: RequestOptions(),
          data: <String, Object?>{'data': data},
        ),
      );
      return ListingRepository(dio);
    }

    test('uses the range and count from the server', () async {
      final band = await repositoryReturning(insight(suppressed: false))
          .fetchPriceInsight('lst-1');
      expect(band.bandMinInr, 62000);
      expect(band.bandMaxInr, 72000);
      expect(band.comparableCount, 14);
      expect(band.verdict, PriceVerdict.good);
    });

    test('shows no range or verdict when there are too few listings', () async {
      final band = await repositoryReturning(insight(suppressed: true))
          .fetchPriceInsight('lst-1');
      expect(band.bandMinInr, isNull);
      expect(band.bandMaxInr, isNull);
      expect(band.comparableCount, 2);
      expect(band.verdict, PriceVerdict.unknown);
    });

    test('fails instead of inventing a range', () async {
      final dio = _MockDio();
      when(
        () => dio.get<Object?>(any(), cancelToken: any(named: 'cancelToken')),
      ).thenThrow(DioException(requestOptions: RequestOptions()));
      await expectLater(
        ListingRepository(dio).fetchPriceInsight('lst-1'),
        throwsA(isA<DioException>()),
      );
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
