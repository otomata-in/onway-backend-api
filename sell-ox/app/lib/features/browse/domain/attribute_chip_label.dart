import 'package:sellox/core/mode/category_schema_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';

/// Builds the user-facing label for an active `attr.*` filter chip.
///
/// Option values use their schema labels (`SUV`), other fields are prefixed with
/// the field name (`Year: 2018 – 2022`). Without a loaded [schema] the raw key
/// and values are made readable instead of being shown as-is.
String attributeChipLabel({
  required String key,
  required Object? value,
  required String languageCode,
  CategorySchema? schema,
}) {
  final fieldKey = key.startsWith('attr.') ? key.substring(5) : key;
  CategoryFieldDef? field;
  for (final f in schema?.fields ?? const <CategoryFieldDef>[]) {
    if (f.key == fieldKey) {
      field = f;
      break;
    }
  }
  final name = field?.label.forLanguageCode(languageCode) ?? _humanize(fieldKey);

  if (value is bool) {
    return value ? name : '$name: ✕';
  }
  if (value is Map) {
    final unit = field?.unit;
    final unitText = unit == null
        ? ''
        : ' ${LocalizedNames(en: unit.en, ml: unit.ml).forLanguageCode(languageCode)}';
    final min = _number(value['min']);
    final max = _number(value['max']);
    final range = switch ((min, max)) {
      (final String a, final String b) => '$a – $b$unitText',
      (final String a, null) => '≥ $a$unitText',
      (null, final String b) => '≤ $b$unitText',
      _ => '',
    };
    return range.isEmpty ? name : '$name: $range';
  }

  final values = value is Iterable ? value : <Object?>[value];
  var allOptions = true;
  final labels = <String>[];
  for (final v in values) {
    final raw = v?.toString().trim() ?? '';
    if (raw.isEmpty) {
      continue;
    }
    String? optionLabel;
    for (final o in field?.options ?? const <CategoryFieldOption>[]) {
      if (o.value == raw) {
        optionLabel = o.label.forLanguageCode(languageCode);
        break;
      }
    }
    if (optionLabel == null) {
      allOptions = false;
    }
    // Free text typed by the user is kept exactly as entered.
    labels.add(
      optionLabel ?? (raw.contains('_') || field == null ? _humanize(raw) : raw),
    );
  }
  if (labels.isEmpty) {
    return name;
  }
  final joined = labels.join(', ');
  return allOptions ? joined : '$name: $joined';
}

String? _number(Object? raw) {
  if (raw is! num) {
    return null;
  }
  return raw == raw.roundToDouble()
      ? raw.round().toString()
      : raw.toStringAsFixed(1);
}

String _humanize(String raw) {
  final text = raw.replaceAll('_', ' ').trim();
  return text.isEmpty ? raw : text[0].toUpperCase() + text.substring(1);
}
