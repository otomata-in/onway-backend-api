import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/features/search/application/search_controller.dart';
import 'package:sellox/features/search/domain/search_p2_models.dart';
import 'package:sellox/features/search/presentation/search_strings.dart';
import 'package:sellox/features/search/presentation/widgets/p2_search_inputs.dart';

/// Unified Search screen (`/search`, `P1-APP-10`, `08 §7`).
class SearchScreen extends ConsumerStatefulWidget {
  const SearchScreen({super.key});

  @override
  ConsumerState<SearchScreen> createState() => _SearchScreenState();
}

class _SearchScreenState extends ConsumerState<SearchScreen> {
  final TextEditingController _textController = TextEditingController();
  final ScrollController _scrollController = ScrollController();
  VoiceSearchLocaleTag? _voiceLocaleOverride;
  bool _isVoiceListening = false;

  @override
  void initState() {
    super.initState();
    _scrollController.addListener(_onScroll);
  }

  @override
  void dispose() {
    _textController.dispose();
    _scrollController
      ..removeListener(_onScroll)
      ..dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_scrollController.hasClients) {
      return;
    }
    final pos = _scrollController.position;
    if (pos.maxScrollExtent > 0 && pos.pixels >= pos.maxScrollExtent * 0.8) {
      unawaited(ref.read(searchControllerProvider.notifier).loadMore());
    }
  }

  void _submit(String query) {
    _textController.text = query;
    _textController.selection = TextSelection.collapsed(offset: query.length);
    unawaited(ref.read(searchControllerProvider.notifier).submitQuery(query));
  }

  Future<void> _editPriceMaxChip(int? currentMax) async {
    final strings = SearchStrings.of(context);
    final inputController = TextEditingController(
      text: currentMax?.toString() ?? '',
    );
    final result = await showDialog<int?>(
      context: context,
      builder: (dialogCtx) => AlertDialog(
        title: Text(strings.editPriceTitle),
        content: TextField(
          controller: inputController,
          keyboardType: TextInputType.number,
          autofocus: true,
          decoration: const InputDecoration(prefixText: '₹ '),
        ),
        actions: <Widget>[
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(-1),
            child: Text(strings.cancel),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(null),
            child: Text(strings.removeLimit),
          ),
          FilledButton(
            onPressed: () {
              final parsed = int.tryParse(inputController.text.trim());
              Navigator.of(dialogCtx).pop(parsed);
            },
            child: Text(strings.apply),
          ),
        ],
      ),
    );
    inputController.dispose();
    if (result == -1 || !mounted) {
      return;
    }
    await ref.read(searchControllerProvider.notifier).editPriceMax(result);
  }

  Future<void> _handleVoiceSearchTap(VoiceSearchLocaleTag tag) async {
    if (_isVoiceListening) {
      setState(() => _isVoiceListening = false);
      return;
    }
    setState(() => _isVoiceListening = true);
    final isMl = tag == VoiceSearchLocaleTag.mlIn;
    final spokenCtrl = TextEditingController(text: _textController.text);
    final spoken = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (sheetCtx) {
        final ext = SellOxModeThemeExtension.of(sheetCtx);
        return Padding(
          padding: EdgeInsets.fromLTRB(
            SellOxSpacing.lg,
            SellOxSpacing.lg,
            SellOxSpacing.lg,
            MediaQuery.viewInsetsOf(sheetCtx).bottom + SellOxSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: <Widget>[
              Row(
                children: <Widget>[
                  Icon(Icons.mic_rounded, color: ext.primary),
                  const SizedBox(width: SellOxSpacing.sm),
                  Expanded(
                    child: Text(
                      isMl
                          ? 'ശബ്ദ തിരയൽ (${tag.bcp47})'
                          : 'Voice search (${tag.bcp47})',
                      style: ext.typography.h2,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: SellOxSpacing.sm),
              TextField(
                controller: spokenCtrl,
                autofocus: true,
                textInputAction: TextInputAction.search,
                onSubmitted: (v) => Navigator.of(sheetCtx).pop(v),
                decoration: InputDecoration(
                  hintText: isMl
                      ? 'കീബോർഡ് മൈക്ക് ഉപയോഗിച്ച് സംസാരിക്കുക...'
                      : 'Speak using keyboard mic or tap a quick phrase...',
                  border: const OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: SellOxSpacing.sm),
              Wrap(
                spacing: SellOxSpacing.xs,
                runSpacing: SellOxSpacing.xs,
                children: (isMl
                        ? const <String>[
                            'കൊച്ചി സ്കൂട്ടർ',
                            'വാഷിംഗ് മെഷീൻ',
                            '10 സെന്റ് സ്ഥലം',
                          ]
                        : const <String>[
                            'Activa under 60k in Bengaluru',
                            'iPhone 14 under 45k Mumbai',
                            '2 BHK rent in Kochi',
                          ])
                    .map(
                      (sample) => ActionChip(
                        label: Text(sample),
                        onPressed: () => Navigator.of(sheetCtx).pop(sample),
                      ),
                    )
                    .toList(growable: false),
              ),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton.icon(
                onPressed: () => Navigator.of(sheetCtx).pop(spokenCtrl.text),
                icon: const Icon(Icons.search_rounded),
                label: Text(isMl ? 'തിരയുക' : 'Search'),
              ),
            ],
          ),
        );
      },
    );
    spokenCtrl.dispose();
    if (!mounted) return;
    setState(() => _isVoiceListening = false);
    if (spoken != null && spoken.trim().isNotEmpty) {
      _submit(spoken.trim());
    }
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final locale = Localizations.localeOf(context);
    final strings = SearchStrings.of(context);
    final state = ref.watch(searchControllerProvider);
    final voiceTag =
        _voiceLocaleOverride ?? VoiceSearchLocaleTag.fromLocale(locale);

    return Scaffold(
      backgroundColor: ext.canvas,
      body: Column(
        children: <Widget>[
          SafeArea(
            bottom: false,
            child: Padding(
              padding: const EdgeInsets.fromLTRB(
                SellOxSpacing.xs,
                SellOxSpacing.sm,
                SellOxSpacing.md,
                SellOxSpacing.sm,
              ),
              child: Row(
                children: <Widget>[
                  IconButton(
                    tooltip: MaterialLocalizations.of(context).backButtonTooltip,
                    constraints: const BoxConstraints(
                      minWidth: SellOxSpacing.touchMin,
                      minHeight: SellOxSpacing.touchMin,
                    ),
                    icon: const Icon(Icons.arrow_back_rounded),
                    onPressed: () => context.pop(),
                  ),
                  Expanded(
                    child: TextField(
                      key: const ValueKey<String>('search_query_input'),
                      controller: _textController,
                      autofocus: true,
                      textInputAction: TextInputAction.search,
                      onChanged: (value) => ref
                          .read(searchControllerProvider.notifier)
                          .onQueryChanged(value),
                      onSubmitted: _submit,
                      decoration: InputDecoration(
                        hintText: strings.hint,
                        filled: true,
                        fillColor: ext.surface,
                        contentPadding: const EdgeInsets.symmetric(
                          horizontal: SellOxSpacing.md,
                          vertical: SellOxSpacing.sm,
                        ),
                        border: OutlineInputBorder(
                          borderRadius:
                              BorderRadius.circular(SellOxRadius.pill),
                          borderSide: BorderSide(color: ext.borderSubtle),
                        ),
                        enabledBorder: OutlineInputBorder(
                          borderRadius:
                              BorderRadius.circular(SellOxRadius.pill),
                          borderSide: BorderSide(color: ext.borderSubtle),
                        ),
                        suffixIcon: state.query.isNotEmpty
                            ? IconButton(
                                constraints: const BoxConstraints(
                                  minWidth: SellOxSpacing.touchMin,
                                  minHeight: SellOxSpacing.touchMin,
                                ),
                                icon: const Icon(Icons.close_rounded, size: 20),
                                onPressed: () {
                                  _textController.clear();
                                  ref
                                      .read(searchControllerProvider.notifier)
                                      .clearQuery();
                                },
                              )
                            : const Icon(Icons.search_rounded, size: 20),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.fromLTRB(
              SellOxSpacing.md,
              0,
              SellOxSpacing.md,
              SellOxSpacing.xs,
            ),
            child: Align(
              alignment: AlignmentDirectional.centerStart,
              child: Wrap(
                spacing: SellOxSpacing.sm,
                runSpacing: SellOxSpacing.xs,
                crossAxisAlignment: WrapCrossAlignment.center,
                children: <Widget>[
                  SxVoiceSearchButton(
                    localeTag: voiceTag,
                    isListening: _isVoiceListening,
                    onTap: () => _handleVoiceSearchTap(voiceTag),
                    onToggleLocale: () => setState(
                      () => _voiceLocaleOverride = voiceTag.toggled,
                    ),
                  ),
                  ActionChip(
                    key: const ValueKey<String>('search_open_visual_chip'),
                    avatar: Icon(
                      Icons.image_search_rounded,
                      size: 18,
                      color: ext.primary,
                    ),
                    label: Text(
                      locale.languageCode == 'ml'
                          ? 'ഫോട്ടോ തിരയൽ'
                          : 'Photo search',
                      textHeightBehavior:
                          SellOxTypography.safeTextHeightBehavior,
                    ),
                    materialTapTargetSize: MaterialTapTargetSize.padded,
                    onPressed: () => context.push(RoutePaths.searchImage),
                  ),
                ],
              ),
            ),
          ),
          // Parsed NL filter chips strip
          if (state.chips.isNotEmpty)
            Padding(
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.md,
                vertical: SellOxSpacing.xs,
              ),
              child: Align(
                alignment: AlignmentDirectional.centerStart,
                child: Wrap(
                  spacing: SellOxSpacing.xs,
                  runSpacing: SellOxSpacing.xs,
                  children: state.chips.map((chip) {
                    final label = chip.labels != null
                        ? (locale.languageCode == 'ml'
                            ? chip.labels!.ml
                            : chip.labels!.en)
                        : chip.label;
                    final isEditablePrice =
                        chip.kind == ParsedSearchChipKind.price &&
                            chip.key == 'priceMax';
                    return InputChip(
                      key: ValueKey<String>('parsed_chip_${chip.key}'),
                      label: Text(
                        label,
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                      backgroundColor: ext.primarySoft,
                      onPressed: isEditablePrice
                          ? () => _editPriceMaxChip(
                                state.parsedFilters?.priceMax,
                              )
                          : null,
                      onDeleted: chip.removable
                          ? () => unawaited(
                                ref
                                    .read(searchControllerProvider.notifier)
                                    .removeChip(chip),
                              )
                          : null,
                      materialTapTargetSize: MaterialTapTargetSize.padded,
                    );
                  }).toList(growable: false),
                ),
              ),
            ),
          if (state.usedParseFallback)
            Container(
              width: double.infinity,
              color: SellOxColors.cautionAmberSoftLight,
              padding: const EdgeInsets.symmetric(
                horizontal: SellOxSpacing.md,
                vertical: SellOxSpacing.xs,
              ),
              child: Text(
                strings.parseFallbackNotice,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.caption.copyWith(
                  color: SellOxColors.cautionAmberTextLight,
                ),
              ),
            ),
          Divider(height: 1, color: ext.borderSubtle),
          Expanded(
            child: state.hasSubmitted
                ? _buildResultsBody(context, ext, locale, strings, state)
                : _buildSuggestionsBody(context, ext, locale, strings, state),
          ),
        ],
      ),
    );
  }

  Widget _buildSuggestionsBody(
    BuildContext context,
    SellOxModeThemeExtension ext,
    Locale locale,
    SearchStrings strings,
    SearchState state,
  ) {
    final isMl = locale.languageCode == 'ml';
    return ListView(
      padding: const EdgeInsets.all(SellOxSpacing.md),
      children: <Widget>[
        // Live locality autocomplete results
        if (state.isSearchingLocalities)
          const Padding(
            padding: EdgeInsets.symmetric(vertical: SellOxSpacing.sm),
            child: LinearProgressIndicator(minHeight: 2),
          ),
        if (state.localitySuggestions.isNotEmpty) ...<Widget>[
          ...state.localitySuggestions.map((loc) {
            final name = isMl ? loc.names.ml : loc.names.en;
            return ListTile(
              key: ValueKey<String>('locality_suggestion_${loc.id}'),
              leading: Icon(Icons.location_on_outlined, color: ext.primary),
              title: Text(
                name,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.body,
              ),
              subtitle: Text(
                loc.activeListingsCount != null
                    ? '${loc.district} · ${loc.activeListingsCount}'
                    : loc.district,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.caption,
              ),
              onTap: () {
                _textController.text = name;
                unawaited(
                  ref
                      .read(searchControllerProvider.notifier)
                      .selectLocality(loc),
                );
              },
            );
          }),
          const SizedBox(height: SellOxSpacing.md),
        ],

        // Recent local searches
        if (state.recentSearches.isNotEmpty) ...<Widget>[
          Row(
            children: <Widget>[
              Expanded(
                child: Text(
                  strings.recentSearches,
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.title,
                ),
              ),
              TextButton(
                onPressed: () => unawaited(
                  ref
                      .read(searchControllerProvider.notifier)
                      .clearRecentSearches(),
                ),
                child: Text(strings.clearAll),
              ),
            ],
          ),
          ...state.recentSearches.map(
            (recent) => ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Icon(Icons.history_rounded, color: ext.inkSecondary),
              title: Text(
                recent,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.body,
              ),
              trailing: IconButton(
                constraints: const BoxConstraints(
                  minWidth: SellOxSpacing.touchMin,
                  minHeight: SellOxSpacing.touchMin,
                ),
                icon: const Icon(Icons.close_rounded, size: 18),
                onPressed: () => unawaited(
                  ref
                      .read(searchControllerProvider.notifier)
                      .removeRecentSearch(recent),
                ),
              ),
              onTap: () => _submit(recent),
            ),
          ),
          const SizedBox(height: SellOxSpacing.lg),
        ],

        // Nearby locality chips
        Text(
          strings.nearbyLocalities,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          style: ext.typography.title,
        ),
        const SizedBox(height: SellOxSpacing.sm),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: strings.nearbyAreaSuggestions
              .map(
                (area) => ActionChip(
                  avatar: const Icon(Icons.near_me_outlined, size: 16),
                  label: Text(
                    area,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onPressed: () => _submit(area),
                ),
              )
              .toList(growable: false),
        ),
        const SizedBox(height: SellOxSpacing.lg),

        // Manglish & Malayalam examples
        Text(
          strings.tryExamples,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
          style: ext.typography.title,
        ),
        const SizedBox(height: SellOxSpacing.sm),
        Wrap(
          spacing: SellOxSpacing.sm,
          runSpacing: SellOxSpacing.xs,
          children: strings.exampleQueries
              .map(
                (example) => ActionChip(
                  avatar: Icon(
                    Icons.auto_awesome_rounded,
                    size: 16,
                    color: ext.primary,
                  ),
                  label: Text(
                    example,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onPressed: () => _submit(example),
                ),
              )
              .toList(growable: false),
        ),
        const SizedBox(height: SellOxSpacing.lg),
        SxVisualSearchCard(
          state: const VisualSearchState(),
          locale: locale,
          onPickImage: () => context.push(RoutePaths.searchImage),
        ),
      ],
    );
  }

  Widget _buildResultsBody(
    BuildContext context,
    SellOxModeThemeExtension ext,
    Locale locale,
    SearchStrings strings,
    SearchState state,
  ) {
    if (state.isLoading && state.results.isEmpty) {
      return const Center(child: SxLoadingMark());
    }

    if (state.errorMessage != null && state.results.isEmpty) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(SellOxSpacing.xxl),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: <Widget>[
              Text(
                strings.errorLoading,
                textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                style: ext.typography.h2,
              ),
              const SizedBox(height: SellOxSpacing.md),
              FilledButton(
                onPressed: () => _submit(state.query),
                child: Text(strings.retry),
              ),
            ],
          ),
        ),
      );
    }

    return Column(
      children: <Widget>[
        // Result toolbar: View on Map | Open in Browse | count
        Padding(
          padding: const EdgeInsets.symmetric(
            horizontal: SellOxSpacing.md,
            vertical: SellOxSpacing.xs,
          ),
          child: SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: <Widget>[
                if (state.totalApprox != null) ...<Widget>[
                  Text(
                    strings.resultsCount(state.totalApprox!),
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.caption.copyWith(
                      fontFeatures: const <FontFeature>[
                        FontFeature.tabularFigures(),
                      ],
                    ),
                  ),
                  const SizedBox(width: SellOxSpacing.sm),
                ],
                ActionChip(
                  avatar: const Icon(Icons.map_outlined, size: 16),
                  label: Text(
                    strings.viewOnMap,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onPressed: () {
                    ref
                        .read(searchControllerProvider.notifier)
                        .applyToSharedDiscovery();
                    context.go(RoutePaths.explore);
                  },
                ),
                const SizedBox(width: SellOxSpacing.xs),
                ActionChip(
                  avatar: const Icon(Icons.grid_view_rounded, size: 16),
                  label: Text(
                    strings.openInBrowse,
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  ),
                  materialTapTargetSize: MaterialTapTargetSize.padded,
                  onPressed: () {
                    ref
                        .read(searchControllerProvider.notifier)
                        .applyToSharedDiscovery();
                    context.go(RoutePaths.browse);
                  },
                ),
              ],
            ),
          ),
        ),
        Expanded(
          child: state.results.isEmpty
              ? Center(
                  child: Padding(
                    padding: const EdgeInsets.all(SellOxSpacing.xxl),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Icon(
                          Icons.search_off_rounded,
                          size: 48,
                          color: ext.inkSecondary,
                        ),
                        const SizedBox(height: SellOxSpacing.md),
                        Text(
                          strings.noResultsTitle,
                          textAlign: TextAlign.center,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                          style: ext.typography.h2,
                        ),
                        const SizedBox(height: SellOxSpacing.xs),
                        Text(
                          strings.noResultsSubtitle,
                          textAlign: TextAlign.center,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                          style: ext.typography.body
                              .copyWith(color: ext.inkSecondary),
                        ),
                      ],
                    ),
                  ),
                )
              : ListView.builder(
                  controller: _scrollController,
                  padding: const EdgeInsets.all(SellOxSpacing.md),
                  itemCount:
                      state.results.length + (state.isLoadingMore ? 1 : 0),
                  itemBuilder: (context, index) {
                    if (index >= state.results.length) {
                      return const Padding(
                        padding: EdgeInsets.all(SellOxSpacing.lg),
                        child: Center(
                          child: SxLoadingMark(size: 40, showGlow: false),
                        ),
                      );
                    }
                    final item = state.results[index];
                    return Padding(
                      padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                      child: SxListingCard(
                        key: ValueKey<String>('search_result_${item.id}'),
                        listing: item,
                        variant: SxListingCardVariant.list,
                        locale: locale,
                        onTap: () => context.push(
                          RoutePaths.listingDetail(item.id),
                        ),
                      ),
                    );
                  },
                ),
        ),
      ],
    );
  }
}
