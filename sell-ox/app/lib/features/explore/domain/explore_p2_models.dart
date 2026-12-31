import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/features/explore/presentation/explore_strings.dart';

/// Color, icon, and bilingual label mapping for fair-price map pins
/// (`GOOD`, `FAIR`, `HIGH`, `UNKNOWN`) ensuring WCAG 1.4.1 color+icon+text.
@immutable
class FairPricePinStyle {
  const FairPricePinStyle({
    required this.verdict,
    required this.role,
    required this.accentColor,
    required this.backgroundColor,
    required this.foregroundColor,
    required this.icon,
    required this.label,
  });

  final PriceVerdict verdict;
  final FairPriceVisualRole role;
  final Color accentColor;
  final Color backgroundColor;
  final Color foregroundColor;
  final IconData icon;
  final String label;

  /// Resolves a [FairPricePinStyle] for [verdict] in the given [brightness]
  /// and [locale] (`en` or `ml`).
  static FairPricePinStyle resolve(
    PriceVerdict verdict, {
    double? deltaPct,
    bool hasPriceAnomaly = false,
    Brightness brightness = Brightness.light,
    Locale locale = const Locale('en'),
  }) {
    final role = FairPriceVisualRole.fromVerdict(
      verdict.wireValue,
      deltaPct: deltaPct,
      hasPriceAnomaly: hasPriceAnomaly,
    );
    final strings = ExploreStrings.forLocale(locale);
    final label = switch (verdict) {
      PriceVerdict.good => strings.priceVerdictGood,
      PriceVerdict.fair => strings.priceVerdictFair,
      PriceVerdict.high => strings.priceVerdictHigh,
      PriceVerdict.unknown => strings.priceVerdictUnknown,
    };
    return FairPricePinStyle(
      verdict: verdict,
      role: role,
      accentColor: role.accentColor,
      backgroundColor: role.backgroundColor(brightness),
      foregroundColor: role.textColor(brightness),
      icon: role.icon,
      label: label,
    );
  }
}

/// Supported unit modes for the Explore price heatmap choropleth overlay.
enum HeatmapUnit {
  inrPerCent,
  inrPerSqft;

  String labelForLocale(Locale locale) {
    final strings = ExploreStrings.forLocale(locale);
    return switch (this) {
      HeatmapUnit.inrPerCent => strings.heatmapUnitPerCent,
      HeatmapUnit.inrPerSqft => strings.heatmapUnitPerSqft,
    };
  }
}

/// Single choropleth cell returned for the heatmap overlay.
@immutable
class HeatmapCellModel {
  const HeatmapCellModel({
    required this.id,
    required this.sampleCount,
    this.unitRateInr,
    this.bucketIndex = 0,
    this.isSuppressed = false,
  });

  final String id;
  final int sampleCount;
  final int? unitRateInr;

  /// Normalized ramp bucket `0` (lowest) .. `4` (highest).
  final int bucketIndex;

  /// `true` when k-anonymity hides this cell (`sampleCount < 5`).
  final bool isSuppressed;

  bool isHiddenForKAnonymity(int threshold) =>
      isSuppressed || sampleCount < threshold;
}

/// Immutable state for the Explore price heatmap choropleth overlay.
@immutable
class HeatmapOverlayState {
  const HeatmapOverlayState({
    this.isEnabled = false,
    this.unit = HeatmapUnit.inrPerCent,
    this.cells = const <HeatmapCellModel>[],
    this.kAnonymityThreshold = 5,
  });

  final bool isEnabled;
  final HeatmapUnit unit;
  final List<HeatmapCellModel> cells;
  final int kAnonymityThreshold;

  List<HeatmapCellModel> get visibleCells => cells
      .where((c) => !c.isHiddenForKAnonymity(kAnonymityThreshold))
      .toList(growable: false);

  int get suppressedCount => cells
      .where((c) => c.isHiddenForKAnonymity(kAnonymityThreshold))
      .length;

  HeatmapOverlayState copyWith({
    bool? isEnabled,
    HeatmapUnit? unit,
    List<HeatmapCellModel>? cells,
    int? kAnonymityThreshold,
  }) {
    return HeatmapOverlayState(
      isEnabled: isEnabled ?? this.isEnabled,
      unit: unit ?? this.unit,
      cells: cells ?? this.cells,
      kAnonymityThreshold: kAnonymityThreshold ?? this.kAnonymityThreshold,
    );
  }
}

/// Immutable state for draw-to-search lasso polygon selection.
@immutable
class LassoPolygonState {
  const LassoPolygonState({
    this.isDrawing = false,
    this.points = const <LatLng>[],
    this.isClosed = false,
  });

  final bool isDrawing;
  final List<LatLng> points;
  final bool isClosed;

  /// A polygon needs at least 3 vertices to enclose an area.
  bool get hasValidArea => points.length >= 3;

  /// Returns a closed list of [LatLng] points (first point repeated at end
  /// when at least 3 vertices exist).
  List<LatLng> get closedLatLngs {
    if (points.isEmpty) {
      return const <LatLng>[];
    }
    if (points.length < 3) {
      return List<LatLng>.unmodifiable(points);
    }
    final first = points.first;
    final last = points.last;
    if (first.latitude == last.latitude && first.longitude == last.longitude) {
      return List<LatLng>.unmodifiable(points);
    }
    return List<LatLng>.unmodifiable(<LatLng>[...points, first]);
  }

  /// Returns a closed GeoJSON linear ring in `[lng, lat]` order, or empty list
  /// if fewer than 3 vertices are present.
  List<List<double>> get closedGeoJsonRing {
    if (!hasValidArea) {
      return const <List<double>>[];
    }
    return closedLatLngs
        .map((p) => <double>[p.longitude, p.latitude])
        .toList(growable: false);
  }

  LassoPolygonState copyWith({
    bool? isDrawing,
    List<LatLng>? points,
    bool? isClosed,
  }) {
    return LassoPolygonState(
      isDrawing: isDrawing ?? this.isDrawing,
      points: points ?? this.points,
      isClosed: isClosed ?? this.isClosed,
    );
  }
}
