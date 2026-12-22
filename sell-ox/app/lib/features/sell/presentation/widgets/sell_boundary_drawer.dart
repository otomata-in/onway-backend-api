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
class SellBoundaryDrawer extends StatelessWidget {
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
  final String? errorText;

  @override
  Widget build(BuildContext context) {
    final isMl = Localizations.localeOf(context).languageCode == 'ml';
    final s = SellStrings.of(isMl);
    final ext = SellOxModeThemeExtension.of(context);
    final hasError = summary.hasIntersection || (errorText != null && errorText!.isNotEmpty);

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
                height: 220,
                child: FlutterMap(
                  options: MapOptions(
                    initialCenter: center,
                    initialZoom: 17,
                    onTap: (_, point) => onAddVertex(point),
                  ),
                  children: <Widget>[
                    TileLayer(
                      urlTemplate: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
                      userAgentPackageName: 'app.sellox.mobile',
                      tileProvider: CachedTileProvider(),
                    ),
                    if (vertices.length >= 3)
                      PolygonLayer(
                        polygons: <Polygon>[
                          Polygon(
                            points: vertices,
                            color: (hasError
                                    ? SellOxColors.dangerRed
                                    : ext.primary)
                                .withValues(alpha: 0.22),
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
                  onPressed: vertices.isNotEmpty ? onUndo : null,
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
                  onPressed: vertices.isNotEmpty ? onClear : null,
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
                  onPressed: onApplyArea,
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
