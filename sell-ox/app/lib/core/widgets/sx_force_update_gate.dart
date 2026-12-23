import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:url_launcher/url_launcher.dart';

/// Injectable URL launcher signature for deterministic testing of Play Store
/// `market://` -> `https://play.google.com` fallback behavior.
typedef StoreUriLauncher = Future<bool> Function(
  Uri uri, {
  LaunchMode mode,
});

/// Non-dismissible Play Store force-update overlay gate (`PS-06`, `07 §4.3`).
///
/// Watches [bootstrapProvider] and passes [child] through untouched unless
/// `config.forceUpdate == true`, in which case it blocks interaction with a
/// bilingual (`en` / `ml`) Google Play update card.
class SxForceUpdateGate extends ConsumerWidget {
  const SxForceUpdateGate({
    required this.child,
    super.key,
    this.urlLauncher,
  });

  static const Key overlayKey = ValueKey<String>('sx_force_update_overlay');
  static const Key updateButtonKey =
      ValueKey<String>('sx_force_update_play_store_button');
  static const Key latestVersionBadgeKey =
      ValueKey<String>('sx_force_update_latest_version');

  static const String androidPackageId = 'app.sellox.android';

  static final Uri playStoreMarketUri = Uri.parse(
    'market://details?id=$androidPackageId',
  );

  static final Uri playStoreWebUri = Uri.parse(
    'https://play.google.com/store/apps/details?id=$androidPackageId',
  );

  final Widget child;
  final StoreUriLauncher? urlLauncher;

  /// Launches Google Play via `market://details?id=app.sellox.android`,
  /// falling back to `https://play.google.com/store/apps/details?id=app.sellox.android`.
  static Future<bool> launchPlayStore({
    StoreUriLauncher? launcher,
  }) async {
    final launch = launcher ?? _defaultLaunchUrl;
    try {
      final openedMarket = await launch(
        playStoreMarketUri,
        mode: LaunchMode.externalApplication,
      );
      if (openedMarket) {
        return true;
      }
    } on Object {
      // Fall back to HTTPS Google Play Store URL when market:// is unavailable.
    }

    try {
      return await launch(
        playStoreWebUri,
        mode: LaunchMode.externalApplication,
      );
    } on Object {
      return false;
    }
  }

  static Future<bool> _defaultLaunchUrl(
    Uri uri, {
    LaunchMode mode = LaunchMode.externalApplication,
  }) {
    return launchUrl(uri, mode: mode);
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final config = ref.watch(bootstrapProvider).valueOrNull;
    if (config == null || !config.forceUpdate) {
      return child;
    }

    final contextLocale = Localizations.maybeLocaleOf(context);
    final providerLocale = ref.watch(localeProvider);
    final isMl = (contextLocale?.languageCode == 'ml') ||
        (providerLocale.languageCode == 'ml' &&
            (contextLocale == null ||
                contextLocale == const Locale('en', 'US')));

    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final scrimColor = isDark ? SellOxColors.scrimDark : SellOxColors.scrimLight;

    final titleText = isMl ? 'അപ്‌ഡേറ്റ് ആവശ്യമാണ്' : 'Update Required';
    final bodyText = isMl
        ? 'Sell-Ox സുരക്ഷിതമായി തുടർന്നും ഉപയോഗിക്കാൻ Google Play-യിൽ നിന്ന് ഏറ്റവും പുതിയ പതിപ്പിലേക്ക് അപ്‌ഡേറ്റ് ചെയ്യുക.'
        : 'Please update Sell-Ox to the latest version on Google Play to continue using the app.';
    final buttonText = isMl
        ? 'Google Play-യിൽ അപ്‌ഡേറ്റ് ചെയ്യുക'
        : 'Update on Google Play';

    final latestAndroidVersion = config.latestVersion['android']?.trim();
    final versionLabel =
        (latestAndroidVersion != null && latestAndroidVersion.isNotEmpty)
            ? (isMl
                ? 'പുതിയ പതിപ്പ്: $latestAndroidVersion'
                : 'Latest version: $latestAndroidVersion')
            : null;

    return PopScope(
      canPop: false,
      child: Stack(
        fit: StackFit.expand,
        children: <Widget>[
          ExcludeSemantics(
            child: IgnorePointer(
              child: child,
            ),
          ),
          ColoredBox(
            key: overlayKey,
            color: scrimColor,
            child: SafeArea(
              child: Center(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(SellOxSpacing.xxl),
                  child: ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 400),
                    child: Semantics(
                      container: true,
                      liveRegion: true,
                      label: titleText,
                      child: Material(
                        color: modeTheme.surfaceElevated,
                        elevation: 6,
                        shape: RoundedRectangleBorder(
                          borderRadius: BorderRadius.circular(SellOxRadius.xl),
                          side: BorderSide(color: modeTheme.borderSubtle),
                        ),
                        child: Padding(
                          padding: const EdgeInsets.all(SellOxSpacing.xxl),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: <Widget>[
                              Container(
                                width: 64,
                                height: 64,
                                decoration: BoxDecoration(
                                  color: modeTheme.primarySoft,
                                  shape: BoxShape.circle,
                                ),
                                child: Icon(
                                  Icons.system_update_rounded,
                                  size: 32,
                                  color: modeTheme.primary,
                                ),
                              ),
                              const SizedBox(height: SellOxSpacing.xl),
                              Text(
                                titleText,
                                style: modeTheme.typography.h1,
                                textAlign: TextAlign.center,
                              ),
                              if (versionLabel != null) ...<Widget>[
                                const SizedBox(height: SellOxSpacing.sm),
                                Container(
                                  key: latestVersionBadgeKey,
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: SellOxSpacing.md,
                                    vertical: SellOxSpacing.xs,
                                  ),
                                  decoration: BoxDecoration(
                                    color: modeTheme.badgeBg,
                                    borderRadius: BorderRadius.circular(
                                      SellOxRadius.pill,
                                    ),
                                  ),
                                  child: Text(
                                    versionLabel,
                                    style: modeTheme.typography.bodySm.copyWith(
                                      color: modeTheme.badgeText,
                                      fontWeight: FontWeight.w600,
                                    ),
                                    textAlign: TextAlign.center,
                                  ),
                                ),
                              ],
                              const SizedBox(height: SellOxSpacing.md),
                              Text(
                                bodyText,
                                style: modeTheme.typography.body.copyWith(
                                  color: modeTheme.inkSecondary,
                                ),
                                textAlign: TextAlign.center,
                              ),
                              const SizedBox(height: SellOxSpacing.xxl),
                              SizedBox(
                                width: double.infinity,
                                child: FilledButton.icon(
                                  key: updateButtonKey,
                                  onPressed: () {
                                    unawaited(
                                      launchPlayStore(launcher: urlLauncher),
                                    );
                                  },
                                  style: FilledButton.styleFrom(
                                    minimumSize: const Size(
                                      SellOxSpacing.touchMin,
                                      SellOxSpacing.touchMin,
                                    ),
                                  ),
                                  icon: const Icon(
                                    Icons.shop_rounded,
                                    size: 18,
                                  ),
                                  label: Text(buttonText),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
