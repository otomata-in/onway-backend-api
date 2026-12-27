import 'dart:async';
import 'dart:math' as math;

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

class _SplashScreenState extends ConsumerState<SplashScreen>
    with SingleTickerProviderStateMixin {
  Timer? _timeoutTimer;
  late final AnimationController _spinController;
  bool _timedOut = false;
  bool _bootstrapStarted = false;
  bool _logoRequested = false;

  static const AssetImage _logo = AssetImage('assets/images/sellox_mark.png');

  @override
  void initState() {
    super.initState();
    _spinController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 7200),
    )..repeat();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !_bootstrapStarted) {
        _bootstrapStarted = true;
        unawaited(_runBootstrap());
      }
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (_logoRequested) return;
    _logoRequested = true;
    // Keeps the native splash up until the logo is decoded, so it never blinks out.
    final binding = WidgetsBinding.instance..deferFirstFrame();
    unawaited(
      precacheImage(_logo, context, onError: (_, __) {})
          .timeout(const Duration(seconds: 1), onTimeout: () {})
          .whenComplete(binding.allowFirstFrame),
    );
  }

  @override
  void dispose() {
    _timeoutTimer?.cancel();
    _spinController.dispose();
    super.dispose();
  }

  Future<void> _runBootstrap() async {
    _timeoutTimer?.cancel();
    _timeoutTimer = Timer(const Duration(seconds: 10), () {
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
    // White in light and dark mode, to match the native splash.
    const ink = SellOxColors.brandDeep;
    final disableAnimations = MediaQuery.disableAnimationsOf(context);

    return Scaffold(
      backgroundColor: Colors.white,
      body: AnnotatedRegion<SystemUiOverlayStyle>(
        value: SystemUiOverlayStyle.dark,
        child: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(SellOxSpacing.xxl),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: <Widget>[
                  if (disableAnimations || _timedOut)
                    const Image(
                      image: _logo,
                      width: 160,
                      height: 160,
                      excludeFromSemantics: true,
                    )
                  else
                    AnimatedBuilder(
                      animation: _spinController,
                      child: const Image(
                        image: _logo,
                        width: 160,
                        height: 160,
                        excludeFromSemantics: true,
                      ),
                      builder: (context, logoChild) {
                        final t = _spinController.value;
                        // Smooth organic anti-clockwise spin with gentle varying speed.
                        // Derivative (angular speed) stays strictly negative (CCW) while surging smoothly.
                        final twoPiT = 2.0 * math.pi * t;
                        final angle = -(2.0 * twoPiT +
                            0.42 * math.sin(2.0 * twoPiT) +
                            0.18 * math.sin(3.0 * twoPiT));
                        final pulse = 1.0 + 0.038 * math.sin(twoPiT * 2.0);
                        final glowAlpha = 0.14 + 0.10 * (0.5 + 0.5 * math.sin(twoPiT * 2.0));
                        return Stack(
                          alignment: Alignment.center,
                          children: <Widget>[
                            Transform.scale(
                              scale: 1.0 + 0.09 * math.sin(twoPiT * 2.0),
                              child: Container(
                                width: 176,
                                height: 176,
                                decoration: BoxDecoration(
                                  shape: BoxShape.circle,
                                  boxShadow: <BoxShadow>[
                                    BoxShadow(
                                      color: SellOxColors.brandDeep
                                          .withValues(alpha: glowAlpha),
                                      blurRadius: 34,
                                      spreadRadius: 4,
                                    ),
                                  ],
                                ),
                              ),
                            ),
                            Transform.scale(
                              scale: pulse,
                              child: Transform.rotate(
                                angle: angle,
                                child: logoChild,
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  const SizedBox(height: SellOxSpacing.lg),
                  Text(
                    l10n.appTitle,
                    style: modeTheme.typography.displayLg.copyWith(
                      color: ink,
                    ),
                    textAlign: TextAlign.center,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  Text(
                    l10n.appTagline,
                    style: modeTheme.typography.body.copyWith(
                      color: ink,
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
                                color: ink,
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
                              color: ink,
                            ),
                          )
                  else ...<Widget>[
                    Text(
                      l10n.splashTakingLonger,
                      style: modeTheme.typography.bodySm.copyWith(
                        color: ink,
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
                            foregroundColor: ink,
                            side: const BorderSide(color: ink),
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
                            backgroundColor: ink,
                            foregroundColor: Colors.white,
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
