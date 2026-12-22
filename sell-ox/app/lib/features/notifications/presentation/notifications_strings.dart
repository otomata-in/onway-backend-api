/// Bilingual (`en` / `ml`) helper strings for `features/notifications/`.
///
/// W5 `P1-APP-21` consolidates these into ARB bundles.
class NotificationsStrings {
  const NotificationsStrings._(this.isMl);

  factory NotificationsStrings.of(bool isMl) => NotificationsStrings._(isMl);

  final bool isMl;

  String get title => isMl ? 'അറിയിപ്പുകൾ' : 'Notifications';
  String get markAllRead =>
      isMl ? 'എല്ലാം വായിച്ചതായി അടയാളപ്പെടുത്തുക' : 'Mark all read';
  String get filterAll => isMl ? 'എല്ലാം' : 'All';
  String get filterUnread => isMl ? 'വായിക്കാത്തവ' : 'Unread only';
  String get emptyTitle => isMl
      ? 'പുതിയ അറിയിപ്പുകളൊന്നുമില്ല!'
      : 'You are all caught up!';
  String get emptySubtitle => isMl
      ? 'സേവ് ചെയ്ത തിരയലുകളും ചാറ്റുകളും ഓഫറുകളും ഇവിടെ കാണാം.'
      : 'Alerts for saved searches, offers, and chats appear here.';
  String get loadError => isMl
      ? 'അറിയിപ്പുകൾ ലോഡ് ചെയ്യാനായില്ല'
      : 'Could not refresh notifications';
  String get markAllError => isMl
      ? 'അറിയിപ്പുകൾ അപ്‌ഡേറ്റ് ചെയ്യാനായില്ല'
      : 'Could not mark notifications as read';
  String get retry => isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry';
}
