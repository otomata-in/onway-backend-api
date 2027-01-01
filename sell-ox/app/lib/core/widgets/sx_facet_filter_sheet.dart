import 'dart:async';

import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Schema-driven dynamic facet filter bottom sheet (`06 §6.4 #23`, `07 §7`).
///
/// Generates `attr.*` range sliders, multi-select filter chips, boolean toggles,
/// and sticky Apply / Reset actions strictly from [CategorySchemaDto] with
/// `>= 48dp` interactive targets and Malayalam-safe `Wrap` layouts.
class SxFacetFilterSheet extends StatefulWidget {
  const SxFacetFilterSheet({
    super.key,
    required this.schema,
    this.initialFilters = const <String, Object?>{},
    this.liveCount,
    this.countFor,
    this.locale,
    required this.onApply,
    this.onReset,
  });

  final CategorySchemaDto schema;

  /// Initial filter map keyed by `attr.<fieldKey>` (e.g. `{'attr.fuel': ['petrol']}`).
  final Map<String, Object?> initialFilters;
  final int? liveCount;

  /// Resolves how many listings match a draft. When set, the Apply button
  /// follows the draft instead of showing the fixed [liveCount].
  final Future<int?> Function(Map<String, Object?> draft)? countFor;
  final Locale? locale;
  final ValueChanged<Map<String, Object?>> onApply;
  final VoidCallback? onReset;

  /// Canonical attribute query parameter key (`attr.<fieldKey>`).
  static String attrKeyFor(String fieldKey) =>
      fieldKey.startsWith('attr.') ? fieldKey : 'attr.$fieldKey';

  /// Convenience helper to present [SxFacetFilterSheet] as a modal bottom sheet.
  static Future<Map<String, Object?>?> show(
    BuildContext context, {
    required CategorySchemaDto schema,
    Map<String, Object?> initialFilters = const <String, Object?>{},
    int? liveCount,
    Future<int?> Function(Map<String, Object?> draft)? countFor,
    Locale? locale,
  }) {
    return showModalBottomSheet<Map<String, Object?>>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => SxFacetFilterSheet(
        schema: schema,
        initialFilters: initialFilters,
        liveCount: liveCount,
        countFor: countFor,
        locale: locale,
        onApply: (filters) => Navigator.of(sheetCtx).pop(filters),
        onReset: () => Navigator.of(sheetCtx).pop(<String, Object?>{}),
      ),
    );
  }

  @override
  State<SxFacetFilterSheet> createState() => _SxFacetFilterSheetState();
}

class _SxFacetFilterSheetState extends State<SxFacetFilterSheet> {
  static const Duration _countDebounce = Duration(milliseconds: 350);

  late Map<String, Object?> _draft;
  final Map<String, TextEditingController> _textControllers =
      <String, TextEditingController>{};
  Timer? _countTimer;
  int _countGeneration = 0;

  /// Matches for the current draft; null while pending or unavailable.
  int? _draftCount;

  @override
  void initState() {
    super.initState();
    _draft = Map<String, Object?>.of(widget.initialFilters);
    unawaited(_loadCount(++_countGeneration));
  }

  @override
  void dispose() {
    _countTimer?.cancel();
    for (final controller in _textControllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  /// Applies a draft change and refreshes the live count after a short pause.
  void _updateDraft(VoidCallback change) {
    setState(() {
      change();
      _draftCount = null;
    });
    _countTimer?.cancel();
    final generation = ++_countGeneration;
    if (widget.countFor != null) {
      _countTimer = Timer(
        _countDebounce,
        () => unawaited(_loadCount(generation)),
      );
    }
  }

  Future<void> _loadCount(int generation) async {
    final countFor = widget.countFor;
    if (countFor == null) {
      return;
    }
    int? count;
    try {
      count = await countFor(Map<String, Object?>.unmodifiable(_draft));
    } on Object {
      count = null;
    }
    if (mounted && generation == _countGeneration) {
      setState(() => _draftCount = count);
    }
  }

  static bool _isTextFacet(CategoryFacetConfig facet, CategoryFieldDef field) =>
      facet.filterType != CategoryFacetFilterType.range &&
      facet.filterType != CategoryFacetFilterType.boolean &&
      (field.type == CategoryFieldType.string ||
          field.type == CategoryFieldType.text) &&
      (field.options?.isEmpty ?? true);

  /// Whether the facet has any control to show; option facets need options.
  bool _isUsableFacet(CategoryFacetConfig facet) {
    final field = _fieldFor(facet.fieldKey);
    if (field == null) {
      return false;
    }
    return facet.filterType == CategoryFacetFilterType.range ||
        facet.filterType == CategoryFacetFilterType.boolean ||
        _isTextFacet(facet, field) ||
        (field.options?.isNotEmpty ?? false);
  }

  CategoryFieldDef? _fieldFor(String fieldKey) {
    for (final f in widget.schema.fields) {
      if (f.key == fieldKey) {
        return f;
      }
    }
    return null;
  }

  void _resetAll() {
    for (final controller in _textControllers.values) {
      controller.clear();
    }
    _updateDraft(() => _draft = <String, Object?>{});
    widget.onReset?.call();
  }

  int get _activeCount {
    var count = 0;
    for (final value in _draft.values) {
      if (value == null) {
        continue;
      }
      if (value is List && value.isEmpty) {
        continue;
      }
      if (value is Map && value.isEmpty) {
        continue;
      }
      count++;
    }
    return count;
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final l10n = AppLocalizations.of(context);
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final sortedFacets = List<CategoryFacetConfig>.of(
      widget.schema.facets.where(
        // Hide internal sq.ft normalization field from user-facing filters;
        // land/plots are filtered in cents by default.
        (f) => f.fieldKey != 'area_sqft_normalized' && _isUsableFacet(f),
      ),
    )..sort((a, b) => a.priority.compareTo(b.priority));

    final headerTitle = l10n.shellFiltersTitle;
    final resetLabel = l10n.shellFiltersReset;
    final shownCount =
        widget.countFor != null ? _draftCount : widget.liveCount;
    final applyLabel = shownCount != null
        ? l10n.shellFiltersShowCount(shownCount)
        : l10n.shellFiltersApply;
    final closeTooltip = l10n.actionClose;

    return Padding(
      // Keep text facets and the Apply bar above the keyboard.
      padding: EdgeInsets.only(bottom: MediaQuery.viewInsetsOf(context).bottom),
      child: Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.sizeOf(context).height * 0.88,
      ),
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          const SizedBox(height: SellOxSpacing.sm),
          Container(
            width: 36,
            height: 4,
            decoration: BoxDecoration(
              color: ext.borderStrong.withValues(alpha: 0.4),
              borderRadius: BorderRadius.circular(SellOxRadius.pill),
            ),
          ),
          // Sticky header
          Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.lg,
              vertical: SellOxSpacing.sm,
            ),
            child: Row(
              children: <Widget>[
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: <Widget>[
                      Text(
                        _activeCount > 0
                            ? '$headerTitle ($_activeCount)'
                            : headerTitle,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.h2,
                      ),
                      Text(
                        isMl ? widget.schema.name.ml : widget.schema.name.en,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.caption,
                      ),
                    ],
                  ),
                ),
                TextButton(
                  onPressed: _activeCount > 0 ? _resetAll : null,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  child: Text(
                    resetLabel,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
                IconButton(
                  tooltip: closeTooltip,
                  onPressed: () => Navigator.of(context).maybePop(),
                  constraints: const BoxConstraints(
                    minWidth: SellOxSpacing.touchMin,
                    minHeight: SellOxSpacing.touchMin,
                  ),
                  icon: const Icon(Icons.close_rounded),
                ),
              ],
            ),
          ),
          Divider(height: 1, color: ext.borderSubtle),
          // Scrollable facets
          Flexible(
            child: sortedFacets.isEmpty
                ? Padding(
                    padding: const EdgeInsets.all(SellOxSpacing.xxl),
                    child: Text(
                      l10n.shellFiltersEmpty,
                      textAlign: TextAlign.center,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.body,
                    ),
                  )
                : ListView.separated(
                    shrinkWrap: true,
                    padding: const EdgeInsets.all(SellOxSpacing.lg),
                    itemCount: sortedFacets.length,
                    separatorBuilder: (_, __) =>
                        const SizedBox(height: SellOxSpacing.xl),
                    itemBuilder: (_, idx) {
                      final facet = sortedFacets[idx];
                      final field = _fieldFor(facet.fieldKey);
                      if (field == null) {
                        return const SizedBox.shrink();
                      }
                      return _buildFacetSection(
                        l10n: l10n,
                        facet: facet,
                        field: field,
                        ext: ext,
                        isMl: isMl,
                      );
                    },
                  ),
          ),
          // Sticky bottom Apply / Reset bar
          Divider(height: 1, color: ext.borderSubtle),
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.all(SellOxSpacing.lg),
              child: Row(
                children: <Widget>[
                  OutlinedButton(
                    onPressed: _resetAll,
                    style: OutlinedButton.styleFrom(
                      minimumSize: const Size(
                        SellOxSpacing.touchMin,
                        SellOxSpacing.touchMin,
                      ),
                      padding: const EdgeInsets.symmetric(
                        horizontal: SellOxSpacing.lg,
                        vertical: SellOxSpacing.md,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(SellOxRadius.pill),
                      ),
                    ),
                    child: Text(
                      resetLabel,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                  ),
                  const SizedBox(width: SellOxSpacing.md),
                  Expanded(
                    child: FilledButton(
                      onPressed: () =>
                          widget.onApply(Map<String, Object?>.unmodifiable(_draft)),
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(
                          SellOxSpacing.touchMin,
                          SellOxSpacing.touchMin,
                        ),
                      ),
                      child: Text(
                        applyLabel,
                        maxLines: 2,
                        textAlign: TextAlign.center,
                        overflow: TextOverflow.ellipsis,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
      ),
    );
  }

  Widget _buildFacetSection({
    required AppLocalizations l10n,
    required CategoryFacetConfig facet,
    required CategoryFieldDef field,
    required SellOxModeThemeExtension ext,
    required bool isMl,
  }) {
    final attrKey = SxFacetFilterSheet.attrKeyFor(facet.fieldKey);
    final isLandAreaValue =
        facet.fieldKey == 'area_value' &&
        widget.schema.categoryKey == 'real_estate.land';
    final label = isLandAreaValue
        ? l10n.shellPlotAreaLabel
        : (isMl ? field.label.ml : field.label.en);
    final unitText = isLandAreaValue
        ? l10n.shellUnitCentsSuffix
        : (field.unit == null
            ? ''
            : ' (${isMl ? field.unit!.ml : field.unit!.en})');

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        Text(
          '$label$unitText',
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          style: ext.typography.title.copyWith(color: ext.inkPrimary),
        ),
        const SizedBox(height: SellOxSpacing.sm),
        switch (facet.filterType) {
          CategoryFacetFilterType.range => _buildRangeFacet(
              attrKey: attrKey,
              facet: facet,
              field: field,
              ext: ext,
              isMl: isMl,
            ),
          CategoryFacetFilterType.boolean => _buildBooleanFacet(
              l10n: l10n,
              attrKey: attrKey,
              label: label,
              ext: ext,
            ),
          _ when _isTextFacet(facet, field) => _buildTextFacet(
              attrKey: attrKey,
              field: field,
              label: label,
              ext: ext,
              isMl: isMl,
            ),
          CategoryFacetFilterType.exact ||
          CategoryFacetFilterType.multiEnum ||
          CategoryFacetFilterType.unknown =>
            _buildMultiSelectFacet(
              attrKey: attrKey,
              field: field,
              ext: ext,
              isMl: isMl,
            ),
        },
      ],
    );
  }

  Widget _buildTextFacet({
    required String attrKey,
    required CategoryFieldDef field,
    required String label,
    required SellOxModeThemeExtension ext,
    required bool isMl,
  }) {
    final controller = _textControllers.putIfAbsent(attrKey, () {
      final raw = _draft[attrKey];
      final initial = raw is List ? (raw.isEmpty ? null : raw.first) : raw;
      return TextEditingController(text: initial?.toString() ?? '');
    });
    final placeholder = field.uiHint?.placeholder;
    return Semantics(
      label: label,
      child: TextField(
        key: ValueKey<String>('facet_text_${field.key}'),
        controller: controller,
        textCapitalization: TextCapitalization.words,
        textInputAction: TextInputAction.done,
        autocorrect: false,
        style: ext.typography.body.copyWith(color: ext.inkPrimary),
        decoration: InputDecoration(
          hintText: placeholder == null
              ? null
              : (isMl ? placeholder.ml : placeholder.en),
          constraints: const BoxConstraints(minHeight: SellOxSpacing.touchMin),
          border: OutlineInputBorder(
            borderRadius: BorderRadius.circular(SellOxRadius.pill),
          ),
          contentPadding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.lg,
            vertical: SellOxSpacing.md,
          ),
        ),
        onChanged: (text) {
          // The API reads commas as a list separator, so never send them.
          final value = text
              .replaceAll(',', ' ')
              .replaceAll(RegExp(r'\s+'), ' ')
              .trim();
          _updateDraft(() {
            if (value.isEmpty) {
              _draft.remove(attrKey);
            } else {
              _draft[attrKey] = value;
            }
          });
        },
      ),
    );
  }

  Widget _buildRangeFacet({
    required String attrKey,
    required CategoryFacetConfig facet,
    required CategoryFieldDef field,
    required SellOxModeThemeExtension ext,
    required bool isMl,
  }) {
    final isLandAreaValue =
        facet.fieldKey == 'area_value' &&
        widget.schema.categoryKey == 'real_estate.land';
    final minBound = field.validation?.min ?? (isLandAreaValue ? 0.5 : 0.0);
    final rawMax = field.validation?.max;
    final maxBound = isLandAreaValue && (rawMax == null || rawMax > 5000)
        ? 1000.0
        : ((rawMax != null && rawMax > minBound) ? rawMax : (minBound + 100.0));

    final raw = _draft[attrKey];
    double currentMin = minBound;
    double currentMax = maxBound;
    if (raw is Map) {
      final rawMin = raw['min'];
      final rawMax = raw['max'];
      if (rawMin is num) {
        currentMin = rawMin.toDouble().clamp(minBound, maxBound);
      }
      if (rawMax is num) {
        currentMax = rawMax.toDouble().clamp(currentMin, maxBound);
      }
    }

    final isInt = field.type == CategoryFieldType.integer;
    String fmt(double v) => isInt ? v.round().toString() : v.toStringAsFixed(1);

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: <Widget>[
        if (facet.presets != null && facet.presets!.isNotEmpty) ...<Widget>[
          Wrap(
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.xs,
            children: facet.presets!.map((preset) {
              final presetLabel = isMl ? preset.label.ml : preset.label.en;
              final pMin = preset.min ?? minBound;
              final pMax = preset.max ?? maxBound;
              final isSelected =
                  (currentMin - pMin).abs() < 0.01 &&
                  (currentMax - pMax).abs() < 0.01;
              return FilterChip(
                label: Text(
                  presetLabel,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                ),
                selected: isSelected,
                selectedColor: ext.primarySoft,
                materialTapTargetSize: MaterialTapTargetSize.padded,
                onSelected: (selected) {
                  _updateDraft(() {
                    if (selected) {
                      _draft[attrKey] = <String, num>{
                        if (preset.min != null)
                          'min': isInt ? preset.min!.round() : preset.min!,
                        if (preset.max != null)
                          'max': isInt ? preset.max!.round() : preset.max!,
                      };
                    } else {
                      _draft.remove(attrKey);
                    }
                  });
                },
              );
            }).toList(growable: false),
          ),
          const SizedBox(height: SellOxSpacing.sm),
        ],
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: <Widget>[
            Text(
              fmt(currentMin),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.bodySm.copyWith(
                color: ext.inkPrimary,
                fontWeight: FontWeight.w600,
                fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
              ),
            ),
            Text(
              fmt(currentMax),
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.bodySm.copyWith(
                color: ext.inkPrimary,
                fontWeight: FontWeight.w600,
                fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
              ),
            ),
          ],
        ),
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            activeTrackColor: ext.ctaBg,
            thumbColor: ext.ctaBg,
            overlayColor: ext.primary.withValues(alpha: 0.16),
          ),
          child: RangeSlider(
            values: RangeValues(currentMin, currentMax),
            min: minBound,
            max: maxBound,
            divisions: isInt && (maxBound - minBound) <= 100
                ? (maxBound - minBound).round()
                : 20,
            labels: RangeLabels(fmt(currentMin), fmt(currentMax)),
            onChanged: (values) {
              _updateDraft(() {
                if (values.start <= minBound && values.end >= maxBound) {
                  _draft.remove(attrKey);
                } else {
                  _draft[attrKey] = <String, num>{
                    'min': isInt ? values.start.round() : values.start,
                    'max': isInt ? values.end.round() : values.end,
                  };
                }
              });
            },
          ),
        ),
      ],
    );
  }

  Widget _buildMultiSelectFacet({
    required String attrKey,
    required CategoryFieldDef field,
    required SellOxModeThemeExtension ext,
    required bool isMl,
  }) {
    final options = field.options ?? const <CategoryFieldOption>[];
    final selectedSet = <String>{
      if (_draft[attrKey] is List)
        for (final item in _draft[attrKey] as List) item.toString()
      else if (_draft[attrKey] is String)
        _draft[attrKey] as String,
    };

    return Wrap(
      spacing: SellOxSpacing.sm,
      runSpacing: SellOxSpacing.xs,
      children: options.map((opt) {
        final isSelected = selectedSet.contains(opt.value);
        final optLabel = isMl ? opt.label.ml : opt.label.en;
        return FilterChip(
          label: Text(
            optLabel,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.bodySm.copyWith(
              color: isSelected ? ext.badgeText : ext.inkPrimary,
              fontWeight: isSelected ? FontWeight.w600 : FontWeight.w400,
            ),
          ),
          selected: isSelected,
          selectedColor: ext.primarySoft,
          checkmarkColor: ext.badgeText,
          backgroundColor: ext.surface,
          materialTapTargetSize: MaterialTapTargetSize.padded,
          side: BorderSide(
            color: isSelected ? ext.primary : ext.borderSubtle,
            width: isSelected ? 1.5 : 1.0,
          ),
          onSelected: (selected) {
            _updateDraft(() {
              final next = Set<String>.of(selectedSet);
              if (selected) {
                next.add(opt.value);
              } else {
                next.remove(opt.value);
              }
              if (next.isEmpty) {
                _draft.remove(attrKey);
              } else {
                _draft[attrKey] = next.toList(growable: false);
              }
            });
          },
        );
      }).toList(growable: false),
    );
  }

  Widget _buildBooleanFacet({
    required AppLocalizations l10n,
    required String attrKey,
    required String label,
    required SellOxModeThemeExtension ext,
  }) {
    final isYes = _draft[attrKey] == true;
    return Wrap(
      spacing: SellOxSpacing.sm,
      runSpacing: SellOxSpacing.xs,
      children: <Widget>[
        FilterChip(
          label: Text(
            l10n.shellFilterYesPrefix(label),
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          ),
          selected: isYes,
          selectedColor: ext.primarySoft,
          checkmarkColor: ext.badgeText,
          materialTapTargetSize: MaterialTapTargetSize.padded,
          onSelected: (selected) {
            _updateDraft(() {
              if (selected) {
                _draft[attrKey] = true;
              } else {
                _draft.remove(attrKey);
              }
            });
          },
        ),
      ],
    );
  }
}
