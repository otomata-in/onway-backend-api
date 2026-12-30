import 'dart:math' as math;
import 'dart:ui' show lerpDouble;

import 'package:latlong2/latlong.dart';
import 'package:sellox/core/location/pin_collision_filter.dart';

/// A placed map pin with its exact geographic [anchorPosition] and its
/// collision-free [displayPosition] (connected by a pointer line when
/// [isDisplaced] is `true`).
class PlacedMapPin<T> {
  const PlacedMapPin({
    required this.candidate,
    required this.anchorPosition,
    required this.displayPosition,
    required this.isDisplaced,
    required this.scale,
  });

  final MapPinCandidate<T> candidate;
  final LatLng anchorPosition;
  final LatLng displayPosition;
  final bool isDisplaced;
  final double scale;
}

/// Pure-Dart zoom-responsive pin scaler & non-overlapping callout layout engine.
///
/// Instead of hiding overlapping ads or merging different sellers into a cluster,
/// overlapping pins are smoothly fanned out to the nearest collision-free screen
/// coordinate with a crisp pointer line back to their exact [anchorPosition].
abstract final class MapPinCalloutLayout {
  static const double _maxMercatorLat = 85.05112878;
  static const double _tileSizePx = 256.0;

  /// Smooth continuous pin scale factor across map zoom levels:
  /// - `z <= 9`: `0.68×` (state / pan-India)
  /// - `z = 11`: `0.78×` (district / city)
  /// - `z = 12.5`: `0.88×` (town)
  /// - `z >= 14`: `1.00×` (neighborhood / street / plot)
  static double pinScaleForZoom(double zoom) {
    if (!zoom.isFinite || zoom <= 9.0) {
      return 0.68;
    }
    if (zoom < 11.0) {
      return lerpDouble(0.68, 0.78, (zoom - 9.0) / 2.0)!;
    }
    if (zoom < 12.5) {
      return lerpDouble(0.78, 0.88, (zoom - 11.0) / 1.5)!;
    }
    if (zoom < 14.0) {
      return lerpDouble(0.88, 1.00, (zoom - 12.5) / 1.5)!;
    }
    return 1.00;
  }

  /// Inverse Web Mercator projection from world pixel coordinates back to [LatLng].
  static LatLng unprojectFromWorldPixels(ScreenPoint pixel, double zoom) {
    final scale = _tileSizePx * math.pow(2.0, zoom);
    final lng = ((pixel.x / scale) * 360.0 - 180.0).clamp(-180.0, 180.0);
    final n = math.pi - (2.0 * math.pi * pixel.y) / scale;
    final latRad = math.atan(0.5 * (math.exp(n) - math.exp(-n)));
    final lat = (latRad * 180.0 / math.pi).clamp(-_maxMercatorLat, _maxMercatorLat);
    return LatLng(lat, lng);
  }

  /// Places up to [maxPinBudget] pins non-overlapping at continuous [zoom].
  ///
  /// Higher-priority pins (`isPromoted > verdictRank > newest > id`) stay
  /// pinned directly on their exact [anchorPosition]; colliding lower-priority
  /// pins search an expanding radial ring for the closest collision-free spot
  /// and receive `isDisplaced = true` so the map draws a pointer line back to
  /// their exact location.
  ///
  /// Layout is intentionally **selection-invariant** (`isSelected` is NOT used
  /// in sort order or collision geometry) so tapping a pin only highlights it
  /// on top without shifting or realigning neighboring pins.
  static List<PlacedMapPin<T>> layout<T>({
    required List<MapPinCandidate<T>> candidates,
    required double zoom,
    int maxPinBudget = PinCollisionFilter.hardMaxPinBudget,
    double paddingPx = 4.0,
  }) {
    if (candidates.isEmpty) {
      return const <Never>[];
    }

    final baseScale = pinScaleForZoom(zoom);
    final sorted = List<MapPinCandidate<T>>.of(candidates)
      ..sort((a, b) {
        if (a.isPromoted != b.isPromoted) return a.isPromoted ? -1 : 1;
        final verdictCmp =
            a.verdictRank.priorityOrder.compareTo(b.verdictRank.priorityOrder);
        if (verdictCmp != 0) return verdictCmp;
        final updatedCmp = b.updatedAtEpochMs.compareTo(a.updatedAtEpochMs);
        if (updatedCmp != 0) return updatedCmp;
        return a.id.compareTo(b.id);
      });

    final capped = sorted.take(maxPinBudget).toList(growable: false);
    final occupied = <_Box>[];
    final placed = <PlacedMapPin<T>>[];

    const ringRadii = <double>[26, 46, 66, 88, 112];
    const anglesPerRing = 12;

    for (var idx = 0; idx < capped.length; idx++) {
      final c = capped[idx];
      final effectiveScale = baseScale;
      final halfW = (c.widthPx * effectiveScale) * 0.5 + paddingPx;
      final halfH = (c.heightPx * effectiveScale) * 0.5 + paddingPx;

      final anchorPx = PinCollisionFilter.projectToWorldPixels(c.position, zoom);
      final exactBox = _Box(
        anchorPx.x - halfW,
        anchorPx.y - halfH,
        anchorPx.x + halfW,
        anchorPx.y + halfH,
      );

      if (!_overlapsAny(exactBox, occupied)) {
        occupied.add(exactBox);
        placed.add(
          PlacedMapPin<T>(
            candidate: c,
            anchorPosition: c.position,
            displayPosition: c.position,
            isDisplaced: false,
            scale: effectiveScale,
          ),
        );
        continue;
      }

      // Search expanding radial ring with slight deterministic phase offset per pin
      // so multiple colliding pins fan out evenly around the anchor.
      _Box? chosenBox;
      ScreenPoint? chosenPx;
      final basePhase = (idx * 2.399963229728653) % (2.0 * math.pi);

      outer:
      for (final radius in ringRadii) {
        final scaledRadius = radius * math.max(0.8, effectiveScale);
        for (var k = 0; k < anglesPerRing; k++) {
          final theta = basePhase + (2.0 * math.pi * k) / anglesPerRing;
          final candX = anchorPx.x + scaledRadius * math.cos(theta);
          final candY = anchorPx.y + scaledRadius * math.sin(theta);
          final box = _Box(
            candX - halfW,
            candY - halfH,
            candX + halfW,
            candY + halfH,
          );
          if (!_overlapsAny(box, occupied)) {
            chosenBox = box;
            chosenPx = ScreenPoint(candX, candY);
            break outer;
          }
        }
      }

      if (chosenBox != null && chosenPx != null) {
        occupied.add(chosenBox);
        placed.add(
          PlacedMapPin<T>(
            candidate: c,
            anchorPosition: c.position,
            displayPosition: unprojectFromWorldPixels(chosenPx, zoom),
            isDisplaced: true,
            scale: effectiveScale,
          ),
        );
      } else {
        // Fallback when extreme density saturates all 5 rings: place on outer ring
        // with deterministic angle so pin still remains visible with pointer line.
        final fallbackR = ringRadii.last * math.max(0.8, effectiveScale);
        final fallbackPx = ScreenPoint(
          anchorPx.x + fallbackR * math.cos(basePhase),
          anchorPx.y + fallbackR * math.sin(basePhase),
        );
        occupied.add(
          _Box(
            fallbackPx.x - halfW,
            fallbackPx.y - halfH,
            fallbackPx.x + halfW,
            fallbackPx.y + halfH,
          ),
        );
        placed.add(
          PlacedMapPin<T>(
            candidate: c,
            anchorPosition: c.position,
            displayPosition: unprojectFromWorldPixels(fallbackPx, zoom),
            isDisplaced: true,
            scale: effectiveScale,
          ),
        );
      }
    }

    return placed;
  }

  static bool _overlapsAny(_Box box, List<_Box> occupied) {
    for (final other in occupied) {
      if (box.overlaps(other)) {
        return true;
      }
    }
    return false;
  }
}

class _Box {
  const _Box(this.left, this.top, this.right, this.bottom);

  final double left;
  final double top;
  final double right;
  final double bottom;

  bool overlaps(_Box other) {
    return left < other.right &&
        right > other.left &&
        top < other.bottom &&
        bottom > other.top;
  }
}

