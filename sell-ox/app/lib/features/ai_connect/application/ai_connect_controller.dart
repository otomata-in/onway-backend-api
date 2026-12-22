import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/features/ai_connect/data/ai_connect_repository.dart';
import 'package:sellox/features/ai_connect/domain/ai_connect_models.dart';

/// Overridable repository provider for tests.
final aiConnectRepositoryProvider = Provider<AiConnectRepository>((ref) {
  return DioAiConnectRepository(ref.watch(apiDioProvider));
});

/// Strictly volatile RAM holder for the most recently minted plaintext PAT.
///
/// MUST NEVER be persisted to `SharedPreferences`, `TokenVault`, or disk (`09 §9.7`).
final newlyMintedPatProvider = StateProvider<String?>((ref) => null);

/// Selected client tab for one-tap config snippets (`09 §9.3`).
final selectedSnippetClientProvider = StateProvider<McpSnippetClient>(
  (ref) => McpSnippetClient.claudeDesktop,
);

/// Controller managing `/me/ai` status, PATs, and audit log pagination.
class AiConnectController extends Notifier<AiConnectState> {
  @override
  AiConnectState build() => const AiConnectState();

  AiConnectRepository get _repo => ref.read(aiConnectRepositoryProvider);

  Future<void> loadAll({bool showSpinner = true}) async {
    if (showSpinner) {
      state = state.copyWith(
        isLoading: true,
        errorMessage: null,
      );
    }
    try {
      final results = await Future.wait<Object?>(<Future<Object?>>[
        _repo.fetchStatus(),
        _repo.fetchTokens(),
        _repo.fetchActivity(tool: state.selectedToolFilter),
      ]);
      final status = results[0]! as McpStatusDto;
      final tokens = results[1]! as List<ApiTokenMetaDto>;
      final activityPage = results[2]! as McpActivityPage;

      state = state.copyWith(
        isLoading: false,
        status: status,
        tokens: tokens,
        activity: activityPage.items,
        activityNextCursor: activityPage.nextCursor,
        hasMoreActivity: activityPage.hasMore,
        errorMessage: null,
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.displayMessage,
      );
    } on Object catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.toString(),
      );
    }
  }

  Future<MintedPatDto?> createPat({
    required String name,
    required List<String> scopes,
    required int expiresInDays,
  }) async {
    state = state.copyWith(
      isSubmitting: true,
      errorMessage: null,
      statusMessage: null,
    );
    try {
      final minted = await _repo.createPat(
        name: name,
        scopes: scopes,
        expiresInDays: expiresInDays,
        writesEnabled: state.status.writesEnabled,
      );
      if (minted.rawToken.isNotEmpty) {
        ref.read(newlyMintedPatProvider.notifier).state = minted.rawToken;
      }
      state = state.copyWith(
        isSubmitting: false,
        tokens: <ApiTokenMetaDto>[minted.token, ...state.tokens],
        errorMessage: null,
      );
      return minted;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.displayMessage,
      );
      return null;
    } on Object catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.toString(),
      );
      return null;
    }
  }

  void dismissShowOnceToken() {
    ref.read(newlyMintedPatProvider.notifier).state = null;
  }

  Future<bool> revokePat(String tokenId) async {
    state = state.copyWith(
      isSubmitting: true,
      errorMessage: null,
      statusMessage: null,
    );
    try {
      await _repo.revokePat(tokenId);
      final remaining = state.tokens
          .where((t) => t.id != tokenId)
          .toList(growable: false);
      state = state.copyWith(
        isSubmitting: false,
        tokens: remaining,
      );
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.displayMessage,
      );
      return false;
    }
  }

  Future<bool> revokeAllPats() async {
    state = state.copyWith(
      isSubmitting: true,
      errorMessage: null,
      statusMessage: null,
    );
    try {
      final ids = state.activeTokens.map((t) => t.id).toList(growable: false);
      await _repo.revokeAllPats(fallbackActiveTokenIds: ids);
      ref.read(newlyMintedPatProvider.notifier).state = null;
      state = state.copyWith(
        isSubmitting: false,
        tokens: const <ApiTokenMetaDto>[],
      );
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.displayMessage,
      );
      return false;
    }
  }

  Future<void> filterActivityByTool(String? tool) async {
    final normalized = (tool == null || tool.trim().isEmpty) ? null : tool.trim();
    state = state.copyWith(
      selectedToolFilter: normalized,
      isLoading: true,
      errorMessage: null,
    );
    try {
      final page = await _repo.fetchActivity(tool: normalized);
      state = state.copyWith(
        isLoading: false,
        activity: page.items,
        activityNextCursor: page.nextCursor,
        hasMoreActivity: page.hasMore,
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.displayMessage,
      );
    }
  }

  Future<void> loadMoreActivity() async {
    if (!state.hasMoreActivity ||
        state.activityNextCursor == null ||
        state.isLoading) {
      return;
    }
    try {
      final page = await _repo.fetchActivity(
        tool: state.selectedToolFilter,
        cursor: state.activityNextCursor,
      );
      state = state.copyWith(
        activity: <McpAuditLogDto>[...state.activity, ...page.items],
        activityNextCursor: page.nextCursor,
        hasMoreActivity: page.hasMore,
      );
    } on AppFailure catch (e) {
      state = state.copyWith(errorMessage: e.displayMessage);
    }
  }
}

final aiConnectControllerProvider =
    NotifierProvider<AiConnectController, AiConnectState>(
  AiConnectController.new,
);
