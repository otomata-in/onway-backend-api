import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/ai/byo_ai_gate.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/mode/category_schema_provider.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/widgets/mode_top_bar.dart';
import 'package:sellox/core/widgets/sx_facet_filter_sheet.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/core/widgets/sx_toast.dart';
import 'package:sellox/features/browse/application/browse_controller.dart';
import 'package:sellox/features/browse/application/saved_suggestions_provider.dart';
import 'package:sellox/features/browse/domain/attribute_chip_label.dart';
import 'package:sellox/features/browse/domain/browse_models.dart';
import 'package:sellox/features/browse/domain/browse_p2_models.dart';
import 'package:sellox/features/browse/presentation/browse_strings.dart';
import 'package:sellox/features/browse/presentation/widgets/p2_discovery_rails.dart';
import 'package:sellox/features/browse/presentation/widgets/sort_selector_sheet.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';
import 'package:sellox/features/explore/presentation/widgets/sx_radius_selector_sheet.dart';

/// Browse Catalog & Schema Facet Filters screen (`/browse`, `P1-APP-09`, `08 §6`).
class BrowseFeedScreen extends ConsumerStatefulWidget {
  const BrowseFeedScreen({super.key});

  @override
  ConsumerState<BrowseFeedScreen> createState() => _BrowseFeedScreenState();
}

class _BrowseFeedScreenState extends ConsumerState<BrowseFeedScreen> {
  final ScrollController _scrollController = ScrollController();

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) {
        unawaited(_bootstrapBrowse());
      }
    });
  }

  Future<void> _bootstrapBrowse() async {
    final filter = ref.read(discoveryFilterProvider);
    final locService = ref.read(locationServiceProvider);
    if (locService.lastGpsResolution == null &&
        filter.center == kTechnoparkDefaultCenter) {
      final fix = await locService.acquireCurrentFix(
        requestPermissionIfDenied: true,
      );
      if (!mounted) return;
      if (fix.source != LocationFixSource.technoparkDefault) {
        ref.read(discoveryFilterProvider.notifier).setCenter(
              fix.position,
              localityName: fix.localityLabel,
            );
      }
    }
    if (mounted) {
      await ref.read(browseFeedControllerProvider.notifier).refresh();
    }
  }

  @override
  void dispose() {
    _scrollController
      ..removeListener(_onScroll)
      ..dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) {
      return;
    }
    final position = _scrollController.position;
    if (position.maxScrollExtent <= 0) {
      return;
    }
    if (position.pixels >= position.maxScrollExtent * 0.8) {
      unawaited(ref.read(browseFeedControllerProvider.notifier).loadMore());
    }
  }

  Future<void> _openAreaSheet(DiscoveryFilterState filter) async {
    final selection = await SxRadiusSelectorSheet.showArea(
      context,
      initialRadiusKm: filter.radiusKm,
      initialScope: filter.geoScope,
      initialStateName: filter.selectedState,
    );
    if (selection == null || !mounted) return;
    final notifier = ref.read(discoveryFilterProvider.notifier);
    switch (selection.scope) {
      case GeoScope.viewport:
        notifier.clearDistanceFilter();
      case GeoScope.radius:
        notifier.setRadiusKm(selection.radiusKm);
      case GeoScope.state:
        notifier.setStateScope(selection.stateName ?? 'Kerala');
      case GeoScope.allIndia:
        notifier.setAllIndiaScope();
    }
  }

  Future<void> _openFacetSheet(DiscoveryFilterState filter) async {
    final categoryKey = filter.categoryKey;
    final strings = BrowseStrings.of(AppLocalizations.of(context));
    if (categoryKey == null || categoryKey.isEmpty) {
      await _openGeneralFiltersSheet(filter);
      return;
    }

    try {
      final schema = await ref.read(categorySchemaProvider(categoryKey).future);
      if (!mounted) {
        return;
      }
      final schemaDto = CategorySchemaDto.fromJson(
        Map<String, dynamic>.from(schema.rawJson),
      );
      final updated = await SxFacetFilterSheet.show(
        context,
        schema: schemaDto,
        initialFilters: filter.attributes,
        countFor: ref
            .read(browseFeedControllerProvider.notifier)
            .countForAttributes,
      );
      if (updated != null && mounted) {
        ref.read(discoveryFilterProvider.notifier).setAttributes(updated);
      }
    } on Object {
      if (!mounted) {
        return;
      }
      SxToast.show(context, strings.errorLoading);
    }
  }

  Future<void> _openGeneralFiltersSheet(DiscoveryFilterState filter) async {
    final catalog = ref.read(modeConfigProvider);
    final subCategories = catalog.categoriesForMode(filter.mode.wireKey);
    final locale = Localizations.localeOf(context);
    final strings = BrowseStrings.of(AppLocalizations.of(context));
    final selectedType = filter.listingType;
    final selectedConditions = Set<ItemCondition>.of(filter.conditions);

    final pickedCategory = await showModalBottomSheet<String?>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      showDragHandle: true,
      builder: (sheetCtx) {
        final ext = SellOxModeThemeExtension.of(sheetCtx);
        var draftType = selectedType;
        final draftConds = Set<ItemCondition>.of(selectedConditions);

        return StatefulBuilder(
          builder: (ctx, setSheetState) {
            return SafeArea(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(
                  SellOxSpacing.lg,
                  0,
                  SellOxSpacing.lg,
                  SellOxSpacing.lg,
                ),
                child: SingleChildScrollView(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: <Widget>[
                      Row(
                        children: <Widget>[
                          Expanded(
                            child: Text(
                              strings.filters,
                              style: ext.typography.h2,
                            ),
                          ),
                          TextButton(
                            onPressed: () {
                              ref
                                  .read(discoveryFilterProvider.notifier)
                                  .clearFacets();
                              Navigator.of(sheetCtx).pop();
                            },
                            child: Text(strings.reset),
                          ),
                        ],
                      ),
                      const SizedBox(height: SellOxSpacing.sm),
                      ListTile(
                        contentPadding: EdgeInsets.zero,
                        leading: const Icon(Icons.radar_rounded),
                        title: Text(
                          strings.distanceAndArea,
                        ),
                        subtitle: Text(
                          switch (filter.geoScope) {
                            GeoScope.viewport => strings.offAnyArea,
                            GeoScope.allIndia => strings.allIndiaLabel,
                            GeoScope.state => filter.selectedState ?? 'State',
                            GeoScope.radius => '${filter.radiusKm} km',
                          },
                        ),
                        trailing: const Icon(Icons.chevron_right_rounded),
                        onTap: () {
                          Navigator.of(sheetCtx).pop();
                          unawaited(_openAreaSheet(filter));
                        },
                      ),
                      const Divider(),
                      Text(
                        strings.listingType,
                        style: ext.typography.title,
                      ),
                      const SizedBox(height: SellOxSpacing.xs),
                      Wrap(
                        spacing: SellOxSpacing.xs,
                        children: <ListingType?>[
                          null,
                          ListingType.sale,
                          ListingType.rent,
                          ListingType.giveaway,
                        ].map((lt) {
                          final label = switch (lt) {
                            null => strings.allCategories,
                            ListingType.sale => strings.listingTypeSale,
                            ListingType.rent => strings.listingTypeRent,
                            ListingType.giveaway => strings.listingTypeFree,
                            ListingType.unknown => 'All',
                          };
                          return ChoiceChip(
                            label: Text(label),
                            selected: draftType == lt,
                            onSelected: (_) => setSheetState(() {
                              draftType = lt;
                            }),
                          );
                        }).toList(growable: false),
                      ),
                      const SizedBox(height: SellOxSpacing.md),
                      Text(
                        strings.condition,
                        style: ext.typography.title,
                      ),
                      const SizedBox(height: SellOxSpacing.xs),
                      Wrap(
                        spacing: SellOxSpacing.xs,
                        children: <ItemCondition>[
                          ItemCondition.newItem,
                          ItemCondition.likeNew,
                          ItemCondition.good,
                          ItemCondition.fair,
                          ItemCondition.forParts,
                        ].map((cond) {
                          final selected = draftConds.contains(cond);
                          return FilterChip(
                            label: Text(
                              cond.wireValue.replaceAll('_', ' '),
                            ),
                            selected: selected,
                            onSelected: (val) => setSheetState(() {
                              if (val) {
                                draftConds.add(cond);
                              } else {
                                draftConds.remove(cond);
                              }
                            }),
                          );
                        }).toList(growable: false),
                      ),
                      if (filter.mode == SellOxModeKey.all) ...<Widget>[
                        const SizedBox(height: SellOxSpacing.md),
                        Text(
                          strings.browseByCategory,
                          style: ext.typography.title,
                        ),
                        const SizedBox(height: SellOxSpacing.xs),
                        Wrap(
                          spacing: SellOxSpacing.xs,
                          runSpacing: SellOxSpacing.xs,
                          children: catalog.enabledModes
                              .where((m) => m.key != SellOxModeKey.all.wireKey)
                              .map((mode) {
                            final modeEnum = SellOxModeKey.fromWire(mode.key);
                            return ActionChip(
                              key: ValueKey<String>('filter_mode_${mode.key}'),
                              label: Text(mode.localizedName(locale)),
                              onPressed: () {
                                ref
                                    .read(discoveryFilterProvider.notifier)
                                    .setListingType(draftType);
                                ref
                                    .read(discoveryFilterProvider.notifier)
                                    .setConditions(draftConds.toList());
                                unawaited(
                                  ref
                                      .read(activeModeProvider.notifier)
                                      .selectMode(modeEnum),
                                );
                                Navigator.of(sheetCtx).pop();
                              },
                            );
                          }).toList(growable: false),
                        ),
                      ] else if (subCategories.isNotEmpty) ...<Widget>[
                        const SizedBox(height: SellOxSpacing.md),
                        Text(
                          strings.pickSubCategoryHint,
                          style: ext.typography.title,
                        ),
                        const SizedBox(height: SellOxSpacing.xs),
                        Wrap(
                          spacing: SellOxSpacing.xs,
                          runSpacing: SellOxSpacing.xs,
                          children: subCategories.map((cat) {
                            return ActionChip(
                              key: ValueKey<String>('filter_cat_${cat.key}'),
                              label: Text(cat.localizedName(locale)),
                              onPressed: () {
                                ref
                                    .read(discoveryFilterProvider.notifier)
                                    .setListingType(draftType);
                                ref
                                    .read(discoveryFilterProvider.notifier)
                                    .setConditions(draftConds.toList());
                                ref
                                    .read(discoveryFilterProvider.notifier)
                                    .setCategory(cat.key);
                                Navigator.of(sheetCtx).pop(cat.key);
                              },
                            );
                          }).toList(growable: false),
                        ),
                      ],
                      const SizedBox(height: SellOxSpacing.lg),
                      FilledButton(
                        key: const ValueKey<String>('browse_general_filter_apply'),
                        onPressed: () {
                          ref
                              .read(discoveryFilterProvider.notifier)
                              .setListingType(draftType);
                          ref
                              .read(discoveryFilterProvider.notifier)
                              .setConditions(draftConds.toList());
                          Navigator.of(sheetCtx).pop();
                        },
                        style: FilledButton.styleFrom(
                          minimumSize: const Size.fromHeight(
                            SellOxSpacing.touchMin,
                          ),
                        ),
                        child: Text(strings.applyFilters),
                      ),
                    ],
                  ),
                ),
              ),
            );
          },
        );
      },
    );

    if (pickedCategory != null && pickedCategory.isNotEmpty && mounted) {
      await _openFacetSheet(ref.read(discoveryFilterProvider));
    }
  }

  Future<void> _openSortSheet(DiscoveryFilterState filter) async {
    final selected = await SortSelectorSheet.show(
      context,
      currentSort: filter.sort,
    );
    if (selected != null && mounted) {
      ref.read(browseFeedControllerProvider.notifier).setSort(selected);
    }
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final locale = Localizations.localeOf(context);
    final strings = BrowseStrings.of(AppLocalizations.of(context));

    final filter = ref.watch(discoveryFilterProvider);
    final feed = ref.watch(browseFeedControllerProvider);
    final catalog = ref.watch(modeConfigProvider);
    final isAllMode = filter.mode == SellOxModeKey.all;
    final topLevelModes = catalog.enabledModes
        .where((m) => m.key != SellOxModeKey.all.wireKey)
        .toList(growable: false);
    final subCategories = isAllMode
        ? const <CategorySummary>[]
        : catalog.categoriesForMode(filter.mode.wireKey);

    final activeChips = _buildActiveChips(filter, catalog, locale);

    return Scaffold(
      backgroundColor: ext.canvas,
      body: Column(
        children: <Widget>[
          if (feed.isOfflineCache)
            SxOfflineBanner(
              isOffline: true,
              customMessage: strings.offlineBanner,
              onRetry: () => unawaited(
                ref.read(browseFeedControllerProvider.notifier).refresh(),
              ),
            ),
          ModeTopBar(
            isFloatingOverlay: false,
            onSearchTap: () => context.push(RoutePaths.search),
            onAssistantTap: () async {
              final ok = await ByoAiGate.ensureConfigured(
                context,
                ref,
                featureName: 'Ask AI',
              );
              if (ok && context.mounted) {
                await context.push(RoutePaths.assistant);
              }
            },
            onNotificationsTap: () => context.push(RoutePaths.notifications),
          ),
          // Generalized category rail in All Items mode, sub-category rail in specific modes
          if (isAllMode ? topLevelModes.isNotEmpty : subCategories.isNotEmpty)
            SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.md,
                vertical: SellOxSpacing.xs,
              ),
              child: Row(
                children: <Widget>[
                  Padding(
                    padding: const EdgeInsetsDirectional.only(end: SellOxSpacing.xs),
                    child: ChoiceChip(
                      label: Text(
                        strings.allCategories,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                      selected: isAllMode || filter.categoryKey == null,
                      selectedColor: ext.primarySoft,
                      materialTapTargetSize: MaterialTapTargetSize.padded,
                      onSelected: (_) => ref
                          .read(discoveryFilterProvider.notifier)
                          .setCategory(null),
                    ),
                  ),
                  if (isAllMode)
                    ...topLevelModes.map((mode) {
                      final modeEnum = SellOxModeKey.fromWire(mode.key);
                      return Padding(
                        padding: const EdgeInsetsDirectional.only(end: SellOxSpacing.xs),
                        child: ChoiceChip(
                          label: Text(
                            mode.localizedName(locale),
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          selected: false,
                          selectedColor: ext.primarySoft,
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onSelected: (_) => unawaited(
                            ref
                                .read(activeModeProvider.notifier)
                                .selectMode(modeEnum),
                          ),
                        ),
                      );
                    })
                  else
                    ...subCategories.map((cat) {
                      final selected = filter.categoryKey == cat.key;
                      return Padding(
                        padding: const EdgeInsetsDirectional.only(end: SellOxSpacing.xs),
                        child: ChoiceChip(
                          label: Text(
                            cat.localizedName(locale),
                            textHeightBehavior:
                                SellOxTypography.safeTextHeightBehavior,
                          ),
                          selected: selected,
                          selectedColor: ext.primarySoft,
                          materialTapTargetSize: MaterialTapTargetSize.padded,
                          onSelected: (_) => ref
                              .read(discoveryFilterProvider.notifier)
                              .setCategory(selected ? null : cat.key),
                        ),
                      );
                    }),
                ],
              ),
            ),
          // Control bar: Filters | Sort | Map | Grid/List toggle
          Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.xs,
            ),
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: Row(
                children: <Widget>[
                  ActionChip(
                    key: const ValueKey<String>('browse_filters_button'),
                    avatar: const Icon(Icons.tune_rounded, size: 16),
                    label: Text(
                      filter.activeFilterCount > 0
                          ? '${strings.filters} (${filter.activeFilterCount})'
                          : strings.filters,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onPressed: () => _openFacetSheet(filter),
                  ),
                  const SizedBox(width: SellOxSpacing.xs),
                  ActionChip(
                    key: const ValueKey<String>('browse_area_button'),
                    avatar: Icon(
                      filter.geoScope == GeoScope.allIndia
                          ? Icons.public_rounded
                          : Icons.radar_rounded,
                      size: 16,
                    ),
                    label: Text(
                      switch (filter.geoScope) {
                        GeoScope.viewport => strings.distance,
                        GeoScope.allIndia => strings.allIndiaLabel,
                        GeoScope.state => filter.selectedState ?? 'State',
                        GeoScope.radius => '${filter.radiusKm} km',
                      },
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onPressed: () => _openAreaSheet(filter),
                  ),
                  const SizedBox(width: SellOxSpacing.xs),
                  ActionChip(
                    key: const ValueKey<String>('browse_sort_button'),
                    avatar: const Icon(Icons.sort_rounded, size: 16),
                    label: Text(
                      strings.sortLabel(filter.sort),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onPressed: () => _openSortSheet(filter),
                  ),
                  const SizedBox(width: SellOxSpacing.xs),
                  ActionChip(
                    key: const ValueKey<String>('browse_map_button'),
                    avatar: const Icon(Icons.map_outlined, size: 16),
                    label: Text(
                      strings.mapView,
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onPressed: () => context.go(RoutePaths.explore),
                  ),
                  const SizedBox(width: SellOxSpacing.xs),
                  IconButton(
                    key: const ValueKey<String>('browse_layout_toggle'),
                    tooltip: feed.layoutMode == BrowseLayoutMode.grid
                        ? strings.listTooltip
                        : strings.gridTooltip,
                    constraints: const BoxConstraints(
                      minWidth: SellOxSpacing.touchMin,
                      minHeight: SellOxSpacing.touchMin,
                    ),
                    icon: Icon(
                      feed.layoutMode == BrowseLayoutMode.grid
                          ? Icons.view_list_rounded
                          : Icons.grid_view_rounded,
                    ),
                    onPressed: () => unawaited(
                      ref
                          .read(browseFeedControllerProvider.notifier)
                          .toggleLayout(),
                    ),
                  ),
                ],
              ),
            ),
          ),
          // Removable active filter chips
          if (activeChips.isNotEmpty || feed.totalApprox != null)
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: SellOxSpacing.md),
              child: Row(
                children: <Widget>[
                  if (feed.totalApprox != null) ...<Widget>[
                    Text(
                      strings.resultsCount(feed.totalApprox!),
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                      style: ext.typography.caption.copyWith(
                        fontFeatures: const <FontFeature>[
                          FontFeature.tabularFigures(),
                        ],
                      ),
                    ),
                    const SizedBox(width: SellOxSpacing.sm),
                  ],
                  Expanded(
                    child: SingleChildScrollView(
                      scrollDirection: Axis.horizontal,
                      child: Row(
                        children: <Widget>[
                          ...activeChips.map(
                            (chip) => Padding(
                              padding: const EdgeInsets.only(
                                right: SellOxSpacing.xs,
                              ),
                              child: InputChip(
                                label: Text(
                                  chip.label,
                                  textHeightBehavior:
                                      SellOxTypography.safeTextHeightBehavior,
                                ),
                                onDeleted: chip.onRemove,
                                materialTapTargetSize:
                                    MaterialTapTargetSize.padded,
                              ),
                            ),
                          ),
                          if (activeChips.isNotEmpty)
                            TextButton(
                              onPressed: () => ref
                                  .read(discoveryFilterProvider.notifier)
                                  .clearFacets(),
                              child: Text(strings.resetAll),
                            ),
                        ],
                      ),
                    ),
                  ),
                ],
              ),
            ),
          Divider(height: 1, color: ext.borderSubtle),
          // Feed content
          Expanded(
            child: RefreshIndicator(
              onRefresh: () {
                ref.invalidate(browseSavedListingsProvider);
                return ref
                    .read(browseFeedControllerProvider.notifier)
                    .refresh();
              },
              child: _buildFeedBody(context, ext, locale, strings, filter, feed),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildFeedBody(
    BuildContext context,
    SellOxModeThemeExtension ext,
    Locale locale,
    BrowseStrings strings,
    DiscoveryFilterState filter,
    BrowseFeedState feed,
  ) {
    if (feed.isLoading && feed.items.isEmpty) {
      return const Center(child: SxLoadingMark());
    }

    if (feed.errorMessage != null && feed.items.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(SellOxSpacing.xxl),
        children: <Widget>[
          Icon(Icons.error_outline_rounded, size: 40, color: ext.inkSecondary),
          const SizedBox(height: SellOxSpacing.md),
          Text(
            strings.errorLoading,
            textAlign: TextAlign.center,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.h2,
          ),
          const SizedBox(height: SellOxSpacing.md),
          Center(
            child: FilledButton(
              onPressed: () => unawaited(
                ref.read(browseFeedControllerProvider.notifier).refresh(),
              ),
              child: Text(strings.retry),
            ),
          ),
        ],
      );
    }

    if (feed.items.isEmpty) {
      return ListView(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.all(SellOxSpacing.xxl),
        children: <Widget>[
          Icon(Icons.search_off_rounded, size: 48, color: ext.inkSecondary),
          const SizedBox(height: SellOxSpacing.md),
          Text(
            strings.emptyTitle,
            textAlign: TextAlign.center,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.h2,
          ),
          const SizedBox(height: SellOxSpacing.xs),
          Text(
            switch (filter.geoScope) {
              GeoScope.viewport =>
                strings.emptySubtitleForArea(strings.allIndiaLabel),
              GeoScope.allIndia =>
                strings.emptySubtitleForArea(strings.allIndiaLabel),
              GeoScope.state => strings.emptySubtitleForArea(
                  filter.selectedState ?? 'State',
                ),
              GeoScope.radius => strings.emptySubtitle(filter.radiusKm),
            },
            textAlign: TextAlign.center,
            textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
            style: ext.typography.body.copyWith(color: ext.inkSecondary),
          ),
          const SizedBox(height: SellOxSpacing.lg),
          Wrap(
            alignment: WrapAlignment.center,
            spacing: SellOxSpacing.sm,
            runSpacing: SellOxSpacing.sm,
            children: <Widget>[
              FilledButton(
                key: const ValueKey<String>('browse_widen_radius_button'),
                onPressed: () =>
                    ref.read(browseFeedControllerProvider.notifier).widenRadius(),
                style: FilledButton.styleFrom(
                  minimumSize: const Size(
                    SellOxSpacing.touchMin,
                    SellOxSpacing.touchMin,
                  ),
                ),
                child: Text(strings.widenRadius),
              ),
              OutlinedButton(
                key: const ValueKey<String>('browse_clear_filters_button'),
                onPressed: () => ref
                    .read(browseFeedControllerProvider.notifier)
                    .clearFilters(),
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size(
                    SellOxSpacing.touchMin,
                    SellOxSpacing.touchMin,
                  ),
                ),
                child: Text(strings.clearFilters),
              ),
            ],
          ),
        ],
      );
    }

    final isGrid = feed.layoutMode == BrowseLayoutMode.grid;
    final railItems = ref
        .watch(savedSuggestionsProvider)
        .map(
          (item) => DiscoveryRailItem(
            id: item.id,
            title: item.title,
            priceInr: item.price.amountInr,
            localityName: item.localityName,
            priceVerdict: item.fairPriceVerdict,
          ),
        )
        .toList(growable: false);

    return CustomScrollView(
      controller: _scrollController,
      physics: const AlwaysScrollableScrollPhysics(),
      slivers: <Widget>[
        if (railItems.length >= 2)
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(top: SellOxSpacing.md),
              child: SxDiscoveryRails(
                locale: locale,
                sections: <DiscoveryRailSection>[
                  DiscoveryRailSection(
                    kind: DiscoveryRailKind.becauseYouSaved,
                    items: railItems,
                  ),
                ],
                onItemTap: (railItem) => context.push(
                  RoutePaths.listingDetail(railItem.id),
                ),
              ),
            ),
          ),
        SliverPadding(
          padding: const EdgeInsets.all(SellOxSpacing.md),
          sliver: isGrid
              ? SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, rowIdx) {
                      final leftIdx = rowIdx * 2;
                      final rightIdx = leftIdx + 1;
                      final left = feed.items[leftIdx];
                      final right =
                          rightIdx < feed.items.length ? feed.items[rightIdx] : null;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: <Widget>[
                            Expanded(
                              child: SxListingCard(
                                key: ValueKey<String>('browse_grid_${left.id}'),
                                listing: left,
                                variant: SxListingCardVariant.grid,
                                locale: locale,
                                onTap: () => context.push(
                                  RoutePaths.listingDetail(left.id),
                                ),
                              ),
                            ),
                            const SizedBox(width: SellOxSpacing.md),
                            Expanded(
                              child: right != null
                                  ? SxListingCard(
                                      key: ValueKey<String>(
                                        'browse_grid_${right.id}',
                                      ),
                                      listing: right,
                                      variant: SxListingCardVariant.grid,
                                      locale: locale,
                                      onTap: () => context.push(
                                        RoutePaths.listingDetail(right.id),
                                      ),
                                    )
                                  : const SizedBox.shrink(),
                            ),
                          ],
                        ),
                      );
                    },
                    childCount: (feed.items.length / 2).ceil(),
                  ),
                )
              : SliverList(
                  delegate: SliverChildBuilderDelegate(
                    (context, index) {
                      final item = feed.items[index];
                      return Padding(
                        padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                        child: SxListingCard(
                          key: ValueKey<String>('browse_list_${item.id}'),
                          listing: item,
                          variant: SxListingCardVariant.list,
                          locale: locale,
                          onTap: () =>
                              context.push(RoutePaths.listingDetail(item.id)),
                        ),
                      );
                    },
                    childCount: feed.items.length,
                  ),
                ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.symmetric(
              horizontal: SellOxSpacing.md,
              vertical: SellOxSpacing.lg,
            ),
            child: Center(
              child: feed.isLoadingMore
                  ? const SxLoadingMark(size: 40, showGlow: false)
                  : feed.paginationError != null
                      ? OutlinedButton(
                          onPressed: () => unawaited(
                            ref
                                .read(browseFeedControllerProvider.notifier)
                                .loadMore(),
                          ),
                          child: Text(strings.retryLoadMore),
                        )
                      : (!feed.hasMore
                          ? Text(
                              strings.endOfFeed,
                              textHeightBehavior:
                                  SellOxTypography.safeTextHeightBehavior,
                              style: ext.typography.caption,
                            )
                          : const SizedBox.shrink()),
            ),
          ),
        ),
      ],
    );
  }

  List<_RemovableChip> _buildActiveChips(
    DiscoveryFilterState filter,
    ModeCatalog catalog,
    Locale locale,
  ) {
    final chips = <_RemovableChip>[];
    final notifier = ref.read(discoveryFilterProvider.notifier);

    if (filter.query != null && filter.query!.trim().isNotEmpty) {
      chips.add(
        _RemovableChip(
          label: '"${filter.query!.trim()}"',
          onRemove: () => notifier.setQuery(null),
        ),
      );
    }
    if (filter.categoryKey != null && filter.categoryKey!.isNotEmpty) {
      final cat = catalog.categoryByKey(filter.categoryKey!);
      chips.add(
        _RemovableChip(
          label: cat?.localizedName(locale) ?? filter.categoryKey!,
          onRemove: () => notifier.setCategory(null),
        ),
      );
    }
    if (filter.priceMin != null || filter.priceMax != null) {
      final label = filter.priceMin != null && filter.priceMax != null
          ? '₹${filter.priceMin} – ₹${filter.priceMax}'
          : filter.priceMax != null
              ? '≤ ₹${filter.priceMax}'
              : '≥ ₹${filter.priceMin}';
      chips.add(
        _RemovableChip(
          label: label,
          onRemove: () => notifier.setPriceRange(min: null, max: null),
        ),
      );
    }
    final categoryKey = filter.categoryKey;
    final schema = filter.attributes.isEmpty ||
            categoryKey == null ||
            categoryKey.isEmpty
        ? null
        : ref.watch(categorySchemaProvider(categoryKey)).valueOrNull;
    for (final entry in filter.attributes.entries) {
      chips.add(
        _RemovableChip(
          label: attributeChipLabel(
            key: entry.key,
            value: entry.value,
            schema: schema,
            languageCode: locale.languageCode,
          ),
          onRemove: () => notifier.removeAttribute(entry.key),
        ),
      );
    }
    return chips;
  }
}

class _RemovableChip {
  const _RemovableChip({
    required this.label,
    required this.onRemove,
  });

  final String label;
  final VoidCallback onRemove;
}
