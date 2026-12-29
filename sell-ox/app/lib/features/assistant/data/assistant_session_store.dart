import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/storage/disk_json_cache.dart';
import '../domain/assistant_models.dart';

/// Dedicated disk-backed JSON store for persisted AI Assistant chat sessions
/// (`AppSupportDir/assistant_sessions/`).
final assistantSessionDiskCacheProvider = Provider<DiskJsonCache>(
  (_) => DiskJsonCache(namespace: 'assistant_sessions'),
);

/// Persistent per-user store for AI Assistant chat sessions backed by
/// [DiskJsonCache].
class AssistantSessionStore {
  const AssistantSessionStore(this._cache);

  /// Maximum number of sessions retained per user before pruning the oldest
  /// unpinned sessions.
  static const int maxSessionsPerUser = 50;

  static const int _schemaVersion = 1;
  static const String _expiredHitlMessage =
      'Confirmation expired from a previous session. Ask again to retry.';

  final DiskJsonCache _cache;

  static String _normalizeUserKey(String userKey) {
    final trimmed = userKey.trim();
    if (trimmed.isEmpty) return 'guest';
    final cleaned = trimmed.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    final safe = cleaned.replaceAll('..', '_').trim();
    return safe.isEmpty ? 'guest' : safe;
  }

  static String _normalizeSessionId(String sessionId) {
    final trimmed = sessionId.trim();
    final cleaned = trimmed.replaceAll(RegExp(r'[^A-Za-z0-9._-]'), '_');
    return cleaned.replaceAll('..', '_').trim();
  }

  static String _indexKey(String userKey) =>
      'index_${_normalizeUserKey(userKey)}';

  static String _sessionKey(String userKey, String sessionId) =>
      'session_${_normalizeUserKey(userKey)}_${_normalizeSessionId(sessionId)}';

  static List<AssistantSessionSummary> _sortSummaries(
    Iterable<AssistantSessionSummary> summaries,
  ) {
    final sorted = List<AssistantSessionSummary>.from(summaries)
      ..sort((a, b) {
        if (a.pinned != b.pinned) {
          return a.pinned ? -1 : 1;
        }
        final byUpdated = b.updatedAtUtc.compareTo(a.updatedAtUtc);
        if (byUpdated != 0) return byUpdated;
        final byCreated = b.createdAtUtc.compareTo(a.createdAtUtc);
        if (byCreated != 0) return byCreated;
        return a.id.compareTo(b.id);
      });
    return List<AssistantSessionSummary>.unmodifiable(sorted);
  }

  /// Lists all persisted session summaries for [userKey], sorted with pinned
  /// sessions first and then by `updatedAtUtc` descending.
  Future<List<AssistantSessionSummary>> listSessions(String userKey) async {
    final entry = await _cache.read(_indexKey(userKey));
    if (entry == null) {
      return const <AssistantSessionSummary>[];
    }

    final data = entry.data;
    final List<Object?>? rawList = switch (data) {
      final Map<Object?, Object?> m when m['sessions'] is List<Object?> =>
        m['sessions']! as List<Object?>,
      final List<Object?> list => list,
      _ => null,
    };
    if (rawList == null || rawList.isEmpty) {
      return const <AssistantSessionSummary>[];
    }

    final summaries = <AssistantSessionSummary>[];
    for (final item in rawList) {
      if (item is Map<Object?, Object?>) {
        final summary = AssistantSessionSummary.fromJson(
          Map<String, Object?>.from(item),
        );
        if (summary.id.isNotEmpty) {
          summaries.add(summary);
        }
      }
    }

    return _sortSummaries(summaries);
  }

  /// Loads the full persisted [AssistantSessionRecord] for [sessionId].
  ///
  /// When [expirePendingHitl] is `true` (default), any persisted
  /// [AssistantHitlConfirm] still in [AssistantHitlCardStatus.pending] is
  /// marked [AssistantHitlCardStatus.expired] so stale RAM-only HITL actions
  /// cannot fail silently after an app restart.
  Future<AssistantSessionRecord?> loadSession(
    String userKey,
    String sessionId, {
    bool expirePendingHitl = true,
  }) async {
    final normalizedId = sessionId.trim();
    if (normalizedId.isEmpty) return null;

    final entry = await _cache.read(_sessionKey(userKey, normalizedId));
    if (entry == null) return null;

    final data = entry.data;
    if (data is! Map<Object?, Object?>) return null;

    final record = AssistantSessionRecord.fromJson(
      Map<String, Object?>.from(data),
    );
    if (!expirePendingHitl || record.messages.isEmpty) {
      return record;
    }

    var changed = false;
    final updatedMessages = record.messages.map((msg) {
      if (msg.hitlConfirms.isEmpty) return msg;
      var msgChanged = false;
      final nextConfirms = msg.hitlConfirms.map((confirm) {
        if (confirm.status != AssistantHitlCardStatus.pending) {
          return confirm;
        }
        msgChanged = true;
        return confirm.copyWith(
          status: AssistantHitlCardStatus.expired,
          errorMessage: confirm.errorMessage ?? _expiredHitlMessage,
        );
      }).toList(growable: false);

      if (!msgChanged) return msg;
      changed = true;
      return msg.copyWith(hitlConfirms: nextConfirms, isStreaming: false);
    }).toList(growable: false);

    return changed ? record.copyWith(messages: updatedMessages) : record;
  }

  /// Finds the most recently updated listing-scoped session for [listingId].
  Future<AssistantSessionSummary?> findLatestForListing(
    String userKey,
    String listingId,
  ) async {
    final targetId = listingId.trim();
    if (targetId.isEmpty) return null;

    final sessions = await listSessions(userKey);
    AssistantSessionSummary? latest;
    for (final session in sessions) {
      if (session.scopeKind != AssistantSessionScopeKind.listing) continue;
      if (session.scopedListingId?.trim() != targetId) continue;
      if (latest == null ||
          session.updatedAtUtc.isAfter(latest.updatedAtUtc)) {
        latest = session;
      }
    }
    return latest;
  }

  /// Finds the most recently updated general (non-listing-scoped) session.
  Future<AssistantSessionSummary?> findLatestGeneral(String userKey) async {
    final sessions = await listSessions(userKey);
    AssistantSessionSummary? latest;
    for (final session in sessions) {
      if (session.scopeKind != AssistantSessionScopeKind.general) continue;
      if (latest == null ||
          session.updatedAtUtc.isAfter(latest.updatedAtUtc)) {
        latest = session;
      }
    }
    return latest;
  }

  /// Persists [record] and updates the per-user session index, pruning the
  /// oldest unpinned sessions beyond [maxSessionsPerUser] and deleting their
  /// session files. Returns the updated sorted summaries.
  Future<List<AssistantSessionSummary>> saveSession(
    String userKey,
    AssistantSessionRecord record,
  ) async {
    final sessionId = record.summary.id.trim();
    if (sessionId.isEmpty) {
      return listSessions(userKey);
    }

    await _cache.write(
      _sessionKey(userKey, sessionId),
      record.toJson(),
      schemaVersion: _schemaVersion,
    );

    final existing = await listSessions(userKey);
    final merged = <AssistantSessionSummary>[
      for (final item in existing)
        if (item.id != sessionId) item,
      record.summary,
    ];

    final prunedIds = <String>[];
    if (merged.length > maxSessionsPerUser) {
      final unpinnedOldestFirst = merged.where((s) => !s.pinned).toList()
        ..sort((a, b) {
          final byUpdated = a.updatedAtUtc.compareTo(b.updatedAtUtc);
          if (byUpdated != 0) return byUpdated;
          final byCreated = a.createdAtUtc.compareTo(b.createdAtUtc);
          if (byCreated != 0) return byCreated;
          return a.id.compareTo(b.id);
        });

      final toDropCount = merged.length - maxSessionsPerUser;
      for (var i = 0;
          i < unpinnedOldestFirst.length && prunedIds.length < toDropCount;
          i++) {
        prunedIds.add(unpinnedOldestFirst[i].id);
      }
    }

    final prunedSet = prunedIds.toSet();
    final retained = prunedSet.isEmpty
        ? merged
        : merged.where((s) => !prunedSet.contains(s.id)).toList();

    for (final prunedId in prunedIds) {
      await _cache.delete(_sessionKey(userKey, prunedId));
    }

    final sorted = _sortSummaries(retained);
    await _writeIndex(userKey, sorted);
    return sorted;
  }

  /// Renames [sessionId] in both the session index and stored session record.
  Future<List<AssistantSessionSummary>> renameSession(
    String userKey,
    String sessionId,
    String newTitle,
  ) async {
    final trimmedTitle = newTitle.trim();
    final existing = await listSessions(userKey);
    if (trimmedTitle.isEmpty) return existing;

    final idx = existing.indexWhere((s) => s.id == sessionId);
    if (idx < 0) return existing;

    final updatedSummary = existing[idx].copyWith(title: trimmedTitle);
    final nextList = List<AssistantSessionSummary>.from(existing)
      ..[idx] = updatedSummary;

    final record = await loadSession(
      userKey,
      sessionId,
      expirePendingHitl: false,
    );
    if (record != null) {
      await _cache.write(
        _sessionKey(userKey, sessionId),
        record.copyWith(summary: updatedSummary).toJson(),
        schemaVersion: _schemaVersion,
      );
    }

    final sorted = _sortSummaries(nextList);
    await _writeIndex(userKey, sorted);
    return sorted;
  }

  /// Toggles the `pinned` flag for [sessionId] and re-sorts the index.
  Future<List<AssistantSessionSummary>> togglePinSession(
    String userKey,
    String sessionId,
  ) async {
    final existing = await listSessions(userKey);
    final idx = existing.indexWhere((s) => s.id == sessionId);
    if (idx < 0) return existing;

    final updatedSummary =
        existing[idx].copyWith(pinned: !existing[idx].pinned);
    final nextList = List<AssistantSessionSummary>.from(existing)
      ..[idx] = updatedSummary;

    final record = await loadSession(
      userKey,
      sessionId,
      expirePendingHitl: false,
    );
    if (record != null) {
      await _cache.write(
        _sessionKey(userKey, sessionId),
        record.copyWith(summary: updatedSummary).toJson(),
        schemaVersion: _schemaVersion,
      );
    }

    final sorted = _sortSummaries(nextList);
    await _writeIndex(userKey, sorted);
    return sorted;
  }

  /// Deletes [sessionId] and removes it from the per-user session index.
  Future<List<AssistantSessionSummary>> deleteSession(
    String userKey,
    String sessionId,
  ) async {
    await _cache.delete(_sessionKey(userKey, sessionId));

    final existing = await listSessions(userKey);
    final remaining = existing.where((s) => s.id != sessionId).toList();
    final sorted = _sortSummaries(remaining);
    await _writeIndex(userKey, sorted);
    return sorted;
  }

  /// Deletes all persisted sessions and the session index for [userKey].
  Future<void> clearAllSessions(String userKey) async {
    final existing = await listSessions(userKey);
    for (final session in existing) {
      await _cache.delete(_sessionKey(userKey, session.id));
    }
    await _cache.delete(_indexKey(userKey));
  }

  Future<void> _writeIndex(
    String userKey,
    List<AssistantSessionSummary> summaries,
  ) async {
    await _cache.write(
      _indexKey(userKey),
      <String, Object?>{
        'version': _schemaVersion,
        'sessions': summaries.map((s) => s.toJson()).toList(growable: false),
      },
      schemaVersion: _schemaVersion,
    );
  }
}

/// Riverpod provider for the persistent [AssistantSessionStore].
final assistantSessionStoreProvider = Provider<AssistantSessionStore>((ref) {
  return AssistantSessionStore(ref.watch(assistantSessionDiskCacheProvider));
});
