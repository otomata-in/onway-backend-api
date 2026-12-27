import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';

/// Branded Sell-Ox clockwise spinning logo loader (`assets/images/sellox_mark.png`).
///
/// Defaults to `size: 80` (half of the `160px` splash logo) for full-screen,
/// section, and bottom-sheet loading states across the app. Pass `size: 160`
/// for the cold-start Splash screen, or `size: 36`–`48` for compact loaders.
class SxLoadingMark extends StatefulWidget {
  const SxLoadingMark({
    super.key,
    this.size = 80,
    this.animate = true,
    this.showGlow = true,
    this.label,
    this.labelStyle,
  });

  static const AssetImage logoAsset = AssetImage('assets/images/sellox_mark.png');

  /// Diameter of the logo mark in logical pixels (`80` default; `160` on splash).
  final double size;

  /// Whether the clockwise spin animation is active (auto-paused when reduced
  /// motion is enabled in OS accessibility settings).
  final bool animate;

  /// Renders a soft breathing brand-purple halo behind the mark.
  final bool showGlow;

  /// Optional short status message displayed below the mark.
  final String? label;

  /// Optional style override for [label].
  final TextStyle? labelStyle;

  /// Computes a strictly increasing (clockwise) rotation angle in radians for
  /// normalized progress `t` in `[0, 1]` with smooth organic speed variation.
  ///
  /// Derivative `d(angle)/dt = 4π * (1 + 0.42*cos(4πt) + 0.27*cos(6πt)) > 0`
  /// everywhere, so it always spins clockwise without ever reversing.
  static double clockwiseAngleFor(double t) {
    final twoPiT = 2.0 * math.pi * t;
    return 2.0 * twoPiT +
        0.42 * math.sin(2.0 * twoPiT) +
        0.18 * math.sin(3.0 * twoPiT);
  }

  @override
  State<SxLoadingMark> createState() => _SxLoadingMarkState();
}

class _SxLoadingMarkState extends State<SxLoadingMark>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 7200),
    );
    if (widget.animate) {
      _controller.repeat();
    }
  }

  @override
  void didUpdateWidget(covariant SxLoadingMark oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.animate && !_controller.isAnimating) {
      _controller.repeat();
    } else if (!widget.animate && _controller.isAnimating) {
      _controller.stop();
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final disableAnimations = MediaQuery.disableAnimationsOf(context);
    final shouldAnimate = widget.animate && !disableAnimations;
    final logoImage = Image(
      image: SxLoadingMark.logoAsset,
      width: widget.size,
      height: widget.size,
      excludeFromSemantics: true,
    );

    final Widget mark;
    if (!shouldAnimate) {
      mark = logoImage;
    } else {
      mark = RepaintBoundary(
        child: AnimatedBuilder(
          animation: _controller,
          child: logoImage,
          builder: (context, logoChild) {
            final t = _controller.value;
            final twoPiT = 2.0 * math.pi * t;
            final angle = SxLoadingMark.clockwiseAngleFor(t);
            final pulse = 1.0 + 0.036 * math.sin(twoPiT * 2.0);
            final glowAlpha =
                0.13 + 0.09 * (0.5 + 0.5 * math.sin(twoPiT * 2.0));
            final glowSize = widget.size * 1.1;

            return Stack(
              alignment: Alignment.center,
              children: <Widget>[
                if (widget.showGlow)
                  Transform.scale(
                    scale: 1.0 + 0.08 * math.sin(twoPiT * 2.0),
                    child: Container(
                      width: glowSize,
                      height: glowSize,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        boxShadow: <BoxShadow>[
                          BoxShadow(
                            color: SellOxColors.brandDeep
                                .withValues(alpha: glowAlpha),
                            blurRadius: widget.size * 0.22,
                            spreadRadius: widget.size * 0.025,
                          ),
                        ],
                      ),
                    ),
                  ),
                Transform.scale(
                  scale: pulse,
                  child: Transform.rotate(
                    angle: angle,
                    child: logoChild,
                  ),
                ),
              ],
            );
          },
        ),
      );
    }

    if (widget.label == null || widget.label!.trim().isEmpty) {
      return Semantics(
        label: 'Loading',
        child: mark,
      );
    }

    return Semantics(
      label: widget.label,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: <Widget>[
          mark,
          const SizedBox(height: 12),
          Text(
            widget.label!,
            textAlign: TextAlign.center,
            style: widget.labelStyle ?? Theme.of(context).textTheme.bodySmall,
          ),
        ],
      ),
    );
  }
}

