import 'package:flutter/material.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';

/// Compact non-blocking offline & stale-cache status strip (`07 §2`, `07 §9`).
///
/// Displays localized (`en` / `ml`) offline copy, optional IST-formatted
/// cached-data age (`IstDateFormatter.formatRelative`), and an accessible
/// `>= 48×48dp` retry button.
class SxOfflineBanner extends StatelessWidget {
  const SxOfflineBanner({
    super.key,
    this.isOffline = true,
    this.cachedAt,
    this.now,
    this.isRetrying = false,
    this.onRetry,
    this.customMessage,
  });

  static const Key retryButtonKey = ValueKey<String>('sx_offline_banner_retry');

  final bool isOffline;
  final DateTime? cachedAt;
  final DateTime? now;
  final bool isRetrying;
  final VoidCallback? onRetry;
  final String? customMessage;

  @override
  Widget build(BuildContext context) {
    if (!isOffline) {
      return const SizedBox.shrink();
    }

    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final l10n = Localizations.of<AppLocalizations>(context, AppLocalizations);
    final modeTheme = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;

    final bgColor = isDark
        ? SellOxColors.cautionAmberSoftDark
        : SellOxColors.cautionAmberSoftLight;
    final fgColor = isDark
        ? SellOxColors.cautionAmberTextDark
        : SellOxColors.cautionAmberTextLight;
    final borderColor =
        SellOxColors.cautionAmber.withValues(alpha: isDark ? 0.45 : 0.35);

    final baseMessage = customMessage ??
        l10n?.statusOfflineBanner ??
        (isMl
            ? 'നിങ്ങൾ ഓഫ്‌ലൈനിലാണ്. സേവ് ചെയ്ത വിവരങ്ങൾ കാണിക്കുന്നു.'
            : 'You are offline. Showing cached listings.');

    String fullMessage = baseMessage;
    final timestamp = cachedAt;
    if (timestamp != null) {
      final relativeAge = IstDateFormatter.formatRelative(
        timestamp,
        now: now,
        locale: locale,
      );
      final updatedLabel =
          isMl ? 'പുതുക്കിയത്: $relativeAge' : 'Updated $relativeAge';
      fullMessage = '$baseMessage · $updatedLabel';
    }

    final retryLabel =
        l10n?.actionRetry ?? (isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry');

    return Semantics(
      liveRegion: true,
      container: true,
      child: DecoratedBox(
        decoration: BoxDecoration(
          color: bgColor,
          border: Border(
            bottom: BorderSide(color: borderColor),
          ),
        ),
        child: Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.md,
            vertical: SellOxSpacing.xs,
          ),
          child: Row(
            children: <Widget>[
              Icon(
                Icons.cloud_off_rounded,
                size: 18,
                color: fgColor,
              ),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      fullMessage,
                      style: modeTheme.typography.bodySm.copyWith(
                        color: fgColor,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                    if (onRetry != null)
                      Align(
                        alignment: AlignmentDirectional.centerEnd,
                        child: Semantics(
                          button: true,
                          enabled: !isRetrying,
                          label: retryLabel,
                          child: TextButton(
                            key: retryButtonKey,
                            onPressed: isRetrying ? null : onRetry,
                            style: TextButton.styleFrom(
                              foregroundColor: fgColor,
                              minimumSize: const Size(
                                SellOxSpacing.touchMin,
                                SellOxSpacing.touchMin,
                              ),
                              padding: const EdgeInsets.symmetric(
                                horizontal: SellOxSpacing.md,
                                vertical: SellOxSpacing.xs,
                              ),
                            ),
                            child: isRetrying
                                ? SizedBox(
                                    width: 16,
                                    height: 16,
                                    child: CircularProgressIndicator(
                                      strokeWidth: 2,
                                      color: fgColor,
                                    ),
                                  )
                                : Text(
                                    retryLabel,
                                    style: modeTheme.typography.bodySm.copyWith(
                                      color: fgColor,
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
