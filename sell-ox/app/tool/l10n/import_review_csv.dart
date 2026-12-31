import 'dart:convert';
import 'dart:io';

/// Imports reviewed translations from a CSV created by `export_review_csv.dart`
/// into `lib/core/l10n/arb_src/<feature>/app_<lang>.arb` (matching each key's
/// owning feature folder).
///
/// Usage (from `app/`):
/// ```sh
/// dart run tool/l10n/import_review_csv.dart hi tool/l10n/review_hi.csv
/// ```
void main(List<String> args) {
  if (args.length < 2) {
    stderr.writeln('Usage: dart run tool/l10n/import_review_csv.dart <lang> <csv>');
    exit(1);
  }
  final lang = args[0];
  final csvFile = File(args[1]);
  if (!csvFile.existsSync()) {
    stderr.writeln('Error: ${csvFile.path} not found.');
    exit(1);
  }

  // Build key -> feature map from arb_src/*/app_en.arb.
  final keyOwner = <String, String>{};
  final srcRoot = Directory('lib/core/l10n/arb_src');
  for (final dir in srcRoot.listSync().whereType<Directory>()) {
    final feature = dir.uri.pathSegments.where((s) => s.isNotEmpty).last;
    final en = File('${dir.path}/app_en.arb');
    if (!en.existsSync()) continue;
    final map = jsonDecode(en.readAsStringSync()) as Map<String, dynamic>;
    for (final k in map.keys) {
      if (!k.startsWith('@')) keyOwner[k] = feature;
    }
  }

  final rows = _parseCsv(csvFile.readAsStringSync());
  if (rows.length < 2) {
    stderr.writeln('Error: CSV has no data rows.');
    exit(1);
  }

  final updates = <String, Map<String, String>>{};
  for (final row in rows.skip(1)) {
    if (row.length < 4) continue;
    final key = row[0].trim();
    final tr = row[3];
    if (key.isEmpty || tr.trim().isEmpty) continue;
    final feature = keyOwner[key];
    if (feature == null) continue;
    (updates[feature] ??= <String, String>{})[key] = tr;
  }

  const encoder = JsonEncoder.withIndent('  ');
  var total = 0;
  for (final entry in updates.entries) {
    final file = File('${srcRoot.path}/${entry.key}/app_$lang.arb');
    final map = file.existsSync()
        ? (jsonDecode(file.readAsStringSync()) as Map<String, dynamic>)
        : <String, dynamic>{'@@locale': lang};
    map['@@locale'] = lang;
    for (final kv in entry.value.entries) {
      map[kv.key] = kv.value;
      total++;
    }
    file.writeAsStringSync('${encoder.convert(map)}\n');
  }
  stdout.writeln('Imported $total translations for "$lang" across ${updates.length} features.');
}

List<List<String>> _parseCsv(String input) {
  final rows = <List<String>>[];
  final row = <String>[];
  final cell = StringBuffer();
  var inQuotes = false;

  for (var i = 0; i < input.length; i++) {
    final c = input[i];
    if (inQuotes) {
      if (c == '"') {
        if (i + 1 < input.length && input[i + 1] == '"') {
          cell.write('"');
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        cell.write(c);
      }
    } else if (c == '"') {
      inQuotes = true;
    } else if (c == ',') {
      row.add(cell.toString());
      cell.clear();
    } else if (c == '\n') {
      row.add(cell.toString());
      cell.clear();
      rows.add(List<String>.from(row));
      row.clear();
    } else if (c != '\r') {
      cell.write(c);
    }
  }
  if (cell.isNotEmpty || row.isNotEmpty) {
    row.add(cell.toString());
    rows.add(row);
  }
  return rows;
}
