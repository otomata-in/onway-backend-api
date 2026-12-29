import 'dart:async';
import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/ai/byo_ai_models.dart';
import 'package:sellox/core/ai/byo_ai_service.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/features/assistant/application/assistant_rag_grounder.dart';
import 'package:sellox/features/assistant/application/assistant_tool_executor.dart';
import 'package:sellox/features/assistant/data/assistant_repository.dart';
import 'package:sellox/features/assistant/data/assistant_session_store.dart';
import 'package:sellox/features/assistant/domain/assistant_context_window.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/deals/application/deals_inbox_controller.dart';
import 'package:sellox/features/deals/application/focus_deals_provider.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Overridable repository provider for widget/unit tests.
final assistantRepositoryProvider = Provider<AssistantRepository>((ref) {
  return DioAssistantRepository(ref.watch(apiDioProvider));
});

/// SharedPreferences key storing private per-deal notes created via AI or UI.
const String kDealsNotesPrefsKey = 'deals_notes_v1';

typedef _PendingLocalHitl = ({
  String kind,
  String targetId,
  List<String> targetIds,
  String title,
  String message,
  int? amountInr,
  bool? archived,
  String? scheduledAt,
  String? safeMeetSpotId,
  String? customLocationLabel,
  String? subAction,
  Map<String, Object?>? draftPayload,
  bool? isAnonymous,
});

/// Controller managing the In-App AI Assistant transcript and SSE stream.
class AssistantController extends Notifier<AssistantState> {
  StreamSubscription<AssistantSseEvent>? _subscription;
  final Map<String, _PendingLocalHitl> _pendingLocalHitl =
      <String, _PendingLocalHitl>{};

  @override
  AssistantState build() {
    ref.onDispose(() {
      unawaited(_subscription?.cancel());
      _subscription = null;
    });
    return const AssistantState();
  }

  final Map<String, String> _scopedListingSummaryCache = <String, String>{};
  DateTime? _sessionCreatedAtUtc;
  bool _sessionPinned = false;
  int _sessionOpSeq = 0;
  bool _initialHydrated = false;
  Future<void>? _pendingHydration;

  AssistantRepository get _repo => ref.read(assistantRepositoryProvider);
  AssistantSessionStore get _store => ref.read(assistantSessionStoreProvider);

  String get _userKey {
    final auth = ref.read(authStateProvider);
    if (auth is AuthAuthenticated && auth.user.id.trim().isNotEmpty) {
      return auth.user.id.trim();
    }
    return 'guest';
  }

  String _newSessionId() =>
      'sess_${DateTime.now().toUtc().microsecondsSinceEpoch}';

  /// Refreshes [AssistantState.recentSessions] from [AssistantSessionStore].
  Future<void> refreshSessions() async {
    try {
      final sessions = await _store.listSessions(_userKey);
      state = state.copyWith(recentSessions: sessions);
    } on Object {
      // Non-fatal: keep existing in-memory list if disk read fails.
    }
  }

  /// Formats a public `/v1/listings/:id` JSON payload into a concise grounded
  /// summary injected into the assistant system prompt on turn 1.
  static String formatScopedListingContext(Map<String, dynamic> data) {
    final lines = <String>[];
    final title = data['title']?.toString().trim();
    final publicCode = data['publicCode']?.toString().trim();
    if (title != null && title.isNotEmpty) {
      lines.add(
        '- Title: $title${publicCode != null && publicCode.isNotEmpty ? ' ($publicCode)' : ''}',
      );
    }
    final mode = data['modeKey']?.toString();
    final cat = data['categoryKey']?.toString();
    final listingType = data['listingType']?.toString();
    final condition = data['condition']?.toString();
    lines.add(
      '- Category: ${cat ?? mode ?? 'unknown'} · Type: ${listingType ?? 'SALE'}${condition != null && condition.isNotEmpty ? ' · Condition: $condition' : ''}',
    );
    final priceObj = data['price'];
    if (priceObj is Map) {
      final formatted = priceObj['formatted'] ?? priceObj['amountInr'];
      final neg = priceObj['negotiable'] == true ? ' (Negotiable)' : '';
      final perUnit = priceObj['pricePerUnit'];
      final unitStr = perUnit is Map && perUnit['formatted'] != null
          ? ' · ${perUnit['formatted']}'
          : '';
      if (formatted != null) {
        lines.add('- Price: $formatted$unitStr$neg');
      }
    } else if (data['priceInr'] != null) {
      lines.add('- Price: ₹${data['priceInr']}');
    }
    final locality = data['localityName']?.toString().trim();
    final district = data['district']?.toString().trim();
    final locParts = <String>[
      if (locality != null && locality.isNotEmpty) locality,
      if (district != null && district.isNotEmpty) district,
    ];
    if (locParts.isNotEmpty) {
      lines.add('- Location: ${locParts.join(', ')}');
    }
    final boundaryCent = data['boundaryAreaCent'];
    if (data['hasBoundary'] == true) {
      lines.add(
        '- Plot boundary: Marked on map${boundaryCent != null ? ' (~$boundaryCent cents)' : ''}',
      );
    }
    final attrs = data['attributes'];
    if (attrs is Map && attrs.isNotEmpty) {
      final specPairs = <String>[];
      for (final entry in attrs.entries) {
        final k = entry.key.toString();
        if (k == 'area_sqft_normalized' ||
            k == 'external_video_url' ||
            k == 'youtube_video_url') {
          continue;
        }
        final v = entry.value;
        if (v == null || v.toString().trim().isEmpty) continue;
        specPairs.add('$k=$v');
        if (specPairs.length >= 12) break;
      }
      if (specPairs.isNotEmpty) {
        lines.add('- Specs: ${specPairs.join(', ')}');
      }
    }
    final desc = data['description']?.toString().trim();
    if (desc != null && desc.isNotEmpty) {
      final clipped = desc.length > 350 ? '${desc.substring(0, 350)}…' : desc;
      lines.add('- Description: $clipped');
    }
    return lines.join('\n');
  }

  Future<String?> _loadScopedListingSummary(String listingId) async {
    final cached = _scopedListingSummaryCache[listingId];
    if (cached != null) {
      return cached;
    }
    try {
      final dio = ref.read(apiDioProvider);
      final resp =
          await dio.get<Map<String, dynamic>>(Endpoints.listing(listingId));
      final raw = resp.data?['data'];
      if (raw is Map<String, dynamic>) {
        final summary = formatScopedListingContext(raw);
        if (summary.isNotEmpty) {
          _scopedListingSummaryCache[listingId] = summary;
          return summary;
        }
      }
    } on Object {
      // Non-fatal: Gemini can still call get_listing_detail tool directly.
    }
    return null;
  }

  void configureContext({
    String? modeKey,
    String? localeCode,
    String? localityLabel,
    double? latitude,
    double? longitude,
    String? scopedListingId,
    String? scopedListingTitle,
    bool replaceScope = false,
  }) {
    final nextScopedId =
        replaceScope ? scopedListingId : (scopedListingId ?? state.scopedListingId);
    final nextScopedTitle = replaceScope
        ? scopedListingTitle
        : (scopedListingTitle ?? state.scopedListingTitle);
    final normalizedCurrentScope = state.scopedListingId?.trim();
    final normalizedNextScope = nextScopedId?.trim();
    final scopeChanged = replaceScope &&
        (normalizedNextScope ?? '') != (normalizedCurrentScope ?? '');

    if (scopeChanged) {
      final outgoingState = state;
      final outgoingCreatedAt = _sessionCreatedAtUtc;
      final outgoingPinned = _sessionPinned;
      final opSeq = ++_sessionOpSeq;

      unawaited(_subscription?.cancel());
      _subscription = null;
      _pendingLocalHitl.clear();
      _sessionCreatedAtUtc = DateTime.now().toUtc();
      _sessionPinned = false;
      _initialHydrated = true;

      state = state.copyWith(
        sessionId: _newSessionId(),
        sessionTitle: null,
        modeKey: modeKey ?? state.modeKey,
        localeCode: localeCode ?? state.localeCode,
        localityLabel: localityLabel ?? state.localityLabel,
        latitude: latitude ?? state.latitude,
        longitude: longitude ?? state.longitude,
        scopedListingId: nextScopedId,
        scopedListingTitle: nextScopedTitle,
        messages: const <AssistantMessage>[],
        rollingSummary: null,
        summarizedUpToMessageId: null,
        referencedListings: const <AssistantReferencedListing>[],
        actionOutcomes: const <AssistantActionOutcome>[],
        isStreaming: false,
        errorMessage: null,
        errorRetryable: false,
        pendingNavigationRoute: null,
      );

      _pendingHydration = _persistAndResumeScope(
        opSeq: opSeq,
        outgoingState: outgoingState,
        outgoingCreatedAt: outgoingCreatedAt,
        outgoingPinned: outgoingPinned,
        targetScopedListingId: normalizedNextScope,
      );
      return;
    }

    state = state.copyWith(
      modeKey: modeKey ?? state.modeKey,
      localeCode: localeCode ?? state.localeCode,
      localityLabel: localityLabel ?? state.localityLabel,
      latitude: latitude ?? state.latitude,
      longitude: longitude ?? state.longitude,
      scopedListingId: nextScopedId,
      scopedListingTitle: nextScopedTitle,
    );

    if (!_initialHydrated && state.messages.isEmpty && !state.isStreaming) {
      _initialHydrated = true;
      final opSeq = ++_sessionOpSeq;
      _pendingHydration = _hydrateInitialSession(
        opSeq: opSeq,
        targetScopedListingId: normalizedNextScope,
      );
    }
  }

  Future<void> _persistAndResumeScope({
    required int opSeq,
    required AssistantState outgoingState,
    required DateTime? outgoingCreatedAt,
    required bool outgoingPinned,
    required String? targetScopedListingId,
  }) async {
    try {
      if (outgoingState.messages.isNotEmpty) {
        await _persistSessionSnapshot(
          outgoingState,
          createdAtUtc: outgoingCreatedAt,
          pinned: outgoingPinned,
        );
      }
      await _resumeLatestForScope(
        opSeq: opSeq,
        targetScopedListingId: targetScopedListingId,
      );
    } on Object {
      // Non-fatal: keep fresh in-memory session if persistence fails.
    }
  }

  Future<void> _hydrateInitialSession({
    required int opSeq,
    required String? targetScopedListingId,
  }) async {
    try {
      await _resumeLatestForScope(
        opSeq: opSeq,
        targetScopedListingId: targetScopedListingId,
      );
    } on Object {
      // Non-fatal: keep empty session if disk read fails.
    }
  }

  Future<void> _resumeLatestForScope({
    required int opSeq,
    required String? targetScopedListingId,
  }) async {
    final userKey = _userKey;
    final sessions = await _store.listSessions(userKey);
    if (opSeq != _sessionOpSeq) return;

    final hasListing =
        targetScopedListingId != null && targetScopedListingId.isNotEmpty;
    final match = hasListing
        ? await _store.findLatestForListing(userKey, targetScopedListingId)
        : await _store.findLatestGeneral(userKey);
    if (opSeq != _sessionOpSeq) return;

    if (match != null && state.messages.isEmpty && !state.isStreaming) {
      final record = await _store.loadSession(userKey, match.id);
      if (opSeq != _sessionOpSeq) return;
      if (record != null && state.messages.isEmpty && !state.isStreaming) {
        _applyLoadedRecord(record, sessions);
        return;
      }
    }

    state = state.copyWith(
      sessionId: state.sessionId ?? _newSessionId(),
      recentSessions: sessions,
    );
  }

  void _applyLoadedRecord(
    AssistantSessionRecord record,
    List<AssistantSessionSummary> sessions,
  ) {
    final isListing =
        record.summary.scopeKind == AssistantSessionScopeKind.listing;
    _sessionCreatedAtUtc = record.summary.createdAtUtc;
    _sessionPinned = record.summary.pinned;

    state = state.copyWith(
      sessionId: record.summary.id,
      sessionTitle: record.summary.title,
      modeKey: record.summary.modeKey,
      localityLabel: record.summary.localityName ?? state.localityLabel,
      scopedListingId: isListing ? record.summary.scopedListingId : null,
      scopedListingTitle: isListing ? record.summary.scopedListingTitle : null,
      messages: record.messages,
      rollingSummary: record.rollingSummary,
      summarizedUpToMessageId: record.summarizedUpToMessageId,
      referencedListings: record.referencedListings,
      actionOutcomes: record.actionOutcomes,
      recentSessions: sessions,
      isStreaming: false,
      errorMessage: null,
      errorRetryable: false,
      pendingNavigationRoute: null,
    );
  }

  /// Starts a fresh empty chat session after persisting the current one.
  Future<void> startNewChat({bool keepListingScope = false}) async {
    final opSeq = ++_sessionOpSeq;
    await _subscription?.cancel();
    _subscription = null;
    _pendingLocalHitl.clear();

    if (state.messages.isNotEmpty) {
      await _persistCurrentSession();
    }
    if (opSeq != _sessionOpSeq) return;

    _sessionCreatedAtUtc = DateTime.now().toUtc();
    _sessionPinned = false;
    _initialHydrated = true;

    final sessions = await _store.listSessions(_userKey);
    if (opSeq != _sessionOpSeq) return;

    state = state.copyWith(
      sessionId: _newSessionId(),
      sessionTitle: null,
      scopedListingId: keepListingScope ? state.scopedListingId : null,
      scopedListingTitle: keepListingScope ? state.scopedListingTitle : null,
      messages: const <AssistantMessage>[],
      rollingSummary: null,
      summarizedUpToMessageId: null,
      referencedListings: const <AssistantReferencedListing>[],
      actionOutcomes: const <AssistantActionOutcome>[],
      recentSessions: sessions,
      isStreaming: false,
      errorMessage: null,
      errorRetryable: false,
      pendingNavigationRoute: null,
    );
  }

  /// Switches the active conversation to a previously persisted session.
  Future<void> switchSession(String sessionId) async {
    final targetId = sessionId.trim();
    if (targetId.isEmpty) return;
    if (targetId == state.sessionId && state.messages.isNotEmpty) return;

    final opSeq = ++_sessionOpSeq;
    await _subscription?.cancel();
    _subscription = null;
    _pendingLocalHitl.clear();

    if (state.messages.isNotEmpty) {
      await _persistCurrentSession();
    }
    if (opSeq != _sessionOpSeq) return;

    final userKey = _userKey;
    final record = await _store.loadSession(userKey, targetId);
    final sessions = await _store.listSessions(userKey);
    if (opSeq != _sessionOpSeq) return;

    if (record == null) {
      state = state.copyWith(recentSessions: sessions);
      return;
    }

    _initialHydrated = true;
    _applyLoadedRecord(record, sessions);
  }

  /// Renames a persisted session in both index and record.
  Future<void> renameSession(String sessionId, String newTitle) async {
    final trimmed = newTitle.trim();
    if (trimmed.isEmpty) return;
    final sessions = await _store.renameSession(_userKey, sessionId, trimmed);
    state = state.copyWith(
      recentSessions: sessions,
      sessionTitle: state.sessionId == sessionId ? trimmed : state.sessionTitle,
    );
  }

  /// Toggles the pinned status of a persisted session.
  Future<void> togglePinSession(String sessionId) async {
    final sessions = await _store.togglePinSession(_userKey, sessionId);
    if (state.sessionId == sessionId) {
      final updated = sessions.where((s) => s.id == sessionId).firstOrNull;
      if (updated != null) {
        _sessionPinned = updated.pinned;
      }
    }
    state = state.copyWith(recentSessions: sessions);
  }

  /// Deletes a persisted session; if it was active, resets to a fresh chat.
  Future<void> deleteSession(String sessionId) async {
    final sessions = await _store.deleteSession(_userKey, sessionId);
    if (state.sessionId == sessionId) {
      _sessionOpSeq++;
      await _subscription?.cancel();
      _subscription = null;
      _pendingLocalHitl.clear();
      _sessionCreatedAtUtc = DateTime.now().toUtc();
      _sessionPinned = false;
      state = state.copyWith(
        sessionId: _newSessionId(),
        sessionTitle: null,
        scopedListingId: null,
        scopedListingTitle: null,
        messages: const <AssistantMessage>[],
        rollingSummary: null,
        summarizedUpToMessageId: null,
        referencedListings: const <AssistantReferencedListing>[],
        actionOutcomes: const <AssistantActionOutcome>[],
        recentSessions: sessions,
        isStreaming: false,
        errorMessage: null,
        errorRetryable: false,
        pendingNavigationRoute: null,
      );
    } else {
      state = state.copyWith(recentSessions: sessions);
    }
  }

  /// Clears all persisted sessions for the current user and starts fresh.
  Future<void> clearAllSessions() async {
    _sessionOpSeq++;
    await _subscription?.cancel();
    _subscription = null;
    _pendingLocalHitl.clear();
    await _store.clearAllSessions(_userKey);
    _sessionCreatedAtUtc = DateTime.now().toUtc();
    _sessionPinned = false;
    state = state.copyWith(
      sessionId: _newSessionId(),
      sessionTitle: null,
      scopedListingId: null,
      scopedListingTitle: null,
      messages: const <AssistantMessage>[],
      rollingSummary: null,
      summarizedUpToMessageId: null,
      referencedListings: const <AssistantReferencedListing>[],
      actionOutcomes: const <AssistantActionOutcome>[],
      recentSessions: const <AssistantSessionSummary>[],
      isStreaming: false,
      errorMessage: null,
      errorRetryable: false,
      pendingNavigationRoute: null,
    );
  }

  Future<void> clearListingScope() async {
    final opSeq = ++_sessionOpSeq;
    await _subscription?.cancel();
    _subscription = null;
    _pendingLocalHitl.clear();

    if (state.messages.isNotEmpty) {
      await _persistCurrentSession();
    }
    if (opSeq != _sessionOpSeq) return;

    _sessionCreatedAtUtc = DateTime.now().toUtc();
    _sessionPinned = false;
    _initialHydrated = true;

    state = state.copyWith(
      sessionId: _newSessionId(),
      sessionTitle: null,
      scopedListingId: null,
      scopedListingTitle: null,
      messages: const <AssistantMessage>[],
      rollingSummary: null,
      summarizedUpToMessageId: null,
      referencedListings: const <AssistantReferencedListing>[],
      actionOutcomes: const <AssistantActionOutcome>[],
      isStreaming: false,
      errorMessage: null,
      errorRetryable: false,
      pendingNavigationRoute: null,
    );

    await _resumeLatestForScope(
      opSeq: opSeq,
      targetScopedListingId: null,
    );
  }

  static String _deriveSessionTitle(AssistantState s) {
    final existing = s.sessionTitle?.trim();
    if (existing != null && existing.isNotEmpty) {
      return existing;
    }
    if (s.hasListingScope) {
      final listingTitle = s.scopedListingTitle?.trim();
      if (listingTitle != null && listingTitle.isNotEmpty) {
        return listingTitle.length <= 48
            ? listingTitle
            : '${listingTitle.substring(0, 47)}…';
      }
    }
    for (final msg in s.messages) {
      if (msg.role == AssistantMessageRole.user) {
        final cleaned = msg.text.replaceAll(RegExp(r'\s+'), ' ').trim();
        if (cleaned.isNotEmpty) {
          return cleaned.length <= 48
              ? cleaned
              : '${cleaned.substring(0, 47)}…';
        }
      }
    }
    return 'New chat';
  }

  static String _deriveLastMessagePreview(List<AssistantMessage> messages) {
    for (var i = messages.length - 1; i >= 0; i--) {
      final cleaned = messages[i].text.replaceAll(RegExp(r'\s+'), ' ').trim();
      if (cleaned.isNotEmpty) {
        return cleaned.length <= 120
            ? cleaned
            : '${cleaned.substring(0, 119)}…';
      }
    }
    return '';
  }

  static List<AssistantReferencedListing> _mergeReferencedListings(
    List<AssistantReferencedListing> existing,
    List<AssistantMessage> messages,
    String modeKey,
  ) {
    final ordered = <String, AssistantReferencedListing>{};
    for (final ref in existing) {
      if (ref.id.trim().isNotEmpty) {
        ordered[ref.id.trim()] = ref;
      }
    }
    for (final msg in messages) {
      for (final card in msg.listings) {
        final id = card.id.trim();
        if (id.isEmpty) continue;
        // Move to end so most recently seen cards stay within the latest 12.
        ordered.remove(id);
        ordered[id] = AssistantReferencedListing(
          id: id,
          title: card.title,
          shortPrice: card.priceInr > 0 ? '₹${card.priceInr}' : card.listingType,
          locality: card.locality,
          modeKey: modeKey,
        );
      }
    }
    final list = ordered.values.toList(growable: false);
    return list.length > 12 ? list.sublist(list.length - 12) : list;
  }

  static List<Map<String, String>> _referencedListingsAsMaps(
    List<AssistantReferencedListing> refs,
  ) {
    return refs
        .map(
          (r) => <String, String>{
            'id': r.id,
            'title': r.title,
            if (r.shortPrice != null && r.shortPrice!.isNotEmpty)
              'price': r.shortPrice!,
            if (r.locality != null && r.locality!.isNotEmpty)
              'locality': r.locality!,
            if (r.publicCode != null && r.publicCode!.isNotEmpty)
              'ref': r.publicCode!,
            if (r.modeKey != null && r.modeKey!.isNotEmpty)
              'mode': r.modeKey!,
          },
        )
        .toList(growable: false);
  }

  Future<List<AssistantSessionSummary>> _persistSessionSnapshot(
    AssistantState snapshot, {
    DateTime? createdAtUtc,
    bool pinned = false,
  }) async {
    final sessionId = (snapshot.sessionId?.trim().isNotEmpty ?? false)
        ? snapshot.sessionId!.trim()
        : _newSessionId();
    final now = DateTime.now().toUtc();
    final effectiveCreatedAt = createdAtUtc ??
        (snapshot.messages.isNotEmpty ? snapshot.messages.first.createdAt : now);
    final sanitizedMessages = snapshot.messages
        .map((m) => m.isStreaming ? m.copyWith(isStreaming: false) : m)
        .toList(growable: false);

    final summary = AssistantSessionSummary(
      id: sessionId,
      title: _deriveSessionTitle(snapshot),
      scopeKind: snapshot.hasListingScope
          ? AssistantSessionScopeKind.listing
          : AssistantSessionScopeKind.general,
      scopedListingId:
          snapshot.hasListingScope ? snapshot.scopedListingId : null,
      scopedListingTitle:
          snapshot.hasListingScope ? snapshot.scopedListingTitle : null,
      modeKey: snapshot.modeKey,
      localityName: snapshot.localityLabel,
      lastMessagePreview: _deriveLastMessagePreview(sanitizedMessages),
      messageCount: sanitizedMessages.length,
      pinned: pinned,
      hasRollingSummary: snapshot.rollingSummary != null &&
          snapshot.rollingSummary!.trim().isNotEmpty,
      createdAtUtc: effectiveCreatedAt,
      updatedAtUtc: now,
    );

    final record = AssistantSessionRecord(
      summary: summary,
      messages: sanitizedMessages,
      rollingSummary: snapshot.rollingSummary,
      summarizedUpToMessageId: snapshot.summarizedUpToMessageId,
      referencedListings: snapshot.referencedListings,
      actionOutcomes: snapshot.actionOutcomes,
    );

    return _store.saveSession(_userKey, record);
  }

  Future<void> _persistCurrentSession() async {
    if (state.messages.isEmpty) return;
    final sessionId = (state.sessionId?.trim().isNotEmpty ?? false)
        ? state.sessionId!.trim()
        : _newSessionId();
    final title = _deriveSessionTitle(state);
    if (state.sessionId != sessionId || state.sessionTitle != title) {
      state = state.copyWith(sessionId: sessionId, sessionTitle: title);
    }
    try {
      final sessions = await _persistSessionSnapshot(
        state,
        createdAtUtc: _sessionCreatedAtUtc,
        pinned: _sessionPinned,
      );
      state = state.copyWith(recentSessions: sessions);
    } on Object {
      // Non-fatal: keep in-memory conversation intact if disk write fails.
    }
  }

  Future<void> _finalizeAfterReply({
    ByoAiConfig? byoConfig,
    BuiltContextWindow? window,
  }) async {
    final mergedRefs = _mergeReferencedListings(
      state.referencedListings,
      state.messages,
      state.modeKey,
    );
    final sessionId = (state.sessionId?.trim().isNotEmpty ?? false)
        ? state.sessionId!.trim()
        : _newSessionId();
    final title = _deriveSessionTitle(state);
    _sessionCreatedAtUtc ??= state.messages.isNotEmpty
        ? state.messages.first.createdAt
        : DateTime.now().toUtc();

    state = state.copyWith(
      sessionId: sessionId,
      sessionTitle: title,
      referencedListings: mergedRefs,
    );

    await _persistCurrentSession();

    if (byoConfig != null &&
        window != null &&
        window.needsCompaction &&
        window.turnsToCompact.isNotEmpty &&
        window.newSummarizedUpToId != null) {
      unawaited(
        _runBackgroundCompaction(
          targetSessionId: sessionId,
          byoConfig: byoConfig,
          previousSummary: state.rollingSummary,
          turnsToCompact: window.turnsToCompact,
          newSummarizedUpToId: window.newSummarizedUpToId!,
          referencedListings: mergedRefs,
        ),
      );
    }
  }

  Future<void> _runBackgroundCompaction({
    required String targetSessionId,
    required ByoAiConfig byoConfig,
    required String? previousSummary,
    required List<ContextWindowTurn> turnsToCompact,
    required String newSummarizedUpToId,
    required List<AssistantReferencedListing> referencedListings,
  }) async {
    try {
      final byoService = ref.read(byoAiServiceProvider);
      final apiKey = await byoService.loadApiKey();
      String? summary;
      if (apiKey != null && apiKey.isNotEmpty) {
        summary = await byoService.summarizeConversation(
          config: byoConfig,
          apiKey: apiKey,
          previousSummary: previousSummary,
          turnsToCompact: turnsToCompact
              .map((t) => (role: t.role, content: t.content))
              .toList(growable: false),
        );
      }
      if (summary == null || summary.trim().isEmpty) {
        summary = AssistantContextWindowManager.buildDeterministicSummary(
          previousSummary: previousSummary,
          evictedTurns: turnsToCompact,
          referencedListings: _referencedListingsAsMaps(referencedListings),
        );
      }
      if (summary.trim().isEmpty) return;
      if (state.sessionId != targetSessionId) return;

      state = state.copyWith(
        rollingSummary: summary.trim(),
        summarizedUpToMessageId: newSummarizedUpToId,
      );
      await _persistCurrentSession();
    } on Object {
      // Non-fatal: background compaction failure never interrupts chat.
    }
  }

  Future<void> _recordHitlOutcome({
    required String agentActionId,
    required String summary,
    required String status,
  }) async {
    final compactSummary = summary.replaceAll(RegExp(r'\s+'), ' ').trim();
    final clipped = compactSummary.length <= 120
        ? compactSummary
        : '${compactSummary.substring(0, 119)}…';
    final outcome = AssistantActionOutcome(
      actionId: agentActionId,
      summary: clipped.isEmpty ? agentActionId : clipped,
      status: status,
      timestampUtc: DateTime.now().toUtc(),
    );
    final merged = <AssistantActionOutcome>[...state.actionOutcomes, outcome];
    final bounded =
        merged.length > 10 ? merged.sublist(merged.length - 10) : merged;
    state = state.copyWith(actionOutcomes: bounded);
    await _persistCurrentSession();
  }

  String _findHitlSummary(String agentActionId) {
    for (final msg in state.messages.reversed) {
      for (final c in msg.hitlConfirms) {
        if (c.agentActionId == agentActionId) {
          return '${c.kind}: ${c.summary}';
        }
      }
    }
    return agentActionId;
  }

  void clearPendingNavigation() {
    state = state.copyWith(pendingNavigationRoute: null);
  }

  /// Directly applies a single SSE event through [AssistantStateReducer].
  void applyEvent(AssistantSseEvent event) {
    state = AssistantStateReducer.applyEvent(state, event);
  }

  Future<void> sendMessage(String rawText) async {
    final text = rawText.trim();
    if (text.isEmpty || state.isStreaming) return;

    final pending = _pendingHydration;
    if (pending != null) {
      await pending;
      if (state.isStreaming) return;
    }

    await _subscription?.cancel();
    _subscription = null;

    final now = DateTime.now().toUtc();
    final priorTurns = state.messages
        .where((m) => m.text.trim().isNotEmpty)
        .map(
          (m) => ContextWindowTurn(
            id: m.id,
            role: m.role == AssistantMessageRole.user ? 'user' : 'assistant',
            content: m.text.trim(),
          ),
        )
        .toList(growable: false);
    final history = priorTurns
        .map((t) => AssistantHistoryEntry(role: t.role, content: t.content))
        .toList(growable: false);

    final userMsg = AssistantMessage(
      id: 'user_${now.microsecondsSinceEpoch}',
      role: AssistantMessageRole.user,
      text: text,
      createdAt: now,
    );
    final assistantPlaceholder = AssistantMessage(
      id: 'assistant_${now.microsecondsSinceEpoch + 1}',
      role: AssistantMessageRole.assistant,
      text: '',
      createdAt: now,
      isStreaming: true,
    );

    state = state.copyWith(
      messages: <AssistantMessage>[...state.messages, userMsg, assistantPlaceholder],
      isStreaming: true,
      errorMessage: null,
      errorRetryable: false,
    );

    // If the user connected their own AI key (e.g. Gemini) on-device:
    // - For Gemini: run multi-step Function Calling with the full Sell-Ox read
    //   API tool catalog (search_listings, get_listing, get_price_insight,
    //   get_price_history, get_similar_listings, compare_listings,
    //   get_categories, get_category_schema).
    // - For other providers: run single-shot RAG grounding + chat reply.
    final byoConfig = await ref.read(byoAiConfigProvider.future);
    if (byoConfig.isConnected) {
      final toolCallId = 'rag_${now.microsecondsSinceEpoch}';
      try {
        final liveCtx = await resolveAssistantLiveContext(
          ref,
          fallbackModeKey: state.modeKey,
          localeCode: state.localeCode,
          stateLat: state.latitude,
          stateLng: state.longitude,
          stateLocality: state.localityLabel,
        );

        if (liveCtx.localityLabel != null && liveCtx.localityLabel!.isNotEmpty) {
          state = state.copyWith(
            localityLabel: liveCtx.localityLabel,
            latitude: liveCtx.latitude,
            longitude: liveCtx.longitude,
          );
        }

        final contextWindow = AssistantContextWindowManager.buildWindow(
          provider: byoConfig.provider,
          allTurns: priorTurns,
          rollingSummary: state.rollingSummary,
          summarizedUpToId: state.summarizedUpToMessageId,
          referencedListings:
              _referencedListingsAsMaps(state.referencedListings),
          actionOutcomes: state.actionOutcomes
              .map((o) => '${o.summary} -> ${o.status}')
              .toList(growable: false),
        );
        final windowHistory = contextWindow.recentTurns
            .map((t) => (role: t.role, content: t.content))
            .toList(growable: false);

        if (byoConfig.provider == ByoAiProvider.gemini) {
          final seenCardIds = <String>{};
          final toolExecutor = ref.read(assistantToolExecutorProvider);
          var callCounter = 0;
          final scopedSummary = state.hasListingScope
              ? await _loadScopedListingSummary(state.scopedListingId!)
              : null;

          final baseSysPrompt = <String>[
            'You are the Sell-Ox marketplace AI assistant for India.',
            'You have live Sell-Ox read API tools. ALWAYS call the appropriate tools to fetch real data before answering questions about listings, prices, categories, or comparisons.',
            'Strict rules:',
            '- ONLY quote prices, titles, refs, locations, and specs returned by tool calls or the grounded listing context below. Never invent listings or prices.',
            '- You ALREADY HAVE the user\'s live location below — do NOT ask for their city or PIN code.',
            '- For category-specific queries (e.g. smartphones -> category: "gadgets.mobile", laptops -> "gadgets.laptop", plots -> "real_estate.land"), pass the category and omit generic words from q.',
            '- For state-wide (e.g. "across Kerala") or pan-India queries, omit lat/lng/radiusKm and fetch a higher limit (e.g. 20), then filter accurately by district/state.',
            '- Sort enum values MUST be lowercase: relevance, nearest, newest, price_asc, price_desc, best_value, most_saved.',
            '- Never return unrelated items if no listings match the user\'s request.',
            '- Stop retrying search_listings when 0 listings match a strict price/distance filter (at most 1 retry e.g. broadening radius or checking without q). Clearly state that 0 items matched the exact filter, and optionally list the closest priced alternatives clearly labeled as above budget.',
            '',
            'LIVE USER CONTEXT:',
            '- User: ${liveCtx.userDisplayName ?? 'Guest'}${liveCtx.userVerified ? ' (Verified)' : ''}',
            '- Language: ${liveCtx.localeCode}',
            '- Active mode: ${liveCtx.modeKey}',
            if (liveCtx.latitude != null && liveCtx.longitude != null)
              '- Live GPS: ${liveCtx.localityLabel ?? 'Current Location'} (${liveCtx.latitude!.toStringAsFixed(4)}, ${liveCtx.longitude!.toStringAsFixed(4)})',
            '- Active radius: ${liveCtx.radiusKm} km',
            if (state.hasListingScope)
              '- Scoped listing: "${state.scopedListingTitle ?? state.scopedListingId}" (id: ${state.scopedListingId})',
            if (scopedSummary != null) ...<String>[
              '',
              'SCOPED LISTING SNAPSHOT (grounded live data):',
              scopedSummary,
            ],
          ].join('\n');
          final sysPrompt = contextWindow.systemAddon.isNotEmpty
              ? '$baseSysPrompt\n\n${contextWindow.systemAddon}'
              : baseSysPrompt;

          final reply = await ref.read(byoAiServiceProvider).generateToolAwareReply(
                message: text,
                history: windowHistory,
                systemPrompt: sysPrompt,
                functionDeclarations:
                    AssistantToolExecutor.geminiFunctionDeclarations,
                onToolCall: (name, args) async {
                  final cid = '${toolCallId}_${callCounter++}';
                  if (name == 'send_enquiry') {
                    final listingId = (args['listingId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? listingId).toString().trim();
                    final msg = (args['message'] ?? '').toString().trim();
                    if (listingId.isEmpty || msg.isEmpty) {
                      return <String, Object?>{
                        'error': 'listingId and message are required',
                      };
                    }
                    final actionId =
                        'local_enq_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'send_enquiry',
                      targetId: listingId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: msg,
                      amountInr: null,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: null,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final digest =
                        '${listingId.hashCode.toRadixString(16)}${msg.hashCode.toRadixString(16)}';
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'send_enquiry',
                          summary: 'To: $listingTitle\n\n"$msg"',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note':
                          'A confirmation card is now shown to the user. Tell them to tap Approve on the card to send the enquiry. Do NOT say it was already sent.',
                    };
                  }
                  if (name == 'send_offer') {
                    final convId =
                        (args['conversationId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? convId).toString().trim();
                    final amountInr = (args['amountInr'] as num?)?.round() ?? 0;
                    final note = (args['note'] ?? '').toString().trim();
                    if (convId.isEmpty || amountInr <= 0) {
                      return <String, Object?>{
                        'error': 'conversationId and positive amountInr are required',
                      };
                    }
                    final actionId =
                        'local_off_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'send_offer',
                      targetId: convId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: note,
                      amountInr: amountInr,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: null,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final digest =
                        '${convId.hashCode.toRadixString(16)}${amountInr.toRadixString(16)}';
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'send_offer',
                          summary:
                              'Offer ₹$amountInr for $listingTitle${note.isNotEmpty ? '\n\n"$note"' : ''}',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note':
                          'An approval card is now shown. Ask the user to tap Approve to submit the offer.',
                    };
                  }
                  if (name == 'follow_up_stale_deals') {
                    final rawTargets = args['targets'];
                    final targets = rawTargets is List<Object?>
                        ? rawTargets.whereType<Map<Object?, Object?>>().toList(growable: false)
                        : const <Map<Object?, Object?>>[];
                    if (targets.isEmpty) {
                      return <String, Object?>{'error': 'targets must be non-empty'};
                    }
                    var queued = 0;
                    for (final t in targets) {
                      final listingId = (t['listingId'] ?? '').toString().trim();
                      final listingTitle =
                          (t['listingTitle'] ?? listingId).toString().trim();
                      final msg = (t['message'] ?? '').toString().trim();
                      if (listingId.isEmpty || msg.isEmpty) continue;
                      queued++;
                      final actionId =
                          'local_fu_${now.microsecondsSinceEpoch}_${callCounter}_$queued';
                      _pendingLocalHitl[actionId] = (
                        kind: 'send_enquiry',
                        targetId: listingId,
                        targetIds: const <String>[],
                        title: listingTitle,
                        message: msg,
                        amountInr: null,
                        archived: null,
                        scheduledAt: null,
                        safeMeetSpotId: null,
                        customLocationLabel: null,
                        subAction: null,
                        draftPayload: null,
                        isAnonymous: null,
                      );
                      final digest =
                          '${listingId.hashCode.toRadixString(16)}${msg.hashCode.toRadixString(16)}';
                      state = AssistantStateReducer.applyEvent(
                        state,
                        AssistantHitlConfirmEvent(
                          confirm: AssistantHitlConfirm(
                            agentActionId: actionId,
                            kind: 'send_enquiry',
                            summary: 'Follow-up to: $listingTitle\n\n"$msg"',
                            payloadDigest: digest,
                            expiresAt: now.add(const Duration(hours: 24)),
                          ),
                        ),
                      );
                    }
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: '$queued follow-up(s) queued',
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'queuedCount': queued,
                      'note': 'Approval cards shown. Ask the user to tap Approve on each card to send.',
                    };
                  }
                  if (name == 'archive_deals') {
                    final rawIds = args['conversationIds'];
                    final ids = rawIds is List<Object?>
                        ? rawIds
                            .map((e) => e.toString().trim())
                            .where((s) => s.isNotEmpty)
                            .toList(growable: false)
                        : const <String>[];
                    if (ids.isEmpty) {
                      return <String, Object?>{'error': 'conversationIds must be non-empty'};
                    }
                    final archived = args['archived'] is bool ? args['archived']! as bool : true;
                    final label = (args['summary'] ?? '${ids.length} deal(s)').toString().trim();
                    final actionId = 'local_arch_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'archive_deals',
                      targetId: ids.first,
                      targetIds: ids,
                      title: label,
                      message: '',
                      amountInr: null,
                      archived: archived,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: null,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final digest = ids.join(',').hashCode.toRadixString(16);
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'archive_deals',
                          summary: '${archived ? 'Archive' : 'Unarchive'} ${ids.length} conversation(s): $label',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'count': ids.length,
                      'note': 'Approval card shown. Ask the user to tap Approve to complete archiving.',
                    };
                  }
                  if (name == 'redeem_free_boost') {
                    final listingId = (args['listingId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? listingId).toString().trim();
                    if (listingId.isEmpty) {
                      return <String, Object?>{'error': 'listingId is required'};
                    }
                    final actionId = 'local_boost_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'redeem_free_boost',
                      targetId: listingId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: '',
                      amountInr: null,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: null,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final digest = 'boost_$listingId'.hashCode.toRadixString(16);
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'redeem_free_boost',
                          summary: 'Use 1 free 5-day referral boost credit on "$listingTitle"',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note': 'Approval card shown. Ask the user to tap Approve to activate the 5-day boost.',
                    };
                  }
                  if (name == 'schedule_visit') {
                    final convId = (args['conversationId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? convId).toString().trim();
                    final scheduledAt = (args['scheduledAt'] ?? '').toString().trim();
                    final spotId = (args['safeMeetSpotId'] ?? '').toString().trim();
                    final spotName = (args['safeMeetSpotName'] ?? '').toString().trim();
                    final customLabel = (args['customLocationLabel'] ?? '').toString().trim();
                    final notes = (args['notes'] ?? '').toString().trim();
                    if (convId.isEmpty || scheduledAt.isEmpty) {
                      return <String, Object?>{
                        'error': 'conversationId and scheduledAt are required',
                      };
                    }
                    final where = spotName.isNotEmpty
                        ? spotName
                        : (customLabel.isNotEmpty ? customLabel : 'Safe-meet spot');
                    final actionId = 'local_visit_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'schedule_visit',
                      targetId: convId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: notes,
                      amountInr: null,
                      archived: null,
                      scheduledAt: scheduledAt,
                      safeMeetSpotId: spotId.isEmpty ? null : spotId,
                      customLocationLabel: customLabel.isEmpty ? null : customLabel,
                      subAction: null,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final digest = '$convId|$scheduledAt'.hashCode.toRadixString(16);
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'schedule_visit',
                          summary: 'Propose visit for "$listingTitle"\nWhen: $scheduledAt\nWhere: $where',
                          payloadDigest: digest,
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note': 'Approval card shown. Ask the user to tap Approve to propose the visit.',
                    };
                  }
                  if (name == 'manage_my_listing') {
                    final listingId = (args['listingId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? listingId).toString().trim();
                    final action =
                        (args['action'] ?? '').toString().trim().toLowerCase();
                    const valid = <String>{
                      'pause',
                      'renew',
                      'duplicate',
                      'mark_sold',
                      'release_reservation',
                    };
                    if (listingId.isEmpty || !valid.contains(action)) {
                      return <String, Object?>{
                        'error': 'listingId and valid action (${valid.join('|')}) are required',
                      };
                    }
                    final actionId =
                        'local_mlst_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'manage_my_listing',
                      targetId: listingId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: '',
                      amountInr: null,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: action,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final label = action.replaceAll('_', ' ');
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'manage_my_listing',
                          summary: '${label[0].toUpperCase()}${label.substring(1)} listing "$listingTitle"',
                          payloadDigest:
                              '$listingId|$action'.hashCode.toRadixString(16),
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note': 'Approval card shown. Ask the user to tap Approve to apply "$label".',
                    };
                  }
                  if (name == 'draft_listing') {
                    final categoryKey =
                        (args['categoryKey'] ?? '').toString().trim();
                    final title = (args['title'] ?? '').toString().trim();
                    final lat = args['lat'] is num
                        ? (args['lat']! as num).toDouble()
                        : null;
                    final lng = args['lng'] is num
                        ? (args['lng']! as num).toDouble()
                        : null;
                    if (categoryKey.isEmpty ||
                        title.length < 5 ||
                        lat == null ||
                        lng == null) {
                      return <String, Object?>{
                        'error': 'categoryKey, title (min 5 chars), lat, and lng are required',
                      };
                    }
                    final listingType =
                        (args['listingType'] ?? 'SALE').toString().trim().toUpperCase();
                    final priceInr = (args['priceInr'] as num?)?.round();
                    final description = (args['description'] ?? '').toString().trim();
                    final rawCond = (args['condition'] ?? '').toString().trim().toUpperCase();
                    final isRealEstate = categoryKey.startsWith('real_estate.');
                    final payload = <String, Object?>{
                      'categoryKey': categoryKey,
                      'listingType': listingType,
                      'title': title.length > 120 ? title.substring(0, 120) : title,
                      if (description.isNotEmpty) 'description': description,
                      if (priceInr != null)
                        'priceInr': listingType == 'GIVEAWAY' ? 0 : priceInr,
                      'negotiable': args['negotiable'] is bool
                          ? args['negotiable']! as bool
                          : true,
                      if (!isRealEstate && rawCond.isNotEmpty) 'condition': rawCond,
                      'location': <String, Object?>{'lat': lat, 'lng': lng},
                      'locationPrecision': 'APPROXIMATE',
                    };
                    final actionId =
                        'local_draft_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'draft_listing',
                      targetId: categoryKey,
                      targetIds: const <String>[],
                      title: title,
                      message: description,
                      amountInr: priceInr,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: null,
                      draftPayload: payload,
                      isAnonymous: null,
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'draft_listing',
                          summary:
                              'Create DRAFT: "$title" ($categoryKey · $listingType${priceInr != null ? ' · ₹$priceInr' : ''})',
                          payloadDigest:
                              '$categoryKey|$title|$priceInr'.hashCode.toRadixString(16),
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note': 'Approval card shown. Ask the user to tap Approve to save the draft.',
                    };
                  }
                  if (name == 'respond_offer') {
                    final offerId = (args['offerId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? offerId).toString().trim();
                    final action =
                        (args['action'] ?? '').toString().trim().toLowerCase();
                    final amountInr = (args['amountInr'] as num?)?.round();
                    final note = (args['note'] ?? '').toString().trim();
                    if (offerId.isEmpty ||
                        !<String>{'accept', 'decline', 'counter'}.contains(action)) {
                      return <String, Object?>{
                        'error': 'offerId and action (accept|decline|counter) are required',
                      };
                    }
                    if (action == 'counter' && (amountInr == null || amountInr <= 0)) {
                      return <String, Object?>{
                        'error': 'positive amountInr is required for counter offers',
                      };
                    }
                    final actionId =
                        'local_oresp_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'respond_offer',
                      targetId: offerId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: note,
                      amountInr: amountInr,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: action,
                      draftPayload: null,
                      isAnonymous: null,
                    );
                    final label = action == 'counter'
                        ? 'Counter offer ₹$amountInr'
                        : '${action[0].toUpperCase()}${action.substring(1)} offer';
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'respond_offer',
                          summary: '$label on "$listingTitle"${note.isNotEmpty ? '\n\n"$note"' : ''}',
                          payloadDigest:
                              '$offerId|$action|$amountInr'.hashCode.toRadixString(16),
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note': 'Approval card shown. Ask the user to tap Approve to send the offer response.',
                    };
                  }
                  if (name == 'ask_public_question') {
                    final listingId = (args['listingId'] ?? '').toString().trim();
                    final listingTitle =
                        (args['listingTitle'] ?? listingId).toString().trim();
                    final body = (args['body'] ?? '').toString().trim();
                    final isAnonymous = args['isAnonymous'] is bool
                        ? args['isAnonymous']! as bool
                        : false;
                    if (listingId.isEmpty || body.length < 5) {
                      return <String, Object?>{
                        'error': 'listingId and body (min 5 chars) are required',
                      };
                    }
                    final actionId =
                        'local_q_${now.microsecondsSinceEpoch}_$callCounter';
                    _pendingLocalHitl[actionId] = (
                      kind: 'ask_public_question',
                      targetId: listingId,
                      targetIds: const <String>[],
                      title: listingTitle,
                      message: body,
                      amountInr: null,
                      archived: null,
                      scheduledAt: null,
                      safeMeetSpotId: null,
                      customLocationLabel: null,
                      subAction: null,
                      draftPayload: null,
                      isAnonymous: isAnonymous,
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Awaiting approval',
                      ),
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantHitlConfirmEvent(
                        confirm: AssistantHitlConfirm(
                          agentActionId: actionId,
                          kind: 'ask_public_question',
                          summary:
                              'Public Q&A on "$listingTitle"${isAnonymous ? ' (anonymous)' : ''}:\n\n"$body"',
                          payloadDigest:
                              '$listingId|$body'.hashCode.toRadixString(16),
                          expiresAt: now.add(const Duration(hours: 24)),
                        ),
                      ),
                    );
                    return <String, Object?>{
                      'status': 'PENDING_USER_APPROVAL',
                      'note': 'Approval card shown. Ask the user to tap Approve to post the public question.',
                    };
                  }
                  if (name == 'manage_deal_notes') {
                    final action =
                        (args['action'] ?? 'list').toString().trim().toLowerCase();
                    final convId =
                        (args['conversationId'] ?? '').toString().trim();
                    final noteText = (args['note'] ?? '').toString().trim();
                    final prefs = await SharedPreferences.getInstance();
                    final rawJson = prefs.getString(kDealsNotesPrefsKey);
                    final notes = <String, String>{};
                    if (rawJson != null && rawJson.isNotEmpty) {
                      try {
                        final decoded = jsonDecode(rawJson);
                        if (decoded is Map) {
                          for (final e in decoded.entries) {
                            notes[e.key.toString()] = e.value?.toString() ?? '';
                          }
                        }
                      } on Object {
                        // Start fresh if malformed.
                      }
                    }
                    Map<String, Object?> result;
                    switch (action) {
                      case 'set':
                        if (convId.isEmpty || noteText.isEmpty) {
                          return <String, Object?>{
                            'error': 'conversationId and note are required',
                          };
                        }
                        notes[convId] = noteText;
                        await prefs.setString(
                          kDealsNotesPrefsKey,
                          jsonEncode(notes),
                        );
                        result = <String, Object?>{
                          'status': 'SAVED',
                          'conversationId': convId,
                          'note': noteText,
                        };
                      case 'delete':
                        if (convId.isEmpty) {
                          return <String, Object?>{
                            'error': 'conversationId is required',
                          };
                        }
                        final removed = notes.remove(convId) != null;
                        await prefs.setString(
                          kDealsNotesPrefsKey,
                          jsonEncode(notes),
                        );
                        result = <String, Object?>{
                          'status': removed ? 'DELETED' : 'NOT_FOUND',
                          'conversationId': convId,
                        };
                      case 'get':
                        if (convId.isEmpty) {
                          return <String, Object?>{
                            'error': 'conversationId is required',
                          };
                        }
                        result = <String, Object?>{
                          'conversationId': convId,
                          'note': notes[convId],
                        };
                      default:
                        result = <String, Object?>{
                          'count': notes.length,
                          'notes': notes,
                        };
                    }
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Note $action done',
                      ),
                    );
                    return result;
                  }
                  if (name == 'translate_messages') {
                    final convId =
                        (args['conversationId'] ?? '').toString().trim();
                    final targetLang =
                        (args['targetLanguage'] ?? 'English').toString().trim();
                    final limit =
                        ((args['limit'] as num?)?.toInt() ?? 8).clamp(1, 15);
                    if (convId.isEmpty) {
                      return <String, Object?>{
                        'error': 'conversationId is required',
                      };
                    }
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.started,
                      ),
                    );
                    final msgRes = await toolExecutor.execute(
                      'get_deal_messages',
                      <String, Object?>{
                        'conversationId': convId,
                        'limit': limit,
                      },
                    );
                    final msgs = (msgRes.payload['messages'] as List<Object?>? ??
                            const <Object?>[])
                        .whereType<Map<Object?, Object?>>()
                        .map((m) => '[${m['senderId'] ?? 'user'}]: ${m['body'] ?? ''}')
                        .where((line) => line.trim().isNotEmpty)
                        .join('\n');
                    if (msgs.isEmpty) {
                      state = AssistantStateReducer.applyEvent(
                        state,
                        AssistantToolCallEvent(
                          callId: cid,
                          tool: name,
                          status: AssistantToolCallStatus.succeeded,
                          summary: 'No messages to translate',
                        ),
                      );
                      return <String, Object?>{
                        'count': 0,
                        'translation': 'No messages found in this chat.',
                      };
                    }
                    final translated =
                        await ref.read(byoAiServiceProvider).generateChatReply(
                              message:
                                  'Translate each line below accurately into $targetLang, preserving sender labels:\n\n$msgs',
                              history: const <({String role, String content})>[],
                              systemPrompt:
                                  'You are a concise, accurate marketplace translator. Output only the translated lines.',
                            );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Translated to $targetLang',
                      ),
                    );
                    return <String, Object?>{
                      'conversationId': convId,
                      'targetLanguage': targetLang,
                      'translation': translated,
                    };
                  }
                  if (name == 'open_app_screen') {
                    final screen = (args['screen'] ?? '').toString().trim();
                    final id = args['id']?.toString();
                    final query = args['query']?.toString();
                    final route = AssistantToolExecutor.resolveAppScreenRoute(
                      screen: screen,
                      id: id,
                      query: query,
                    );
                    if (route == null) {
                      return <String, Object?>{
                        'error': 'Unknown screen or missing required id for "$screen"',
                      };
                    }
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Opening $route',
                      ),
                    );
                    state = state.copyWith(pendingNavigationRoute: route);
                    return <String, Object?>{
                      'status': 'NAVIGATING',
                      'route': route,
                    };
                  }
                  if (name == 'extract_seller_contacts') {
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.started,
                      ),
                    );
                    final myUserId = ref.read(authStateProvider).userOrNull?.id;
                    final limit = ((args['limit'] as num?)?.toInt() ?? 20).clamp(1, 30);
                    final res = await toolExecutor.extractSellerContacts(
                      myUserId: myUserId,
                      limit: limit,
                    );
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: res.summary,
                      ),
                    );
                    return res.payload;
                  }
                  if (name == 'analyze_deals') {
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.started,
                      ),
                    );
                    final myUserId = ref.read(authStateProvider).userOrNull?.id;
                    final focusIds = ref.read(focusDealsProvider);
                    final outIds = ref.read(outOfFocusDealsProvider);
                    final limit = ((args['limit'] as num?)?.toInt() ?? 20).clamp(1, 30);
                    final bucketFilter =
                        (args['bucket'] ?? 'all').toString().trim().toLowerCase();
                    final hasRepliedFilter =
                        args['hasReplied'] is bool ? args['hasReplied']! as bool : null;
                    final minMyMessages = (args['minMyMessages'] as num?)?.toInt();
                    final minAgeDays = (args['minAgeDays'] as num?)?.toInt();

                    final analyzed = await toolExecutor.fetchDealAnalytics(
                      myUserId: myUserId,
                      limit: limit,
                    );
                    final withBuckets = analyzed.map((d) {
                      final id = (d['conversationId'] ?? '').toString();
                      final bucket = focusIds.contains(id)
                          ? 'main_focus'
                          : (outIds.contains(id) ? 'out_of_focus' : 'normal');
                      return <String, Object?>{
                        ...d,
                        'bucket': bucket,
                        'isFocused': bucket == 'main_focus',
                        'isOutOfFocus': bucket == 'out_of_focus',
                      };
                    }).where((d) {
                      if (bucketFilter != 'all' && d['bucket'] != bucketFilter) {
                        return false;
                      }
                      if (hasRepliedFilter != null &&
                          d['hasCounterpartyReplied'] != hasRepliedFilter) {
                        return false;
                      }
                      if (minMyMessages != null &&
                          ((d['myMessageCount'] as int?) ?? 0) < minMyMessages) {
                        return false;
                      }
                      if (minAgeDays != null &&
                          ((d['chatAgeDays'] as int?) ?? 0) < minAgeDays) {
                        return false;
                      }
                      return true;
                    }).toList(growable: false);

                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: '${withBuckets.length} match(es) analyzed',
                      ),
                    );
                    return <String, Object?>{
                      'count': withBuckets.length,
                      'deals': withBuckets,
                    };
                  }
                  if (name == 'manage_deal_bucket') {
                    final rawIds = args['conversationIds'];
                    final ids = rawIds is List
                        ? rawIds
                            .map((e) => e.toString().trim())
                            .where((s) => s.isNotEmpty)
                            .toList(growable: false)
                        : const <String>[];
                    final bucket =
                        (args['bucket'] ?? 'normal').toString().trim().toLowerCase();
                    if (ids.isEmpty) {
                      return <String, Object?>{
                        'error': 'conversationIds must be non-empty',
                      };
                    }
                    final focusNotifier = ref.read(focusDealsProvider.notifier);
                    final outNotifier = ref.read(outOfFocusDealsProvider.notifier);
                    for (final id in ids) {
                      if (bucket == 'main_focus') {
                        await focusNotifier.setFocused(id, focused: true);
                      } else if (bucket == 'out_of_focus') {
                        await focusNotifier.setFocused(id, focused: false);
                        await outNotifier.setOutOfFocus(id, outOfFocus: true);
                      } else {
                        await focusNotifier.setFocused(id, focused: false);
                        await outNotifier.setOutOfFocus(id, outOfFocus: false);
                      }
                    }
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: 'Moved ${ids.length} to $bucket',
                      ),
                    );
                    return <String, Object?>{
                      'status': 'OK',
                      'movedCount': ids.length,
                      'bucket': bucket,
                    };
                  }
                  if (name == 'manage_focus_deal') {
                    final convId =
                        (args['conversationId'] ?? '').toString().trim();
                    final title =
                        (args['listingTitle'] ?? 'Deal').toString().trim();
                    final action =
                        (args['action'] ?? 'pin').toString().trim().toLowerCase();
                    if (convId.isEmpty) {
                      return <String, Object?>{
                        'error': 'conversationId is required',
                      };
                    }
                    final focused = action != 'unpin';
                    await ref
                        .read(focusDealsProvider.notifier)
                        .setFocused(convId, focused: focused);
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantToolCallEvent(
                        callId: cid,
                        tool: name,
                        status: AssistantToolCallStatus.succeeded,
                        summary: focused
                            ? 'Pinned to Main Focus'
                            : 'Removed from Main Focus',
                      ),
                    );
                    return <String, Object?>{
                      'status': 'OK',
                      'conversationId': convId,
                      'listingTitle': title,
                      'isFocused': focused,
                    };
                  }
                  state = AssistantStateReducer.applyEvent(
                    state,
                    AssistantToolCallEvent(
                      callId: cid,
                      tool: name,
                      status: AssistantToolCallStatus.started,
                    ),
                  );
                  final res = await toolExecutor.execute(name, args);
                  Map<String, Object?> finalPayload = res.payload;
                  if (name == 'list_deals' && finalPayload['deals'] is List) {
                    final focusIds = ref.read(focusDealsProvider);
                    final outIds = ref.read(outOfFocusDealsProvider);
                    final myUserId = ref.read(authStateProvider).userOrNull?.id;
                    var repliedCount = 0;
                    var awaitingReplyCount = 0;
                    final annotated = (finalPayload['deals']! as List<Object?>)
                        .whereType<Map<Object?, Object?>>()
                        .map((raw) {
                          final m = Map<String, Object?>.from(raw);
                          final id = (m['conversationId'] ?? '').toString();
                          final senderId =
                              m['lastMessageSenderId']?.toString() ?? '';
                          final hasReplied = senderId.isNotEmpty &&
                              myUserId != null &&
                              senderId != myUserId;
                          if (hasReplied) {
                            repliedCount++;
                          } else {
                            awaitingReplyCount++;
                          }
                          final isFocused = focusIds.contains(id);
                          final isOutOfFocus =
                              !isFocused && outIds.contains(id);
                          m['isFocused'] = isFocused;
                          m['isOutOfFocus'] = isOutOfFocus;
                          m['bucket'] = isFocused
                              ? 'main_focus'
                              : (isOutOfFocus ? 'out_of_focus' : 'normal');
                          m['hasCounterpartyReplied'] = hasReplied;
                          m['awaitingReply'] = !hasReplied;
                          return m;
                        })
                        .toList(growable: false);
                    finalPayload = <String, Object?>{
                      ...finalPayload,
                      'deals': annotated,
                      'focusedCount': focusIds.length,
                      'outOfFocusCount': outIds.length,
                      'repliedCount': repliedCount,
                      'awaitingReplyCount': awaitingReplyCount,
                    };
                  }
                  state = AssistantStateReducer.applyEvent(
                    state,
                    AssistantToolCallEvent(
                      callId: cid,
                      tool: name,
                      status: AssistantToolCallStatus.succeeded,
                      summary: res.summary,
                    ),
                  );
                  final freshCards = res.cards
                      .where((c) => seenCardIds.add(c.id))
                      .toList(growable: false);
                  if (freshCards.isNotEmpty) {
                    state = AssistantStateReducer.applyEvent(
                      state,
                      AssistantListingCardsEvent(listings: freshCards),
                    );
                  }
                  return finalPayload;
                },
              );

          state = AssistantStateReducer.applyEvent(
            state,
            AssistantTextDeltaEvent(delta: reply),
          );
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantDoneEvent(
              sessionId: state.sessionId ?? 'byo_${now.millisecondsSinceEpoch}',
              requestId: 'byo_${now.microsecondsSinceEpoch}',
              finishReason: 'stop',
            ),
          );
          await _finalizeAfterReply(
            byoConfig: byoConfig,
            window: contextWindow,
          );
          return;
        }

        // Non-Gemini fallback: single-shot deterministic RAG grounding
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantToolCallEvent(
            callId: toolCallId,
            tool: 'search_listings',
            status: AssistantToolCallStatus.started,
            summary: 'Checking live listings near you',
          ),
        );

        final grounded = await ref.read(assistantRagGrounderProvider).ground(
              prompt: text,
              ctx: liveCtx,
              scopedListingId: state.scopedListingId,
              scopedListingTitle: state.scopedListingTitle,
            );

        state = AssistantStateReducer.applyEvent(
          state,
          AssistantToolCallEvent(
            callId: toolCallId,
            tool: 'search_listings',
            status: AssistantToolCallStatus.succeeded,
            summary: grounded.toolSummary,
          ),
        );

        if (grounded.cards.isNotEmpty) {
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantListingCardsEvent(
              listings: grounded.cards,
              querySummary: grounded.scopeDescription,
            ),
          );
        }

        final groundedSysPrompt = contextWindow.systemAddon.isNotEmpty
            ? '${grounded.systemPrompt}\n\n${contextWindow.systemAddon}'
            : grounded.systemPrompt;

        final reply = await ref.read(byoAiServiceProvider).generateChatReply(
              message: text,
              history: windowHistory,
              systemPrompt: groundedSysPrompt,
            );
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantTextDeltaEvent(delta: reply),
        );
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantDoneEvent(
            sessionId: state.sessionId ?? 'byo_${now.millisecondsSinceEpoch}',
            requestId: 'byo_${now.microsecondsSinceEpoch}',
            finishReason: 'stop',
          ),
        );
        await _finalizeAfterReply(
          byoConfig: byoConfig,
          window: contextWindow,
        );
      } on ByoAiException catch (e) {
        if (byoConfig.provider != ByoAiProvider.gemini) {
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantToolCallEvent(
              callId: toolCallId,
              tool: 'search_listings',
              status: AssistantToolCallStatus.failed,
              summary: e.message,
            ),
          );
        }
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantErrorEvent(
            code: 'BYO_AI_ERROR',
            message: e.message,
            retryable: true,
          ),
        );
      } on Object catch (e) {
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantErrorEvent(
            code: 'BYO_AI_ERROR',
            message: e.toString(),
            retryable: true,
          ),
        );
      }
      return;
    }

    final stream = _repo.streamChat(
      message: text,
      sessionId: state.sessionId,
      history: history.length > 20 ? history.sublist(history.length - 20) : history,
      localeCode: state.localeCode,
      modeKey: state.modeKey,
      latitude: state.latitude,
      longitude: state.longitude,
      listingId: state.scopedListingId,
    );

    final completer = Completer<void>();
    _subscription = stream.listen(
      (event) {
        state = AssistantStateReducer.applyEvent(state, event);
      },
      onError: (Object error) {
        state = AssistantStateReducer.applyEvent(
          state,
          AssistantErrorEvent(
            code: 'INTERNAL_ERROR',
            message: error.toString(),
            retryable: true,
          ),
        );
        if (!completer.isCompleted) completer.complete();
      },
      onDone: () {
        if (state.isStreaming) {
          state = AssistantStateReducer.applyEvent(
            state,
            AssistantDoneEvent(
              sessionId: state.sessionId ?? '',
              requestId: '',
              finishReason: 'stop',
            ),
          );
        }
        if (!completer.isCompleted) completer.complete();
      },
      cancelOnError: true,
    );

    await completer.future;
    await _finalizeAfterReply();
  }

  Future<void> cancelStream() async {
    await _subscription?.cancel();
    _subscription = null;
    if (state.isStreaming) {
      state = AssistantStateReducer.applyEvent(
        state,
        AssistantDoneEvent(
          sessionId: state.sessionId ?? '',
          requestId: '',
          finishReason: 'cancelled',
        ),
      );
    }
  }

  Future<void> resolveHitlAction({
    required String agentActionId,
    required bool approve,
    String? payloadDigest,
  }) async {
    final hitlSummary = _findHitlSummary(agentActionId);
    final pendingLocal = _pendingLocalHitl[agentActionId];
    if (pendingLocal != null) {
      if (!approve) {
        _pendingLocalHitl.remove(agentActionId);
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.rejected,
        );
        await _recordHitlOutcome(
          agentActionId: agentActionId,
          summary: hitlSummary,
          status: AssistantHitlCardStatus.rejected.name,
        );
        return;
      }
      try {
        final executor = ref.read(assistantToolExecutorProvider);
        switch (pendingLocal.kind) {
          case 'send_offer':
            await executor.sendOfferNow(
              conversationId: pendingLocal.targetId,
              amountInr: pendingLocal.amountInr ?? 0,
              note: pendingLocal.message,
            );
          case 'archive_deals':
            await executor.archiveDealsNow(
              conversationIds: pendingLocal.targetIds,
              archived: pendingLocal.archived ?? true,
            );
          case 'redeem_free_boost':
            await executor.redeemFreeBoostNow(
              listingId: pendingLocal.targetId,
            );
          case 'schedule_visit':
            await executor.scheduleVisitNow(
              conversationId: pendingLocal.targetId,
              scheduledAt: pendingLocal.scheduledAt ?? '',
              safeMeetSpotId: pendingLocal.safeMeetSpotId,
              customLocationLabel: pendingLocal.customLocationLabel,
              notes: pendingLocal.message,
            );
          case 'manage_my_listing':
            await executor.manageMyListingNow(
              listingId: pendingLocal.targetId,
              action: pendingLocal.subAction ?? '',
            );
          case 'draft_listing':
            await executor.draftListingNow(
              draftPayload: pendingLocal.draftPayload ?? const <String, Object?>{},
            );
          case 'respond_offer':
            await executor.respondOfferNow(
              offerId: pendingLocal.targetId,
              action: pendingLocal.subAction ?? '',
              amountInr: pendingLocal.amountInr,
              note: pendingLocal.message,
            );
          case 'ask_public_question':
            await executor.askPublicQuestionNow(
              listingId: pendingLocal.targetId,
              body: pendingLocal.message,
              isAnonymous: pendingLocal.isAnonymous ?? false,
            );
          default:
            await executor.sendEnquiryNow(
              listingId: pendingLocal.targetId,
              message: pendingLocal.message,
            );
        }
        _pendingLocalHitl.remove(agentActionId);
        // Keep the Deals tab immediately in sync after an approved AI action
        try {
          unawaited(ref.read(dealsInboxControllerProvider.notifier).refresh());
        } on Object {
          // Non-fatal if deals tab has not been mounted yet.
        }
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.approved,
        );
        await _recordHitlOutcome(
          agentActionId: agentActionId,
          summary: hitlSummary,
          status: AssistantHitlCardStatus.approved.name,
        );
      } on AppFailure catch (e) {
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.failed,
          errorMessage: e.displayMessage,
        );
        await _recordHitlOutcome(
          agentActionId: agentActionId,
          summary: hitlSummary,
          status: AssistantHitlCardStatus.failed.name,
        );
      } on Object catch (e) {
        state = AssistantStateReducer.updateHitlStatus(
          state,
          agentActionId: agentActionId,
          status: AssistantHitlCardStatus.failed,
          errorMessage: e.toString(),
        );
        await _recordHitlOutcome(
          agentActionId: agentActionId,
          summary: hitlSummary,
          status: AssistantHitlCardStatus.failed.name,
        );
      }
      return;
    }

    try {
      await _repo.decideHitlAction(
        agentActionId: agentActionId,
        approve: approve,
        payloadDigest: payloadDigest,
      );
      final nextStatus = approve
          ? AssistantHitlCardStatus.approved
          : AssistantHitlCardStatus.rejected;
      state = AssistantStateReducer.updateHitlStatus(
        state,
        agentActionId: agentActionId,
        status: nextStatus,
      );
      await _recordHitlOutcome(
        agentActionId: agentActionId,
        summary: hitlSummary,
        status: nextStatus.name,
      );
    } on AppFailure catch (e) {
      state = AssistantStateReducer.updateHitlStatus(
        state,
        agentActionId: agentActionId,
        status: AssistantHitlCardStatus.failed,
        errorMessage: e.displayMessage,
      );
      await _recordHitlOutcome(
        agentActionId: agentActionId,
        summary: hitlSummary,
        status: AssistantHitlCardStatus.failed.name,
      );
    } on Object catch (e) {
      state = AssistantStateReducer.updateHitlStatus(
        state,
        agentActionId: agentActionId,
        status: AssistantHitlCardStatus.failed,
        errorMessage: e.toString(),
      );
      await _recordHitlOutcome(
        agentActionId: agentActionId,
        summary: hitlSummary,
        status: AssistantHitlCardStatus.failed.name,
      );
    }
  }
}

final assistantControllerProvider =
    NotifierProvider<AssistantController, AssistantState>(
  AssistantController.new,
);
