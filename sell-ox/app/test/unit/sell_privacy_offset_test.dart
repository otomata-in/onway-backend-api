import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';

void main() {
  group('3 km Privacy Location Offset', () {
    const anchor = SellLocationPoint(
      lat: 12.9716,
      lng: 77.5946,
      localityLabel: 'MG Road, Bengaluru',
      district: 'Bengaluru',
    );

    test('leaves candidate unchanged when already within 3 km', () {
      const nearby = SellLocationPoint(
        lat: 12.9800,
        lng: 77.6000,
        localityLabel: 'Shivajinagar',
        district: 'Bengaluru',
      );
      final result = clampLocationWithinRadius(
        anchor: anchor,
        candidate: nearby,
        maxMeters: kMaxPrivacyOffsetMeters.toDouble(),
      );
      expect(result.lat, nearby.lat);
      expect(result.lng, nearby.lng);
      expect(sellLocationDistanceMeters(anchor, result), lessThan(3000));
    });

    test('clamps a 10 km shift strictly to 3 km perimeter', () {
      const farAway = SellLocationPoint(
        lat: 13.0616,
        lng: 77.5946,
        localityLabel: 'Yelahanka',
        district: 'Bengaluru',
      );
      final result = clampLocationWithinRadius(
        anchor: anchor,
        candidate: farAway,
        maxMeters: kMaxPrivacyOffsetMeters.toDouble(),
      );
      final dist = sellLocationDistanceMeters(anchor, result);
      expect(dist, inInclusiveRange(2990, 3010));
    });

    test('isPrivacyOffsetAllowed is false for real_estate and true otherwise', () {
      const reDraft = SellDraftState(localDraftId: 'd1', modeKey: 'real_estate');
      const gadgetsDraft = SellDraftState(localDraftId: 'd2', modeKey: 'gadgets');
      const motorsDraft = SellDraftState(localDraftId: 'd3', modeKey: 'motors');

      expect(reDraft.isPrivacyOffsetAllowed, isFalse);
      expect(gadgetsDraft.isPrivacyOffsetAllowed, isTrue);
      expect(motorsDraft.isPrivacyOffsetAllowed, isTrue);
    });
  });
}
