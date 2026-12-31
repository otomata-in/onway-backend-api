import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:package_info_plus/package_info_plus.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/review/review_prompt_service.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/features/settings/presentation/settings_strings.dart';

/// Opens the in-app feedback bottom sheet.
Future<void> showSendFeedbackSheet(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (_) => const SendFeedbackSheet(),
  );
}

enum _FeedbackCategory {
  bug('BUG'),
  idea('IDEA'),
  praise('PRAISE'),
  other('OTHER');

  const _FeedbackCategory(this.wireValue);
  final String wireValue;

  String label(SettingsStrings s) {
    return switch (this) {
      _FeedbackCategory.bug => s.feedbackCategoryBug,
      _FeedbackCategory.idea => s.feedbackCategoryIdea,
      _FeedbackCategory.praise => s.feedbackCategoryPraise,
      _FeedbackCategory.other => s.feedbackCategoryOther,
    };
  }
}

/// Bottom sheet allowing users to submit categorized feedback (`POST /v1/app-feedback`).
class SendFeedbackSheet extends ConsumerStatefulWidget {
  const SendFeedbackSheet({super.key});

  @override
  ConsumerState<SendFeedbackSheet> createState() => _SendFeedbackSheetState();
}

class _SendFeedbackSheetState extends ConsumerState<SendFeedbackSheet> {
  final TextEditingController _messageController = TextEditingController();
  _FeedbackCategory _category = _FeedbackCategory.idea;
  int? _rating;
  bool _isSubmitting = false;
  bool _submitted = false;
  String? _errorText;

  @override
  void dispose() {
    _messageController.dispose();
    super.dispose();
  }

  Future<void> _submit(SettingsStrings s, String localeCode) async {
    final message = _messageController.text.trim();
    if (message.length < 3) {
      setState(() => _errorText = s.feedbackMessageTooShort);
      return;
    }

    setState(() {
      _isSubmitting = true;
      _errorText = null;
    });

    try {
      String appVersion = 'unknown';
      try {
        final info = await PackageInfo.fromPlatform();
        appVersion = '${info.version}+${info.buildNumber}';
      } on Object {
        // Leave fallback version string.
      }

      final payload = <String, Object?>{
        'category': _category.wireValue,
        if (_rating != null) 'rating': _rating,
        'message': message,
        'appVersion': appVersion,
        'platform': 'android',
        'locale': localeCode,
      };

      await ref.read(apiDioProvider).post<Object?>(
            Endpoints.appFeedback,
            data: payload,
          );

      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _submitted = true;
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _isSubmitting = false;
        _errorText = s.feedbackError;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final s = SettingsStrings.of(AppLocalizations.of(context));
    final modeTheme = SellOxModeThemeExtension.of(context);
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;

    return Padding(
      padding: EdgeInsets.only(
        left: SellOxSpacing.lg,
        right: SellOxSpacing.lg,
        top: SellOxSpacing.lg,
        bottom: bottomInset + SellOxSpacing.lg,
      ),
      child: SingleChildScrollView(
        child: _submitted
            ? _buildSuccess(context, s, modeTheme)
            : _buildForm(context, s, modeTheme, locale.languageCode),
      ),
    );
  }

  Widget _buildSuccess(
    BuildContext context,
    SettingsStrings s,
    SellOxModeThemeExtension modeTheme,
  ) {
    final showRatePrompt = _rating != null && _rating! >= 4;
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        const Icon(
          Icons.check_circle_rounded,
          color: SellOxColors.greatDeal,
          size: 48,
        ),
        const SizedBox(height: SellOxSpacing.md),
        Text(
          s.feedbackSuccessTitle,
          style: modeTheme.typography.h2,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: SellOxSpacing.xs),
        Text(
          s.feedbackSuccessBody,
          style: modeTheme.typography.bodySm,
          textAlign: TextAlign.center,
        ),
        const SizedBox(height: SellOxSpacing.lg),
        if (showRatePrompt) ...<Widget>[
          FilledButton.icon(
            onPressed: () async {
              await openPlayStoreListing();
              if (context.mounted) {
                Navigator.of(context).pop();
              }
            },
            icon: const Icon(Icons.star_rate_rounded),
            label: Text(s.feedbackRateButton),
          ),
          const SizedBox(height: SellOxSpacing.sm),
        ],
        OutlinedButton(
          onPressed: () => Navigator.of(context).pop(),
          child: Text(s.feedbackDone),
        ),
      ],
    );
  }

  Widget _buildForm(
    BuildContext context,
    SettingsStrings s,
    SellOxModeThemeExtension modeTheme,
    String localeCode,
  ) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: <Widget>[
        Text(s.sendFeedbackTitle, style: modeTheme.typography.h2),
        const SizedBox(height: SellOxSpacing.md),
        Text(s.feedbackCategoryLabel, style: modeTheme.typography.badge),
        const SizedBox(height: SellOxSpacing.xs),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: _FeedbackCategory.values.map((cat) {
            return ChoiceChip(
              label: Text(cat.label(s)),
              selected: _category == cat,
              onSelected: _isSubmitting
                  ? null
                  : (_) => setState(() => _category = cat),
            );
          }).toList(growable: false),
        ),
        const SizedBox(height: SellOxSpacing.md),
        Text(s.feedbackRatingLabel, style: modeTheme.typography.badge),
        const SizedBox(height: SellOxSpacing.xs),
        Row(
          children: List<Widget>.generate(5, (index) {
            final star = index + 1;
            final selected = _rating != null && star <= _rating!;
            return IconButton(
              onPressed: _isSubmitting
                  ? null
                  : () => setState(() {
                        _rating = _rating == star ? null : star;
                      }),
              icon: Icon(
                selected ? Icons.star_rounded : Icons.star_border_rounded,
                color: selected ? Colors.amber : modeTheme.inkMuted,
                size: 32,
              ),
              tooltip: '$star',
            );
          }),
        ),
        const SizedBox(height: SellOxSpacing.sm),
        TextField(
          controller: _messageController,
          maxLines: 4,
          minLines: 3,
          enabled: !_isSubmitting,
          decoration: InputDecoration(
            hintText: s.feedbackMessageHint,
            border: const OutlineInputBorder(),
            errorText: _errorText,
          ),
          onChanged: (_) {
            if (_errorText != null) {
              setState(() => _errorText = null);
            }
          },
        ),
        const SizedBox(height: SellOxSpacing.lg),
        FilledButton(
          onPressed: _isSubmitting ? null : () => _submit(s, localeCode),
          child: _isSubmitting
              ? const SizedBox(
                  width: 20,
                  height: 20,
                  child: CircularProgressIndicator(strokeWidth: 2),
                )
              : Text(s.feedbackSubmit),
        ),
      ],
    );
  }
}
