import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/location/map_pin_callout_layout.dart';
import 'package:sellox/core/location/pin_collision_filter.dart';

void main() {
  group('MapPinCalloutLayout', () {
    test('pinScaleForZoom scales smoothly from 0.68 at low zoom to 1.0 at z14+', () {
      expect(MapPinCalloutLayout.pinScaleForZoom(8.0), 0.68);
      expect(MapPinCalloutLayout.pinScaleForZoom(11.0), closeTo(0.78, 0.001));
      expect(MapPinCalloutLayout.pinScaleForZoom(12.5), closeTo(0.88, 0.001));
      expect(MapPinCalloutLayout.pinScaleForZoom(14.0), 1.0);
      expect(MapPinCalloutLayout.pinScaleForZoom(18.0), 1.0);
    });

    test('Web Mercator project/unproject roundtrips accurately', () {
      const orig = LatLng(10.5934, 76.0801);
      final px = PinCollisionFilter.projectToWorldPixels(orig, 13.5);
      final roundtrip = MapPinCalloutLayout.unprojectFromWorldPixels(px, 13.5);
      expect(roundtrip.latitude, closeTo(orig.latitude, 1e-6));
      expect(roundtrip.longitude, closeTo(orig.longitude, 1e-6));
    });

    test('displaces overlapping pins non-overlapping at low zoom and snaps back when zoomed in', () {
      const candidates = <MapPinCandidate<String>>[
        MapPinCandidate<String>(
          id: 'pin_a',
          position: LatLng(10.5934, 76.0801),
          widthPx: 112,
          heightPx: 52,
          payload: 'A',
        ),
        MapPinCandidate<String>(
          id: 'pin_b',
          position: LatLng(10.5940, 76.0806),
          widthPx: 112,
          heightPx: 52,
          payload: 'B',
        ),
        MapPinCandidate<String>(
          id: 'pin_c',
          position: LatLng(10.5936, 76.0809),
          widthPx: 112,
          heightPx: 52,
          payload: 'C',
        ),
      ];

      // At z11 these 3 nearby ads overlap -> pin_b & pin_c must displace with pointer lines.
      final z11 = MapPinCalloutLayout.layout(candidates: candidates, zoom: 11.0);
      expect(z11.length, 3);
      expect(z11.first.isDisplaced, isFalse);
      expect(z11.where((p) => p.isDisplaced).length, 2);

      // Verify zero pairwise overlap in screen space for all 3 placed pins at z11.
      for (var i = 0; i < z11.length; i++) {
        final a = z11[i];
        final aPx = PinCollisionFilter.projectToWorldPixels(a.displayPosition, 11.0);
        final aHalfW = (a.candidate.widthPx * a.scale) * 0.5;
        final aHalfH = (a.candidate.heightPx * a.scale) * 0.5;
        for (var j = i + 1; j < z11.length; j++) {
          final b = z11[j];
          final bPx = PinCollisionFilter.projectToWorldPixels(b.displayPosition, 11.0);
          final bHalfW = (b.candidate.widthPx * b.scale) * 0.5;
          final bHalfH = (b.candidate.heightPx * b.scale) * 0.5;
          final overlapsX = (aPx.x - bPx.x).abs() < (aHalfW + bHalfW);
          final overlapsY = (aPx.y - bPx.y).abs() < (aHalfH + bHalfH);
          expect(overlapsX && overlapsY, isFalse, reason: 'Pins $i and $j overlapped');
        }
      }

      // At z18 these 3 pins are far apart -> all snap back to exact anchor with no pointer lines.
      final z18 = MapPinCalloutLayout.layout(candidates: candidates, zoom: 18.0);
      expect(z18.every((p) => !p.isDisplaced), isTrue);
    });
  });
}

