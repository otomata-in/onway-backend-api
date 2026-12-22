/// Bilingual (`en` / `ml`) helper strings for `features/agent_actions/`
/// (`/inbox/agent-actions`).
class AgentActionsStrings {
  const AgentActionsStrings._(this.isMl);

  factory AgentActionsStrings.of(bool isMl) => AgentActionsStrings._(isMl);

  final bool isMl;

  String get appBarTitle =>
      isMl ? 'ഏജന്റ് ആക്ഷൻ ഇൻബോക്സ്' : 'Agent Action Inbox';
  String get all => isMl ? 'എല്ലാം' : 'All';
  String get pending => isMl ? 'ശേഷിക്കുന്നവ' : 'Pending';
  String get approved => isMl ? 'അംഗീകരിച്ചവ' : 'Approved';
  String get rejected => isMl ? 'നിരസിച്ചവ' : 'Rejected';
  String get expired => isMl ? 'കാലാവധി കഴിഞ്ഞവ' : 'Expired';
  String get emptyState => isMl
      ? 'ഇപ്പോൾ തീർപ്പാക്കാനുള്ള ഏജന്റ് ആക്ഷനുകൾ ഇല്ല.'
      : 'No agent actions awaiting approval right now.';
  String get approve => isMl ? 'അംഗീകരിക്കുക' : 'Approve';
  String get editAndApprove =>
      isMl ? 'തിരുത്തി അംഗീകരിക്കുക' : 'Edit & Approve';
  String get reject => isMl ? 'നിരസിക്കുക' : 'Reject';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get refresh => isMl ? 'പുതുക്കുക' : 'Refresh';
  String get dismiss => isMl ? 'അടയ്ക്കുക' : 'Dismiss';
  String get staleBannerTitle => isMl
      ? 'വിവരങ്ങൾ മാറിയിട്ടുണ്ട് (409 Conflict)'
      : 'Action state changed (409 Conflict)';
  String get editDialogTitle =>
      isMl ? 'അംഗീകരിക്കുന്നതിന് മുമ്പ് തുക തിരുത്തുക' : 'Review & edit before approving';
  String get proposedChanges =>
      isMl ? 'നിർദ്ദേശിച്ച മാറ്റങ്ങൾ' : 'Proposed changes';
  String get invalidAmount =>
      isMl ? 'സാധുവായ തുക നൽകുക' : 'Enter a valid positive INR amount';
  String get before => isMl ? 'മുമ്പ്' : 'Before';
  String get after => isMl ? 'ശേഷം' : 'After';
  String pendingBadge(int count) =>
      isMl ? '$count ശേഷിക്കുന്നു' : '$count pending';
}
