import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/assistant/application/assistant_controller.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

/// Modal bottom sheet displaying persisted AI Assistant sessions grouped by
/// **Pinned**, **Today**, and **Earlier** with search, pin, rename, delete,
/// and clear-all actions.
class AssistantSessionsSheet extends ConsumerStatefulWidget {
  const AssistantSessionsSheet({super.key});

  /// Opens the persisted sessions drawer as a modal bottom sheet.
  static Future<void> show(BuildContext context) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (_) => const AssistantSessionsSheet(),
    );
  }

  @override
  ConsumerState<AssistantSessionsSheet> createState() =>
      _AssistantSessionsSheetState();
}

class _AssistantSessionsSheetState
    extends ConsumerState<AssistantSessionsSheet> {
  final TextEditingController _searchController = TextEditingController();
  String _query = '';

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() {
      if (!mounted) return;
      unawaited(
        ref.read(assistantControllerProvider.notifier).refreshSessions(),
      );
    });
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _showRenameDialog(AssistantSessionSummary session) async {
    final textController = TextEditingController(text: session.title);
    final updated = await showDialog<String>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Rename chat'),
          content: TextField(
            controller: textController,
            autofocus: true,
            maxLength: 60,
            textInputAction: TextInputAction.done,
            decoration: const InputDecoration(
              labelText: 'Chat title',
              hintText: 'Enter a title',
            ),
            onSubmitted: (value) => Navigator.of(dialogContext).pop(value),
          ),
          actions: <Widget>[
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(),
              child: const Text('Cancel'),
            ),
            FilledButton(
              onPressed: () =>
                  Navigator.of(dialogContext).pop(textController.text),
              child: const Text('Save'),
            ),
          ],
        );
      },
    );
    textController.dispose();

    final trimmed = updated?.trim() ?? '';
    if (trimmed.isEmpty || trimmed == session.title || !mounted) return;
    await ref
        .read(assistantControllerProvider.notifier)
        .renameSession(session.id, trimmed);
  }

  Future<void> _confirmClearAll() async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          title: const Text('Clear all chats?'),
          content: const Text(
            'This removes all saved AI conversations on this device. This action cannot be undone.',
          ),
          actions: <Widget>[
            TextButton(
              onPressed: () => Navigator.of(dialogContext).pop(false),
              child: const Text('Cancel'),
            ),
            FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: SellOxColors.dangerRed,
              ),
              onPressed: () => Navigator.of(dialogContext).pop(true),
              child: const Text('Clear all'),
            ),
          ],
        );
      },
    );

    if (confirmed != true || !mounted) return;
    await ref.read(assistantControllerProvider.notifier).clearAllSessions();
    if (mounted) {
      Navigator.of(context).pop();
    }
  }

  List<AssistantSessionSummary> _filterSessions(
    List<AssistantSessionSummary> all,
  ) {
    final q = _query.trim().toLowerCase();
    if (q.isEmpty) return all;
    return all.where((s) {
      return s.title.toLowerCase().contains(q) ||
          s.lastMessagePreview.toLowerCase().contains(q) ||
          (s.scopedListingTitle?.toLowerCase().contains(q) ?? false) ||
          (s.localityName?.toLowerCase().contains(q) ?? false);
    }).toList(growable: false);
  }

  bool _isToday(DateTime utcDate, DateTime localNow) {
    final local = utcDate.toLocal();
    return local.year == localNow.year &&
        local.month == localNow.month &&
        local.day == localNow.day;
  }

  String _formatRelativeTime(DateTime utcDate, DateTime localNow) {
    final local = utcDate.toLocal();
    final diff = localNow.difference(local);
    if (diff.inMinutes < 1) return 'Just now';
    if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
    if (diff.inHours < 24 && _isToday(utcDate, localNow)) {
      return '${diff.inHours}h ago';
    }
    final yesterday = localNow.subtract(const Duration(days: 1));
    if (local.year == yesterday.year &&
        local.month == yesterday.month &&
        local.day == yesterday.day) {
      return 'Yesterday';
    }
    if (diff.inDays < 7) return '${diff.inDays}d ago';
    const months = <String>[
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];
    return '${local.day} ${months[local.month - 1]}';
  }

  @override
  Widget build(BuildContext context) {
    final modeTheme = SellOxModeThemeExtension.of(context);
    final state = ref.watch(assistantControllerProvider);
    final notifier = ref.read(assistantControllerProvider.notifier);
    final allSessions = state.recentSessions;
    final filtered = _filterSessions(allSessions);
    final localNow = DateTime.now();

    final pinned = filtered.where((s) => s.pinned).toList(growable: false);
    final today = filtered
        .where((s) => !s.pinned && _isToday(s.updatedAtUtc, localNow))
        .toList(growable: false);
    final earlier = filtered
        .where((s) => !s.pinned && !_isToday(s.updatedAtUtc, localNow))
        .toList(growable: false);

    return FractionallySizedBox(
      heightFactor: 0.85,
      child: Column(
        children: <Widget>[
          Padding(
            padding: const EdgeInsets.fromLTRB(
              SellOxSpacing.lg,
              0,
              SellOxSpacing.lg,
              SellOxSpacing.sm,
            ),
            child: Row(
              children: <Widget>[
                Expanded(
                  child: Text(
                    'Chat history',
                    style: modeTheme.typography.h2,
                  ),
                ),
                if (allSessions.isNotEmpty)
                  TextButton(
                    onPressed: _confirmClearAll,
                    child: Text(
                      'Clear all',
                      style: modeTheme.typography.bodySm.copyWith(
                        color: SellOxColors.dangerRed,
                      ),
                    ),
                  ),
                const SizedBox(width: SellOxSpacing.xs),
                FilledButton.icon(
                  onPressed: () async {
                    await notifier.startNewChat();
                    if (context.mounted) {
                      Navigator.of(context).pop();
                    }
                  },
                  icon: const Icon(Icons.add_comment_outlined, size: 18),
                  label: const Text('New chat'),
                ),
              ],
            ),
          ),
          Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.lg,
              vertical: SellOxSpacing.xs,
            ),
            child: TextField(
              controller: _searchController,
              onChanged: (value) => setState(() => _query = value),
              decoration: InputDecoration(
                hintText: 'Search chats, listings, or messages...',
                prefixIcon: const Icon(Icons.search_rounded, size: 20),
                suffixIcon: _query.isNotEmpty
                    ? IconButton(
                        tooltip: 'Clear search',
                        icon: const Icon(Icons.close_rounded, size: 18),
                        onPressed: () {
                          _searchController.clear();
                          setState(() => _query = '');
                        },
                      )
                    : null,
                isDense: true,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(SellOxRadius.md),
                ),
              ),
            ),
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Expanded(
            child: filtered.isEmpty
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(SellOxSpacing.xl),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          Icon(
                            allSessions.isEmpty
                                ? Icons.forum_outlined
                                : Icons.search_off_rounded,
                            size: 40,
                            color: modeTheme.inkSecondary,
                          ),
                          const SizedBox(height: SellOxSpacing.sm),
                          Text(
                            allSessions.isEmpty
                                ? 'No saved chats yet'
                                : 'No chats match "$_query"',
                            style: modeTheme.typography.title.copyWith(
                              color: modeTheme.inkSecondary,
                            ),
                            textAlign: TextAlign.center,
                          ),
                        ],
                      ),
                    ),
                  )
                : ListView(
                    padding: const EdgeInsets.fromLTRB(
                      SellOxSpacing.lg,
                      SellOxSpacing.xs,
                      SellOxSpacing.lg,
                      SellOxSpacing.xl,
                    ),
                    children: <Widget>[
                      if (pinned.isNotEmpty) ...<Widget>[
                        _SectionHeader(label: 'Pinned', modeTheme: modeTheme),
                        ...pinned.map(
                          (session) => _SessionTile(
                            session: session,
                            isActive: session.id == state.sessionId,
                            relativeTime:
                                _formatRelativeTime(session.updatedAtUtc, localNow),
                            modeTheme: modeTheme,
                            onTap: () async {
                              await notifier.switchSession(session.id);
                              if (context.mounted) {
                                Navigator.of(context).pop();
                              }
                            },
                            onTogglePin: () =>
                                unawaited(notifier.togglePinSession(session.id)),
                            onRename: () => unawaited(_showRenameDialog(session)),
                            onDelete: () =>
                                unawaited(notifier.deleteSession(session.id)),
                          ),
                        ),
                      ],
                      if (today.isNotEmpty) ...<Widget>[
                        _SectionHeader(label: 'Today', modeTheme: modeTheme),
                        ...today.map(
                          (session) => _SessionTile(
                            session: session,
                            isActive: session.id == state.sessionId,
                            relativeTime:
                                _formatRelativeTime(session.updatedAtUtc, localNow),
                            modeTheme: modeTheme,
                            onTap: () async {
                              await notifier.switchSession(session.id);
                              if (context.mounted) {
                                Navigator.of(context).pop();
                              }
                            },
                            onTogglePin: () =>
                                unawaited(notifier.togglePinSession(session.id)),
                            onRename: () => unawaited(_showRenameDialog(session)),
                            onDelete: () =>
                                unawaited(notifier.deleteSession(session.id)),
                          ),
                        ),
                      ],
                      if (earlier.isNotEmpty) ...<Widget>[
                        _SectionHeader(label: 'Earlier', modeTheme: modeTheme),
                        ...earlier.map(
                          (session) => _SessionTile(
                            session: session,
                            isActive: session.id == state.sessionId,
                            relativeTime:
                                _formatRelativeTime(session.updatedAtUtc, localNow),
                            modeTheme: modeTheme,
                            onTap: () async {
                              await notifier.switchSession(session.id);
                              if (context.mounted) {
                                Navigator.of(context).pop();
                              }
                            },
                            onTogglePin: () =>
                                unawaited(notifier.togglePinSession(session.id)),
                            onRename: () => unawaited(_showRenameDialog(session)),
                            onDelete: () =>
                                unawaited(notifier.deleteSession(session.id)),
                          ),
                        ),
                      ],
                    ],
                  ),
          ),
        ],
      ),
    );
  }
}

class _SectionHeader extends StatelessWidget {
  const _SectionHeader({
    required this.label,
    required this.modeTheme,
  });

  final String label;
  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(
        top: SellOxSpacing.sm,
        bottom: SellOxSpacing.xs,
      ),
      child: Text(
        label.toUpperCase(),
        style: modeTheme.typography.badge.copyWith(
          color: modeTheme.inkSecondary,
          letterSpacing: 0.6,
        ),
      ),
    );
  }
}

class _SessionTile extends StatelessWidget {
  const _SessionTile({
    required this.session,
    required this.isActive,
    required this.relativeTime,
    required this.modeTheme,
    required this.onTap,
    required this.onTogglePin,
    required this.onRename,
    required this.onDelete,
  });

  final AssistantSessionSummary session;
  final bool isActive;
  final String relativeTime;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onTap;
  final VoidCallback onTogglePin;
  final VoidCallback onRename;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final isListing = session.scopeKind == AssistantSessionScopeKind.listing;
    final countLabel =
        session.messageCount == 1 ? '1 msg' : '${session.messageCount} msgs';

    return Padding(
      padding: const EdgeInsets.only(bottom: SellOxSpacing.sm),
      child: Material(
        color: isActive ? modeTheme.primarySoft : modeTheme.surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        child: InkWell(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          onTap: onTap,
          child: Container(
            padding: const EdgeInsets.fromLTRB(
              SellOxSpacing.md,
              SellOxSpacing.sm,
              SellOxSpacing.xs,
              SellOxSpacing.sm,
            ),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              border: Border.all(
                color: isActive ? modeTheme.primary : modeTheme.borderSubtle,
              ),
            ),
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          if (session.pinned) ...<Widget>[
                            Icon(
                              Icons.push_pin_rounded,
                              size: 14,
                              color: modeTheme.primary,
                            ),
                            const SizedBox(width: SellOxSpacing.xs),
                          ],
                          Expanded(
                            child: Text(
                              session.title,
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: modeTheme.typography.title.copyWith(
                                color: isActive
                                    ? modeTheme.badgeText
                                    : modeTheme.inkPrimary,
                              ),
                            ),
                          ),
                        ],
                      ),
                      if (session.lastMessagePreview.trim().isNotEmpty) ...<Widget>[
                        const SizedBox(height: 2),
                        Text(
                          session.lastMessagePreview.trim(),
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: modeTheme.typography.bodySm.copyWith(
                            color: modeTheme.inkSecondary,
                          ),
                        ),
                      ],
                      const SizedBox(height: SellOxSpacing.xs),
                      Wrap(
                        spacing: SellOxSpacing.xs,
                        runSpacing: SellOxSpacing.xs,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: <Widget>[
                          _MetaBadge(
                            label: isListing ? 'Listing' : 'General',
                            background: isListing
                                ? modeTheme.primarySoft
                                : modeTheme.surfaceMuted,
                            foreground: isListing
                                ? modeTheme.badgeText
                                : modeTheme.inkSecondary,
                            borderColor: isListing
                                ? modeTheme.primary.withValues(alpha: 0.3)
                                : modeTheme.borderSubtle,
                            modeTheme: modeTheme,
                          ),
                          if (session.hasRollingSummary)
                            _MetaBadge(
                              icon: Icons.auto_awesome_rounded,
                              label: 'Memory',
                              background: modeTheme.surfaceMuted,
                              foreground: modeTheme.primary,
                              borderColor:
                                  modeTheme.primary.withValues(alpha: 0.25),
                              modeTheme: modeTheme,
                            ),
                          Text(
                            '$relativeTime · $countLabel',
                            style: modeTheme.typography.caption.copyWith(
                              color: modeTheme.inkSecondary,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                PopupMenuButton<String>(
                  tooltip: 'Session options',
                  icon: Icon(
                    Icons.more_vert_rounded,
                    size: 20,
                    color: modeTheme.inkSecondary,
                  ),
                  onSelected: (value) {
                    switch (value) {
                      case 'pin':
                        onTogglePin();
                      case 'rename':
                        onRename();
                      case 'delete':
                        onDelete();
                    }
                  },
                  itemBuilder: (_) => <PopupMenuEntry<String>>[
                    PopupMenuItem<String>(
                      value: 'pin',
                      child: Row(
                        children: <Widget>[
                          Icon(
                            session.pinned
                                ? Icons.push_pin_outlined
                                : Icons.push_pin_rounded,
                            size: 18,
                          ),
                          const SizedBox(width: SellOxSpacing.sm),
                          Text(session.pinned ? 'Unpin' : 'Pin'),
                        ],
                      ),
                    ),
                    const PopupMenuItem<String>(
                      value: 'rename',
                      child: Row(
                        children: <Widget>[
                          Icon(Icons.edit_outlined, size: 18),
                          SizedBox(width: SellOxSpacing.sm),
                          Text('Rename'),
                        ],
                      ),
                    ),
                    const PopupMenuItem<String>(
                      value: 'delete',
                      child: Row(
                        children: <Widget>[
                          Icon(
                            Icons.delete_outline_rounded,
                            size: 18,
                            color: SellOxColors.dangerRed,
                          ),
                          SizedBox(width: SellOxSpacing.sm),
                          Text(
                            'Delete',
                            style: TextStyle(color: SellOxColors.dangerRed),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _MetaBadge extends StatelessWidget {
  const _MetaBadge({
    this.icon,
    required this.label,
    required this.background,
    required this.foreground,
    required this.borderColor,
    required this.modeTheme,
  });

  final IconData? icon;
  final String label;
  final Color background;
  final Color foreground;
  final Color borderColor;
  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: 6,
        vertical: 2,
      ),
      decoration: BoxDecoration(
        color: background,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
        border: Border.all(color: borderColor),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          if (icon != null) ...<Widget>[
            Icon(icon, size: 11, color: foreground),
            const SizedBox(width: 3),
          ],
          Text(
            label,
            style: modeTheme.typography.badge.copyWith(
              fontSize: 10,
              color: foreground,
            ),
          ),
        ],
      ),
    );
  }
}
