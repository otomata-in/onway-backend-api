import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/assistant/application/assistant_tool_executor.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _MockDio extends Mock implements Dio {}

class _MockSecureStorage extends Mock implements FlutterSecureStorage {}

void main() {
  setUpAll(() {
    registerFallbackValue(Options());
  });

  group('AssistantToolExecutor', () {
    late _MockDio mockDio;
    late AssistantToolExecutor executor;

    setUp(() {
      mockDio = _MockDio();
      executor = AssistantToolExecutor(mockDio);
    });

    test('search_listings maps exact contract params and attr.* filters',
        () async {
      when(
        () => mockDio.get<dynamic>(
          Endpoints.search,
          queryParameters: any(named: 'queryParameters'),
        ),
      ).thenAnswer(
        (_) async => Response<dynamic>(
          requestOptions: RequestOptions(path: Endpoints.search),
          statusCode: 200,
          data: <String, Object?>{
            'data': <Map<String, Object?>>[
              <String, Object?>{
                'id': 'lst_1',
                'publicCode': 'SX-MOB1',
                'title': 'OnePlus 12 256GB',
                'price': <String, Object?>{
                  'amountInr': 47000,
                  'formatted': '₹47,000',
                },
                'listingType': 'SALE',
                'fairPriceVerdict': 'GOOD',
                'localityName': 'Vyttila',
                'district': 'Ernakulam',
              },
            ],
          },
        ),
      );

      final result = await executor.execute(
        'search_listings',
        <String, Object?>{
          'mode': 'gadgets',
          'category': 'gadgets.mobile',
          'priceMin': 30000,
          'priceMax': 60000,
          'condition': 'like_new',
          'listingType': 'sale',
          'sort': 'PRICE_ASC',
          'attributes': <String, Object?>{'ram_gb': '12'},
        },
      );

      final captured = verify(
        () => mockDio.get<dynamic>(
          Endpoints.search,
          queryParameters: captureAny(named: 'queryParameters'),
        ),
      ).captured.single as Map<String, dynamic>;

      expect(captured['category'], 'gadgets.mobile');
      expect(captured['priceMin'], 30000);
      expect(captured['priceMax'], 60000);
      expect(captured['condition'], 'LIKE_NEW');
      expect(captured['listingType'], 'SALE');
      expect(captured['sort'], 'price_asc');
      expect(captured['attr.ram_gb'], '12');
      expect(result.cards, hasLength(1));
      expect(result.cards.first.id, 'lst_1');
    });

    test('compare_listings calls /v1/listings/compare with comma ids',
        () async {
      when(
        () => mockDio.get<dynamic>(
          Endpoints.listingsCompare,
          queryParameters: any(named: 'queryParameters'),
        ),
      ).thenAnswer(
        (_) async => Response<dynamic>(
          requestOptions: RequestOptions(path: Endpoints.listingsCompare),
          statusCode: 200,
          data: <String, Object?>{'data': <String, Object?>{'items': <Object?>[]}},
        ),
      );

      final res = await executor.execute(
        'compare_listings',
        <String, Object?>{'listingIds': <String>['id_1', 'id_2']},
      );

      final captured = verify(
        () => mockDio.get<dynamic>(
          Endpoints.listingsCompare,
          queryParameters: captureAny(named: 'queryParameters'),
        ),
      ).captured.single as Map<String, dynamic>;

      expect(captured['ids'], 'id_1,id_2');
      expect(res.summary, 'Compared 2 listings');
    });

    test('get_category_schema hits /v1/categories/:key/schema', () async {
      when(() => mockDio.get<dynamic>(Endpoints.categorySchema('real_estate.land')))
          .thenAnswer(
        (_) async => Response<dynamic>(
          requestOptions: RequestOptions(path: ''),
          statusCode: 200,
          data: <String, Object?>{'data': <String, Object?>{'fields': <Object?>[]}},
        ),
      );

      final res = await executor.execute(
        'get_category_schema',
        <String, Object?>{'categoryKey': 'real_estate.land'},
      );
      expect(res.summary, 'Schema for real_estate.land');
    });

    test('sendEnquiryNow creates conversation and posts idempotent TEXT message',
        () async {
      when(
        () => mockDio.post<Object?>(
          Endpoints.conversations,
          data: any(named: 'data'),
        ),
      ).thenAnswer(
        (_) async => Response<Object?>(
          requestOptions: RequestOptions(path: Endpoints.conversations),
          statusCode: 201,
          data: <String, Object?>{'conversationId': 'conv_99'},
        ),
      );
      when(
        () => mockDio.post<Object?>(
          Endpoints.conversationMessages('conv_99'),
          data: any(named: 'data'),
          options: any(named: 'options'),
        ),
      ).thenAnswer(
        (_) async => Response<Object?>(
          requestOptions:
              RequestOptions(path: Endpoints.conversationMessages('conv_99')),
          statusCode: 201,
          data: <String, Object?>{'id': 'msg_1'},
        ),
      );

      final convId = await executor.sendEnquiryNow(
        listingId: 'lst_iphone_14',
        message: 'Is this still available? Please share your number.',
      );
      expect(convId, 'conv_99');

      verify(
        () => mockDio.post<Object?>(
          Endpoints.conversations,
          data: <String, Object?>{'listingId': 'lst_iphone_14'},
        ),
      ).called(1);
      verify(
        () => mockDio.post<Object?>(
          Endpoints.conversationMessages('conv_99'),
          data: any(named: 'data'),
          options: any(named: 'options'),
        ),
      ).called(1);
    });
  });

  group('ByoAiService.generateToolAwareReply', () {
    test('runs 2-turn Gemini functionCall -> functionResponse preserving thoughtSignature',
        () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();
      final mockDio = _MockDio();
      final mockStorage = _MockSecureStorage();

      when(
        () => mockStorage.write(
          key: ByoAiService.apiKeyStorageKey,
          value: 'AQ.TestKey1234',
        ),
      ).thenAnswer((_) async {});
      when(
        () => mockStorage.read(key: ByoAiService.apiKeyStorageKey),
      ).thenAnswer((_) async => 'AQ.TestKey1234');

      final service = ByoAiService(
        dio: mockDio,
        secureStorage: mockStorage,
        prefs: prefs,
      );
      await service.saveConfigAndKey(
        const ByoAiConfig(
          enabled: true,
          provider: ByoAiProvider.gemini,
          model: 'gemini-3.5-flash-lite',
        ),
        apiKey: 'AQ.TestKey1234',
      );

      var turn = 0;
      Map<String, Object?>? secondCallData;
      when(
        () => mockDio.post<dynamic>(
          any(),
          data: any(named: 'data'),
          options: any(named: 'options'),
        ),
      ).thenAnswer((invocation) async {
        turn++;
        if (turn == 1) {
          return Response<dynamic>(
            requestOptions: RequestOptions(path: ''),
            statusCode: 200,
            data: <String, Object?>{
              'candidates': <Map<String, Object?>>[
                <String, Object?>{
                  'content': <String, Object?>{
                    'role': 'model',
                    'parts': <Map<String, Object?>>[
                      <String, Object?>{
                        'functionCall': <String, Object?>{
                          'name': 'search_listings',
                          'args': <String, Object?>{'category': 'gadgets.mobile'},
                        },
                        'thoughtSignature': 'sig_abc123',
                      },
                    ],
                  },
                },
              ],
            },
          );
        }
        secondCallData = invocation.namedArguments[#data] as Map<String, Object?>;
        return Response<dynamic>(
          requestOptions: RequestOptions(path: ''),
          statusCode: 200,
          data: <String, Object?>{
            'candidates': <Map<String, Object?>>[
              <String, Object?>{
                'content': <String, Object?>{
                  'role': 'model',
                  'parts': <Map<String, Object?>>[
                    <String, Object?>{'text': 'Found OnePlus 12 at ₹47,000.'},
                  ],
                },
              },
            ],
          },
        );
      });

      final reply = await service.generateToolAwareReply(
        message: 'Show phones',
        history: const <({String role, String content})>[],
        systemPrompt: 'Use tools.',
        functionDeclarations: AssistantToolExecutor.geminiFunctionDeclarations,
        onToolCall: (name, args) async {
          expect(name, 'search_listings');
          expect(args['category'], 'gadgets.mobile');
          return <String, Object?>{'count': 1};
        },
      );

      expect(reply, 'Found OnePlus 12 at ₹47,000.');
      expect(turn, 2);
      final contents = secondCallData!['contents']! as List<Map<String, Object?>>;
      final modelParts = contents[1]['parts']! as List<dynamic>;
      expect((modelParts.first as Map)['thoughtSignature'], 'sig_abc123');
    });
  });
}

