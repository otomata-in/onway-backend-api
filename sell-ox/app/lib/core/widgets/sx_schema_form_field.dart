import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/mode/visible_when_evaluator.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/ist_date_formatter.dart';

/// Schema-driven dynamic form input widget rendering strictly from generated
/// [CategoryFieldDef] (`06 §6.4 #22`, `07 §7`).
///
/// Supports `string`, `text`, `integer`, `number`, `boolean`, `enum`
/// (chips / searchable dropdown), `multi_enum`, and `date` inputs localized in
/// `en`/`ml`, honors `visibleWhen`, validates bounds, and enforces `>= 48dp`
/// interactive targets.
class SxSchemaFormField extends StatelessWidget {
  const SxSchemaFormField({
    super.key,
    required this.field,
    required this.value,
    required this.onChanged,
    this.allValues = const <String, Object?>{},
    this.listingType,
    this.errorText,
    this.isAiPrefilled = false,
    this.enabled = true,
    this.locale,
  });

  final CategoryFieldDef field;
  final Object? value;
  final ValueChanged<Object?> onChanged;

  /// Current form map used to evaluate `field.visibleWhen`.
  final Map<String, Object?> allValues;
  final ListingType? listingType;
  final String? errorText;
  final bool isAiPrefilled;
  final bool enabled;
  final Locale? locale;

  @override
  Widget build(BuildContext context) {
    final activeLocale = locale ?? Localizations.localeOf(context);
    final isVisible = VisibleWhenEvaluator.isFieldVisible(
      field,
      values: allValues,
      listingType: listingType,
    );
    if (!isVisible) {
      return const SizedBox.shrink();
    }

    final ext = SellOxModeThemeExtension.of(context);
    final l10n = AppLocalizations.of(context);
    final isMl = activeLocale.languageCode == 'ml';
    final label = isMl ? field.label.ml : field.label.en;
    final isRequired = field.requiredForPublish || (field.required ?? false);
    final unitText =
        field.unit == null ? null : (isMl ? field.unit!.ml : field.unit!.en);
    final placeholder = field.uiHint?.placeholder == null
        ? null
        : (isMl
            ? field.uiHint!.placeholder!.ml
            : field.uiHint!.placeholder!.en);

    // Boolean renders as a full-row SwitchListTile (>= 56dp height).
    if (field.type == CategoryFieldType.boolean) {
      return _buildBooleanField(
        ext: ext,
        label: label,
        isRequired: isRequired,
      );
    }

    final control = switch (field.type) {
      CategoryFieldType.enumValue => _buildEnumField(
          context: context,
          l10n: l10n,
          ext: ext,
          locale: activeLocale,
          isMl: isMl,
          label: label,
          placeholder: placeholder,
        ),
      CategoryFieldType.multiEnum => _buildMultiEnumField(
          ext: ext,
          isMl: isMl,
        ),
      CategoryFieldType.integer || CategoryFieldType.number => _NumericInput(
          field: field,
          value: value,
          unitText: unitText,
          placeholder: placeholder,
          enabled: enabled,
          isAiPrefilled: isAiPrefilled,
          hasError: errorText != null && errorText!.isNotEmpty,
          ext: ext,
          onChanged: onChanged,
        ),
      CategoryFieldType.date => _buildDateField(
          context: context,
          l10n: l10n,
          ext: ext,
          locale: activeLocale,
        ),
      CategoryFieldType.string ||
      CategoryFieldType.text ||
      CategoryFieldType.unknown =>
        _TextInput(
          field: field,
          value: value,
          unitText: unitText,
          placeholder: placeholder,
          enabled: enabled,
          isAiPrefilled: isAiPrefilled,
          hasError: errorText != null && errorText!.isNotEmpty,
          ext: ext,
          onChanged: onChanged,
        ),
      CategoryFieldType.boolean => const SizedBox.shrink(),
    };

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: <Widget>[
        _FieldLabelRow(
          label: label,
          isRequired: isRequired,
          isAiPrefilled: isAiPrefilled,
          ext: ext,
        ),
        const SizedBox(height: SellOxSpacing.xs + 2),
        control,
        if (errorText != null && errorText!.isNotEmpty) ...<Widget>[
          const SizedBox(height: SellOxSpacing.xs),
          Semantics(
            liveRegion: true,
            child: Text(
              errorText!,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.caption.copyWith(
                color: Theme.of(context).colorScheme.error,
              ),
            ),
          ),
        ],
      ],
    );
  }

  Widget _buildBooleanField({
    required SellOxModeThemeExtension ext,
    required String label,
    required bool isRequired,
  }) {
    final boolValue = value == true;
    return DecoratedBox(
      decoration: BoxDecoration(
        color: isAiPrefilled ? ext.primarySoft.withValues(alpha: 0.45) : ext.surface,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        border: Border.all(
          color: errorText != null && errorText!.isNotEmpty
              ? SellOxColors.dangerRed
              : ext.borderSubtle,
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          SwitchListTile(
            value: boolValue,
            onChanged: enabled ? (next) => onChanged(next) : null,
            activeThumbColor: ext.ctaBg,
            contentPadding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.xs,
            ),
            title: _FieldLabelRow(
              label: label,
              isRequired: isRequired,
              isAiPrefilled: isAiPrefilled,
              ext: ext,
            ),
          ),
          if (errorText != null && errorText!.isNotEmpty)
            Padding(
              padding: const EdgeInsets.only(
                left: SellOxSpacing.md,
                right: SellOxSpacing.md,
                bottom: SellOxSpacing.sm,
              ),
              child: Semantics(
                liveRegion: true,
                child: Text(
                  errorText!,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.caption.copyWith(
                    color: SellOxColors.dangerRed,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildEnumField({
    required BuildContext context,
    required AppLocalizations l10n,
    required SellOxModeThemeExtension ext,
    required Locale locale,
    required bool isMl,
    required String label,
    required String? placeholder,
  }) {
    final options = field.options ?? const <CategoryFieldOption>[];
    final useDropdown = field.uiHint?.widget == CategoryFieldUiHintWidget.dropdown ||
        options.length > 6;

    if (!useDropdown) {
      return Wrap(
        spacing: SellOxSpacing.sm,
        runSpacing: SellOxSpacing.xs,
        children: options.map((opt) {
          final isSelected = value?.toString() == opt.value;
          final optLabel = isMl ? opt.label.ml : opt.label.en;
          return ChoiceChip(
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
            backgroundColor: ext.surface,
            materialTapTargetSize: MaterialTapTargetSize.padded,
            side: BorderSide(
              color: isSelected ? ext.primary : ext.borderSubtle,
              width: isSelected ? 1.5 : 1.0,
            ),
            onSelected: enabled
                ? (selected) => onChanged(selected ? opt.value : null)
                : null,
          );
        }).toList(growable: false),
      );
    }

    CategoryFieldOption? selectedOpt;
    for (final opt in options) {
      if (opt.value == value?.toString()) {
        selectedOpt = opt;
        break;
      }
    }
    final displayText = selectedOpt != null
        ? (isMl ? selectedOpt.label.ml : selectedOpt.label.en)
        : (placeholder ?? l10n.shellSelectOptionPlaceholder);

    return Material(
      color: isAiPrefilled ? ext.primarySoft.withValues(alpha: 0.45) : ext.surface,
      borderRadius: BorderRadius.circular(SellOxRadius.md),
      child: InkWell(
        onTap: enabled
            ? () => _showOptionPickerSheet(
                  context: context,
                  title: label,
                  options: options,
                  selectedValue: value?.toString(),
                  locale: locale,
                  onSelected: onChanged,
                )
            : null,
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        child: Container(
          constraints: const BoxConstraints(minHeight: SellOxSpacing.touchMin),
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.md,
            vertical: SellOxSpacing.sm,
          ),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            border: Border.all(
              color: errorText != null && errorText!.isNotEmpty
                  ? Theme.of(context).colorScheme.error
                  : ext.borderStrong,
            ),
          ),
          child: Row(
            children: <Widget>[
              Expanded(
                child: Text(
                  displayText,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.body.copyWith(
                    color: selectedOpt != null ? ext.inkPrimary : ext.inkMuted,
                  ),
                ),
              ),
              Icon(
                Icons.keyboard_arrow_down_rounded,
                color: ext.inkSecondary,
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildMultiEnumField({
    required SellOxModeThemeExtension ext,
    required bool isMl,
  }) {
    final options = field.options ?? const <CategoryFieldOption>[];
    final currentSet = <String>{
      if (value is List)
        for (final item in value as List) item.toString(),
    };

    return Wrap(
      spacing: SellOxSpacing.sm,
      runSpacing: SellOxSpacing.xs,
      children: options.map((opt) {
        final isSelected = currentSet.contains(opt.value);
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
          onSelected: enabled
              ? (selected) {
                  final next = Set<String>.of(currentSet);
                  if (selected) {
                    next.add(opt.value);
                  } else {
                    next.remove(opt.value);
                  }
                  onChanged(next.toList(growable: false));
                }
              : null,
        );
      }).toList(growable: false),
    );
  }

  Widget _buildDateField({
    required BuildContext context,
    required AppLocalizations l10n,
    required SellOxModeThemeExtension ext,
    required Locale locale,
  }) {
    DateTime? parsedDate;
    if (value is DateTime) {
      parsedDate = value as DateTime;
    } else if (value is String && (value as String).isNotEmpty) {
      parsedDate = DateTime.tryParse(value as String);
    }

    final displayText = parsedDate != null
        ? IstDateFormatter.formatDate(parsedDate, locale: locale)
        : l10n.shellSelectDatePlaceholder;

    return Material(
      color: isAiPrefilled ? ext.primarySoft.withValues(alpha: 0.45) : ext.surface,
      borderRadius: BorderRadius.circular(SellOxRadius.md),
      child: InkWell(
        borderRadius: BorderRadius.circular(SellOxRadius.md),
        onTap: enabled
            ? () async {
                final now = DateTime.now();
                final picked = await showDatePicker(
                  context: context,
                  initialDate: parsedDate ?? now,
                  firstDate: DateTime(1950),
                  lastDate: DateTime(now.year + 10),
                );
                if (picked != null) {
                  final formatted =
                      '${picked.year.toString().padLeft(4, '0')}-'
                      '${picked.month.toString().padLeft(2, '0')}-'
                      '${picked.day.toString().padLeft(2, '0')}';
                  onChanged(formatted);
                }
              }
            : null,
        child: Container(
          constraints: const BoxConstraints(minHeight: SellOxSpacing.touchMin),
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.md,
            vertical: SellOxSpacing.sm,
          ),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(SellOxRadius.md),
            border: Border.all(
              color: errorText != null && errorText!.isNotEmpty
                  ? Theme.of(context).colorScheme.error
                  : ext.borderStrong,
            ),
          ),
          child: Row(
            children: <Widget>[
              Icon(
                Icons.calendar_today_rounded,
                size: 18,
                color: ext.inkSecondary,
              ),
              const SizedBox(width: SellOxSpacing.sm),
              Expanded(
                child: Text(
                  displayText,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.body.copyWith(
                    color: parsedDate != null ? ext.inkPrimary : ext.inkMuted,
                    fontFeatures: const <FontFeature>[
                      FontFeature.tabularFigures(),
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

  Future<void> _showOptionPickerSheet({
    required BuildContext context,
    required String title,
    required List<CategoryFieldOption> options,
    required String? selectedValue,
    required Locale locale,
    required ValueChanged<Object?> onSelected,
  }) {
    return showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
      ),
      builder: (sheetCtx) {
        final ext = SellOxModeThemeExtension.of(sheetCtx);
        final isMl = locale.languageCode == 'ml';
        return _SearchableOptionSheet(
          title: title,
          options: options,
          selectedValue: selectedValue,
          isMl: isMl,
          ext: ext,
          onSelected: (val) {
            Navigator.of(sheetCtx).pop();
            onSelected(val);
          },
        );
      },
    );
  }
}

class _FieldLabelRow extends StatelessWidget {
  const _FieldLabelRow({
    required this.label,
    required this.isRequired,
    required this.isAiPrefilled,
    required this.ext,
  });

  final String label;
  final bool isRequired;
  final bool isAiPrefilled;
  final SellOxModeThemeExtension ext;

  @override
  Widget build(BuildContext context) {
    return Wrap(
      spacing: SellOxSpacing.sm,
      runSpacing: SellOxSpacing.xs,
      crossAxisAlignment: WrapCrossAlignment.center,
      children: <Widget>[
        Text(
          isRequired ? '$label *' : label,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          style: ext.typography.title.copyWith(color: ext.inkPrimary),
        ),
        if (isAiPrefilled)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
            decoration: BoxDecoration(
              color: ext.primarySoft,
              borderRadius: BorderRadius.circular(SellOxRadius.xs),
            ),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: <Widget>[
                Icon(Icons.auto_awesome_rounded, size: 12, color: ext.badgeText),
                const SizedBox(width: 3),
                Text(
                  AppLocalizations.of(context).shellAiSuggestedBadge,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.badge.copyWith(color: ext.badgeText),
                ),
              ],
            ),
          ),
      ],
    );
  }
}

class _TextInput extends StatefulWidget {
  const _TextInput({
    required this.field,
    required this.value,
    required this.unitText,
    required this.placeholder,
    required this.enabled,
    required this.isAiPrefilled,
    required this.hasError,
    required this.ext,
    required this.onChanged,
  });

  final CategoryFieldDef field;
  final Object? value;
  final String? unitText;
  final String? placeholder;
  final bool enabled;
  final bool isAiPrefilled;
  final bool hasError;
  final SellOxModeThemeExtension ext;
  final ValueChanged<Object?> onChanged;

  @override
  State<_TextInput> createState() => _TextInputState();
}

class _TextInputState extends State<_TextInput> {
  late final TextEditingController _controller;

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: widget.value?.toString() ?? '');
  }

  @override
  void didUpdateWidget(covariant _TextInput oldWidget) {
    super.didUpdateWidget(oldWidget);
    final nextText = widget.value?.toString() ?? '';
    if (nextText != _controller.text) {
      _controller.value = TextEditingValue(
        text: nextText,
        selection: TextSelection.collapsed(offset: nextText.length),
      );
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isMultiline = widget.field.type == CategoryFieldType.text &&
        ((widget.field.validation?.maxLength ?? 0) > 100);
    return TextFormField(
      controller: _controller,
      enabled: widget.enabled,
      maxLines: isMultiline ? 3 : 1,
      style: widget.ext.typography.body,
      decoration: InputDecoration(
        hintText: widget.placeholder,
        hintStyle: widget.ext.typography.body.copyWith(
          color: widget.ext.inkMuted,
        ),
        suffixText: widget.unitText,
        filled: true,
        fillColor: widget.isAiPrefilled
            ? widget.ext.primarySoft.withValues(alpha: 0.45)
            : widget.ext.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.md,
          vertical: SellOxSpacing.md,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          borderSide: BorderSide(
            color: widget.hasError
                ? Theme.of(context).colorScheme.error
                : widget.ext.borderStrong,
          ),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          borderSide: BorderSide(
            color: widget.hasError
                ? Theme.of(context).colorScheme.error
                : widget.ext.borderStrong,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          borderSide: BorderSide(color: widget.ext.primary, width: 2),
        ),
      ),
      onChanged: (raw) => widget.onChanged(raw.isEmpty ? null : raw),
    );
  }
}

class _NumericInput extends StatefulWidget {
  const _NumericInput({
    required this.field,
    required this.value,
    required this.unitText,
    required this.placeholder,
    required this.enabled,
    required this.isAiPrefilled,
    required this.hasError,
    required this.ext,
    required this.onChanged,
  });

  final CategoryFieldDef field;
  final Object? value;
  final String? unitText;
  final String? placeholder;
  final bool enabled;
  final bool isAiPrefilled;
  final bool hasError;
  final SellOxModeThemeExtension ext;
  final ValueChanged<Object?> onChanged;

  @override
  State<_NumericInput> createState() => _NumericInputState();
}

class _NumericInputState extends State<_NumericInput> {
  late final TextEditingController _controller;
  late final FocusNode _focusNode;

  static String _formatValue(Object? value) {
    if (value == null) return '';
    if (value is int) return value.toString();
    if (value is double) {
      if (!value.isFinite) return '';
      if (value == value.roundToDouble()) {
        return value.toInt().toString();
      }
      return value.toString();
    }
    final raw = value.toString();
    if (raw.endsWith('.0') && double.tryParse(raw) != null) {
      return raw.substring(0, raw.length - 2);
    }
    return raw;
  }

  static num? _parseNum(String raw) => num.tryParse(raw.trim());

  @override
  void initState() {
    super.initState();
    _controller = TextEditingController(text: _formatValue(widget.value));
    _focusNode = FocusNode();
  }

  @override
  void didUpdateWidget(covariant _NumericInput oldWidget) {
    super.didUpdateWidget(oldWidget);
    // Never fight the user's cursor/backspace while the field is focused.
    if (_focusNode.hasFocus) {
      return;
    }
    final nextText = _formatValue(widget.value);
    if (nextText == _controller.text) {
      return;
    }
    // Treat numerically equal strings (e.g. "182" vs "182.0") as unchanged.
    final currentNum = _parseNum(_controller.text);
    final nextNum = _parseNum(nextText);
    if (currentNum != null && nextNum != null && currentNum == nextNum) {
      return;
    }
    _controller.value = TextEditingValue(
      text: nextText,
      selection: TextSelection.collapsed(offset: nextText.length),
    );
  }

  @override
  void dispose() {
    _focusNode.dispose();
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final isInteger = widget.field.type == CategoryFieldType.integer;
    return TextFormField(
      controller: _controller,
      focusNode: _focusNode,
      enabled: widget.enabled,
      keyboardType: TextInputType.numberWithOptions(decimal: !isInteger),
      inputFormatters: <TextInputFormatter>[
        if (isInteger)
          FilteringTextInputFormatter.allow(RegExp(r'^-?\d*$'))
        else
          FilteringTextInputFormatter.allow(RegExp(r'^-?\d*\.?\d*$')),
      ],
      style: widget.ext.typography.body.copyWith(
        fontFeatures: const <FontFeature>[FontFeature.tabularFigures()],
      ),
      decoration: InputDecoration(
        hintText: widget.placeholder,
        hintStyle: widget.ext.typography.body.copyWith(
          color: widget.ext.inkMuted,
        ),
        suffixText: widget.unitText,
        filled: true,
        fillColor: widget.isAiPrefilled
            ? widget.ext.primarySoft.withValues(alpha: 0.45)
            : widget.ext.surface,
        contentPadding: const EdgeInsets.symmetric(
          horizontal: SellOxSpacing.md,
          vertical: SellOxSpacing.md,
        ),
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          borderSide: BorderSide(
            color: widget.hasError
                ? Theme.of(context).colorScheme.error
                : widget.ext.borderStrong,
          ),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          borderSide: BorderSide(
            color: widget.hasError
                ? Theme.of(context).colorScheme.error
                : widget.ext.borderStrong,
          ),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(SellOxRadius.md),
          borderSide: BorderSide(color: widget.ext.primary, width: 2),
        ),
      ),
      onChanged: (raw) {
        final trimmed = raw.trim();
        if (trimmed.isEmpty) {
          widget.onChanged(null);
          return;
        }
        if (isInteger) {
          widget.onChanged(int.tryParse(trimmed));
        } else {
          widget.onChanged(double.tryParse(trimmed));
        }
      },
    );
  }
}

class _SearchableOptionSheet extends StatefulWidget {
  const _SearchableOptionSheet({
    required this.title,
    required this.options,
    required this.selectedValue,
    required this.isMl,
    required this.ext,
    required this.onSelected,
  });

  final String title;
  final List<CategoryFieldOption> options;
  final String? selectedValue;
  final bool isMl;
  final SellOxModeThemeExtension ext;
  final ValueChanged<String> onSelected;

  @override
  State<_SearchableOptionSheet> createState() => _SearchableOptionSheetState();
}

class _SearchableOptionSheetState extends State<_SearchableOptionSheet> {
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final normalized = _query.trim().toLowerCase();
    final filtered = widget.options.where((opt) {
      if (normalized.isEmpty) {
        return true;
      }
      return opt.label.en.toLowerCase().contains(normalized) ||
          opt.label.ml.toLowerCase().contains(normalized) ||
          opt.value.toLowerCase().contains(normalized);
    }).toList(growable: false);

    return DraggableScrollableSheet(
      initialChildSize: 0.6,
      minChildSize: 0.4,
      maxChildSize: 0.9,
      expand: false,
      builder: (_, scrollController) {
        return Column(
          children: <Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Container(
              width: 36,
              height: 4,
              decoration: BoxDecoration(
                color: widget.ext.borderStrong.withValues(alpha: 0.4),
                borderRadius: BorderRadius.circular(SellOxRadius.pill),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(SellOxSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: <Widget>[
                  Text(widget.title, style: widget.ext.typography.h2),
                  const SizedBox(height: SellOxSpacing.sm),
                  TextField(
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.search_rounded),
                      hintText: AppLocalizations.of(context).shellSearchEllipsisHint,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(SellOxRadius.md),
                      ),
                    ),
                    onChanged: (val) => setState(() => _query = val),
                  ),
                ],
              ),
            ),
            Expanded(
              child: ListView.builder(
                controller: scrollController,
                itemCount: filtered.length,
                itemBuilder: (_, idx) {
                  final opt = filtered[idx];
                  final selected = opt.value == widget.selectedValue;
                  final label = widget.isMl ? opt.label.ml : opt.label.en;
                  return ListTile(
                    minVerticalPadding: 14,
                    title: Text(
                      label,
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: widget.ext.typography.body.copyWith(
                        fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                        color: selected
                            ? widget.ext.badgeText
                            : widget.ext.inkPrimary,
                      ),
                    ),
                    trailing: selected
                        ? Icon(Icons.check_rounded, color: widget.ext.primary)
                        : null,
                    onTap: () => widget.onSelected(opt.value),
                  );
                },
              ),
            ),
          ],
        );
      },
    );
  }
}
