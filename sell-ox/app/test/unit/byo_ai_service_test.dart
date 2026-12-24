import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _MockDio extends Mock implements Dio {}

class _MockFlutterSecureStorage extends Mock implements FlutterSecureStorage {}

void main() {
  late _MockDio mockDio;
  late _MockFlutterSecureStorage mockStorage;
  late SharedPreferences prefs;
  late ByoAiService service;

  setUpAll(() {
    registerFallbackValue(Options());
  });

  setUp(() async {
    SharedPreferences.setMockInitialValues(<String, Object>{});
    prefs = await SharedPreferences.getInstance();
    mockDio = _MockDio();
    mockStorage = _MockFlutterSecureStorage();
    service = ByoAiService(
      dio: mockDio,
      secureStorage: mockStorage,
      prefs: prefs,
    );
  });

  group('ByoAiService.validateBaseUrl', () {
    test('accepts valid HTTPS provider URLs and strips trailing slash', () {
      expect(
        ByoAiService.validateBaseUrl('https://api.groq.com'),
        'https://api.groq.com',
      );
      expect(
        ByoAiService.validateBaseUrl('https://api.groq.com/openai/'),
        'https://api.groq.com/openai',
      );
    });

    test('rejects http, localhost, and private IPv4 literals', () {
      final invalid = <String>[
        '',
        'http://api.groq.com',
        'https://localhost:8080',
        'https://127.0.0.1',
        'https://192.168.1.1',
        'https://10.0.0.5',
        'https://172.16.0.1',
        'https://172.31.255.10',
        'https://0.0.0.0',
      ];
      for (final url in invalid) {
        expect(
          () => ByoAiService.validateBaseUrl(url),
          throwsA(isA<ByoAiException>()),
          reason: 'Expected URL "$url" to be rejected',
        );
      }
    });
  });

  group('ByoAiService.maskKey', () {
    test('masks key keeping only last 4 characters', () {
      expect(ByoAiService.maskKey(''), '');
      expect(ByoAiService.maskKey('abc'), '••••');
      expect(ByoAiService.maskKey('abcd'), '••••');
      expect(ByoAiService.maskKey('AIzaSy1234567890abcd'), '••••abcd');
    });
  });

  group('ByoAiService.translateListing', () {
    test('parses JSON from mocked Dio and caches on second call', () async {
      when(
        () => mockStorage.write(
          key: ByoAiService.apiKeyStorageKey,
          value: 'test-gemini-key-9876',
        ),
      ).thenAnswer((_) async {});
      when(
        () => mockStorage.read(key: ByoAiService.apiKeyStorageKey),
      ).thenAnswer((_) async => 'test-gemini-key-9876');

      await service.saveConfigAndKey(
        const ByoAiConfig(
          enabled: true,
          provider: ByoAiProvider.gemini,
          model: 'gemini-2.0-flash',
          baseUrl: 'https://generativelanguage.googleapis.com',
        ),
        apiKey: 'test-gemini-key-9876',
      );

      // Verify raw API key is NEVER persisted in SharedPreferences.
      final storedConfigJson = prefs.getString(ByoAiService.configPrefKey)!;
      expect(storedConfigJson, isNot(contains('test-gemini-key-9876')));
      expect(storedConfigJson, contains('9876'));

      when(
        () => mockDio.post<dynamic>(
          any(),
          data: any(named: 'data'),
          options: any(named: 'options'),
        ),
      ).thenAnswer(
        (_) async => Response<dynamic>(
          requestOptions: RequestOptions(path: ''),
          statusCode: 200,
          data: <String, Object?>{
            'candidates': <Map<String, Object?>>[
              <String, Object?>{
                'content': <String, Object?>{
                  'parts': <Map<String, String>>[
                    <String, String>{
                      'text': '```json\n${jsonEncode(<String, String>{
                        'title': 'ഐഫോൺ 15 പ്രോ ₹85,000',
                        'description': 'മികച്ച അവസ്ഥയിലുള്ള ഫോൺ.',
                      })}\n```',
                    },
                  ],
                },
              },
            ],
          },
        ),
      );

      final first = await service.translateListing(
        listingId: 'lst_1',
        title: 'iPhone 15 Pro ₹85,000',
        description: 'Phone in great condition.',
        targetLangCode: 'ml',
        targetLangName: 'Malayalam',
      );

      expect(first.title, 'ഐഫോൺ 15 പ്രോ ₹85,000');
      expect(first.description, 'മികച്ച അവസ്ഥയിലുള്ള ഫോൺ.');
      expect(first.fromCache, isFalse);
      expect(first.targetLang, 'ml');
      expect(first.provider, ByoAiProvider.gemini);

      final second = await service.translateListing(
        listingId: 'lst_1',
        title: 'iPhone 15 Pro ₹85,000',
        description: 'Phone in great condition.',
        targetLangCode: 'ml',
        targetLangName: 'Malayalam',
      );

      expect(second.title, 'ഐഫോൺ 15 പ്രോ ₹85,000');
      expect(second.description, 'മികച്ച അവസ്ഥയിലുള്ള ഫോൺ.');
      expect(second.fromCache, isTrue);

      verify(
        () => mockDio.post<dynamic>(
          any(),
          data: any(named: 'data'),
          options: any(named: 'options'),
        ),
      ).called(1);
    });
  });
}
