import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/l10n/locale_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/compare/application/compare_tray_provider.dart';
import 'package:sellox/features/compare/domain/compare_models.dart';
import 'package:sellox/features/compare/presentation/compare_strings.dart';

/// Side-by-side comparison matrix screen (`/compare?ids=...`, `P1-APP-11`).
class CompareScreen extends ConsumerStatefulWidget {
  const CompareScreen({
    super.key,
    this.idsQueryParam,
  });

  final String? idsQueryParam;

  @override
  ConsumerState<CompareScreen> createState() => _CompareScreenState();
}

class _CompareScreenState extends ConsumerState<CompareScreen> {
  final ScrollController _headerScroll = ScrollController();
  final ScrollController _bodyScroll = ScrollController();
  bool _syncing = false;
  List<String>? _localOverrideIds;

  @override
  void initState() {
    super.initState();
    _headerScroll.addListener(() => _syncScroll(_headerScroll, _bodyScroll));
    _bodyScroll.addListener(() => _syncScroll(_bodyScroll, _headerScroll));

    final raw = widget.idsQueryParam;
    if (raw != null && raw.trim().isNotEmpty) {
      _localOverrideIds =
          ref.read(compareTrayProvider.notifier).normalizeDeepLinkIds(raw);
    }
  }

  void _syncScroll(ScrollController source, ScrollController target) {
    if (_syncing || !target.hasClients) return;
    _syncing = true;
    target.jumpTo(source.offset.clamp(0.0, target.position.maxScrollExtent));
    _syncing = false;
  }

  @override
  void dispose() {
    _headerScroll.dispose();
    _bodyScroll.dispose();
    super.dispose();
  }

  List<String> _activeIds(CompareTrayState tray) {
    if (_localOverrideIds != null) {
      return _localOverrideIds!;
    }
    return tray.ids;
  }

  void _removeId(String id) {
    ref.read(compareTrayProvider.notifier).removeById(id);
    if (_localOverrideIds != null) {
      setState(() {
        _localOverrideIds =
            _localOverrideIds!.where((e) => e != id).toList(growable: false);
      });
    }
  }

  void _clearAll() {
    ref.read(compareTrayProvider.notifier).clear();
    if (_localOverrideIds != null) {
      setState(() {
        _localOverrideIds = const <String>[];
      });
    }
  }

  Future<void> _copyAiPrompt(
    CompareMatrixDto matrix,
    CompareStrings s,
  ) async {
    final codes = matrix.columns
        .map((c) => c.publicCode ?? c.id)
        .join(', ');
    final prompt =
        'Compare these Sell-Ox listings ($codes) by fair price, specs, and red flags using compare_listings.';
    await Clipboard.setData(ClipboardData(text: prompt));
    if (!mounted) return;
    ScaffoldMessenger.of(context)
          ..hideCurrentSnackBar()
          ..clearSnackBars()
          ..showSnackBar(
      SnackBar(content: Text(s.promptCopied)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final locale = ref.watch(localeProvider);
    final l = lookupAppLocalizations(locale);
    final s = CompareStrings.of(l);
    final theme = Theme.of(context);
    final modeTheme = theme.extension<SellOxModeThemeExtension>();
    final primary = modeTheme?.primary ?? theme.colorScheme.primary;
    final primarySoft = modeTheme?.primarySoft ?? theme.colorScheme.primaryContainer;
    final typo = SellOxTypography.forLocale(
      locale,
      inkPrimary: theme.colorScheme.onSurface,
      inkSecondary: SellOxColors.inkSecondaryLight,
      inkMuted: SellOxColors.inkMutedLight,
    );

    final tray = ref.watch(compareTrayProvider);
    final ids = _activeIds(tray);
    final diffOnly = ref.watch(compareDiffOnlyProvider);
    final labelWidth = switch (locale.languageCode) {
      'ml' => 128.0,
      _ => 112.0,
    };

    return Scaffold(
      appBar: AppBar(
        title: Text(s.titleWithCount(ids.length)),
        actions: <Widget>[
          if (ids.isNotEmpty)
            TextButton(
              onPressed: _clearAll,
              child: Text(s.clearTray),
            ),
        ],
      ),
      body: ids.length < 2
          ? _EmptyCompareView(
              s: s,
              onBrowse: () => context.go(RoutePaths.browse),
            )
          : ref.watch(compareMatrixProvider(ids.join(','))).when(
                loading: () => const Center(child: SxLoadingMark()),
                error: (_, __) => Center(
                  child: Padding(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Text(s.loadError, style: typo.title, textAlign: TextAlign.center),
                        const SizedBox(height: 12),
                        FilledButton(
                          onPressed: () =>
                              ref.invalidate(compareMatrixProvider(ids.join(','))),
                          child: Text(s.retry),
                        ),
                      ],
                    ),
                  ),
                ),
                data: (matrix) {
                  final rows = _buildRows(
                    matrix: matrix,
                    s: s,
                    locale: locale,
                    diffOnly: diffOnly,
                  );

                  return Column(
                    children: <Widget>[
                      Padding(
                        padding: const EdgeInsets.fromLTRB(16, 8, 16, 4),
                        child: Row(
                          children: <Widget>[
                            Expanded(
                              child: Text(s.diffOnlyLabel, style: typo.bodySm),
                            ),
                            Switch(
                              value: diffOnly,
                              onChanged: (v) =>
                                  ref.read(compareDiffOnlyProvider.notifier).state = v,
                            ),
                          ],
                        ),
                      ),
                      if (matrix.hasCrossMode || tray.hasCrossModeItems)
                        Container(
                          width: double.infinity,
                          margin: const EdgeInsets.fromLTRB(16, 4, 16, 8),
                          padding: const EdgeInsets.all(12),
                          decoration: BoxDecoration(
                            color: SellOxColors.cautionAmberSoftLight,
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            children: <Widget>[
                              const Icon(
                                Icons.warning_amber_rounded,
                                color: SellOxColors.cautionAmber,
                                size: 20,
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(
                                  s.crossModeWarning,
                                  style: typo.bodySm.copyWith(
                                    color: SellOxColors.cautionAmberTextLight,
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      _StickyMatrixHeader(
                        columns: matrix.columns,
                        labelWidth: labelWidth,
                        headerController: _headerScroll,
                        s: s,
                        locale: locale,
                        typo: typo,
                        onRemove: _removeId,
                        onOpenListing: (id) =>
                            context.push(RoutePaths.listingDetail(id)),
                      ),
                      const Divider(height: 1),
                      Expanded(
                        child: SingleChildScrollView(
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: <Widget>[
                              SizedBox(
                                width: labelWidth,
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.stretch,
                                  children: rows
                                      .map(
                                        (row) => Container(
                                          constraints:
                                              const BoxConstraints(minHeight: 52),
                                          padding: const EdgeInsets.symmetric(
                                            horizontal: 10,
                                            vertical: 10,
                                          ),
                                          decoration: BoxDecoration(
                                            color: row.hasDifference
                                                ? primarySoft.withValues(alpha: 0.45)
                                                : null,
                                            border: const Border(
                                              bottom: BorderSide(
                                                color: SellOxColors.borderSubtleLight,
                                              ),
                                              right: BorderSide(
                                                color: SellOxColors.borderSubtleLight,
                                              ),
                                            ),
                                          ),
                                          child: Text(
                                            row.label,
                                            style: typo.bodySm.copyWith(
                                              fontWeight: FontWeight.w600,
                                            ),
                                          ),
                                        ),
                                      )
                                      .toList(growable: false),
                                ),
                              ),
                              Expanded(
                                child: SingleChildScrollView(
                                  controller: _bodyScroll,
                                  scrollDirection: Axis.horizontal,
                                  child: Column(
                                    crossAxisAlignment: CrossAxisAlignment.start,
                                    children: rows
                                        .map(
                                          (row) => Row(
                                            children: matrix.columns
                                                .map((col) {
                                                  final val =
                                                      row.values[col.id] ?? '—';
                                                  final isBest =
                                                      row.bestListingId == col.id;
                                                  return Container(
                                                    width: 140,
                                                    constraints:
                                                        const BoxConstraints(
                                                      minHeight: 52,
                                                    ),
                                                    padding:
                                                        const EdgeInsets.symmetric(
                                                      horizontal: 10,
                                                      vertical: 10,
                                                    ),
                                                    decoration: BoxDecoration(
                                                      color: row.hasDifference
                                                          ? primarySoft.withValues(
                                                              alpha: 0.25,
                                                            )
                                                          : null,
                                                      border: const Border(
                                                        bottom: BorderSide(
                                                          color: SellOxColors
                                                              .borderSubtleLight,
                                                        ),
                                                        right: BorderSide(
                                                          color: SellOxColors
                                                              .borderSubtleLight,
                                                        ),
                                                      ),
                                                    ),
                                                    child: Row(
                                                      children: <Widget>[
                                                        if (isBest) ...<Widget>[
                                                          const Icon(
                                                            Icons.check_circle_rounded,
                                                            size: 16,
                                                            color: SellOxColors
                                                                .greatDeal,
                                                          ),
                                                          const SizedBox(width: 4),
                                                        ],
                                                        Expanded(
                                                          child: Text(
                                                            val,
                                                            style: typo.bodySm
                                                                .copyWith(
                                                              fontWeight: isBest
                                                                  ? FontWeight.w700
                                                                  : FontWeight.w400,
                                                              color: isBest
                                                                  ? SellOxColors
                                                                      .greatDeal
                                                                  : null,
                                                              fontFeatures: const <FontFeature>[
                                                                FontFeature
                                                                    .tabularFigures(),
                                                              ],
                                                            ),
                                                          ),
                                                        ),
                                                      ],
                                                    ),
                                                  );
                                                })
                                                .toList(growable: false),
                                          ),
                                        )
                                        .toList(growable: false),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      SafeArea(
                        top: false,
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: SizedBox(
                            width: double.infinity,
                            child: OutlinedButton.icon(
                              onPressed: () => _copyAiPrompt(matrix, s),
                              style: OutlinedButton.styleFrom(
                                minimumSize: const Size.fromHeight(48),
                                foregroundColor: primary,
                              ),
                              icon: const Icon(Icons.copy_rounded),
                              label: Text(s.copyAiPrompt),
                            ),
                          ),
                        ),
                      ),
                    ],
                  );
                },
              ),
    );
  }

  List<CompareAttributeRow> _buildRows({
    required CompareMatrixDto matrix,
    required CompareStrings s,
    required Locale locale,
    required bool diffOnly,
  }) {
    final rows = <CompareAttributeRow>[
      CompareAttributeRow(
        key: '_price',
        label: s.rowPrice,
        bestListingId: matrix.lowestPriceId,
        values: <String, String?>{
          for (final c in matrix.columns)
            c.id: InrFormatter.formatListingPrice(
              c.priceInr,
              listingType: c.listingType,
              locale: locale,
            ),
        },
      ),
    ];

    if (matrix.columns.any((c) => c.inrPerCent != null && c.inrPerCent! > 0)) {
      rows.add(
        CompareAttributeRow(
          key: '_inrPerCent',
          label: s.rowPricePerCent,
          bestListingId: matrix.bestInrPerCentId,
          values: <String, String?>{
            for (final c in matrix.columns)
              c.id: c.inrPerCent != null
                  ? InrFormatter.formatUnitRate(
                      c.inrPerCent!,
                      unit: 'cent',
                      locale: locale,
                    )
                  : '—',
          },
        ),
      );
    }

    if (matrix.columns.any((c) => c.inrPerSqft != null && c.inrPerSqft! > 0)) {
      rows.add(
        CompareAttributeRow(
          key: '_inrPerSqft',
          label: s.rowPricePerSqft,
          values: <String, String?>{
            for (final c in matrix.columns)
              c.id: c.inrPerSqft != null
                  ? InrFormatter.formatUnitRate(
                      c.inrPerSqft!,
                      unit: 'sqft',
                      locale: locale,
                    )
                  : '—',
          },
        ),
      );
    }

    if (matrix.columns.any((c) => c.inrPerKm != null && c.inrPerKm! > 0)) {
      rows.add(
        CompareAttributeRow(
          key: '_inrPerKm',
          label: s.rowPricePerKm,
          bestListingId: matrix.bestInrPerKmId,
          values: <String, String?>{
            for (final c in matrix.columns)
              c.id: c.inrPerKm != null
                  ? InrFormatter.formatUnitRate(
                      c.inrPerKm!,
                      unit: 'km',
                      locale: locale,
                    )
                  : '—',
          },
        ),
      );
    }

    rows.addAll(<CompareAttributeRow>[
      CompareAttributeRow(
        key: '_distance',
        label: s.rowDistance,
        values: <String, String?>{
          for (final c in matrix.columns)
            c.id: c.distanceMeters != null
                ? InrFormatter.formatDistanceMeters(
                    c.distanceMeters!,
                    locale: locale,
                  )
                : '—',
        },
      ),
      CompareAttributeRow(
        key: '_locality',
        label: s.rowLocality,
        values: <String, String?>{
          for (final c in matrix.columns) c.id: c.localityName ?? '—',
        },
      ),
      CompareAttributeRow(
        key: '_condition',
        label: s.rowCondition,
        values: <String, String?>{
          for (final c in matrix.columns) c.id: c.condition ?? '—',
        },
      ),
      CompareAttributeRow(
        key: '_seller',
        label: s.rowSeller,
        values: <String, String?>{
          for (final c in matrix.columns)
            c.id: c.sellerDisplayName != null
                ? (c.sellerRatingAvg != null
                    ? '${c.sellerDisplayName} (${c.sellerRatingAvg!.toStringAsFixed(1)}★)'
                    : c.sellerDisplayName)
                : '—',
        },
      ),
      ...matrix.attributeRows,
    ]);

    if (!diffOnly) return rows;
    return rows.where((r) => r.hasDifference).toList(growable: false);
  }
}

class _StickyMatrixHeader extends StatelessWidget {
  const _StickyMatrixHeader({
    required this.columns,
    required this.labelWidth,
    required this.headerController,
    required this.s,
    required this.locale,
    required this.typo,
    required this.onRemove,
    required this.onOpenListing,
  });

  final List<CompareListingColumn> columns;
  final double labelWidth;
  final ScrollController headerController;
  final CompareStrings s;
  final Locale locale;
  final SellOxTypography typo;
  final ValueChanged<String> onRemove;
  final ValueChanged<String> onOpenListing;

  @override
  Widget build(BuildContext context) {
    return Row(
      children: <Widget>[
        SizedBox(
          width: labelWidth,
          child: Padding(
            padding: const EdgeInsets.all(10),
            child: Text(s.metricHeader, style: typo.title),
          ),
        ),
        Expanded(
          child: SingleChildScrollView(
            controller: headerController,
            scrollDirection: Axis.horizontal,
            child: Row(
              children: columns.map((col) {
                return InkWell(
                  onTap: () => onOpenListing(col.id),
                  child: Container(
                    width: 140,
                    padding: const EdgeInsets.all(8),
                    decoration: const BoxDecoration(
                      border: Border(
                        left: BorderSide(color: SellOxColors.borderSubtleLight),
                      ),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Row(
                          children: <Widget>[
                            Expanded(
                              child: Text(
                                col.publicCode ?? col.id,
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: typo.caption,
                              ),
                            ),
                            IconButton(
                              constraints: const BoxConstraints(
                                minWidth: 32,
                                minHeight: 32,
                              ),
                              padding: EdgeInsets.zero,
                              iconSize: 18,
                              onPressed: () => onRemove(col.id),
                              icon: const Icon(Icons.close_rounded),
                            ),
                          ],
                        ),
                        Text(
                          col.title,
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                          style: typo.bodySm.copyWith(fontWeight: FontWeight.w600),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          InrFormatter.formatListingPrice(
                            col.priceInr,
                            listingType: col.listingType,
                            locale: locale,
                            compact: true,
                          ),
                          style: typo.title,
                        ),
                        if (col.isSold)
                          Text(
                            s.soldBadge,
                            style: typo.caption.copyWith(
                              color: SellOxColors.dangerRed,
                            ),
                          ),
                      ],
                    ),
                  ),
                );
              }).toList(growable: false),
            ),
          ),
        ),
      ],
    );
  }
}

class _EmptyCompareView extends StatelessWidget {
  const _EmptyCompareView({
    required this.s,
    required this.onBrowse,
  });

  final CompareStrings s;
  final VoidCallback onBrowse;

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: <Widget>[
            const Icon(Icons.compare_arrows_rounded, size: 48),
            const SizedBox(height: 12),
            Text(
              s.emptyTitle,
              textAlign: TextAlign.center,
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 8),
            Text(
              s.emptySubtitle,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            FilledButton(
              onPressed: onBrowse,
              child: Text(s.browseListings),
            ),
          ],
        ),
      ),
    );
  }
}
