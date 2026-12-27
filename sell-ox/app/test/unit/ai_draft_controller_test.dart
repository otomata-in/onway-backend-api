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

    test('parseByoVisionJson handles fenced JSON and extracts suggestions', () {
      const raw = '''
```json
{
  "title": "6 Cent Corner Residential Plot",
  "description": "Level residential plot with wide tar road frontage.",
  "suggestedPriceInr": 3600000,
  "confidenceMap": {"title": 0.92, "description": 0.87, "suggestedPriceInr": 0.74}
}
```
''';
      final parsed = AiDraftController.parseByoVisionJson(raw);
      expect(parsed['title']?.value, '6 Cent Corner Residential Plot');
      expect(parsed['description']?.value, contains('tar road frontage'));
      expect(parsed['priceInr']?.value, 3600000);
      expect(parsed['title']?.confidence, closeTo(0.92, 0.001));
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
