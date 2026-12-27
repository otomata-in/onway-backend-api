import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/agent_actions/application/agent_actions_controller.dart';
import 'package:sellox/features/agent_actions/domain/agent_actions_models.dart';
import 'package:sellox/features/agent_actions/presentation/agent_actions_strings.dart';

/// HITL **Agent Action Inbox** screen (`/inbox/agent-actions`, `P2-APP-07`).
class AgentActionsInboxScreen extends ConsumerStatefulWidget {
  const AgentActionsInboxScreen({
    super.key,
    this.nowProvider,
  });

  static const Key staleBannerKey =
      ValueKey<String>('agent_actions_stale_409_banner');

  /// Optional clock override for deterministic countdown widget tests.
  final DateTime Function()? nowProvider;

  @override
  ConsumerState<AgentActionsInboxScreen> createState() =>
      _AgentActionsInboxScreenState();
}

class _AgentActionsInboxScreenState
    extends ConsumerState<AgentActionsInboxScreen> {
  Timer? _tickTimer;
  late DateTime _nowUtc;

  DateTime _readNow() => (widget.nowProvider?.call() ?? DateTime.now()).toUtc();

  @override
  void initState() {
    super.initState();
    _nowUtc = _readNow();
    if (widget.nowProvider == null) {
      _tickTimer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (mounted) {
          setState(() => _nowUtc = _readNow());
        }
      });
    }
    Future<void>.microtask(() {
      if (mounted) {
        unawaited(
          ref.read(agentActionsControllerProvider.notifier).loadActions(),
        );
      }
    });
  }

  @override
  void dispose() {
    _tickTimer?.cancel();
    super.dispose();
  }

  Future<void> _handleApprove(
    AgentActionDto action,
    AgentActionsStrings s,
    Locale locale,
  ) async {
    final inrField = action.editableInrField;
    if (inrField == null) {
      await ref.read(agentActionsControllerProvider.notifier).approveAction(
            action: action,
          );
      return;
    }

    final edited = await showDialog<int>(
      context: context,
      builder: (_) => _EditBeforeApproveDialog(
        strings: s,
        fieldLabel: inrField,
        initialAmountInr: action.editableInrValue ?? 0,
        locale: locale,
      ),
    );
    if (edited == null || !mounted) return;

    await ref.read(agentActionsControllerProvider.notifier).approveAction(
          action: action,
          amountInr: inrField == 'amountInr' ? edited : null,
          priceInr: inrField == 'priceInr' ? edited : null,
        );
  }

  @override
  Widget build(BuildContext context) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final s = AgentActionsStrings.of(isMl);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final state = ref.watch(agentActionsControllerProvider);
    final pendingBadgeCount = ref.watch(pendingAgentActionsCountProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(s.appBarTitle),
        actions: <Widget>[
          if (pendingBadgeCount > 0)
            Center(
              child: Padding(
                padding: const EdgeInsets.only(right: SellOxSpacing.xs),
                child: Chip(
                  visualDensity: VisualDensity.compact,
                  label: Text(
                    s.pendingBadge(pendingBadgeCount),
                    style: modeTheme.typography.badge.copyWith(
                      color: modeTheme.badgeText,
                    ),
                  ),
                  backgroundColor: modeTheme.primarySoft,
                ),
              ),
            ),
          IconButton(
            tooltip: s.refresh,
            onPressed: state.isLoading
                ? null
                : () => ref
                    .read(agentActionsControllerProvider.notifier)
                    .loadActions(),
            icon: const Icon(Icons.refresh_rounded),
          ),
        ],
      ),
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () =>
              ref.read(agentActionsControllerProvider.notifier).loadActions(),
          child: ListView(
            padding: const EdgeInsets.all(SellOxSpacing.lg),
            children: <Widget>[
              if (state.hasStaleConflict) ...<Widget>[
                _StaleConflictBanner(
                  key: AgentActionsInboxScreen.staleBannerKey,
                  strings: s,
                  message: state.staleConflictMessage!,
                  isDark: isDark,
                  modeTheme: modeTheme,
                  onRefresh: () => ref
                      .read(agentActionsControllerProvider.notifier)
                      .loadActions(),
                  onDismiss: () => ref
                      .read(agentActionsControllerProvider.notifier)
                      .dismissStaleConflict(),
                ),
                const SizedBox(height: SellOxSpacing.md),
              ],
              if (state.errorMessage != null) ...<Widget>[
                Container(
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  decoration: BoxDecoration(
                    color: isDark
                        ? SellOxColors.dangerRedSoftDark
                        : SellOxColors.dangerRedSoftLight,
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                  ),
                  child: Text(
                    state.errorMessage!,
                    style: modeTheme.typography.bodySm.copyWith(
                      color: isDark
                          ? SellOxColors.dangerRedTextDark
                          : SellOxColors.dangerRedTextLight,
                    ),
                  ),
                ),
                const SizedBox(height: SellOxSpacing.md),
              ],
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: <({AgentActionStatus? status, String label})>[
                    (status: null, label: s.all),
                    (status: AgentActionStatus.pending, label: s.pending),
                    (status: AgentActionStatus.approved, label: s.approved),
                    (status: AgentActionStatus.rejected, label: s.rejected),
                    (status: AgentActionStatus.expired, label: s.expired),
                  ].map((entry) {
                    final selected = state.selectedStatus == entry.status;
                    return Padding(
                      padding: const EdgeInsets.only(right: SellOxSpacing.sm),
                      child: ChoiceChip(
                        label: Text(entry.label),
                        selected: selected,
                        onSelected: (_) => ref
                            .read(agentActionsControllerProvider.notifier)
                            .setStatusFilter(entry.status),
                      ),
                    );
                  }).toList(growable: false),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
              if (state.isLoading && state.items.isEmpty)
                const Center(
                  child: Padding(
                    padding: EdgeInsets.all(SellOxSpacing.xl),
                    child: SxLoadingMark(),
                  ),
                )
              else if (state.items.isEmpty)
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(SellOxSpacing.lg),
                    child: Text(
                      s.emptyState,
                      style: modeTheme.typography.bodySm
                          .copyWith(color: modeTheme.inkSecondary),
                    ),
                  ),
                )
              else
                ...state.items.map(
                  (action) => _AgentActionCard(
                    action: action,
                    nowUtc: _nowUtc,
                    strings: s,
                    isMl: isMl,
                    isDark: isDark,
                    disabled: state.isSubmitting,
                    modeTheme: modeTheme,
                    onApprove: () => _handleApprove(action, s, locale),
                    onReject: () => ref
                        .read(agentActionsControllerProvider.notifier)
                        .rejectAction(action: action),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StaleConflictBanner extends StatelessWidget {
  const _StaleConflictBanner({
    super.key,
    required this.strings,
    required this.message,
    required this.isDark,
    required this.modeTheme,
    required this.onRefresh,
    required this.onDismiss,
  });

  final AgentActionsStrings strings;
  final String message;
  final bool isDark;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onRefresh;
  final VoidCallback onDismiss;

  @override
  Widget build(BuildContext context) {
    final bg = isDark
        ? SellOxColors.cautionAmberSoftDark
        : SellOxColors.cautionAmberSoftLight;
    final fg = isDark
        ? SellOxColors.cautionAmberTextDark
        : SellOxColors.cautionAmberTextLight;

    return Container(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: SellOxColors.cautionAmber.withValues(alpha: 0.7)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(Icons.warning_amber_rounded, color: fg),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Text(
                  strings.staleBannerTitle,
                  style: modeTheme.typography.title.copyWith(color: fg),
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Text(message, style: modeTheme.typography.bodySm.copyWith(color: fg)),
          const SizedBox(height: SellOxSpacing.sm),
          Wrap(
            alignment: WrapAlignment.end,
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.sm,
            children: <Widget>[
              TextButton(onPressed: onDismiss, child: Text(strings.dismiss)),
              FilledButton.icon(
                style: FilledButton.styleFrom(
                  minimumSize: const Size(96, SellOxSpacing.touchMin),
                  backgroundColor: SellOxColors.cautionAmber,
                  foregroundColor: Colors.white,
                ),
                onPressed: onRefresh,
                icon: const Icon(Icons.refresh_rounded, size: 18),
                label: Text(strings.refresh),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _AgentActionCard extends StatelessWidget {
  const _AgentActionCard({
    required this.action,
    required this.nowUtc,
    required this.strings,
    required this.isMl,
    required this.isDark,
    required this.disabled,
    required this.modeTheme,
    required this.onApprove,
    required this.onReject,
  });

  final AgentActionDto action;
  final DateTime nowUtc;
  final AgentActionsStrings strings;
  final bool isMl;
  final bool isDark;
  final bool disabled;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onApprove;
  final VoidCallback onReject;

  @override
  Widget build(BuildContext context) {
    final remaining = action.remainingAt(nowUtc);
    final isExpired = action.isExpiredAt(nowUtc);
    final isUrgent = AgentActionCountdownFormatter.isUrgent(remaining);
    final countdownText =
        AgentActionCountdownFormatter.format(remaining, isMl: isMl);

    final countdownColor = isExpired
        ? (isDark ? SellOxColors.dangerRedTextDark : SellOxColors.dangerRedTextLight)
        : isUrgent
            ? (isDark
                ? SellOxColors.cautionAmberTextDark
                : SellOxColors.cautionAmberTextLight)
            : modeTheme.inkSecondary;

    final diffRows = action.diffRows;
    final canAct = action.isPending && !isExpired && !disabled;

    return Card(
      margin: const EdgeInsets.only(bottom: SellOxSpacing.md),
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.xs,
              children: <Widget>[
                Chip(
                  visualDensity: VisualDensity.compact,
                  label: Text(action.kind),
                ),
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Icon(Icons.schedule_rounded, size: 15, color: countdownColor),
                    const SizedBox(width: SellOxSpacing.xs),
                    Text(
                      countdownText,
                      style: modeTheme.typography.caption.copyWith(
                        color: countdownColor,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Text(action.summary, style: modeTheme.typography.title),
            if (action.clientName != null && action.clientName!.isNotEmpty) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                '${action.clientName} · ${action.status.wireValue}',
                style: modeTheme.typography.caption,
              ),
            ],
            if (action.payloadDigest.isNotEmpty) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                'SHA-256: ${action.shortDigest}',
                style: modeTheme.typography.mono.copyWith(
                  fontSize: 11,
                  color: modeTheme.inkMuted,
                ),
              ),
            ],
            if (diffRows.isNotEmpty) ...<Widget>[
              const SizedBox(height: SellOxSpacing.md),
              Container(
                padding: const EdgeInsets.all(SellOxSpacing.sm),
                decoration: BoxDecoration(
                  color: modeTheme.surfaceMuted,
                  borderRadius: BorderRadius.circular(SellOxRadius.sm),
                  border: Border.all(color: modeTheme.borderSubtle),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      strings.proposedChanges,
                      style: modeTheme.typography.badge
                          .copyWith(color: modeTheme.inkSecondary),
                    ),
                    const SizedBox(height: SellOxSpacing.xs),
                    ...diffRows.map(
                      (row) => Padding(
                        padding: const EdgeInsets.symmetric(vertical: 2),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Expanded(
                              flex: 2,
                              child: Text(
                                row.field,
                                style: modeTheme.typography.mono
                                    .copyWith(fontSize: 11.5),
                              ),
                            ),
                            if (row.beforeValue != null) ...<Widget>[
                              Expanded(
                                flex: 2,
                                child: Text(
                                  row.beforeValue!,
                                  style: modeTheme.typography.bodySm.copyWith(
                                    color: modeTheme.inkMuted,
                                    decoration: TextDecoration.lineThrough,
                                  ),
                                ),
                              ),
                              const Padding(
                                padding: EdgeInsets.symmetric(horizontal: 4),
                                child: Text('→'),
                              ),
                            ],
                            Expanded(
                              flex: 2,
                              child: Text(
                                row.afterValue,
                                style: modeTheme.typography.bodySm.copyWith(
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: SellOxSpacing.md),
            if (action.isPending)
              Wrap(
                alignment: WrapAlignment.end,
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.sm,
                children: <Widget>[
                  OutlinedButton(
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(96, SellOxSpacing.touchMin),
                      foregroundColor: isDark
                          ? SellOxColors.dangerRedTextDark
                          : SellOxColors.dangerRed,
                    ),
                    onPressed: canAct ? onReject : null,
                    child: Text(strings.reject),
                  ),
                  FilledButton(
                    style: FilledButton.styleFrom(
                      minimumSize: const Size(128, SellOxSpacing.touchMin),
                    ),
                    onPressed: canAct ? onApprove : null,
                    child: Text(
                      action.editableInrField != null
                          ? strings.editAndApprove
                          : strings.approve,
                    ),
                  ),
                ],
              ),
          ],
        ),
      ),
    );
  }
}

class _EditBeforeApproveDialog extends StatefulWidget {
  const _EditBeforeApproveDialog({
    required this.strings,
    required this.fieldLabel,
    required this.initialAmountInr,
    required this.locale,
  });

  final AgentActionsStrings strings;
  final String fieldLabel;
  final int initialAmountInr;
  final Locale locale;

  @override
  State<_EditBeforeApproveDialog> createState() =>
      _EditBeforeApproveDialogState();
}

class _EditBeforeApproveDialogState extends State<_EditBeforeApproveDialog> {
  late final TextEditingController _controller;
  String? _error;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(
      text: widget.initialAmountInr > 0 ? '${widget.initialAmountInr}' : '',
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _submit() {
    final parsed = int.tryParse(_controller.text.trim());
    if (parsed == null || parsed <= 0) {
      setState(() => _error = widget.strings.invalidAmount);
      return;
    }
    Navigator.of(context).pop(parsed);
  }

  @override
  Widget build(BuildContext context) {
    final previewValue = int.tryParse(_controller.text.trim());

    return AlertDialog(
      title: Text(widget.strings.editDialogTitle),
      content: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          TextField(
            controller: _controller,
            keyboardType: TextInputType.number,
            inputFormatters: <TextInputFormatter>[
              FilteringTextInputFormatter.digitsOnly,
            ],
            decoration: InputDecoration(
              labelText: widget.fieldLabel,
              prefixText: '₹ ',
              errorText: _error,
              border: const OutlineInputBorder(),
            ),
            onChanged: (_) => setState(() => _error = null),
          ),
          if (previewValue != null && previewValue > 0) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              InrFormatter.formatExact(previewValue, locale: widget.locale),
              style: Theme.of(context).textTheme.titleMedium,
            ),
          ],
        ],
      ),
      actions: <Widget>[
        TextButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(widget.strings.cancel),
        ),
        FilledButton(
          onPressed: _submit,
          child: Text(widget.strings.approve),
        ),
      ],
    );
  }
}
