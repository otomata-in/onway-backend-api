import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

/// Localized helper strings for `features/assistant/` (`/assistant`).
class AssistantStrings {
  const AssistantStrings._(this._l);

  factory AssistantStrings.of(AppLocalizations l) => AssistantStrings._(l);

  final AppLocalizations _l;

  String get appBarTitle => _l.assistantAppBarTitle;
  String get composerHint => _l.assistantComposerHint;
  String get send => _l.assistantSend;
  String get stop => _l.assistantStop;
  String get askAiTitle => _l.assistantAskAiTitle;
  String get askAiSubtitle => _l.assistantAskAiSubtitle;
  String get listingContextPrefix => _l.assistantListingContextPrefix;
  String get clearScope => _l.assistantClearScope;
  String get approvalRequired => _l.assistantApprovalRequired;
  String get approve => _l.assistantApprove;
  String get reject => _l.assistantReject;
  String get approved => _l.assistantApproved;
  String get rejected => _l.assistantRejected;
  String get toolRunning => _l.assistantToolRunning;
  String get toolDone => _l.assistantToolDone;
  String get toolFailed => _l.assistantToolFailed;
  String get viewListing => _l.assistantViewListing;
  String get retry => _l.assistantRetry;
  String get streaming => _l.assistantStreaming;
  String get sendOfferLabel => _l.assistantSendOfferLabel;
  String get askSellerLabel => _l.assistantAskSellerLabel;

  String chipLabel(AssistantPromptChip chip) {
    return switch (chip.labelEn) {
      'Fair deals nearby' => _l.assistantDefaultFairDealsLabel,
      'Compare top options' => _l.assistantDefaultCompareLabel,
      'Draft an offer' => _l.assistantDefaultDraftOfferLabel,
      _ => chip.label(_l.localeName.startsWith('ml')),
    };
  }

  String chipPrompt(AssistantPromptChip chip) {
    return switch (chip.labelEn) {
      'Fair deals nearby' => _l.assistantDefaultFairDealsPrompt,
      'Compare top options' => _l.assistantDefaultComparePrompt,
      'Draft an offer' => _l.assistantDefaultDraftOfferPrompt,
      _ => chip.prompt(_l.localeName.startsWith('ml')),
    };
  }
}
