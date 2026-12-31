import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';
import 'package:sellox/features/settings/presentation/settings_strings.dart';
import 'package:sellox/features/settings/presentation/widgets/send_feedback_sheet.dart';

class _FaqItem {
  const _FaqItem(this.question, this.answer);

  final String question;
  final String answer;
}

List<_FaqItem> _buildFaqItems(AppLocalizations l10n) => <_FaqItem>[
      _FaqItem(l10n.settingsFaq1Q, l10n.settingsFaq1A),
      _FaqItem(l10n.settingsFaq2Q, l10n.settingsFaq2A),
      _FaqItem(l10n.settingsFaq3Q, l10n.settingsFaq3A),
      _FaqItem(l10n.settingsFaq4Q, l10n.settingsFaq4A),
      _FaqItem(l10n.settingsFaq5Q, l10n.settingsFaq5A),
      _FaqItem(l10n.settingsFaq6Q, l10n.settingsFaq6A),
      _FaqItem(l10n.settingsFaq7Q, l10n.settingsFaq7A),
      _FaqItem(l10n.settingsFaq8Q, l10n.settingsFaq8A),
      _FaqItem(l10n.settingsFaq9Q, l10n.settingsFaq9A),
      _FaqItem(
        l10n.settingsFaq10Q,
        l10n.settingsFaq10A(LegalInfoDto.defaults.grievanceEmail),
      ),
    ];

/// Localized Help & FAQ screen (`/settings/help`).
class HelpFaqScreen extends ConsumerWidget {
  const HelpFaqScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final s = SettingsStrings.of(l10n);
    final faqItems = _buildFaqItems(l10n);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(s.helpFaqTitle)),
      body: ListView(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        children: <Widget>[
          Card(
            child: Column(
              children: List<Widget>.generate(faqItems.length, (index) {
                final item = faqItems[index];
                return Column(
                  children: <Widget>[
                    if (index > 0) const Divider(height: 1),
                    ExpansionTile(
                      title: Text(
                        item.question,
                        style: modeTheme.typography.body.copyWith(
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      childrenPadding: const EdgeInsets.fromLTRB(
                        SellOxSpacing.md,
                        0,
                        SellOxSpacing.md,
                        SellOxSpacing.md,
                      ),
                      expandedCrossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          item.answer,
                          style: modeTheme.typography.bodySm,
                        ),
                      ],
                    ),
                  ],
                );
              }),
            ),
          ),
          const SizedBox(height: SellOxSpacing.xl),
          FilledButton.icon(
            onPressed: () => showSendFeedbackSheet(context),
            icon: const Icon(Icons.feedback_outlined),
            label: Text(s.helpFooterButton),
          ),
          const SizedBox(height: SellOxSpacing.md),
          Center(
            child: SelectableText(
              '${s.helpGrievanceLabel}: ${LegalInfoDto.defaults.grievanceEmail}',
              style: modeTheme.typography.mono.copyWith(
                fontSize: 12,
                color: modeTheme.inkMuted,
              ),
              textAlign: TextAlign.center,
            ),
          ),
          const SizedBox(height: SellOxSpacing.lg),
        ],
      ),
    );
  }
}
