import 'dart:convert';
import 'dart:io';

/// Exports a language catalog as CSV for native-speaker review.
///
/// Columns: `key,en,description,translation`
/// Usage (from `app/`):
/// ```sh
/// dart run tool/l10n/export_review_csv.dart hi [out.csv]
/// ```
void main(List<String> args) {
  if (args.isEmpty) {
    stderr.writeln('Usage: dart run tool/l10n/export_review_csv.dart <lang> [out.csv]');
    exit(1);
  }
  final lang = args[0];
  final outPath = args.length > 1 ? args[1] : 'tool/l10n/review_$lang.csv';

  final enFile = File('lib/core/l10n/arb/app_en.arb');
  final langFile = File('lib/core/l10n/arb/app_$lang.arb');
  if (!enFile.existsSync()) {
    stderr.writeln('Error: ${enFile.path} not found.');
    exit(1);
  }
  final enMap = jsonDecode(enFile.readAsStringSync()) as Map<String, dynamic>;
  final langMap = langFile.existsSync()
      ? jsonDecode(langFile.readAsStringSync()) as Map<String, dynamic>
      : <String, dynamic>{};

  final keys = enMap.keys.where((k) => !k.startsWith('@')).toList()..sort();
  final buf = StringBuffer()..writeln('key,en,description,translation');

  String esc(String v) => '"${v.replaceAll('"', '""')}"';

  for (final k in keys) {
    final enVal = enMap[k] as String? ?? '';
    final meta = enMap['@$k'];
    final desc = meta is Map<String, dynamic> ? (meta['description'] as String? ?? '') : '';
    final tr = langMap[k] as String? ?? '';
    buf.writeln('${esc(k)},${esc(enVal)},${esc(desc)},${esc(tr)}');
  }

  File(outPath).writeAsStringSync(buf.toString());
  stdout.writeln('Exported ${keys.length} keys for "$lang" -> $outPath');
}
