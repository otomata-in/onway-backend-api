import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Canonical low-risk agent action kinds allowed under `ALLOW_LOW_RISK`
/// (`packages/contracts/src/dto/p3Modes.ts`, `P3-APP-03`).
const List<String> kLowRiskAgentActionKinds = <String>[
  'RENEW_LISTING',
  'ASK_QUESTION',
];

/// Per-client MCP approval rule (`ALWAYS_ASK` | `ALLOW_LOW_RISK` | `NEVER_ALLOW`,
/// `packages/contracts/src/dto/p3Modes.ts`, `P3-APP-03`).
enum McpClientApprovalRule {
  alwaysAsk('ALWAYS_ASK'),
  allowLowRisk('ALLOW_LOW_RISK'),
  neverAllow('NEVER_ALLOW');

  const McpClientApprovalRule(this.wireValue);

  final String wireValue;

  IconData get icon => switch (this) {
        McpClientApprovalRule.alwaysAsk => Icons.verified_user_outlined,
        McpClientApprovalRule.allowLowRisk => Icons.bolt_rounded,
        McpClientApprovalRule.neverAllow => Icons.block_rounded,
      };

  String titleFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      McpClientApprovalRule.alwaysAsk =>
        isMl ? 'എപ്പോഴും ചോദിക്കുക (ALWAYS_ASK)' : 'Always ask (ALWAYS_ASK)',
      McpClientApprovalRule.allowLowRisk => isMl
          ? 'കുറഞ്ഞ റിസ്ക് അനുവദിക്കുക (ALLOW_LOW_RISK)'
          : 'Allow low-risk actions (ALLOW_LOW_RISK)',
      McpClientApprovalRule.neverAllow => isMl
          ? 'ഒരിക്കലും അനുവദിക്കരുത് (NEVER_ALLOW)'
          : 'Never allow writes (NEVER_ALLOW)',
    };
  }

  String descriptionFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      McpClientApprovalRule.alwaysAsk => isMl
          ? 'എല്ലാ AI റൈറ്റ് ആക്ഷനുകൾക്കും നിങ്ങളുടെ HITL അനുമതി ആവശ്യമാണ്.'
          : 'Every write tool call creates a pending HITL proposal for your review.',
      McpClientApprovalRule.allowLowRisk => isMl
          ? 'RENEW_LISTING, ASK_QUESTION എന്നിവ മാത്രം സ്വയം പ്രവർത്തിക്കും; ബാക്കിയുള്ളവയ്ക്ക് അനുമതി വേണം.'
          : 'Auto-approves RENEW_LISTING & ASK_QUESTION; high-impact writes still require approval.',
      McpClientApprovalRule.neverAllow => isMl
          ? 'ഈ MCP ക്ലയന്റിൽ നിന്നുള്ള എല്ലാ റൈറ്റ് ടൂളുകളും ഉടൻ തടയും.'
          : 'Blocks all write/mutation tool calls from this MCP client (read-only access).',
    };
  }
}

/// Per-client MCP approval policy selector (`ALWAYS_ASK` | `ALLOW_LOW_RISK` | `NEVER_ALLOW`)
/// with prominent `NEVER_ALLOW` block warning note (`P3-APP-03`).
class SxMcpApprovalPolicySelector extends StatelessWidget {
  const SxMcpApprovalPolicySelector({
    super.key,
    required this.clientId,
    required this.clientName,
    required this.selectedRule,
    required this.onRuleChanged,
    this.isSaving = false,
    this.locale,
  });

  final String clientId;
  final String clientName;
  final McpClientApprovalRule selectedRule;
  final ValueChanged<McpClientApprovalRule> onRuleChanged;
  final bool isSaving;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );

    return Semantics(
      container: true,
      label: isMl
          ? '$clientName MCP അനുമതി നയം'
          : 'MCP approval policy for $clientName',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.lg),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              children: <Widget>[
                Icon(Icons.policy_outlined, size: 20, color: ext.primary),
                const SizedBox(width: SxSpacing.xs),
                Expanded(
                  child: Text(
                    isMl
                        ? '$clientName — MCP അനുമതി നയം'
                        : '$clientName — MCP approval policy',
                    style: type.title,
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
            const SizedBox(height: SxSpacing.sm),
            for (final rule in McpClientApprovalRule.values) ...<Widget>[
              const SizedBox(height: SxSpacing.xs),
              _McpRuleOptionTile(
                rule: rule,
                selected: rule == selectedRule,
                enabled: !isSaving,
                locale: activeLocale,
                ext: ext,
                type: type,
                isDark: isDark,
                onTap: () => onRuleChanged(rule),
              ),
            ],
            if (selectedRule == McpClientApprovalRule.neverAllow) ...<Widget>[
              const SizedBox(height: SxSpacing.md),
              Container(
                key: const ValueKey<String>('mcp_policy_never_allow_warning'),
                padding: const EdgeInsets.all(SxSpacing.md),
                decoration: BoxDecoration(
                  color: isDark
                      ? SxColors.cautionAmberSoftDark
                      : SxColors.cautionAmberSoftLight,
                  borderRadius: BorderRadius.circular(SxRadius.sm),
                  border: Border.all(
                    color: SxColors.cautionAmber.withValues(alpha: 0.6),
                  ),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Icon(
                      Icons.warning_amber_rounded,
                      size: 18,
                      color: isDark
                          ? SxColors.cautionAmberTextDark
                          : SxColors.cautionAmberTextLight,
                    ),
                    const SizedBox(width: SxSpacing.sm),
                    Expanded(
                      child: Text(
                        isMl
                            ? 'മുന്നറിയിപ്പ് (NEVER_ALLOW): ഈ ക്ലയന്റിൽ നിന്നുള്ള എല്ലാ റൈറ്റ് / മാറ്റ അഭ്യർത്ഥനകളും HITL ക്യൂവിലേക്ക് പോകാതെ ഉടനടി നിരസിക്കപ്പെടും.'
                            : 'Warning (NEVER_ALLOW): All write and mutation tool calls from $clientName will be rejected immediately without queuing HITL proposals.',
                        style: type.bodySm.copyWith(
                          color: isDark
                              ? SxColors.cautionAmberTextDark
                              : SxColors.cautionAmberTextLight,
                        ),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _McpRuleOptionTile extends StatelessWidget {
  const _McpRuleOptionTile({
    required this.rule,
    required this.selected,
    required this.enabled,
    required this.locale,
    required this.ext,
    required this.type,
    required this.isDark,
    required this.onTap,
  });

  final McpClientApprovalRule rule;
  final bool selected;
  final bool enabled;
  final Locale locale;
  final SellOxModeThemeExtension ext;
  final SellOxTypography type;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isNever = rule == McpClientApprovalRule.neverAllow;
    final activeColor = isNever
        ? (isDark ? SxColors.cautionAmberTextDark : SxColors.cautionAmber)
        : ext.primary;

    return InkWell(
      key: ValueKey<String>('mcp_policy_rule_${rule.wireValue}'),
      onTap: enabled ? onTap : null,
      borderRadius: BorderRadius.circular(SxRadius.md),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: SxSpacing.touchMin),
        child: Container(
          padding: const EdgeInsets.all(SxSpacing.md),
          decoration: BoxDecoration(
            color: selected ? ext.surfaceElevated : ext.surface,
            borderRadius: BorderRadius.circular(SxRadius.md),
            border: Border.all(
              color: selected ? activeColor : ext.borderSubtle,
              width: selected ? 2 : 1,
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Icon(
                selected
                    ? Icons.radio_button_checked_rounded
                    : Icons.radio_button_off_rounded,
                color: selected ? activeColor : ext.inkMuted,
              ),
              const SizedBox(width: SxSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      rule.titleFor(locale),
                      style: type.title,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      rule.descriptionFor(locale),
                      style: type.bodySm,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
