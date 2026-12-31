import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/search/domain/search_p2_models.dart';
import 'package:sellox/features/search/presentation/search_strings.dart';

/// Visual image search picker / state card (`P2-APP-02`).
class SxVisualSearchCard extends StatelessWidget {
  const SxVisualSearchCard({
    super.key,
    required this.state,
    required this.onPickImage,
    this.onClear,
    this.onRetry,
    this.locale,
  });

  final VisualSearchState state;
  final VoidCallback onPickImage;
  final VoidCallback? onClear;
  final VoidCallback? onRetry;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final activeLocale = locale ?? Localizations.localeOf(context);
    final strings = SearchStrings.forLocale(activeLocale);

    final title = strings.photoCardTitle;
    final subtitle = switch (state.status) {
      VisualSearchStatus.idle => strings.photoIdleSubtitle,
      VisualSearchStatus.picking => strings.photoPickingSubtitle,
      VisualSearchStatus.analyzing => strings.photoAnalyzingSubtitle,
      VisualSearchStatus.ready => state.matchedCategoryHint != null
          ? strings.photoMatchedCategory(state.matchedCategoryHint!)
          : (state.selectedImageLabel ?? strings.photoReadySubtitle),
      VisualSearchStatus.error =>
        state.errorMessage ?? strings.photoErrorSubtitle,
    };

    final isBusy = state.status == VisualSearchStatus.picking ||
        state.status == VisualSearchStatus.analyzing;
    final isError = state.status == VisualSearchStatus.error;

    return Semantics(
      container: true,
      label: '$title. $subtitle',
      child: Container(
        padding: const EdgeInsets.all(SellOxSpacing.md),
        decoration: BoxDecoration(
          color: isError
              ? (Theme.of(context).brightness == Brightness.dark
                  ? SellOxColors.dangerRedSoftDark
                  : SellOxColors.dangerRedSoftLight)
              : ext.surface,
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          border: Border.all(
            color: isError ? SellOxColors.dangerRed : ext.borderSubtle,
          ),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: <Widget>[
                Container(
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    color: ext.primarySoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.sm),
                  ),
                  child: isBusy
                      ? Padding(
                          padding: const EdgeInsets.all(10),
                          child: CircularProgressIndicator(
                            strokeWidth: 2.2,
                            color: ext.primary,
                          ),
                        )
                      : Icon(
                          isError
                              ? Icons.error_outline_rounded
                              : Icons.image_search_rounded,
                          color: isError ? SellOxColors.dangerRed : ext.primary,
                        ),
                ),
                const SizedBox(width: SellOxSpacing.sm),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        title,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.title,
                      ),
                      const SizedBox(height: 2),
                      Text(
                        subtitle,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.bodySm,
                      ),
                    ],
                  ),
                ),
                if (onClear != null && state.status != VisualSearchStatus.idle)
                  IconButton(
                    key: const ValueKey<String>('visual_search_clear_button'),
                    tooltip: strings.photoClearTooltip,
                    constraints: const BoxConstraints(
                      minWidth: SellOxSpacing.touchMin,
                      minHeight: SellOxSpacing.touchMin,
                    ),
                    icon: const Icon(Icons.close_rounded, size: 20),
                    onPressed: onClear,
                  ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.xs,
              children: <Widget>[
                if (isError && onRetry != null)
                  FilledButton.icon(
                    key: const ValueKey<String>('visual_search_retry_button'),
                    onPressed: onRetry,
                    style: FilledButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    icon: const Icon(Icons.refresh_rounded, size: 18),
                    label: Text(strings.retry),
                  )
                else
                  OutlinedButton.icon(
                    key: const ValueKey<String>('visual_search_pick_button'),
                    onPressed: isBusy ? null : onPickImage,
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    icon: const Icon(Icons.add_a_photo_outlined, size: 18),
                    label: Text(
                      strings.photoChooseButton,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Voice search trigger button with explicit `en-IN` / `ml-IN` locale tag
/// (`>= 48dp` target, `P2-APP-02`).
class SxVoiceSearchButton extends StatelessWidget {
  const SxVoiceSearchButton({
    super.key,
    required this.localeTag,
    required this.onTap,
    this.isListening = false,
    this.onToggleLocale,
  });

  final VoiceSearchLocaleTag localeTag;
  final VoidCallback onTap;
  final bool isListening;
  final VoidCallback? onToggleLocale;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final strings = SearchStrings.forLocale(
      Locale(localeTag == VoiceSearchLocaleTag.mlIn ? 'ml' : 'en'),
    );
    final tooltip = isListening
        ? strings.voiceListening
        : strings.voiceSearchTitle(localeTag.bcp47);

    return Row(
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Semantics(
          button: true,
          label: tooltip,
          child: Material(
            color: isListening ? ext.ctaBg : ext.surface,
            borderRadius: BorderRadius.circular(SellOxRadius.pill),
            child: InkWell(
              key: const ValueKey<String>('voice_search_trigger_button'),
              onTap: onTap,
              borderRadius: BorderRadius.circular(SellOxRadius.pill),
              child: Container(
                constraints: const BoxConstraints(
                  minWidth: SellOxSpacing.touchMin,
                  minHeight: SellOxSpacing.touchMin,
                ),
                padding: const EdgeInsets.symmetric(horizontal: 12),
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  border: Border.all(
                    color: isListening ? ext.ctaBg : ext.borderSubtle,
                  ),
                ),
                child: Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Icon(
                      isListening ? Icons.mic_rounded : Icons.mic_none_rounded,
                      size: 20,
                      color: isListening ? ext.onPrimary : ext.primary,
                    ),
                    const SizedBox(width: SellOxSpacing.xs),
                    Text(
                      localeTag.shortLabel,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.badge.copyWith(
                        color: isListening ? ext.onPrimary : ext.inkPrimary,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
        if (onToggleLocale != null) ...<Widget>[
          const SizedBox(width: SellOxSpacing.xs),
          IconButton(
            key: const ValueKey<String>('voice_search_locale_toggle'),
            tooltip: strings.voiceSwitchLanguage,
            constraints: const BoxConstraints(
              minWidth: SellOxSpacing.touchMin,
              minHeight: SellOxSpacing.touchMin,
            ),
            icon: const Icon(Icons.translate_rounded, size: 18),
            onPressed: onToggleLocale,
          ),
        ],
      ],
    );
  }
}
