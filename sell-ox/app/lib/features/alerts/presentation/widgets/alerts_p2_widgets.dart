import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_typography.dart';

/// Phase 2 `AlertFrequency` helpers adding `WEEKLY` cadence (`P2-APP-08`).
abstract final class AlertFrequencyP2Helper {
  /// Full Phase 2 alert frequency options including [AlertFrequency.weekly].
  static const List<AlertFrequency> phase2AlertFrequencies = <AlertFrequency>[
    AlertFrequency.instant,
    AlertFrequency.daily,
    AlertFrequency.weekly,
    AlertFrequency.off,
  ];

  /// Returns `true` for options introduced in Phase 2 (`WEEKLY`).
  static bool isPhase2Option(AlertFrequency frequency) =>
      frequency == AlertFrequency.weekly;

  /// Localized display label for [frequency].
  static String labelFor(
    AlertFrequency frequency,
    AppLocalizations l,
  ) {
    return switch (frequency) {
      AlertFrequency.instant => l.alertsFrequencyInstant,
      AlertFrequency.daily => l.alertsFrequencyDaily,
      AlertFrequency.weekly => l.alertsFrequencyWeekly,
      AlertFrequency.off => l.alertsFrequencyOff,
      AlertFrequency.unknown => l.alertsFrequencyUnknown,
    };
  }

  /// Localized helper description for [frequency].
  static String descriptionFor(
    AlertFrequency frequency,
    AppLocalizations l,
  ) {
    return switch (frequency) {
      AlertFrequency.instant => l.alertsFrequencyInstantDesc,
      AlertFrequency.daily => l.alertsFrequencyDailyDesc,
      AlertFrequency.weekly => l.alertsFrequencyWeeklyDesc,
      AlertFrequency.off => l.alertsFrequencyOffDesc,
      AlertFrequency.unknown => '',
    };
  }
}

/// Lightweight vector thumbnail preview for polygon-bounded saved searches
/// (`P2-APP-08`).
class PolygonAlertThumbnail extends StatelessWidget {
  const PolygonAlertThumbnail({
    super.key,
    this.vertices = const <Offset>[],
    this.width = 72,
    this.height = 56,
    this.strokeColor,
    this.fillColor,
    this.label,
    this.locale = const Locale('en'),
  });

  /// Polygon ring coordinates (`dx = lng/x`, `dy = lat/y`).
  final List<Offset> vertices;
  final double width;
  final double height;
  final Color? strokeColor;
  final Color? fillColor;
  final String? label;
  final Locale locale;

  /// Convenience factory accepting GeoJSON `[lng, lat]` pairs.
  factory PolygonAlertThumbnail.fromGeoJsonRing(
    List<List<double>> ring, {
    Key? key,
    double width = 72,
    double height = 56,
    Color? strokeColor,
    Color? fillColor,
    String? label,
    Locale locale = const Locale('en'),
  }) {
    final points = <Offset>[
      for (final coord in ring)
        if (coord.length >= 2) Offset(coord[0], coord[1]),
    ];
    return PolygonAlertThumbnail(
      key: key,
      vertices: points,
      width: width,
      height: height,
      strokeColor: strokeColor,
      fillColor: fillColor,
      label: label,
      locale: locale,
    );
  }

  @override
  Widget build(BuildContext context) {
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final bg =
        isDark ? SellOxColors.surfaceMutedDark : SellOxColors.surfaceMutedLight;
    final border =
        isDark ? SellOxColors.borderSubtleDark : SellOxColors.borderSubtleLight;
    final resolvedStroke = strokeColor ??
        (isDark
            ? SellOxColors.locationPuckDark
            : SellOxColors.locationPuckLight);
    final resolvedFill = fillColor ?? resolvedStroke.withValues(alpha: 0.22);
    final l10n = AppLocalizations.of(context);
    final semanticLabel = label ??
        (vertices.length >= 3
            ? l10n.alertsPolygonPreviewSemanticWithCount(vertices.length)
            : l10n.alertsPolygonPreviewSemantic);

    return Semantics(
      image: true,
      label: semanticLabel,
      child: Container(
        width: width,
        height: height,
        decoration: BoxDecoration(
          color: bg,
          borderRadius: BorderRadius.circular(SellOxRadius.sm),
          border: Border.all(color: border),
        ),
        clipBehavior: Clip.antiAlias,
        child: Stack(
          fit: StackFit.expand,
          children: <Widget>[
            CustomPaint(
              painter: _PolygonMiniPainter(
                vertices: vertices,
                strokeColor: resolvedStroke,
                fillColor: resolvedFill,
                gridColor: border.withValues(alpha: 0.55),
              ),
            ),
            if (label != null && label!.trim().isNotEmpty)
              Align(
                alignment: Alignment.bottomCenter,
                child: Container(
                  width: double.infinity,
                  padding: const EdgeInsets.symmetric(
                    horizontal: 4,
                    vertical: 2,
                  ),
                  color: (isDark ? Colors.black : Colors.white)
                      .withValues(alpha: 0.72),
                  child: Text(
                    label!.trim(),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    textAlign: TextAlign.center,
                    style: SellOxTypography.forLocale(
                      locale,
                      inkPrimary: isDark
                          ? SellOxColors.inkPrimaryDark
                          : SellOxColors.inkPrimaryLight,
                      inkSecondary: isDark
                          ? SellOxColors.inkSecondaryDark
                          : SellOxColors.inkSecondaryLight,
                      inkMuted: isDark
                          ? SellOxColors.inkMutedDark
                          : SellOxColors.inkMutedLight,
                    ).badge.copyWith(fontSize: 10),
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _PolygonMiniPainter extends CustomPainter {
  const _PolygonMiniPainter({
    required this.vertices,
    required this.strokeColor,
    required this.fillColor,
    required this.gridColor,
  });

  final List<Offset> vertices;
  final Color strokeColor;
  final Color fillColor;
  final Color gridColor;

  @override
  void paint(Canvas canvas, Size size) {
    final gridPaint = Paint()
      ..color = gridColor
      ..strokeWidth = 0.75;

    for (var i = 1; i < 3; i++) {
      final x = size.width * (i / 3);
      final y = size.height * (i / 3);
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), gridPaint);
      canvas.drawLine(Offset(0, y), Offset(size.width, y), gridPaint);
    }

    final pts = vertices.length >= 3
        ? vertices
        : const <Offset>[
            Offset(0.2, 0.25),
            Offset(0.75, 0.2),
            Offset(0.85, 0.65),
            Offset(0.5, 0.85),
            Offset(0.18, 0.6),
          ];

    var minX = pts.first.dx;
    var maxX = pts.first.dx;
    var minY = pts.first.dy;
    var maxY = pts.first.dy;
    for (final p in pts) {
      minX = math.min(minX, p.dx);
      maxX = math.max(maxX, p.dx);
      minY = math.min(minY, p.dy);
      maxY = math.max(maxY, p.dy);
    }

    final spanX = math.max(maxX - minX, 1e-6);
    final spanY = math.max(maxY - minY, 1e-6);
    const pad = 8.0;
    final drawW = math.max(size.width - pad * 2, 1.0);
    final drawH = math.max(size.height - pad * 2, 1.0);

    final path = Path();
    for (var i = 0; i < pts.length; i++) {
      final nx = (pts[i].dx - minX) / spanX;
      // Invert Y so higher latitude renders towards the top.
      final ny = 1.0 - ((pts[i].dy - minY) / spanY);
      final mapped = Offset(pad + nx * drawW, pad + ny * drawH);
      if (i == 0) {
        path.moveTo(mapped.dx, mapped.dy);
      } else {
        path.lineTo(mapped.dx, mapped.dy);
      }
    }
    path.close();

    canvas.drawPath(
      path,
      Paint()
        ..color = fillColor
        ..style = PaintingStyle.fill,
    );
    canvas.drawPath(
      path,
      Paint()
        ..color = strokeColor
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.8
        ..strokeJoin = StrokeJoin.round,
    );
  }

  @override
  bool shouldRepaint(covariant _PolygonMiniPainter oldDelegate) {
    return oldDelegate.strokeColor != strokeColor ||
        oldDelegate.fillColor != fillColor ||
        oldDelegate.gridColor != gridColor ||
        oldDelegate.vertices != vertices;
  }
}
