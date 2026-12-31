import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localization wrapper for `features/me/` backed by [AppLocalizations].
class MeStrings {
  const MeStrings._(this._l);

  factory MeStrings.of(AppLocalizations l) => MeStrings._(l);

  final AppLocalizations _l;

  // Hub (/me)
  String get hubTitle => _l.meHubTitle;
  String get guestTitle => _l.meGuestTitle;
  String get guestSubtitle => _l.meGuestSubtitle;
  String get signInCta => _l.meSignInCta;
  String get editProfile => _l.meEditProfile;
  String get editProfileTitle => _l.meEditProfileTitle;
  String get displayNameLabel => _l.meDisplayNameLabel;
  String get save => _l.meSave;
  String get cancel => _l.meCancel;
  String get viewPublicProfile => _l.meViewPublicProfile;

  String get phoneVerified => _l.mePhoneVerified;
  String get emailVerified => _l.meEmailVerified;
  String get idVerified => _l.meIdVerified;
  String get proBadge => _l.meProBadge;
  String get verifyPhoneNudge => _l.meVerifyPhoneNudge;

  String get statActive => _l.meStatActive;
  String get statSold => _l.meStatSold;
  String get statRating => _l.meStatRating;
  String get statAvgReply => _l.meStatAvgReply;
  String get statViews => _l.meStatViews;
  String get statChats => _l.meStatChats;

  String quotaLabel(int used, int limit) => _l.meQuotaLabel(used, limit);
  String get quotaFull => _l.meQuotaFull;

  String mcpConnected(int pats, int used, int limit) =>
      _l.meMcpConnected(pats, used, limit);
  String get mcpDisconnected => _l.meMcpDisconnected;
  String pendingActions(int count) => _l.mePendingActions(count);

  // Quick-grid tiles
  String get tileListings => _l.meTileListings;
  String get tileReferrals => _l.meTileReferrals;
  String get tileSaved => _l.meTileSaved;
  String get tileAlerts => _l.meTileAlerts;
  String get tileAi => _l.meTileAi;
  String get tileVerification => _l.meTileVerification;
  String get tileNotifications => _l.meTileNotifications;
  String get tileSettings => _l.meTileSettings;
  String get tileAssistant => _l.meTileAssistant;
  String get tileAgentApprovals => _l.meTileAgentApprovals;

  // Referral Hero Banner on /me
  String get referralBannerTitle => _l.meReferralBannerTitle;
  String referralBannerSubtitle(int monthlyLimit, int boostCredits) =>
      _l.meReferralBannerSubtitle(monthlyLimit, boostCredits);

  // My Listings (/me/listings)
  String get myListingsTitle => _l.meMyListingsTitle;
  String get newListing => _l.meNewListing;
  String get retry => _l.meRetry;
  String get loadError => _l.meLoadError;
  String get actionFailed => _l.meActionFailed;

  String statusLabel(ListingStatus status) => switch (status) {
        ListingStatus.active => _l.meStatusActive,
        ListingStatus.draft => _l.meStatusDraft,
        ListingStatus.pendingReview => _l.meStatusPendingReview,
        ListingStatus.paused => _l.meStatusPaused,
        ListingStatus.reserved => _l.meStatusReserved,
        ListingStatus.sold => _l.meStatusSold,
        ListingStatus.expired => _l.meStatusExpired,
        ListingStatus.removed => _l.meStatusRemoved,
        ListingStatus.rejected => _l.meStatusRejected,
        ListingStatus.unknown => _l.meStatusUnknown,
      };

  String emptyTabTitle(ListingStatus status) => switch (status) {
        ListingStatus.active => _l.meEmptyActive,
        ListingStatus.draft => _l.meEmptyDraft,
        ListingStatus.pendingReview => _l.meEmptyPendingReview,
        ListingStatus.paused => _l.meEmptyPaused,
        ListingStatus.reserved => _l.meEmptyReserved,
        ListingStatus.sold => _l.meEmptySold,
        ListingStatus.expired => _l.meEmptyExpired,
        _ => _l.meEmptyDefault,
      };

  String expiresInDays(int days) => _l.meExpiresInDays(days);

  // Quick actions
  String get actionEdit => _l.meActionEdit;
  String get actionPublish => _l.meActionPublish;
  String get actionPause => _l.meActionPause;
  String get actionResume => _l.meActionResume;
  String get actionReserve => _l.meActionReserve;
  String get actionMarkSold => _l.meActionMarkSold;
  String get actionRenew => _l.meActionRenew;
  String get actionRelist => _l.meActionRelist;
  String get actionReleaseReservation => _l.meActionReleaseReservation;
  String get actionDuplicate => _l.meActionDuplicate;
  String get actionDelete => _l.meActionDelete;
  String get actionBoost => _l.meActionBoost;

  // Mark Sold sheet
  String get markSoldTitle => _l.meMarkSoldTitle;
  String get soldOutsideOption => _l.meSoldOutsideOption;
  String get soldPriceLabel => _l.meSoldPriceLabel;
  String get confirmMarkSold => _l.meConfirmMarkSold;

  // Delete dialog
  String get deleteTitle => _l.meDeleteTitle;
  String get deleteMessage => _l.meDeleteMessage;
}
