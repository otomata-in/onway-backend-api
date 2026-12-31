import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Localized helper strings for `features/ai_connect/` (`/me/ai`).
class AiConnectStrings {
  const AiConnectStrings._(this._l);

  factory AiConnectStrings.of(AppLocalizations l) => AiConnectStrings._(l);

  final AppLocalizations _l;

  String get appBarTitle => _l.aiConnectAppBarTitle;
  String get heroHeadline => _l.aiConnectHeroHeadline;
  String get heroSubhead => _l.aiConnectHeroSubhead;
  String get tryAskingTitle => _l.aiConnectTryAskingTitle;
  String get copiedToast => _l.aiConnectCopiedToast;
  String get serverOnline => _l.aiConnectServerOnline;
  String get serverOffline => _l.aiConnectServerOffline;
  String get copyUrl => _l.aiConnectCopyUrl;
  String dailyCalls(int used, int limit, bool isPro) {
    final tier = isPro ? 'Pro' : 'Free';
    return _l.aiConnectDailyCalls(used, limit, tier);
  }

  String get resetsAtIst => _l.aiConnectResetsAtIst;
  String get showOnceTitle => _l.aiConnectShowOnceTitle;
  String get showOnceBody => _l.aiConnectShowOnceBody;
  String get copyToken => _l.aiConnectCopyToken;
  String get dismiss => _l.aiConnectDismiss;
  String get configSnippetsTitle => _l.aiConnectConfigSnippetsTitle;
  String get copyConfig => _l.aiConnectCopyConfig;
  String get patSectionTitle => _l.aiConnectPatSectionTitle;
  String get generatePat => _l.aiConnectGeneratePat;
  String get noTokensYet => _l.aiConnectNoTokensYet;
  String get revoke => _l.aiConnectRevoke;
  String get revokeAllTitle => _l.aiConnectRevokeAllTitle;
  String get revokeAllSubtitle => _l.aiConnectRevokeAllSubtitle;
  String get revokeAllConfirmTitle => _l.aiConnectRevokeAllConfirmTitle;
  String get revokeAllConfirmBody => _l.aiConnectRevokeAllConfirmBody;
  String get cancel => _l.aiConnectCancel;
  String get confirm => _l.aiConnectConfirm;
  String get auditTitle => _l.aiConnectAuditTitle;
  String get auditEmpty => _l.aiConnectAuditEmpty;
  String get loadMore => _l.aiConnectLoadMore;
  String get createPatTitle => _l.aiConnectCreatePatTitle;
  String get tokenLabel => _l.aiConnectTokenLabel;
  String get tokenLabelHint => _l.aiConnectTokenLabelHint;
  String get scopesLabel => _l.aiConnectScopesLabel;
  String get phase2Badge => _l.aiConnectPhase2Badge;
  String get expiryLabel => _l.aiConnectExpiryLabel;
  String daysLabel(int days) => _l.aiConnectDaysLabel(days);
  String get allTools => _l.aiConnectAllTools;
  String get neverUsed => _l.aiConnectNeverUsed;
  String get refresh => _l.aiConnectRefresh;
  String get connectedOauthTitle => _l.aiConnectConnectedOauthTitle;
  String get oauthEmpty => _l.aiConnectOauthEmpty;
  String get oauthDisconnect => _l.aiConnectOauthDisconnect;
  String get oauthWriteNotice => _l.aiConnectOauthWriteNotice;

  String scopeLabel(String scopeKey, {required String fallback}) {
    return switch (scopeKey) {
      'listings:read' => _l.aiConnectScopeListingsReadLabel,
      'market:read' => _l.aiConnectScopeMarketReadLabel,
      'account:read' => _l.aiConnectScopeAccountReadLabel,
      'listings:write' => _l.aiConnectScopeListingsWriteLabel,
      'alerts:write' => _l.aiConnectScopeAlertsWriteLabel,
      'offers:write' => _l.aiConnectScopeOffersWriteLabel,
      _ => fallback,
    };
  }

  String scopeDescription(String scopeKey, {required String fallback}) {
    return switch (scopeKey) {
      'listings:read' => _l.aiConnectScopeListingsReadDesc,
      'market:read' => _l.aiConnectScopeMarketReadDesc,
      'account:read' => _l.aiConnectScopeAccountReadDesc,
      'listings:write' => _l.aiConnectScopeListingsWriteDesc,
      'alerts:write' => _l.aiConnectScopeAlertsWriteDesc,
      'offers:write' => _l.aiConnectScopeOffersWriteDesc,
      _ => fallback,
    };
  }

  String starterTitle(int index, {required String fallback}) {
    return switch (index) {
      0 => _l.aiConnectStarterPlotsTitle,
      1 => _l.aiConnectStarterScooterTitle,
      2 => _l.aiConnectStarterLaptopTitle,
      _ => fallback,
    };
  }

  String starterPrompt(int index, {required String fallback}) {
    return switch (index) {
      0 => _l.aiConnectStarterPlotsPrompt,
      1 => _l.aiConnectStarterScooterPrompt,
      2 => _l.aiConnectStarterLaptopPrompt,
      _ => fallback,
    };
  }

  String ruleTitle(String wireValue) {
    return switch (wireValue) {
      'ALWAYS_ASK' => _l.aiConnectRuleAlwaysAskTitle,
      'ALLOW_LOW_RISK' => _l.aiConnectRuleAllowLowRiskTitle,
      'NEVER_ALLOW' => _l.aiConnectRuleNeverAllowTitle,
      _ => wireValue,
    };
  }

  String ruleDescription(String wireValue) {
    return switch (wireValue) {
      'ALWAYS_ASK' => _l.aiConnectRuleAlwaysAskDesc,
      'ALLOW_LOW_RISK' => _l.aiConnectRuleAllowLowRiskDesc,
      'NEVER_ALLOW' => _l.aiConnectRuleNeverAllowDesc,
      _ => wireValue,
    };
  }

  String policySemanticLabel(String clientName) =>
      _l.aiConnectPolicySemanticLabel(clientName);
  String policyHeader(String clientName) => _l.aiConnectPolicyHeader(clientName);
  String policyNeverAllowWarning(String clientName) =>
      _l.aiConnectPolicyNeverAllowWarning(clientName);
}
