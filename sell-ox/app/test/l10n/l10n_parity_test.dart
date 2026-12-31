import 'dart:convert';
import 'dart:io';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/sellox_languages.dart';

void main() {
  test('all available (full/beta) locales have 100% key and placeholder parity with app_en.arb', () {
    final enMap = jsonDecode(
      File('lib/core/l10n/arb/app_en.arb').readAsStringSync(),
    ) as Map<String, dynamic>;
    final enKeys = enMap.keys.where((k) => !k.startsWith('@')).toList()..sort();

    Set<String> placeholders(String s) => RegExp(r'\{(\w+)\s*(?:,|\})')
        .allMatches(s)
        .map((m) => m.group(1)!)
        .toSet();

    for (final lang in SellOxLanguages.available) {
      if (lang.code == 'en') continue;
      final file = File('lib/core/l10n/arb/app_${lang.code}.arb');
      expect(file.existsSync(), isTrue, reason: 'Missing ARB for ${lang.code}');
      final map = jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;

      final missing = <String>[];
      final badPlaceholders = <String>[];
      for (final key in enKeys) {
        final enVal = enMap[key] as String;
        final val = map[key];
        if (val is! String || val.trim().isEmpty) {
          missing.add(key);
          continue;
        }
        final enPh = placeholders(enVal);
        final valPh = placeholders(val);
        if (enPh.length != valPh.length || !enPh.containsAll(valPh)) {
          badPlaceholders.add('$key (expected $enPh, got $valPh)');
        }
      }
      expect(missing, isEmpty, reason: '${lang.code} missing keys: $missing');
      expect(
        badPlaceholders,
        isEmpty,
        reason: '${lang.code} placeholder mismatches: $badPlaceholders',
      );
    }
  });
}

