import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/onboarding/application/onboarding_controller.dart';
import 'package:sellox/features/onboarding/domain/onboarding_state.dart';

/// 4-step Onboarding Carousel (`/onboarding`, `08 §2`):
/// 1. Language (`en` / `ml` live preview)
/// 2. Location Rationale (GPS + locality search + Technopark default `8.5581, 76.8816`)
/// 3. Mode Interests Picker (live theme preview)
/// 4. Connect AI (MCP teaser)
class OnboardingScreen extends ConsumerStatefulWidget {
  const OnboardingScreen({super.key});

  static const Key skipButtonKey = ValueKey<String>('onboarding_skip_btn');
  static const Key nextButtonKey = ValueKey<String>('onboarding_next_btn');
  static const Key backButtonKey = ValueKey<String>('onboarding_back_btn');
  static const Key langEnTileKey = ValueKey<String>('onboarding_lang_en');
  static const Key langMlTileKey = ValueKey<String>('onboarding_lang_ml');
  static const Key allowLocationButtonKey =
      ValueKey<String>('onboarding_allow_location_btn');
  static const Key defaultTechnoparkButtonKey =
      ValueKey<String>('onboarding_default_technopark_btn');
  static const Key startExploringButtonKey =
      ValueKey<String>('onboarding_start_exploring_btn');
  static const Key connectAiButtonKey =
      ValueKey<String>('onboarding_connect_ai_btn');

  static Key modeChipKey(String modeKey) =>
      ValueKey<String>('onboarding_mode_$modeKey');

  @override
  ConsumerState<OnboardingScreen> createState() => _OnboardingScreenState();
}

class _OnboardingScreenState extends ConsumerState<OnboardingScreen> {
  final PageController _pageController = PageController();
  final TextEditingController _localityController = TextEditingController();

  @override
  void dispose() {
    _pageController.dispose();
    _localityController.dispose();
    super.dispose();
  }

  void _goToStep(int step) {
    final clamped = step.clamp(0, 3);
    ref.read(onboardingControllerProvider.notifier).setStep(clamped);
    unawaited(
      _pageController.animateToPage(
        clamped,
        duration: SellOxDurations.modeSwitch,
        curve: SellOxCurves.modeSwitch,
      ),
    );
  }

  Future<void> _finish({String? targetOverride}) async {
    final resolvedMode =
        await ref.read(onboardingControllerProvider.notifier).completeOnboarding();
    if (!mounted) {
      return;
    }
    if (targetOverride != null) {
      context.go(targetOverride);
      return;
    }
    final pending = ref.read(pendingDeepLinkProvider.notifier).consume();
    if (pending != null) {
      context.go(pending);
      return;
    }
    context.go('${RoutePaths.explore}?mode=${resolvedMode.wireKey}');
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final baseTheme = SellOxModeThemeExtension.of(context);
    final state = ref.watch(onboardingControllerProvider);

    // Live accent preview when exactly one mode is selected on Step 3 (`08 §2.4`).
    final modeTheme = state.stepIndex == 2 && state.selectedModeKeys.length == 1
        ? SellOxModeThemeExtension.resolve(
            modeKey: state.selectedModeKeys.first,
            brightness: Theme.of(context).brightness,
            locale: Localizations.localeOf(context),
          )
        : baseTheme;

    final textScale = MediaQuery.textScalerOf(context).scale(1);
    final stackActions = textScale > 1.45;

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      body: SafeArea(
        child: Column(
          children: <Widget>[
            // Header row: step dots + Skip button
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.lg,
                vertical: SellOxSpacing.sm,
              ),
              child: Row(
                children: <Widget>[
                  Row(
                    mainAxisSize: MainAxisSize.min,
                    children: List<Widget>.generate(4, (i) {
                      final active = i == state.stepIndex;
                      return AnimatedContainer(
                        duration: SellOxDurations.modeSwitch,
                        margin: const EdgeInsetsDirectional.only(end: 6),
                        width: active ? 24 : 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: active
                              ? modeTheme.primary
                              : modeTheme.borderStrong.withValues(alpha: 0.4),
                          borderRadius:
                              BorderRadius.circular(SellOxRadius.pill),
                        ),
                      );
                    }),
                  ),
                  const Spacer(),
                  TextButton(
                    key: OnboardingScreen.skipButtonKey,
                    onPressed: () => unawaited(_finish()),
                    style: TextButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(l10n.onboardingSkip),
                  ),
                ],
              ),
            ),

            // 4-step PageView
            Expanded(
              child: PageView(
                controller: _pageController,
                onPageChanged: (index) {
                  ref.read(onboardingControllerProvider.notifier).setStep(index);
                },
                children: <Widget>[
                  _LanguageStep(modeTheme: modeTheme),
                  _LocationStep(
                    modeTheme: modeTheme,
                    localityController: _localityController,
                    onAdvance: () => _goToStep(2),
                  ),
                  _ModeInterestsStep(modeTheme: modeTheme),
                  _ConnectAiStep(
                    modeTheme: modeTheme,
                    onSignInConnectAi: () => unawaited(
                      _finish(
                        targetOverride:
                            RoutePaths.loginWithFrom(RoutePaths.meAi),
                      ),
                    ),
                    onStartExploring: () => unawaited(_finish()),
                  ),
                ],
              ),
            ),

            // Sticky Bottom Bar
            Padding(
              padding: const EdgeInsets.all(SellOxSpacing.lg),
              child: state.stepIndex == 3
                  ? SizedBox(
                      width: double.infinity,
                      child: OutlinedButton(
                        key: OnboardingScreen.backButtonKey,
                        onPressed: () => _goToStep(2),
                        style: OutlinedButton.styleFrom(
                          minimumSize: const Size(
                            double.infinity,
                            SellOxSpacing.touchMin,
                          ),
                        ),
                        child: Text(l10n.actionBack),
                      ),
                    )
                  : stackActions
                      ? Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: <Widget>[
                            FilledButton(
                              key: OnboardingScreen.nextButtonKey,
                              onPressed: () => _goToStep(state.stepIndex + 1),
                              style: FilledButton.styleFrom(
                                backgroundColor: modeTheme.ctaBg,
                                foregroundColor: modeTheme.onPrimary,
                              ),
                              child: Text(l10n.actionNext),
                            ),
                            if (state.stepIndex > 0) ...<Widget>[
                              const SizedBox(height: SellOxSpacing.sm),
                              OutlinedButton(
                                key: OnboardingScreen.backButtonKey,
                                onPressed: () => _goToStep(state.stepIndex - 1),
                                child: Text(l10n.actionBack),
                              ),
                            ],
                          ],
                        )
                      : Row(
                          children: <Widget>[
                            if (state.stepIndex > 0) ...<Widget>[
                              Expanded(
                                child: OutlinedButton(
                                  key: OnboardingScreen.backButtonKey,
                                  onPressed: () =>
                                      _goToStep(state.stepIndex - 1),
                                  style: OutlinedButton.styleFrom(
                                    minimumSize: const Size(
                                      SellOxSpacing.touchMin,
                                      SellOxSpacing.touchMin,
                                    ),
                                  ),
                                  child: Text(l10n.actionBack),
                                ),
                              ),
                              const SizedBox(width: SellOxSpacing.md),
                            ],
                            Expanded(
                              flex: 2,
                              child: FilledButton(
                                key: OnboardingScreen.nextButtonKey,
                                onPressed: () => _goToStep(state.stepIndex + 1),
                                style: FilledButton.styleFrom(
                                  backgroundColor: modeTheme.ctaBg,
                                  foregroundColor: modeTheme.onPrimary,
                                ),
                                child: Text(l10n.actionNext),
                              ),
                            ),
                          ],
                        ),
            ),
          ],
        ),
      ),
    );
  }
}

class _LanguageStep extends ConsumerWidget {
  const _LanguageStep({required this.modeTheme});

  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final currentLocale = ref.watch(localeProvider);
    final isMl = currentLocale.languageCode == 'ml';

    return SingleChildScrollView(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          const SizedBox(height: SellOxSpacing.xl),
          Center(
            child: Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: modeTheme.primarySoft,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.translate_rounded,
                size: 32,
                color: modeTheme.primary,
              ),
            ),
          ),
          const SizedBox(height: SellOxSpacing.xl),
          Text(
            l10n.onboardingLanguageTitle,
            style: modeTheme.typography.displayLg,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: SellOxSpacing.sm),
          Text(
            l10n.onboardingLanguageSubtitle,
            style: modeTheme.typography.body.copyWith(
              color: modeTheme.inkSecondary,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: SellOxSpacing.xxl),
          _LanguageOptionTile(
            tileKey: OnboardingScreen.langEnTileKey,
            title: l10n.languageEnglish,
            subtitle: 'English (India)',
            selected: !isMl,
            modeTheme: modeTheme,
            onTap: () => ref
                .read(localeProvider.notifier)
                .setLocale(SellOxLocales.english),
          ),
          const SizedBox(height: SellOxSpacing.md),
          _LanguageOptionTile(
            tileKey: OnboardingScreen.langMlTileKey,
            title: l10n.languageMalayalam,
            subtitle: 'Malayalam',
            selected: isMl,
            modeTheme: modeTheme,
            onTap: () => ref
                .read(localeProvider.notifier)
                .setLocale(SellOxLocales.malayalam),
          ),
        ],
      ),
    );
  }
}

class _LanguageOptionTile extends StatelessWidget {
  const _LanguageOptionTile({
    required this.tileKey,
    required this.title,
    required this.subtitle,
    required this.selected,
    required this.modeTheme,
    required this.onTap,
  });

  final Key tileKey;
  final String title;
  final String subtitle;
  final bool selected;
  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: selected ? modeTheme.primarySoft : modeTheme.surface,
      borderRadius: BorderRadius.circular(SellOxRadius.lg),
      child: InkWell(
        key: tileKey,
        borderRadius: BorderRadius.circular(SellOxRadius.lg),
        onTap: onTap,
        child: Container(
          constraints: const BoxConstraints(minHeight: 72),
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(SellOxRadius.lg),
            border: Border.all(
              color: selected ? modeTheme.primary : modeTheme.borderSubtle,
              width: selected ? 2 : 1,
            ),
          ),
          child: Row(
            children: <Widget>[
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      title,
                      style: modeTheme.typography.h2.copyWith(
                        color: selected
                            ? modeTheme.badgeText
                            : modeTheme.inkPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      subtitle,
                      style: modeTheme.typography.bodySm.copyWith(
                        color: modeTheme.inkSecondary,
                      ),
                    ),
                  ],
                ),
              ),
              Icon(
                selected
                    ? Icons.check_circle_rounded
                    : Icons.radio_button_unchecked_rounded,
                color: selected ? modeTheme.primary : modeTheme.inkMuted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _LocationStep extends ConsumerWidget {
  const _LocationStep({
    required this.modeTheme,
    required this.localityController,
    required this.onAdvance,
  });

  final SellOxModeThemeExtension modeTheme;
  final TextEditingController localityController;
  final VoidCallback onAdvance;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final state = ref.watch(onboardingControllerProvider);
    final controller = ref.read(onboardingControllerProvider.notifier);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          const SizedBox(height: SellOxSpacing.md),
          Center(
            child: Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: modeTheme.primarySoft,
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.location_on_rounded,
                size: 36,
                color: modeTheme.primary,
              ),
            ),
          ),
          const SizedBox(height: SellOxSpacing.lg),
          Text(
            l10n.onboardingLocationTitle,
            style: modeTheme.typography.h1,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: SellOxSpacing.sm),
          Text(
            l10n.onboardingLocationSubtitle,
            style: modeTheme.typography.body.copyWith(
              color: modeTheme.inkSecondary,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: SellOxSpacing.xl),
          FilledButton.icon(
            key: OnboardingScreen.allowLocationButtonKey,
            onPressed: state.isRequestingLocation
                ? null
                : () async {
                    final granted = await controller.requestGpsLocation();
                    if (granted) onAdvance();
                  },
            icon: state.isRequestingLocation
                ? SizedBox(
                    width: 18,
                    height: 18,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: modeTheme.onPrimary,
                    ),
                  )
                : const Icon(Icons.my_location_rounded, size: 18),
            label: Text(l10n.onboardingAllowLocation),
          ),
          const SizedBox(height: SellOxSpacing.md),
          OutlinedButton(
            key: OnboardingScreen.defaultTechnoparkButtonKey,
            onPressed: () async {
              await controller.useTechnoparkDefault();
              onAdvance();
            },
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(double.infinity, SellOxSpacing.touchMin),
            ),
            child: Text(l10n.onboardingUseDefaultArea),
          ),
          if (state.locationDenied) ...<Widget>[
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
                    l10n.onboardingLocationDenied,
                    style: modeTheme.typography.bodySm.copyWith(
                      color: SellOxColors.cautionAmberTextLight,
                    ),
                  ),
                  if (state.locationDeniedForever) ...<Widget>[
                    const SizedBox(height: SellOxSpacing.xs),
                    TextButton(
                      onPressed: () => unawaited(controller.openAppSettings()),
                      child: Text(l10n.onboardingLocationOpenSettings),
                    ),
                  ],
                ],
              ),
            ),
          ],
          const SizedBox(height: SellOxSpacing.xl),
          TextField(
            controller: localityController,
            onChanged: controller.searchLocalitiesDebounced,
            decoration: InputDecoration(
              prefixIcon: const Icon(Icons.search_rounded),
              hintText: l10n.onboardingLocalitySearchHint,
              filled: true,
              fillColor: modeTheme.surfaceMuted,
              border: OutlineInputBorder(
                borderRadius: BorderRadius.circular(SellOxRadius.md),
                borderSide: BorderSide(color: modeTheme.borderSubtle),
              ),
            ),
          ),
          const SizedBox(height: SellOxSpacing.md),
          if (state.localitySearchOffline)
            Padding(
              padding: const EdgeInsets.only(bottom: SellOxSpacing.sm),
              child: Text(
                l10n.onboardingLocationOffline,
                style: modeTheme.typography.bodySm.copyWith(
                  color: modeTheme.inkMuted,
                ),
              ),
            ),
          if (state.isSearchingLocalities)
            const Padding(
              padding: EdgeInsets.all(SellOxSpacing.md),
              child: Center(child: CircularProgressIndicator(strokeWidth: 2)),
            )
          else if (state.localityResults.isNotEmpty)
            ...state.localityResults.map(
              (loc) => ListTile(
                leading: Icon(Icons.place_outlined, color: modeTheme.primary),
                title: Text(loc.name),
                subtitle: loc.subtitle != null ? Text(loc.subtitle!) : null,
                onTap: () async {
                  await controller.selectLocality(loc);
                  onAdvance();
                },
              ),
            )
          else if (state.localityQuery.trim().isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: SellOxSpacing.sm),
              child: Text(
                l10n.onboardingLocationEmpty,
                style: modeTheme.typography.bodySm.copyWith(
                  color: modeTheme.inkMuted,
                ),
              ),
            )
          else
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              children: LocalityOption.offlinePresets
                  .map(
                    (preset) => ActionChip(
                      label: Text(preset.name),
                      onPressed: () async {
                        await controller.selectLocality(preset);
                        onAdvance();
                      },
                    ),
                  )
                  .toList(growable: false),
            ),
        ],
      ),
    );
  }
}

class _ModeInterestsStep extends ConsumerWidget {
  const _ModeInterestsStep({required this.modeTheme});

  final SellOxModeThemeExtension modeTheme;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final locale = Localizations.localeOf(context);
    final catalog = ref.watch(modeConfigProvider);
    final state = ref.watch(onboardingControllerProvider);
    final modes = catalog.enabledModes
        .where((m) => !m.isVirtual)
        .toList(growable: false);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          Text(
            l10n.onboardingModesTitle,
            style: modeTheme.typography.h1,
          ),
          const SizedBox(height: SellOxSpacing.sm),
          Text(
            l10n.onboardingModesSubtitle,
            style: modeTheme.typography.body.copyWith(
              color: modeTheme.inkSecondary,
            ),
          ),
          const SizedBox(height: SellOxSpacing.xl),
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.sm,
            children: modes.map((mode) {
              final selected = state.selectedModeKeys.contains(mode.key);
              final palette = SellOxModeThemeExtension.resolve(
                modeKey: mode.key,
                brightness: Theme.of(context).brightness,
                locale: locale,
              );
              return FilterChip(
                key: OnboardingScreen.modeChipKey(mode.key),
                selected: selected,
                onSelected: (_) {
                  ref
                      .read(onboardingControllerProvider.notifier)
                      .toggleMode(mode.key);
                },
                avatar: Icon(
                  mode.icon,
                  size: 18,
                  color: selected ? palette.badgeText : palette.primary,
                ),
                label: Text(
                  '${mode.localizedName(locale)} · ${mode.defaultRadiusKm} km',
                ),
                selectedColor: palette.primarySoft,
                checkmarkColor: palette.badgeText,
                side: BorderSide(
                  color: selected ? palette.primary : modeTheme.borderSubtle,
                ),
                padding: const EdgeInsets.symmetric(
                  horizontal: SellOxSpacing.md,
                  vertical: SellOxSpacing.sm,
                ),
              );
            }).toList(growable: false),
          ),
        ],
      ),
    );
  }
}

class _ConnectAiStep extends StatelessWidget {
  const _ConnectAiStep({
    required this.modeTheme,
    required this.onSignInConnectAi,
    required this.onStartExploring,
  });

  final SellOxModeThemeExtension modeTheme;
  final VoidCallback onSignInConnectAi;
  final VoidCallback onStartExploring;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: <Widget>[
          const SizedBox(height: SellOxSpacing.xl),
          Center(
            child: Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: modeTheme.primarySoft,
                borderRadius: BorderRadius.circular(SellOxRadius.xl),
              ),
              child: Icon(
                Icons.auto_awesome_rounded,
                size: 36,
                color: modeTheme.primary,
              ),
            ),
          ),
          const SizedBox(height: SellOxSpacing.xl),
          Text(
            l10n.onboardingAiTitle,
            style: modeTheme.typography.h1,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: SellOxSpacing.md),
          Text(
            l10n.onboardingAiSubtitle,
            style: modeTheme.typography.body.copyWith(
              color: modeTheme.inkSecondary,
            ),
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: SellOxSpacing.xl),
          const Wrap(
            alignment: WrapAlignment.center,
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.sm,
            children: <Widget>[
              Chip(label: Text('Claude')),
              Chip(label: Text('Gemini')),
              Chip(label: Text('ChatGPT')),
              Chip(label: Text('Cursor')),
            ],
          ),
          const SizedBox(height: SellOxSpacing.xxl),
          FilledButton(
            key: OnboardingScreen.startExploringButtonKey,
            onPressed: onStartExploring,
            style: FilledButton.styleFrom(
              backgroundColor: modeTheme.ctaBg,
              foregroundColor: modeTheme.onPrimary,
            ),
            child: Text(l10n.onboardingStartExploring),
          ),
          const SizedBox(height: SellOxSpacing.md),
          OutlinedButton(
            key: OnboardingScreen.connectAiButtonKey,
            onPressed: onSignInConnectAi,
            style: OutlinedButton.styleFrom(
              minimumSize: const Size(double.infinity, SellOxSpacing.touchMin),
            ),
            child: Text(l10n.onboardingSignInConnectAi),
          ),
        ],
      ),
    );
  }
}
