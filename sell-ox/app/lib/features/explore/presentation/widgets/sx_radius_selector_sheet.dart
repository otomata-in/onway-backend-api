import 'package:flutter/material.dart';
import 'package:sellox/core/location/indian_states.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/presentation/explore_strings.dart';

/// Selected distance/area scope returned by [SxRadiusSelectorSheet.showArea].
@immutable
class GeoScopeSelection {
  const GeoScopeSelection.viewport()
      : scope = GeoScope.viewport,
        radiusKm = 5,
        stateName = null;

  const GeoScopeSelection.radius(this.radiusKm)
      : scope = GeoScope.radius,
        stateName = null;

  const GeoScopeSelection.state(this.stateName)
      : scope = GeoScope.state,
        radiusKm = 200;

  const GeoScopeSelection.allIndia()
      : scope = GeoScope.allIndia,
        radiusKm = 200,
        stateName = null;

  final GeoScope scope;
  final int radiusKm;
  final String? stateName;
}

/// Modal bottom sheet allowing distance/area selection:
/// - Radius presets (`1, 3, 5, 10, 25, 50, 100, 200 km`) + slider (`1..200 km`)
/// - State-wide scope (user-selectable Indian State / UT)
/// - Pan-India (`All India`) scope
class SxRadiusSelectorSheet extends StatefulWidget {
  const SxRadiusSelectorSheet({
    super.key,
    required this.initialRadiusKm,
    this.initialScope = GeoScope.radius,
    this.initialStateName,
    this.onApply,
    this.onApplySelection,
  });

  final int initialRadiusKm;
  final GeoScope initialScope;
  final String? initialStateName;
  final ValueChanged<int>? onApply;
  final ValueChanged<GeoScopeSelection>? onApplySelection;

  static const List<int> presets = <int>[1, 3, 5, 10, 25, 50, 100, 200];

  /// Legacy radius-only helper returning `int?` (`1..200`).
  static Future<int?> show(
    BuildContext context, {
    required int initialRadiusKm,
  }) {
    return showModalBottomSheet<int>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => SxRadiusSelectorSheet(
        initialRadiusKm: initialRadiusKm,
        onApply: (value) => Navigator.of(sheetCtx).pop(value),
      ),
    );
  }

  /// Full Distance & Area helper supporting Radius (`1..200 km`), State, and All India.
  static Future<GeoScopeSelection?> showArea(
    BuildContext context, {
    required int initialRadiusKm,
    GeoScope initialScope = GeoScope.radius,
    String? initialStateName,
  }) {
    return showModalBottomSheet<GeoScopeSelection>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => SxRadiusSelectorSheet(
        initialRadiusKm: initialRadiusKm,
        initialScope: initialScope,
        initialStateName: initialStateName,
        onApplySelection: (selection) => Navigator.of(sheetCtx).pop(selection),
      ),
    );
  }

  @override
  State<SxRadiusSelectorSheet> createState() => _SxRadiusSelectorSheetState();
}

class _SxRadiusSelectorSheetState extends State<SxRadiusSelectorSheet> {
  late double _radiusKm;
  late GeoScope _scope;
  String? _selectedState;
  String _stateQuery = '';
  bool _showStateList = false;

  @override
  void initState() {
    super.initState();
    _radiusKm = widget.initialRadiusKm.clamp(1, 200).toDouble();
    _scope = widget.initialScope;
    _selectedState = widget.initialStateName ?? 'Kerala';
    _showStateList = _scope == GeoScope.state;
  }

  void _emitSelection() {
    if (widget.onApplySelection != null) {
      switch (_scope) {
        case GeoScope.viewport:
          widget.onApplySelection!(const GeoScopeSelection.viewport());
        case GeoScope.radius:
          widget.onApplySelection!(GeoScopeSelection.radius(_radiusKm.round()));
        case GeoScope.state:
          widget.onApplySelection!(
            GeoScopeSelection.state(_selectedState ?? 'Kerala'),
          );
        case GeoScope.allIndia:
          widget.onApplySelection!(const GeoScopeSelection.allIndia());
      }
      return;
    }
    widget.onApply?.call(_radiusKm.round());
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final strings = ExploreStrings.of(context);
    final rounded = _radiusKm.round();
    final showAreaControls = widget.onApplySelection != null;

    final isMl = Localizations.localeOf(context).languageCode == 'ml';
    final badgeText = switch (_scope) {
      GeoScope.viewport => isMl ? 'ഓഫ് (മാപ്പ്)' : 'Off (Map area)',
      GeoScope.allIndia => strings.allIndiaLabel,
      GeoScope.state => _selectedState ?? strings.stateScopeLabel,
      GeoScope.radius => strings.radiusKm(rounded),
    };

    final query = _stateQuery.trim().toLowerCase();
    final filteredStates = query.isEmpty
        ? kIndianStates
        : kIndianStates
            .where((s) => s.name.toLowerCase().contains(query))
            .toList(growable: false);

    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(context).height * 0.85,
      ),
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Padding(
          padding: EdgeInsets.only(
            left: SellOxSpacing.lg,
            right: SellOxSpacing.lg,
            top: SellOxSpacing.lg,
            bottom: SellOxSpacing.lg + MediaQuery.viewInsetsOf(context).bottom,
          ),
          child: SingleChildScrollView(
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
                      badgeText,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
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
                  children: <Widget>[
                    if (showAreaControls)
                      ChoiceChip(
                        key: const ValueKey<String>('radius_chip_viewport'),
                        avatar: const Icon(Icons.layers_clear_outlined, size: 16),
                        label: Text(
                          isMl ? 'ഓഫ് (മാപ്പ്)' : 'Off (Map area)',
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                        ),
                        selected: _scope == GeoScope.viewport,
                        selectedColor: ext.primarySoft,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onSelected: (_) => setState(() {
                          _scope = GeoScope.viewport;
                          _showStateList = false;
                        }),
                      ),
                    ...SxRadiusSelectorSheet.presets.map((preset) {
                      final selected =
                          _scope == GeoScope.radius && rounded == preset;
                      return ChoiceChip(
                        key: ValueKey<String>('radius_chip_${preset}km'),
                        label: Text(
                          strings.radiusKm(preset),
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                        ),
                        selected: selected,
                        selectedColor: ext.primarySoft,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onSelected: (_) => setState(() {
                          _scope = GeoScope.radius;
                          _showStateList = false;
                          _radiusKm = preset.toDouble();
                        }),
                      );
                    }),
                    if (showAreaControls) ...<Widget>[
                      ChoiceChip(
                        key: const ValueKey<String>('radius_chip_state'),
                        avatar: const Icon(Icons.map_outlined, size: 16),
                        label: Text(
                          _scope == GeoScope.state && _selectedState != null
                              ? '${strings.stateScopeLabel}: $_selectedState'
                              : strings.stateScopeLabel,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                        ),
                        selected: _scope == GeoScope.state,
                        selectedColor: ext.primarySoft,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onSelected: (_) => setState(() {
                          _scope = GeoScope.state;
                          _showStateList = true;
                        }),
                      ),
                      ChoiceChip(
                        key: const ValueKey<String>('radius_chip_all_india'),
                        avatar: const Icon(Icons.public_rounded, size: 16),
                        label: Text(
                          strings.allIndiaLabel,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                        ),
                        selected: _scope == GeoScope.allIndia,
                        selectedColor: ext.primarySoft,
                        materialTapTargetSize: MaterialTapTargetSize.padded,
                        onSelected: (_) => setState(() {
                          _scope = GeoScope.allIndia;
                          _showStateList = false;
                        }),
                      ),
                    ],
                  ],
                ),
                if (_scope == GeoScope.radius) ...<Widget>[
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
                      max: 200,
                      divisions: 199,
                      label: strings.radiusKm(rounded),
                      onChanged: (value) => setState(() {
                        _radiusKm = value;
                      }),
                    ),
                  ),
                ],
                if (showAreaControls && _showStateList && _scope == GeoScope.state) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  TextField(
                    key: const ValueKey<String>('state_picker_search'),
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.search_rounded),
                      hintText: strings.selectStateHint,
                      isDense: true,
                      border: const OutlineInputBorder(),
                    ),
                    onChanged: (val) => setState(() => _stateQuery = val),
                  ),
                  const SizedBox(height: SellOxSpacing.xs),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 220),
                    child: ListView.builder(
                      shrinkWrap: true,
                      itemCount: filteredStates.length,
                      itemBuilder: (ctx, i) {
                        final st = filteredStates[i];
                        final isSelected = _selectedState == st.name;
                        return ListTile(
                          dense: true,
                          key: ValueKey<String>('state_option_${st.name}'),
                          title: Text(st.name),
                          trailing: isSelected
                              ? Icon(
                                  Icons.check_circle_rounded,
                                  color: ext.primary,
                                  size: 20,
                                )
                              : null,
                          onTap: () => setState(() {
                            _selectedState = st.name;
                          }),
                        );
                      },
                    ),
                  ),
                ],
                const SizedBox(height: SellOxSpacing.md),
                FilledButton(
                  key: const ValueKey<String>('radius_apply_button'),
                  onPressed: _emitSelection,
                  style: FilledButton.styleFrom(
                    minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                  ),
                  child: Text(
                    '${strings.applyRadius} · $badgeText',
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
