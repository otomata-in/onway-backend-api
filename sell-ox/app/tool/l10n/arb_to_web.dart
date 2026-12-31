import 'dart:convert';
import 'dart:io';

/// Exports merged Flutter ARB catalogs (`lib/core/l10n/arb/app_<lang>.arb`)
/// into web message JSON files (`../web/src/i18n/messages/<lang>.json`) so
/// Flutter and Web share a single source of truth.
///
/// Strips `@@locale` and `@key` metadata, keeping ICU message strings verbatim.
/// Run from `app/`:
/// ```sh
/// dart run tool/l10n/arb_to_web.dart
/// ```
void main() {
  final arbDir = Directory('lib/core/l10n/arb');
  final outDir = Directory('../web/src/i18n/messages');
  if (!arbDir.existsSync()) {
    stderr.writeln('Error: ${arbDir.path} not found. Run from app/.');
    exit(1);
  }
  if (!outDir.existsSync()) {
    outDir.createSync(recursive: true);
  }

  final files = arbDir
      .listSync()
      .whereType<File>()
      .where((f) {
        final name = f.uri.pathSegments.last;
        return name.startsWith('app_') && name.endsWith('.arb');
      })
      .toList()
    ..sort((a, b) => a.path.compareTo(b.path));

  var count = 0;
  var keyCount = 0;
  for (final file in files) {
    final name = file.uri.pathSegments.last;
    final code = name.substring(4, name.length - 4);
    final raw = jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
    final out = <String, String>{};
    for (final entry in raw.entries) {
      if (entry.key.startsWith('@')) continue;
      final v = entry.value;
      if (v is String) {
        out[entry.key] = v;
      }
    }
    if (code == 'en') keyCount = out.length;
    final outFile = File('${outDir.path}/$code.json');
    outFile.writeAsStringSync('${jsonEncode(out)}\n');
    count++;
  }
  stdout.writeln('Exported $count web message catalogs ($keyCount keys) -> ${outDir.path}');
}

