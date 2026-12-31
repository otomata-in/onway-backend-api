import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';
import 'package:sellox/features/settings/presentation/settings_strings.dart';
import 'package:sellox/features/settings/presentation/widgets/send_feedback_sheet.dart';

class _FaqItem {
  const _FaqItem({
    required this.questionEn,
    required this.answerEn,
    required this.questionMl,
    required this.answerMl,
  });

  final String questionEn;
  final String answerEn;
  final String questionMl;
  final String answerMl;
}

final List<_FaqItem> _faqItems = <_FaqItem>[
  const _FaqItem(
    questionEn: '1. How do map pins and privacy offset work?',
    answerEn:
        'By default, listings use an approximate location offset (250–600m) so your exact home address stays private. You can adjust this default in Settings → Privacy & Safety or per listing.',
    questionMl:
        '1. മാപ്പ് പിന്നുകളും സ്വകാര്യത ഓഫ്‌സെറ്റും എങ്ങനെയാണ് പ്രവർത്തിക്കുന്നത്?',
    answerMl:
        'നിങ്ങളുടെ കൃത്യമായ വിലാസം രഹസ്യമായി സൂക്ഷിക്കാൻ ഡിഫോൾട്ടായി ഏകദേശ ലൊക്കേഷൻ (250–600m ഓഫ്‌സെറ്റ്) ഉപയോഗിക്കുന്നു. ക്രമീകരണങ്ങൾ → സ്വകാര്യതയും സുരക്ഷയും എന്നതിലോ ഓരോ പരസ്യത്തിലോ ഇത് മാറ്റാം.',
  ),
  const _FaqItem(
    questionEn: '2. How do I post an ad with AI photo draft?',
    answerEn:
        'Tap the Sell tab, take or upload photos of your item, and tap AI Draft. Sell-Ox suggests a title, category, description, and price estimate which you can review before publishing.',
    questionMl:
        '2. AI ഫോട്ടോ ഡ്രാഫ്റ്റ് ഉപയോഗിച്ച് പരസ്യം എങ്ങനെ പോസ്റ്റ് ചെയ്യാം?',
    answerMl:
        'Sell ടാബിൽ അമർത്തി ഫോട്ടോകൾ ചേർത്ത ശേഷം AI Draft തിരഞ്ഞെടുക്കുക. Sell-Ox തലക്കെട്ട്, വിഭാഗം, വിവരണം, ഏകദേശ വില എന്നിവ നിർദ്ദേശിക്കും; പ്രസിദ്ധീകരിക്കുന്നതിന് മുമ്പ് നിങ്ങൾക്ക് അവ മാറ്റാം.',
  ),
  const _FaqItem(
    questionEn: '3. How do I chat, make an offer, or schedule a SafeMeetSpot visit?',
    answerEn:
        'Open any listing and tap Chat. Inside the conversation you can send a structured price offer or schedule a visit at a nearby SafeMeetSpot public landmark.',
    questionMl:
        '3. ചാറ്റ് ചെയ്യാനും ഓഫർ നൽകാനും SafeMeetSpot സന്ദർശനം നിശ്ചയിക്കാനും എങ്ങനെ?',
    answerMl:
        'ഏത് പരസ്യവും തുറന്ന് Chat അമർത്തുക. ചാറ്റിനുള്ളിൽ നിന്ന് വില ഓഫർ അയക്കാനും അടുത്തുള്ള SafeMeetSpot പൊതുസ്ഥലത്ത് സന്ദർശനം നിശ്ചയിക്കാനും കഴിയും.',
  ),
  const _FaqItem(
    questionEn: '4. How do I verify my account (Phone / DigiLocker / Dealer)?',
    answerEn:
        'Go to Me → Verification. Phone verification is required before posting ads. You can optionally verify your identity via DigiLocker or submit documents for a Dealer badge.',
    questionMl:
        '4. അക്കൗണ്ട് എങ്ങനെ വെരിഫൈ ചെയ്യാം (ഫോൺ / DigiLocker / ഡീലർ)?',
    answerMl:
        'Me → Verification എന്നതിൽ പോകുക. പരസ്യം ഇടാൻ ഫോൺ വെരിഫിക്കേഷൻ നിർബന്ധമാണ്. വേണമെങ്കിൽ DigiLocker വഴിയോ ഡീലർ രേഖകൾ സമർപ്പിച്ചോ വെരിഫൈ ചെയ്യാം.',
  ),
  const _FaqItem(
    questionEn: '5. How do I report or block a user or listing?',
    answerEn:
        'Open the listing or chat thread menu (⋮) and choose Report or Block. You can view and unblock users anytime in Settings → Privacy & Safety → Blocked Users.',
    questionMl:
        '5. ഒരു ഉപയോക്താവിനെയോ പരസ്യത്തെയോ എങ്ങനെ റിപ്പോർട്ട് അല്ലെങ്കിൽ ബ്ലോക്ക് ചെയ്യാം?',
    answerMl:
        'പരസ്യത്തിന്റെയോ ചാറ്റിന്റെയോ മെനു (⋮) തുറന്ന് Report അല്ലെങ്കിൽ Block തിരഞ്ഞെടുക്കുക. ക്രമീകരണങ്ങൾ → ബ്ലോക്ക് ചെയ്ത ഉപയോക്താക്കൾ എന്നതിൽ നിന്ന് എപ്പോൾ വേണമെങ്കിലും അൺബ്ലോക്ക് ചെയ്യാം.',
  ),
  const _FaqItem(
    questionEn: '6. How do I boost a listing with referral credits?',
    answerEn:
        'Share your invite code from Me → Refer & Free Boosts. When friends join and verify, you earn credits redeemable to boost your listings for higher map and feed visibility.',
    questionMl:
        '6. റഫറൽ ക്രെഡിറ്റുകൾ ഉപയോഗിച്ച് പരസ്യം എങ്ങനെ ബൂസ്റ്റ് ചെയ്യാം?',
    answerMl:
        'Me → Refer & Free Boosts എന്നതിൽ നിന്ന് നിങ്ങളുടെ റഫറൽ കോഡ് പങ്കിടുക. സുഹൃത്തുക്കൾ ചേർന്ന് വെരിഫൈ ചെയ്യുമ്പോൾ ലഭിക്കുന്ന ക്രെഡിറ്റുകൾ ഉപയോഗിച്ച് പരസ്യം ബൂസ്റ്റ് ചെയ്യാം.',
  ),
  const _FaqItem(
    questionEn: '7. How do I export or delete my account and data?',
    answerEn:
        'Visit Settings → Your Data & Account. You can request a DPDP data export or permanently delete your account by typing DELETE (available once no active deals remain).',
    questionMl:
        '7. അക്കൗണ്ടും ഡാറ്റയും എങ്ങനെ എക്സ്പോർട്ട് അല്ലെങ്കിൽ ഇല്ലാതാക്കാം?',
    answerMl:
        'ക്രമീകരണങ്ങൾ → നിങ്ങളുടെ ഡാറ്റയും അക്കൗണ്ടും എന്നതിൽ പോകുക. അവിടെ നിന്ന് ഡാറ്റ എക്സ്പോർട്ട് അഭ്യർത്ഥിക്കാനോ DELETE എന്ന് ടൈപ്പ് ചെയ്ത് അക്കൗണ്ട് സ്ഥിരമായി ഇല്ലാതാക്കാനോ കഴിയും.',
  ),
  const _FaqItem(
    questionEn: '8. How do I switch the app language?',
    answerEn:
        'Open Settings → Language & Region to toggle instantly between English and Malayalam, or tap More languages to pick from additional Indian languages.',
    questionMl: '8. ആപ്പിന്റെ ഭാഷ എങ്ങനെ മാറ്റാം?',
    answerMl:
        'ക്രമീകരണങ്ങൾ → ഭാഷയും പ്രദേശവും എന്നതിൽ ഇംഗ്ലീഷും മലയാളവും തമ്മിൽ മാറ്റാം, അല്ലെങ്കിൽ കൂടുതൽ ഭാഷകൾ തിരഞ്ഞെടുക്കാം.',
  ),
  const _FaqItem(
    questionEn: '9. What features are available for brokers and dealers?',
    answerEn:
        'Verified dealers get higher active listing quotas, batch draft uploads from My Listings, a Dealer badge on their profile, and structured inventory management tools.',
    questionMl: '9. ബ്രോക്കർമാർക്കും ഡീലർമാർക്കും ലഭ്യമായ സവിശേഷതകൾ എന്തെല്ലാം?',
    answerMl:
        'വെരിഫൈഡ് ഡീലർമാർക്ക് കൂടുതൽ സജീവ പരസ്യ പരിധി, ബാച്ച് ഡ്രാഫ്റ്റ് അപ്‌ലോഡ്, ഡീലർ ബാഡ്ജ്, ഇൻവെന്ററി മാനേജ്മെന്റ് എന്നിവ ലഭിക്കും.',
  ),
  _FaqItem(
    questionEn: '10. How do I contact the Grievance Officer?',
    answerEn:
        'Under IT Rules 2021, you can email our Grievance Officer directly at ${LegalInfoDto.defaults.grievanceEmail}. We acknowledge within 24 hours and resolve within 15 days.',
    questionMl: '10. ഗ്രീവൻസ് ഓഫീസറെ എങ്ങനെ ബന്ധപ്പെടാം?',
    answerMl:
        'IT Rules 2021 പ്രകാരം നിങ്ങൾക്ക് ${LegalInfoDto.defaults.grievanceEmail} എന്ന ഇമെയിലിൽ ഗ്രീവൻസ് ഓഫീസറെ ബന്ധപ്പെടാം. 24 മണിക്കൂറിനുള്ളിൽ മറുപടിയും 15 ദിവസത്തിനുള്ളിൽ പരിഹാരവും ലഭിക്കും.',
  ),
];

/// Bilingual Help & FAQ screen (`/settings/help`).
class HelpFaqScreen extends ConsumerWidget {
  const HelpFaqScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isMl = ref.watch(localeProvider).languageCode == 'ml';
    final s = SettingsStrings.of(isMl);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return Scaffold(
      appBar: AppBar(title: Text(s.helpFaqTitle)),
      body: ListView(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        children: <Widget>[
          Card(
            child: Column(
              children: List<Widget>.generate(_faqItems.length, (index) {
                final item = _faqItems[index];
                return Column(
                  children: <Widget>[
                    if (index > 0) const Divider(height: 1),
                    ExpansionTile(
                      title: Text(
                        isMl ? item.questionMl : item.questionEn,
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
                          isMl ? item.answerMl : item.answerEn,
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
