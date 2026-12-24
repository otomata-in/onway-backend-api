import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/models/token_pair.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/config/bootstrap_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Cold-start `/splash` bootstrap screen (`08 §1`).
///
/// Fans out in parallel:
/// - `authStateProvider.notifier.restoreSession()`
/// - `bootstrapProvider` (`/v1/meta/version`)
/// - `modeConfigProvider.notifier.hydrateFromCacheOrSeed()`
///
/// Once resolved, `appRedirectGuard` handles navigation to `/force-update`,
/// `/suspended`, `/onboarding`, pending deep link, or `/explore`.
class SplashScreen extends ConsumerStatefulWidget {
  const SplashScreen({super.key});

  static const Key continueOfflineButtonKey =
      ValueKey<String>('splash_continue_offline_btn');
  static const Key retryButtonKey = ValueKey<String>('splash_retry_btn');

  @override
  ConsumerState<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends ConsumerState<SplashScreen> {
  Timer? _timeoutTimer;
  bool _timedOut = false;
  bool _bootstrapStarted = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !_bootstrapStarted) {
        _bootstrapStarted = true;
        unawaited(_runBootstrap());
      }
    });
  }

  @override
  void dispose() {
    _timeoutTimer?.cancel();
    super.dispose();
  }

  Future<void> _runBootstrap() async {
    _timeoutTimer?.cancel();
    _timeoutTimer = Timer(const Duration(seconds: 4), () {
      if (mounted && ref.read(authStateProvider).isBootstrapping) {
        setState(() {
          _timedOut = true;
        });
      }
    });

    await Future.wait<Object?>(<Future<Object?>>[
      ref.read(modeConfigProvider.notifier).hydrateFromCacheOrSeed(),
      ref.read(bootstrapProvider.future).catchError(
            (_) => BootstrapConfig.fallback(),
          ),
      ref.read(authStateProvider.notifier).restoreSession().catchError(
            (_) => const AuthGuest(),
          ),
    ]);
  }

  void _continueAsGuest() {
    _timeoutTimer?.cancel();
    unawaited(
      ref
          .read(authStateProvider.notifier)
          .handleSessionExpired(SessionExpiredReason.missingRefreshToken),
    );
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final disableAnimations = MediaQuery.disableAnimationsOf(context);

    return Scaffold(
      backgroundColor: SellOxColors.brand,
      body: AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.light,
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(SellOxSpacing.xxl),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  Image.asset(
                    'assets/images/sellox_logo.png',
                    width: 128,
                    height: 128,
                    excludeFromSemantics: true,
                  ),
                  const SizedBox(height: SellOxSpacing.lg),
                  Text(
                    l10n.appTitle,
                    style: modeTheme.typography.displayLg.copyWith(
                      color: Colors.white,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  Text(
                    l10n.appTagline,
                    style: modeTheme.typography.body.copyWith(
                      color: Colors.white,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: SellOxSpacing.xxl),
                  if (!_timedOut)
                    disableAnimations
                        ? SizedBox(
                            width: 24,
                            height: 4,
                            child: DecoratedBox(
                              decoration: BoxDecoration(
                                color: Colors.white,
                                borderRadius:
                                    BorderRadius.circular(SellOxRadius.pill),
                              ),
                            ),
                          )
                        : const SizedBox(
                            width: 24,
                            height: 24,
                            child: CircularProgressIndicator(
                              strokeWidth: 2.5,
                              color: Colors.white,
                            ),
                          )
                  else ...<Widget>[
                    Text(
                      l10n.splashTakingLonger,
                      style: modeTheme.typography.bodySm.copyWith(
                        color: Colors.white,
                      ),
                      textAlign: TextAlign.center,
                    ),
                    const SizedBox(height: SellOxSpacing.lg),
                    Wrap(
                      alignment: WrapAlignment.center,
                      spacing: SellOxSpacing.md,
                      runSpacing: SellOxSpacing.sm,
                      children: <Widget>[
                        OutlinedButton(
                          key: SplashScreen.retryButtonKey,
                          onPressed: () {
                            setState(() => _timedOut = false);
                            unawaited(_runBootstrap());
                          },
                          style: OutlinedButton.styleFrom(
                            foregroundColor: Colors.white,
                            side: const BorderSide(color: Colors.white),
                            minimumSize: const Size(
                              SellOxSpacing.touchMin,
                              SellOxSpacing.touchMin,
                            ),
                          ),
                          child: Text(l10n.actionRetry),
                        ),
                        FilledButton(
                          key: SplashScreen.continueOfflineButtonKey,
                          onPressed: _continueAsGuest,
                          style: FilledButton.styleFrom(
                            backgroundColor: Colors.white,
                            foregroundColor: SellOxColors.brandDeep,
                          ),
                          child: Text(l10n.splashContinueOffline),
                        ),
                      ],
                    ),
                  ],
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
