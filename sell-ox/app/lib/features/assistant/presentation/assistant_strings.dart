/// Bilingual (`en` / `ml`) helper strings for `features/assistant/` (`/assistant`).
class AssistantStrings {
  const AssistantStrings._(this.isMl);

  factory AssistantStrings.of(bool isMl) => AssistantStrings._(isMl);

  final bool isMl;

  String get appBarTitle => isMl ? 'Sell-Ox AI സഹായി' : 'Sell-Ox AI Assistant';
  String get composerHint => isMl
      ? 'ലിസ്റ്റിംഗുകളോ വിലകളോ ചോദിക്കുക...'
      : 'Ask about listings, fair prices, or offers...';
  String get send => isMl ? 'അയയ്ക്കുക' : 'Send';
  String get stop => isMl ? 'നിർത്തുക' : 'Stop';
  String get askAiTitle =>
      isMl ? 'AI-യോട് ചോദിക്കൂ' : 'Ask AI';
  String get askAiSubtitle => isMl
      ? 'നിങ്ങളുടെ മോഡ്, സ്ഥലം, ഭാഷ എന്നിവ അനുസരിച്ച് മികച്ച ഉത്തരങ്ങൾ.'
      : 'Aware of your active mode, location, and language.';
  String get listingContextPrefix => isMl ? 'ലിസ്റ്റിംഗ്:' : 'Listing:';
  String get clearScope => isMl ? 'നീക്കുക' : 'Clear';
  String get approvalRequired =>
      isMl ? 'സ്ഥിരീകരണം ആവശ്യമാണ്' : 'Approval required';
  String get approve => isMl ? 'അംഗീകരിക്കുക' : 'Approve';
  String get reject => isMl ? 'നിരസിക്കുക' : 'Reject';
  String get approved => isMl ? 'അംഗീകരിച്ചു' : 'Approved';
  String get rejected => isMl ? 'നിരസിച്ചു' : 'Rejected';
  String get toolRunning => isMl ? 'പ്രവർത്തിക്കുന്നു...' : 'Running...';
  String get toolDone => isMl ? 'പൂർത്തിയായി' : 'Done';
  String get toolFailed => isMl ? 'പരാജയപ്പെട്ടു' : 'Failed';
  String get viewListing => isMl ? 'കാണുക' : 'View';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get streaming => isMl ? 'ചിന്തിക്കുന്നു...' : 'Thinking...';
  String get sendOfferLabel => isMl ? 'ഓഫർ അയയ്ക്കുക' : 'Send offer';
  String get askSellerLabel =>
      isMl ? 'വിൽപ്പനക്കാരനോട് ചോദിക്കുക' : 'Ask seller question';
}
