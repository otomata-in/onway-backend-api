import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/sell/` wrapping [AppLocalizations].
class SellStrings {
  const SellStrings._(this._l);

  factory SellStrings.of(AppLocalizations l) => SellStrings._(l);

  final AppLocalizations _l;

  String get title => _l.sellTitle;
  String editTitle(String code) => _l.sellEditTitle(code);

  // Step names
  List<String> get stepLabels => <String>[
        _l.sellStepPhotos,
        _l.sellStepSpecs,
        _l.sellStepLocation,
        _l.sellStepPrice,
        _l.sellStepReview,
      ];

  // Phone verification gate
  String get phoneGateTitle => _l.sellPhoneGateTitle;
  String get phoneGateSubtitle => _l.sellPhoneGateSubtitle;
  String get verifyNow => _l.sellVerifyNow;

  // Mode picker
  String get pickModeTitle => _l.sellPickModeTitle;
  String get pickCategoryTitle => _l.sellPickCategoryTitle;

  // Photos step
  String get addFromCamera => _l.sellAddFromCamera;
  String get addFromGallery => _l.sellAddFromGallery;
  String get coverBadge => _l.sellCoverBadge;
  String get inAppBadge => _l.sellInAppBadge;
  String get processingBadge => _l.sellProcessingBadge;
  String get failedBadge => _l.sellFailedBadge;
  String get waitingForCategory => _l.sellWaitingForCategory;
  String get waitingToUpload => _l.sellWaitingToUpload;
  String get retryUpload => _l.sellRetryUpload;
  String get photosInProgress => _l.sellPhotosInProgress;
  String get photoHint => _l.sellPhotoHint;
  String get cannotDeleteLastActivePhoto => _l.sellCannotDeleteLastActivePhoto;

  // Specs step
  String get listingTypeLabel => _l.sellListingTypeLabel;
  String get typeSale => _l.sellTypeSale;
  String get typeRent => _l.sellTypeRent;
  String get typeGiveaway => _l.sellTypeGiveaway;
  String get conditionLabel => _l.sellConditionLabel;
  String get titleLabel => _l.sellTitleLabel;
  String get titleHint => _l.sellTitleHint;
  String get descriptionLabel => _l.sellDescriptionLabel;
  String get descriptionHint => _l.sellDescriptionHint;

  // Location & Boundary step
  String get localitySearchHint => _l.sellLocalitySearchHint;
  String get useGps => _l.sellUseGps;
  String get outsideServiceArea => _l.sellOutsideServiceArea;
  String get privacyLabel => _l.sellPrivacyLabel;
  String get precisionApproximate => _l.sellPrecisionApproximate;
  String get precisionApproximateDesc => _l.sellPrecisionApproximateDesc;
  String get precisionExact => _l.sellPrecisionExact;
  String get precisionExactWarning => _l.sellPrecisionExactWarning;
  String get boundaryTitle => _l.sellBoundaryTitle;
  String get boundaryHint => _l.sellBoundaryHint;
  String get boundarySelfIntersectError => _l.sellBoundarySelfIntersectError;
  String get boundaryApproxWarning => _l.sellBoundaryApproxWarning;
  String get undo => _l.sellUndo;
  String get clear => _l.sellClear;
  String get applyArea => _l.sellApplyArea;

  // Price step
  String get priceLabel => _l.sellPriceLabel;
  String get itemPriceLabel => _l.sellItemPriceLabel;
  String get itemPriceHelper => _l.sellItemPriceHelper;
  String get monthlyRentLabel => _l.sellMonthlyRentLabel;
  String get totalPlotPriceLabel => _l.sellTotalPlotPriceLabel;
  String get totalLotPriceLabel => _l.sellTotalLotPriceLabel;
  String get totalPropertyPriceLabel => _l.sellTotalPropertyPriceLabel;
  String get totalPriceSegment => _l.sellTotalPriceSegment;
  String pricePerUnitLabel(String unitTitle) =>
      _l.sellPricePerUnitLabel(unitTitle);
  String get plotAreaInlineLabel => _l.sellPlotAreaInlineLabel;
  String get lotQuantityInlineLabel => _l.sellLotQuantityInlineLabel;
  String get unitInlineLabel => _l.sellUnitInlineLabel;
  String useDrawnPlotAreaChip(String centsText) =>
      _l.sellUseDrawnPlotAreaChip(centsText);
  String enterPlotAreaPrompt(String unitPlural) =>
      _l.sellEnterPlotAreaPrompt(unitPlural);
  String get enterLotQtyPrompt => _l.sellEnterLotQtyPrompt;
  String get perUnitRateHeading => _l.sellPerUnitRateHeading;
  String get totalListingPriceHeading => _l.sellTotalListingPriceHeading;
  String get freeGiveawayNote => _l.sellFreeGiveawayNote;
  String get missingZeroWarning => _l.sellMissingZeroWarning;
  String get negotiableLabel => _l.sellNegotiableLabel;
  String get exchangeLabel => _l.sellExchangeLabel;

  // Review step
  String get reviewTitle => _l.sellReviewTitle;
  String get checkPhotos => _l.sellCheckPhotos;
  String get checkCategory => _l.sellCheckCategory;
  String get checkTitle => _l.sellCheckTitle;
  String get checkPrice => _l.sellCheckPrice;
  String get checkArea => _l.sellCheckArea;
  String get checkBoundary => _l.sellCheckBoundary;
  String get offlineSavedHint => _l.sellOfflineSavedHint;
  String get connectToPublish => _l.sellConnectToPublish;

  // Actions
  String get back => _l.sellBack;
  String get next => _l.sellNext;
  String get saveDraft => _l.sellSaveDraft;
  String get publish => _l.sellPublish;
  String get saveChanges => _l.sellSaveChanges;
  String get discardDraft => _l.sellDiscardDraft;
  String get saveAndExit => _l.sellSaveAndExit;
  String get exitConfirmTitle => _l.sellExitConfirmTitle;

  // Celebration
  String get publishedTitle => _l.sellPublishedTitle;
  String get pendingReviewTitle => _l.sellPendingReviewTitle;
  String get done => _l.sellDone;
}
