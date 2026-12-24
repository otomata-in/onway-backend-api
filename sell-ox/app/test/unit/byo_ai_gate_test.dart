import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';
import 'package:shared_preferences/shared_preferences.dart';

class _MockDio extends Mock implements Dio {}

class _MockSecureStorage extends Mock implements FlutterSecureStorage {}

class _FakeByoAiConfigNotifier extends ByoAiConfigNotifier {
  _FakeByoAiConfigNotifier(this._config);
  final ByoAiConfig _config;

  @override
  Future<ByoAiConfig> build() async => _config;
}

class _FakeAiConnectController extends AiConnectController {
  _FakeAiConnectController(this._state);
  final AiConnectState _state;

  @override
  AiConnectState build() => _state;
}

void main() {
  setUpAll(() {
    registerFallbackValue(Options());
  });

  group('ByoAiService.generateChatReply (Gemini)', () {
    test('sends Gemini v1beta generateContent request with x-goog-api-key',
        () async {
      SharedPreferences.setMockInitialValues(<String, Object>{});
      final prefs = await SharedPreferences.getInstance();
      final mockDio = _MockDio();
      final mockStorage = _MockSecureStorage();

      when(
        () => mockStorage.write(
          key: ByoAiService.apiKeyStorageKey,
          value: 'AIzaTestKey123456',
        ),
      ).thenAnswer((_) async {});
      when(
        () => mockStorage.read(key: ByoAiService.apiKeyStorageKey),
      ).thenAnswer((_) async => 'AIzaTestKey123456');

      final service = ByoAiService(
        dio: mockDio,
        secureStorage: mockStorage,
        prefs: prefs,
      );

      await service.saveConfigAndKey(
        const ByoAiConfig(
          enabled: true,
          provider: ByoAiProvider.gemini,
          model: 'gemini-2.0-flash',
          baseUrl: 'https://generativelanguage.googleapis.com',
        ),
        apiKey: 'AIzaTestKey123456',
      );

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
                    <String, String>{'text': 'Hello from Gemini!'},
                  ],
                },
              },
            ],
          },
        ),
      );

      final reply = await service.generateChatReply(
        message: 'Check price fairness for a 5 cent plot',
        history: const <({String role, String content})>[],
        systemPrompt: 'You are Sell-Ox AI.',
      );

      expect(reply, 'Hello from Gemini!');
      final captured = verify(
        () => mockDio.post<dynamic>(
          captureAny(),
          data: captureAny(named: 'data'),
          options: captureAny(named: 'options'),
        ),
      ).captured;
      expect(
        captured[0],
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
      );
      final opts = captured[2] as Options;
      expect(opts.headers?['x-goog-api-key'], 'AIzaTestKey123456');
    });
  });

  group('ByoAiGate.ensureConfigured', () {
    Widget buildTestApp({
      required ByoAiConfig byoConfig,
      required AiConnectState mcpState,
      required void Function(bool result) onResult,
    }) {
      final router = GoRouter(
        routes: <RouteBase>[
          GoRoute(
            path: '/',
            builder: (ctx, _) => Scaffold(
              body: Consumer(
                builder: (c, ref, _) => Center(
                  child: ElevatedButton(
                    onPressed: () async {
                      final ok = await ByoAiGate.ensureConfigured(
                        c,
                        ref,
                        featureName: 'Ask AI',
                      );
                      onResult(ok);
                    },
                    child: const Text('Trigger AI'),
                  ),
                ),
              ),
            ),
          ),
          GoRoute(
            path: RoutePaths.meSettings,
            builder: (_, __) => const Scaffold(body: Text('Settings Screen')),
          ),
          GoRoute(
            path: RoutePaths.meAi,
            builder: (_, __) => const Scaffold(body: Text('MCP Screen')),
          ),
        ],
      );

      return ProviderScope(
        overrides: <Override>[
          byoAiConfigProvider.overrideWith(
            () => _FakeByoAiConfigNotifier(byoConfig),
          ),
          aiConnectControllerProvider.overrideWith(
            () => _FakeAiConnectController(mcpState),
          ),
        ],
        child: MaterialApp.router(routerConfig: router),
      );
    }

    testWidgets('shows gate popup when neither BYO-AI nor MCP is configured',
        (tester) async {
      bool? gateResult;
      await tester.pumpWidget(
        buildTestApp(
          byoConfig: const ByoAiConfig(),
          mcpState: const AiConnectState(),
          onResult: (r) => gateResult = r,
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Trigger AI'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey<String>('ai_mcp_gate_dialog')),
        findsOneWidget,
      );
      expect(find.text('Connect your AI'), findsOneWidget);
      expect(find.text('Connect MCP'), findsOneWidget);

      await tester.tap(
        find.byKey(const ValueKey<String>('ai_mcp_gate_byo_ai_btn')),
      );
      await tester.pumpAndSettle();

      expect(gateResult, isFalse);
      expect(find.text('Settings Screen'), findsOneWidget);
    });

    testWidgets('allows feature when BYO-AI is connected', (tester) async {
      bool? gateResult;
      await tester.pumpWidget(
        buildTestApp(
          byoConfig: const ByoAiConfig(
            enabled: true,
            provider: ByoAiProvider.gemini,
            hasApiKey: true,
            apiKeyLast4: '1234',
          ),
          mcpState: const AiConnectState(),
          onResult: (r) => gateResult = r,
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Trigger AI'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey<String>('ai_mcp_gate_dialog')),
        findsNothing,
      );
      expect(gateResult, isTrue);
    });

    testWidgets('allows feature when MCP active PAT is present',
        (tester) async {
      bool? gateResult;
      await tester.pumpWidget(
        buildTestApp(
          byoConfig: const ByoAiConfig(),
          mcpState: AiConnectState(
            tokens: <ApiTokenMetaDto>[
              ApiTokenMetaDto(
                id: 'pat_1',
                name: 'Claude',
                tokenPrefix: 'sx_pat_abc',
                scopes: const <String>['listings:read'],
                createdAt: DateTime.utc(2026, 12, 1),
              ),
            ],
          ),
          onResult: (r) => gateResult = r,
        ),
      );
      await tester.pumpAndSettle();

      await tester.tap(find.text('Trigger AI'));
      await tester.pumpAndSettle();

      expect(
        find.byKey(const ValueKey<String>('ai_mcp_gate_dialog')),
        findsNothing,
      );
      expect(gateResult, isTrue);
    });
  });
}
