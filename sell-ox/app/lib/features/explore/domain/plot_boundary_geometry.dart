import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';

/// Minimum continuous camera zoom at which exact `real_estate` plot boundaries
/// begin fading in (aligned with backend `MAP_CLUSTER_ZOOM_THRESHOLD = 14`).
const double kPlotBoundaryMinZoom = 14.0;

/// Continuous zoom at which compact plot area pills appear inside polygons.
const double kPlotAreaLabelMinZoom = 17.0;

/// Zoom-interpolated visual style for a real-estate plot polygon.
class PlotBoundaryStyle {
  const PlotBoundaryStyle({
    required this.opacity,
    required this.fillAlpha,
    required this.strokeWidth,
  });

  /// Overall fade multiplier (`0.0` at `z <= 14.0`, `1.0` at `z >= 14.7`).
  final double opacity;

  /// Effective polygon fill alpha (already multiplied by [opacity]).
  final double fillAlpha;

  /// Border stroke width in logical pixels, smoothly scaled with zoom.
  final double strokeWidth;

  bool get isVisible => opacity > 0.01;
}

/// Computes continuous zoom-responsive stroke width, fill alpha, and fade-in
/// opacity for a plot boundary polygon so it scales smoothly during pinch-zoom.
PlotBoundaryStyle plotBoundaryStyleForZoom(
  double zoom, {
  required bool isSelected,
}) {
  if (!zoom.isFinite || zoom < kPlotBoundaryMinZoom) {
    return const PlotBoundaryStyle(
      opacity: 0,
      fillAlpha: 0,
      strokeWidth: 0,
    );
  }

  final fadeT = ((zoom - kPlotBoundaryMinZoom) / 0.7).clamp(0.0, 1.0);
  final strokeT = ((zoom - kPlotBoundaryMinZoom) / 4.0).clamp(0.0, 1.0);
  final fillT = ((zoom - kPlotBoundaryMinZoom) / 3.0).clamp(0.0, 1.0);

  final baseStroke = isSelected
      ? lerpDouble(2.0, 3.2, strokeT)!
      : lerpDouble(1.2, 2.4, strokeT)!;
  final baseFill = isSelected
      ? lerpDouble(0.22, 0.30, fillT)!
      : lerpDouble(0.10, 0.18, fillT)!;

  return PlotBoundaryStyle(
    opacity: fadeT,
    fillAlpha: baseFill * fadeT,
    strokeWidth: baseStroke,
  );
}

/// Converts a GeoJSON `[lng, lat]` ring to `flutter_map` [LatLng] points.
List<LatLng> geoJsonRingToLatLng(List<List<double>> ring) {
  return ring
      .where((coord) => coord.length >= 2)
      .map((coord) => LatLng(coord[1], coord[0]))
      .toList(growable: false);
}

/// Computes the area-weighted shoelace centroid of a polygon ring.
///
/// Falls back to the arithmetic mean of unique vertices when the ring is
/// collinear or degenerate.
LatLng computePolygonCentroid(List<LatLng> ring) {
  if (ring.isEmpty) {
    return const LatLng(0, 0);
  }
  final count = ring.length > 1 &&
          ring.first.latitude == ring.last.latitude &&
          ring.first.longitude == ring.last.longitude
      ? ring.length - 1
      : ring.length;
  if (count <= 0) {
    return ring.first;
  }
  if (count == 1) {
    return ring.first;
  }

  var twiceArea = 0.0;
  var cx = 0.0;
  var cy = 0.0;

  for (var i = 0; i < count; i++) {
    final p0 = ring[i];
    final p1 = ring[(i + 1) % count];
    final cross = (p0.longitude * p1.latitude) - (p1.longitude * p0.latitude);
    twiceArea += cross;
    cx += (p0.longitude + p1.longitude) * cross;
    cy += (p0.latitude + p1.latitude) * cross;
  }

  if (twiceArea.abs() < 1e-12) {
    var sumLat = 0.0;
    var sumLng = 0.0;
    for (var i = 0; i < count; i++) {
      sumLat += ring[i].latitude;
      sumLng += ring[i].longitude;
    }
    return LatLng(sumLat / count, sumLng / count);
  }

  final factor = 1.0 / (3.0 * twiceArea);
  return LatLng(cy * factor, cx * factor);
}

/// Returns `true` if [point] lies inside [outerRing] and outside every hole.
bool isPointInPolygon(
  LatLng point,
  List<LatLng> outerRing, {
  List<List<LatLng>> holes = const <List<LatLng>>[],
}) {
  if (!_isPointInRing(point, outerRing)) {
    return false;
  }
  for (final hole in holes) {
    if (hole.length >= 3 && _isPointInRing(point, hole)) {
      return false;
    }
  }
  return true;
}

bool _isPointInRing(LatLng point, List<LatLng> ring) {
  if (ring.length < 3) {
    return false;
  }
  final px = point.longitude;
  final py = point.latitude;
  var inside = false;

  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    final xi = ring[i].longitude;
    final yi = ring[i].latitude;
    final xj = ring[j].longitude;
    final yj = ring[j].latitude;

    final intersects = ((yi > py) != (yj > py)) &&
        (px < (xj - xi) * (py - yi) / ((yj - yi) == 0 ? 1e-15 : (yj - yi)) + xi);
    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

/// Approximate unsigned planar area (in deg²) for sorting overlapping polygons
/// smallest-first during tap hit-testing.
double _approxRingArea(List<LatLng> ring) {
  if (ring.length < 3) {
    return 0;
  }
  var sum = 0.0;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j].longitude * ring[i].latitude) -
        (ring[i].longitude * ring[j].latitude);
  }
  return sum.abs() * 0.5;
}

/// Returns the smallest visible `real_estate` `EXACT` plot pin whose polygon
/// contains [tapPoint], or `null` if none match.
MapPinDto? findPlotPinAtPoint(
  LatLng tapPoint,
  Iterable<MapPinDto> pins,
  double cameraZoom,
) {
  if (cameraZoom < kPlotBoundaryMinZoom) {
    return null;
  }

  MapPinDto? bestPin;
  var bestArea = double.infinity;

  for (final pin in pins) {
    if (pin.modeKey != ModeKey.realEstate ||
        !pin.hasBoundary ||
        pin.locationPrecision != LocationPrecision.exact ||
        pin.boundary == null ||
        pin.boundary!.coordinates.isEmpty) {
      continue;
    }
    final outer = geoJsonRingToLatLng(pin.boundary!.coordinates.first);
    if (outer.length < 3) {
      continue;
    }
    final holes = pin.boundary!.coordinates.length > 1
        ? pin.boundary!.coordinates
            .sublist(1)
            .map(geoJsonRingToLatLng)
            .where((r) => r.length >= 3)
            .toList(growable: false)
        : const <List<LatLng>>[];

    if (isPointInPolygon(tapPoint, outer, holes: holes)) {
      final area = _approxRingArea(outer);
      if (area < bestArea) {
        bestArea = area;
        bestPin = pin;
      }
    }
  }
  return bestPin;
}

/// Formats a plot area stored in cents as a crisp compact map badge.
String formatCompactPlotArea(double areaCent) {
  if (areaCent >= 100) {
    final acres = areaCent / 100.0;
    final formatted =
        acres == acres.roundToDouble() ? acres.toStringAsFixed(0) : acres.toStringAsFixed(2);
    return '$formatted ac';
  }
  final formatted = areaCent == areaCent.roundToDouble()
      ? areaCent.toStringAsFixed(0)
      : areaCent.toStringAsFixed(1);
  return '$formatted ct';
}

/// Estimates polygon area in cents (`1 cent = 40.468564 m²`) using a local
/// equirectangular projection (sub-0.1% error at real-estate plot scale).
double estimatePolygonAreaCents(
  List<LatLng> outerRing, {
  List<List<LatLng>> holes = const <List<LatLng>>[],
}) {
  final outerM2 = _ringAreaSquareMeters(outerRing);
  if (outerM2 <= 0) {
    return 0;
  }
  var holeM2 = 0.0;
  for (final hole in holes) {
    holeM2 += _ringAreaSquareMeters(hole);
  }
  const sqMetersPerCent = 40.468564224;
  final netM2 = math.max(0.0, outerM2 - holeM2);
  return netM2 / sqMetersPerCent;
}

double _ringAreaSquareMeters(List<LatLng> ring) {
  if (ring.length < 3) {
    return 0;
  }
  var avgLatDeg = 0.0;
  for (final p in ring) {
    avgLatDeg += p.latitude;
  }
  avgLatDeg /= ring.length;
  final cosLat = math.cos(avgLatDeg * math.pi / 180.0);
  const metersPerDegLat = 111320.0;
  final metersPerDegLng = metersPerDegLat * cosLat;

  var twiceArea = 0.0;
  for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    final xj = ring[j].longitude * metersPerDegLng;
    final yj = ring[j].latitude * metersPerDegLat;
    final xi = ring[i].longitude * metersPerDegLng;
    final yi = ring[i].latitude * metersPerDegLat;
    twiceArea += (xj * yi) - (xi * yj);
  }
  return twiceArea.abs() * 0.5;
}
