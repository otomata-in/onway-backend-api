import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';

/// Square listing photo for Deals rows, with an icon when there is no photo, it
/// is still loading, or it cannot be loaded.
class DealListingThumb extends StatelessWidget {
  const DealListingThumb({
    super.key,
    required this.url,
    required this.size,
    this.radius = 8,
  });

  final String? url;
  final double size;
  final double radius;

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final placeholder = ColoredBox(
      color: ext.primarySoft,
      child: Icon(Icons.image_outlined, color: ext.badgeText),
    );
    return ClipRRect(
      borderRadius: BorderRadius.circular(radius),
      child: SizedBox.square(
        dimension: size,
        child: url == null
            ? placeholder
            : Image.network(
                url!,
                fit: BoxFit.cover,
                excludeFromSemantics: true,
                frameBuilder: (_, child, frame, __) =>
                    frame == null ? placeholder : child,
                errorBuilder: (_, __, ___) => placeholder,
              ),
      ),
    );
  }
}
