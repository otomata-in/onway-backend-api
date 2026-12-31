import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/seller/` (`/seller/:id`).
///
/// Backed by `lib/core/l10n/arb_src/seller/app_{en,ml}.arb`.
class SellerStrings {
  const SellerStrings._(this._l);

  factory SellerStrings.of(AppLocalizations l) => SellerStrings._(l);

  final AppLocalizations _l;

  String memberSince(String dateLabel) => _l.sellerMemberSince(dateLabel);
  String get activeTab => _l.sellerActiveTab;
  String get soldTab => _l.sellerSoldTab;
  String get soldCountLabel => _l.sellerSoldCountLabel;
  String get ratingLabel => _l.sellerRatingLabel;
  String get reportSeller => _l.sellerReportSeller;
  String get blockSeller => _l.sellerBlockSeller;
  String get unblockSeller => _l.sellerUnblockSeller;
  String get blockedBanner => _l.sellerBlockedBanner;
  String get reportSubmitted => _l.sellerReportSubmitted;
  String get unavailableTitle => _l.sellerUnavailableTitle;
  String get noActiveListings => _l.sellerNoActiveListings;
  String get noSoldListings => _l.sellerNoSoldListings;
  String get loadMore => _l.sellerLoadMore;
  String get retry => _l.sellerRetry;
  String get cancel => _l.sellerCancel;
  String get confirm => _l.sellerConfirm;
  String get blockConfirmBody => _l.sellerBlockConfirmBody;
  String get phoneVerified => _l.sellerPhoneVerified;
  String get emailVerified => _l.sellerEmailVerified;
  String get idVerified => _l.sellerIdVerified;
  String get repliesWhenAvailable => _l.sellerRepliesWhenAvailable;
  String get repliesIn30Min => _l.sellerRepliesIn30Min;
  String get repliesWithin2Hrs => _l.sellerRepliesWithin2Hrs;
  String get repliesWithinDay => _l.sellerRepliesWithinDay;
  String get dealerGstVerified => _l.sellerDealerGstVerified;
  String get reviewsTab => _l.sellerReviewsTab;
  String get reviewsUnavailable => _l.sellerReviewsUnavailable;
  String get noVerifiedDealReviews => _l.sellerNoVerifiedDealReviews;
}
