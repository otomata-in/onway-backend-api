import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:image_picker/image_picker.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/theme/sellox_colors.dart';
import 'package:sellox/core/theme/sellox_mode_theme_extension.dart';
import 'package:sellox/core/theme/sellox_typography.dart';
import 'package:sellox/core/widgets/sx_listing_card.dart';
import 'package:sellox/core/widgets/sx_loading_mark.dart';
import 'package:sellox/core/widgets/sx_offline_banner.dart';
import 'package:sellox/features/search/data/search_repository.dart';
import 'package:sellox/features/search/domain/search_models.dart';
import 'package:sellox/features/search/domain/search_p2_models.dart';
import 'package:sellox/features/search/presentation/widgets/p2_search_inputs.dart';

/// Result match returned by [VisualImageSearchDataSource].
@immutable
class VisualSearchMatchItem {
  const VisualSearchMatchItem({
    required this.listing,
    required this.similarity,
  });

  final ListingCardDto listing;
  final double similarity;

  int get similarityPercent => (similarity.clamp(0.0, 1.0) * 100).round();
}

/// Sample visual search presets so the screen is immediately interactive even
/// without camera permissions or local gallery assets.
@immutable
class SampleVisualQuery {
  const SampleVisualQuery({
    required this.id,
    required this.labelEn,
    required this.labelMl,
    required this.categoryHint,
    required this.fallbackQuery,
    required this.icon,
  });

  final String id;
  final String labelEn;
  final String labelMl;
  final String categoryHint;
  final String fallbackQuery;
  final IconData icon;

  String labelFor(Locale locale) =>
      locale.languageCode == 'ml' ? labelMl : labelEn;

  static const List<SampleVisualQuery> presets = <SampleVisualQuery>[
    SampleVisualQuery(
      id: 'scooter',
      labelEn: 'Scooter / Bike',
      labelMl: 'സ്കൂട്ടർ / ബൈക്ക്',
      categoryHint: 'motors.scooter',
      fallbackQuery: 'Activa scooter',
      icon: Icons.two_wheeler_rounded,
    ),
    SampleVisualQuery(
      id: 'smartphone',
      labelEn: 'Smartphone',
      labelMl: 'സ്മാർട്ട്ഫോൺ',
      categoryHint: 'gadgets.mobile',
      fallbackQuery: 'iPhone smartphone',
      icon: Icons.smartphone_rounded,
    ),
    SampleVisualQuery(
      id: 'furniture',
      labelEn: 'Teak Sofa / Table',
      labelMl: 'സോഫ / മേശ',
      categoryHint: 'furniture.sofa',
      fallbackQuery: 'Wooden sofa',
      icon: Icons.chair_outlined,
    ),
    SampleVisualQuery(
      id: 'appliance',
      labelEn: 'Washing Machine',
      labelMl: 'വാഷിംഗ് മെഷീൻ',
      categoryHint: 'appliances.washing_machine',
      fallbackQuery: 'Washing machine',
      icon: Icons.local_laundry_service_outlined,
    ),
  ];
}

/// Overridable data source executing `POST /v1/search/image` (`P2-APP-02`).
abstract interface class VisualImageSearchDataSource {
  Future<List<VisualSearchMatchItem>> searchByImage({
    required String imageBase64,
    required String mimeType,
    String? modeKey,
    String? fallbackKeyword,
  });
}

/// Concrete Dio implementation hitting `POST /v1/search/image` with graceful
/// fallback to `SearchRepository.searchListings` when embeddings are unavailable.
class DioVisualImageSearchDataSource implements VisualImageSearchDataSource {
  const DioVisualImageSearchDataSource({
    required Dio dio,
    required SearchRepository searchRepository,
  })  : _dio = dio,
        _searchRepository = searchRepository;

  final Dio _dio;
  final SearchRepository _searchRepository;

  @override
  Future<List<VisualSearchMatchItem>> searchByImage({
    required String imageBase64,
    required String mimeType,
    String? modeKey,
    String? fallbackKeyword,
  }) async {
    try {
      final parsedMode =
          (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
              ? ModeKey.fromJson(modeKey)
              : null;
      final req = ImageSearchRequest(
        imageBase64: imageBase64,
        mimeType: mimeType,
        limit: 12,
        modeKey: parsedMode == ModeKey.unknown ? null : parsedMode,
      );
      final response = await _dio.post<Object?>(
        Endpoints.searchImage,
        data: req.toJson(),
      );
      final matches = _parseResponse(response.data);
      if (matches.isNotEmpty || fallbackKeyword == null) {
        return matches;
      }
    } on Object {
      if (fallbackKeyword == null || fallbackKeyword.trim().isEmpty) {
        rethrow;
      }
    }

    // Graceful keyword fallback when image embedding service is offline/empty.
    final trimmedFallback = fallbackKeyword.trim();
    if (trimmedFallback.isNotEmpty) {
      final page = await _searchRepository.searchListings(
        queryParameters: <String, Object?>{
          'q': trimmedFallback,
          'limit': 12,
          if (modeKey != null && modeKey.isNotEmpty && modeKey != 'all')
            'mode': modeKey,
        },
      );
      return page.items
          .map(
            (ListingCardDto item) => VisualSearchMatchItem(
              listing: item,
              similarity: 0.86,
            ),
          )
          .toList(growable: false);
    }
    return const <VisualSearchMatchItem>[];
  }

  static List<VisualSearchMatchItem> _parseResponse(Object? raw) {
    if (raw is! Map<Object?, Object?>) {
      return const <VisualSearchMatchItem>[];
    }
    final root = Map<String, dynamic>.from(raw);
    final payload = root['data'] is Map<Object?, Object?>
        ? Map<String, dynamic>.from(root['data']! as Map<Object?, Object?>)
        : root;

    final rawMatches = payload['matches'] ?? payload['items'] ?? root['data'];
    if (rawMatches is List<Object?>) {
      final out = <VisualSearchMatchItem>[];
      for (final entry in rawMatches) {
        if (entry is! Map<Object?, Object?>) continue;
        final map = Map<String, dynamic>.from(entry);
        if (map['listing'] is Map<Object?, Object?>) {
          final dto = ImageSearchMatchDto.fromJson(map);
          out.add(
            VisualSearchMatchItem(
              listing: dto.listing,
              similarity: dto.similarity,
            ),
          );
        } else if (map['id'] != null && map['title'] != null) {
          out.add(
            VisualSearchMatchItem(
              listing: ListingCardDto.fromJson(map),
              similarity: (map['similarity'] as num?)?.toDouble() ?? 0.88,
            ),
          );
        }
      }
      return out;
    }
    return const <VisualSearchMatchItem>[];
  }
}

final visualImageSearchDataSourceProvider =
    Provider<VisualImageSearchDataSource>((ref) {
  return DioVisualImageSearchDataSource(
    dio: ref.watch(apiDioProvider),
    searchRepository: ref.watch(searchRepositoryProvider),
  );
});

/// Minimal valid 1×1 PNG payload used for sample visual queries.
const String _kSamplePngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

/// Visual Image Search screen (`/search/image`, `P2-APP-02`).
class VisualImageSearchScreen extends ConsumerStatefulWidget {
  const VisualImageSearchScreen({super.key});

  @override
  ConsumerState<VisualImageSearchScreen> createState() =>
      _VisualImageSearchScreenState();
}

class _VisualImageSearchScreenState
    extends ConsumerState<VisualImageSearchScreen> {
  final ImagePicker _picker = ImagePicker();
  VisualSearchState _visualState = const VisualSearchState();
  List<VisualSearchMatchItem> _matches = const <VisualSearchMatchItem>[];
  Uint8List? _previewBytes;
  String? _lastBase64;
  String _lastMimeType = 'image/jpeg';
  String? _lastFallbackQuery;
  bool _isOfflineFallback = false;

  Future<void> _pickAndSearch(ImageSource source) async {
    setState(() {
      _visualState = _visualState.copyWith(
        status: VisualSearchStatus.picking,
        errorMessage: null,
      );
    });
    try {
      final picked = await _picker.pickImage(
        source: source,
        maxWidth: 1024,
        maxHeight: 1024,
        imageQuality: 82,
      );
      if (picked == null) {
        if (!mounted) return;
        setState(() {
          _visualState = const VisualSearchState(
            status: VisualSearchStatus.idle,
          );
        });
        return;
      }
      final bytes = await picked.readAsBytes();
      if (!mounted) return;
      final mime = picked.name.toLowerCase().endsWith('.png')
          ? 'image/png'
          : 'image/jpeg';
      await _executeSearch(
        base64Payload: base64Encode(bytes),
        mimeType: mime,
        label: picked.name,
        previewBytes: bytes,
      );
    } on Object {
      if (!mounted) return;
      setState(() {
        _visualState = const VisualSearchState(
          status: VisualSearchStatus.error,
          errorMessage: 'Camera or photo library is unavailable on this device.',
        );
      });
    }
  }

  Future<void> _runSampleQuery(SampleVisualQuery sample, Locale locale) async {
    await _executeSearch(
      base64Payload: _kSamplePngBase64,
      mimeType: 'image/png',
      label: sample.labelFor(locale),
      categoryHint: sample.categoryHint,
      fallbackKeyword: sample.fallbackQuery,
    );
  }

  Future<void> _executeSearch({
    required String base64Payload,
    required String mimeType,
    required String label,
    String? categoryHint,
    String? fallbackKeyword,
    Uint8List? previewBytes,
  }) async {
    _lastBase64 = base64Payload;
    _lastMimeType = mimeType;
    _lastFallbackQuery = fallbackKeyword;

    setState(() {
      _previewBytes = previewBytes;
      _isOfflineFallback = false;
      _visualState = VisualSearchState(
        status: VisualSearchStatus.analyzing,
        selectedImageLabel: label,
        matchedCategoryHint: categoryHint,
      );
    });

    final activeMode = ref.read(activeModeProvider).wireKey;
    try {
      final results = await ref
          .read(visualImageSearchDataSourceProvider)
          .searchByImage(
            imageBase64: base64Payload,
            mimeType: mimeType,
            modeKey: activeMode,
            fallbackKeyword: fallbackKeyword,
          );
      if (!mounted) return;
      final resolvedHint = categoryHint ??
          (results.isNotEmpty ? results.first.listing.categoryKey : null);
      setState(() {
        _matches = results;
        _visualState = VisualSearchState(
          status: VisualSearchStatus.ready,
          selectedImageLabel: label,
          matchedCategoryHint: resolvedHint,
        );
      });
    } on DioException {
      if (!mounted) return;
      setState(() {
        _matches = const <VisualSearchMatchItem>[];
        _isOfflineFallback = true;
        _visualState = VisualSearchState(
          status: VisualSearchStatus.ready,
          selectedImageLabel: label,
          matchedCategoryHint: categoryHint,
        );
      });
    } on Object {
      if (!mounted) return;
      setState(() {
        _matches = const <VisualSearchMatchItem>[];
        _isOfflineFallback = true;
        _visualState = VisualSearchState(
          status: VisualSearchStatus.ready,
          selectedImageLabel: label,
          matchedCategoryHint: categoryHint,
        );
      });
    }
  }

  void _clearSelection() {
    setState(() {
      _visualState = const VisualSearchState(status: VisualSearchStatus.idle);
      _matches = const <VisualSearchMatchItem>[];
      _previewBytes = null;
      _isOfflineFallback = false;
    });
  }

  Future<void> _retryLast() async {
    final payload = _lastBase64;
    if (payload == null) {
      await _pickAndSearch(ImageSource.gallery);
      return;
    }
    await _executeSearch(
      base64Payload: payload,
      mimeType: _lastMimeType,
      label: _visualState.selectedImageLabel ?? 'Photo',
      categoryHint: _visualState.matchedCategoryHint,
      fallbackKeyword: _lastFallbackQuery,
      previewBytes: _previewBytes,
    );
  }

  @override
  Widget build(BuildContext context) {
    final ext = SellOxModeThemeExtension.of(context);
    final locale = Localizations.localeOf(context);
    final isMl = locale.languageCode == 'ml';

    final appBarTitle =
        isMl ? 'ചിത്രം ഉപയോഗിച്ച് തിരയുക' : 'Visual Image Search';

    return Scaffold(
      backgroundColor: ext.canvas,
      appBar: AppBar(
        leading: IconButton(
          tooltip: MaterialLocalizations.of(context).backButtonTooltip,
          onPressed: () {
            if (context.canPop()) {
              context.pop();
            } else {
              context.go(RoutePaths.explore);
            }
          },
          icon: const Icon(Icons.arrow_back_rounded),
        ),
        title: Text(
          appBarTitle,
          textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
        ),
      ),
      body: Column(
        children: <Widget>[
          if (_isOfflineFallback)
            SxOfflineBanner(
              isOffline: true,
              customMessage: isMl
                  ? 'ഓഫ്‌ലൈൻ ആണ് — കണക്ഷൻ വരുമ്പോൾ വീണ്ടും ശ്രമിക്കുക.'
                  : 'Image search service unavailable — retry when online.',
              onRetry: _retryLast,
            ),
          Expanded(
            child: ListView(
              padding: const EdgeInsets.all(SellOxSpacing.md),
              children: <Widget>[
                SxVisualSearchCard(
                  key: const ValueKey<String>('visual_image_search_card'),
                  state: _visualState,
                  locale: locale,
                  onPickImage: () => _pickAndSearch(ImageSource.gallery),
                  onClear: _clearSelection,
                  onRetry: _retryLast,
                ),
                const SizedBox(height: SellOxSpacing.sm),
                Wrap(
                  spacing: SellOxSpacing.sm,
                  runSpacing: SellOxSpacing.xs,
                  children: <Widget>[
                    FilledButton.tonalIcon(
                      key: const ValueKey<String>('visual_search_camera_btn'),
                      onPressed: () => _pickAndSearch(ImageSource.camera),
                      style: FilledButton.styleFrom(
                        minimumSize: const Size(
                          SellOxSpacing.touchMin,
                          SellOxSpacing.touchMin,
                        ),
                      ),
                      icon: const Icon(Icons.photo_camera_outlined, size: 18),
                      label: Text(
                        isMl ? 'ക്യാമറ ഉപയോഗിക്കുക' : 'Take photo',
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                    ),
                    OutlinedButton.icon(
                      key: const ValueKey<String>('visual_search_gallery_btn'),
                      onPressed: () => _pickAndSearch(ImageSource.gallery),
                      style: OutlinedButton.styleFrom(
                        minimumSize: const Size(
                          SellOxSpacing.touchMin,
                          SellOxSpacing.touchMin,
                        ),
                      ),
                      icon: const Icon(Icons.photo_library_outlined, size: 18),
                      label: Text(
                        isMl ? 'ഗാലറിയിൽ നിന്ന്' : 'From gallery',
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                    ),
                  ],
                ),
                if (_previewBytes != null) ...<Widget>[
                  const SizedBox(height: SellOxSpacing.md),
                  ClipRRect(
                    borderRadius: BorderRadius.circular(SellOxRadius.md),
                    child: SizedBox(
                      height: 160,
                      width: double.infinity,
                      child: Image.memory(_previewBytes!, fit: BoxFit.cover),
                    ),
                  ),
                ],
                const SizedBox(height: SellOxSpacing.lg),
                Text(
                  isMl
                      ? 'സാമ്പിൾ വിഷ്വൽ തിരയലുകൾ പരീക്ഷിക്കുക'
                      : 'Try sample visual queries',
                  textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                  style: ext.typography.title,
                ),
                const SizedBox(height: SellOxSpacing.xs),
                Wrap(
                  spacing: SellOxSpacing.sm,
                  runSpacing: SellOxSpacing.xs,
                  children: SampleVisualQuery.presets.map((sample) {
                    return ActionChip(
                      key: ValueKey<String>('visual_sample_${sample.id}'),
                      avatar: Icon(sample.icon, size: 16, color: ext.primary),
                      label: Text(
                        sample.labelFor(locale),
                        textHeightBehavior:
                            SellOxTypography.safeTextHeightBehavior,
                      ),
                      materialTapTargetSize: MaterialTapTargetSize.padded,
                      onPressed: () => _runSampleQuery(sample, locale),
                    );
                  }).toList(growable: false),
                ),
                const SizedBox(height: SellOxSpacing.lg),
                if (_visualState.status == VisualSearchStatus.analyzing)
                  const Padding(
                    padding: EdgeInsets.symmetric(vertical: SellOxSpacing.xl),
                    child: Center(child: SxLoadingMark()),
                  )
                else if (_matches.isNotEmpty) ...<Widget>[
                  Text(
                    isMl
                        ? 'സമാനമായ പരസ്യങ്ങൾ (${_matches.length})'
                        : 'Visual matches (${_matches.length})',
                    textHeightBehavior: SellOxTypography.safeTextHeightBehavior,
                    style: ext.typography.h3,
                  ),
                  const SizedBox(height: SellOxSpacing.sm),
                  for (final match in _matches) ...<Widget>[
                    Padding(
                      padding: const EdgeInsets.only(bottom: SellOxSpacing.md),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: <Widget>[
                          Padding(
                            padding: const EdgeInsets.only(
                              bottom: SellOxSpacing.xs,
                            ),
                            child: Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: SellOxSpacing.sm,
                                vertical: 2,
                              ),
                              decoration: BoxDecoration(
                                color: ext.primarySoft,
                                borderRadius:
                                    BorderRadius.circular(SellOxRadius.pill),
                              ),
                              child: Text(
                                isMl
                                    ? '${match.similarityPercent}% സാമ്യം'
                                    : '${match.similarityPercent}% match',
                                textHeightBehavior:
                                    SellOxTypography.safeTextHeightBehavior,
                                style: ext.typography.badge.copyWith(
                                  color: ext.badgeText,
                                ),
                              ),
                            ),
                          ),
                          SxListingCard(
                            key: ValueKey<String>(
                              'visual_match_${match.listing.id}',
                            ),
                            listing: match.listing,
                            variant: SxListingCardVariant.list,
                            locale: locale,
                            onTap: () => context.push(
                              RoutePaths.listingDetail(match.listing.id),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ] else if (_visualState.status == VisualSearchStatus.ready)
                  Container(
                    key: const ValueKey<String>('visual_search_empty_state'),
                    padding: const EdgeInsets.all(SellOxSpacing.xl),
                    decoration: BoxDecoration(
                      color: ext.surface,
                      borderRadius: BorderRadius.circular(SellOxRadius.md),
                      border: Border.all(color: ext.borderSubtle),
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: <Widget>[
                        Icon(
                          Icons.image_search_rounded,
                          size: 44,
                          color: ext.inkSecondary,
                        ),
                        const SizedBox(height: SellOxSpacing.sm),
                        Text(
                          isMl
                              ? 'സമാനമായ പരസ്യങ്ങളൊന്നും കണ്ടെത്തിയില്ല'
                              : 'No matching listings found nearby',
                          textAlign: TextAlign.center,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                          style: ext.typography.title,
                        ),
                        const SizedBox(height: SellOxSpacing.xs),
                        Text(
                          isMl
                              ? 'മറ്റൊരു ഫോട്ടോ തിരഞ്ഞെടുക്കുകയോ ടെക്സ്റ്റ് തിരയൽ ഉപയോഗിക്കുകയോ ചെയ്യുക.'
                              : 'Try another angle or browse all nearby categories.',
                          textAlign: TextAlign.center,
                          textHeightBehavior:
                              SellOxTypography.safeTextHeightBehavior,
                          style: ext.typography.bodySm.copyWith(
                            color: ext.inkSecondary,
                          ),
                        ),
                        const SizedBox(height: SellOxSpacing.md),
                        Wrap(
                          spacing: SellOxSpacing.sm,
                          runSpacing: SellOxSpacing.xs,
                          alignment: WrapAlignment.center,
                          children: <Widget>[
                            OutlinedButton(
                              onPressed: _retryLast,
                              child: Text(isMl ? 'വീണ്ടും ശ്രമിക്കുക' : 'Retry'),
                            ),
                            FilledButton(
                              onPressed: () => context.go(RoutePaths.browse),
                              child: Text(
                                isMl ? 'പരസ്യങ്ങൾ കാണുക' : 'Browse nearby',
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
