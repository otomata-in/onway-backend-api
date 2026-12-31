import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

/// Bilingual (`en` / `ml`) voice description button helper (`P2-APP-04`).
///
/// Maps the active language to `en_IN` or `ml_IN` and emits the locale code
/// when toggled so the host screen can connect to speech recognition.
class VoiceDescriptionButton extends StatelessWidget {
  const VoiceDescriptionButton({
    super.key,
    required this.isListening,
    required this.onToggle,
    this.isMl = false,
    this.onLocaleChanged,
  });

  final bool isListening;
  final ValueChanged<String> onToggle;
  final bool isMl;
  final ValueChanged<bool>? onLocaleChanged;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final l10n = AppLocalizations.of(context);
    final localeId = VoiceDescriptionHelper.speechLocaleId(isMl);
    final label = VoiceDescriptionHelper.buttonLabel(
      l10n,
      isListening: isListening,
    );

    return Wrap(
      spacing: SellOxSpacing.sm,
      runSpacing: SellOxSpacing.xs,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: <Widget>[
        Semantics(
          button: true,
          toggled: isListening,
          label: '$label ($localeId)',
          child: OutlinedButton.icon(
            onPressed: () => onToggle(localeId),
            style: OutlinedButton.styleFrom(
              foregroundColor:
                  isListening ? SellOxColors.dangerRed : ext.primary,
              side: BorderSide(
                color: isListening ? SellOxColors.dangerRed : ext.primary,
              ),
              minimumSize: const Size(
                SellOxSpacing.touchMin,
                SellOxSpacing.touchMin,
              ),
            ),
            icon: Icon(
              isListening ? Icons.stop_circle_outlined : Icons.mic_none_rounded,
              size: 20,
            ),
            label: Text(
              label,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ),
        ),
        if (onLocaleChanged != null)
          FilterChip(
            selected: isMl,
            onSelected: onLocaleChanged,
            label: Text(VoiceDescriptionHelper.languageLabel(l10n, isMl: isMl)),
            avatar: const Icon(Icons.translate_rounded, size: 16),
          ),
      ],
    );
  }
}

