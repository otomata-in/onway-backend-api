import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/deals/domain/deals_p3_models.dart';

/// Curated `SafeMeetSpot` map pin & filter chip picker
/// (`POLICE_AID`, `METRO`, `MALL`, `TECHPARK_GATE`, `P3-APP-01`).
class SxSafeMeetSpotPicker extends StatefulWidget {
  const SxSafeMeetSpotPicker({
    super.key,
    required this.spots,
    required this.onSpotSelected,
    this.selectedSpotId,
    this.initialTypeFilter,
    this.locale,
  });

  final List<SafeMeetSpotDto> spots;
  final String? selectedSpotId;
  final SafeMeetSpotType? initialTypeFilter;
  final ValueChanged<SafeMeetSpotDto> onSpotSelected;
  final Locale? locale;

  @override
  State<SxSafeMeetSpotPicker> createState() => _SxSafeMeetSpotPickerState();
}

class _SxSafeMeetSpotPickerState extends State<SxSafeMeetSpotPicker> {
  SafeMeetSpotType? _activeType;

  @override
  void initState() {
    super.initState();
    _activeType = widget.initialTypeFilter;
  }

  List<SafeMeetSpotDto> get _filteredSpots {
    if (_activeType == null) return widget.spots;
    return widget.spots
        .where((spot) => spot.spotType == _activeType)
        .toList(growable: false);
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );
    final filtered = _filteredSpots;

    return Semantics(
      container: true,
      label: isMl ? 'സുരക്ഷിത മീറ്റ് സ്പോട്ട് തിരഞ്ഞെടുക്കുക' : 'Choose a SafeMeetSpot',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.lg),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Row(
              children: <Widget>[
                Icon(
                  Icons.verified_user_outlined,
                  size: 20,
                  color: isDark
                      ? SxColors.verifiedGreenTextDark
                      : SxColors.verifiedGreen,
                ),
                const SizedBox(width: SxSpacing.xs),
                Expanded(
                  child: Text(
                    isMl
                        ? 'സുരക്ഷിത മീറ്റ് സ്പോട്ടുകൾ'
                        : 'SafeMeetSpots near you',
                    style: type.title,
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
            const SizedBox(height: SxSpacing.xs),
            Text(
              isMl
                  ? 'CCTV നിരീക്ഷണമുള്ള പൊതു സ്ഥലങ്ങളിൽ കൂടിക്കാഴ്ച നടത്തുക.'
                  : 'Pick a well-lit public pin with CCTV or security presence.',
              style: type.bodySm,
              textHeightBehavior: SxTypography.safeTextHeightBehavior,
            ),
            const SizedBox(height: SxSpacing.sm),
            Wrap(
              spacing: SxSpacing.xs,
              runSpacing: SxSpacing.xs,
              children: <Widget>[
                ChoiceChip(
                  key: const ValueKey<String>('safe_spot_chip_ALL'),
                  label: Text(
                    isMl ? 'എല്ലാം' : 'All',
                    style: type.bodySm.copyWith(color: ext.inkPrimary),
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                  selected: _activeType == null,
                  selectedColor: ext.primarySoft,
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onSelected: (_) => setState(() => _activeType = null),
                ),
                for (final spotType in SafeMeetSpotType.primaryPickerTypes)
                  ChoiceChip(
                    key: ValueKey<String>('safe_spot_chip_${spotType.wireValue}'),
                    avatar: Icon(spotType.icon, size: 16, color: ext.inkPrimary),
                    label: Text(
                      spotType.labelFor(activeLocale),
                      style: type.bodySm.copyWith(color: ext.inkPrimary),
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                    selected: _activeType == spotType,
                    selectedColor: ext.primarySoft,
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onSelected: (selected) => setState(
                      () => _activeType = selected ? spotType : null,
                    ),
                  ),
              ],
            ),
            const SizedBox(height: SxSpacing.md),
            if (filtered.isEmpty)
              Padding(
                padding: const EdgeInsets.symmetric(vertical: SxSpacing.sm),
                child: Text(
                  isMl
                      ? 'ഈ വിഭാഗത്തിൽ മീറ്റ് സ്പോട്ടുകൾ ലഭ്യമല്ല.'
                      : 'No SafeMeetSpots match this filter.',
                  style: type.bodySm,
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              )
            else
              for (var i = 0; i < filtered.length; i++) ...<Widget>[
                if (i > 0) const SizedBox(height: SxSpacing.sm),
                _SafeMeetSpotPinTile(
                  spot: filtered[i],
                  isSelected: filtered[i].id == widget.selectedSpotId,
                  locale: activeLocale,
                  ext: ext,
                  type: type,
                  isDark: isDark,
                  onTap: () => widget.onSpotSelected(filtered[i]),
                ),
              ],
          ],
        ),
      ),
    );
  }
}

class _SafeMeetSpotPinTile extends StatelessWidget {
  const _SafeMeetSpotPinTile({
    required this.spot,
    required this.isSelected,
    required this.locale,
    required this.ext,
    required this.type,
    required this.isDark,
    required this.onTap,
  });

  final SafeMeetSpotDto spot;
  final bool isSelected;
  final Locale locale;
  final SellOxModeThemeExtension ext;
  final SellOxTypography type;
  final bool isDark;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final isMl = locale.languageCode == 'ml';
    final dist = spot.formattedDistance(locale: locale);
    final greenBg = isDark
        ? SxColors.verifiedGreenSoftDark
        : SxColors.verifiedGreenSoftLight;
    final greenFg = isDark
        ? SxColors.verifiedGreenTextDark
        : SxColors.verifiedGreenTextLight;

    return InkWell(
      key: ValueKey<String>('safe_spot_pin_${spot.id}'),
      onTap: onTap,
      borderRadius: BorderRadius.circular(SxRadius.md),
      child: ConstrainedBox(
        constraints: const BoxConstraints(minHeight: SxSpacing.touchMin),
        child: Container(
          padding: const EdgeInsets.all(SxSpacing.md),
          decoration: BoxDecoration(
            color: isSelected ? ext.primarySoft : ext.surfaceElevated,
            borderRadius: BorderRadius.circular(SxRadius.md),
            border: Border.all(
              color: isSelected ? ext.primary : ext.borderSubtle,
              width: isSelected ? 2 : 1,
            ),
          ),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: <Widget>[
              Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: greenBg,
                  shape: BoxShape.circle,
                ),
                child: Icon(spot.spotType.icon, size: 18, color: greenFg),
              ),
              const SizedBox(width: SxSpacing.sm),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: <Widget>[
                    Text(
                      spot.localizedName(locale),
                      style: type.title,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                    const SizedBox(height: 2),
                    Text(
                      spot.address,
                      style: type.bodySm,
                      textHeightBehavior: SxTypography.safeTextHeightBehavior,
                    ),
                    const SizedBox(height: SxSpacing.xs),
                    Wrap(
                      spacing: SxSpacing.xs,
                      runSpacing: 4,
                      children: <Widget>[
                        Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 8,
                            vertical: 2,
                          ),
                          decoration: BoxDecoration(
                            color: ext.surfaceMuted,
                            borderRadius: BorderRadius.circular(SxRadius.pill),
                          ),
                          child: Text(
                            spot.spotType.labelFor(locale),
                            style: type.badge.copyWith(color: ext.inkPrimary),
                            textHeightBehavior:
                                SxTypography.safeTextHeightBehavior,
                          ),
                        ),
                        if (spot.hasCctv)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: greenBg,
                              borderRadius:
                                  BorderRadius.circular(SxRadius.pill),
                            ),
                            child: Text(
                              'CCTV',
                              style: type.badge.copyWith(color: greenFg),
                              textHeightBehavior:
                                  SxTypography.safeTextHeightBehavior,
                            ),
                          ),
                        if (spot.is24Hours)
                          Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 2,
                            ),
                            decoration: BoxDecoration(
                              color: greenBg,
                              borderRadius:
                                  BorderRadius.circular(SxRadius.pill),
                            ),
                            child: Text(
                              isMl ? '24 മണിക്കൂർ' : '24×7',
                              style: type.badge.copyWith(color: greenFg),
                              textHeightBehavior:
                                  SxTypography.safeTextHeightBehavior,
                            ),
                          ),
                        if (dist != null)
                          Text(
                            dist,
                            style: type.caption,
                            textHeightBehavior:
                                SxTypography.safeTextHeightBehavior,
                          ),
                      ],
                    ),
                  ],
                ),
              ),
              Icon(
                isSelected
                    ? Icons.radio_button_checked_rounded
                    : Icons.pin_drop_outlined,
                color: isSelected ? ext.primary : ext.inkSecondary,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
