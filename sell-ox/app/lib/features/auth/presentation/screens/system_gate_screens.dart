import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/listing/data/listing_repository.dart';
import 'package:url_launcher/url_launcher.dart';

/// Blocking `/force-update` gate shown when `GET /v1/meta/version` reports
/// `forceUpdate: true` (`07 §4.3`, `08 §1.8`).
class ForceUpdateScreen extends StatelessWidget {
  const ForceUpdateScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(SellOxSpacing.xxl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(
                    color: modeTheme.primarySoft,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.system_update_rounded,
                    size: 34,
                    color: modeTheme.primary,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.xl),
                Text(
                  l10n.forceUpdateTitle,
                  style: modeTheme.typography.h1,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  l10n.forceUpdateBody,
                  style: modeTheme.typography.body.copyWith(
                    color: modeTheme.inkSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.xxl),
                FilledButton.icon(
                  onPressed: () {
                    // Store launch URL wired via url_launcher in release build.
                  },
                  icon: const Icon(Icons.open_in_new_rounded, size: 18),
                  label: Text(l10n.forceUpdateButton),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Blocking `/suspended` gate shown when `authStateProvider` is [AuthSuspended]
/// (`07 §4.3`, `08 §1.6`).
class SuspendedAccountScreen extends ConsumerWidget {
  const SuspendedAccountScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final auth = ref.watch(authStateProvider);
    final reason = auth is AuthSuspended ? auth.reasonMessage : null;

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(SellOxSpacing.xxl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Container(
                  width: 68,
                  height: 68,
                  decoration: const BoxDecoration(
                    color: SellOxColors.dangerRedSoftLight,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.block_rounded,
                    size: 34,
                    color: SellOxColors.dangerRed,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.xl),
                Text(
                  l10n.suspendedTitle,
                  style: modeTheme.typography.h1,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  reason != null && reason.isNotEmpty
                      ? reason
                      : l10n.suspendedBody,
                  style: modeTheme.typography.body.copyWith(
                    color: modeTheme.inkSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.xxl),
                FilledButton(
                  onPressed: () {
                    showModalBottomSheet<void>(
                      context: context,
                      isScrollControlled: true,
                      builder: (_) => _SuspendedAppealSheet(
                        suspensionReason: reason,
                      ),
                    );
                  },
                  child: Text(l10n.suspendedContactGrievance),
                ),
                const SizedBox(height: SellOxSpacing.md),
                TextButton(
                  onPressed: () {
                    ref.read(authStateProvider.notifier).logout();
                  },
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  child: Text(l10n.suspendedBackToGuest),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _SuspendedAppealSheet extends ConsumerStatefulWidget {
  const _SuspendedAppealSheet({this.suspensionReason});

  final String? suspensionReason;

  @override
  ConsumerState<_SuspendedAppealSheet> createState() =>
      _SuspendedAppealSheetState();
}

class _SuspendedAppealSheetState extends ConsumerState<_SuspendedAppealSheet> {
  static final Uri _grievancePortalUri =
      Uri.parse('https://onwaymarket.in/legal/terms');

  final TextEditingController _actionIdCtrl = TextEditingController();
  final TextEditingController _reasonCtrl = TextEditingController();

  bool _loadingAppeals = true;
  bool _submitting = false;
  List<ModerationAppealItem> _appeals = const <ModerationAppealItem>[];
  String? _loadError;
  String? _submitError;
  String? _submitSuccess;

  @override
  void initState() {
    super.initState();
    _loadAppeals();
  }

  @override
  void dispose() {
    _actionIdCtrl.dispose();
    _reasonCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadAppeals() async {
    setState(() {
      _loadingAppeals = true;
      _loadError = null;
    });
    try {
      final items =
          await ref.read(listingRepositoryProvider).fetchMyAppeals();
      if (!mounted) return;
      setState(() {
        _appeals = items;
        _loadingAppeals = false;
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _loadingAppeals = false;
        _loadError =
            'Could not load existing appeals. You can still submit an appeal or contact our Grievance Officer below.';
      });
    }
  }

  String _extractErrorMessage(Object error) {
    if (error is DioException) {
      final data = error.response?.data;
      if (data is Map<Object?, Object?>) {
        final errNode = data['error'];
        if (errNode is Map<Object?, Object?> && errNode['message'] != null) {
          return errNode['message'].toString();
        }
        if (data['message'] != null) {
          return data['message'].toString();
        }
      }
    }
    return 'Could not submit appeal right now. Please try again or use the Grievance Portal.';
  }

  Future<void> _submitAppeal() async {
    final actionId = _actionIdCtrl.text.trim();
    final reasonText = _reasonCtrl.text.trim();
    if (actionId.isEmpty) {
      setState(() {
        _submitError =
            'Enter the moderation action ID from your suspension notice, or use the Grievance Portal link below.';
      });
      return;
    }
    if (reasonText.length < 10) {
      setState(() {
        _submitError =
            'Please explain your appeal in at least 10 characters.';
      });
      return;
    }

    setState(() {
      _submitting = true;
      _submitError = null;
      _submitSuccess = null;
    });

    try {
      final created = await ref.read(listingRepositoryProvider).submitAppeal(
            moderationActionId: actionId,
            reasonText: reasonText,
          );
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _appeals = <ModerationAppealItem>[created, ..._appeals];
        _actionIdCtrl.clear();
        _reasonCtrl.clear();
        _submitSuccess =
            'Appeal submitted. Our Trust & Safety team will review it shortly.';
      });
    } on Object catch (err) {
      if (!mounted) return;
      setState(() {
        _submitting = false;
        _submitError = _extractErrorMessage(err);
      });
    }
  }

  Future<void> _openGrievancePortal() async {
    final launched = await launchUrl(
      _grievancePortalUri,
      mode: LaunchMode.externalApplication,
    );
    if (!launched && mounted) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..clearSnackBars()
        ..showSnackBar(
          const SnackBar(
            content: Text(
              'Could not open https://onwaymarket.in/legal/terms',
            ),
          ),
        );
    }
  }

  Color _statusColor(String status) {
    return switch (status.toUpperCase()) {
      'OVERTURNED' => SellOxColors.verifiedGreen,
      'UPHELD' => SellOxColors.dangerRed,
      'IN_REVIEW' => SellOxColors.cautionAmber,
      _ => SellOxColors.cautionAmber,
    };
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return SafeArea(
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(20, 20, 20, bottomInset + 20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Row(
              children: <Widget>[
                Expanded(
                  child: Text(
                    'Submit Appeal / Grievance',
                    style: theme.textTheme.titleLarge,
                  ),
                ),
                IconButton(
                  onPressed: () => Navigator.of(context).pop(),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
            if (widget.suspensionReason != null &&
                widget.suspensionReason!.trim().isNotEmpty) ...<Widget>[
              const SizedBox(height: 6),
              Text(
                widget.suspensionReason!.trim(),
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
            ],
            const SizedBox(height: 16),
            if (_loadingAppeals)
              const Padding(
                padding: EdgeInsets.symmetric(vertical: 12),
                child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
              )
            else if (_appeals.isNotEmpty) ...<Widget>[
              Text(
                'Your recent appeals',
                style: theme.textTheme.titleSmall,
              ),
              const SizedBox(height: 8),
              ..._appeals.take(3).map((appeal) {
                final badgeColor = _statusColor(appeal.status);
                return Container(
                  margin: const EdgeInsets.only(bottom: 8),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: theme.colorScheme.surfaceContainerHighest
                        .withValues(alpha: 0.45),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: badgeColor.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(6),
                            ),
                            child: Text(
                              appeal.status,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: badgeColor,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ),
                          const Spacer(),
                          if (appeal.moderationActionId.isNotEmpty)
                            Text(
                              appeal.moderationActionId,
                              style: theme.textTheme.labelSmall?.copyWith(
                                color: theme.colorScheme.onSurfaceVariant,
                              ),
                            ),
                        ],
                      ),
                      const SizedBox(height: 6),
                      Text(
                        appeal.reasonText,
                        style: theme.textTheme.bodySmall,
                        maxLines: 3,
                        overflow: TextOverflow.ellipsis,
                      ),
                      if (appeal.decisionNotes != null) ...<Widget>[
                        const SizedBox(height: 4),
                        Text(
                          'Reviewer note: ${appeal.decisionNotes}',
                          style: theme.textTheme.bodySmall?.copyWith(
                            color: theme.colorScheme.onSurfaceVariant,
                          ),
                        ),
                      ],
                    ],
                  ),
                );
              }),
              const SizedBox(height: 8),
            ] else if (_loadError != null) ...<Widget>[
              Text(
                _loadError!,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.onSurfaceVariant,
                ),
              ),
              const SizedBox(height: 10),
            ],
            TextField(
              controller: _actionIdCtrl,
              enabled: !_submitting,
              decoration: const InputDecoration(
                labelText: 'Moderation Action ID',
                hintText: 'e.g. mod_act_... (from your suspension notice)',
                border: OutlineInputBorder(),
              ),
            ),
            const SizedBox(height: 12),
            TextField(
              controller: _reasonCtrl,
              enabled: !_submitting,
              maxLines: 4,
              maxLength: 1000,
              decoration: const InputDecoration(
                labelText: 'Appeal reason',
                hintText:
                    'Explain why this suspension should be reviewed or overturned.',
                border: OutlineInputBorder(),
              ),
            ),
            if (_submitError != null) ...<Widget>[
              const SizedBox(height: 6),
              Text(
                _submitError!,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: theme.colorScheme.error,
                ),
              ),
            ],
            if (_submitSuccess != null) ...<Widget>[
              const SizedBox(height: 6),
              Text(
                _submitSuccess!,
                style: theme.textTheme.bodySmall?.copyWith(
                  color: SellOxColors.verifiedGreen,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
            const SizedBox(height: 12),
            FilledButton(
              onPressed: _submitting ? null : _submitAppeal,
              child: _submitting
                  ? const SizedBox(
                      width: 18,
                      height: 18,
                      child: CircularProgressIndicator(strokeWidth: 2),
                    )
                  : const Text('Submit Appeal'),
            ),
            const SizedBox(height: 8),
            OutlinedButton.icon(
              onPressed: _openGrievancePortal,
              icon: const Icon(Icons.open_in_new_rounded, size: 18),
              label: const Text('Contact Grievance Officer (Web)'),
            ),
          ],
        ),
      ),
    );
  }
}
