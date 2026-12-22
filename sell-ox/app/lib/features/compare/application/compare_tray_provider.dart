import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/features/compare/data/compare_repository.dart';
import 'package:sellox/features/compare/domain/compare_models.dart';
import 'package:shared_preferences/shared_preferences.dart';

const String kCompareTrayPrefsKey = 'compare_tray_ids_v1';

/// Manages the persistent compare tray (`max 4` items, cross-mode warning).
class CompareTrayNotifier extends Notifier<CompareTrayState> {
  @override
  CompareTrayState build() => const CompareTrayState();

  /// Loads persisted tray items from [SharedPreferences] if available.
  Future<void> hydrateFromPrefs([SharedPreferences? prefs]) async {
    final store = prefs ?? await SharedPreferences.getInstance();
    final raw = store.getString(kCompareTrayPrefsKey);
    if (raw == null || raw.trim().isEmpty) return;

    try {
      final decoded = jsonDecode(raw);
      if (decoded is List<Object?>) {
        final items = <CompareTrayItem>[];
        for (final entry in decoded.take(kMaxCompareItems)) {
          if (entry is Map<Object?, Object?>) {
            final item = CompareTrayItem.fromJson(Map<String, Object?>.from(entry));
            if (item.id.isNotEmpty) {
              items.add(item);
            }
          }
        }
        state = CompareTrayState(items: items);
      }
    } on FormatException {
      // Ignore corrupt cache entries.
    }
  }

  Future<void> _persist() async {
    try {
      final store = await SharedPreferences.getInstance();
      final encoded = jsonEncode(state.items.map((e) => e.toJson()).toList());
      await store.setString(kCompareTrayPrefsKey, encoded);
    } on Object {
      // Best-effort persistence (safe in tests without platform channel).
    }
  }

  /// Adds [item] to the tray. Caps strictly at `4` items and returns
  /// [CompareTrayAddOutcome.addedCrossModeWarning] when mixing modes.
  CompareTrayAddOutcome addItem(CompareTrayItem item) {
    if (state.contains(item.id)) {
      return CompareTrayAddOutcome.alreadyInTray;
    }
    if (state.isFull) {
      return CompareTrayAddOutcome.limitReached;
    }

    final existingModes = state.distinctModes;
    final incomingMode = item.modeKey.trim().toLowerCase();
    final isCrossMode = existingModes.isNotEmpty &&
        incomingMode.isNotEmpty &&
        incomingMode != 'all' &&
        !existingModes.contains(incomingMode);

    state = CompareTrayState(
      items: <CompareTrayItem>[...state.items, item],
    );
    _persist();

    return isCrossMode
        ? CompareTrayAddOutcome.addedCrossModeWarning
        : CompareTrayAddOutcome.added;
  }

  /// Removes the item matching [id] from the tray.
  void removeById(String id) {
    final next = state.items.where((e) => e.id != id).toList(growable: false);
    if (next.length == state.items.length) return;
    state = CompareTrayState(items: next);
    _persist();
  }

  /// Clears all items from the tray.
  void clear() {
    if (state.items.isEmpty) return;
    state = const CompareTrayState();
    _persist();
  }

  /// Syncs IDs parsed from `/compare?ids=...` deep-link (trimmed & capped at 4).
  List<String> normalizeDeepLinkIds(String? rawIds) {
    if (rawIds == null || rawIds.trim().isEmpty) {
      return state.ids;
    }
    final seen = <String>{};
    final result = <String>[];
    for (final segment in rawIds.split(',')) {
      final clean = segment.trim();
      if (clean.isEmpty || !seen.add(clean)) continue;
      result.add(clean);
      if (result.length >= kMaxCompareItems) break;
    }
    return result;
  }
}

final compareTrayProvider =
    NotifierProvider<CompareTrayNotifier, CompareTrayState>(
  CompareTrayNotifier.new,
);

/// Toggle showing only rows whose values differ across columns.
final compareDiffOnlyProvider = StateProvider.autoDispose<bool>((ref) => false);

/// Fetches the normalized comparison matrix for comma-separated [idsCsv].
final compareMatrixProvider =
    FutureProvider.autoDispose.family<CompareMatrixDto, String>(
  (ref, idsCsv) async {
    final ids = idsCsv
        .split(',')
        .map((e) => e.trim())
        .where((e) => e.isNotEmpty)
        .take(kMaxCompareItems)
        .toList(growable: false);

    if (ids.length < 2) {
      return const CompareMatrixDto(
        columns: <CompareListingColumn>[],
        attributeRows: <CompareAttributeRow>[],
      );
    }

    final cancelToken = CancelToken();
    ref.onDispose(cancelToken.cancel);

    return ref.watch(compareRepositoryProvider).fetchCompareMatrix(
          ids,
          cancelToken: cancelToken,
        );
  },
);
