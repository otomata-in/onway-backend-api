import 'dart:math' as math;

import 'package:latlong2/latlong.dart';

/// Screen-space 2D coordinate in logical pixels (`dp`).
class ScreenPoint {
  const ScreenPoint(this.x, this.y);

  final double x;
  final double y;
}

/// Fair-price verdict priority used as a tie-breaker during pin decluttering (`07 §8.2 #3`).
enum PinVerdictRank {
  good(0),
  fair(1),
  unknown(2),
  high(3);

  const PinVerdictRank(this.priorityOrder);

  final int priorityOrder;
}

/// Candidate map pin evaluated by [PinCollisionFilter] (`07 §8.2 #3`).
class MapPinCandidate<T> {
  const MapPinCandidate({
    required this.id,
    required this.position,
    this.isSelected = false,
    this.isPromoted = false,
    this.verdictRank = PinVerdictRank.unknown,
    this.updatedAtEpochMs = 0,
    this.widthPx = PinCollisionFilter.defaultPillWidthPx,
    this.heightPx = PinCollisionFilter.defaultPillHeightPx,
    this.payload,
  });

  final String id;
  final LatLng position;
  final bool isSelected;
  final bool isPromoted;
  final PinVerdictRank verdictRank;
  final int updatedAtEpochMs;
  final double widthPx;
  final double heightPx;
  final T? payload;
}

/// Overlapping lower-priority pin collapsed into a compact indicator (`+N`).
class CollapsedPinDot<T> {
  const CollapsedPinDot({
    required this.candidate,
    required this.collidedWithId,
  });

  final MapPinCandidate<T> candidate;
  final String collidedWithId;
}

/// Result of [PinCollisionFilter.filter] containing non-overlapping price pills
/// bounded within `<= 200` pins and collapsed overflow dots (`04 §2.4`, `07 §8.2`).
class PinCollisionResult<T> {
  const PinCollisionResult({
    required this.visiblePills,
    required this.collapsedDots,
    required this.collapsedCountByAnchorId,
    required this.droppedBeyondBudgetCount,
  });

  final List<MapPinCandidate<T>> visiblePills;
  final List<CollapsedPinDot<T>> collapsedDots;
  final Map<String, int> collapsedCountByAnchorId;
  final int droppedBeyondBudgetCount;
}

class _ScreenBox {
  const _ScreenBox({
    required this.anchorId,
    required this.left,
    required this.top,
    required this.right,
    required this.bottom,
  });

  final String anchorId;
  final double left;
  final double top;
  final double right;
  final double bottom;

  bool overlaps(_ScreenBox other) {
    return left < other.right &&
        right > other.left &&
        top < other.bottom &&
        bottom > other.top;
  }
}

class _RankedPin<T> {
  const _RankedPin({
    required this.candidate,
    required this.effectivePromoted,
  });

  final MapPinCandidate<T> candidate;
  final bool effectivePromoted;
}

/// Pure-Dart screen-space greedy collision filter (`07 §8.2 #3`, `AGENTS.md §4`).
///
/// Projects candidate `LatLng` pins into Web Mercator screen pixels (`76×32dp`
/// default price-pill rectangles), strictly prioritizing:
/// `isSelected` -> `isPromoted` (capped at `<= 30` promoted slots per viewport) ->
/// `PinVerdictRank.good` -> newest (`updatedAtEpochMs` desc) -> `id`, while
/// enforcing the canonical `<= 200` visible pin budget.
abstract final class PinCollisionFilter {
  static const double defaultPillWidthPx = 76.0;
  static const double defaultPillHeightPx = 32.0;
  static const double defaultPaddingPx = 4.0;
  static const int hardMaxPinBudget = 200;
  static const int maxPromotedPinsPerViewport = 30;

  static const double _maxMercatorLat = 85.05112878;
  static const double _tileSizePx = 256.0;

  /// Projects a WGS84 [point] at [zoom] into Web Mercator world pixel space.
  static ScreenPoint projectToWorldPixels(LatLng point, double zoom) {
    final clampedLat =
        point.latitude.clamp(-_maxMercatorLat, _maxMercatorLat);
    final latRad = clampedLat * (math.pi / 180.0);
    final scale = _tileSizePx * math.pow(2.0, zoom);

    final x = ((point.longitude + 180.0) / 360.0) * scale;
    final sinLat = math.sin(latRad);
    final y = (0.5 -
            (math.log((1.0 + sinLat) / (1.0 - sinLat)) / (4.0 * math.pi))) *
        scale;
    return ScreenPoint(x, y);
  }

  /// Greedily filters [candidates] at map [zoom] (or custom [screenProjector]),
  /// returning non-overlapping [PinCollisionResult.visiblePills] bounded by
  /// [maxPinBudget] (`<= 200`).
  static PinCollisionResult<T> filter<T>({
    required List<MapPinCandidate<T>> candidates,
    required double zoom,
    int maxPinBudget = hardMaxPinBudget,
    int maxPromotedSlots = maxPromotedPinsPerViewport,
    double paddingPx = defaultPaddingPx,
    ScreenPoint Function(LatLng position)? screenProjector,
  }) {
    if (candidates.isEmpty) {
      return PinCollisionResult<T>(
        visiblePills: const <Never>[],
        collapsedDots: const <Never>[],
        collapsedCountByAnchorId: const <String, int>{},
        droppedBeyondBudgetCount: 0,
      );
    }

    final effectiveBudget = maxPinBudget.clamp(1, hardMaxPinBudget);
    final projector =
        screenProjector ?? (LatLng pos) => projectToWorldPixels(pos, zoom);

    // Pre-sort promoted candidates by verdict + recency to grant at most
    // `maxPromotedSlots` (default 30 per AGENTS.md §4) promoted priority boosts.
    final promotedOrdered = candidates
        .where((c) => c.isPromoted)
        .toList(growable: false)
      ..sort(_compareBaseQuality);

    final allowedPromotedIds = <String>{};
    for (final item in promotedOrdered) {
      if (allowedPromotedIds.length >= maxPromotedSlots) {
        break;
      }
      allowedPromotedIds.add(item.id);
    }

    final ranked = candidates
        .map(
          (c) => _RankedPin<T>(
            candidate: c,
            effectivePromoted:
                c.isPromoted && allowedPromotedIds.contains(c.id),
          ),
        )
        .toList(growable: false)
      ..sort(_compareRanked);

    final acceptedPills = <MapPinCandidate<T>>[];
    final acceptedBoxes = <_ScreenBox>[];
    final collapsed = <CollapsedPinDot<T>>[];
    final collapsedCounts = <String, int>{};
    var droppedBeyondBudget = 0;

    for (final entry in ranked) {
      final pin = entry.candidate;
      final pt = projector(pin.position);
      final halfW = (pin.widthPx * 0.5) + (paddingPx * 0.5);
      final halfH = (pin.heightPx * 0.5) + (paddingPx * 0.5);
      final candidateBox = _ScreenBox(
        anchorId: pin.id,
        left: pt.x - halfW,
        top: pt.y - halfH,
        right: pt.x + halfW,
        bottom: pt.y + halfH,
      );

      String? collidedAnchorId;
      for (final existingBox in acceptedBoxes) {
        if (candidateBox.overlaps(existingBox)) {
          collidedAnchorId = existingBox.anchorId;
          break;
        }
      }

      if (collidedAnchorId != null) {
        collapsed.add(
          CollapsedPinDot<T>(
            candidate: pin,
            collidedWithId: collidedAnchorId,
          ),
        );
        collapsedCounts[collidedAnchorId] =
            (collapsedCounts[collidedAnchorId] ?? 0) + 1;
        continue;
      }

      if (acceptedPills.length >= effectiveBudget) {
        droppedBeyondBudget++;
        continue;
      }

      acceptedPills.add(pin);
      acceptedBoxes.add(candidateBox);
    }

    return PinCollisionResult<T>(
      visiblePills: List<MapPinCandidate<T>>.unmodifiable(acceptedPills),
      collapsedDots: List<CollapsedPinDot<T>>.unmodifiable(collapsed),
      collapsedCountByAnchorId:
          Map<String, int>.unmodifiable(collapsedCounts),
      droppedBeyondBudgetCount: droppedBeyondBudget,
    );
  }

  static int _compareRanked<T>(_RankedPin<T> a, _RankedPin<T> b) {
    if (a.candidate.isSelected != b.candidate.isSelected) {
      return a.candidate.isSelected ? -1 : 1;
    }
    if (a.effectivePromoted != b.effectivePromoted) {
      return a.effectivePromoted ? -1 : 1;
    }
    return _compareBaseQuality(a.candidate, b.candidate);
  }

  static int _compareBaseQuality<T>(
    MapPinCandidate<T> a,
    MapPinCandidate<T> b,
  ) {
    final verdictCmp =
        a.verdictRank.priorityOrder.compareTo(b.verdictRank.priorityOrder);
    if (verdictCmp != 0) {
      return verdictCmp;
    }
    final recencyCmp = b.updatedAtEpochMs.compareTo(a.updatedAtEpochMs);
    if (recencyCmp != 0) {
      return recencyCmp;
    }
    return a.id.compareTo(b.id);
  }
}

