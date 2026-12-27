import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/features/sell/application/ai_draft_controller.dart';

void main() {
  group('AiDraftController helpers', () {
    test('filterValidServerMediaIds strips local asset_ IDs and keeps UUIDs', () {
      final filtered = AiDraftController.filterValidServerMediaIds(<String>[
        'asset_845b752a-cc4f-4ae5-b411-6895c3ca3313',
        '845b752a-cc4f-4ae5-b411-6895c3ca3313',
        '',
        'not-a-uuid',
      ]);
      expect(filtered, <String>['845b752a-cc4f-4ae5-b411-6895c3ca3313']);
    });

    test('parseByoVisionJson extracts plot per-cent pricing & attributes', () {
      const raw = '''
```json
{
  "categoryKey": "real_estate.land",
  "listingType": "SALE",
  "title": "10 Cent Residential Plot near Guruvayur Temple",
  "description": "Level 10 cent residential plot for sale near Guruvayur Temple at 2 lakhs per cent.",
  "suggestedPriceInr": 2000000,
  "pricePerUnitInr": 200000,
  "attributes": {
    "area_value": 10,
    "area_unit": "cents",
    "ownership": "freehold"
  },
  "confidenceMap": {"categoryKey": 0.96, "title": 0.92, "suggestedPriceInr": 0.90}
}
```
''';
      final parsed = AiDraftController.parseByoVisionJson(
        raw,
        allowedCategoryKeys: const <String>{'real_estate.land', 'gadgets.mobile'},
      );
      expect(parsed['categoryKey']?.value, 'real_estate.land');
      expect(parsed['listingType']?.value, 'SALE');
      expect(parsed['priceInr']?.value, 2000000);
      expect(parsed['price_per_unit_inr']?.value, 200000);
      expect(parsed['area_value']?.value, 10);
      expect(parsed['area_unit']?.value, 'cents');
      expect(parsed['ownership']?.value, 'freehold');
    });

    test('parseByoVisionJson extracts smartphone & laptop specs and filters invalid category', () {
      const phoneRaw = '''
{
  "categoryKey": "gadgets.mobile",
  "listingType": "SALE",
  "condition": "LIKE_NEW",
  "title": "iPhone 14 Pro Max 256GB — All Original Parts",
  "description": "Apple iPhone 14 Pro Max 256GB with no replacements and full original parts.",
  "suggestedPriceInr": 35000,
  "attributes": {
    "brand": "Apple",
    "model": "iPhone 14 Pro Max",
    "storage_gb": 256
  }
}
''';
      final parsedPhone = AiDraftController.parseByoVisionJson(
        phoneRaw,
        allowedCategoryKeys: const <String>{'gadgets.mobile', 'gadgets.laptop'},
      );
      expect(parsedPhone['categoryKey']?.value, 'gadgets.mobile');
      expect(parsedPhone['condition']?.value, 'LIKE_NEW');
      expect(parsedPhone['priceInr']?.value, 35000);
      expect(parsedPhone['brand']?.value, 'Apple');
      expect(parsedPhone['storage_gb']?.value, 256);

      const unknownCatRaw = '{"categoryKey": "invalid.category", "title": "Dell Latitude 7440"}';
      final parsedUnknown = AiDraftController.parseByoVisionJson(
        unknownCatRaw,
        allowedCategoryKeys: const <String>{'gadgets.laptop'},
      );
      expect(parsedUnknown.containsKey('categoryKey'), isFalse);
      expect(parsedUnknown['title']?.value, 'Dell Latitude 7440');
    });

    test('friendlyErrorMessage never exposes raw DioException boilerplate', () {
      final dioErr = DioException(
        requestOptions: RequestOptions(path: '/v1/ai/listing-draft'),
        type: DioExceptionType.badResponse,
        response: Response<Map<String, dynamic>>(
          requestOptions: RequestOptions(path: '/v1/ai/listing-draft'),
          statusCode: 400,
          data: <String, dynamic>{
            'error': <String, dynamic>{
              'code': 'VALIDATION_ERROR',
              'message': 'Invalid uuid',
            },
          },
        ),
      );
      final msg = AiDraftController.friendlyErrorMessage(dioErr);
      expect(msg, isNot(contains('developer.mozilla.org')));
      expect(msg, isNot(contains('DioException')));

      final byoMsg = AiDraftController.friendlyErrorMessage(
        const ByoAiException('API key was rejected by Gemini (HTTP 401).'),
      );
      expect(byoMsg, 'API key was rejected by Gemini (HTTP 401).');
    });

    test('parseByoVisionJson accepts 0 price for GIVEAWAY and free.* categories, drops 0 for SALE', () {
      const giveawayRaw = '''
{
  "categoryKey": "free.household",
  "listingType": "GIVEAWAY",
  "condition": "GOOD",
  "title": "Free wooden bookshelf pickup only",
  "suggestedPriceInr": 0
}
''';
      final parsedGiveaway = AiDraftController.parseByoVisionJson(giveawayRaw);
      expect(parsedGiveaway['categoryKey']?.value, 'free.household');
      expect(parsedGiveaway['listingType']?.value, 'GIVEAWAY');
      expect(parsedGiveaway['priceInr']?.value, 0);

      const freeCategoryRaw = '''
{
  "categoryKey": "free.moving_out",
  "title": "Moving out kitchen items",
  "suggestedPriceInr": 0
}
''';
      final parsedFreeCat = AiDraftController.parseByoVisionJson(freeCategoryRaw);
      expect(parsedFreeCat['categoryKey']?.value, 'free.moving_out');
      expect(parsedFreeCat['priceInr']?.value, 0);

      const zeroSaleRaw = '''
{
  "categoryKey": "gadgets.mobile",
  "listingType": "SALE",
  "title": "iPhone 13 128GB",
  "suggestedPriceInr": 0
}
''';
      final parsedZeroSale = AiDraftController.parseByoVisionJson(zeroSaleRaw);
      expect(parsedZeroSale.containsKey('priceInr'), isFalse);
    });

    test('fallbackCategoryKeys contains all 67 canonical keys across all 10 modes', () {
      const keys = AiDraftController.fallbackCategoryKeys;
      expect(keys.length, 67);
      expect(keys.toSet().length, 67);

      final modes = keys.map((k) => k.split('.').first).toSet();
      expect(
        modes,
        containsAll(<String>[
          'real_estate',
          'motors',
          'gadgets',
          'appliances',
          'furniture',
          'fashion',
          'commercial',
          'hobbies',
          'pets',
          'free',
        ]),
      );

      expect(
        keys,
        containsAll(<String>[
          'commercial.agricultural',
          'commercial.medical_clinic',
          'commercial.wholesale_lot',
          'fashion.bags_accessories',
          'fashion.ethnic_bridal',
          'fashion.kids',
          'free.electronics',
          'free.kids_baby',
          'free.moving_out',
          'hobbies.art_collectibles',
          'hobbies.board_games',
          'hobbies.cycles_outdoor',
          'pets.adoption',
          'pets.birds_legal',
        ]),
      );
    });

    test('DioAiDraftDataSource.createDraftJob forwards non-empty userNote and omits blank', () async {
      final capturedPayloads = <Map<String, Object?>>[];
      final dio = Dio();
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            capturedPayloads.add(
              Map<String, Object?>.from(options.data as Map<Object?, Object?>),
            );
            handler.resolve(
              Response<Map<String, Object?>>(
                requestOptions: options,
                statusCode: 200,
                data: const <String, Object?>{
                  'data': <String, Object?>{'jobId': 'job-42'},
                },
              ),
            );
          },
        ),
      );

      final ds = DioAiDraftDataSource(dio);
      final jobId = await ds.createDraftJob(
        mediaIds: const <String>['845b752a-cc4f-4ae5-b411-6895c3ca3313'],
        modeKey: 'motors',
        userNote: '  2019 Swift VXi single owner petrol  ',
      );
      expect(jobId, 'job-42');
      expect(capturedPayloads.first['modeKeyHint'], 'motors');
      expect(
        capturedPayloads.first['userNote'],
        '2019 Swift VXi single owner petrol',
      );

      await ds.createDraftJob(
        mediaIds: const <String>['845b752a-cc4f-4ae5-b411-6895c3ca3313'],
        modeKey: 'all',
        userNote: '   ',
      );
      expect(capturedPayloads.last.containsKey('modeKeyHint'), isFalse);
      expect(capturedPayloads.last.containsKey('userNote'), isFalse);
    });

    test('DioAiDraftDataSource.pollDraftJob extracts listingType, condition, attributes, and 0-price giveaway', () async {
      final responses = <Map<String, Object?>>[
        <String, Object?>{
          'data': <String, Object?>{
            'status': 'COMPLETED',
            'suggestion': <String, Object?>{
              'title': <String, Object?>{'en': 'Maruti Swift VXi 2019'},
              'description': 'Well maintained petrol hatchback.',
              'categoryKey': 'motors.car',
              'listingType': 'SALE',
              'condition': 'GOOD',
              'suggestedPriceInr': 485000,
              'attributes': <String, Object?>{
                'brand': 'Maruti Suzuki',
                'fuel': 'petrol',
                'owners': 1,
                'area_sqft_normalized': 999,
                'empty_attr': '   ',
              },
              'confidenceMap': <String, Object?>{
                'listingType': 0.95,
                'condition': 0.89,
                'fuel': 0.91,
              },
            },
          },
        },
        <String, Object?>{
          'data': <String, Object?>{
            'status': 'COMPLETED',
            'suggestion': <String, Object?>{
              'title': 'Free study books giveaway',
              'categoryKey': 'free.books_study',
              'listingType': 'GIVEAWAY',
              'suggestedPriceInr': 0,
            },
          },
        },
      ];
      var callIdx = 0;
      final dio = Dio();
      dio.interceptors.add(
        InterceptorsWrapper(
          onRequest: (options, handler) {
            handler.resolve(
              Response<Map<String, Object?>>(
                requestOptions: options,
                statusCode: 200,
                data: responses[callIdx++],
              ),
            );
          },
        ),
      );

      final ds = DioAiDraftDataSource(dio);
      final first = await ds.pollDraftJob('job-1');
      expect(first.isComplete, isTrue);
      expect(first.suggestions['title']?.value, 'Maruti Swift VXi 2019');
      expect(first.suggestions['categoryKey']?.value, 'motors.car');
      expect(first.suggestions['listingType']?.value, 'SALE');
      expect(first.suggestions['listingType']?.confidence, 0.95);
      expect(first.suggestions['condition']?.value, 'GOOD');
      expect(first.suggestions['priceInr']?.value, 485000);
      expect(first.suggestions['brand']?.value, 'Maruti Suzuki');
      expect(first.suggestions['fuel']?.value, 'petrol');
      expect(first.suggestions['owners']?.value, 1);
      expect(first.suggestions.containsKey('area_sqft_normalized'), isFalse);
      expect(first.suggestions.containsKey('empty_attr'), isFalse);

      final second = await ds.pollDraftJob('job-2');
      expect(second.isComplete, isTrue);
      expect(second.suggestions['listingType']?.value, 'GIVEAWAY');
      expect(second.suggestions['priceInr']?.value, 0);
    });
  });
}

