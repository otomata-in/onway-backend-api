import 'package:flutter/material.dart';
import 'package:flutter_map/flutter_map.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/location/cached_tile_provider.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';
import 'package:sellox/features/sell/presentation/sell_strings.dart';

/// Interactive `real_estate` boundary vertex drawer built on `flutter_map`
/// (`P1-APP-15`, `06 §7.5`, `09 §1.4`).
///
/// Automatically centers on [center] (e.g. user's live GPS location) when empty,
/// and frames existing saved [vertices] when editing a listing so previously drawn
/// plot boundaries are immediately visible and editable.
class SellBoundaryDrawer extends StatefulWidget {
  const SellBoundaryDrawer({
    super.key,
    required this.center,
    required this.vertices,
    required this.precision,
    required this.summary,
    required this.onAddVertex,
    required this.onUndo,
    required this.onClear,
    required this.onApplyArea,
    this.onRecenterToMyLocation,
    this.errorText,
  });

  final LatLng center;
  final List<LatLng> vertices;
  final LocationPrecision precision;
  final BoundaryAreaSummary summary;
  final ValueChanged<LatLng> onAddVertex;
  final VoidCallback onUndo;
  final VoidCallback onClear;
  final VoidCallback onApplyArea;
  final Future<void> Function()? onRecenterToMyLocation;
  final String? errorText;

  @override
  State<SellBoundaryDrawer> createState() => _SellBoundaryDrawerState();
}

class _SellBoundaryDrawerState extends State<SellBoundaryDrawer> {
  final MapController _mapController = MapController();
  late final CachedTileProvider _tileProvider;
  bool _isLocating = false;

  @override
  void initState() {
    super.initState();
    _tileProvider = CachedTileProvider();
    if (widget.vertices.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _frameVerticesOrCenter();
        }
      });
    }
  }

  @override
  void didUpdateWidget(covariant SellBoundaryDrawer oldWidget) {
    super.didUpdateWidget(oldWidget);
    final centerMoved =
        (oldWidget.center.latitude - widget.center.latitude).abs() > 1e-6 ||
            (oldWidget.center.longitude - widget.center.longitude).abs() > 1e-6;
    final hydratedExistingVertices =
        oldWidget.vertices.isEmpty && widget.vertices.length >= 2;

    if (hydratedExistingVertices) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted) {
          _frameVerticesOrCenter();
        }
      });
    } else if (centerMoved && widget.vertices.isEmpty) {
      _moveSafely(widget.center, 17);
    }
  }

  @override
  void dispose() {
    _mapController.dispose();
    super.dispose();
  }

  LatLng _initialCameraCenter() {
    if (widget.vertices.isEmpty) {
      return widget.center;
    }
    var latSum = 0.0;
    var lngSum = 0.0;
    for (final v in widget.vertices) {
      latSum += v.latitude;
      lngSum += v.longitude;
    }
    return LatLng(
      latSum / widget.vertices.length,
      lngSum / widget.vertices.length,
    );
  }

  void _moveSafely(LatLng target, double zoom) {
    try {
      _mapController.move(target, zoom);
    } on Object {
      // Ignore before first map layout in headless widget tests.
    }
  }

  void _zoomBy(double delta) {
    try {
      final cam = _mapController.camera;
      _mapController.move(cam.center, (cam.zoom + delta).clamp(10.0, 19.0));
    } on Object {
      // Ignore if camera is not attached yet.
    }
  }

  void _frameVerticesOrCenter() {
    if (widget.vertices.length >= 2) {
      try {
        final bounds = LatLngBounds.fromPoints(widget.vertices);
        final span = (bounds.north - bounds.south).abs() +
            (bounds.east - bounds.west).abs();
        if (span > 1e-6) {
          _mapController.fitCamera(
            CameraFit.bounds(
              bounds: bounds,
              padding: const EdgeInsets.all(36),
              maxZoom: 18.5,
            ),
          );
          return;
        }
      } on Object {
        // Fall through to centroid move.
      }
      _moveSafely(_initialCameraCenter(), 18);
      return;
    }
    _moveSafely(widget.center, 17);
  }

  Future<void> _handleMyLocationTap() async {
    if (_isLocating) return;
    final callback = widget.onRecenterToMyLocation;
    if (callback == null) {
      _moveSafely(widget.center, 17.5);
      return;
    }
    setState(() => _isLocating = true);
    try {
      await callback();
      if (mounted) {
        _moveSafely(widget.center, 17.5);
      }
    } finally {
      if (mounted) {
        setState(() => _isLocating = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final isMl = Localizations.localeOf(context).languageCode == 'ml';
    final s = SellStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final vertices = widget.vertices;
    final summary = widget.summary;
    final errorText = widget.errorText;
    final precision = widget.precision;
    final hasError =
        summary.hasIntersection || (errorText != null && errorText.isNotEmpty);

    final areaLabel = isMl
        ? '${summary.cents.toStringAsFixed(2)} സെന്റ് · ${summary.sqFt.round()} ച.അടി'
        : '${summary.cents.toStringAsFixed(2)} cents · ${summary.sqFt.round()} sq ft';

    return DecoratedBox(
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: BorderRadius.circular(SellOxRadius.lg),
        border: Border.all(
          color: hasError ? SellOxColors.dangerRed : ext.borderSubtle,
        ),
      ),
      child: Padding(
        padding: const EdgeInsets.all(SellOxSpacing.md),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: <Widget>[
            Row(
              children: <Widget>[
                Icon(Icons.polyline_rounded, size: 20, color: ext.primary),
                const SizedBox(width: SellOxSpacing.sm),
                Expanded(
                  child: Text(
                    s.boundaryTitle,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.title,
                  ),
                ),
                if (vertices.isNotEmpty)
                  TextButton.icon(
                    onPressed: _frameVerticesOrCenter,
                    style: TextButton.styleFrom(
                      visualDensity: VisualDensity.compact,
                    ),
                    icon: const Icon(Icons.center_focus_strong_rounded, size: 16),
                    label: Text(isMl ? 'അതിരിലേക്ക്' : 'Fit plot'),
                  ),
              ],
            ),
            const SizedBox(height: SellOxSpacing.xs),
            Text(
              s.boundaryHint,
              textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
              style: ext.typography.bodySm.copyWith(color: ext.inkSecondary),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            ClipRRect(
              borderRadius: BorderRadius.circular(SellOxRadius.md),
              child: SizedBox(
                height: 250,
                child: Stack(
                  children: <Widget>[
                    FlutterMap(
                      mapController: _mapController,
                      options: MapOptions(
                        initialCenter: _initialCameraCenter(),
                        initialZoom: vertices.isNotEmpty ? 18 : 17,
                        minZoom: 10,
                        maxZoom: 19,
                        onTap: (_, point) => widget.onAddVertex(point),
                      ),
                      children: <Widget>[
                        TileLayer(
                          urlTemplate:
                              'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                          userAgentPackageName: 'app.sellox.android',
                          tileProvider: _tileProvider,
                        ),
                        if (vertices.length >= 3)
                          PolygonLayer(
                            polygons: <Polygon>[
                              Polygon(
                                points: vertices,
                                color: (hasError
                                        ? SellOxColors.dangerRed
                                        : ext.primary)
                                    .withValues(alpha: 0.24),
                                borderColor: hasError
                                    ? SellOxColors.dangerRed
                                    : ext.primary,
                                borderStrokeWidth: 2.5,
                              ),
                            ],
                          )
                        else if (vertices.length == 2)
                          PolylineLayer(
                            polylines: <Polyline>[
                              Polyline(
                                points: vertices,
                                color: ext.primary,
                                strokeWidth: 2.5,
                              ),
                            ],
                          ),
                        MarkerLayer(
                          markers: <Marker>[
                            Marker(
                              point: widget.center,
                              width: 22,
                              height: 22,
                              child: IgnorePointer(
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF2563EB)
                                        .withValues(alpha: 0.88),
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: Colors.white,
                                      width: 2.5,
                                    ),
                                  ),
                                ),
                              ),
                            ),
                            for (var i = 0; i < vertices.length; i++)
                              Marker(
                                point: vertices[i],
                                width: 28,
                                height: 28,
                                child: DecoratedBox(
                                  decoration: BoxDecoration(
                                    color: hasError
                                        ? SellOxColors.dangerRed
                                        : ext.primary,
                                    shape: BoxShape.circle,
                                    border: Border.all(
                                      color: Colors.white,
                                      width: 2,
                                    ),
                                  ),
                                  child: Center(
                                    child: Text(
                                      '${i + 1}',
                                      style: const TextStyle(
                                        color: Colors.white,
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ],
                    ),
                    Positioned(
                      top: 8,
                      right: 8,
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: <Widget>[
                          Material(
                            color: ext.surfaceElevated.withValues(alpha: 0.94),
                            shape: const CircleBorder(),
                            elevation: 2,
                            child: IconButton(
                              key: const ValueKey<String>(
                                'boundary_drawer_my_location_btn',
                              ),
                              tooltip: s.useGps,
                              visualDensity: VisualDensity.compact,
                              onPressed: _handleMyLocationTap,
                              icon: _isLocating
                                  ? SizedBox(
                                      width: 16,
                                      height: 16,
                                      child: CircularProgressIndicator(
                                        strokeWidth: 2,
                                        color: ext.primary,
                                      ),
                                    )
                                  : Icon(
                                      Icons.my_location_rounded,
                                      size: 18,
                                      color: ext.primary,
                                    ),
                            ),
                          ),
                          const SizedBox(height: 6),
                          Material(
                            color: ext.surfaceElevated.withValues(alpha: 0.94),
                            borderRadius:
                                BorderRadius.circular(SellOxRadius.sm),
                            elevation: 2,
                            child: Column(
                              mainAxisSize: MainAxisSize.min,
                              children: <Widget>[
                                InkWell(
                                  onTap: () => _zoomBy(1),
                                  child: const Padding(
                                    padding: EdgeInsets.all(6),
                                    child: Icon(Icons.add_rounded, size: 18),
                                  ),
                                ),
                                Divider(height: 1, color: ext.borderSubtle),
                                InkWell(
                                  onTap: () => _zoomBy(-1),
                                  child: const Padding(
                                    padding: EdgeInsets.all(6),
                                    child: Icon(Icons.remove_rounded, size: 18),
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: SellOxSpacing.sm),
            Wrap(
              spacing: SellOxSpacing.sm,
              runSpacing: SellOxSpacing.xs,
              crossAxisAlignment: WrapCrossAlignment.center,
              children: <Widget>[
                if (summary.isValid)
                  Chip(
                    avatar: Icon(
                      Icons.square_foot_rounded,
                      size: 16,
                      color: ext.badgeText,
                    ),
                    backgroundColor: ext.primarySoft,
                    label: Text(
                      areaLabel,
                      textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.bodySm.copyWith(
                        color: ext.badgeText,
                        fontWeight: FontWeight.w600,
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                  ),
                TextButton.icon(
                  onPressed: vertices.isNotEmpty ? widget.onUndo : null,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  icon: const Icon(Icons.undo_rounded, size: 18),
                  label: Text(s.undo),
                ),
                TextButton.icon(
                  onPressed: vertices.isNotEmpty ? widget.onClear : null,
                  style: TextButton.styleFrom(
                    minimumSize: const Size(
                      SellOxSpacing.touchMin,
                      SellOxSpacing.touchMin,
                    ),
                  ),
                  icon: const Icon(Icons.delete_outline_rounded, size: 18),
                  label: Text(s.clear),
                ),
              ],
            ),
            if (hasError) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              Text(
                errorText ?? s.boundarySelfIntersectError,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.bodySm.copyWith(
                  color: SellOxColors.dangerRed,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ],
            if (summary.isValid) ...<Widget>[
              const SizedBox(height: SellOxSpacing.xs),
              SizedBox(
                width: double.infinity,
                child: OutlinedButton.icon(
                  onPressed: widget.onApplyArea,
                  style: OutlinedButton.styleFrom(
                    minimumSize: const Size.fromHeight(SellOxSpacing.touchMin),
                  ),
                  icon: const Icon(Icons.check_circle_outline_rounded, size: 18),
                  label: Text(s.applyArea),
                ),
              ),
            ],
            if (vertices.isNotEmpty &&
                precision == LocationPrecision.approximate) ...<Widget>[
              const SizedBox(height: SellOxSpacing.sm),
              Container(
                width: double.infinity,
                padding: const EdgeInsets.all(SellOxSpacing.sm),
                decoration: BoxDecoration(
                  color: SellOxColors.cautionAmberSoftLight,
                  borderRadius: BorderRadius.circular(SellOxRadius.sm),
                ),
                child: Row(
                  children: <Widget>[
                    const Icon(
                      Icons.visibility_off_rounded,
                      size: 16,
                      color: SellOxColors.cautionAmberTextLight,
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                    Expanded(
                      child: Text(
                        s.boundaryApproxWarning,
                        textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                        style: ext.typography.caption.copyWith(
                          color: SellOxColors.cautionAmberTextLight,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}
