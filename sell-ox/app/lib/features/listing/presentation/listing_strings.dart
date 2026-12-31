import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/listing/` (`/listing/:id`).
class ListingStrings {
  const ListingStrings._(this._l);

  factory ListingStrings.of(AppLocalizations l) => ListingStrings._(l);

  final AppLocalizations _l;

  AppLocalizations get l10n => _l;

  String get takenInAppBadge => _l.listingTakenInAppBadge;
  String get negotiable => _l.listingNegotiable;
  String get openToExchange => _l.listingOpenToExchange;
  String get soldBanner => _l.listingSoldBanner;
  String get reservedBanner => _l.listingReservedBanner;
  String get unavailableTitle => _l.listingUnavailableTitle;
  String get browseNearby => _l.listingBrowseNearby;
  String get retry => _l.listingRetry;

  String get approxLocationCaption => _l.listingApproxLocationCaption;
  String get plotBoundaryCaption => _l.listingPlotBoundaryCaption;
  String get specificationsTitle => _l.listingSpecificationsTitle;
  String get descriptionTitle => _l.listingDescriptionTitle;
  String get similarListingsTitle => _l.listingSimilarListingsTitle;
  String get sellerCardTitle => _l.listingSellerCardTitle;
  String get viewProfile => _l.listingViewProfile;
  String get chatWithSeller => _l.listingChatWithSeller;
  String get save => _l.listingSave;
  String get saved => _l.listingSaved;
  String get report => _l.listingReport;
  String get reportSubmitted => _l.listingReportSubmitted;
  String get cancel => _l.listingCancel;
  String get submit => _l.listingSubmit;
  String get detailsOptional => _l.listingDetailsOptional;

  // Mode-specific blocks
  String get areaConverterTitle => _l.listingAreaConverterTitle;
  String get emiEstimatorTitle => _l.listingEmiEstimatorTitle;
  String get emiMonthlyLabel => _l.listingEmiMonthlyLabel;
  String get downPaymentLabel => _l.listingDownPaymentLabel;
  String get interestRateLabel => _l.listingInterestRateLabel;
  String get tenureLabel => _l.listingTenureLabel;
  String get gadgetCalloutsTitle => _l.listingGadgetCalloutsTitle;
  String get batteryHealth => _l.listingBatteryHealth;
  String get billAvailable => _l.listingBillAvailable;
  String get boxAvailable => _l.listingBoxAvailable;
  String get warrantyLabel => _l.listingWarrantyLabel;
  String get pickupSizeLabel => _l.listingPickupSizeLabel;

  String get reasonScam => _l.listingReasonScam;
  String get reasonMisleading => _l.listingReasonMisleading;
  String get reasonOffensive => _l.listingReasonOffensive;
  String get reasonOther => _l.listingReasonOther;
}
