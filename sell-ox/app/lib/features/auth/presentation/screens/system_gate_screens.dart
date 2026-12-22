import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/auth/auth_state.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Blocking `/force-update` gate shown when `GET /v1/meta/version` reports
/// `forceUpdate: true` (`07 §4.3`, `08 §1.8`).
class ForceUpdateScreen extends StatelessWidget {
  const ForceUpdateScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(SellOxSpacing.xxl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Container(
                  width: 68,
                  height: 68,
                  decoration: BoxDecoration(
                    color: modeTheme.primarySoft,
                    shape: BoxShape.circle,
                  ),
                  child: Icon(
                    Icons.system_update_rounded,
                    size: 34,
                    color: modeTheme.primary,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.xl),
                Text(
                  l10n.forceUpdateTitle,
                  style: modeTheme.typography.h1,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  l10n.forceUpdateBody,
                  style: modeTheme.typography.body.copyWith(
                    color: modeTheme.inkSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.xxl),
                FilledButton.icon(
                  onPressed: () {
                    // Store launch URL wired via url_launcher in release build.
                  },
                  icon: const Icon(Icons.open_in_new_rounded, size: 18),
                  label: Text(l10n.forceUpdateButton),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Blocking `/suspended` gate shown when `authStateProvider` is [AuthSuspended]
/// (`07 §4.3`, `08 §1.6`).
class SuspendedAccountScreen extends ConsumerWidget {
  const SuspendedAccountScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final auth = ref.watch(authStateProvider);
    final reason = auth is AuthSuspended ? auth.reasonMessage : null;

    return Scaffold(
      backgroundColor: modeTheme.canvas,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(SellOxSpacing.xxl),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Container(
                  width: 68,
                  height: 68,
                  decoration: const BoxDecoration(
                    color: SellOxColors.dangerRedSoftLight,
                    shape: BoxShape.circle,
                  ),
                  child: const Icon(
                    Icons.block_rounded,
                    size: 34,
                    color: SellOxColors.dangerRed,
                  ),
                ),
                const SizedBox(height: SellOxSpacing.xl),
                Text(
                  l10n.suspendedTitle,
                  style: modeTheme.typography.h1,
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.md),
                Text(
                  reason != null && reason.isNotEmpty
                      ? reason
                      : l10n.suspendedBody,
                  style: modeTheme.typography.body.copyWith(
                    color: modeTheme.inkSecondary,
                  ),
                  textAlign: TextAlign.center,
                ),
                const SizedBox(height: SellOxSpacing.xxl),
                FilledButton(
                  onPressed: () {
                    // Grievance Officer support link wired in Phase 1.
                  },
                  child: Text(l10n.suspendedContactGrievance),
                ),
                const SizedBox(height: SellOxSpacing.md),
                TextButton(
                  onPressed: () {
                    ref.read(authStateProvider.notifier).logout();
                  },
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  child: Text(l10n.suspendedBackToGuest),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
