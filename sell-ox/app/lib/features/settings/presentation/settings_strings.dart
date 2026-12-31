import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localization helper for `features/settings/` (`/me/settings`).
class SettingsStrings {
  const SettingsStrings._(this._l);

  factory SettingsStrings.of(AppLocalizations l) => SettingsStrings._(l);

  final AppLocalizations _l;

  bool get isMalayalam => _l.localeName.startsWith('ml');

  String get appBarTitle => _l.settingsAppBarTitle;

  String get sectionLanguage => _l.settingsSectionLanguage;
  String get sectionAppearance => _l.settingsSectionAppearance;
  String get themeTitle => _l.settingsThemeTitle;
  String get themeSystem => _l.settingsThemeSystem;
  String get themeLight => _l.settingsThemeLight;
  String get themeDark => _l.settingsThemeDark;

  String get nightMapTitle => _l.settingsNightMapTitle;
  String get nightMapAuto => _l.settingsNightMapAuto;
  String get nightMapDark => _l.settingsNightMapDark;
  String get nightMapMatch => _l.settingsNightMapMatch;

  String get lowDataTitle => _l.settingsLowDataTitle;
  String get lowDataSubtitle => _l.settingsLowDataSubtitle;

  String get sectionPrivacy => _l.settingsSectionPrivacy;
  String get locationPrecisionTitle => _l.settingsLocationPrecisionTitle;
  String get precisionApprox => _l.settingsPrecisionApprox;
  String get precisionExact => _l.settingsPrecisionExact;
  String get showPhoneTitle => _l.settingsShowPhoneTitle;
  String get blockedUsersTitle => _l.settingsBlockedUsersTitle;
  String get noBlockedUsers => _l.settingsNoBlockedUsers;
  String get unblock => _l.settingsUnblock;

  String get sectionNotifications => _l.settingsSectionNotifications;
  String get notifNewMatch => _l.settingsNotifNewMatch;
  String get notifPriceDrop => _l.settingsNotifPriceDrop;
  String get notifMessages => _l.settingsNotifMessages;
  String get notifOffers => _l.settingsNotifOffers;
  String get notifMarketing => _l.settingsNotifMarketing;
  String get quietHoursTitle => _l.settingsQuietHoursTitle;

  String get sectionLegal => _l.settingsSectionLegal;
  String get prohibitedTitle => _l.settingsProhibitedTitle;
  String get grievanceTitle => _l.settingsGrievanceTitle;
  String get viewLegalDetails => _l.settingsViewLegalDetails;

  String get sectionAccount => _l.settingsSectionAccount;
  String get exportDataTitle => _l.settingsExportDataTitle;
  String get exportQueued => _l.settingsExportQueued;
  String get exportReady => _l.settingsExportReady;
  String get logoutTitle => _l.settingsLogoutTitle;
  String get logoutAllDevices => _l.settingsLogoutAllDevices;
  String get deleteAccountTitle => _l.settingsDeleteAccountTitle;
  String get deleteAccountWarning => _l.settingsDeleteAccountWarning;
  String get deletePhraseHint => 'DELETE';
  String get cancel => _l.settingsCancel;
  String get confirmDelete => _l.settingsConfirmDelete;
  String get activeDealConflictTitle => _l.settingsActiveDealConflictTitle;

  // Support & About
  String get sectionSupportAbout => _l.settingsSectionSupportAbout;
  String get shareAppTitle => _l.settingsShareAppTitle;
  String get shareAppSubtitle => _l.settingsShareAppSubtitle;
  String get shareSheetTitle => _l.settingsShareSheetTitle;
  String get shareButtonLabel => _l.settingsShareButtonLabel;
  String shareMessageTemplate(String link) =>
      _l.settingsShareMessageTemplate(link);

  String get rateAppTitle => _l.settingsRateAppTitle;
  String get rateAppSubtitle => _l.settingsRateAppSubtitle;

  String get helpFaqTitle => _l.settingsHelpFaqTitle;
  String get helpFaqSubtitle => _l.settingsHelpFaqSubtitle;
  String get helpFooterPrompt => _l.settingsHelpFooterPrompt;
  String get helpFooterButton => _l.settingsHelpFooterButton;
  String get helpGrievanceLabel => _l.settingsHelpGrievanceLabel;

  String get sendFeedbackTitle => _l.settingsSendFeedbackTitle;
  String get sendFeedbackSubtitle => _l.settingsSendFeedbackSubtitle;
  String get feedbackCategoryLabel => _l.settingsFeedbackCategoryLabel;
  String get feedbackCategoryBug => _l.settingsFeedbackCategoryBug;
  String get feedbackCategoryIdea => _l.settingsFeedbackCategoryIdea;
  String get feedbackCategoryPraise => _l.settingsFeedbackCategoryPraise;
  String get feedbackCategoryOther => _l.settingsFeedbackCategoryOther;
  String get feedbackRatingLabel => _l.settingsFeedbackRatingLabel;
  String get feedbackMessageHint => _l.settingsFeedbackMessageHint;
  String get feedbackMessageTooShort => _l.settingsFeedbackMessageTooShort;
  String get feedbackSubmit => _l.settingsFeedbackSubmit;
  String get feedbackSuccessTitle => _l.settingsFeedbackSuccessTitle;
  String get feedbackSuccessBody => _l.settingsFeedbackSuccessBody;
  String get feedbackError => _l.settingsFeedbackError;
  String get feedbackRateButton => _l.settingsFeedbackRateButton;
  String get feedbackDone => _l.settingsFeedbackDone;

  String get confirmExitTitle => _l.settingsConfirmExitTitle;
  String get confirmExitSubtitle => _l.settingsConfirmExitSubtitle;

  String get appVersionTitle => _l.settingsAppVersionTitle;

  String get moreLanguages => _l.settingsMoreLanguages;

  // Exit confirmation dialog
  String get exitDialogTitle => _l.settingsExitDialogTitle;
  String get exitDialogBody => _l.settingsExitDialogBody;
  String get exitDialogDontAskAgain => _l.settingsExitDialogDontAskAgain;
  String get exitDialogConfirm => _l.settingsExitDialogConfirm;
}
