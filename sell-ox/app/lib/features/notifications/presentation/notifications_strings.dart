import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/notifications/`.
class NotificationsStrings {
  const NotificationsStrings._(this._l);

  factory NotificationsStrings.of(AppLocalizations l) =>
      NotificationsStrings._(l);

  final AppLocalizations _l;

  String get title => _l.notifTitle;
  String get markAllRead => _l.notifMarkAllRead;
  String get filterAll => _l.notifFilterAll;
  String get filterUnread => _l.notifFilterUnread;
  String get emptyTitle => _l.notifEmptyTitle;
  String get emptySubtitle => _l.notifEmptySubtitle;
  String get loadError => _l.notifLoadError;
  String get markAllError => _l.notifMarkAllError;
  String get retry => _l.notifRetry;
}
