import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/alerts/data/alerts_repository.dart';
import 'package:sellox/features/alerts/domain/alerts_models.dart';

/// Combined state for `/me/alerts` (`09 §8`).
@immutable
class AlertsState {
  const AlertsState({
    required this.items,
    this.quota = const AlertQuota(),
    this.isOffline = false,
    this.cachedAt,
  });

  final List<SavedSearchAlert> items;
  final AlertQuota quota;
  final bool isOffline;
  final DateTime? cachedAt;

  AlertsState copyWith({
    List<SavedSearchAlert>? items,
    AlertQuota? quota,
    bool? isOffline,
    DateTime? cachedAt,
  }) {
    return AlertsState(
      items: items ?? this.items,
      quota: quota ?? this.quota,
      isOffline: isOffline ?? this.isOffline,
      cachedAt: cachedAt ?? this.cachedAt,
    );
  }
}

/// Manages saved searches, inline frequency updates, pause/resume, rename,
/// delete, and dynamic quota from `GET /v1/me` (`09 §8`).
class AlertsController extends AsyncNotifier<AlertsState> {
  @override
  Future<AlertsState> build() async {
    final repo = ref.watch(alertsRepositoryProvider);
    final cached = await repo.readCached();
    try {
      final items = await repo.fetchSavedSearches();
      final quota = await repo
          .fetchQuota()
          .catchError((_) => AlertQuota(used: items.length, limit: 25));
      return AlertsState(
        items: items,
        quota: AlertQuota(
          used: quota.used > 0 ? quota.used : items.length,
          limit: quota.limit > 0 ? quota.limit : 25,
        ),
      );
    } on DioException catch (err) {
      final failure = AppFailure.fromDioException(err);
      if (failure is NetworkFailure && cached != null) {
        return AlertsState(
          items: cached.$1,
          quota: AlertQuota(used: cached.$1.length, limit: 25),
          isOffline: true,
          cachedAt: cached.$2,
        );
      }
      rethrow;
    }
  }

  Future<void> refresh() async {
    final prev = state.valueOrNull;
    state = const AsyncLoading<AlertsState>().copyWithPrevious(state);
    try {
      final next = await build();
      state = AsyncData<AlertsState>(next);
    } on Object catch (err, st) {
      if (prev != null) {
        state = AsyncData<AlertsState>(prev.copyWith(isOffline: true));
      } else {
        state = AsyncError<AlertsState>(err, st);
      }
    }
  }

  Future<void> updateFrequency(String id, AlertFrequency frequency) async {
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    final optimistic = current.items
        .map((a) => a.id == id ? a.copyWith(alertFrequency: frequency) : a)
        .toList(growable: false);
    state = AsyncData<AlertsState>(current.copyWith(items: optimistic));

    final repo = ref.read(alertsRepositoryProvider);
    try {
      final updated =
          await repo.updateSavedSearch(id, alertFrequency: frequency);
      final synced = current.items
          .map((a) => a.id == id ? updated : a)
          .toList(growable: false);
      state = AsyncData<AlertsState>(current.copyWith(items: synced));
      await repo.persistSnapshot(synced);
    } on Object {
      state = AsyncData<AlertsState>(current);
      rethrow;
    }
  }

  Future<void> togglePaused(String id, {required bool isPaused}) async {
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    final optimistic = current.items
        .map((a) => a.id == id ? a.copyWith(isPaused: isPaused) : a)
        .toList(growable: false);
    state = AsyncData<AlertsState>(current.copyWith(items: optimistic));

    final repo = ref.read(alertsRepositoryProvider);
    try {
      final updated = await repo.updateSavedSearch(id, isPaused: isPaused);
      final synced = current.items
          .map((a) => a.id == id ? updated : a)
          .toList(growable: false);
      state = AsyncData<AlertsState>(current.copyWith(items: synced));
      await repo.persistSnapshot(synced);
    } on Object {
      state = AsyncData<AlertsState>(current);
      rethrow;
    }
  }

  Future<void> rename(String id, String name) async {
    final trimmed = name.trim();
    if (trimmed.isEmpty) {
      return;
    }
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    final optimistic = current.items
        .map((a) => a.id == id ? a.copyWith(name: trimmed) : a)
        .toList(growable: false);
    state = AsyncData<AlertsState>(current.copyWith(items: optimistic));

    final repo = ref.read(alertsRepositoryProvider);
    try {
      final updated = await repo.updateSavedSearch(id, name: trimmed);
      final synced = current.items
          .map((a) => a.id == id ? updated : a)
          .toList(growable: false);
      state = AsyncData<AlertsState>(current.copyWith(items: synced));
      await repo.persistSnapshot(synced);
    } on Object {
      state = AsyncData<AlertsState>(current);
      rethrow;
    }
  }

  Future<void> deleteAlert(String id) async {
    final current = state.valueOrNull;
    if (current == null) {
      return;
    }
    final nextItems =
        current.items.where((a) => a.id != id).toList(growable: false);
    final nextQuota = AlertQuota(
      used: (current.quota.used - 1).clamp(0, current.quota.limit),
      limit: current.quota.limit,
    );
    state = AsyncData<AlertsState>(
      current.copyWith(items: nextItems, quota: nextQuota),
    );

    final repo = ref.read(alertsRepositoryProvider);
    try {
      await repo.deleteSavedSearch(id);
      await repo.persistSnapshot(nextItems);
    } on Object {
      state = AsyncData<AlertsState>(current);
      rethrow;
    }
  }
}

final alertsControllerProvider =
    AsyncNotifierProvider<AlertsController, AlertsState>(
  AlertsController.new,
);
