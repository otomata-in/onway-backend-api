import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';

void main() {
  group('SxLoadingMark', () {
    test('clockwiseAngleFor is strictly increasing (clockwise) across [0, 1]', () {
      var prev = SxLoadingMark.clockwiseAngleFor(0.0);
      for (var i = 1; i <= 100; i++) {
        final t = i / 100.0;
        final current = SxLoadingMark.clockwiseAngleFor(t);
        expect(current, greaterThan(prev), reason: 'must spin strictly clockwise at t=$t');
        prev = current;
      }
    });

    testWidgets('renders default 80px mark and optional label', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: Scaffold(
            body: Center(
              child: SxLoadingMark(label: 'Loading listings...'),
            ),
          ),
        ),
      );
      await tester.pump(const Duration(milliseconds: 200));

      final img = tester.widget<Image>(find.byType(Image));
      expect(img.width, 80);
      expect(img.height, 80);
      expect(find.text('Loading listings...'), findsOneWidget);
    });

    testWidgets('renders static mark when reduced motion is enabled', (tester) async {
      await tester.pumpWidget(
        const MaterialApp(
          home: MediaQuery(
            data: MediaQueryData(disableAnimations: true),
            child: Scaffold(
              body: Center(
                child: SxLoadingMark(size: 160),
              ),
            ),
          ),
        ),
      );

      final img = tester.widget<Image>(find.byType(Image));
      expect(img.width, 160);
      expect(
        find.descendant(
          of: find.byType(SxLoadingMark),
          matching: find.byType(Transform),
        ),
        findsNothing,
      );
    });
  });
}

