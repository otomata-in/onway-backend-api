import 'dart:convert';
import 'dart:io';

import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

Set<String> _extractPlaceholders(String template) {
  final matches = RegExp(
    r'\{([a-zA-Z_][a-zA-Z0-9_]*)(?:\s*,\s*(?:plural|select|selectordinal|number|date|time)\b|\s*\})',
  ).allMatches(template);
  return matches.map((m) => m.group(1)!).toSet();
}

Map<String, dynamic> _loadArb(String relativePath) {
  final file = File(relativePath);
  if (!file.existsSync()) {
    throw StateError('Missing ARB file: $relativePath');
  }
  return jsonDecode(file.readAsStringSync()) as Map<String, dynamic>;
}

void main() {
  final enArb = _loadArb('lib/core/l10n/arb/app_en.arb');
  final mlArb = _loadArb('lib/core/l10n/arb/app_ml.arb');

  final enKeys =
      enArb.keys.where((k) => !k.startsWith('@')).toSet();
  final mlKeys =
      mlArb.keys.where((k) => !k.startsWith('@')).toSet();

  group('ARB parity en/ml (P1-APP-21)', () {
    test('has 100% key parity between app_en.arb and app_ml.arb', () {
      final missingInMl = enKeys.difference(mlKeys).toList()..sort();
      final extraInMl = mlKeys.difference(enKeys).toList()..sort();

      expect(missingInMl, isEmpty, reason: 'Missing keys in app_ml.arb');
      expect(extraInMl, isEmpty, reason: 'Extra keys in app_ml.arb not in en');
    });

    test('contains zero empty or whitespace-only translations', () {
      for (final key in enKeys) {
        final enVal = enArb[key]?.toString() ?? '';
        final mlVal = mlArb[key]?.toString() ?? '';
        expect(
          enVal.trim().isNotEmpty,
          isTrue,
          reason: 'Empty English string for key "$key"',
        );
        expect(
          mlVal.trim().isNotEmpty,
          isTrue,
          reason: 'Empty Malayalam string for key "$key"',
        );
      }
    });

    test('preserves identical ICU placeholders and plural variables', () {
      for (final key in enKeys) {
        final enPlaceholders = _extractPlaceholders(enArb[key].toString());
        final mlPlaceholders = _extractPlaceholders(mlArb[key].toString());
        expect(
          mlPlaceholders,
          equals(enPlaceholders),
          reason: 'Placeholder mismatch for key "$key"',
        );
      }
    });

    test('uses exact canonical Malayalam bottom navigation labels', () {
      expect(mlArb['navExplore'], equals('മാപ്പ്'));
      expect(mlArb['navBrowse'], equals('ലിസ്റ്റ്'));
      expect(mlArb['navSell'], equals('വിൽക്കുക'));
      expect(mlArb['navDeals'], equals('ഡീലുകൾ'));
      expect(mlArb['navMe'], equals('ഞാൻ'));
    });

    test('uses genuine Malayalam script across translated strings', () {
      const allowedLatinOnly = <String>{
        'appTitle',
        'languageEnglish',
        'sellVoiceLangEn',
        'settingsDeletePhraseHint',
      };
      final malayalamScript = RegExp(r'[\u0D00-\u0D7F]');

      for (final key in mlKeys) {
        if (allowedLatinOnly.contains(key)) {
          continue;
        }
        final value = mlArb[key].toString();
        expect(
          malayalamScript.hasMatch(value),
          isTrue,
          reason: 'Expected Malayalam script characters in "$key": "$value"',
        );
      }
    });

    test('generated AppLocalizations resolves both en and ml locales cleanly',
        () async {
      final en = await AppLocalizations.delegate.load(const Locale('en'));
      final ml = await AppLocalizations.delegate.load(const Locale('ml'));

      expect(en.navExplore, equals('Explore'));
      expect(en.navBrowse, equals('Browse'));
      expect(en.navSell, equals('Sell'));
      expect(en.navDeals, equals('Deals'));
      expect(en.navMe, equals('Me'));

      expect(ml.navExplore, equals('മാപ്പ്'));
      expect(ml.navBrowse, equals('ലിസ്റ്റ്'));
      expect(ml.navSell, equals('വിൽക്കുക'));
      expect(ml.navDeals, equals('ഡീലുകൾ'));
      expect(ml.navMe, equals('ഞാൻ'));
      expect(ml.dealsUnreadCount(0), isNotEmpty);
      expect(ml.dealsUnreadCount(3), contains('3'));
    });
  });
}
