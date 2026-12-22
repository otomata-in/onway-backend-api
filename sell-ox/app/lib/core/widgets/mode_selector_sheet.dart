import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Modal bottom sheet picker for switching between the 6 enabled MVP modes and
/// previewing Phase 3 "Coming Soon" modes (`SxModePickerSheet`, `06 §6.1 #2`).
///
/// Uses intrinsic-height 2-column rows (never fixed `childAspectRatio` grids)
/// so `en` and `ml` titles, descriptions, and radius tags never clip or overflow
/// even at `2.0×` system text scale.
class ModeSelectorSheet extends ConsumerWidget {
  const ModeSelectorSheet({
    super.key,
    this.countsByMode,
    this.onModeSelected,
    this.closeOnSelect = false,
  });

  final Map<String, int>? countsByMode;
  final ValueChanged<SellOxModeKey>? onModeSelected;
  final bool closeOnSelect;

  ///Deterministic widget key helper for mode tiles (e.g. `'mode_tile_real_estate'`).
  static ValueKey<String> tileKeyFor(String wireKey) =>
      ValueKey<String>('mode_tile_$wireKey');

  /// Deterministic widget key helper for the active checkmark badge.
  static ValueKey<String> activeCheckKeyFor(String wireKey) =>
      ValueKey<String>('mode_active_check_$wireKey');

  /// Opens [ModeSelectorSheet] as an accessible Material modal bottom sheet.
  static Future<SellOxModeKey?> show(
    BuildContext context, {
    Map<String, int>? countsByMode,
    ValueChanged<SellOxModeKey>? onModeSelected,
  }) {
    final brightness = Theme.of(context).brightness;
    final scrimColor = brightness == Brightness.dark
        ? SellOxColors.scrimDark
        : SellOxColors.scrimLight;

    return showModalBottomSheet<SellOxModeKey>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      barrierColor: scrimColor,
      backgroundColor: Colors.transparent,
      builder: (sheetContext) {
        return ConstrainedBox(
          constraints: BoxConstraints(
            maxHeight: MediaQuery.sizeOf(sheetContext).height * 0.88,
          ),
          child: ModeSelectorSheet(
            countsByMode: countsByMode,
            onModeSelected: onModeSelected,
            closeOnSelect: true,
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';
    final l10n = Localizations.of<AppLocalizations>(context, AppLocalizations);
    final brightness = Theme.of(context).brightness;
    final isDark = brightness == Brightness.dark;
    final modeTheme = SellOxModeThemeExtension.of(context);

    final activeMode = ref.watch(activeModeProvider);
    final catalog = ref.watch(modeConfigProvider);
    final enabledModes = catalog.enabledModes;
    final comingSoonModes = catalog.comingSoonModes;

    final headerTitle =
        isMl ? 'വിപണി വിഭാഗം തിരഞ്ഞെടുക്കുക' : 'Choose Marketplace Mode';
    final comingSoonHeader = isMl ? 'ഉടൻ വരുന്നു' : 'Coming Soon';
    final closeLabel = l10n?.actionClose ?? (isMl ? 'അടയ്ക്കുക' : 'Close');

    return Material(
      color: modeTheme.surfaceElevated,
      borderRadius: const BorderRadius.vertical(
        top: Radius.circular(SellOxRadius.sheet),
      ),
      clipBehavior: Clip.antiAlias,
      child: DecoratedBox(
        decoration: BoxDecoration(
          border: isDark
              ? Border(
                  top: BorderSide(
                    color: Colors.white.withValues(alpha: 0.14),
                  ),
                )
              : null,
        ),
        child: SafeArea(
          top: false,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              const SizedBox(height: SellOxSpacing.sm),
              Center(
                child: Container(
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(
                    color: modeTheme.borderStrong.withValues(alpha: 0.5),
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(
                  SellOxSpacing.xl,
                  SellOxSpacing.sm,
                  SellOxSpacing.sm,
                  SellOxSpacing.sm,
                ),
                child: Row(
                  children: <Widget>[
                    Expanded(
                      child: Text(
                        headerTitle,
                        style: modeTheme.typography.h2,
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    Semantics(
                      button: true,
                      label: closeLabel,
                      child: IconButton(
                        tooltip: closeLabel,
                        constraints: const BoxConstraints(
                          minWidth: SellOxSpacing.touchMin,
                          minHeight: SellOxSpacing.touchMin,
                        ),
                        icon: Icon(
                          Icons.close_rounded,
                          color: modeTheme.inkSecondary,
                        ),
                        onPressed: () {
                          if (Navigator.of(context).canPop()) {
                            Navigator.of(context).pop();
                          }
                        },
                      ),
                    ),
                  ],
                ),
              ),
              Divider(height: 1, color: modeTheme.borderSubtle),
              Flexible(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.fromLTRB(
                    SellOxSpacing.lg,
                    SellOxSpacing.lg,
                    SellOxSpacing.lg,
                    SellOxSpacing.xxl,
                  ),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    mainAxisSize: MainAxisSize.min,
                    children: <Widget>[
                      ..._buildTwoColumnRows(
                        modes: enabledModes,
                        builder: (mode) {
                          final isSelected = mode.key == activeMode.wireKey;
                          final tilePalette = SellOxModeThemeExtension.resolve(
                            modeKey: mode.key,
                            brightness: brightness,
                            locale: locale,
                            serverPrimaryHex: mode.themePrimary,
                            defaultRadiusKm: mode.defaultRadiusKm,
                          );
                          return _ModeGridTile(
                            tileKey: tileKeyFor(mode.key),
                            mode: mode,
                            tilePalette: tilePalette,
                            shellTheme: modeTheme,
                            locale: locale,
                            isSelected: isSelected,
                            isEnabled: true,
                            liveCount: countsByMode?[mode.key],
                            onTap: () async {
                              final targetKey =
                                  SellOxModeKey.tryFromWire(mode.key);
                              if (targetKey != null) {
                                await ref
                                    .read(activeModeProvider.notifier)
                                    .selectMode(
                                      targetKey,
                                      allowDisabled: mode.enabled,
                                    );
                                onModeSelected?.call(targetKey);
                                if (closeOnSelect &&
                                    context.mounted &&
                                    Navigator.of(context).canPop()) {
                                  Navigator.of(context).pop(targetKey);
                                }
                              }
                            },
                          );
                        },
                      ),
                      if (comingSoonModes.isNotEmpty) ...<Widget>[
                        const SizedBox(height: SellOxSpacing.xl),
                        Text(
                          comingSoonHeader,
                          style: modeTheme.typography.title.copyWith(
                            color: modeTheme.inkSecondary,
                          ),
                        ),
                        const SizedBox(height: SellOxSpacing.md),
                        ..._buildTwoColumnRows(
                          modes: comingSoonModes,
                          builder: (mode) {
                            final tilePalette =
                                SellOxModeThemeExtension.resolve(
                              modeKey: mode.key,
                              brightness: brightness,
                              locale: locale,
                              serverPrimaryHex: mode.themePrimary,
                              defaultRadiusKm: mode.defaultRadiusKm,
                            );
                            return _ModeGridTile(
                              tileKey: tileKeyFor(mode.key),
                              mode: mode,
                              tilePalette: tilePalette,
                              shellTheme: modeTheme,
                              locale: locale,
                              isSelected: false,
                              isEnabled: false,
                            );
                          },
                        ),
                      ],
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }

  static List<Widget> _buildTwoColumnRows({
    required List<ModeDefinition> modes,
    required Widget Function(ModeDefinition mode) builder,
  }) {
    final rows = <Widget>[];
    for (var i = 0; i < modes.length; i += 2) {
      if (i > 0) {
        rows.add(const SizedBox(height: SellOxSpacing.md));
      }
      final left = modes[i];
      final right = (i + 1 < modes.length) ? modes[i + 1] : null;
      rows.add(
        IntrinsicHeight(
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Expanded(child: builder(left)),
              const SizedBox(width: SellOxSpacing.md),
              Expanded(
                child: right != null ? builder(right) : const SizedBox.shrink(),
              ),
            ],
          ),
        ),
      );
    }
    return rows;
  }
}

class _ModeGridTile extends StatelessWidget {
  const _ModeGridTile({
    required this.tileKey,
    required this.mode,
    required this.tilePalette,
    required this.shellTheme,
    required this.locale,
    required this.isSelected,
    required this.isEnabled,
    this.liveCount,
    this.onTap,
  });

  final Key tileKey;
  final ModeDefinition mode;
  final SellOxModeThemeExtension tilePalette;
  final SellOxModeThemeExtension shellTheme;
  final Locale locale;
  final bool isSelected;
  final bool isEnabled;
  final int? liveCount;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final isMl = locale.languageCode == 'ml';
    final title = mode.localizedName(locale);
    final description = mode.localizedDescription(locale);
    final radiusLabel =
        isMl ? '${mode.defaultRadiusKm} കി.മീ' : '${mode.defaultRadiusKm} km';
    final comingSoonTag = isMl ? 'ഉടൻ വരുന്നു' : 'Coming soon';

    final semanticsLabel = isEnabled
        ? (isMl
            ? '$title, $description, സാധാരണ പരിധി ${mode.defaultRadiusKm} കിലോമീറ്റർ'
            : '$title, $description, default radius ${mode.defaultRadiusKm} kilometres')
        : (isMl ? '$title, ഉടൻ വരുന്നു' : '$title, coming soon');

    final backgroundColor = isSelected
        ? tilePalette.primarySoft
        : (isEnabled ? shellTheme.surface : shellTheme.surfaceMuted);
    final borderColor =
        isSelected ? tilePalette.primary : shellTheme.borderSubtle;

    final tileBody = ConstrainedBox(
      constraints: const BoxConstraints(
        minWidth: SellOxSpacing.touchMin,
        minHeight: 92,
      ),
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              children: <Widget>[
                Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: tilePalette.primarySoft,
                    borderRadius: BorderRadius.circular(SellOxRadius.sm),
                    border: Border.all(
                      color: tilePalette.primary.withValues(alpha: 0.32),
                    ),
                  ),
                  child: Icon(
                    mode.icon,
                    size: 20,
                    color: tilePalette.primary,
                  ),
                ),
                const Spacer(),
                if (isSelected)
                  Container(
                    key: ModeSelectorSheet.activeCheckKeyFor(mode.key),
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(
                      color: tilePalette.ctaBg,
                      shape: BoxShape.circle,
                    ),
                    child: Icon(
                      Icons.check_rounded,
                      size: 15,
                      color: tilePalette.onPrimary,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Text(
              title,
              style: shellTheme.typography.title.copyWith(
                color:
                    isSelected ? tilePalette.badgeText : shellTheme.inkPrimary,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 2),
            Text(
              description,
              style: shellTheme.typography.caption.copyWith(
                color: shellTheme.inkSecondary,
              ),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Wrap(
              spacing: SellOxSpacing.xs,
              runSpacing: SellOxSpacing.xs,
              children: <Widget>[
                if (isEnabled)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.sm,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: isSelected
                          ? tilePalette.primary.withValues(alpha: 0.14)
                          : shellTheme.surfaceMuted,
                      borderRadius: BorderRadius.circular(SellOxRadius.pill),
                    ),
                    child: Text(
                      radiusLabel,
                      style: shellTheme.typography.badge.copyWith(
                        color: isSelected
                            ? tilePalette.badgeText
                            : shellTheme.inkSecondary,
                      ),
                    ),
                  )
                else
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.sm,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: shellTheme.surface,
                      borderRadius: BorderRadius.circular(SellOxRadius.pill),
                      border: Border.all(color: shellTheme.borderSubtle),
                    ),
                    child: Text(
                      comingSoonTag,
                      style: shellTheme.typography.badge.copyWith(
                        color: shellTheme.inkSecondary,
                      ),
                    ),
                  ),
                if (isEnabled && liveCount != null)
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: SellOxSpacing.sm,
                      vertical: 2,
                    ),
                    decoration: BoxDecoration(
                      color: tilePalette.primarySoft,
                      borderRadius: BorderRadius.circular(SellOxRadius.pill),
                    ),
                    child: Text(
                      '$liveCount',
                      style: shellTheme.typography.badge.copyWith(
                        color: tilePalette.badgeText,
                      ),
                    ),
                  ),
              ],
            ),
          ],
        ),
      ),
    );

    return Semantics(
      button: isEnabled,
      enabled: isEnabled,
      selected: isSelected,
      label: semanticsLabel,
      child: Opacity(
        opacity: isEnabled ? 1.0 : 0.62,
        child: Material(
          color: backgroundColor,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            side: BorderSide(
              color: borderColor,
              width: isSelected ? 2.0 : 1.0,
            ),
          ),
          clipBehavior: Clip.antiAlias,
          child: InkWell(
            key: tileKey,
            onTap: isEnabled ? onTap : null,
            child: tileBody,
          ),
        ),
      ),
    );
  }
}

/// Canonical alias matching `SxModePickerSheet` in `06_UI_DESIGN_SYSTEM.md §6.1`.
typedef SxModePickerSheet = ModeSelectorSheet;
