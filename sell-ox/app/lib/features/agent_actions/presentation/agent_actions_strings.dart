import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/agent_actions/`
/// (`/inbox/agent-actions`).
class AgentActionsStrings {
  const AgentActionsStrings._(this._l);

  factory AgentActionsStrings.of(AppLocalizations l) =>
      AgentActionsStrings._(l);

  final AppLocalizations _l;

  String get appBarTitle => _l.agentActionsAppBarTitle;
  String get all => _l.agentActionsAll;
  String get pending => _l.agentActionsPending;
  String get approved => _l.agentActionsApproved;
  String get rejected => _l.agentActionsRejected;
  String get expired => _l.agentActionsExpired;
  String get emptyState => _l.agentActionsEmptyState;
  String get approve => _l.agentActionsApprove;
  String get editAndApprove => _l.agentActionsEditAndApprove;
  String get reject => _l.agentActionsReject;
  String get cancel => _l.agentActionsCancel;
  String get refresh => _l.agentActionsRefresh;
  String get dismiss => _l.agentActionsDismiss;
  String get staleBannerTitle => _l.agentActionsStaleBannerTitle;
  String get editDialogTitle => _l.agentActionsEditDialogTitle;
  String get proposedChanges => _l.agentActionsProposedChanges;
  String get invalidAmount => _l.agentActionsInvalidAmount;
  String get before => _l.agentActionsBefore;
  String get after => _l.agentActionsAfter;
  String pendingBadge(int count) => _l.agentActionsPendingBadge(count);

  String formatCountdown(Duration remaining) {
    if (remaining <= Duration.zero) {
      return _l.agentActionsCountdownExpired;
    }
    final totalSeconds = remaining.inSeconds;
    final hours = totalSeconds ~/ 3600;
    final minutes = (totalSeconds % 3600) ~/ 60;
    final seconds = totalSeconds % 60;

    if (hours > 0) {
      return _l.agentActionsCountdownHoursMinutes(hours, minutes);
    }
    if (minutes > 0) {
      return _l.agentActionsCountdownMinutesSeconds(
        minutes,
        seconds.toString().padLeft(2, '0'),
      );
    }
    return _l.agentActionsCountdownSeconds(seconds);
  }
}
