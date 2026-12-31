import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';
import 'package:sellox/core/review/review_prompt_service.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/storage/prefs_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/me/application/me_controller.dart';
import 'package:sellox/features/settings/application/settings_controller.dart';
import 'package:sellox/features/settings/domain/settings_models.dart';
import 'package:sellox/features/settings/presentation/settings_strings.dart';
import 'package:sellox/features/settings/presentation/widgets/byo_ai_settings_section.dart';
import 'package:sellox/features/settings/presentation/widgets/language_picker_sheet.dart';
import 'package:sellox/features/settings/presentation/widgets/send_feedback_sheet.dart';
import 'package:sellox/features/settings/presentation/widgets/settings_p2_widgets.dart';
import 'package:share_plus/share_plus.dart';

/// Settings screen (`/me/settings`, `09 §11`).
class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  static const Key langEnButtonKey = ValueKey<String>('settings_lang_en');
  static const Key langMlButtonKey = ValueKey<String>('settings_lang_ml');
  static const Key deleteAccountTileKey =
      ValueKey<String>('settings_delete_account_tile');
  static const Key exportDataTileKey =
      ValueKey<String>('settings_export_data_tile');

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  String _appVersionLabel = '';

  @override
  void initState() {
    super.initState();
    Future<void>.microtask(() {
      if (mounted) {
        unawaited(
          ref.read(settingsControllerProvider.notifier).loadLegalInfo(),
        );
        unawaited(_loadPackageInfo());
      }
    });
  }

  Future<void> _loadPackageInfo() async {
    try {
      final info = await PackageInfo.fromPlatform();
      if (!mounted) return;
      setState(() {
        _appVersionLabel = 'v${info.version} (${info.buildNumber})';
      });
    } on Object {
      // Leave blank if platform info is unavailable (e.g. widget test).
    }
  }

  Future<void> _openShareAppSheet(SettingsStrings s, bool isAuthenticated) async {
    String? referralCode;
    if (isAuthenticated) {
      referralCode = ref.read(meReferralsProvider).valueOrNull?.referralCode;
    }
    final cleanCode = referralCode?.trim() ?? '';
    final link = cleanCode.isNotEmpty
        ? 'https://onwaymarket.in/invite/$cleanCode'
        : kSellOxPlayStoreUrl;
    final controller = TextEditingController(
      text: s.shareMessageTemplate(link),
    );
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) {
        final modeTheme = SellOxModeThemeExtension.of(ctx);
        return Padding(
          padding: EdgeInsets.only(
            left: SellOxSpacing.lg,
            right: SellOxSpacing.lg,
            top: SellOxSpacing.lg,
            bottom: MediaQuery.of(ctx).viewInsets.bottom + SellOxSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(s.shareSheetTitle, style: modeTheme.typography.h2),
              const SizedBox(height: SellOxSpacing.md),
              TextField(
                controller: controller,
                maxLines: 4,
                minLines: 3,
                decoration: const InputDecoration(
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton.icon(
                onPressed: () async {
                  final text = controller.text.trim();
                  if (text.isEmpty) return;
                  Navigator.of(ctx).pop();
                  await Share.share(text);
                },
                icon: const Icon(Icons.share_rounded),
                label: Text(s.shareButtonLabel),
              ),
            ],
          ),
        );
      },
    );
    controller.dispose();
  }

  Future<void> _openBlockedUsersSheet(SettingsStrings s) async {
    unawaited(
      ref.read(settingsControllerProvider.notifier).loadBlockedUsers(),
    );
    await showModalBottomSheet<void>(
      context: context,
      builder: (_) => _BlockedUsersSheet(strings: s),
    );
  }

  Future<void> _openLegalSheet(SettingsStrings s, LegalInfoDto legal) async {
    await showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      builder: (ctx) {
        final modeTheme = SellOxModeThemeExtension.of(ctx);
        return Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Text(s.prohibitedTitle, style: modeTheme.typography.h2),
                const SizedBox(height: SellOxSpacing.sm),
                Text(
                  s.isMalayalam
                      ? legal.prohibitedSummaryMl
                      : legal.prohibitedSummaryEn,
                  style: modeTheme.typography.body,
                ),
                const Divider(height: SellOxSpacing.xl),
                Text(s.grievanceTitle, style: modeTheme.typography.title),
                const SizedBox(height: SellOxSpacing.xs),
                Text(legal.grievanceOfficerName),
                SelectableText(
                  legal.grievanceEmail,
                  style: modeTheme.typography.mono.copyWith(fontSize: 13),
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Text(s.isMalayalam ? legal.ackSlaMl : legal.ackSlaEn),
                Text(
                  s.isMalayalam
                      ? legal.resolutionSlaMl
                      : legal.resolutionSlaEn,
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Future<void> _openLogoutDialog(SettingsStrings s) async {
    var allDevices = false;
    final confirmed = await showDialog<bool>(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setStateDialog) => AlertDialog(
          title: Text(s.logoutTitle),
          content: CheckboxListTile(
            value: allDevices,
            onChanged: (v) => setStateDialog(() => allDevices = v == true),
            title: Text(s.logoutAllDevices),
            contentPadding: EdgeInsets.zero,
            controlAffinity: ListTileControlAffinity.leading,
          ),
          actions: <Widget>[
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(false),
              child: Text(s.cancel),
            ),
            FilledButton(
              onPressed: () => Navigator.of(ctx).pop(true),
              child: Text(s.logoutTitle),
            ),
          ],
        ),
      ),
    );
    if (confirmed == true && mounted) {
      await ref
          .read(settingsControllerProvider.notifier)
          .logout(allDevices: allDevices);
      if (mounted) {
        context.go(RoutePaths.explore);
      }
    }
  }

  Future<void> _openDeleteAccountSheet(SettingsStrings s) async {
    final deleted = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _DeleteAccountSheet(strings: s),
    );
    if (deleted == true && mounted) {
      context.go(RoutePaths.explore);
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final s = SettingsStrings.of(AppLocalizations.of(context));
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isAuthenticated = ref.watch(isAuthenticatedProvider);

    final themePref = ref.watch(themePreferenceProvider);
    final nightMapPref = ref.watch(nightMapPreferenceProvider);
    final lowData = ref.watch(lowDataModeProvider);
    final quietHours = ref.watch(quietHoursConfigProvider);
    final state = ref.watch(settingsControllerProvider);

    return Scaffold(
      appBar: AppBar(title: Text(s.appBarTitle)),
      body: ListView(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        children: <Widget>[
          if (state.errorMessage != null) ...<Widget>[
            Container(
              padding: const EdgeInsets.all(SellOxSpacing.md),
              decoration: BoxDecoration(
                color: isDark
                    ? SellOxColors.dangerRedSoftDark
                    : SellOxColors.dangerRedSoftLight,
                borderRadius: BorderRadius.circular(SellOxRadius.md),
              ),
              child: Text(
                state.errorMessage!,
                style: TextStyle(
                  color: isDark
                      ? SellOxColors.dangerRedTextDark
                      : SellOxColors.dangerRedTextLight,
                ),
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
          ],

          // 1. Language & Region
          Text(s.sectionLanguage, style: modeTheme.typography.title),
          const SizedBox(height: SellOxSpacing.sm),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(SellOxSpacing.md),
              child: Wrap(
                spacing: SellOxSpacing.sm,
                children: <Widget>[
                  ChoiceChip(
                    key: SettingsScreen.langEnButtonKey,
                    label: const Text('English (en)'),
                    selected: locale.languageCode == 'en',
                    onSelected: (_) => ref
                        .read(settingsControllerProvider.notifier)
                        .switchLanguage('en'),
                  ),
                  ChoiceChip(
                    key: SettingsScreen.langMlButtonKey,
                    label: const Text('മലയാളം (ml)'),
                    selected: s.isMalayalam,
                    onSelected: (_) => ref
                        .read(settingsControllerProvider.notifier)
                        .switchLanguage('ml'),
                  ),
                  ActionChip(
                    key: const ValueKey<String>('settings_more_languages'),
                    avatar: const Icon(Icons.translate_rounded, size: 18),
                    label: Text(
                      (!const <String>{'en', 'ml'}.contains(locale.languageCode))
                          ? (SellOxLanguages.byCode(locale.languageCode)?.nativeName ?? 'More')
                          : s.moreLanguages,
                    ),
                    onPressed: () => showLanguagePickerSheet(context),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: SellOxSpacing.lg),

          // 1b. Bring-Your-Own-AI (Optional)
          const ByoAiSettingsSection(),
          const SizedBox(height: SellOxSpacing.lg),

          // 2. Appearance & Data
          Text(s.sectionAppearance, style: modeTheme.typography.title),
          const SizedBox(height: SellOxSpacing.sm),
          Card(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Padding(
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(s.themeTitle, style: modeTheme.typography.badge),
                      const SizedBox(height: SellOxSpacing.xs),
                      Wrap(
                        spacing: SellOxSpacing.sm,
                        children: <Widget>[
                          ChoiceChip(
                            label: Text(s.themeSystem),
                            selected: themePref == AppThemePreference.system,
                            onSelected: (_) => ref
                                .read(themePreferenceProvider.notifier)
                                .state = AppThemePreference.system,
                          ),
                          ChoiceChip(
                            label: Text(s.themeLight),
                            selected: themePref == AppThemePreference.light,
                            onSelected: (_) => ref
                                .read(themePreferenceProvider.notifier)
                                .state = AppThemePreference.light,
                          ),
                          ChoiceChip(
                            label: Text(s.themeDark),
                            selected: themePref == AppThemePreference.dark,
                            onSelected: (_) => ref
                                .read(themePreferenceProvider.notifier)
                                .state = AppThemePreference.dark,
                          ),
                        ],
                      ),
                      const SizedBox(height: SellOxSpacing.md),
                      Text(s.nightMapTitle, style: modeTheme.typography.badge),
                      const SizedBox(height: SellOxSpacing.xs),
                      Wrap(
                        spacing: SellOxSpacing.sm,
                        runSpacing: SellOxSpacing.xs,
                        children: <Widget>[
                          ChoiceChip(
                            label: Text(s.nightMapAuto),
                            selected:
                                nightMapPref == NightMapPreference.autoIst,
                            onSelected: (_) => ref
                                .read(nightMapPreferenceProvider.notifier)
                                .state = NightMapPreference.autoIst,
                          ),
                          ChoiceChip(
                            label: Text(s.nightMapDark),
                            selected:
                                nightMapPref == NightMapPreference.alwaysDark,
                            onSelected: (_) => ref
                                .read(nightMapPreferenceProvider.notifier)
                                .state = NightMapPreference.alwaysDark,
                          ),
                          ChoiceChip(
                            label: Text(s.nightMapMatch),
                            selected:
                                nightMapPref == NightMapPreference.matchApp,
                            onSelected: (_) => ref
                                .read(nightMapPreferenceProvider.notifier)
                                .state = NightMapPreference.matchApp,
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: SellOxSpacing.sm),
          LowDataModeToggleTile(
            value: lowData,
            locale: locale,
            onChanged: (v) =>
                ref.read(lowDataModeProvider.notifier).state = v,
          ),
          const SizedBox(height: SellOxSpacing.lg),

          // 3. Privacy & Safety (Auth only)
          if (isAuthenticated) ...<Widget>[
            Text(s.sectionPrivacy, style: modeTheme.typography.title),
            const SizedBox(height: SellOxSpacing.sm),
            Card(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsets.all(SellOxSpacing.md),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Text(
                          s.locationPrecisionTitle,
                          style: modeTheme.typography.badge,
                        ),
                        const SizedBox(height: SellOxSpacing.xs),
                        Wrap(
                          spacing: SellOxSpacing.sm,
                          runSpacing: SellOxSpacing.xs,
                          children: <Widget>[
                            ChoiceChip(
                              label: Text(s.precisionApprox),
                              selected: state.defaultLocationPrecision ==
                                  DefaultLocationPrecision.approximate,
                              onSelected: (_) => ref
                                  .read(settingsControllerProvider.notifier)
                                  .updateLocationPrecision(
                                    DefaultLocationPrecision.approximate,
                                  ),
                            ),
                            ChoiceChip(
                              label: Text(s.precisionExact),
                              selected: state.defaultLocationPrecision ==
                                  DefaultLocationPrecision.exact,
                              onSelected: (_) => ref
                                  .read(settingsControllerProvider.notifier)
                                  .updateLocationPrecision(
                                    DefaultLocationPrecision.exact,
                                  ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                  const Divider(height: 1),
                  SwitchListTile(
                    value: state.showPhoneOnApproved,
                    onChanged: (v) => ref
                        .read(settingsControllerProvider.notifier)
                        .updateShowPhoneOnApproved(v),
                    title: Text(s.showPhoneTitle),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.block_rounded),
                    title: Text(s.blockedUsersTitle),
                    trailing: const Icon(Icons.chevron_right_rounded),
                    onTap: () => _openBlockedUsersSheet(s),
                  ),
                ],
              ),
            ),
            const SizedBox(height: SellOxSpacing.lg),

            // 4. Notifications & Quiet Hours
            Text(s.sectionNotifications, style: modeTheme.typography.title),
            const SizedBox(height: SellOxSpacing.sm),
            Card(
              child: Column(
                children: <Widget>[
                  SwitchListTile(
                    value: state.notifications.newMatch,
                    title: Text(s.notifNewMatch),
                    onChanged: (v) => ref
                        .read(settingsControllerProvider.notifier)
                        .updateNotifications(
                          state.notifications.copyWith(newMatch: v),
                        ),
                  ),
                  SwitchListTile(
                    value: state.notifications.priceDrop,
                    title: Text(s.notifPriceDrop),
                    onChanged: (v) => ref
                        .read(settingsControllerProvider.notifier)
                        .updateNotifications(
                          state.notifications.copyWith(priceDrop: v),
                        ),
                  ),
                  SwitchListTile(
                    value: state.notifications.messages,
                    title: Text(s.notifMessages),
                    onChanged: (v) => ref
                        .read(settingsControllerProvider.notifier)
                        .updateNotifications(
                          state.notifications.copyWith(messages: v),
                        ),
                  ),
                  SwitchListTile(
                    value: state.notifications.offers,
                    title: Text(s.notifOffers),
                    onChanged: (v) => ref
                        .read(settingsControllerProvider.notifier)
                        .updateNotifications(
                          state.notifications.copyWith(offers: v),
                        ),
                  ),
                  SwitchListTile(
                    value: state.notifications.marketing,
                    title: Text(s.notifMarketing),
                    onChanged: (v) => ref
                        .read(settingsControllerProvider.notifier)
                        .updateNotifications(
                          state.notifications.copyWith(marketing: v),
                        ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            QuietHoursPickerTile(
              value: quietHours,
              locale: locale,
              onChanged: (next) => unawaited(
                ref
                    .read(settingsControllerProvider.notifier)
                    .updateQuietHours(next),
              ),
            ),
            const SizedBox(height: SellOxSpacing.lg),
          ],

          // 4b. Support & About
          Text(s.sectionSupportAbout, style: modeTheme.typography.title),
          const SizedBox(height: SellOxSpacing.sm),
          Card(
            child: Column(
              children: <Widget>[
                ListTile(
                  leading: const Icon(Icons.share_rounded),
                  title: Text(s.shareAppTitle),
                  subtitle: Text(s.shareAppSubtitle),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => _openShareAppSheet(s, isAuthenticated),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.star_rate_rounded),
                  title: Text(s.rateAppTitle),
                  subtitle: Text(s.rateAppSubtitle),
                  trailing: const Icon(Icons.open_in_new_rounded, size: 18),
                  onTap: () => unawaited(openPlayStoreListing()),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.help_outline_rounded),
                  title: Text(s.helpFaqTitle),
                  subtitle: Text(s.helpFaqSubtitle),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => context.push(RoutePaths.settingsHelp),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.feedback_outlined),
                  title: Text(s.sendFeedbackTitle),
                  subtitle: Text(s.sendFeedbackSubtitle),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => showSendFeedbackSheet(context),
                ),
                const Divider(height: 1),
                SwitchListTile(
                  secondary: const Icon(Icons.exit_to_app_rounded),
                  title: Text(s.confirmExitTitle),
                  subtitle: Text(s.confirmExitSubtitle),
                  value: ref.watch(confirmExitEnabledProvider),
                  onChanged: (v) => unawaited(
                    ref.read(confirmExitEnabledProvider.notifier).setEnabled(v),
                  ),
                ),
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.info_outline_rounded),
                  title: Text(s.appVersionTitle),
                  trailing: Text(
                    _appVersionLabel.isEmpty ? '—' : _appVersionLabel,
                    style: modeTheme.typography.mono.copyWith(fontSize: 13),
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: SellOxSpacing.lg),

          // 5. Legal & Grievance Officer
          Text(s.sectionLegal, style: modeTheme.typography.title),
          const SizedBox(height: SellOxSpacing.sm),
          Card(
            child: Column(
              children: <Widget>[
                ListTile(
                  leading: const Icon(Icons.gavel_rounded),
                  title: Text(s.grievanceTitle),
                  subtitle: Text(
                    '${state.legalInfo.grievanceEmail} · ${s.isMalayalam ? state.legalInfo.ackSlaMl : state.legalInfo.ackSlaEn}',
                  ),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => _openLegalSheet(s, state.legalInfo),
                ),
              ],
            ),
          ),
          const SizedBox(height: SellOxSpacing.lg),

          // 6. Your Data & Account (Auth only)
          if (isAuthenticated) ...<Widget>[
            Text(s.sectionAccount, style: modeTheme.typography.title),
            const SizedBox(height: SellOxSpacing.sm),
            Card(
              child: Column(
                children: <Widget>[
                  ListTile(
                    key: SettingsScreen.exportDataTileKey,
                    leading: const Icon(Icons.download_rounded),
                    title: Text(s.exportDataTitle),
                    subtitle: state.exportResult != null
                        ? Text(
                            state.exportResult!.downloadUrl != null
                                ? s.exportReady
                                : s.exportQueued,
                          )
                        : null,
                    onTap: state.isBusy
                        ? null
                        : () => ref
                            .read(settingsControllerProvider.notifier)
                            .requestDataExport(),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    leading: const Icon(Icons.logout_rounded),
                    title: Text(s.logoutTitle),
                    onTap: () => _openLogoutDialog(s),
                  ),
                  const Divider(height: 1),
                  ListTile(
                    key: SettingsScreen.deleteAccountTileKey,
                    leading: Icon(
                      Icons.delete_forever_rounded,
                      color: isDark
                          ? SellOxColors.dangerRedTextDark
                          : SellOxColors.dangerRed,
                    ),
                    title: Text(
                      s.deleteAccountTitle,
                      style: TextStyle(
                        color: isDark
                            ? SellOxColors.dangerRedTextDark
                            : SellOxColors.dangerRed,
                      ),
                    ),
                    onTap: () => _openDeleteAccountSheet(s),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _BlockedUsersSheet extends ConsumerWidget {
  const _BlockedUsersSheet({required this.strings});

  final SettingsStrings strings;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final state = ref.watch(settingsControllerProvider);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Text(strings.blockedUsersTitle, style: modeTheme.typography.h2),
            const SizedBox(height: SellOxSpacing.md),
            if (state.isLoadingBlocks)
              const Center(child: SxLoadingMark())
            else if (state.blockedUsers.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: SellOxSpacing.lg),
                child: Text(strings.noBlockedUsers),
              )
            else
              ...state.blockedUsers.map(
                (u) => ListTile(
                  title: Text(u.displayName),
                  trailing: TextButton(
                    onPressed: state.isBusy
                        ? null
                        : () => ref
                            .read(settingsControllerProvider.notifier)
                            .unblockUser(u.userId),
                    child: Text(strings.unblock),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _DeleteAccountSheet extends ConsumerStatefulWidget {
  const _DeleteAccountSheet({required this.strings});

  final SettingsStrings strings;

  @override
  ConsumerState<_DeleteAccountSheet> createState() =>
      _DeleteAccountSheetState();
}

class _DeleteAccountSheetState extends ConsumerState<_DeleteAccountSheet> {
  final TextEditingController _confirmController = TextEditingController();

  @override
  void dispose() {
    _confirmController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.strings;
    final state = ref.watch(settingsControllerProvider);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isConfirmed = _confirmController.text.trim() == 'DELETE';

    return Padding(
      padding: EdgeInsets.only(
        left: SellOxSpacing.lg,
        right: SellOxSpacing.lg,
        top: SellOxSpacing.lg,
        bottom: MediaQuery.of(context).viewInsets.bottom + SellOxSpacing.lg,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Text(s.deleteAccountTitle, style: modeTheme.typography.h2),
          const SizedBox(height: SellOxSpacing.sm),
          Text(s.deleteAccountWarning, style: modeTheme.typography.bodySm),
          const SizedBox(height: SellOxSpacing.md),
          TextField(
            key: const ValueKey<String>('settings_delete_phrase_field'),
            controller: _confirmController,
            decoration: InputDecoration(
              hintText: s.deletePhraseHint,
              border: const OutlineInputBorder(),
            ),
            onChanged: (_) => setState(() {}),
          ),
          if (state.activeDealConflictMessage != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.md),
            Container(
              padding: const EdgeInsets.all(SellOxSpacing.md),
              decoration: BoxDecoration(
                color: SellOxColors.cautionAmberSoftLight,
                borderRadius: BorderRadius.circular(SellOxRadius.md),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(
                    s.activeDealConflictTitle,
                    style: modeTheme.typography.badge
                        .copyWith(color: SellOxColors.cautionAmberTextLight),
                  ),
                  Text(
                    state.activeDealConflictMessage!,
                    style: modeTheme.typography.bodySm
                        .copyWith(color: SellOxColors.cautionAmberTextLight),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: SellOxSpacing.lg),
          FilledButton(
            key: const ValueKey<String>('settings_confirm_delete_btn'),
            style: FilledButton.styleFrom(
              backgroundColor: SellOxColors.dangerRed,
            ),
            onPressed: (!isConfirmed || state.isBusy)
                ? null
                : () async {
                    final ok = await ref
                        .read(settingsControllerProvider.notifier)
                        .deleteAccount(confirmText: _confirmController.text);
                    if (ok && context.mounted) {
                      Navigator.of(context).pop(true);
                    }
                  },
            child: Text(s.confirmDelete),
          ),
        ],
      ),
    );
  }
}
