import 'dart:io';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('l10n_coverage.g.dart is up to date with merged ARBs', () {
    final result = Process.runSync(
      'dart',
      <String>['run', 'tool/l10n/gen_coverage.dart', '--check'],
    );
    expect(
      result.exitCode,
      0,
      reason: '${result.stdout}\n${result.stderr}',
    );
  });
}

