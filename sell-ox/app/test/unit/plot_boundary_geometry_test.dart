import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/features/explore/application/explore_map_controller.dart';
import 'package:sellox/features/explore/domain/plot_boundary_geometry.dart';

void main() {
  group('plotBoundaryStyleForZoom', () {
    test('stays hidden below z14', () {
      final s = plotBoundaryStyleForZoom(13.9, isSelected: false);
      expect(s.isVisible, isFalse);
      expect(s.opacity, 0);
      expect(s.strokeWidth, 0);
    });

    test('fades in between z14 and z14.7 and scales stroke up to z18', () {
      final z14 = plotBoundaryStyleForZoom(14.0, isSelected: false);
      final z1435 = plotBoundaryStyleForZoom(14.35, isSelected: false);
      final z16 = plotBoundaryStyleForZoom(16.0, isSelected: false);
      final z18 = plotBoundaryStyleForZoom(18.0, isSelected: false);

      expect(z14.opacity, 0.0);
      expect(z1435.opacity, closeTo(0.5, 0.01));
      expect(z16.opacity, 1.0);
      expect(z16.strokeWidth, greaterThan(z14.strokeWidth));
      expect(z18.strokeWidth, greaterThan(z16.strokeWidth));

      final z18Selected = plotBoundaryStyleForZoom(18.0, isSelected: true);
      expect(z18Selected.strokeWidth, greaterThan(z18.strokeWidth));
      expect(z18Selected.fillAlpha, greaterThan(z18.fillAlpha));
    });
  });

  group('computePolygonCentroid', () {
    test('returns exact center for closed rectangle', () {
      const ring = <LatLng>[
        LatLng(8.50, 76.90),
        LatLng(8.50, 76.92),
        LatLng(8.54, 76.92),
        LatLng(8.54, 76.90),
        LatLng(8.50, 76.90),
      ];
      final c = computePolygonCentroid(ring);
      expect(c.latitude, closeTo(8.52, 1e-6));
      expect(c.longitude, closeTo(76.91, 1e-6));
    });

    test('handles degenerate collinear ring safely', () {
      const ring = <LatLng>[
        LatLng(8.50, 76.90),
        LatLng(8.50, 76.92),
        LatLng(8.50, 76.94),
      ];
      final c = computePolygonCentroid(ring);
      expect(c.latitude, closeTo(8.50, 1e-6));
      expect(c.longitude, closeTo(76.92, 1e-6));
    });
  });

  group('isPointInPolygon', () {
    const outer = <LatLng>[
      LatLng(8.50, 76.90),
      LatLng(8.50, 76.94),
      LatLng(8.54, 76.94),
      LatLng(8.54, 76.90),
    ];
    const hole = <LatLng>[
      LatLng(8.51, 76.91),
      LatLng(8.51, 76.93),
      LatLng(8.53, 76.93),
      LatLng(8.53, 76.91),
    ];

    test('detects inside, outside, and hole exclusion', () {
      expect(
        isPointInPolygon(const LatLng(8.505, 76.905), outer, holes: const [hole]),
        isTrue,
      );
      expect(
        isPointInPolygon(const LatLng(8.52, 76.92), outer, holes: const [hole]),
        isFalse,
      );
      expect(
        isPointInPolygon(const LatLng(8.60, 76.92), outer, holes: const [hole]),
        isFalse,
      );
    });
  });

  group('formatCompactPlotArea', () {
    test('formats cents and acres cleanly', () {
      expect(formatCompactPlotArea(5), '5 ct');
      expect(formatCompactPlotArea(8.5), '8.5 ct');
      expect(formatCompactPlotArea(100), '1 ac');
      expect(formatCompactPlotArea(125), '1.25 ac');
    });
  });

  group('estimatePolygonAreaCents', () {
    test('matches known ~20m x 20m plot (~10 cents)', () {
      // At equator/Kerala ~8.5°N: 20m lat ≈ 0.0001797°, 20m lng ≈ 0.0001816°
      const square = <LatLng>[
        LatLng(8.500000, 76.900000),
        LatLng(8.500000, 76.900182),
        LatLng(8.500180, 76.900182),
        LatLng(8.500180, 76.900000),
      ];
      final cents = estimatePolygonAreaCents(square);
      expect(cents, closeTo(9.9, 0.3));
    });
  });

  group('shouldAutoFetchPlotBoundaries', () {
    MapPinDto makePlotPin({GeoPolygon? boundary}) => MapPinDto(
          listingId: 'plot-1',
          publicCode: 'SX-PLOT01',
          publicLocation: const GeoPoint(lat: 8.5, lng: 76.9),
          locationPrecision: LocationPrecision.exact,
          priceInr: 4500000,
          shortPrice: '₹45L',
          modeKey: ModeKey.realEstate,
          categoryKey: 'real_estate.plots',
          listingType: ListingType.sale,
          priceVerdict: PriceVerdict.fair,
          isPromoted: false,
          hasBoundary: true,
          boundary: boundary,
        );

    const samplePoly = GeoPolygon(
      type: GeoPolygonType.polygon,
      coordinates: <List<List<double>>>[
        <List<double>>[
          <double>[76.9, 8.5],
          <double>[76.9002, 8.5],
          <double>[76.9002, 8.5002],
          <double>[76.9, 8.5002],
          <double>[76.9, 8.5],
        ],
      ],
    );

    test('returns false below boundary zoom threshold (z14)', () {
      expect(
        shouldAutoFetchPlotBoundaries(
          nextZoom: 13,
          lastFetchedZoom: 10,
          pins: <MapPinDto>[makePlotPin()],
        ),
        isFalse,
      );
    });

    test('triggers auto-fetch when zooming past z14 with unloaded boundary', () {
      expect(
        shouldAutoFetchPlotBoundaries(
          nextZoom: 15,
          lastFetchedZoom: 11,
          pins: <MapPinDto>[makePlotPin()],
        ),
        isTrue,
      );
    });

    test('triggers auto-fetch when upgrading PostGIS precision tier (z14->z16, z16->z18)', () {
      final loaded = <MapPinDto>[makePlotPin(boundary: samplePoly)];
      expect(
        shouldAutoFetchPlotBoundaries(
          nextZoom: 16,
          lastFetchedZoom: 14,
          pins: loaded,
        ),
        isTrue,
      );
      expect(
        shouldAutoFetchPlotBoundaries(
          nextZoom: 18,
          lastFetchedZoom: 16,
          pins: loaded,
        ),
        isTrue,
      );
      // Same tier with already-loaded boundary does not redundantly refetch on pan.
      expect(
        shouldAutoFetchPlotBoundaries(
          nextZoom: 15,
          lastFetchedZoom: 15,
          pins: loaded,
        ),
        isFalse,
      );
    });
  });
}
