import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/explore/presentation/explore_strings.dart';

/// Modal bottom sheet allowing radius selection from `1 km` to `50 km`
/// with quick presets (`1, 3, 5, 10, 25, 50`) (`08 §5.4 #7`).
class SxRadiusSelectorSheet extends StatefulWidget {
  const SxRadiusSelectorSheet({
    super.key,
    required this.initialRadiusKm,
    required this.onApply,
  });

  final int initialRadiusKm;
  final ValueChanged<int> onApply;

  static const List<int> presets = <int>[1, 3, 5, 10, 25, 50];

  static Future<int?> show(
    BuildContext context, {
    required int initialRadiusKm,
  }) {
    return showModalBottomSheet<int>(
      context: context,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => SxRadiusSelectorSheet(
        initialRadiusKm: initialRadiusKm,
        onApply: (value) => Navigator.of(sheetCtx).pop(value),
      ),
    );
  }

  @override
  State<SxRadiusSelectorSheet> createState() => _SxRadiusSelectorSheetState();
}

class _SxRadiusSelectorSheetState extends State<SxRadiusSelectorSheet> {
  late double _radiusKm;

  @override
  void initState() {
    super.initState();
    _radiusKm = widget.initialRadiusKm.clamp(1, 50).toDouble();
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final strings = ExploreStrings.of(context);
    final rounded = _radiusKm.round();

    return Container(
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.lg),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Center(
                child: Container(
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(
                    color: ext.borderStrong.withValues(alpha: 0.4),
                    borderRadius: BorderRadius.circular(SellOxRadius.pill),
                  ),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
              Row(
                children: <Widget>[
                  Expanded(
                    child: Text(
                      strings.radiusTitle,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.h2,
                    ),
                  ),
                  Text(
                    strings.radiusKm(rounded),
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.title.copyWith(
                      color: ext.primary,
                      fontWeight: FontWeight.w700,
                      fontFeatures: const <FontFeature>[
                        FontFeature.tabularFigures(),
                      ],
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.md),
              Wrap(
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.xs,
                children: SxRadiusSelectorSheet.presets.map((preset) {
                  final selected = rounded == preset;
                  return ChoiceChip(
                    label: Text(
                      strings.radiusKm(preset),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    selected: selected,
                    selectedColor: ext.primarySoft,
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onSelected: (_) => setState(() {
                      _radiusKm = preset.toDouble();
                    }),
                  );
                }).toList(growable: false),
              ),
              const SizedBox(height: SellOxSpacing.md),
              SliderTheme(
                data: SliderTheme.of(context).copyWith(
                  activeTrackColor: ext.ctaBg,
                  thumbColor: ext.ctaBg,
                  overlayColor: ext.primary.withValues(alpha: 0.16),
                ),
                child: Slider(
                  value: _radiusKm,
                  min: 1,
                  max: 50,
                  divisions: 49,
                  label: strings.radiusKm(rounded),
                  onChanged: (value) => setState(() {
                    _radiusKm = value;
                  }),
                ),
              ),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton(
                onPressed: () => widget.onApply(rounded),
                style: FilledButton.styleFrom(
                  minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                ),
                child: Text(
                  '${strings.applyRadius} · ${strings.radiusKm(rounded)}',
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
