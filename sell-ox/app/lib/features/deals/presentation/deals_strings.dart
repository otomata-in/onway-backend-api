import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/deals/` backed by [AppLocalizations].
class DealsStrings {
  const DealsStrings._(this._l);

  factory DealsStrings.of(AppLocalizations l) => DealsStrings._(l);

  final AppLocalizations _l;

  String get title => _l.dealsTitle;
  String get roleAll => _l.dealsRoleAll;
  String get roleBuying => _l.dealsRoleBuying;
  String get roleSelling => _l.dealsRoleSelling;
  String get statusOpen => _l.dealsStatusOpen;
  String get statusArchived => _l.dealsStatusArchived;
  String filterByMode(String modeLabel) => _l.dealsFilterByMode(modeLabel);

  String pendingAgentBanner(int count) => _l.dealsPendingAgentBanner(count);
  String get review => _l.dealsReview;

  String get emptyAllTitle => _l.dealsEmptyAllTitle;
  String get emptyAllSubtitle => _l.dealsEmptyAllSubtitle;
  String get emptyBuying => _l.dealsEmptyBuying;
  String get emptySelling => _l.dealsEmptySelling;
  String get emptyArchived => _l.dealsEmptyArchived;
  String get exploreNearby => _l.dealsExploreNearby;

  String get archivedToast => _l.dealsArchivedToast;
  String get undo => _l.dealsUndo;
  String get archive => _l.dealsArchive;
  String get blockUser => _l.dealsBlockUser;
  String get report => _l.dealsReport;
  String get markSold => _l.dealsMarkSold;
  String get blockedBanner => _l.dealsBlockedBanner;
  String get blockConfirmTitle => _l.dealsBlockConfirmTitle;
  String get reportSubmitted => _l.dealsReportSubmitted;
  String get cancel => _l.dealsCancel;
  String get confirm => _l.dealsConfirm;
  String get submit => _l.dealsSubmit;
  String get retry => _l.dealsRetry;
  String get tapToRetry => _l.dealsTapToRetry;

  String get typeMessageHint => _l.dealsTypeMessageHint;
  String get typingLabel => _l.dealsTypingLabel;
  String get photoLabel => _l.dealsPhotoLabel;
  String get startSafelyPrompt => _l.dealsStartSafelyPrompt;
  String get scamWarningDefault => _l.dealsScamWarningDefault;
  String get loadError => _l.dealsLoadError;
  String get reconnecting => _l.dealsReconnecting;

  String get aiApprovals => _l.dealsAiApprovals;
  String get focusAddedToast => _l.dealsFocusAddedToast;
  String get focusRemovedToast => _l.dealsFocusRemovedToast;
  String get outOfFocusAddedToast => _l.dealsOutOfFocusAddedToast;
  String get outOfFocusRemovedToast => _l.dealsOutOfFocusRemovedToast;
  String get allConversations => _l.dealsAllConversations;
  String mainFocusHeaderCount(int count) => _l.dealsMainFocusHeaderCount(count);
  String get mainFocusHeaderEmpty => _l.dealsMainFocusHeaderEmpty;
  String outOfFocusHeaderCount(int count) =>
      _l.dealsOutOfFocusHeaderCount(count);

  /// Localized quick replies adapted by role (`09 §3.4`).
  List<String> quickReplies({required bool isSeller}) {
    if (isSeller) {
      return <String>[
        _l.dealsQuickReplySeller1,
        _l.dealsQuickReplySeller2,
        _l.dealsQuickReplySeller3,
        _l.dealsQuickReplySeller4,
      ];
    }
    return <String>[
      _l.dealsQuickReplyBuyer1,
      _l.dealsQuickReplyBuyer2,
      _l.dealsQuickReplyBuyer3,
      _l.dealsQuickReplyBuyer4,
    ];
  }
}
