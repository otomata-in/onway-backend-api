import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// BlurHash-tinted placeholder and cached network image wrapper (`06 §6`, `07 §10.3`).
///
/// Enforces bounded memory cache widths (`320` in [lowDataMode], `720` default)
/// and renders a crisp deterministic tinted gradient derived from [blurHash]
/// without requiring an external BlurHash decoding package.
class SxBlurHashImage extends StatelessWidget {
  const SxBlurHashImage({
    super.key,
    this.imageUrl,
    this.blurHash,
    this.width,
    this.height,
    this.fit = BoxFit.cover,
    this.borderRadius,
    this.lowDataMode = false,
    this.memCacheWidth,
    this.memCacheHeight,
    this.fadeInDuration = const Duration(milliseconds: 180),
    this.fallbackIcon = Icons.image_outlined,
    this.semanticLabel,
  });

  /// Canonical low-data decode width hint (`07 §10.3`).
  static const int lowDataCacheWidth = 320;

  /// Default card decode width hint (`07 §10.3`).
  static const int defaultCardCacheWidth = 720;

  final String? imageUrl;
  final String? blurHash;
  final double? width;
  final double? height;
  final BoxFit fit;
  final BorderRadiusGeometry? borderRadius;
  final bool lowDataMode;
  final int? memCacheWidth;
  final int? memCacheHeight;
  final Duration fadeInDuration;
  final IconData fallbackIcon;
  final String? semanticLabel;

  /// Effective decode width passed to [CachedNetworkImage].
  int get effectiveMemCacheWidth =>
      lowDataMode ? lowDataCacheWidth : (memCacheWidth ?? defaultCardCacheWidth);

  /// Derives a deterministic 3-stop gradient palette from [hash] or theme muted surface.
  static List<Color> gradientColorsForHash(
    String? hash, {
    required Brightness brightness,
    required Color fallbackBase,
  }) {
    final normalized = hash?.trim() ?? '';
    if (normalized.isEmpty) {
      final isDark = brightness == Brightness.dark;
      final end = isDark
          ? Color.lerp(fallbackBase, Colors.white, 0.08)!
          : Color.lerp(fallbackBase, Colors.black, 0.06)!;
      return <Color>[fallbackBase, end, fallbackBase];
    }

    var seed = 0x811C9DC5;
    for (var i = 0; i < normalized.length; i++) {
      seed ^= normalized.codeUnitAt(i);
      seed = (seed * 0x01000193) & 0x7FFFFFFF;
    }

    final isDark = brightness == Brightness.dark;
    final baseHue = (seed % 360).toDouble();
    final hue2 = (baseHue + 28 + ((seed >> 8) % 32)) % 360.0;
    final hue3 = (baseHue + 330 - ((seed >> 16) % 24)) % 360.0;

    final sat = isDark ? 0.28 : 0.30;
    final litA = isDark ? 0.22 : 0.84;
    final litB = isDark ? 0.16 : 0.78;
    final litC = isDark ? 0.26 : 0.89;

    return <Color>[
      HSLColor.fromAHSL(1, baseHue, sat, litA).toColor(),
      HSLColor.fromAHSL(1, hue2, sat * 0.9, litB).toColor(),
      HSLColor.fromAHSL(1, hue3, sat * 0.8, litC).toColor(),
    ];
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final brightness = Theme.of(context).brightness;
    final disableAnimations = MediaQuery.disableAnimationsOf(context);
    final trimmedUrl = imageUrl?.trim() ?? '';

    Widget buildPlaceholder() {
      final colors = gradientColorsForHash(
        blurHash,
        brightness: brightness,
        fallbackBase: ext.surfaceMuted,
      );
      return DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: colors,
          ),
        ),
        child: SizedBox(
          width: width,
          height: height,
        ),
      );
    }

    Widget buildErrorFallback() {
      final colors = gradientColorsForHash(
        blurHash,
        brightness: brightness,
        fallbackBase: ext.surfaceMuted,
      );
      return DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: colors,
          ),
        ),
        child: SizedBox(
          width: width,
          height: height,
          child: Center(
            child: Icon(
              fallbackIcon,
              color: ext.inkMuted,
              size: 28,
            ),
          ),
        ),
      );
    }

    Widget content;
    if (trimmedUrl.isEmpty) {
      content = buildErrorFallback();
    } else {
      content = CachedNetworkImage(
        imageUrl: trimmedUrl,
        width: width,
        height: height,
        fit: fit,
        memCacheWidth: effectiveMemCacheWidth,
        memCacheHeight: memCacheHeight,
        fadeInDuration: disableAnimations ? Duration.zero : fadeInDuration,
        fadeOutDuration: Duration.zero,
        placeholder: (_, __) => buildPlaceholder(),
        errorWidget: (_, __, ___) => buildErrorFallback(),
      );
    }

    if (borderRadius != null) {
      content = ClipRRect(
        borderRadius: borderRadius!,
        child: content,
      );
    }

    if (semanticLabel != null && semanticLabel!.isNotEmpty) {
      return Semantics(
        image: true,
        label: semanticLabel,
        child: content,
      );
    }

    return content;
  }
}
