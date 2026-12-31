import 'dart:convert';
import 'dart:io';

/// Validates ARB translation catalogs against `app_en.arb`.
///
/// Checks:
/// - Every template key exists and is non-empty
/// - Placeholder sets `{name}` match English exactly
/// - Basic ICU brace balance for plural/select expressions
/// - Script Unicode-range sanity per language (warns if mostly wrong script)
/// - Length budget warning (>1.6x English) for keys ending in Button/Cta/Tab
///
/// Usage (from `app/`):
/// ```sh
/// dart run tool/l10n/validate_arb.dart [--lang hi] [--all] [--src]
/// ```
/// Without `--all` or `--lang`, validates only `full`/`beta` (100%) locales.
void main(List<String> args) {
  String? onlyLang;
  final checkAll = args.contains('--all');
  final fromSrc = args.contains('--src');
  final langIdx = args.indexOf('--lang');
  if (langIdx != -1 && langIdx + 1 < args.length) {
    onlyLang = args[langIdx + 1];
  }

  final templateMap = fromSrc
      ? _loadMergedFromSrc('en')
      : _loadFile('lib/core/l10n/arb/app_en.arb');

  final templateKeys =
      templateMap.keys.where((k) => !k.startsWith('@')).toList()..sort();

  final locales = onlyLang != null
      ? <String>[onlyLang]
      : _discoverLocales(fromSrc: fromSrc).where((c) => c != 'en').toList();

  var errors = 0;
  var warnings = 0;

  for (final code in locales) {
    final map = fromSrc
        ? _loadMergedFromSrc(code)
        : _loadFile('lib/core/l10n/arb/app_$code.arb');

    var present = 0;
    for (final k in templateKeys) {
      final v = map[k];
      if (v is String && v.trim().isNotEmpty) present++;
    }

    if (!checkAll && onlyLang == null && present < templateKeys.length) {
      // Skip incomplete (hidden) locales unless explicitly requested.
      continue;
    }

    final scriptRanges = _scriptRanges[_localeScript[code]];
    final localeErrors = <String>[];
    final localeWarnings = <String>[];

    for (final key in templateKeys) {
      final enVal = templateMap[key];
      if (enVal is! String) continue;
      final val = map[key];
      if (val is! String || val.trim().isEmpty) {
        localeErrors.add('missing "$key"');
        continue;
      }

      if (!_hasBalancedBraces(val)) {
        localeErrors.add('unbalanced braces in "$key"');
      }

      final enPh = _extractPlaceholders(enVal);
      final valPh = _extractPlaceholders(val);
      if (!_setsEqual(enPh, valPh)) {
        localeErrors.add(
          'placeholder mismatch in "$key": expected $enPh got $valPh',
        );
      }

      if (scriptRanges != null &&
          code != 'en' &&
          val.trim() == enVal.trim() &&
          !_isUntranslatable(enVal)) {
        localeWarnings.add('identical to English "$key"');
      }

      if (scriptRanges != null && code != 'en' && !_isUntranslatable(enVal)) {
        final stripped = _stripPlaceholdersAndGlossary(val);
        final letterCount = stripped.runes
            .where((r) =>
                (r >= 0x0041 && r <= 0x005A) ||
                (r >= 0x0061 && r <= 0x007A) ||
                r >= 0x0590)
            .length;
        if (letterCount >= 4) {
          final inScript = stripped.runes
              .where((r) => scriptRanges.any((rg) => r >= rg.$1 && r <= rg.$2))
              .length;
          if (inScript == 0) {
            localeWarnings.add('no ${_localeScript[code]} script chars in "$key"');
          }
        }
      }

      if ((key.endsWith('Button') ||
              key.endsWith('Cta') ||
              key.endsWith('Tab')) &&
          enVal.length >= 4 &&
          val.length > enVal.length * 1.6 + 4) {
        localeWarnings.add(
          'length ratio ${(val.length / enVal.length).toStringAsFixed(1)}x in "$key"',
        );
      }
    }

    errors += localeErrors.length;
    warnings += localeWarnings.length;

    final status = localeErrors.isEmpty ? 'PASS' : 'FAIL';
    stdout.writeln(
      '[$status] $code ($present/${templateKeys.length} keys, ${localeErrors.length} errors, ${localeWarnings.length} warnings)',
    );
    for (final e in localeErrors.take(15)) {
      stdout.writeln('  ERR: $e');
    }
    if (localeErrors.length > 15) {
      stdout.writeln('  ... +${localeErrors.length - 15} more errors');
    }
    for (final w in localeWarnings.take(5)) {
      stdout.writeln('  WARN: $w');
    }
    if (localeWarnings.length > 5) {
      stdout.writeln('  ... +${localeWarnings.length - 5} more warnings');
    }
  }

  stdout.writeln('Summary: $errors errors, $warnings warnings.');
  if (errors > 0) exit(1);
}

Map<String, dynamic> _loadFile(String path) {
  final f = File(path);
  if (!f.existsSync()) return <String, dynamic>{};
  return jsonDecode(f.readAsStringSync()) as Map<String, dynamic>;
}

Map<String, dynamic> _loadMergedFromSrc(String locale) {
  final root = Directory('lib/core/l10n/arb_src');
  if (!root.existsSync()) return <String, dynamic>{};
  final merged = <String, dynamic>{};
  for (final dir in root.listSync().whereType<Directory>()) {
    final f = File('${dir.path}/app_$locale.arb');
    if (!f.existsSync()) continue;
    final raw = jsonDecode(f.readAsStringSync()) as Map<String, dynamic>;
    merged.addAll(raw);
  }
  return merged;
}

List<String> _discoverLocales({required bool fromSrc}) {
  final set = <String>{};
  if (fromSrc) {
    final root = Directory('lib/core/l10n/arb_src');
    if (!root.existsSync()) return <String>[];
    for (final dir in root.listSync().whereType<Directory>()) {
      for (final f in dir.listSync().whereType<File>()) {
        final name = f.uri.pathSegments.last;
        if (name.startsWith('app_') && name.endsWith('.arb')) {
          set.add(name.substring(4, name.length - 4));
        }
      }
    }
  } else {
    final root = Directory('lib/core/l10n/arb');
    if (!root.existsSync()) return <String>[];
    for (final f in root.listSync().whereType<File>()) {
      final name = f.uri.pathSegments.last;
      if (name.startsWith('app_') && name.endsWith('.arb')) {
        set.add(name.substring(4, name.length - 4));
      }
    }
  }
  return set.toList()..sort();
}

bool _hasBalancedBraces(String s) {
  var depth = 0;
  for (var i = 0; i < s.length; i++) {
    final c = s[i];
    if (c == '{') {
      depth++;
    } else if (c == '}') {
      depth--;
      if (depth < 0) return false;
    }
  }
  return depth == 0;
}

Set<String> _extractPlaceholders(String s) {
  final out = <String>{};
  for (final m in RegExp(r'\{(\w+)\s*(?:,|\})').allMatches(s)) {
    out.add(m.group(1)!);
  }
  return out;
}

bool _setsEqual(Set<String> a, Set<String> b) =>
    a.length == b.length && a.containsAll(b);

const Set<String> _glossaryTerms = <String>{
  'Sell-Ox',
  'SafeMeetSpot',
  'OTP',
  'KYC',
  'DigiLocker',
  'UPI',
  'RC',
  'KM',
  'MCP',
  'Broker Pro',
  'Gemini',
  'Claude',
  'WhatsApp',
  'Google Play',
  'English',
  '₹',
  'sqft',
  'cent',
  'acre',
  'Beta',
  'FAQ',
  'AI',
  'URL',
  'CSV',
  'SMS',
  'PDF',
  'QR',
  'EV',
  'ABS',
  'DPDP',
  'IST',
};

bool _isUntranslatable(String s) {
  final trimmed = s.trim();
  if (trimmed.isEmpty) return true;
  if (RegExp(r'^[\d\s\W]+$').hasMatch(trimmed)) return true;
  if (_glossaryTerms.contains(trimmed)) return true;
  // Pure placeholder like "{count}"
  if (RegExp(r'^\{\w+\}$').hasMatch(trimmed)) return true;
  return false;
}

String _stripPlaceholdersAndGlossary(String s) {
  var out = s.replaceAll(RegExp(r'\{[^}]+\}'), ' ');
  for (final term in _glossaryTerms) {
    out = out.replaceAll(term, ' ');
  }
  return out;
}

const Map<String, String> _localeScript = <String, String>{
  'en': 'Latn',
  'hi': 'Deva',
  'mr': 'Deva',
  'mai': 'Deva',
  'ne': 'Deva',
  'kok': 'Deva',
  'doi': 'Deva',
  'brx': 'Deva',
  'sa': 'Deva',
  'bn': 'Beng',
  'as': 'Beng',
  'ml': 'Mlym',
  'ta': 'Taml',
  'te': 'Telu',
  'kn': 'Knda',
  'gu': 'Gujr',
  'pa': 'Guru',
  'or': 'Orya',
  'ur': 'Arab',
  'ks': 'Arab',
  'sd': 'Arab',
  'sat': 'Olck',
  'mni': 'Mtei',
};

const Map<String, List<(int, int)>> _scriptRanges = <String, List<(int, int)>>{
  'Deva': <(int, int)>[(0x0900, 0x097F)],
  'Beng': <(int, int)>[(0x0980, 0x09FF)],
  'Guru': <(int, int)>[(0x0A00, 0x0A7F)],
  'Gujr': <(int, int)>[(0x0A80, 0x0AFF)],
  'Orya': <(int, int)>[(0x0B00, 0x0B7F)],
  'Taml': <(int, int)>[(0x0B80, 0x0BFF)],
  'Telu': <(int, int)>[(0x0C00, 0x0C7F)],
  'Knda': <(int, int)>[(0x0C80, 0x0CFF)],
  'Mlym': <(int, int)>[(0x0D00, 0x0D7F)],
  'Arab': <(int, int)>[(0x0600, 0x06FF), (0x0750, 0x077F), (0xFB50, 0xFDFF), (0xFE70, 0xFEFF)],
  'Olck': <(int, int)>[(0x1C50, 0x1C7F)],
  'Mtei': <(int, int)>[(0xABC0, 0xABFF)],
};
