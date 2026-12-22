/// Bilingual (`en` / `ml`) helper strings for `features/ai_connect/` (`/me/ai`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class AiConnectStrings {
  const AiConnectStrings._(this.isMl);

  factory AiConnectStrings.of(bool isMl) => AiConnectStrings._(isMl);

  final bool isMl;

  String get appBarTitle =>
      isMl ? 'AI കണക്റ്റ് (MCP)' : 'Connect Your AI (MCP)';
  String get heroHeadline => isMl
      ? 'Claude, Gemini, ChatGPT അല്ലെങ്കിൽ Cursor-ൽ Sell-Ox ഉപയോഗിക്കൂ'
      : 'Use Sell-Ox inside Claude, Gemini, ChatGPT or Cursor';
  String get heroSubhead => isMl
      ? 'കഴക്കൂട്ടം ടെക്നോപാർക്ക് സമീപത്തെ പ്ലോട്ടുകൾ, സ്കൂട്ടർ വില താരതമ്യം, മികച്ച ഡീലുകൾ എന്നിവ AI-യോട് ചോദിക്കൂ.'
      : 'Ask your AI about plots near Technopark, compare bikes, or check fair prices in real time.';
  String get tryAskingTitle =>
      isMl ? 'നിങ്ങളുടെ AI-യോട് ചോദിച്ചു നോക്കൂ' : 'Try asking your AI';
  String get copiedToast => isMl ? 'കോപ്പി ചെയ്തു' : 'Copied to clipboard';
  String get serverOnline => isMl ? 'സെർവർ ഓൺലൈൻ' : 'Server Online';
  String get serverOffline => isMl ? 'ഓഫ്‌ലൈൻ' : 'Server Offline';
  String get copyUrl => isMl ? 'URL കോപ്പി' : 'Copy URL';
  String dailyCalls(int used, int limit, bool isPro) {
    final tier = isPro ? 'Pro' : 'Free';
    return isMl
        ? 'ഇന്ന് $used / $limit കോളുകൾ ($tier)'
        : '$used / $limit calls today ($tier)';
  }

  String get resetsAtIst =>
      isMl ? 'പുതുക്കുന്നത്: 05:30 AM IST' : 'Resets daily at 05:30 AM IST';
  String get showOnceTitle => isMl
      ? 'ഈ ടോക്കൺ ഇപ്പോൾ കോപ്പി ചെയ്യുക — ഇത് വീണ്ടും കാണിക്കില്ല'
      : 'Copy this token now — it won\'t be shown again';
  String get showOnceBody => isMl
      ? 'സുരക്ഷയ്ക്കാ‍യി Sell-Ox ഈ ടോക്കണിന്റെ ഹാഷ് മാത്രമേ സൂക്ഷിക്കുന്നുള്ളൂ.'
      : 'For your security, Sell-Ox stores only a one-way SHA-256 hash.';
  String get copyToken => isMl ? 'ടോക്കൺ കോപ്പി' : 'Copy Token';
  String get dismiss => isMl ? 'അടയ്ക്കുക' : 'Dismiss';
  String get configSnippetsTitle =>
      isMl ? '1-ടാപ്പ് കോൺഫിഗ് സ്നിപ്പറ്റുകൾ' : '1-Tap Client Config Snippets';
  String get copyConfig => isMl ? 'കോൺഫിഗ് കോപ്പി' : 'Copy Config';
  String get patSectionTitle =>
      isMl ? 'പേഴ്സണൽ ആക്സസ് ടോക്കണുകൾ (PAT)' : 'Personal Access Tokens (PAT)';
  String get generatePat => isMl ? 'പുതിയ PAT സൃഷ്ടിക്കുക' : 'Generate PAT';
  String get noTokensYet => isMl
      ? 'ഇതുവരെ PAT ടോക്കണുകൾ ഇല്ല. നിങ്ങളുടെ AI കണക്റ്റ് ചെയ്യാൻ ഒരെണ്ണം സൃഷ്ടിക്കുക.'
      : 'No tokens yet. Generate a read-only PAT to connect your AI client.';
  String get revoke => isMl ? 'റദ്ദാക്കുക' : 'Revoke';
  String get revokeAllTitle =>
      isMl ? 'എല്ലാ AI ആക്സസും റദ്ദാക്കുക' : 'Revoke All AI Access';
  String get revokeAllSubtitle => isMl
      ? 'സജീവമായ എല്ലാ PAT ടോക്കണുകളും ഉടൻ നിർത്തലാക്കും.'
      : 'Immediately invalidate all active PAT tokens across every AI client.';
  String get revokeAllConfirmTitle =>
      isMl ? 'എല്ലാ ടോക്കണുകളും റദ്ദാക്കണോ?' : 'Revoke ALL AI tokens?';
  String get revokeAllConfirmBody => isMl
      ? 'നിങ്ങളുടെ കണക്റ്റ് ചെയ്ത AI ക്ലയന്റുകൾക്ക് ഉടൻ 401 UNAUTHORIZED ലഭിക്കും.'
      : 'Every connected AI client will immediately lose access (401 UNAUTHORIZED).';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get confirm => isMl ? 'സ്ഥിരീകരിക്കുക' : 'Confirm';
  String get auditTitle => isMl ? 'MCP ആക്റ്റിവിറ്റി ലോഗ്' : 'MCP Audit Log';
  String get auditEmpty => isMl
      ? 'ഇതുവരെ AI ആക്റ്റിവിറ്റി ഇല്ല.'
      : 'No AI tool activity yet — copy a config above and ask your AI about Sell-Ox!';
  String get loadMore => isMl ? 'കൂടുതൽ കാണിക്കുക' : 'Load more';
  String get createPatTitle =>
      isMl ? 'പുതിയ PAT സൃഷ്ടിക്കുക' : 'Create Personal Access Token';
  String get tokenLabel => isMl ? 'ടോക്കൺ പേര്' : 'Token label';
  String get tokenLabelHint =>
      isMl ? 'ഉദാ: Claude Desktop Home' : 'e.g. Claude Desktop Home';
  String get scopesLabel => isMl ? 'അനുമതികൾ (Phase 1 റീഡ്-ഓൺലി)' : 'Scopes (Phase 1 read-only)';
  String get phase2Badge => isMl ? 'ഘട്ടം 2' : 'Phase 2';
  String get expiryLabel => isMl ? 'കാലാവധി' : 'Expiry';
  String daysLabel(int days) => isMl ? '$days ദിവസം' : '$days days';
  String get allTools => isMl ? 'എല്ലാം' : 'All';
  String get neverUsed => isMl ? 'ഇതുവരെ ഉപയോഗിച്ചില്ല' : 'Never used';
}
