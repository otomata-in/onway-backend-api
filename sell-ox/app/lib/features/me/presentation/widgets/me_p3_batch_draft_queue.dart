import 'package:flutter/material.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';

/// Canonical maximum batch draft cap (`MAX_BATCH_LISTING_DRAFTS = 50`,
/// `packages/contracts/src/dto/p3Modes.ts`, `P3-APP-03`).
const int kMaxBatchListingDrafts = 50;

/// Single dealer batch draft item in the review queue (`P3-APP-03`).
@immutable
class BatchDraftQueueItem {
  const BatchDraftQueueItem({
    required this.clientRefId,
    required this.title,
    required this.categoryKey,
    required this.priceInr,
    this.errorMessage,
  });

  final String clientRefId;
  final String title;
  final String categoryKey;
  final int priceInr;
  final String? errorMessage;

  bool get isValid => errorMessage == null || errorMessage!.trim().isEmpty;
}

/// Validates batch draft queue limits (`1 <= count <= 50`, `P3-APP-03`).
abstract final class BatchDraftCapValidator {
  static bool exceedsCap(int count) => count > kMaxBatchListingDrafts;

  static bool canSubmitCount(int selectedCount, {required int totalQueueCount}) {
    return selectedCount >= 1 &&
        selectedCount <= kMaxBatchListingDrafts &&
        totalQueueCount <= kMaxBatchListingDrafts;
  }
}

/// Dealer batch draft review queue widget enforcing the `<= 50` items cap
/// with bulk select/clear controls (`P3-APP-03`).
class SxDealerBatchDraftQueue extends StatefulWidget {
  const SxDealerBatchDraftQueue({
    super.key,
    required this.items,
    required this.onSubmitSelected,
    this.initialSelectedIds,
    this.locale,
  });

  final List<BatchDraftQueueItem> items;
  final ValueChanged<List<BatchDraftQueueItem>> onSubmitSelected;
  final Set<String>? initialSelectedIds;
  final Locale? locale;

  @override
  State<SxDealerBatchDraftQueue> createState() =>
      _SxDealerBatchDraftQueueState();
}

class _SxDealerBatchDraftQueueState extends State<SxDealerBatchDraftQueue> {
  late Set<String> _selectedIds;

  @override
  void initState() {
    super.initState();
    if (widget.initialSelectedIds != null) {
      _selectedIds = Set<String>.of(widget.initialSelectedIds!);
    } else {
      _selectedIds = widget.items
          .where((item) => item.isValid)
          .take(kMaxBatchListingDrafts)
          .map((item) => item.clientRefId)
          .toSet();
    }
  }

  List<BatchDraftQueueItem> get _validItems =>
      widget.items.where((item) => item.isValid).toList(growable: false);

  bool get _allValidSelected =>
      _validItems.isNotEmpty &&
      _validItems.every((item) => _selectedIds.contains(item.clientRefId));

  void _toggleBulkSelectAll() {
    setState(() {
      if (_allValidSelected) {
        _selectedIds.clear();
      } else {
        _selectedIds = _validItems
            .take(kMaxBatchListingDrafts)
            .map((item) => item.clientRefId)
            .toSet();
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final isDark = Theme.of(context).brightness == Brightness.dark;
    final activeLocale = widget.locale ?? Localizations.localeOf(context);
    final isMl = activeLocale.languageCode == 'ml';
    final type = SxTypography.forLocale(
      activeLocale,
      inkPrimary: ext.inkPrimary,
      inkSecondary: ext.inkSecondary,
      inkMuted: ext.inkMuted,
    );

    final totalCount = widget.items.length;
    final overCap = BatchDraftCapValidator.exceedsCap(totalCount);
    final selectedItems = widget.items
        .where((i) => i.isValid && _selectedIds.contains(i.clientRefId))
        .toList(growable: false);
    final canSubmit = BatchDraftCapValidator.canSubmitCount(
      selectedItems.length,
      totalQueueCount: totalCount,
    );

    return Semantics(
      container: true,
      label: isMl
          ? 'ഡീലർ ബാച്ച് ഡ്രാഫ്റ്റ് ക്യൂ'
          : 'Dealer batch draft review queue',
      child: Container(
        padding: const EdgeInsets.all(SxSpacing.lg),
        decoration: BoxDecoration(
          color: ext.surface,
          borderRadius: BorderRadius.circular(SxRadius.md),
          border: Border.all(color: ext.borderSubtle),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SxSpacing.sm,
              runSpacing: SxSpacing.xs,
              children: <Widget>[
                Row(
                  mainAxisSize: MainAxisSize.min,
                  children: <Widget>[
                    Icon(
                      Icons.playlist_add_check_rounded,
                      size: 22,
                      color: ext.primary,
                    ),
                    const SizedBox(width: SxSpacing.xs),
                    Flexible(
                      child: Text(
                        isMl ? 'ബാച്ച് ഡ്രാഫ്റ്റ് ക്യൂ' : 'Batch draft queue',
                        style: type.title,
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
                Container(
                  key: const ValueKey<String>('batch_draft_cap_badge'),
                  padding: const EdgeInsets.symmetric(
                    horizontal: SxSpacing.sm,
                    vertical: 4,
                  ),
                  decoration: BoxDecoration(
                    color: overCap
                        ? (isDark
                            ? SxColors.dangerRedSoftDark
                            : SxColors.dangerRedSoftLight)
                        : ext.surfaceMuted,
                    borderRadius: BorderRadius.circular(SxRadius.pill),
                  ),
                  child: Text(
                    '$totalCount / $kMaxBatchListingDrafts max',
                    style: type.badge.copyWith(
                      color: overCap
                          ? (isDark
                              ? SxColors.dangerRedTextDark
                              : SxColors.dangerRedTextLight)
                          : ext.inkSecondary,
                    ),
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
            if (overCap) ...<Widget>[
              const SizedBox(height: SxSpacing.sm),
              Container(
                key: const ValueKey<String>('batch_draft_cap_error_banner'),
                padding: const EdgeInsets.all(SxSpacing.md),
                decoration: BoxDecoration(
                  color: isDark
                      ? SxColors.dangerRedSoftDark
                      : SxColors.dangerRedSoftLight,
                  borderRadius: BorderRadius.circular(SxRadius.sm),
                  border: Border.all(
                    color: SxColors.dangerRed.withValues(alpha: 0.55),
                  ),
                ),
                child: Row(
                  children: <Widget>[
                    Icon(
                      Icons.error_outline_rounded,
                      size: 18,
                      color: isDark
                          ? SxColors.dangerRedTextDark
                          : SxColors.dangerRedTextLight,
                    ),
                    const SizedBox(width: SxSpacing.sm),
                    Expanded(
                      child: Text(
                        isMl
                            ? 'ഒരു ബാച്ചിൽ പരമാവധി <= $kMaxBatchListingDrafts ഡ്രാഫ്റ്റുകൾ മാത്രമേ അനുവദിക്കൂ ($totalCount നൽകിയിരിക്കുന്നു).'
                            : 'Batch import is capped at <= $kMaxBatchListingDrafts drafts per submission ($totalCount loaded). Remove ${totalCount - kMaxBatchListingDrafts} to continue.',
                        style: type.bodySm.copyWith(
                          color: isDark
                              ? SxColors.dangerRedTextDark
                              : SxColors.dangerRedTextLight,
                        ),
                        textHeightBehavior: SxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
              ),
            ],
            const SizedBox(height: SxSpacing.sm),
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              crossAxisAlignment: WrapCrossAlignment.center,
              spacing: SxSpacing.sm,
              children: <Widget>[
                Text(
                  isMl
                      ? '${selectedItems.length} എണ്ണം തിരഞ്ഞെടുത്തു'
                      : '${selectedItems.length} selected',
                  style: type.bodySm,
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
                TextButton.icon(
                  key: const ValueKey<String>('batch_draft_bulk_toggle_button'),
                  onPressed: _validItems.isEmpty ? null : _toggleBulkSelectAll,
                  style: TextButton.styleFrom(
                    minimumSize:
                        const Size(SxSpacing.touchMin, SxSpacing.touchMin),
                  ),
                  icon: Icon(
                    _allValidSelected
                        ? Icons.deselect_rounded
                        : Icons.select_all_rounded,
                    size: 18,
                  ),
                  label: Text(
                    _allValidSelected
                        ? (isMl ? 'എല്ലാം ഒഴിവാക്കുക' : 'Clear selection')
                        : (isMl ? 'എല്ലാം തിരഞ്ഞെടുക്കുക' : 'Select all valid'),
                    textHeightBehavior: SxTypography.safeTextHeightBehavior,
                  ),
                ),
              ],
            ),
            const SizedBox(height: SxSpacing.xs),
            for (final item in widget.items.take(8)) ...<Widget>[
              CheckboxListTile(
                key: ValueKey<String>('batch_draft_row_${item.clientRefId}'),
                contentPadding: EdgeInsets.zero,
                controlAffinity: ListTileControlAffinity.leading,
                value: item.isValid && _selectedIds.contains(item.clientRefId),
                onChanged: item.isValid
                    ? (checked) {
                        setState(() {
                          if (checked == true) {
                            _selectedIds.add(item.clientRefId);
                          } else {
                            _selectedIds.remove(item.clientRefId);
                          }
                        });
                      }
                    : null,
                title: Text(
                  item.title,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: type.body,
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
                subtitle: Text(
                  item.isValid
                      ? '${item.categoryKey} • ${InrFormatter.formatExact(item.priceInr, locale: activeLocale)}'
                      : item.errorMessage!,
                  style: item.isValid
                      ? type.caption
                      : type.caption.copyWith(
                          color: isDark
                              ? SxColors.dangerRedTextDark
                              : SxColors.dangerRedTextLight,
                        ),
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            ],
            if (widget.items.length > 8)
              Padding(
                padding: const EdgeInsets.only(bottom: SxSpacing.sm),
                child: Text(
                  isMl
                      ? '+${widget.items.length - 8} ഡ്രാഫ്റ്റുകൾ കൂടി ക്യൂവിലുണ്ട്'
                      : '+${widget.items.length - 8} more drafts in queue',
                  style: type.caption,
                  textHeightBehavior: SxTypography.safeTextHeightBehavior,
                ),
              ),
            const SizedBox(height: SxSpacing.sm),
            FilledButton(
              key: const ValueKey<String>('batch_draft_submit_button'),
              onPressed:
                  canSubmit ? () => widget.onSubmitSelected(selectedItems) : null,
              style: FilledButton.styleFrom(
                backgroundColor: ext.ctaBg,
                foregroundColor: ext.onPrimary,
                minimumSize: const Size(double.infinity, SxSpacing.touchMin),
              ),
              child: Text(
                isMl
                    ? 'ഡ്രാഫ്റ്റുകൾ സൃഷ്ടിക്കുക (${selectedItems.length})'
                    : 'Create ${selectedItems.length} drafts',
                textHeightBehavior: SxTypography.safeTextHeightBehavior,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
