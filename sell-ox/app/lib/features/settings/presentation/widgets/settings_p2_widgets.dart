import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Immutable configuration for overnight IST quiet hours (`P2-APP-08`).
///
/// Defaults to `22:30–07:00 IST`. `SAFETY_ALERT` notifications always bypass
/// quiet hours.
@immutable
class QuietHoursIstConfig {
  const QuietHoursIstConfig({
    this.enabled = true,
    this.startMinutes = defaultStartMinutes,
    this.endMinutes = defaultEndMinutes,
  });

  /// `22:30` IST.
  static const int defaultStartMinutes = 22 * 60 + 30;

  /// `07:00` IST.
  static const int defaultEndMinutes = 7 * 60;

  /// Canonical event code that always bypasses quiet hours.
  static const String bypassAlertCode = 'SAFETY_ALERT';

  final bool enabled;
  final int startMinutes;
  final int endMinutes;

  /// Returns `true` when the quiet window wraps past midnight IST.
  bool get isOvernight => startMinutes > endMinutes;

  TimeOfDay get startTime =>
      TimeOfDay(hour: (startMinutes ~/ 60) % 24, minute: startMinutes % 60);

  TimeOfDay get endTime =>
      TimeOfDay(hour: (endMinutes ~/ 60) % 24, minute: endMinutes % 60);

  String formatRangeIst() =>
      '${_fmtMinutes(startMinutes)}–${_fmtMinutes(endMinutes)} IST';

  /// Evaluates whether [hour]:[minute] in IST falls inside this quiet window.
  bool containsIstTime(int hour, int minute) {
    if (!enabled) {
      return false;
    }
    final target = (hour % 24) * 60 + (minute % 60);
    if (startMinutes == endMinutes) {
      return false;
    }
    if (isOvernight) {
      return target >= startMinutes || target < endMinutes;
    }
    return target >= startMinutes && target < endMinutes;
  }

  QuietHoursIstConfig copyWith({
    bool? enabled,
    int? startMinutes,
    int? endMinutes,
  }) {
    return QuietHoursIstConfig(
      enabled: enabled ?? this.enabled,
      startMinutes: startMinutes ?? this.startMinutes,
      endMinutes: endMinutes ?? this.endMinutes,
    );
  }

  static String _fmtMinutes(int totalMinutes) {
    final normalized = ((totalMinutes % 1440) + 1440) % 1440;
    final h = (normalized ~/ 60).toString().padLeft(2, '0');
    final m = (normalized % 60).toString().padLeft(2, '0');
    return '$h:$m';
  }
}

/// Overnight IST quiet-hours picker tile with explicit `SAFETY_ALERT` bypass
/// notice (`P2-APP-08`).
class QuietHoursPickerTile extends StatelessWidget {
  const QuietHoursPickerTile({
    super.key,
    required this.value,
    required this.onChanged,
    this.locale = const Locale('en'),
  });

  final QuietHoursIstConfig value;
  final ValueChanged<QuietHoursIstConfig> onChanged;
  final Locale locale;

  Future<void> _pickTime(
    BuildContext context, {
    required bool isStart,
  }) async {
    final initial = isStart ? value.startTime : value.endTime;
    final picked = await showTimePicker(
      context: context,
      initialTime: initial,
    );
    if (picked == null) {
      return;
    }
    final minutes = picked.hour * 60 + picked.minute;
    onChanged(
      isStart
          ? value.copyWith(startMinutes: minutes)
          : value.copyWith(endMinutes: minutes),
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isMl = locale.languageCode == 'ml';
    final inkPrimary =
        isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight;
    final inkSecondary =
        isDark ? SellOxColors.inkSecondaryDark : SellOxColors.inkSecondaryLight;
    final inkMuted =
        isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight;
    final surface =
        isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final cautionBg = isDark
        ? SellOxColors.cautionAmberSoftDark
        : SellOxColors.cautionAmberSoftLight;
    final cautionFg = isDark
        ? SellOxColors.cautionAmberTextDark
        : SellOxColors.cautionAmberTextLight;

    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary: inkPrimary,
      inkSecondary: inkSecondary,
      inkMuted: inkMuted,
    );

    return Container(
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: border),
      ),
      padding: const EdgeInsets.all(SellOxSpacing.lg),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: <Widget>[
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            value: value.enabled,
            onChanged: (enabled) => onChanged(value.copyWith(enabled: enabled)),
            title: Text(
              isMl ? 'നിശ്ശബ്ദ സമയം (IST)' : 'Quiet hours (IST)',
              style: type.title,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
            subtitle: Text(
              value.enabled
                  ? value.formatRangeIst()
                  : (isMl ? 'ഓഫ്' : 'Disabled'),
              style: type.bodySm,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            ),
          ),
          if (value.enabled) ...<Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.sm,
              children: <Widget>[
                OutlinedButton.icon(
                  onPressed: () => _pickTime(context, isStart: true),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, SellOxSpacing.touchMin),
                  ),
                  icon: const Icon(Icons.bedtime_outlined, size: 18),
                  label: Text(
                    isMl
                        ? 'തുടക്കം: ${QuietHoursIstConfig._fmtMinutes(value.startMinutes)}'
                        : 'Start: ${QuietHoursIstConfig._fmtMinutes(value.startMinutes)}',
                  ),
                ),
                OutlinedButton.icon(
                  onPressed: () => _pickTime(context, isStart: false),
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size(0, SellOxSpacing.touchMin),
                  ),
                  icon: const Icon(Icons.wb_sunny_outlined, size: 18),
                  label: Text(
                    isMl
                        ? 'അവസാനം: ${QuietHoursIstConfig._fmtMinutes(value.endMinutes)}'
                        : 'End: ${QuietHoursIstConfig._fmtMinutes(value.endMinutes)}',
                  ),
                ),
              ],
            ),
          ],
          const SizedBox(height: SellOxSpacing.md),
          Semantics(
            liveRegion: false,
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(SellOxSpacing.md),
              decoration: BoxDecoration(
                color: cautionBg,
                borderRadius: BorderRadius.circular(SellOxRadius.sm),
              ),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Icon(
                    Icons.shield_outlined,
                    size: 18,
                    color: cautionFg,
                  ),
                  const SizedBox(width: SellOxSpacing.sm),
                  Expanded(
                    child: Text(
                      isMl
                          ? '${QuietHoursIstConfig.bypassAlertCode} സുരക്ഷാ മുന്നറിയിപ്പുകൾ എപ്പോഴും നിശ്ശബ്ദ സമയം മറികടന്ന് എത്തും.'
                          : '${QuietHoursIstConfig.bypassAlertCode} notifications always bypass quiet hours.',
                      style: type.caption.copyWith(color: cautionFg),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// Low-Data mode toggle tile switching images to `thumb_320` variants
/// (`P2-APP-08`).
class LowDataModeToggleTile extends StatelessWidget {
  const LowDataModeToggleTile({
    super.key,
    required this.value,
    required this.onChanged,
    this.locale = const Locale('en'),
  });

  final bool value;
  final ValueChanged<bool> onChanged;
  final Locale locale;

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final isMl = locale.languageCode == 'ml';
    final surface =
        isDark ? SellOxColors.surfaceDark : SellOxColors.surfaceLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final type = SellOxTypography.forLocale(
      locale,
      inkPrimary:
          isDark ? SellOxColors.inkPrimaryDark : SellOxColors.inkPrimaryLight,
      inkSecondary: isDark
          ? SellOxColors.inkSecondaryDark
          : SellOxColors.inkSecondaryLight,
      inkMuted: isDark ? SellOxColors.inkMutedDark : SellOxColors.inkMutedLight,
    );

    return Container(
      decoration: BoxDecoration(
        color: surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(color: border),
      ),
      child: SwitchListTile(
        value: value,
        onChanged: onChanged,
        secondary: const Icon(Icons.data_saver_on_rounded),
        title: Text(
          isMl ? 'ലോ-ഡാറ്റ മോഡ്' : 'Low-Data mode',
          style: type.title,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
        ),
        subtitle: Text(
          isMl
              ? 'ഡാറ്റ ലാഭിക്കാൻ ചെറിയ thumb_320 ചിത്രങ്ങൾ മാത്രം ലോഡ് ചെയ്യുക.'
              : 'Use compact thumb_320 image previews to save mobile data.',
          style: type.bodySm,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
        ),
      ),
    );
  }
}
