import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/features/agent_actions/data/agent_actions_repository.dart';
import 'package:sellox/features/agent_actions/domain/agent_actions_models.dart';

/// Overridable repository provider for widget/unit tests.
final agentActionsRepositoryProvider = Provider<AgentActionsRepository>((ref) {
  return DioAgentActionsRepository(ref.watch(apiDioProvider));
});

/// Controller managing the Agent Action Inbox (`/inbox/agent-actions`).
class AgentActionsController extends Notifier<AgentActionsState> {
  @override
  AgentActionsState build() => const AgentActionsState();

  AgentActionsRepository get _repo => ref.read(agentActionsRepositoryProvider);

  Future<void> loadActions({
    AgentActionStatus? status,
    bool showSpinner = true,
  }) async {
    final targetStatus = status ?? state.selectedStatus;
    if (showSpinner) {
      state = state.copyWith(
        isLoading: true,
        errorMessage: null,
      );
    }
    try {
      final page = await _repo.fetchActions(status: targetStatus);
      state = state.copyWith(
        isLoading: false,
        items: page.items,
        pendingCount: page.pendingCount,
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
        selectedStatus: targetStatus,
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

  Future<void> setStatusFilter(AgentActionStatus? status) async {
    state = state.copyWith(
      selectedStatus: status,
      isLoading: true,
      errorMessage: null,
    );
    try {
      final page = await _repo.fetchActions(status: status);
      state = state.copyWith(
        isLoading: false,
        items: page.items,
        pendingCount: page.pendingCount,
        nextCursor: page.nextCursor,
        hasMore: page.hasMore,
      );
    } on AppFailure catch (e) {
      state = state.copyWith(
        isLoading: false,
        errorMessage: e.displayMessage,
      );
    }
  }

  void dismissStaleConflict() {
    state = state.copyWith(
      staleConflictActionId: null,
      staleConflictMessage: null,
    );
  }

  Future<bool> approveAction({
    required AgentActionDto action,
    int? amountInr,
    int? priceInr,
    String? note,
  }) async {
    state = state.copyWith(
      isSubmitting: true,
      errorMessage: null,
      statusMessage: null,
      staleConflictActionId: null,
      staleConflictMessage: null,
    );

    try {
      final updated = await _repo.approveAction(
        actionId: action.id,
        payloadDigest: action.payloadDigest,
        amountInr: amountInr,
        priceInr: priceInr,
        note: note,
      );
      _applyUpdatedAction(updated, wasPendingBefore: action.isPending);
      return true;
    } on AppFailure catch (e) {
      final isStaleConflict = e is ConflictFailure ||
          e.statusCode == 409 ||
          e.errorCode == ApiErrorCode.conflict ||
          e.errorCode == ApiErrorCode.invalidStateTransition;
      if (isStaleConflict) {
        state = state.copyWith(
          isSubmitting: false,
          staleConflictActionId: action.id,
          staleConflictMessage: e.displayMessage.isNotEmpty
              ? e.displayMessage
              : 'This action changed on the server (409 digest mismatch). Please refresh and review before approving.',
        );
      } else {
        state = state.copyWith(
          isSubmitting: false,
          errorMessage: e.displayMessage,
        );
      }
      return false;
    } on Object catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.toString(),
      );
      return false;
    }
  }

  Future<bool> rejectAction({
    required AgentActionDto action,
    String? reason,
  }) async {
    state = state.copyWith(
      isSubmitting: true,
      errorMessage: null,
      statusMessage: null,
    );

    try {
      final updated = await _repo.rejectAction(
        actionId: action.id,
        reason: reason,
      );
      _applyUpdatedAction(updated, wasPendingBefore: action.isPending);
      return true;
    } on AppFailure catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.displayMessage,
      );
      return false;
    } on Object catch (e) {
      state = state.copyWith(
        isSubmitting: false,
        errorMessage: e.toString(),
      );
      return false;
    }
  }

  void _applyUpdatedAction(
    AgentActionDto updated, {
    required bool wasPendingBefore,
  }) {
    final nextItems = state.items
        .map((item) => item.id == updated.id ? updated : item)
        .toList(growable: false);
    final nextPending = wasPendingBefore && !updated.isPending
        ? (state.pendingCount - 1).clamp(0, 99999)
        : state.pendingCount;
    state = state.copyWith(
      isSubmitting: false,
      items: nextItems,
      pendingCount: nextPending,
    );
  }
}

final agentActionsControllerProvider =
    NotifierProvider<AgentActionsController, AgentActionsState>(
  AgentActionsController.new,
);

/// Pending badge count provider consumable by bottom nav / `/me` / Deals header.
final pendingAgentActionsCountProvider = Provider<int>((ref) {
  return ref.watch(agentActionsControllerProvider.select((s) => s.pendingCount));
});
