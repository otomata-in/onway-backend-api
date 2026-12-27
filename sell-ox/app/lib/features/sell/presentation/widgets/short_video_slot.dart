import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/sell/domain/sell_p2_models.dart';

/// Short video attachment slot enforcing `<= 30s`, auto-compressed `<= 30 MB`
/// (hard exception cap `<= 50 MB`), plus optional YouTube video link.
class ShortVideoSlot extends StatefulWidget {
  const ShortVideoSlot({
    super.key,
    this.attachedVideo,
    this.validationError,
    required this.onPickVideo,
    this.onRemoveVideo,
    this.isCompressing = false,
    this.compressionProgress = 0,
    this.compressionTierLabel,
    this.onCancelCompression,
    this.compressionSummary,
    this.youtubeUrl,
    this.onYoutubeUrlChanged,
    this.locale,
  });

  final VideoAttachmentDescriptor? attachedVideo;
  final VideoAttachmentValidationResult? validationError;
  final VoidCallback onPickVideo;
  final VoidCallback? onRemoveVideo;
  final bool isCompressing;
  final double compressionProgress;
  final String? compressionTierLabel;
  final VoidCallback? onCancelCompression;
  final String? compressionSummary;
  final String? youtubeUrl;
  final ValueChanged<String?>? onYoutubeUrlChanged;
  final Locale? locale;

  @override
  State<ShortVideoSlot> createState() => _ShortVideoSlotState();
}

class _ShortVideoSlotState extends State<ShortVideoSlot> {
  late final TextEditingController _ytController;
  String? _ytError;

  @override
  void initState() {
    super.initState();
    _ytController = TextEditingController(text: widget.youtubeUrl ?? '');
  }

  @override
  void didUpdateWidget(covariant ShortVideoSlot oldWidget) {
    super.didUpdateWidget(oldWidget);
    final incoming = widget.youtubeUrl ?? '';
    if (incoming != _ytController.text && _ytError == null) {
      _ytController.text = incoming;
    }
  }

  @override
  void dispose() {
    _ytController.dispose();
    super.dispose();
  }

  void _handleYoutubeChanged(String raw, bool isMl) {
    final trimmed = raw.trim();
    if (trimmed.isEmpty) {
      setState(() => _ytError = null);
      widget.onYoutubeUrlChanged?.call(null);
      return;
    }
    final parsed = ExternalVideoUrlParser.parse(trimmed);
    if (parsed == null) {
      setState(() {
        _ytError = isMl
            ? 'ശരിയായ YouTube, Instagram Reel, അല്ലെങ്കിൽ Facebook വീഡിയോ ലിങ്ക് നൽകുക'
            : 'Enter a valid YouTube, Instagram Reel, or Facebook video link';
      });
      return;
    }
    setState(() => _ytError = null);
    widget.onYoutubeUrlChanged?.call(parsed.normalizedUrl);
  }

  IconData _iconForPlatform(ExternalVideoPlatform? platform) {
    return switch (platform) {
      ExternalVideoPlatform.youtube => Icons.play_circle_outline_rounded,
      ExternalVideoPlatform.instagram => Icons.video_collection_outlined,
      ExternalVideoPlatform.facebook => Icons.ondemand_video_rounded,
      null => Icons.link_rounded,
    };
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final errorMsg =
        widget.validationError != null && !widget.validationError!.isValid
            ? widget.validationError!.messageFor(isMl)
            : null;
    final mutedColor = isDark
        ? SellOxColors.inkMutedDark
        : SellOxColors.inkMutedLight;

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
                          ? '<= 30 സെക്കൻഡ് · ഓട്ടോ കംപ്രസ് <= 30 MB (പരമാവധി 50 MB)'
                          : '<= 30s · auto-compressed <= 30 MB (max 50 MB)',
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.caption.copyWith(color: mutedColor),
                    ),
                  ],
                ),
              ),
              if (widget.isCompressing)
                TextButton(
                  onPressed: widget.onCancelCompression,
                  child: Text(isMl ? 'റദ്ദാക്കുക' : 'Cancel'),
                )
              else if (widget.attachedVideo == null)
                TextButton.icon(
                  onPressed: widget.onPickVideo,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  icon: const Icon(Icons.add_rounded, size: 18),
                  label: Text(isMl ? 'ചേർക്കുക' : 'Attach'),
                )
              else if (widget.onRemoveVideo != null)
                IconButton(
                  onPressed: widget.onRemoveVideo,
                  tooltip: isMl ? 'വീഡിയോ നീക്കം ചെയ്യുക' : 'Remove video',
                  constraints: const BoxConstraints(
                    minWidth: SellOxSpacing.touchMin,
                    minHeight: SellOxSpacing.touchMin,
                  ),
                  icon: const Icon(Icons.delete_outline_rounded),
                ),
            ],
          ),
          if (widget.isCompressing) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            LinearProgressIndicator(
              value: widget.compressionProgress > 0
                  ? (widget.compressionProgress / 100.0).clamp(0.0, 1.0)
                  : null,
              borderRadius: BorderRadius.circular(SellOxRadius.pill),
            ),
            const SizedBox(height: 6),
            Text(
              isMl
                  ? 'വീഡിയോ ഒപ്റ്റിമൈസ് ചെയ്യുന്നു… ${widget.compressionProgress.round()}% (${widget.compressionTierLabel ?? '720p'})'
                  : 'Optimizing video for faster upload… ${widget.compressionProgress.round()}% (${widget.compressionTierLabel ?? '720p'})',
              style: ext.typography.caption.copyWith(color: mutedColor),
            ),
          ],
          if (widget.attachedVideo != null && !widget.isCompressing) ...<Widget>[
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
                    '${widget.attachedVideo!.fileName} · ${widget.attachedVideo!.durationSeconds.round()}s · ${widget.attachedVideo!.sizeMegabytes.toStringAsFixed(1)} MB',
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.bodySm,
                  ),
                ),
              ],
            ),
            if (widget.compressionSummary != null) ...<Widget>[
              const SizedBox(height: 4),
              Text(
                widget.compressionSummary!,
                style: ext.typography.caption.copyWith(
                  color: SellOxColors.verifiedGreen,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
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
          if (widget.onYoutubeUrlChanged != null) ...<Widget>[
            const SizedBox(height: SellOxSpacing.md),
            Builder(
              builder: (_) {
                final parsedLink = ExternalVideoUrlParser.parse(_ytController.text);
                return Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    TextField(
                      key: const ValueKey<String>('sell_youtube_video_url_input'),
                      controller: _ytController,
                      keyboardType: TextInputType.url,
                      decoration: InputDecoration(
                        isDense: true,
                        prefixIcon: Icon(
                          _iconForPlatform(parsedLink?.platform),
                          size: 20,
                        ),
                        labelText: isMl
                            ? 'അല്ലെങ്കിൽ YouTube / Instagram / Facebook ലിങ്ക്'
                            : 'Or YouTube / Instagram / Facebook link',
                        hintText: 'https://youtu.be/... · instagram.com/reel/...',
                        helperText: isMl
                            ? 'ഏത് ദൈർഘ്യമുള്ള വീഡിയോയും അനുവദനീയം (ഐച്ഛികം)'
                            : 'Any video length allowed (optional)',
                        errorText: _ytError,
                        border: OutlineInputBorder(
                          borderRadius: BorderRadius.circular(SellOxRadius.sm),
                        ),
                        suffixIcon: _ytController.text.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear_rounded, size: 18),
                                onPressed: () {
                                  _ytController.clear();
                                  setState(() => _ytError = null);
                                  widget.onYoutubeUrlChanged?.call(null);
                                },
                              )
                            : null,
                      ),
                      onChanged: (raw) => _handleYoutubeChanged(raw, isMl),
                    ),
                    if (parsedLink != null && _ytError == null) ...<Widget>[
                      const SizedBox(height: 6),
                      Row(
                        children: <Widget>[
                          const Icon(
                            Icons.verified_rounded,
                            size: 14,
                            color: SellOxColors.verifiedGreen,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            '${parsedLink.label} linked',
                            style: ext.typography.caption.copyWith(
                              color: SellOxColors.verifiedGreen,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ],
                  ],
                );
              },
            ),
          ],
        ],
      ),
    );
  }
}
