import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/sell/domain/mode_conflict_detector.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

/// Card driving AI Photo Draft Auto-Fill (`P2-APP-04`).
///
/// Renders:
/// - `"Auto-fill with AI"` CTA when idle
/// - Polling progress indicator when submitting/polling
/// - `"AI suggested"` confidence chips with apply/apply-all actions when complete
/// - Manual fallback notice on timeout/error with Retry & Continue manually actions
class AiDraftCard extends StatelessWidget {
  const AiDraftCard({
    super.key,
    required this.state,
    required this.onAutoFill,
    required this.onApplySuggestion,
    this.onApplyAll,
    this.onContinueManually,
    this.promptController,
    this.currentModeKey,
    this.isCategoryLocked = false,
    this.canAutoFill = true,
    this.locale,
  });

  final AiDraftState state;
  final VoidCallback onAutoFill;
  final ValueChanged<AiDraftFieldSuggestion> onApplySuggestion;
  final VoidCallback? onApplyAll;
  final VoidCallback? onContinueManually;
  final TextEditingController? promptController;
  final String? currentModeKey;
  final bool isCategoryLocked;
  final bool canAutoFill;
  final Locale? locale;

  static String _prettyFieldLabel(String key) {
    return switch (key) {
      'categoryKey' => 'Category',
      'listingType' => 'Type',
      'condition' => 'Condition',
      'title' => 'Title',
      'description' => 'Description',
      'priceInr' => 'Total Price (₹)',
      'price_per_unit_inr' => 'Price / Unit (₹)',
      'area_value' => 'Area',
      'area_unit' => 'Unit',
      _ => key
          .split('_')
          .where((p) => p.isNotEmpty)
          .map((p) => '${p[0].toUpperCase()}${p.substring(1)}')
          .join(' '),
    };
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';

    final title = isMl ? 'AI ഫോട്ടോ ഡ്രാഫ്റ്റ്' : 'AI Photo Draft';
    final ctaLabel = isMl ? 'AI ഉപയോഗിച്ച് പൂരിപ്പിക്കുക' : 'Auto-fill with AI';

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(SellOxSpacing.md),
      decoration: BoxDecoration(
        color: isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight,
        borderRadius: BorderRadius.circular(SellOxRadius.lg),
        border: Border.all(
          color: state.isManualFallback
              ? SellOxColors.cautionAmber.withValues(alpha: 0.65)
              : ext.primary.withValues(alpha: 0.35),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          Row(
            children: <Widget>[
              Icon(
                Icons.auto_awesome_rounded,
                size: 20,
                color: ext.primary,
              ),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Text(
                  title,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.title,
                ),
              ),
              if (state.status == AiDraftStatus.completed &&
                  state.hasSuggestions &&
                  onApplyAll != null)
                TextButton(
                  onPressed: onApplyAll,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  child: Text(isMl ? 'എല്ലാം ചേർക്കുക' : 'Apply all'),
                ),
            ],
          ),
          const SizedBox(height: SellOxSpacing.sm),
          if (promptController != null && !state.isBusy) ...<Widget>[
            TextField(
              key: const ValueKey<String>('ai_draft_user_prompt_input'),
              controller: promptController,
              maxLines: 2,
              minLines: 1,
              textInputAction: TextInputAction.done,
              style: ext.typography.bodySm,
              decoration: InputDecoration(
                isDense: true,
                prefixIcon: Icon(
                  Icons.edit_note_rounded,
                  size: 20,
                  color: ext.primary,
                ),
                labelText: isMl
                    ? 'കൂടുതൽ വിവരങ്ങൾ നൽകുക (ഐച്ഛികം)'
                    : 'Add quick details for AI (optional)',
                hintText: isMl
                    ? 'ഉദാ: 10 സെന്റ് പ്ലോട്ട് 2 ലക്ഷം/സെന്റ് · iPhone 14 Pro Max 256GB ₹35000'
                    : 'e.g. 10 cent plot 2L/cent · iPhone 14 Pro Max 256GB ₹35,000 · Dell i5 ₹30k',
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(SellOxRadius.sm),
                ),
              ),
            ),
            const SizedBox(height: SellOxSpacing.sm),
          ],
          if (state.status == AiDraftStatus.idle) ...<Widget>[
            Text(
              isMl
                  ? 'ഫോട്ടോകളിൽ നിന്നും നിങ്ങളുടെ കുറിപ്പിൽ നിന്നും വിഭാഗം, തലക്കെട്ട്, വിവരണം, വില, സ്പെക്സ് എന്നിവ AI പൂരിപ്പിക്കും.'
                  : 'AI fills category, title, description, price & specs from your photos and notes.',
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.bodySm.copyWith(
                color: isDark
                    ? SellOxColors.inkSecondaryDark
                    : SellOxColors.inkSecondaryLight,
              ),
            ),
            const SizedBox(height: SellOxSpacing.md),
            SizedBox(
              width: double.infinity,
              child: FilledButton.icon(
                onPressed: canAutoFill ? onAutoFill : null,
                style: FilledButton.styleFrom(
                  backgroundColor: ext.primary,
                  minimumSize: const Size(
                    SellOxSpacing.touchMin,
                    SellOxSpacing.touchMin,
                  ),
                ),
                icon: const Icon(Icons.auto_awesome_rounded, size: 18),
                label: Text(ctaLabel),
              ),
            ),
          ] else if (state.isBusy) ...<Widget>[
            Semantics(
              liveRegion: true,
              child: Row(
                children: <Widget>[
                  SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2.2,
                      color: ext.primary,
                    ),
                  ),
                  const SizedBox(width: SellOxSpacing.sm),
                  Expanded(
                    child: Text(
                      state.status == AiDraftStatus.submitting
                          ? (isMl
                              ? 'ഫോട്ടോകൾ വിശകലനം ചെയ്യുന്നു...'
                              : 'Submitting photos for AI analysis...')
                          : (isMl
                              ? 'നിർദ്ദേശങ്ങൾ തയ്യാറാക്കുന്നു... (${state.pollAttempts})'
                              : 'Analyzing photos... (poll ${state.pollAttempts})'),
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.bodySm,
                    ),
                  ),
                ],
              ),
            ),
            if (onContinueManually != null) ...<Widget>[
              const SizedBox(height: SellOxSpacing.sm),
              Align(
                alignment: AlignmentDirectional.centerEnd,
                child: TextButton(
                  onPressed: onContinueManually,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  child: Text(
                    isMl ? 'സ്വയം എഴുതി തുടരുക' : 'Continue manually',
                  ),
                ),
              ),
            ],
          ] else if (state.status == AiDraftStatus.completed) ...<Widget>[
            Builder(
              builder: (_) {
                final suggestedCat =
                    state.suggestions['categoryKey']?.value.toString() ?? '';
                final suggestedMode = suggestedCat.contains('.')
                    ? suggestedCat.split('.').first
                    : '';
                final activeMode = (currentModeKey ?? '').trim();
                final hasModeMismatch = suggestedMode.isNotEmpty &&
                    activeMode.isNotEmpty &&
                    activeMode != 'all' &&
                    suggestedMode != activeMode;
                if (!hasModeMismatch) {
                  return const SizedBox.shrink();
                }
                final suggestedLabel =
                    ModeConflictDetector.labelForMode(suggestedMode);
                final currentLabel =
                    ModeConflictDetector.labelForMode(activeMode);
                return Padding(
                  padding: const EdgeInsets.only(bottom: SellOxSpacing.sm),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(SellOxSpacing.sm),
                    decoration: BoxDecoration(
                      color: isDark
                          ? SellOxColors.cautionAmberSoftDark
                          : SellOxColors.cautionAmberSoftLight,
                      borderRadius: BorderRadius.circular(SellOxRadius.sm),
                      border: Border.all(
                        color: SellOxColors.cautionAmber.withValues(alpha: 0.6),
                      ),
                    ),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: <Widget>[
                        Icon(
                          Icons.swap_horiz_rounded,
                          size: 18,
                          color: isDark
                              ? SellOxColors.cautionAmberTextDark
                              : SellOxColors.cautionAmberTextLight,
                        ),
                        const SizedBox(width: SellOxSpacing.xs),
                        Expanded(
                          child: Text(
                            isCategoryLocked
                                ? (isMl
                                    ? 'ഈ പരസ്യത്തിന്റെ വിഭാഗം മാറ്റാനാകില്ല. $suggestedLabel-ൽ പുതിയ പരസ്യം സൃഷ്ടിക്കുക.'
                                    : 'Category is locked on published listings. Create a new listing to post in $suggestedLabel.')
                                : (isMl
                                    ? 'ഇത് $currentLabel അല്ല, $suggestedLabel ആണെന്ന് തോന്നുന്നു. മാറാൻ "എല്ലാം ചേർക്കുക" അമർത്തുക.'
                                    : 'Looks like $suggestedLabel instead of $currentLabel. Tap "Apply all" to switch automatically.'),
                            style: ext.typography.caption.copyWith(
                              color: isDark
                                  ? SellOxColors.cautionAmberTextDark
                                  : SellOxColors.cautionAmberTextLight,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              },
            ),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              children: state.suggestions.values.map((suggestion) {
                return ActionChip(
                  onPressed: () => onApplySuggestion(suggestion),
                  avatar: Icon(
                    suggestion.accepted
                        ? Icons.check_circle_rounded
                        : Icons.auto_awesome_rounded,
                    size: 16,
                    color: suggestion.accepted
                        ? SellOxColors.verifiedGreen
                        : ext.primary,
                  ),
                  label: ConstrainedBox(
                    constraints: const BoxConstraints(minHeight: 32),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Flexible(
                          child: Text(
                            '${_prettyFieldLabel(suggestion.fieldKey)}: ${suggestion.value} (${suggestion.confidencePercent}%)',
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                            style: ext.typography.caption.copyWith(
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                  backgroundColor: suggestion.accepted
                      ? (isDark
                          ? SellOxColors.verifiedGreenSoftDark
                          : SellOxColors.verifiedGreenSoftLight)
                      : ext.primarySoft,
                  side: BorderSide(
                    color: suggestion.accepted
                        ? SellOxColors.verifiedGreen.withValues(alpha: 0.5)
                        : ext.primary.withValues(alpha: 0.35),
                  ),
                );
              }).toList(growable: false),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Align(
              alignment: AlignmentDirectional.centerEnd,
              child: TextButton.icon(
                onPressed: canAutoFill ? onAutoFill : null,
                icon: const Icon(Icons.refresh_rounded, size: 16),
                label: Text(isMl ? 'വീണ്ടും തയ്യാറാക്കുക' : 'Regenerate'),
              ),
            ),
          ] else if (state.isManualFallback) ...<Widget>[
            Semantics(
              liveRegion: true,
              child: Container(
                width: double.infinity,
                padding: const EdgeInsets.all(SellOxSpacing.sm),
                decoration: BoxDecoration(
                  color: isDark
                      ? SellOxColors.cautionAmberSoftDark
                      : SellOxColors.cautionAmberSoftLight,
                  borderRadius: BorderRadius.circular(SellOxRadius.sm),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Icon(
                      Icons.info_outline_rounded,
                      size: 18,
                      color: isDark
                          ? SellOxColors.cautionAmberTextDark
                          : SellOxColors.cautionAmberTextLight,
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    Expanded(
                      child: Text(
                        state.status == AiDraftStatus.timeout
                            ? (isMl
                                ? 'AI സമയം കഴിഞ്ഞു. നിങ്ങൾക്ക് വിവരങ്ങൾ സ്വയം പൂരിപ്പിക്കാം.'
                                : 'AI auto-fill timed out. Fill in details manually or retry.')
                            : (state.errorMessage ??
                                (isMl
                                    ? 'AI ഇപ്പോൾ ലഭ്യമല്ല. ദയവായി സ്വയം പൂരിപ്പിക്കുക.'
                                    : 'AI auto-fill failed. Continue manually or retry.')),
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.bodySm.copyWith(
                          color: isDark
                              ? SellOxColors.cautionAmberTextDark
                              : SellOxColors.cautionAmberTextLight,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              children: <Widget>[
                OutlinedButton.icon(
                  onPressed: canAutoFill ? onAutoFill : null,
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  icon: const Icon(Icons.refresh_rounded, size: 18),
                  label: Text(isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry'),
                ),
                if (onContinueManually != null)
                  TextButton(
                    onPressed: onContinueManually,
                    style: TextButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                    ),
                    child: Text(
                      isMl ? 'സ്വയം പൂരിപ്പിക്കുക' : 'Continue manually',
                    ),
                  ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}

