import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Persists conversation IDs pinned to the user's **Main Focus Deals** section
/// on the Deals inbox screen (`SharedPreferences` key: `deals_focus_ids_v1`).
class FocusDealsNotifier extends Notifier<Set<String>> {
  static const String _prefKey = 'deals_focus_ids_v1';

  @override
  Set<String> build() {
    unawaited(_hydrate());
    return const <String>{};
  }

  Future<void> _hydrate() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getStringList(_prefKey);
    if (saved != null && saved.isNotEmpty) {
      state = Set<String>.unmodifiable(saved);
    }
  }

  Future<void> _persist(Set<String> next) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_prefKey, next.toList(growable: false));
  }

  /// Toggles whether [conversationId] is in **Main Focus Deals**.
  /// Returns `true` if moved into focus, `false` if removed.
  Future<bool> toggle(String conversationId) async {
    final next = Set<String>.of(state);
    final added = next.add(conversationId);
    if (!added) {
      next.remove(conversationId);
    } else {
      await ref
          .read(outOfFocusDealsProvider.notifier)
          .setOutOfFocus(conversationId, outOfFocus: false);
    }
    state = Set<String>.unmodifiable(next);
    await _persist(next);
    return added;
  }

  /// Idempotently pins or unpins [conversationId] in **Main Focus Deals**.
  Future<void> setFocused(String conversationId, {required bool focused}) async {
    final next = Set<String>.of(state);
    final changed = focused
        ? next.add(conversationId)
        : next.remove(conversationId);
    if (focused) {
      await ref
          .read(outOfFocusDealsProvider.notifier)
          .setOutOfFocus(conversationId, outOfFocus: false);
    }
    if (!changed) return;
    state = Set<String>.unmodifiable(next);
    await _persist(next);
  }

  Future<void> clearAll() async {
    state = const <String>{};
    await _persist(const <String>{});
  }
}

/// Persists conversation IDs moved to the user's **Out-of-Focus Deals** section
/// (`SharedPreferences` key: `deals_out_of_focus_ids_v1`).
class OutOfFocusDealsNotifier extends Notifier<Set<String>> {
  static const String _prefKey = 'deals_out_of_focus_ids_v1';

  @override
  Set<String> build() {
    unawaited(_hydrate());
    return const <String>{};
  }

  Future<void> _hydrate() async {
    final prefs = await SharedPreferences.getInstance();
    final saved = prefs.getStringList(_prefKey);
    if (saved != null && saved.isNotEmpty) {
      state = Set<String>.unmodifiable(saved);
    }
  }

  Future<void> _persist(Set<String> next) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList(_prefKey, next.toList(growable: false));
  }

  /// Idempotently moves [conversationId] into or out of **Out-of-Focus Deals**.
  Future<void> setOutOfFocus(
    String conversationId, {
    required bool outOfFocus,
  }) async {
    final next = Set<String>.of(state);
    final changed = outOfFocus
        ? next.add(conversationId)
        : next.remove(conversationId);
    if (!changed) return;
    state = Set<String>.unmodifiable(next);
    await _persist(next);
  }

  /// Toggles whether [conversationId] is in **Out-of-Focus Deals**.
  /// Returns `true` if moved into out-of-focus, `false` if restored.
  Future<bool> toggle(String conversationId) async {
    final willMoveOut = !state.contains(conversationId);
    if (willMoveOut) {
      await ref
          .read(focusDealsProvider.notifier)
          .setFocused(conversationId, focused: false);
    }
    await setOutOfFocus(conversationId, outOfFocus: willMoveOut);
    return willMoveOut;
  }

  Future<void> clearAll() async {
    state = const <String>{};
    await _persist(const <String>{});
  }
}

/// Set of conversation IDs currently pinned to **Main Focus Deals**.
final focusDealsProvider =
    NotifierProvider<FocusDealsNotifier, Set<String>>(FocusDealsNotifier.new);

/// Set of conversation IDs currently parked in **Out-of-Focus Deals**.
final outOfFocusDealsProvider =
    NotifierProvider<OutOfFocusDealsNotifier, Set<String>>(
  OutOfFocusDealsNotifier.new,
);
