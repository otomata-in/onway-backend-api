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
  });
}

