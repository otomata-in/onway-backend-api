import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/features/browse/domain/browse_p2_models.dart';
import 'package:sellox/features/browse/presentation/browse_strings.dart';

/// Modal bottom sheet for selecting Browse sort order (`08 §6.4 #5`, `P2-APP-02`).
class SortSelectorSheet extends StatelessWidget {
  const SortSelectorSheet({
    super.key,
    required this.currentSort,
    required this.onSelected,
  });

  final SortOrder currentSort;
  final ValueChanged<SortOrder> onSelected;

  static const List<SortOrder> supportedSorts =
      BrowseSortHelper.supportedSorts;

  static Future<SortOrder?> show(
    BuildContext context, {
    required SortOrder currentSort,
  }) {
    return showModalBottomSheet<SortOrder>(
      context: context,
      useSafeArea: true,
      backgroundColor: Colors.transparent,
      builder: (sheetCtx) => SortSelectorSheet(
        currentSort: currentSort,
        onSelected: (sort) => Navigator.of(sheetCtx).pop(sort),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final strings = BrowseStrings.of(AppLocalizations.of(context));

    return Container(
      decoration: BoxDecoration(
        color: ext.surface,
        borderRadius: const BorderRadius.vertical(
          top: Radius.circular(SellOxRadius.sheet),
        ),
      ),
      child: SafeArea(
        top: false,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: <Widget>[
            const SizedBox(height: SellOxSpacing.sm),
            Center(
              child: Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: ext.borderStrong.withValues(alpha: 0.4),
                  borderRadius: BorderRadius.circular(SellOxRadius.pill),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.all(SellOxSpacing.lg),
              child: Text(
                strings.sort,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.h2,
              ),
            ),
            Divider(height: 1, color: ext.borderSubtle),
            ...supportedSorts.map((order) {
              final selected = order == currentSort;
              return ListTile(
                minVerticalPadding: 14,
                leading: Icon(
                  selected
                      ? Icons.radio_button_checked_rounded
                      : Icons.radio_button_off_rounded,
                  color: selected ? ext.primary : ext.inkSecondary,
                ),
                title: Text(
                  strings.sortLabel(order),
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.body.copyWith(
                    color: selected ? ext.primary : ext.inkPrimary,
                    fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                  ),
                ),
                onTap: () => onSelected(order),
              );
            }),
            const SizedBox(height: SellOxSpacing.sm),
          ],
        ),
      ),
    );
  }
}
