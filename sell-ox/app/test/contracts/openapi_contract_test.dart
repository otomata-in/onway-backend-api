import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart' as gen;

/// P0-QA-02 — OpenAPI-to-Dart enum contract parity test
/// Spec ref: docs/12_TESTING_QA_STRATEGY.md §4 #4
///
/// Parses `packages/contracts/openapi.json` directly and compares every enum
/// schema value against the generated Dart enums in `app/lib/core/api/generated/enums.dart`,
/// asserting exact wire-value parity AND `unknown` fallback on `"FUTURE_P4_VALUE"`.
void main() {
  final openApiFile = File('../packages/contracts/openapi.json');
  final dartEnumsFile = File('lib/core/api/generated/enums.dart');

  late Map<String, List<String>> openApiEnums;
  late Map<String, List<String>> dartEnumWireValues;
  late Set<String> dartEnumsWithUnknownFallback;

  setUpAll(() {
    expect(
      openApiFile.existsSync(),
      isTrue,
      reason: 'Expected packages/contracts/openapi.json at ${openApiFile.path}',
    );
    expect(
      dartEnumsFile.existsSync(),
      isTrue,
      reason: 'Expected generated Dart enums at ${dartEnumsFile.path}',
    );

    final spec = jsonDecode(openApiFile.readAsStringSync()) as Map<String, dynamic>;
    final components = spec['components'] as Map<String, dynamic>;
    final schemas = components['schemas'] as Map<String, dynamic>;

    openApiEnums = <String, List<String>>{};
    for (final entry in schemas.entries) {
      final value = entry.value;
      if (value is Map<String, dynamic> && value['enum'] is List) {
        final values = (value['enum'] as List<dynamic>)
            .map((e) => e.toString())
            .toList(growable: false);
        openApiEnums[entry.key] = values;
      }
    }

    final dartSource = dartEnumsFile.readAsStringSync();
    dartEnumWireValues = <String, List<String>>{};
    dartEnumsWithUnknownFallback = <String>{};

    final enumBlockRegex = RegExp(
      r'^enum\s+(\w+)\s*\{([\s\S]*?)^\}',
      multiLine: true,
    );
    final jsonValueRegex = RegExp(r"@JsonValue\('([^']*)'\)");

    for (final match in enumBlockRegex.allMatches(dartSource)) {
      final enumName = match.group(1)!;
      final body = match.group(2)!;
      final values = <String>[];
      var hasUnknown = false;

      for (final jMatch in jsonValueRegex.allMatches(body)) {
        final wire = jMatch.group(1)!;
        if (wire == '__UNKNOWN__') {
          hasUnknown = true;
        } else {
          values.add(wire);
          if (wire == 'UNKNOWN') {
            hasUnknown = true;
          }
        }
      }

      dartEnumWireValues[enumName] = values;
      if (hasUnknown && body.contains('unknown(') && body.contains('=> $enumName.unknown')) {
        dartEnumsWithUnknownFallback.add(enumName);
      }
    }
  });

  test('every OpenAPI enum schema exists in generated Dart enums with exact wire values', () {
    expect(openApiEnums.length, greaterThanOrEqualTo(70));

    final missingInDart = <String>[];
    final mismatched = <String>[];

    for (final entry in openApiEnums.entries) {
      final enumName = entry.key;
      final expected = entry.value;
      final actual = dartEnumWireValues[enumName];

      if (actual == null) {
        missingInDart.add(enumName);
        continue;
      }

      final expectedSet = expected.toSet();
      final actualSet = actual.toSet();
      if (expectedSet.length != actualSet.length || !expectedSet.containsAll(actualSet)) {
        mismatched.add(
          '$enumName: openApi=${expected.toList()} vs dart=${actual.toList()}',
        );
      }
    }

    expect(missingInDart, isEmpty, reason: 'OpenAPI enums missing from enums.dart: $missingInDart');
    expect(mismatched, isEmpty, reason: 'Enum wire value mismatches:\n${mismatched.join('\n')}');
  });

  test('every generated Dart enum declares an __UNKNOWN__ fallback', () {
    final missingUnknown = dartEnumWireValues.keys
        .where((name) => !dartEnumsWithUnknownFallback.contains(name))
        .toList();

    expect(
      missingUnknown,
      isEmpty,
      reason: 'Generated enums missing __UNKNOWN__ fallback: $missingUnknown',
    );
  });

  test('runtime unknown fallback & round-trip checks on key generated enums', () {
    // Representative canonical enums from 00 §5 verified via direct Dart execution
    expect(gen.ListingStatus.fromJson('FUTURE_P4_VALUE'), gen.ListingStatus.unknown);
    expect(gen.ListingStatus.fromJson('FUTURE_P4_VALUE').isUnknown, isTrue);
    expect(gen.ListingStatus.fromJson('ACTIVE').toJson(), 'ACTIVE');

    expect(gen.OfferStatus.fromJson('FUTURE_P4_VALUE'), gen.OfferStatus.unknown);
    expect(gen.OfferStatus.fromJson('PENDING').toJson(), 'PENDING');

    expect(gen.AgentActionStatus.fromJson('FUTURE_P4_VALUE'), gen.AgentActionStatus.unknown);
    expect(gen.AgentActionStatus.fromJson('APPROVED').toJson(), 'APPROVED');

    expect(gen.AgentActionKind.fromJson('FUTURE_P4_VALUE'), gen.AgentActionKind.unknown);
    expect(gen.AgentActionKind.fromJson('SEND_OFFER').toJson(), 'SEND_OFFER');

    expect(gen.LocationPrecision.fromJson('FUTURE_P4_VALUE'), gen.LocationPrecision.unknown);
    expect(gen.LocationPrecision.fromJson('APPROXIMATE').toJson(), 'APPROXIMATE');

    expect(gen.PriceVerdict.fromJson('FUTURE_P4_VALUE'), gen.PriceVerdict.unknown);
    expect(gen.PriceVerdict.fromJson('GOOD').toJson(), 'GOOD');

    expect(gen.ErrorCode.fromJson('FUTURE_P4_VALUE'), gen.ErrorCode.unknown);
    expect(gen.ErrorCode.fromJson('INVALID_STATE_TRANSITION').toJson(), 'INVALID_STATE_TRANSITION');

    expect(gen.Language.fromJson('FUTURE_P4_VALUE'), gen.Language.unknown);
    expect(gen.Language.fromJson('ml').toJson(), 'ml');
    expect(gen.Language.fromJson('en').toJson(), 'en');
  });
}
