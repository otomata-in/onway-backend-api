/// Bilingual (`en` / `ml`) helper strings for `features/deals/` (`P1-APP-16`).
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class DealsStrings {
  const DealsStrings._(this.isMl);

  factory DealsStrings.of(bool isMl) => DealsStrings._(isMl);

  final bool isMl;

  String get title => isMl ? 'ഇടപാടുകൾ' : 'Deals';
  String get roleAll => isMl ? 'എല്ലാം' : 'All';
  String get roleBuying => isMl ? 'വാങ്ങൽ' : 'Buying';
  String get roleSelling => isMl ? 'വിൽപ്പന' : 'Selling';
  String get statusOpen => isMl ? 'തുറന്നവ' : 'Open';
  String get statusArchived => isMl ? 'ആർക്കൈവ്' : 'Archived';
  String filterByMode(String modeLabel) =>
      isMl ? 'ഫിൽട്ടർ: $modeLabel' : 'Filter: $modeLabel';

  String pendingAgentBanner(int count) => isMl
      ? '$count AI പ്രവർത്തനങ്ങൾ നിങ്ങളുടെ അനുമതിക്കായി കാത്തിരിക്കുന്നു'
      : '$count pending AI approval${count == 1 ? '' : 's'}';
  String get review => isMl ? 'പരിശോധിക്കുക' : 'Review';

  String get emptyAllTitle => isMl ? 'ഇതുവരെ ചാറ്റുകളില്ല' : 'No conversations yet';
  String get emptyAllSubtitle => isMl
      ? 'സമീപത്തുള്ള പരസ്യങ്ങളിൽ ചാറ്റ് ആരംഭിക്കുക.'
      : 'Start a chat from any nearby listing to buy or sell.';
  String get emptyBuying => isMl ? 'വാങ്ങൽ ചാറ്റുകളൊന്നുമില്ല' : 'No buying chats yet';
  String get emptySelling => isMl ? 'വിൽപ്പന ചാറ്റുകളൊന്നുമില്ല' : 'No selling chats yet';
  String get emptyArchived => isMl ? 'ആർക്കൈവ് ചെയ്ത ചാറ്റുകളില്ല' : 'No archived chats';
  String get exploreNearby => isMl ? 'സമീപത്ത് തിരയുക' : 'Explore Nearby';

  String get archivedToast => isMl ? 'ചാറ്റ് ആർക്കൈവ് ചെയ്തു' : 'Conversation archived';
  String get undo => isMl ? 'പഴയതുപോലെ' : 'Undo';
  String get archive => isMl ? 'ആർക്കൈവ് ചെയ്യുക' : 'Archive chat';
  String get blockUser => isMl ? 'ഉപയോക്താവിനെ ബ്ലോക്ക് ചെയ്യുക' : 'Block user';
  String get report => isMl ? 'റിപ്പോർട്ട് ചെയ്യുക' : 'Report';
  String get markSold => isMl ? 'വിറ്റതായി അടയാളപ്പെടുത്തുക' : 'Mark Sold';
  String get blockedBanner => isMl
      ? 'ഈ ചാറ്റിൽ ഇനി സന്ദേശമയയ്ക്കാനാവില്ല.'
      : 'You can no longer message in this conversation.';
  String get blockConfirmTitle =>
      isMl ? 'ഈ ഉപയോക്താവിനെ ബ്ലോക്ക് ചെയ്യണോ?' : 'Block this user?';
  String get reportSubmitted =>
      isMl ? 'റിപ്പോർട്ട് അയച്ചു. നന്ദി.' : 'Report submitted. Thank you.';
  String get cancel => isMl ? 'റദ്ദാക്കുക' : 'Cancel';
  String get confirm => isMl ? 'സ്ഥിരീകരിക്കുക' : 'Confirm';
  String get submit => isMl ? 'സമർപ്പിക്കുക' : 'Submit';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
  String get tapToRetry => isMl ? 'വീണ്ടും അയയ്ക്കാൻ ടാപ്പ് ചെയ്യുക' : 'Tap to retry';

  String get typeMessageHint =>
      isMl ? 'സന്ദേശം എഴുതുക...' : 'Type a message...';
  String get typingLabel => isMl ? 'ടൈപ്പ് ചെയ്യുന്നു...' : 'typing...';
  String get photoLabel => isMl ? 'ഫോട്ടോ' : 'Photo';
  String get startSafelyPrompt => isMl
      ? 'Sell-Ox-ൽ സുരക്ഷിതമായി സംഭാഷണം ആരംഭിക്കുക'
      : 'Start the conversation safely in Sell-Ox';
  String get scamWarningDefault => isMl
      ? 'മുന്നറിയിപ്പ്: മുൻകൂർ പണം നൽകുകയോ OTP/QR പങ്കിടുകയോ ചെയ്യരുത്.'
      : 'Safety warning: never pay an advance or share OTPs/payment QRs.';
  String get loadError =>
      isMl ? 'വിവരങ്ങൾ ലോഡ് ചെയ്യാനായില്ല' : 'Could not load conversations';
  String get reconnecting =>
      isMl ? 'ലൈവ് ചാറ്റ് വീണ്ടും കണക്റ്റ് ചെയ്യുന്നു...' : 'Reconnecting live chat...';

  /// Localized quick replies adapted by role (`09 §3.4`).
  List<String> quickReplies({required bool isSeller}) {
    if (isSeller) {
      return isMl
          ? const <String>[
              'അതെ, ലഭ്യമാണ്!',
              'എപ്പോൾ കാണാൻ വരാം?',
              'വില അല്പം കുറയ്ക്കാം',
              'അടുത്തുള്ള പൊതു സ്ഥലത്ത് കാണാം',
            ]
          : const <String>[
              'Yes, still available!',
              'When would you like to inspect?',
              'Slightly negotiable',
              'Can meet at a public spot nearby',
            ];
    }
    return isMl
        ? const <String>[
            'ഇത് ഇപ്പോഴും ലഭ്യമാണോ?',
            'അവസാന വില എത്രയാണ്?',
            'ഇന്ന് നേരിൽ കാണാൻ പറ്റുമോ?',
            'കൂടുതൽ ഫോട്ടോകൾ അയയ്ക്കാമോ?',
          ]
        : const <String>[
            'Is this still available?',
            'What is your best price?',
            'Can we meet today?',
            'Can you share more photos?',
          ];
  }
}

