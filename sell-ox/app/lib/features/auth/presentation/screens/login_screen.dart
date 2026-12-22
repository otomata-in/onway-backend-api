import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/auth/application/auth_controller.dart';
import 'package:sellox/features/auth/domain/auth_models.dart';

/// Passwordless Phone OTP & Google Sign-In screen (`/login`, `08 §3`).
class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({
    super.key,
    this.fromRoute,
  });

  static const Key closeButtonKey = ValueKey<String>('login_close_btn');
  static const Key languageToggleKey = ValueKey<String>('login_lang_toggle');
  static const Key phoneFieldKey = ValueKey<String>('login_phone_field');
  static const Key sendOtpButtonKey = ValueKey<String>('login_send_otp_btn');
  static const Key googleButtonKey = ValueKey<String>('login_google_btn');

  final String? fromRoute;

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final TextEditingController _phoneController = TextEditingController();
  final String _dialCode = '+91';
  String? _validationError;

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  String? get _safeFrom =>
      DeepLinkNormalizer.sanitizeInternalRedirect(widget.fromRoute);

  String _contextualReason(AppLocalizations l10n) {
    final from = _safeFrom;
    if (from == null) return l10n.authReasonDefault;
    if (from.startsWith(RoutePaths.deals)) return l10n.authReasonDeals;
    if (from.startsWith(RoutePaths.sell)) return l10n.authReasonSell;
    return l10n.authReasonDefault;
  }

  Future<void> _submitPhone() async {
    final l10n = AppLocalizations.of(context);
    final e164 = PhoneNumberUtils.normalizeToE164(
      _phoneController.text,
      dialCode: _dialCode,
    );
    if (!PhoneNumberUtils.isValidE164(e164)) {
      setState(() => _validationError = l10n.authMobileNumberInvalid);
      return;
    }
    setState(() => _validationError = null);

    final challenge = await ref
        .read(authFlowControllerProvider.notifier)
        .requestOtp(phoneE164: e164);
    if (!mounted || challenge == null) {
      return;
    }

    final query = <String, String>{
      'challengeId': challenge.challengeId,
      'maskedPhone': challenge.maskedPhone,
      'purpose': 'LOGIN',
      'resendAfterSec': '${challenge.resendAfterSec}',
      'expiresAt': challenge.expiresAt.toUtc().toIso8601String(),
      if (_safeFrom != null) 'from': _safeFrom!,
    };
    final uri = Uri(path: RoutePaths.loginOtp, queryParameters: query);
    unawaited(context.push(uri.toString()));
  }

  Future<void> _submitGoogle() async {
    final result = await ref
        .read(authFlowControllerProvider.notifier)
        .signInWithGoogle();
    if (!mounted || result == null) {
      return;
    }
    final target = _safeFrom ?? RoutePaths.explore;
    context.go(target);
  }

  void _dismissAsGuest() {
    if (context.canPop()) {
      context.pop();
    } else {
      context.go(RoutePaths.explore);
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final flowState = ref.watch(authFlowControllerProvider);
    final isMl = Localizations.localeOf(context).languageCode == 'ml';

    final errorMessage = _resolveErrorMessage(flowState, l10n);

    return Scaffold(
      backgroundColor: modeTheme.surface,
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              // Top Dismiss & Language Toggle Row
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: <Widget>[
                  IconButton(
                    key: LoginScreen.closeButtonKey,
                    onPressed: _dismissAsGuest,
                    icon: const Icon(Icons.close_rounded),
                    tooltip: l10n.actionClose,
                    constraints: const BoxConstraints(
                      minWidth: SellOxSpacing.touchMin,
                      minHeight: SellOxSpacing.touchMin,
                    ),
                  ),
                  TextButton.icon(
                    key: LoginScreen.languageToggleKey,
                    onPressed: () =>
                        ref.read(localeProvider.notifier).toggleLocale(),
                    icon: const Icon(Icons.translate_rounded, size: 18),
                    label: Text(
                      isMl ? l10n.languageEnglish : l10n.languageMalayalam,
                    ),
                    style: TextButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.lg),

              // Brand Monogram + Title
              Center(
                child: Container(
                  width: 56,
                  height: 56,
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(SellOxRadius.lg),
                    gradient: LinearGradient(
                      colors: <Color>[
                        modeTheme.gradientStart,
                        modeTheme.gradientEnd,
                      ],
                    ),
                  ),
                  child: Icon(
                    modeTheme.icon,
                    color: Colors.white,
                    size: 28,
                  ),
                ),
              ),
              const SizedBox(height: SellOxSpacing.lg),
              Text(
                l10n.authSignInTitle,
                style: modeTheme.typography.h1,
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: SellOxSpacing.sm),
              Text(
                l10n.authSignInSubtitle,
                style: modeTheme.typography.body.copyWith(
                  color: modeTheme.inkSecondary,
                ),
                textAlign: TextAlign.center,
              ),
              const SizedBox(height: SellOxSpacing.lg),

              // Contextual reason banner when redirected from a protected route
              if (_safeFrom != null) ...<Widget>[
                Container(
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  decoration: BoxDecoration(
                    color: modeTheme.primarySoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    border: Border.all(
                      color: modeTheme.primary.withValues(alpha: 0.28),
                    ),
                  ),
                  child: Row(
                    children: <Widget>[
                      Icon(
                        Icons.lock_outline_rounded,
                        size: 20,
                        color: modeTheme.badgeText,
                      ),
                      const SizedBox(width: SellOxSpacing.sm),
                      Expanded(
                        child: Text(
                          _contextualReason(l10n),
                          style: modeTheme.typography.bodySm.copyWith(
                            color: modeTheme.badgeText,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
                const SizedBox(height: SellOxSpacing.lg),
              ],

              // Phone Input Section
              Text(
                l10n.authMobileNumberLabel,
                style: modeTheme.typography.title,
              ),
              const SizedBox(height: SellOxSpacing.sm),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Container(
                    constraints: const BoxConstraints(
                      minHeight: 56,
                      minWidth: 72,
                    ),
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.md,
                    ),
                    decoration: BoxDecoration(
                      color: modeTheme.surfaceMuted,
                      borderRadius: BorderRadius.circular(SellOxRadius.md),
                      border: Border.all(color: modeTheme.borderSubtle),
                    ),
                    alignment: Alignment.center,
                    child: Text(
                      '🇮🇳 $_dialCode',
                      style: modeTheme.typography.title.copyWith(
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(width: SellOxSpacing.sm),
                  Expanded(
                    child: TextFormField(
                      key: LoginScreen.phoneFieldKey,
                      controller: _phoneController,
                      enabled: !flowState.isBusy,
                      keyboardType: TextInputType.phone,
                      autofillHints: const <String>[
                        AutofillHints.telephoneNumber,
                      ],
                      inputFormatters: <TextInputFormatter>[
                        FilteringTextInputFormatter.digitsOnly,
                        LengthLimitingTextInputFormatter(10),
                      ],
                      style: modeTheme.typography.title.copyWith(
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                      decoration: InputDecoration(
                        hintText: l10n.authMobileNumberHint,
                        errorText: _validationError,
                        filled: true,
                        fillColor: modeTheme.surfaceMuted,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: SellOxSpacing.md,
                          vertical: SellOxSpacing.lg,
                        ),
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(SellOxRadius.md),
                          borderSide: BorderSide(color: modeTheme.borderSubtle),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(SellOxRadius.md),
                          borderSide: BorderSide(color: modeTheme.borderSubtle),
                        ),
                        focusedBorder: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(SellOxRadius.md),
                          borderSide: BorderSide(
                            color: modeTheme.primary,
                            width: 1.5,
                          ),
                        ),
                      ),
                      onChanged: (_) {
                        if (_validationError != null) {
                          setState(() => _validationError = null);
                        }
                        if (flowState.errorFailure != null ||
                            flowState.googleUnavailable) {
                          ref
                              .read(authFlowControllerProvider.notifier)
                              .clearError();
                        }
                      },
                      onFieldSubmitted: (_) => unawaited(_submitPhone()),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.lg),

              // Send OTP Button
              FilledButton(
                key: LoginScreen.sendOtpButtonKey,
                onPressed: flowState.isBusy ? null : _submitPhone,
                child: flowState.isRequestingOtp
                    ? Row(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          SizedBox(
                            width: 18,
                            height: 18,
                            child: CircularProgressIndicator(
                              strokeWidth: 2,
                              color: modeTheme.onPrimary,
                            ),
                          ),
                          const SizedBox(width: SellOxSpacing.sm),
                          Text(l10n.authSendingOtp),
                        ],
                      )
                    : Text(l10n.authSendOtp),
              ),
              const SizedBox(height: SellOxSpacing.xl),

              // OR divider
              Row(
                children: <Widget>[
                  Expanded(child: Divider(color: modeTheme.borderSubtle)),
                  Padding(
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.md,
                    ),
                    child: Text(
                      l10n.authOr,
                      style: modeTheme.typography.bodySm.copyWith(
                        color: modeTheme.inkMuted,
                      ),
                    ),
                  ),
                  Expanded(child: Divider(color: modeTheme.borderSubtle)),
                ],
              ),
              const SizedBox(height: SellOxSpacing.xl),

              // Google Sign-In Button
              OutlinedButton.icon(
                key: LoginScreen.googleButtonKey,
                onPressed: flowState.isBusy ? null : _submitGoogle,
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(double.infinity, SellOxSpacing.touchMin),
                  side: BorderSide(color: modeTheme.borderStrong),
                  shape: RoundedRectangleBorder(
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                  padding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.lg,
                    vertical: SellOxSpacing.md,
                  ),
                ),
                icon: flowState.isSigningInWithGoogle
                    ? SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: modeTheme.primary,
                        ),
                      )
                    : const Icon(Icons.g_mobiledata_rounded, size: 26),
                label: Text(l10n.authContinueWithGoogle),
              ),

              if (errorMessage != null) ...<Widget>[
                const SizedBox(height: SellOxSpacing.lg),
                _AuthErrorBanner(message: errorMessage),
              ],

              const SizedBox(height: SellOxSpacing.xxl),
              Text(
                l10n.authDpdpNotice,
                style: modeTheme.typography.bodySm.copyWith(
                  color: modeTheme.inkMuted,
                ),
                textAlign: TextAlign.center,
              ),
            ],
          ),
        ),
      ),
    );
  }

  String? _resolveErrorMessage(AuthFlowState flowState, AppLocalizations l10n) {
    if (flowState.googleUnavailable) {
      return l10n.authGoogleUnavailable;
    }
    final failure = flowState.errorFailure;
    if (failure == null) {
      return null;
    }
    if (failure is NetworkFailure) {
      return l10n.authNoInternet;
    }
    if (failure is RateLimitFailure || failure is OtpFailure) {
      final retrySec = failure.retryAfterSeconds;
      if (retrySec != null && retrySec > 0) {
        return l10n.authOtpTooManyAttempts(retrySec);
      }
      return failure.displayMessage.isNotEmpty
          ? failure.displayMessage
          : l10n.errorRateLimited;
    }
    return failure.displayMessage.isNotEmpty
        ? failure.displayMessage
        : l10n.errorGeneric;
  }
}

class _AuthErrorBanner extends StatelessWidget {
  const _AuthErrorBanner({required this.message});

  final String message;

  @override
  Widget build(BuildContext context) {
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    return Semantics(
      liveRegion: true,
      child: Container(
        padding: const EdgeInsets.all(SellOxSpacing.md),
        decoration: BoxDecoration(
          color: isDark
              ? SellOxColors.dangerRedSoftDark
              : SellOxColors.dangerRedSoftLight,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(
            color: SellOxColors.dangerRed.withValues(alpha: 0.4),
          ),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Icon(
              Icons.error_outline_rounded,
              size: 20,
              color: isDark
                  ? SellOxColors.dangerRedTextDark
                  : SellOxColors.dangerRed,
            ),
            const SizedBox(width: SellOxSpacing.sm),
            Expanded(
              child: Text(
                message,
                style: modeTheme.typography.bodySm.copyWith(
                  color: isDark
                      ? SellOxColors.dangerRedTextDark
                      : SellOxColors.dangerRedTextLight,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
