import 'dart:convert';
import 'dart:io';

/// Generates `lib/core/l10n/l10n_coverage.g.dart` from `lib/core/l10n/arb/app_*.arb`.
///
/// Counts non-`@` message keys present (and non-empty) in each locale compared
/// with `app_en.arb`. Pure Dart — run from `app/`:
/// ```sh
/// dart run tool/l10n/gen_coverage.dart
/// ```
void main(List<String> args) {
  final checkOnly = args.contains('--check');
  final arbDir = Directory('lib/core/l10n/arb');
  if (!arbDir.existsSync()) {
    stderr.writeln('Error: ${arbDir.path} not found. Run from app/.');
    exit(1);
  }

  final enFile = File('${arbDir.path}/app_en.arb');
  if (!enFile.existsSync()) {
    stderr.writeln('Error: ${enFile.path} not found.');
    exit(1);
  }

  final enMap = jsonDecode(enFile.readAsStringSync()) as Map<String, dynamic>;
  final templateKeys = enMap.keys.where((k) => !k.startsWith('@')).toSet();
  final counts = <String, int>{};

  final files = arbDir
      .listSync()
      .whereType<File>()
      .where((f) {
        final name = f.uri.pathSegments.last;
        return name.startsWith('app_') && name.endsWith('.arb');
      })
      .toList()
    ..sort((a, b) => a.path.compareTo(b.path));

  for (final file in files) {
    final name = file.uri.pathSegments.last;
    final code = name.substring('app_'.length, name.length - '.arb'.length);
    final raw = jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
    var count = 0;
    for (final key in templateKeys) {
      final val = raw[key];
      if (val is String && val.trim().isNotEmpty) {
        count++;
      }
    }
    counts[code] = count;
  }

  final sortedCodes = counts.keys.toList()..sort();
  final buffer = StringBuffer()
    ..writeln('// GENERATED CODE - DO NOT EDIT BY HAND.')
    ..writeln('// Run: dart run tool/l10n/gen_coverage.dart')
    ..writeln()
    ..writeln('/// Number of non-metadata message keys in `app_en.arb`.')
    ..writeln('const int kL10nTemplateKeyCount = ${templateKeys.length};')
    ..writeln()
    ..writeln(
        '/// Non-empty translated key counts matching `app_en.arb` per locale.')
    ..writeln('const Map<String, int> kL10nKeyCount = <String, int>{');
  for (final code in sortedCodes) {
    buffer.writeln("  '$code': ${counts[code]},");
  }
  buffer.writeln('};');

  final outFile = File('lib/core/l10n/l10n_coverage.g.dart');
  final content = buffer.toString();

  if (checkOnly) {
    if (!outFile.existsSync() || outFile.readAsStringSync() != content) {
      stderr.writeln(
        'Error: ${outFile.path} is out of date. Run: dart run tool/l10n/gen_coverage.dart',
      );
      exit(1);
    }
    stdout.writeln(
      'OK: ${outFile.path} is up to date (${sortedCodes.length} locales, ${templateKeys.length} template keys).',
    );
    return;
  }

  outFile.writeAsStringSync(content);
  stdout.writeln(
    'Wrote ${outFile.path} (${sortedCodes.length} locales, ${templateKeys.length} template keys).',
  );
}

