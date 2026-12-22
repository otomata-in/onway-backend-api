import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

/// Short video attachment slot enforcing `<= 60s`, `<= 100 MB`, MP4/MOV/WebM, max 1 (`P2-APP-04`).
class ShortVideoSlot extends StatelessWidget {
  const ShortVideoSlot({
    super.key,
    this.attachedVideo,
    this.validationError,
    required this.onPickVideo,
    this.onRemoveVideo,
    this.locale,
  });

  final VideoAttachmentDescriptor? attachedVideo;
  final VideoAttachmentValidationResult? validationError;
  final VoidCallback onPickVideo;
  final VoidCallback? onRemoveVideo;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final errorMsg =
        validationError != null && !validationError!.isValid
            ? validationError!.messageFor(isMl)
            : null;

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: isDark
            ? SellOxColors.surfaceMutedDark
            : SellOxColors.surfaceMutedLight,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(
          color: errorMsg != null
              ? SellOxColors.dangerRed
              : (isDark
                  ? SellOxColors.borderSubtleDark
                  : SellOxColors.borderSubtleLight),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(
                Icons.videocam_outlined,
                size: 20,
                color: ext.primary,
              ),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      isMl
                          ? 'ചെറിയ വീഡിയോ (ഐച്ഛികം)'
                          : 'Short video (optional)',
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.title,
                    ),
                    Text(
                      isMl
                          ? 'പരമാവധി 1 വീഡിയോ · <= 60 സെക്കൻഡ് · <= 100 MB · MP4/MOV/WebM'
                          : 'Max 1 video · <= 60s · <= 100 MB · MP4/MOV/WebM',
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.caption.copyWith(
                        color: isDark
                            ? SellOxColors.inkMutedDark
                            : SellOxColors.inkMutedLight,
                      ),
                    ),
                  ],
                ),
              ),
              if (attachedVideo == null)
                TextButton.icon(
                  onPressed: onPickVideo,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  icon: const Icon(Icons.add_rounded, size: 18),
                  label: Text(isMl ? 'ചേർക്കുക' : 'Attach'),
                )
              else if (onRemoveVideo != null)
                IconButton(
                  onPressed: onRemoveVideo,
                  tooltip: isMl ? 'വീഡിയോ നീക്കം ചെയ്യുക' : 'Remove video',
                  constraints: const BoxConstraints(
                    minWidth: SellOxSpacing.touchMin,
                    minHeight: SellOxSpacing.touchMin,
                  ),
                  icon: const Icon(Icons.delete_outline_rounded),
                ),
            ],
          ),
          if (attachedVideo != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Row(
              children: <Widget>[
                const Icon(
                  Icons.check_circle_outline_rounded,
                  size: 16,
                  color: SellOxColors.verifiedGreen,
                ),
                const SizedBox(width: SellOxSpacing.xs),
                Expanded(
                  child: Text(
                    '${attachedVideo!.fileName} · ${attachedVideo!.durationSeconds.round()}s · ${attachedVideo!.sizeMegabytes.toStringAsFixed(1)} MB',
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.bodySm,
                  ),
                ),
              ],
            ),
          ],
          if (errorMsg != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Semantics(
              liveRegion: true,
              child: Text(
                errorMsg,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.bodySm.copyWith(
                  color: isDark
                      ? SellOxColors.dangerRedTextDark
                      : SellOxColors.dangerRedTextLight,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}

