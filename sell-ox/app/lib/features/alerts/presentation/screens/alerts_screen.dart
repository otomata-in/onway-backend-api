import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/features/alerts/application/alerts_controller.dart';
import 'package:sellox/features/alerts/domain/alerts_models.dart';
import 'package:sellox/features/alerts/presentation/alerts_strings.dart';
import 'package:sellox/features/alerts/presentation/widgets/alerts_p2_widgets.dart';

/// `/me/alerts` Saved Searches & Alerts screen (`P1-APP-19`, `09 §8`).
class AlertsScreen extends ConsumerWidget {
  const AlertsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final l10n = AppLocalizations.of(context);
    final s = AlertsStrings.of(l10n);
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final alertsAsync = ref.watch(alertsControllerProvider);

    return Scaffold(
      appBar: AppBar(
        title: Text(s.title),
        actions: <Widget>[
          IconButton(
            tooltip: s.settingsTooltip,
            onPressed: () => context.push(RoutePaths.meSettings),
            icon: const Icon(Icons.tune_rounded),
          ),
        ],
      ),
      body: Column(
        children: <Widget>[
          if (alertsAsync.valueOrNull?.isOffline == true)
            SxOfflineBanner(
              isOffline: true,
              cachedAt: alertsAsync.valueOrNull?.cachedAt,
              onRetry: () =>
                  ref.read(alertsControllerProvider.notifier).refresh(),
            ),
          if (alertsAsync.valueOrNull != null)
            _QuotaBanner(
              quota: alertsAsync.valueOrNull!.quota,
              s: s,
              ext: ext,
              isDark: isDark,
            ),
          Expanded(
            child: alertsAsync.when(
              loading: () => const Center(child: SxLoadingMark()),
              error: (_, __) => Center(
                child: Padding(
                  padding: const EdgeInsets.all(SellOxSpacing.xl),
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      const Icon(
                        Icons.error_outline_rounded,
                        size: 40,
                        color: SellOxColors.dangerRed,
                      ),
                      const SizedBox(height: SellOxSpacing.sm),
                      Text(s.loadError, style: ext.typography.title),
                      const SizedBox(height: SellOxSpacing.md),
                      FilledButton(
                        onPressed: () => ref
                            .read(alertsControllerProvider.notifier)
                            .refresh(),
                        child: Text(s.retry),
                      ),
                    ],
                  ),
                ),
              ),
              data: (state) {
                if (state.items.isEmpty) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsets.all(SellOxSpacing.xl),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          Icon(
                            Icons.notifications_none_rounded,
                            size: 48,
                            color: ext.inkMuted,
                          ),
                          const SizedBox(height: SellOxSpacing.md),
                          Text(s.emptyTitle, style: ext.typography.h2),
                          const SizedBox(height: SellOxSpacing.xs),
                          Text(
                            s.emptySubtitle,
                            textAlign: TextAlign.center,
                            style: ext.typography.body
                                .copyWith(color: ext.inkSecondary),
                          ),
                          const SizedBox(height: SellOxSpacing.lg),
                          FilledButton(
                            onPressed: () => context.go(RoutePaths.explore),
                            child: Text(s.exploreMap),
                          ),
                        ],
                      ),
                    ),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () =>
                      ref.read(alertsControllerProvider.notifier).refresh(),
                  child: ListView.builder(
                    padding: const EdgeInsets.all(SellOxSpacing.lg),
                    itemCount: state.items.length,
                    itemBuilder: (context, index) {
                      final alert = state.items[index];
                      return Padding(
                        padding:
                            const EdgeInsets.only(bottom: SellOxSpacing.md),
                        child: _SavedSearchCard(
                          alert: alert,
                          isOffline: state.isOffline,
                          locale: locale,
                          isDark: isDark,
                          s: s,
                          ext: ext,
                          onFrequencyChanged: (freq) => _runUpdate(
                            context,
                            s,
                            () => ref
                                .read(alertsControllerProvider.notifier)
                                .updateFrequency(alert.id, freq),
                          ),
                          onTogglePaused: (paused) => _runUpdate(
                            context,
                            s,
                            () => ref
                                .read(alertsControllerProvider.notifier)
                                .togglePaused(alert.id, isPaused: paused),
                          ),
                          onOpenBrowse: () async {
                            await ref
                                .read(activeModeProvider.notifier)
                                .selectByWireKey(alert.modeKey);
                            if (context.mounted) {
                              context.go(alert.buildBrowseUri().toString());
                            }
                          },
                          onOpenExplore: () async {
                            await ref
                                .read(activeModeProvider.notifier)
                                .selectByWireKey(alert.modeKey);
                            if (context.mounted) {
                              context.go(alert.buildExploreUri().toString());
                            }
                          },
                          onRename: () => _showRenameDialog(
                            context,
                            ref,
                            alert,
                            s,
                          ),
                          onDelete: () => _showDeleteDialog(
                            context,
                            ref,
                            alert,
                            s,
                          ),
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }

  Future<void> _runUpdate(
    BuildContext context,
    AlertsStrings s,
    Future<void> Function() action,
  ) async {
    try {
      await action();
    } on Object {
      if (context.mounted) {
        ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
          SnackBar(content: Text(s.updateError)),
        );
      }
    }
  }

  Future<void> _showRenameDialog(
    BuildContext context,
    WidgetRef ref,
    SavedSearchAlert alert,
    AlertsStrings s,
  ) async {
    final controller = TextEditingController(text: alert.name);
    await showDialog<void>(
      context: context,
      builder: (dlgCtx) => AlertDialog(
        title: Text(s.renameTitle),
        content: TextField(
          controller: controller,
          maxLength: 80,
          decoration: InputDecoration(
            labelText: s.nameFieldLabel,
            border: const OutlineInputBorder(),
          ),
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(dlgCtx).pop(),
            child: Text(s.cancel),
          ),
          FilledButton(
            onPressed: () async {
              final next = controller.text.trim();
              if (next.isEmpty) {
                return;
              }
              await _runUpdate(
                context,
                s,
                () => ref
                    .read(alertsControllerProvider.notifier)
                    .rename(alert.id, next),
              );
              if (dlgCtx.mounted) {
                Navigator.of(dlgCtx).pop();
              }
            },
            child: Text(s.save),
          ),
        ],
      ),
    );
    controller.dispose();
  }

  Future<void> _showDeleteDialog(
    BuildContext context,
    WidgetRef ref,
    SavedSearchAlert alert,
    AlertsStrings s,
  ) async {
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (dlgCtx) => AlertDialog(
        title: Text(s.deleteTitle),
        content: Text(s.deleteMessage),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(dlgCtx).pop(false),
            child: Text(s.cancel),
          ),
          FilledButton(
            style: FilledButton.styleFrom(
              backgroundColor: SellOxColors.dangerRed,
            ),
            onPressed: () => Navigator.of(dlgCtx).pop(true),
            child: Text(s.delete),
          ),
        ],
      ),
    );
    if (confirmed == true && context.mounted) {
      await _runUpdate(
        context,
        s,
        () =>
            ref.read(alertsControllerProvider.notifier).deleteAlert(alert.id),
      );
    }
  }
}

class _QuotaBanner extends StatelessWidget {
  const _QuotaBanner({
    required this.quota,
    required this.s,
    required this.ext,
    required this.isDark,
  });

  final AlertQuota quota;
  final AlertsStrings s;
  final SellOxModeThemeExtension ext;
  final bool isDark;

  @override
  Widget build(BuildContext context) {
    final isFull = quota.isReached;
    final isHigh = quota.ratio >= 0.9;
    final color = isFull
        ? SellOxColors.dangerRed
        : (isHigh ? SellOxColors.cautionAmber : ext.primary);
    final bg = isFull
        ? (isDark
            ? SellOxColors.dangerRedSoftDark
            : SellOxColors.dangerRedSoftLight)
        : (isHigh
            ? (isDark
                ? SellOxColors.cautionAmberSoftDark
                : SellOxColors.cautionAmberSoftLight)
            : ext.surfaceMuted);

    return Container(
      width: double.infinity,
      color: bg,
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.lg,
        vertical: SellOxSpacing.sm,
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(
                isFull
                    ? Icons.error_outline_rounded
                    : (isHigh
                        ? Icons.warning_amber_rounded
                        : Icons.notifications_active_outlined),
                size: 16,
                color: color,
              ),
              const SizedBox(width: SellOxSpacing.xs),
              Expanded(
                child: Text(
                  s.quotaLabel(quota.used, quota.limit),
                  style: ext.typography.bodySm.copyWith(
                    color: isFull ? color : ext.inkPrimary,
                    fontWeight: FontWeight.w600,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
              ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xs),
          ClipRRect(
            borderRadius: BorderRadius.circular(SellOxRadius.pill),
            child: LinearProgressIndicator(
              value: quota.ratio,
              minHeight: 6,
              backgroundColor: ext.surface,
              valueColor: AlwaysStoppedAnimation<Color>(color),
            ),
          ),
          if (isFull) ...<Widget>[
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              s.quotaReached,
              style: ext.typography.caption.copyWith(color: color),
            ),
          ],
        ],
      ),
    );
  }
}

class _SavedSearchCard extends StatelessWidget {
  const _SavedSearchCard({
    required this.alert,
    required this.isOffline,
    required this.locale,
    required this.isDark,
    required this.s,
    required this.ext,
    required this.onFrequencyChanged,
    required this.onTogglePaused,
    required this.onOpenBrowse,
    required this.onOpenExplore,
    required this.onRename,
    required this.onDelete,
  });

  final SavedSearchAlert alert;
  final bool isOffline;
  final Locale locale;
  final bool isDark;
  final AlertsStrings s;
  final SellOxModeThemeExtension ext;
  final ValueChanged<AlertFrequency> onFrequencyChanged;
  final ValueChanged<bool> onTogglePaused;
  final VoidCallback onOpenBrowse;
  final VoidCallback onOpenExplore;
  final VoidCallback onRename;
  final VoidCallback onDelete;

  @override
  Widget build(BuildContext context) {
    final mode = SellOxModeKey.fromWire(alert.modeKey);
    final filterChips = alert.buildFilterChipLabels(locale: locale);
    final spatialBadge = alert.hasPolygon
        ? s.polygonBadge
        : (alert.radiusKm != null ? s.radiusBadge(alert.radiusKm!) : null);

    return Card(
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            // Top row: mode pill, spatial badge, unread count, pause switch
            Row(
              children: <Widget>[
                Expanded(
                  child: Wrap(
                    spacing: SellOxSpacing.xs,
                    runSpacing: SellOxSpacing.xs,
                    crossAxisAlignment: WrapCrossAlignment.center,
                    children: <Widget>[
                      _Pill(
                        label: mode.labelForLocale(locale),
                        icon: mode.icon,
                        bg: ext.primarySoft,
                        fg: ext.badgeText,
                        ext: ext,
                      ),
                      if (spatialBadge != null)
                        _Pill(
                          label: spatialBadge,
                          icon: alert.hasPolygon
                              ? Icons.polyline_rounded
                              : Icons.radar_rounded,
                          bg: ext.surfaceMuted,
                          fg: ext.inkSecondary,
                          ext: ext,
                        ),
                      if (alert.unreadMatchesCount > 0)
                        _Pill(
                          label: s.newMatches(alert.unreadMatchesCount),
                          bg: isDark
                              ? SellOxColors.greatDealSoftDark
                              : SellOxColors.greatDealSoftLight,
                          fg: isDark
                              ? SellOxColors.greatDealTextDark
                              : SellOxColors.greatDealTextLight,
                          ext: ext,
                        ),
                      if (alert.isPaused)
                        _Pill(
                          label: s.pausedLabel,
                          bg: ext.surfaceMuted,
                          fg: ext.inkMuted,
                          ext: ext,
                        ),
                    ],
                  ),
                ),
                Switch(
                  value: !alert.isPaused,
                  onChanged:
                      isOffline ? null : (active) => onTogglePaused(!active),
                ),
              ],
            ),

            const SizedBox(height: SellOxSpacing.xs),

            // Alert title (tap to open in /browse), with polygon thumbnail when spatial ring exists
            Row(
              crossAxisAlignment: CrossAxisAlignment.center,
              children: <Widget>[
                if (alert.hasPolygon) ...<Widget>[
                  PolygonAlertThumbnail(locale: locale),
                  const SizedBox(width: SellOxSpacing.sm),
                ],
                Expanded(
                  child: InkWell(
                    onTap: onOpenBrowse,
                    child: Text(
                      alert.name,
                      style: ext.typography.h2.copyWith(
                        color: alert.isPaused ? ext.inkMuted : ext.inkPrimary,
                      ),
                    ),
                  ),
                ),
              ],
            ),

            if (filterChips.isNotEmpty) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Wrap(
                spacing: SellOxSpacing.xs,
                runSpacing: SellOxSpacing.xs,
                children: filterChips
                    .map(
                      (chip) => Chip(
                        visualDensity: VisualDensity.compact,
                        label: Text(chip, style: ext.typography.caption),
                      ),
                    )
                    .toList(growable: false),
              ),
            ],

            if (alert.lastMatchedAt != null) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                IstDateFormatter.formatRelative(
                  alert.lastMatchedAt!,
                  locale: locale,
                ),
                style: ext.typography.caption.copyWith(color: ext.inkMuted),
              ),
            ],

            const SizedBox(height: SellOxSpacing.sm),

            // Inline AlertFrequency selector (INSTANT / DAILY / WEEKLY / OFF)
            Wrap(
              spacing: SellOxSpacing.xs,
              runSpacing: SellOxSpacing.xs,
              children: AlertFrequencyP2Helper.phase2AlertFrequencies.map((freq) {
                final selected = alert.alertFrequency == freq;
                return ChoiceChip(
                  key: ValueKey<String>(
                    'alert_freq_${alert.id}_${freq.wireValue}',
                  ),
                  selected: selected,
                  label: Text(
                    AlertFrequencyP2Helper.labelFor(
                      freq,
                      AppLocalizations.of(context),
                    ),
                  ),
                  onSelected: (isOffline || alert.isPaused)
                      ? null
                      : (_) => onFrequencyChanged(freq),
                );
              }).toList(growable: false),
            ),

            const Divider(height: SellOxSpacing.lg),

            // Footer actions
            Wrap(
              spacing: SellOxSpacing.xs,
              runSpacing: SellOxSpacing.xs,
              alignment: WrapAlignment.spaceBetween,
              children: <Widget>[
                FilledButton.tonalIcon(
                  onPressed: onOpenBrowse,
                  icon: const Icon(Icons.list_alt_rounded, size: 16),
                  label: Text(s.viewMatches),
                ),
                OutlinedButton.icon(
                  onPressed: onOpenExplore,
                  icon: const Icon(Icons.map_outlined, size: 16),
                  label: Text(s.showOnMap),
                ),
                IconButton(
                  tooltip: s.rename,
                  onPressed: isOffline ? null : onRename,
                  icon: const Icon(Icons.edit_outlined),
                ),
                IconButton(
                  tooltip: s.delete,
                  onPressed: isOffline ? null : onDelete,
                  icon: const Icon(
                    Icons.delete_outline_rounded,
                    color: SellOxColors.dangerRed,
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

class _Pill extends StatelessWidget {
  const _Pill({
    required this.label,
    required this.bg,
    required this.fg,
    required this.ext,
    this.icon,
  });

  final String label;
  final Color bg;
  final Color fg;
  final SellOxModeThemeExtension ext;
  final IconData? icon;

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(
        horizontal: SellOxSpacing.sm,
        vertical: 3,
      ),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(SellOxRadius.pill),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          if (icon != null) ...<Widget>[
            Icon(icon, size: 12, color: fg),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.caption.copyWith(
              color: fg,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}
