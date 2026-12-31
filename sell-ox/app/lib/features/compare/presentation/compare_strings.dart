import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/compare/` (`/compare`).
///
/// Backed by `lib/core/l10n/arb_src/compare/app_{en,ml}.arb`.
class CompareStrings {
  const CompareStrings._(this._l);

  factory CompareStrings.of(AppLocalizations l) => CompareStrings._(l);

  final AppLocalizations _l;

  String titleWithCount(int count) => _l.compareTitleWithCount(count);
  String get metricHeader => _l.compareMetricHeader;
  String get diffOnlyLabel => _l.compareDiffOnlyLabel;
  String get crossModeWarning => _l.compareCrossModeWarning;
  String get maxFourToast => _l.compareMaxFourToast;
  String get crossModeToast => _l.compareCrossModeToast;
  String get copyAiPrompt => _l.compareCopyAiPrompt;
  String get promptCopied => _l.comparePromptCopied;
  String get clearTray => _l.compareClearTray;
  String get emptyTitle => _l.compareEmptyTitle;
  String get emptySubtitle => _l.compareEmptySubtitle;
  String get browseListings => _l.compareBrowseListings;
  String get retry => _l.compareRetry;
  String get loadError => _l.compareLoadError;

  String get rowPrice => _l.compareRowPrice;
  String get rowPricePerCent => _l.compareRowPricePerCent;
  String get rowPricePerSqft => _l.compareRowPricePerSqft;
  String get rowPricePerKm => _l.compareRowPricePerKm;
  String get rowDistance => _l.compareRowDistance;
  String get rowCondition => _l.compareRowCondition;
  String get rowLocality => _l.compareRowLocality;
  String get rowSeller => _l.compareRowSeller;
  String get rowVerdict => _l.compareRowVerdict;
  String get bestBadge => _l.compareBestBadge;
  String get soldBadge => _l.compareSoldBadge;
}
