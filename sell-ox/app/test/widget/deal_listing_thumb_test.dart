import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/deals/presentation/widgets/deal_listing_thumb.dart';

void main() {
  for (final url in <String?>[null, 'https://cdn.example/missing.jpg']) {
    testWidgets('shows the placeholder icon while $url has no image',
        (tester) async {
      await tester.pumpWidget(
        MaterialApp(
          home: Center(child: DealListingThumb(url: url, size: 56)),
        ),
      );
      expect(find.byIcon(Icons.image_outlined), findsOneWidget);
      await tester.pumpAndSettle();
      expect(find.byIcon(Icons.image_outlined), findsOneWidget);
      expect(tester.getSize(find.byType(DealListingThumb)), const Size(56, 56));
      expect(tester.takeException(), isNull);
    });
  }
}
