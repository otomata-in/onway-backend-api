import 'dart:convert';
import 'dart:io';

/// Merges per-feature ARB source files from `lib/core/l10n/arb_src/<feature>/app_<lang>.arb`
/// into `lib/core/l10n/arb/app_<lang>.arb`.
///
/// Fails on duplicate message keys across features. Preserves `@@locale` and
/// `@key` metadata from `app_en.arb` sources. Run from `app/`:
/// ```sh
/// dart run tool/l10n/merge_arb.dart
/// ```
void main(List<String> args) {
  final srcRoot = Directory('lib/core/l10n/arb_src');
  final outRoot = Directory('lib/core/l10n/arb');
  final checkOnly = args.contains('--check');

  if (!srcRoot.existsSync()) {
    stderr.writeln('Error: ${srcRoot.path} not found. Run from app/.');
    exit(1);
  }
  if (!outRoot.existsSync()) {
    outRoot.createSync(recursive: true);
  }

  final featureDirs = srcRoot
      .listSync()
      .whereType<Directory>()
      .toList()
    ..sort((a, b) => a.path.compareTo(b.path));

  // Discover all locale codes present in any feature folder.
  final locales = <String>{};
  for (final dir in featureDirs) {
    for (final entity in dir.listSync().whereType<File>()) {
      final name = entity.uri.pathSegments.last;
      if (name.startsWith('app_') && name.endsWith('.arb')) {
        locales.add(name.substring('app_'.length, name.length - '.arb'.length));
      }
    }
  }
  final sortedLocales = locales.toList()..sort();
  if (!sortedLocales.contains('en')) {
    stderr.writeln('Error: no app_en.arb found under ${srcRoot.path}.');
    exit(1);
  }

  const encoder = JsonEncoder.withIndent('  ');
  var hasDrift = false;
  var totalKeys = 0;

  for (final locale in sortedLocales) {
    final merged = <String, dynamic>{'@@locale': locale};
    final keyOrigins = <String, String>{};
    var localeKeyCount = 0;

    // Process `core` first so original key order stays deterministic, then other features alphabetically.
    final orderedDirs = <Directory>[
      ...featureDirs.where((d) => d.uri.pathSegments.where((s) => s.isNotEmpty).last == 'core'),
      ...featureDirs.where((d) => d.uri.pathSegments.where((s) => s.isNotEmpty).last != 'core'),
    ];

    for (final dir in orderedDirs) {
      final feature = dir.uri.pathSegments.where((s) => s.isNotEmpty).last;
      final file = File('${dir.path}/app_$locale.arb');
      if (!file.existsSync()) continue;

      final Map<String, dynamic> raw;
      try {
        raw = jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
      } catch (e) {
        stderr.writeln('Error: invalid JSON in ${file.path}: $e');
        exit(1);
      }

      for (final entry in raw.entries) {
        final key = entry.key;
        if (key == '@@locale') continue;

        final prevOrigin = keyOrigins[key];
        if (prevOrigin != null) {
          stderr.writeln(
            'Error: duplicate key "$key" for locale "$locale" in "$feature" (already in "$prevOrigin").',
          );
          exit(1);
        }
        keyOrigins[key] = feature;
        merged[key] = entry.value;
        if (!key.startsWith('@')) {
          localeKeyCount++;
        }
      }
    }

    if (locale == 'en') {
      totalKeys = localeKeyCount;
    }

    final output = '${encoder.convert(merged)}\n';
    final outFile = File('${outRoot.path}/app_$locale.arb');

    if (checkOnly) {
      if (!outFile.existsSync() || outFile.readAsStringSync() != output) {
        stderr.writeln('Drift detected: ${outFile.path} differs from merged arb_src.');
        hasDrift = true;
      }
    } else {
      outFile.writeAsStringSync(output);
    }
  }

  if (checkOnly && hasDrift) {
    exit(1);
  }
  stdout.writeln(
    checkOnly
        ? 'OK: merged ARBs match arb_src (${sortedLocales.length} locales, $totalKeys template keys).'
        : 'Merged ${featureDirs.length} feature dirs into ${sortedLocales.length} locales ($totalKeys template keys).',
  );
}
