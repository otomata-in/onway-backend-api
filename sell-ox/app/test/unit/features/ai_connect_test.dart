import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/ai_connect/application/ai_connect_controller.dart';
import 'package:sellox/features/ai_connect/data/ai_connect_repository.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';
import 'package:sellox/features/ai_connect/presentation/screens/connect_ai_screen.dart';

class _FakeAiConnectRepository implements AiConnectRepository {
  McpStatusDto status = const McpStatusDto(
    endpointUrl: 'https://mcp.onwaymarket.in/mcp',
    dailyCallsUsed: 12,
    dailyCallsLimit: 600,
    writesEnabled: false,
  );

  List<ApiTokenMetaDto> tokens = <ApiTokenMetaDto>[
    ApiTokenMetaDto(
      id: 'tok_1',
      name: 'Cursor Dev',
      tokenPrefix: 'sx_pat_9f4a',
      scopes: const <String>['listings:read'],
      createdAt: DateTime.utc(2026, 12, 20),
    ),
  ];

  List<McpAuditLogDto> logs = <McpAuditLogDto>[
    McpAuditLogDto(
      id: 'log_1',
      toolName: 'search_listings',
      status: 'OK',
      clientName: 'Claude Desktop',
      durationMs: 42,
      resultCount: 14,
      createdAt: DateTime.utc(2026, 12, 22, 10, 0),
    ),
  ];

  @override
  Future<McpStatusDto> fetchStatus() async => status;

  @override
  Future<List<ApiTokenMetaDto>> fetchTokens() async => List.of(tokens);

  @override
  Future<MintedPatDto> createPat({
    required String name,
    required List<String> scopes,
    required int expiresInDays,
    bool writesEnabled = false,
  }) async {
    if (!writesEnabled) {
      final disallowed =
          scopes.where((s) => !McpScopeDefinition.isAllowedInPhase1(s)).toList();
      if (disallowed.isNotEmpty) {
        throw const PermissionFailure(
          errorCode: ApiErrorCode.insufficientScope,
          message: 'Phase 1 PATs are read-only.',
        );
      }
    }
    final meta = ApiTokenMetaDto(
      id: 'tok_new',
      name: name,
      tokenPrefix: 'sx_pat_abcd',
      scopes: scopes,
      createdAt: DateTime.utc(2026, 12, 22),
    );
    tokens = <ApiTokenMetaDto>[meta, ...tokens];
    return MintedPatDto(
      token: meta,
      rawToken: 'sx_pat_abcd_secret_once_only_xyz',
    );
  }

  @override
  Future<void> revokePat(String tokenId) async {
    tokens = tokens.where((t) => t.id != tokenId).toList(growable: false);
  }

  @override
  Future<int> revokeAllPats({required List<String> fallbackActiveTokenIds}) async {
    final count = tokens.length;
    tokens = const <ApiTokenMetaDto>[];
    return count;
  }

  @override
  Future<McpActivityPage> fetchActivity({
    String? tool,
    String? cursor,
    int limit = 20,
  }) async {
    final filtered = tool == null
        ? logs
        : logs.where((l) => l.toolName == tool).toList(growable: false);
    return McpActivityPage(items: filtered);
  }
}

void main() {
  group('P1-APP-05 ai_connect unit tests', () {
    test('Phase 1 PAT scope allow-list rejects write scopes', () async {
      final repo = _FakeAiConnectRepository();
      final container = ProviderContainer(
        overrides: [
          aiConnectRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      await container.read(aiConnectControllerProvider.notifier).loadAll();
      final result =
          await container.read(aiConnectControllerProvider.notifier).createPat(
                name: 'Unsafe Agent',
                scopes: const <String>['listings:read', 'listings:write'],
                expiresInDays: 30,
              );

      expect(result, isNull);
      expect(
        container.read(aiConnectControllerProvider).errorMessage,
        contains('read-only'),
      );
      expect(container.read(newlyMintedPatProvider), isNull);
    });

    test('Show-once token lives in RAM only until dismissed', () async {
      final repo = _FakeAiConnectRepository();
      final container = ProviderContainer(
        overrides: [
          aiConnectRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      final minted =
          await container.read(aiConnectControllerProvider.notifier).createPat(
                name: 'Claude Desktop',
                scopes: const <String>['listings:read', 'market:read'],
                expiresInDays: 90,
              );

      expect(minted, isNotNull);
      expect(
        container.read(newlyMintedPatProvider),
        'sx_pat_abcd_secret_once_only_xyz',
      );

      final snippet = McpClientConfigSnippetBuilder.build(
        client: McpSnippetClient.claudeDesktop,
        endpointUrl: 'https://mcp.onwaymarket.in/mcp',
        rawToken: container.read(newlyMintedPatProvider),
      );
      expect(snippet, contains('sx_pat_abcd_secret_once_only_xyz'));
      expect(snippet, contains('@sellox/mcp-stdio'));

      container
          .read(aiConnectControllerProvider.notifier)
          .dismissShowOnceToken();
      expect(container.read(newlyMintedPatProvider), isNull);
    });

    test('Revoke all clears active tokens and show-once token', () async {
      final repo = _FakeAiConnectRepository();
      final container = ProviderContainer(
        overrides: [
          aiConnectRepositoryProvider.overrideWithValue(repo),
        ],
      );
      addTearDown(container.dispose);

      await container.read(aiConnectControllerProvider.notifier).loadAll();
      container.read(newlyMintedPatProvider.notifier).state = 'sx_pat_temp';
      expect(
        container.read(aiConnectControllerProvider).activeTokens,
        hasLength(1),
      );

      final ok = await container
          .read(aiConnectControllerProvider.notifier)
          .revokeAllPats();
      expect(ok, isTrue);
      expect(container.read(aiConnectControllerProvider).activeTokens, isEmpty);
      expect(container.read(newlyMintedPatProvider), isNull);
    });
  });

  group('P1-APP-05 ConnectAiScreen widget sanity', () {
    testWidgets('renders show-once PAT banner and dismisses it', (tester) async {
      final repo = _FakeAiConnectRepository();
      await tester.pumpWidget(
        ProviderScope(
          overrides: [
            aiConnectRepositoryProvider.overrideWithValue(repo),
            newlyMintedPatProvider.overrideWith((ref) => 'sx_pat_visible_once'),
          ],
          child: MaterialApp(
      localizationsDelegates: AppLocalizations.localizationsDelegates,
      supportedLocales: AppLocalizations.supportedLocales,
            theme: buildSellOxTheme(
              modeKey: 'all',
              brightness: Brightness.light,
            ),
            home: const ConnectAiScreen(),
          ),
        ),
      );
      await tester.pumpAndSettle();

      expect(find.byKey(ConnectAiScreen.showOnceBannerKey), findsOneWidget);
      expect(find.text('sx_pat_visible_once'), findsOneWidget);
      expect(find.text('Try asking your AI'), findsOneWidget);

      await tester.ensureVisible(find.text('Dismiss'));
      await tester.pumpAndSettle();
      await tester.tap(find.text('Dismiss'));
      await tester.pumpAndSettle();

      expect(find.byKey(ConnectAiScreen.showOnceBannerKey), findsNothing);
    });
  });
}
