import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/features/explore/domain/explore_p2_models.dart';

/// Controls heatmap choropleth overlay visibility, unit (`₹/cent` / `₹/sqft`),
/// and k-anonymity cell state for `ExploreMapScreen` (`P2-APP-01`).
class HeatmapOverlayController extends Notifier<HeatmapOverlayState> {
  @override
  HeatmapOverlayState build() => const HeatmapOverlayState();

  void toggle() {
    state = state.copyWith(isEnabled: !state.isEnabled);
  }

  void setEnabled(bool enabled) {
    state = state.copyWith(isEnabled: enabled);
  }

  void setUnit(HeatmapUnit unit) {
    if (state.unit == unit) {
      return;
    }
    state = state.copyWith(unit: unit);
  }

  void setCells(List<HeatmapCellModel> cells) {
    state = state.copyWith(cells: List<HeatmapCellModel>.unmodifiable(cells));
  }
}

final heatmapOverlayControllerProvider =
    NotifierProvider<HeatmapOverlayController, HeatmapOverlayState>(
  HeatmapOverlayController.new,
);

/// Controls draw-to-search lasso polygon vertices and closes the ring cleanly
/// for GeoJSON submission and `"Save this area"` (`P2-APP-01`).
class LassoPolygonController extends Notifier<LassoPolygonState> {
  @override
  LassoPolygonState build() => const LassoPolygonState();

  void startDrawing() {
    state = const LassoPolygonState(isDrawing: true);
  }

  void addVertex(LatLng point) {
    if (!state.isDrawing || state.isClosed) {
      return;
    }
    if (state.points.isNotEmpty) {
      final prev = state.points.last;
      if (prev.latitude == point.latitude &&
          prev.longitude == point.longitude) {
        return;
      }
    }
    state = state.copyWith(
      points: List<LatLng>.unmodifiable(<LatLng>[...state.points, point]),
    );
  }

  void undoVertex() {
    if (state.points.isEmpty) {
      return;
    }
    final next = state.points.sublist(0, state.points.length - 1);
    state = state.copyWith(
      points: List<LatLng>.unmodifiable(next),
      isClosed: false,
      isDrawing: true,
    );
  }

  /// Closes the polygon ring cleanly when at least 3 distinct vertices exist.
  /// Returns `true` if closed, `false` otherwise.
  bool closePolygon() {
    if (!state.hasValidArea) {
      return false;
    }
    final closed = state.closedLatLngs;
    state = LassoPolygonState(
      isDrawing: false,
      points: closed,
      isClosed: true,
    );
    return true;
  }

  void clear() {
    state = const LassoPolygonState();
  }

  /// Returns a GeoJSON Polygon map ready for saved-area API requests, or
  /// `null` if the polygon is not yet valid (`< 3` vertices).
  Map<String, Object?>? toGeoJsonPolygon() {
    final ring = state.closedGeoJsonRing;
    if (ring.isEmpty) {
      return null;
    }
    return <String, Object?>{
      'type': 'Polygon',
      'coordinates': <List<List<double>>>[ring],
    };
  }
}

final lassoPolygonControllerProvider =
    NotifierProvider<LassoPolygonController, LassoPolygonState>(
  LassoPolygonController.new,
);
