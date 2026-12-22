import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/app_failure.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/auth/application/auth_controller.dart';

/// 6-digit OTP verification screen (`/login/otp`, `08 §3`).
class OtpVerifyScreen extends ConsumerStatefulWidget {
  const OtpVerifyScreen({
    super.key,
    required this.challengeId,
    required this.maskedPhone,
    this.fromRoute,
    this.purpose = 'LOGIN',
    this.initialResendAfterSec = 60,
    this.expiresAtIso,
  });

  static const Key otpFieldKey = ValueKey<String>('otp_input_field');
  static const Key verifyButtonKey = ValueKey<String>('otp_verify_btn');
  static const Key resendButtonKey = ValueKey<String>('otp_resend_btn');
  static const Key googleFallbackKey =
      ValueKey<String>('otp_google_fallback_btn');

  final String challengeId;
  final String maskedPhone;
  final String? fromRoute;
  final String purpose;
  final int initialResendAfterSec;
  final String? expiresAtIso;

  @override
  ConsumerState<OtpVerifyScreen> createState() => _OtpVerifyScreenState();
}

class _OtpVerifyScreenState extends ConsumerState<OtpVerifyScreen> {
  final TextEditingController _otpController = TextEditingController();
  final FocusNode _focusNode = FocusNode();
  Timer? _countdownTimer;

  late String _activeChallengeId;
  late String _activeMaskedPhone;
  late int _resendRemaining;
  late int _expiryRemaining;
  int _lockoutRemaining = 0;

  @override
  void initState() {
    super.initState();
    _activeChallengeId = widget.challengeId;
    _activeMaskedPhone = widget.maskedPhone;
    _resendRemaining = widget.initialResendAfterSec.clamp(0, 600);
    _expiryRemaining = _computeInitialExpiry(widget.expiresAtIso);
    _startTimer();
  }

  int _computeInitialExpiry(String? iso) {
    if (iso == null || iso.isEmpty) {
      return 300;
    }
    final parsed = DateTime.tryParse(iso)?.toUtc();
    if (parsed == null) {
      return 300;
    }
    final diff = parsed.difference(DateTime.now().toUtc()).inSeconds;
    return diff.clamp(0, 3600);
  }

  void _startTimer() {
    _countdownTimer?.cancel();
    _countdownTimer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      if (_resendRemaining == 0 &&
          _expiryRemaining == 0 &&
          _lockoutRemaining == 0) {
        return;
      }
      setState(() {
        if (_resendRemaining > 0) _resendRemaining--;
        if (_expiryRemaining > 0) _expiryRemaining--;
        if (_lockoutRemaining > 0) _lockoutRemaining--;
      });
    });
  }

  @override
  void dispose() {
    _countdownTimer?.cancel();
    _otpController.dispose();
    _focusNode.dispose();
    super.dispose();
  }

  String? get _safeFrom =>
      DeepLinkNormalizer.sanitizeInternalRedirect(widget.fromRoute);

  Future<void> _verifyOtp() async {
    final otp = _otpController.text.trim();
    if (otp.length != 6) {
      return;
    }
    final result = await ref.read(authFlowControllerProvider.notifier).verifyOtp(
          challengeId: _activeChallengeId,
          otp: otp,
        );
    if (!mounted) {
      return;
    }
    if (result != null) {
      context.go(_safeFrom ?? RoutePaths.explore);
      return;
    }

    final flow = ref.read(authFlowControllerProvider);
    if (flow.otpLocked) {
      setState(() {
        _lockoutRemaining = flow.rateLimitSeconds ?? 60;
      });
    } else if (flow.errorFailure is OtpFailure) {
      _otpController.clear();
      _focusNode.requestFocus();
    }
  }

  Future<void> _resendOtp() async {
    final phone = ref.read(authFlowControllerProvider).lastPhoneE164;
    if (phone == null || phone.isEmpty) {
      if (context.canPop()) {
        context.pop();
      } else {
        context.go(RoutePaths.login);
      }
      return;
    }
    final challenge = await ref
        .read(authFlowControllerProvider.notifier)
        .requestOtp(phoneE164: phone, purpose: widget.purpose);
    if (!mounted || challenge == null) {
      return;
    }
    setState(() {
      _activeChallengeId = challenge.challengeId;
      _activeMaskedPhone = challenge.maskedPhone.isNotEmpty
          ? challenge.maskedPhone
          : _activeMaskedPhone;
      _resendRemaining = challenge.resendAfterSec.clamp(0, 600);
      _expiryRemaining = challenge.expiresAt
          .toUtc()
          .difference(DateTime.now().toUtc())
          .inSeconds
          .clamp(0, 3600);
      _lockoutRemaining = 0;
    });
    _otpController.clear();
    _focusNode.requestFocus();
  }

  String _formatMmSs(int seconds) {
    final m = (seconds ~/ 60).toString().padLeft(2, '0');
    final s = (seconds % 60).toString().padLeft(2, '0');
    return '$m:$s';
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final flowState = ref.watch(authFlowControllerProvider);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final isExpired = flowState.otpExpired || _expiryRemaining == 0;
    final isLocked = flowState.otpLocked && _lockoutRemaining > 0;
    final canVerify = !flowState.isBusy &&
        !isExpired &&
        !isLocked &&
        _otpController.text.length == 6;

    final errorText = _resolveOtpError(flowState, l10n);

    return Scaffold(
      backgroundColor: modeTheme.surface,
      appBar: AppBar(
        leading: IconButton(
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go(RoutePaths.login);
            }
          },
          icon: const Icon(Icons.arrow_back_rounded),
          tooltip: l10n.actionBack,
        ),
        title: Text(l10n.authOtpTitle),
      ),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Text(
                l10n.authOtpSentTo(
                  _activeMaskedPhone.isNotEmpty
                      ? _activeMaskedPhone
                      : 'your phone',
                ),
                style: modeTheme.typography.body.copyWith(
                  color: modeTheme.inkSecondary,
                ),
              ),
              const SizedBox(height: SellOxSpacing.sm),
              if (!isExpired)
                Text(
                  l10n.authOtpExpiresIn(_formatMmSs(_expiryRemaining)),
                  style: modeTheme.typography.bodySm.copyWith(
                    color: modeTheme.inkMuted,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
                    ],
                  ),
                ),
              const SizedBox(height: SellOxSpacing.xl),

              // 6-Digit OTP Input
              TextFormField(
                key: OtpVerifyScreen.otpFieldKey,
                controller: _otpController,
                focusNode: _focusNode,
                autofocus: true,
                enabled: !flowState.isBusy && !isLocked,
                keyboardType: TextInputType.number,
                textAlign: TextAlign.center,
                autofillHints: const <String>[AutofillHints.oneTimeCode],
                inputFormatters: <TextInputFormatter>[
                  FilteringTextInputFormatter.digitsOnly,
                  LengthLimitingTextInputFormatter(6),
                ],
                style: modeTheme.typography.mono.copyWith(
                  fontSize: 28,
                  letterSpacing: 12,
                  fontFeatures: const <FontFeature>[
                    FontFeature.tabularFigures(),
                  ],
                ),
                decoration: InputDecoration(
                  hintText: '••••••',
                  filled: true,
                  fillColor: modeTheme.surfaceMuted,
                  contentPadding: const EdgeInsets.symmetric(
                    horizontal: SellOxSpacing.lg,
                    vertical: SellOxSpacing.xl,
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
                      width: 2,
                    ),
                  ),
                ),
                onChanged: (value) {
                  setState(() {});
                  if (value.length == 6 && !isExpired && !isLocked) {
                    unawaited(_verifyOtp());
                  }
                },
              ),

              if (errorText != null) ...<Widget>[
                const SizedBox(height: SellOxSpacing.lg),
                Semantics(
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
                            errorText,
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
                ),
              ],

              const SizedBox(height: SellOxSpacing.xl),

              // Verify CTA
              FilledButton(
                key: OtpVerifyScreen.verifyButtonKey,
                onPressed: canVerify ? _verifyOtp : null,
                child: flowState.isVerifyingOtp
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
                          Text(l10n.authOtpVerifying),
                        ],
                      )
                    : Text(l10n.authOtpVerifyButton),
              ),

              const SizedBox(height: SellOxSpacing.lg),

              // Resend countdown or button
              Center(
                child: _resendRemaining > 0 && !isExpired
                    ? Text(
                        l10n.authOtpResendIn(_resendRemaining),
                        style: modeTheme.typography.bodySm.copyWith(
                          color: modeTheme.inkSecondary,
                          fontFeatures: const <FontFeature>[
                            FontFeature.tabularFigures(),
                          ],
                        ),
                      )
                    : TextButton(
                        key: OtpVerifyScreen.resendButtonKey,
                        onPressed: flowState.isBusy ? null : _resendOtp,
                        style: TextButton.styleFrom(
                          minimumSize: const Size(
                            SellOxSpacing.touchMin,
                            SellOxSpacing.touchMin,
                          ),
                        ),
                        child: Text(l10n.authOtpResendButton),
                      ),
              ),

              if (flowState.otpLocked) ...<Widget>[
                const SizedBox(height: SellOxSpacing.md),
                OutlinedButton(
                  key: OtpVerifyScreen.googleFallbackKey,
                  onPressed: () {
                    context.go(
                      RoutePaths.loginWithFrom(_safeFrom),
                    );
                  },
                  style: OutlinedButton.styleFrom(
                    minimumSize:
                        const Size(double.infinity, SellOxSpacing.touchMin),
                  ),
                  child: Text(l10n.authUseGoogleInstead),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }

  String? _resolveOtpError(AuthFlowState flowState, AppLocalizations l10n) {
    if (flowState.otpLocked) {
      final sec = _lockoutRemaining > 0
          ? _lockoutRemaining
          : (flowState.rateLimitSeconds ?? 60);
      return l10n.authOtpTooManyAttempts(sec);
    }
    if (flowState.otpExpired) {
      return l10n.authOtpExpired;
    }
    final failure = flowState.errorFailure;
    if (failure == null) {
      return null;
    }
    if (failure is OtpFailure) {
      final rem = flowState.remainingAttempts;
      if (rem != null) {
        return l10n.authOtpInvalidAttempts(rem);
      }
      return failure.displayMessage.isNotEmpty
          ? failure.displayMessage
          : l10n.authOtpInvalid;
    }
    return failure.displayMessage.isNotEmpty
        ? failure.displayMessage
        : l10n.errorGeneric;
  }
}
