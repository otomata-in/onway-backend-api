import 'dart:math' as math;

import 'package:latlong2/latlong.dart';

/// Pure Dart WGS84 (SRID 4326) geodesic distance, spherical/ellipsoidal parcel
/// area, Kerala unit conversion (`cents` / `sq ft`), counter-clockwise ring
/// normalization, Ramer-Douglas-Peucker (`<= 64` vertices) simplification, and
/// `ST_IsValid` self-intersection (bow-tie) guards (`00 D-22`, `07 §8.4–8.5`, `12 §5.1 SP-01..03`).
abstract final class GeoMath {
  static const double wgs84SemiMajorMeters = 6378137.0;
  static const double wgs84Flattening = 1.0 / 298.257223563;
  static const double wgs84SemiMinorMeters =
      wgs84SemiMajorMeters * (1.0 - wgs84Flattening);
  static const double wgs84EccentricitySq =
      wgs84Flattening * (2.0 - wgs84Flattening);

  /// IUGG mean Earth radius in metres for Haversine point-to-point distance.
  static const double earthMeanRadiusMeters = 6371008.8;

  /// Exact international / Kerala cent conversion: `1 cent = 435.6 sq ft = 40.468564224 m²`.
  static const double sqMetersPerCent = 40.468564224;

  /// Square metres -> square feet conversion factor (`07 §8.5`).
  static const double sqFtPerSqMeter = 10.7639104;

  /// Default maximum GeoJSON polygon ring vertex budget (`04 §1.7 GeoPolygonSchema.max(64)`).
  static const int defaultMaxPolygonVertices = 64;

  static const double _coordEpsilon = 1e-11;

  static double _degToRad(double deg) => deg * (math.pi / 180.0);

  static bool pointsEqual(
    LatLng a,
    LatLng b, {
    double epsilon = _coordEpsilon,
  }) {
    return (a.latitude - b.latitude).abs() <= epsilon &&
        (a.longitude - b.longitude).abs() <= epsilon;
  }

  /// Geodesic great-circle distance in metres between [a] and [b] (`00 D-22`).
  static double haversineMeters(LatLng a, LatLng b) {
    return haversineDistanceMeters(a, b);
  }
}

/// Computes the great-circle distance in metres between two WGS84 [LatLng] points.
double haversineDistanceMeters(LatLng a, LatLng b) {
  final lat1 = a.latitudeInRad;
  final lat2 = b.latitudeInRad;
  final dLat = lat2 - lat1;
  final dLon = b.longitudeInRad - a.longitudeInRad;

  final sinHalfLat = math.sin(dLat * 0.5);
  final sinHalfLon = math.sin(dLon * 0.5);
  final h = (sinHalfLat * sinHalfLat) +
      (math.cos(lat1) * math.cos(lat2) * sinHalfLon * sinHalfLon);
  final c = 2.0 * math.atan2(math.sqrt(h), math.sqrt(math.max(0.0, 1.0 - h)));
  return GeoMath.earthMeanRadiusMeters * c;
}

/// Canonical alias matching `P0-APP-04` contract (`haversineMeters`).
double haversineMeters(LatLng a, LatLng b) => haversineDistanceMeters(a, b);

/// Computes geodesic parcel area in square metres (`m²`) using the spherical
/// excess integral evaluated with the local WGS84 Gaussian curvature radius
/// $R(\bar{\phi}) = \sqrt{M(\bar{\phi}) N(\bar{\phi})} = \frac{b}{1 - e^2 \sin^2 \bar{\phi}}$,
/// matching PostGIS `ST_Area(geography)` within `< 0.05%` across parcel scales (`07 §8.5`).
///
/// Accepts both open (`[A, B, C, D]`) and closed (`[A, B, C, D, A]`) rings.
double polygonAreaSqMeters(List<LatLng> ring) {
  final open = _stripClosingDuplicate(ring);
  if (open.length < 3) {
    return 0.0;
  }

  double latSumDeg = 0.0;
  for (final pt in open) {
    latSumDeg += pt.latitude;
  }
  final meanLatRad = (latSumDeg / open.length) * (math.pi / 180.0);
  final sinMeanLat = math.sin(meanLatRad);
  final localRadius = GeoMath.wgs84SemiMinorMeters /
      (1.0 - (GeoMath.wgs84EccentricitySq * sinMeanLat * sinMeanLat));

  double sum = 0.0;
  final n = open.length;
  for (var i = 0; i < n; i++) {
    final p1 = open[i];
    final p2 = open[(i + 1) % n];
    final lat1 = p1.latitudeInRad;
    final lat2 = p2.latitudeInRad;
    var dLon = p2.longitudeInRad - p1.longitudeInRad;
    if (dLon > math.pi) {
      dLon -= 2.0 * math.pi;
    } else if (dLon < -math.pi) {
      dLon += 2.0 * math.pi;
    }
    sum += dLon * (2.0 + math.sin(lat1) + math.sin(lat2));
  }

  return (sum.abs() * localRadius * localRadius) * 0.5;
}

/// Alias matching `07 §8.5` snippet naming (`sphericalPolygonAreaSqMeters`).
double sphericalPolygonAreaSqMeters(List<LatLng> ring) =>
    polygonAreaSqMeters(ring);

/// Converts square metres (`m²`) to Kerala cents (`1 cent = 40.468564224 m²`).
double sqMetersToCents(double sqMeters) => sqMeters / GeoMath.sqMetersPerCent;

/// Converts Kerala cents to square metres (`m²`).
double centsToSqMeters(double cents) => cents * GeoMath.sqMetersPerCent;

/// Converts square metres (`m²`) to square feet (`sq ft`).
double sqMetersToSqFt(double sqMeters) => sqMeters * GeoMath.sqFtPerSqMeter;

/// Converts square metres (`m²`) to acres (`1 acre = 100 cents`).
double sqMetersToAcres(double sqMeters) => sqMetersToCents(sqMeters) / 100.0;

/// Signed planar shoelace area in `(longitude, latitude)` degree space.
/// Positive (`> 0`) indicates counter-clockwise (CCW) exterior orientation;
/// negative (`< 0`) indicates clockwise (CW) orientation (`07 §8.4`).
double signedRingArea(List<LatLng> ring) {
  final open = _stripClosingDuplicate(ring);
  if (open.length < 3) {
    return 0.0;
  }
  double crossSum = 0.0;
  final n = open.length;
  for (var i = 0; i < n; i++) {
    final p1 = open[i];
    final p2 = open[(i + 1) % n];
    crossSum +=
        (p1.longitude * p2.latitude) - (p2.longitude * p1.latitude);
  }
  return crossSum * 0.5;
}

/// Normalizes [points] into a valid closed (`first == last`, `>= 4` coordinates)
/// counter-clockwise (`signedRingArea > 0`) exterior polygon ring matching
/// GeoJSON RFC 7946 and PostGIS `ST_ForcePolygonCCW` (`07 §8.4`, `12 §5.1 SP-01`).
///
/// Throws [ArgumentError] if fewer than 3 distinct vertices are supplied.
List<LatLng> ensureClosedCounterClockwiseRing(List<LatLng> points) {
  final dedupedOpen = <LatLng>[];
  for (final pt in points) {
    if (dedupedOpen.isEmpty || !GeoMath.pointsEqual(dedupedOpen.last, pt)) {
      dedupedOpen.add(pt);
    }
  }
  if (dedupedOpen.length > 1 &&
      GeoMath.pointsEqual(dedupedOpen.first, dedupedOpen.last)) {
    dedupedOpen.removeLast();
  }

  if (dedupedOpen.length < 3) {
    throw ArgumentError(
      'Polygon ring requires at least 3 distinct vertices (received ${dedupedOpen.length}).',
    );
  }

  final signed = signedRingArea(dedupedOpen);
  final ccwVertices = signed < 0
      ? dedupedOpen.reversed.toList(growable: true)
      : List<LatLng>.of(dedupedOpen);

  ccwVertices.add(ccwVertices.first);
  return List<LatLng>.unmodifiable(ccwVertices);
}

/// Simplifies a polyline or polygon vertex list via Ramer-Douglas-Peucker in
/// latitude-scaled degree coordinates while enforcing [maxVertices] (`<= 64`
/// default per `04 §1.7 GeoPolygonSchema.max(64)` and `07 §8.4`).
List<LatLng> ramerDouglasPeucker(
  List<LatLng> points, {
  double epsilonDegrees = 0.00003,
  int maxVertices = GeoMath.defaultMaxPolygonVertices,
}) {
  if (points.length <= 2) {
    return List<LatLng>.unmodifiable(points);
  }

  final isClosed = points.length >= 4 &&
      GeoMath.pointsEqual(points.first, points.last);
  final minAllowed = isClosed ? 4 : 2;
  final effectiveCap =
      maxVertices < minAllowed ? minAllowed : maxVertices;

  double sumLat = 0.0;
  for (final pt in points) {
    sumLat += pt.latitude;
  }
  final cosMeanLat =
      math.cos(GeoMath._degToRad(sumLat / points.length)).clamp(0.05, 1.0);

  var currentEpsilon = epsilonDegrees > 0 ? epsilonDegrees : 1e-6;
  var simplified = _rdpPass(points, currentEpsilon, cosMeanLat);

  // Adaptively widen epsilon if dense curved freehand strokes still exceed maxVertices.
  var safetyIter = 0;
  while (simplified.length > effectiveCap && safetyIter < 40) {
    currentEpsilon *= 1.45;
    final candidate = _rdpPass(points, currentEpsilon, cosMeanLat);
    if (isClosed && candidate.length < 4) {
      // Uniformly downsample to `effectiveCap` preserving closed ring validity.
      simplified = _uniformClosedDownsample(simplified, effectiveCap);
      break;
    }
    simplified = candidate;
    safetyIter++;
  }

  if (simplified.length > effectiveCap) {
    simplified = isClosed
        ? _uniformClosedDownsample(simplified, effectiveCap)
        : _uniformOpenDownsample(simplified, effectiveCap);
  }

  if (isClosed &&
      simplified.isNotEmpty &&
      !GeoMath.pointsEqual(simplified.first, simplified.last)) {
    final closed = List<LatLng>.of(simplified)..add(simplified.first);
    return List<LatLng>.unmodifiable(closed);
  }

  return List<LatLng>.unmodifiable(simplified);
}

List<LatLng> _rdpPass(
  List<LatLng> pts,
  double epsilon,
  double cosMeanLat,
) {
  final n = pts.length;
  if (n <= 2) {
    return List<LatLng>.of(pts);
  }

  final keep = List<bool>.filled(n, false);
  keep[0] = true;
  keep[n - 1] = true;

  // Iterative stack avoids deep recursion on 2,000+ raw touch samples.
  final stack = <(int, int)>[(0, n - 1)];
  while (stack.isNotEmpty) {
    final (startIdx, endIdx) = stack.removeLast();
    if (endIdx - startIdx <= 1) {
      continue;
    }

    var maxDist = -1.0;
    var splitIdx = -1;
    final a = pts[startIdx];
    final b = pts[endIdx];

    for (var i = startIdx + 1; i < endIdx; i++) {
      final d = _perpendicularScaledDegDistance(pts[i], a, b, cosMeanLat);
      if (d > maxDist) {
        maxDist = d;
        splitIdx = i;
      }
    }

    if (maxDist > epsilon && splitIdx != -1) {
      keep[splitIdx] = true;
      stack.add((startIdx, splitIdx));
      stack.add((splitIdx, endIdx));
    }
  }

  final out = <LatLng>[];
  for (var i = 0; i < n; i++) {
    if (keep[i]) {
      out.add(pts[i]);
    }
  }
  return out;
}

double _perpendicularScaledDegDistance(
  LatLng p,
  LatLng a,
  LatLng b,
  double cosLat,
) {
  final ax = a.longitude * cosLat;
  final ay = a.latitude;
  final bx = b.longitude * cosLat;
  final by = b.latitude;
  final px = p.longitude * cosLat;
  final py = p.latitude;

  final dx = bx - ax;
  final dy = by - ay;
  final lenSq = (dx * dx) + (dy * dy);
  if (lenSq <= 1e-20) {
    final ex = px - ax;
    final ey = py - ay;
    return math.sqrt((ex * ex) + (ey * ey));
  }

  final t = (((px - ax) * dx) + ((py - ay) * dy)) / lenSq;
  final clampedT = t.clamp(0.0, 1.0);
  final projX = ax + (clampedT * dx);
  final projY = ay + (clampedT * dy);
  final rx = px - projX;
  final ry = py - projY;
  return math.sqrt((rx * rx) + (ry * ry));
}

List<LatLng> _uniformOpenDownsample(List<LatLng> pts, int targetCount) {
  if (pts.length <= targetCount) {
    return pts;
  }
  final out = <LatLng>[pts.first];
  final step = (pts.length - 1) / (targetCount - 1);
  for (var i = 1; i < targetCount - 1; i++) {
    out.add(pts[(i * step).round()]);
  }
  out.add(pts.last);
  return out;
}

List<LatLng> _uniformClosedDownsample(List<LatLng> pts, int targetCount) {
  final open = _stripClosingDuplicate(pts);
  final openBudget = targetCount - 1;
  if (open.length <= openBudget) {
    return <LatLng>[...open, open.first];
  }
  final out = <LatLng>[];
  final step = open.length / openBudget;
  for (var i = 0; i < openBudget; i++) {
    out.add(open[(i * step).floor()]);
  }
  out.add(out.first);
  return out;
}

/// Returns `true` if closed line segments `[a1, a2]` and `[b1, b2]` intersect
/// (proper crossing, T-junction, or collinear overlap) (`07 §8.4`).
bool segmentsIntersect(LatLng a1, LatLng a2, LatLng b1, LatLng b2) {
  final o1 = _orientation(a1, a2, b1);
  final o2 = _orientation(a1, a2, b2);
  final o3 = _orientation(b1, b2, a1);
  final o4 = _orientation(b1, b2, a2);

  if (o1 != o2 && o3 != o4) {
    return true;
  }
  if (o1 == 0 && _onSegmentBoundingBox(a1, b1, a2)) {
    return true;
  }
  if (o2 == 0 && _onSegmentBoundingBox(a1, b2, a2)) {
    return true;
  }
  if (o3 == 0 && _onSegmentBoundingBox(b1, a1, b2)) {
    return true;
  }
  if (o4 == 0 && _onSegmentBoundingBox(b1, a2, b2)) {
    return true;
  }
  return false;
}

/// Returns `true` when polygon [ring] contains any self-intersection (figure-8 /
/// bow-tie crossing, non-adjacent vertex touch, or 180-degree collinear foldback),
/// acting as an on-device `ST_IsValid` guard (`07 §8.4–8.5`).
///
/// Accepts both open (`[v0, ..., v_{n-1}]`) and closed (`[v0, ..., v_{n-1}, v0]`) rings.
bool hasSelfIntersection(List<LatLng> ring) {
  final open = _stripClosingDuplicate(ring);
  final n = open.length;
  if (n < 3) {
    return false;
  }

  // 1. Check zero-length edges or duplicate interior vertices.
  for (var i = 0; i < n; i++) {
    for (var j = i + 1; j < n; j++) {
      if (GeoMath.pointsEqual(open[i], open[j])) {
        return true;
      }
    }
  }

  // 2. Check adjacent edges for 180-degree collinear foldback spikes.
  for (var i = 0; i < n; i++) {
    final prev = open[(i - 1 + n) % n];
    final curr = open[i];
    final next = open[(i + 1) % n];
    if (_orientation(prev, curr, next) == 0) {
      final dx1 = curr.longitude - prev.longitude;
      final dy1 = curr.latitude - prev.latitude;
      final dx2 = next.longitude - curr.longitude;
      final dy2 = next.latitude - curr.latitude;
      final dot = (dx1 * dx2) + (dy1 * dy2);
      if (dot < 0) {
        return true;
      }
    }
  }

  // 3. O(N^2) check across all non-adjacent edge pairs (N <= 64 => <= 2,000 ops).
  for (var i = 0; i < n; i++) {
    final a1 = open[i];
    final a2 = open[(i + 1) % n];

    for (var j = i + 1; j < n; j++) {
      final isAdjacent = (j == i + 1) || (i == 0 && j == n - 1);
      if (isAdjacent) {
        continue;
      }
      final b1 = open[j];
      final b2 = open[(j + 1) % n];
      if (segmentsIntersect(a1, a2, b1, b2)) {
        return true;
      }
    }
  }

  return false;
}

int _orientation(LatLng p, LatLng q, LatLng r) {
  final cross = ((q.longitude - p.longitude) * (r.latitude - p.latitude)) -
      ((q.latitude - p.latitude) * (r.longitude - p.longitude));
  if (cross.abs() <= 1e-16) {
    return 0;
  }
  return cross > 0 ? 1 : -1;
}

bool _onSegmentBoundingBox(LatLng a, LatLng p, LatLng b) {
  const eps = 1e-12;
  return p.longitude <= math.max(a.longitude, b.longitude) + eps &&
      p.longitude >= math.min(a.longitude, b.longitude) - eps &&
      p.latitude <= math.max(a.latitude, b.latitude) + eps &&
      p.latitude >= math.min(a.latitude, b.latitude) - eps;
}

List<LatLng> _stripClosingDuplicate(List<LatLng> ring) {
  if (ring.length >= 2 && GeoMath.pointsEqual(ring.first, ring.last)) {
    return ring.sublist(0, ring.length - 1);
  }
  return ring;
}

