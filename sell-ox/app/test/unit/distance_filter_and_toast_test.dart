import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/location/indian_states.dart';
import 'package:sellox/core/widgets/sx_toast.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';

void main() {
  test('DiscoveryFilterState supports 100km, 200km, State bbox, and All India', () {
    const base = DiscoveryFilterState();
    expect(base.copyWith(radiusKm: 100).toSearchQueryParams()['radiusKm'], 100);
    expect(base.copyWith(radiusKm: 200).toSearchQueryParams()['radiusKm'], 200);

    final kerala = base.copyWith(
      geoScope: GeoScope.state,
      selectedState: 'Kerala',
    );
    final keralaParams = kerala.toSearchQueryParams();
    expect(keralaParams.containsKey('radiusKm'), isFalse);
    expect(keralaParams['bbox'], isNotNull);
    expect(findIndianStateByName('kerala')?.name, 'Kerala');

    final allIndia = base.copyWith(geoScope: GeoScope.allIndia);
    final indiaParams = allIndia.toSearchQueryParams();
    expect(indiaParams.containsKey('radiusKm'), isFalse);
    expect(indiaParams.containsKey('bbox'), isFalse);
  });

  testWidgets('SxToast deduplicates rapid identical messages', (tester) async {
    SxToast.reset();
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: Builder(
            builder: (ctx) => ElevatedButton(
              onPressed: () => SxToast.show(ctx, 'Same error message'),
              child: const Text('Tap'),
            ),
          ),
        ),
      ),
    );

    await tester.tap(find.text('Tap'));
    await tester.pump();
    await tester.tap(find.text('Tap'));
    await tester.pump();
    await tester.tap(find.text('Tap'));
    await tester.pump();

    expect(find.text('Same error message'), findsOneWidget);
  });
}

