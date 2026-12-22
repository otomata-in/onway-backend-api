import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';

/// Pure evaluator for schema-driven `visibleWhen` rules (`eq`, `neq`, `in`,
/// `not_in`), `applicableListingTypes`, and validation bounds (`07 §7.2`).
abstract final class VisibleWhenEvaluator {
  /// Evaluates a generated [CategoryVisibleWhen] rule against [values].
  static bool evaluate(
    CategoryVisibleWhen? rule,
    Map<String, Object?> values,
  ) {
    if (rule == null) {
      return true;
    }
    return evaluateRaw(
      fieldKey: rule.fieldKey,
      op: rule.op.wireValue,
      expectedValue: rule.value,
      values: values,
    );
  }

  /// Evaluates a raw `(fieldKey, op, expectedValue)` rule against [values].
  static bool evaluateRaw({
    required String fieldKey,
    required String op,
    required Object? expectedValue,
    required Map<String, Object?> values,
  }) {
    final current = values[fieldKey];
    switch (op) {
      case 'eq':
        return _valuesEqual(current, expectedValue);
      case 'neq':
        return !_valuesEqual(current, expectedValue);
      case 'in':
        return _listContains(expectedValue, current);
      case 'not_in':
        if (expectedValue is! List) {
          return true;
        }
        return !_listContains(expectedValue, current);
      default:
        return true;
    }
  }

  /// Returns `true` when [field] should be displayed for the active
  /// [listingType] and current form [values].
  static bool isFieldVisible(
    CategoryFieldDef field, {
    required Map<String, Object?> values,
    ListingType? listingType,
  }) {
    final allowed = field.applicableListingTypes;
    if (allowed != null &&
        allowed.isNotEmpty &&
        listingType != null &&
        !allowed.contains(listingType)) {
      return false;
    }
    return evaluate(field.visibleWhen, values);
  }

  /// Validates [raw] against [field]'s required flag and validation rules,
  /// returning a localized (`en`/`ml`) error message or `null` when valid.
  static String? validateFieldValue(
    CategoryFieldDef field,
    Object? raw, {
    required Locale locale,
  }) {
    final isMl = locale.languageCode == 'ml';
    final label = isMl ? field.label.ml : field.label.en;
    final isRequired = field.requiredForPublish || (field.required ?? false);

    final isEmpty = raw == null ||
        (raw is String && raw.trim().isEmpty) ||
        (raw is List && raw.isEmpty);

    if (isEmpty) {
      if (!isRequired) {
        return null;
      }
      return isMl ? '$label ആവശ്യമാണ്' : '$label is required';
    }

    final rules = field.validation;
    if (rules == null) {
      return null;
    }

    if (field.type == CategoryFieldType.integer ||
        field.type == CategoryFieldType.number) {
      final num? parsed = raw is num ? raw : num.tryParse(raw.toString().trim());
      if (parsed == null) {
        return isMl ? 'സാധുവായ സംഖ്യ നൽകുക' : 'Enter a valid number';
      }
      if (field.type == CategoryFieldType.integer && parsed % 1 != 0) {
        return isMl ? 'പൂർണ്ണ സംഖ്യ നൽകുക' : 'Enter a whole number';
      }
      if (rules.min != null && parsed < rules.min!) {
        final minText = _formatBound(rules.min!);
        return isMl
            ? 'കുറഞ്ഞത് $minText ആയിരിക്കണം'
            : 'Minimum value is $minText';
      }
      if (rules.max != null && parsed > rules.max!) {
        final maxText = _formatBound(rules.max!);
        return isMl
            ? 'പരമാവധി $maxText വരെ മാത്രം'
            : 'Maximum value is $maxText';
      }
    } else if (field.type == CategoryFieldType.multiEnum && raw is List) {
      if (rules.minItems != null && raw.length < rules.minItems!) {
        return isMl
            ? 'കുറഞ്ഞത് ${rules.minItems} എണ്ണം തിരഞ്ഞെടുക്കുക'
            : 'Select at least ${rules.minItems}';
      }
      if (rules.maxItems != null && raw.length > rules.maxItems!) {
        return isMl
            ? 'പരമാവധി ${rules.maxItems} എണ്ണം വരെ മാത്രം'
            : 'Select at most ${rules.maxItems}';
      }
    } else if (raw is String) {
      final text = raw.trim();
      if (rules.minLength != null && text.length < rules.minLength!) {
        return isMl
            ? 'കുറഞ്ഞത് ${rules.minLength} അക്ഷരങ്ങൾ വേണം'
            : 'Must be at least ${rules.minLength} characters';
      }
      if (rules.maxLength != null && text.length > rules.maxLength!) {
        return isMl
            ? 'പരമാവധി ${rules.maxLength} അക്ഷരങ്ങൾ'
            : 'Must be at most ${rules.maxLength} characters';
      }
      if (rules.pattern != null && rules.pattern!.isNotEmpty) {
        try {
          if (!RegExp(rules.pattern!).hasMatch(text)) {
            return isMl ? 'ശരിയായ ഫോർമാറ്റ് നൽകുക' : 'Invalid format';
          }
        } on FormatException {
          // Ignore malformed server regex safely.
        }
      }
    }

    return null;
  }

  static bool _valuesEqual(Object? a, Object? b) {
    if (a == b) {
      return true;
    }
    if (a is num && b is num) {
      return a.toDouble() == b.toDouble();
    }
    if (a != null && b != null) {
      return a.toString() == b.toString();
    }
    return false;
  }

  static bool _listContains(Object? container, Object? candidate) {
    if (container is! List) {
      return false;
    }
    if (candidate is List) {
      return candidate.any((item) => _listContains(container, item));
    }
    for (final item in container) {
      if (_valuesEqual(item, candidate)) {
        return true;
      }
    }
    return false;
  }

  static String _formatBound(double value) {
    if (value == value.roundToDouble()) {
      return value.round().toString();
    }
    return value.toString();
  }
}
