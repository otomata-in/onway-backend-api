import 'dart:convert';
import 'dart:io';

/// Extracts simple `isMl ? '<ml>' : '<en>'` getters and methods from a Feature
/// `*_strings.dart` file into `lib/core/l10n/arb_src/<feature>/app_{en,ml}.arb`
/// and prints any complex entries for manual conversion.
///
/// Usage (from `app/`):
/// ```sh
/// dart run tool/l10n/extract_bilingual.dart lib/features/sell/presentation/sell_strings.dart sell [--write]
/// ```
///
/// By default runs in dry-run mode and reports what it would extract.
/// Pass `--write` to write the ARB files and rewrite simple getters in the Dart file.
void main(List<String> args) {
  final flags = args.where((a) => a.startsWith('--')).toSet();
  final positional = args.where((a) => !a.startsWith('--')).toList();
  if (positional.length < 2) {
    stderr.writeln(
      'Usage: dart run tool/l10n/extract_bilingual.dart <strings_file> <feature> [--write]',
    );
    exit(1);
  }

  final filePath = positional[0];
  final feature = positional[1];
  final write = flags.contains('--write');

  final file = File(filePath);
  if (!file.existsSync()) {
    stderr.writeln('Error: $filePath not found.');
    exit(1);
  }

  final source = file.readAsStringSync();
  final enEntries = <String, dynamic>{'@@locale': 'en'};
  final mlEntries = <String, dynamic>{'@@locale': 'ml'};
  final unparsed = <String>[];

  // Match simple single-string getters: String get foo => isMl ? '...' : '...';
  final getterPattern = RegExp(
    r"String\s+get\s+(\w+)\s*=>\s*isMl\s*\?\s*'((?:\\.|[^'\\])*)'\s*:\s*'((?:\\.|[^'\\])*)'\s*;",
    multiLine: true,
  );

  // Match simple single-param/multi-param String methods:
  // String foo(String a, int b) => isMl ? '...$a...' : '...$a...';
  final methodPattern = RegExp(
    r"String\s+(\w+)\(([^)]*)\)\s*=>\s*isMl\s*\?\s*'((?:\\.|[^'\\])*)'\s*:\s*'((?:\\.|[^'\\])*)'\s*;",
    multiLine: true,
  );

  // Match List<String> getters: List<String> get foo => isMl ? const <String>[...] : const <String>[...];
  final listPattern = RegExp(
    r'List<String>\s+get\s+(\w+)\s*=>\s*isMl\s*\?\s*(?:const\s*)?(?:<String>)?\[([^\]]*)\]\s*:\s*(?:const\s*)?(?:<String>)?\[([^\]]*)\]\s*;',
    multiLine: true,
  );

  var extractedCount = 0;

  String arbKey(String name) =>
      '$feature${name[0].toUpperCase()}${name.substring(1)}';

  String unescapeDartSingle(String s) =>
      s.replaceAll(r"\'", "'").replaceAll(r'\"', '"').replaceAll(r'\n', '\n').replaceAll(r'\\', r'\');

  String toArbInterpolation(String s) {
    var out = s.replaceAllMapped(RegExp(r'\$\{(\w+)\}'), (m) => '{${m[1]}}');
    out = out.replaceAllMapped(RegExp(r'\$(\w+)'), (m) => '{${m[1]}}');
    return out;
  }

  String rewritten = source;

  for (final m in getterPattern.allMatches(source)) {
    final name = m.group(1)!;
    final mlRaw = unescapeDartSingle(m.group(2)!);
    final enRaw = unescapeDartSingle(m.group(3)!);
    if (mlRaw.contains(r'$') || enRaw.contains(r'$')) {
      unparsed.add('getter $name (contains interpolation)');
      continue;
    }
    final key = arbKey(name);
    enEntries[key] = enRaw;
    mlEntries[key] = mlRaw;
    rewritten = rewritten.replaceFirst(m.group(0)!, 'String get $name => _l.$key;');
    extractedCount++;
  }

  for (final m in methodPattern.allMatches(source)) {
    final name = m.group(1)!;
    final paramsRaw = m.group(2)!.trim();
    final mlRaw = unescapeDartSingle(m.group(3)!);
    final enRaw = unescapeDartSingle(m.group(4)!);

    if (paramsRaw.isEmpty || paramsRaw.contains('{') || paramsRaw.contains('[')) {
      unparsed.add('method $name($paramsRaw) (optional/named params)');
      continue;
    }

    final placeholders = <String, dynamic>{};
    final argNames = <String>[];
    var valid = true;
    for (final part in paramsRaw.split(',')) {
      final tokens = part.trim().split(RegExp(r'\s+'));
      if (tokens.length < 2) {
        valid = false;
        break;
      }
      final type = tokens[0];
      final argName = tokens[1];
      argNames.add(argName);
      final arbType = (type == 'int' || type == 'num' || type == 'double') ? type : 'String';
      placeholders[argName] = <String, dynamic>{'type': arbType};
    }
    if (!valid || enRaw.contains(r'${') && !RegExp(r'^\$\{\w+\}').hasMatch(enRaw)) {
      // Allow simple ${varName}, skip complex expressions.
      if (RegExp(r'\$\{[^}\w]|\$\{\w+[^}]+\}').hasMatch(enRaw) ||
          RegExp(r'\$\{[^}\w]|\$\{\w+[^}]+\}').hasMatch(mlRaw)) {
        unparsed.add('method $name($paramsRaw) (complex interpolation)');
        continue;
      }
    }

    final key = arbKey(name);
    enEntries[key] = toArbInterpolation(enRaw);
    enEntries['@$key'] = <String, dynamic>{'placeholders': placeholders};
    mlEntries[key] = toArbInterpolation(mlRaw);
    rewritten = rewritten.replaceFirst(
      m.group(0)!,
      'String $name($paramsRaw) => _l.$key(${argNames.join(', ')});',
    );
    extractedCount++;
  }

  for (final m in listPattern.allMatches(source)) {
    final name = m.group(1)!;
    final mlItems = RegExp(r"'((?:\\.|[^'\\])*)'")
        .allMatches(m.group(2)!)
        .map((x) => unescapeDartSingle(x.group(1)!))
        .toList();
    final enItems = RegExp(r"'((?:\\.|[^'\\])*)'")
        .allMatches(m.group(3)!)
        .map((x) => unescapeDartSingle(x.group(1)!))
        .toList();
    if (mlItems.length != enItems.length || enItems.isEmpty) {
      unparsed.add('list $name (length mismatch or empty)');
      continue;
    }
    final refs = <String>[];
    for (var i = 0; i < enItems.length; i++) {
      final key = '${arbKey(name)}$i';
      enEntries[key] = enItems[i];
      mlEntries[key] = mlItems[i];
      refs.add('_l.$key');
    }
    rewritten = rewritten.replaceFirst(
      m.group(0)!,
      'List<String> get $name => <String>[${refs.join(', ')}];',
    );
    extractedCount++;
  }

  // Report any remaining `isMl ?` lines.
  final remaining = RegExp(r'isMl\s*\?').allMatches(rewritten).length;

  stdout.writeln(
    '${write ? "EXTRACTED" : "DRY-RUN"} $filePath -> feature "$feature": $extractedCount members extracted, $remaining `isMl ?` remaining.',
  );
  for (final u in unparsed) {
    stdout.writeln('  MANUAL: $u');
  }

  if (write) {
    final outDir = Directory('lib/core/l10n/arb_src/$feature');
    if (!outDir.existsSync()) outDir.createSync(recursive: true);

    const encoder = JsonEncoder.withIndent('  ');
    File('${outDir.path}/app_en.arb').writeAsStringSync('${encoder.convert(enEntries)}\n');
    File('${outDir.path}/app_ml.arb').writeAsStringSync('${encoder.convert(mlEntries)}\n');
    file.writeAsStringSync(rewritten);
    stdout.writeln('  Wrote ${outDir.path}/app_en.arb & app_ml.arb (remember to update class constructor to take AppLocalizations _l).');
  }
}
