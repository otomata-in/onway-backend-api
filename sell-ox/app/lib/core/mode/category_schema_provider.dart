import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/mode/mode_config_provider.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';

/// Localized enum option inside a category attribute field (`04 §1.7`).
@immutable
class CategoryFieldOption {
  const CategoryFieldOption({
    required this.value,
    required this.label,
  });

  factory CategoryFieldOption.fromJson(Map<String, Object?> json) {
    final value = (json['value']?.toString() ?? '').trim();
    return CategoryFieldOption(
      value: value,
      label: LocalizedNames.fromJson(json['label'], fallbackEn: value),
    );
  }

  final String value;
  final LocalizedNames label;

  Map<String, Object?> toJson() => <String, Object?>{
        'value': value,
        'label': label.toJson(),
      };
}

/// Localized measurement unit (`cent`, `sqft`, `km`, etc.) for numeric fields (`04 §1.7`).
@immutable
class CategoryFieldUnit {
  const CategoryFieldUnit({
    required this.key,
    required this.en,
    required this.ml,
  });

  factory CategoryFieldUnit.fromJson(Map<String, Object?> json) {
    final key = (json['key']?.toString() ?? '').trim();
    final en = (json['en']?.toString() ?? key).trim();
    final ml = (json['ml']?.toString() ?? en).trim();
    return CategoryFieldUnit(key: key, en: en, ml: ml);
  }

  final String key;
  final String en;
  final String ml;

  Map<String, Object?> toJson() => <String, Object?>{
        'key': key,
        'en': en,
        'ml': ml,
      };
}

/// Validation constraints attached to a dynamic category attribute (`04 §1.7`).
@immutable
class CategoryFieldValidation {
  const CategoryFieldValidation({
    this.min,
    this.max,
    this.minLength,
    this.maxLength,
    this.pattern,
  });

  factory CategoryFieldValidation.fromJson(Map<String, Object?> json) {
    final rawMin = json['min'];
    final rawMax = json['max'];
    final rawMinLen = json['minLength'];
    final rawMaxLen = json['maxLength'];
    return CategoryFieldValidation(
      min: rawMin is num ? rawMin.toDouble() : null,
      max: rawMax is num ? rawMax.toDouble() : null,
      minLength: rawMinLen is num ? rawMinLen.toInt() : null,
      maxLength: rawMaxLen is num ? rawMaxLen.toInt() : null,
      pattern: json['pattern']?.toString(),
    );
  }

  final double? min;
  final double? max;
  final int? minLength;
  final int? maxLength;
  final String? pattern;

  Map<String, Object?> toJson() => <String, Object?>{
        if (min != null) 'min': min,
        if (max != null) 'max': max,
        if (minLength != null) 'minLength': minLength,
        if (maxLength != null) 'maxLength': maxLength,
        if (pattern != null) 'pattern': pattern,
      };
}

/// Form control rendering hint for a dynamic category attribute (`04 §1.7`).
@immutable
class CategoryFieldUiHint {
  const CategoryFieldUiHint({
    required this.widget,
    required this.group,
    this.placeholder,
  });

  factory CategoryFieldUiHint.fromJson(Map<String, Object?>? json) {
    if (json == null) {
      return const CategoryFieldUiHint(widget: 'text', group: 'general');
    }
    final rawPlaceholder = json['placeholder'];
    return CategoryFieldUiHint(
      widget: (json['widget']?.toString() ?? 'text').trim(),
      group: (json['group']?.toString() ?? 'general').trim(),
      placeholder: rawPlaceholder != null
          ? LocalizedNames.fromJson(rawPlaceholder)
          : null,
    );
  }

  final String widget;
  final String group;
  final LocalizedNames? placeholder;

  Map<String, Object?> toJson() => <String, Object?>{
        'widget': widget,
        'group': group,
        if (placeholder != null) 'placeholder': placeholder!.toJson(),
      };
}

/// Single attribute field definition inside [CategorySchema] (`04 §1.7`, `07 §7`).
@immutable
class CategoryFieldDef {
  const CategoryFieldDef({
    required this.key,
    required this.type,
    required this.label,
    required this.requiredForPublish,
    required this.uiHint,
    this.unit,
    this.applicableListingTypes,
    this.validation,
    this.options = const <CategoryFieldOption>[],
  });

  factory CategoryFieldDef.fromJson(Map<String, Object?> json) {
    final key = (json['key']?.toString() ?? '').trim();
    final rawUnit = json['unit'];
    final rawValidation = json['validation'];
    final rawUiHint = json['uiHint'];
    final rawOptions = json['options'];
    final rawApplicable = json['applicableListingTypes'];

    return CategoryFieldDef(
      key: key,
      type: (json['type']?.toString() ?? 'string').trim(),
      label: LocalizedNames.fromJson(json['label'], fallbackEn: key),
      requiredForPublish: json['requiredForPublish'] == true,
      unit: rawUnit is Map<Object?, Object?>
          ? CategoryFieldUnit.fromJson(Map<String, Object?>.from(rawUnit))
          : null,
      applicableListingTypes: rawApplicable is List<Object?>
          ? rawApplicable
              .map((e) => e?.toString().trim() ?? '')
              .where((e) => e.isNotEmpty)
              .toList(growable: false)
          : null,
      validation: rawValidation is Map<Object?, Object?>
          ? CategoryFieldValidation.fromJson(
              Map<String, Object?>.from(rawValidation),
            )
          : null,
      options: rawOptions is List<Object?>
          ? rawOptions
              .whereType<Map<Object?, Object?>>()
              .map(
                (o) => CategoryFieldOption.fromJson(
                  Map<String, Object?>.from(o),
                ),
              )
              .toList(growable: false)
          : const <CategoryFieldOption>[],
      uiHint: rawUiHint is Map<Object?, Object?>
          ? CategoryFieldUiHint.fromJson(Map<String, Object?>.from(rawUiHint))
          : const CategoryFieldUiHint(widget: 'text', group: 'general'),
    );
  }

  final String key;
  final String type;
  final LocalizedNames label;
  final bool requiredForPublish;
  final CategoryFieldUnit? unit;
  final List<String>? applicableListingTypes;
  final CategoryFieldValidation? validation;
  final List<CategoryFieldOption> options;
  final CategoryFieldUiHint uiHint;
}

/// Facet filter configuration driving `SxFacetFilterSheet` and quick chips (`04 §1.7`).
@immutable
class CategoryFacetConfig {
  const CategoryFacetConfig({
    required this.fieldKey,
    required this.filterType,
    required this.priority,
    required this.quickChip,
  });

  factory CategoryFacetConfig.fromJson(Map<String, Object?> json) {
    final rawPriority = json['priority'];
    return CategoryFacetConfig(
      fieldKey: (json['fieldKey']?.toString() ?? '').trim(),
      filterType: (json['filterType']?.toString() ?? 'exact').trim(),
      priority: rawPriority is num ? rawPriority.toInt() : 0,
      quickChip: json['quickChip'] == true,
    );
  }

  final String fieldKey;
  final String filterType;
  final int priority;
  final bool quickChip;
}

/// Card slot formatting template for listing summaries (`04 §1.7`).
@immutable
class CategoryCardSlot {
  const CategoryCardSlot({
    required this.fieldKey,
    required this.formatTemplate,
    this.iconKey,
  });

  factory CategoryCardSlot.fromJson(Map<String, Object?> json) {
    final fieldKey = (json['fieldKey']?.toString() ?? '').trim();
    return CategoryCardSlot(
      fieldKey: fieldKey,
      formatTemplate: LocalizedNames.fromJson(
        json['formatTemplate'],
        fallbackEn: '{{$fieldKey}}',
      ),
      iconKey: json['iconKey']?.toString(),
    );
  }

  final String fieldKey;
  final LocalizedNames formatTemplate;
  final String? iconKey;
}

/// Section group used in either `detailSections[]` or `sellSteps[]` (`04 §1.7`).
@immutable
class CategorySchemaSection {
  const CategorySchemaSection({
    required this.key,
    required this.title,
    required this.fieldKeys,
  });

  factory CategorySchemaSection.fromJson(Map<String, Object?> json) {
    final key =
        (json['id']?.toString() ?? json['stepKey']?.toString() ?? '').trim();
    final rawKeys = json['fieldKeys'];
    return CategorySchemaSection(
      key: key,
      title: LocalizedNames.fromJson(json['title'], fallbackEn: key),
      fieldKeys: rawKeys is List<Object?>
          ? rawKeys
              .map((e) => e?.toString().trim() ?? '')
              .where((e) => e.isNotEmpty)
              .toList(growable: false)
          : const <String>[],
    );
  }

  final String key;
  final LocalizedNames title;
  final List<String> fieldKeys;
}

/// Map pin rendering hint inside [CategorySchema] (`04 §1.7`).
@immutable
class CategoryMapPinTemplate {
  const CategoryMapPinTemplate({
    required this.iconKey,
    required this.showBoundary,
    this.badgeFieldKey,
  });

  factory CategoryMapPinTemplate.fromJson(Map<String, Object?>? json) {
    if (json == null) {
      return const CategoryMapPinTemplate(
        iconKey: 'category',
        showBoundary: false,
      );
    }
    return CategoryMapPinTemplate(
      iconKey: (json['iconKey']?.toString() ?? 'category').trim(),
      showBoundary: json['showBoundary'] == true,
      badgeFieldKey: json['badgeFieldKey']?.toString(),
    );
  }

  final String iconKey;
  final bool showBoundary;
  final String? badgeFieldKey;
}

/// Runtime category schema returned by `GET /v1/categories/:key/schema` (`04 §2.3`, `07 §7`).
@immutable
class CategorySchema {
  const CategorySchema({
    required this.categoryKey,
    required this.modeKey,
    required this.schemaVersion,
    required this.name,
    required this.allowedListingTypes,
    required this.requiresCondition,
    required this.supportsBoundary,
    required this.fairPriceModelKey,
    required this.fields,
    required this.facets,
    required this.cardSlots,
    required this.detailSections,
    required this.sellSteps,
    required this.mapPinTemplate,
    required this.rawJson,
  });

  factory CategorySchema.fromJson(Map<String, Object?> envelopeOrData) {
    Map<String, Object?> json = envelopeOrData;
    final rawData = envelopeOrData['data'];
    if (rawData is Map<Object?, Object?>) {
      json = Map<String, Object?>.from(rawData);
    }

    final categoryKey = (json['categoryKey']?.toString() ?? '').trim();
    final modeKey =
        (json['modeKey']?.toString() ?? categoryKey.split('.').first).trim();
    final rawVersion = json['schemaVersion'];

    final rawAllowedTypes = json['allowedListingTypes'];
    final allowedTypes = rawAllowedTypes is List<Object?>
        ? rawAllowedTypes
            .map((e) => e?.toString().trim() ?? '')
            .where((e) => e.isNotEmpty)
            .toList(growable: false)
        : const <String>['SALE'];

    final rawFields = json['fields'];
    final rawFacets = json['facets'];
    final rawSlots = json['cardSlots'];
    final rawDetails = json['detailSections'];
    final rawSteps = json['sellSteps'];
    final rawPin = json['mapPinTemplate'];

    return CategorySchema(
      categoryKey: categoryKey,
      modeKey: modeKey,
      schemaVersion: rawVersion is num ? rawVersion.toInt() : 1,
      name: LocalizedNames.fromJson(json['name'], fallbackEn: categoryKey),
      allowedListingTypes: List<String>.unmodifiable(allowedTypes),
      requiresCondition: json['requiresCondition'] is bool
          ? json['requiresCondition'] as bool
          : (modeKey != 'real_estate'),
      supportsBoundary:
          json['supportsBoundary'] == true || modeKey == 'real_estate',
      fairPriceModelKey:
          (json['fairPriceModelKey']?.toString() ?? categoryKey).trim(),
      fields: List<CategoryFieldDef>.unmodifiable(
        rawFields is List<Object?>
            ? rawFields
                .whereType<Map<Object?, Object?>>()
                .map(
                  (f) => CategoryFieldDef.fromJson(
                    Map<String, Object?>.from(f),
                  ),
                )
            : const <CategoryFieldDef>[],
      ),
      facets: List<CategoryFacetConfig>.unmodifiable(
        rawFacets is List<Object?>
            ? (rawFacets
                .whereType<Map<Object?, Object?>>()
                .map(
                  (f) => CategoryFacetConfig.fromJson(
                    Map<String, Object?>.from(f),
                  ),
                )
                .toList()
              ..sort((a, b) => a.priority.compareTo(b.priority)))
            : const <CategoryFacetConfig>[],
      ),
      cardSlots: List<CategoryCardSlot>.unmodifiable(
        rawSlots is List<Object?>
            ? rawSlots
                .whereType<Map<Object?, Object?>>()
                .map(
                  (s) => CategoryCardSlot.fromJson(
                    Map<String, Object?>.from(s),
                  ),
                )
            : const <CategoryCardSlot>[],
      ),
      detailSections: List<CategorySchemaSection>.unmodifiable(
        rawDetails is List<Object?>
            ? rawDetails
                .whereType<Map<Object?, Object?>>()
                .map(
                  (d) => CategorySchemaSection.fromJson(
                    Map<String, Object?>.from(d),
                  ),
                )
            : const <CategorySchemaSection>[],
      ),
      sellSteps: List<CategorySchemaSection>.unmodifiable(
        rawSteps is List<Object?>
            ? rawSteps
                .whereType<Map<Object?, Object?>>()
                .map(
                  (s) => CategorySchemaSection.fromJson(
                    Map<String, Object?>.from(s),
                  ),
                )
            : const <CategorySchemaSection>[],
      ),
      mapPinTemplate: rawPin is Map<Object?, Object?>
          ? CategoryMapPinTemplate.fromJson(Map<String, Object?>.from(rawPin))
          : CategoryMapPinTemplate(
              iconKey: 'category',
              showBoundary: modeKey == 'real_estate',
            ),
      rawJson: Map<String, Object?>.unmodifiable(json),
    );
  }

  final String categoryKey;
  final String modeKey;
  final int schemaVersion;
  final LocalizedNames name;
  final List<String> allowedListingTypes;
  final bool requiresCondition;
  final bool supportsBoundary;
  final String fairPriceModelKey;
  final List<CategoryFieldDef> fields;
  final List<CategoryFacetConfig> facets;
  final List<CategoryCardSlot> cardSlots;
  final List<CategorySchemaSection> detailSections;
  final List<CategorySchemaSection> sellSteps;
  final CategoryMapPinTemplate mapPinTemplate;
  final Map<String, Object?> rawJson;

  CategoryFieldDef? fieldByKey(String fieldKey) {
    for (final field in fields) {
      if (field.key == fieldKey) {
        return field;
      }
    }
    return null;
  }

  Map<String, Object?> toJson() => rawJson;
}

/// Fetches `GET /v1/categories/:key/schema` backed by [DiskJsonCache] + ETag /
/// `schemaVersion` revalidation (`07 §3.1`, `07 §7`).
class CategorySchemaNotifier extends FamilyAsyncNotifier<CategorySchema, String> {
  static String cacheKeyFor(String categoryKey) =>
      'category_schema_v1_$categoryKey';

  @override
  Future<CategorySchema> build(String arg) async {
    return _loadOrFetch(arg);
  }

  /// Forces ETag revalidation of the category schema from the server.
  Future<CategorySchema> revalidate() async {
    final next = await _loadOrFetch(arg, forceNetworkCheck: true);
    state = AsyncData<CategorySchema>(next);
    return next;
  }

  Future<CategorySchema> _loadOrFetch(
    String categoryKey, {
    bool forceNetworkCheck = false,
  }) async {
    final diskCache = ref.read(diskJsonCacheProvider);
    final dio = ref.read(apiDioProvider);
    final catalog = ref.read(modeConfigProvider);
    final expectedVersion = catalog.categoryByKey(categoryKey)?.schemaVersion;

    final cacheKey = cacheKeyFor(categoryKey);
    final cachedEntry = await diskCache.read(cacheKey);
    CategorySchema? cachedSchema;
    final cachedData = cachedEntry?.data;
    if (cachedData is Map<Object?, Object?>) {
      cachedSchema = CategorySchema.fromJson(
        Map<String, Object?>.from(cachedData),
      );
    }

    // Fast path: return disk-cached schema immediately if schemaVersion matches
    // and caller did not request a forced ETag network check.
    if (!forceNetworkCheck &&
        cachedSchema != null &&
        expectedVersion != null &&
        cachedSchema.schemaVersion == expectedVersion &&
        cachedEntry?.etag != null) {
      return cachedSchema;
    }

    try {
      final response = await dio.get<Object?>(
        Endpoints.categorySchema(categoryKey),
        options: Options(
          headers: <String, Object?>{
            if (cachedEntry?.etag != null && cachedEntry!.etag!.isNotEmpty)
              'If-None-Match': cachedEntry.etag,
          },
          extra: const <String, Object?>{'skipAuth': true},
          validateStatus: (status) =>
              (status != null && status >= 200 && status < 300) ||
              status == 304,
        ),
      );

      if (response.statusCode == 304 && cachedSchema != null) {
        await diskCache.touchValidated(
          cacheKey,
          etag: response.headers.value('etag') ?? cachedEntry?.etag,
        );
        return cachedSchema;
      }

      final raw = response.data;
      if (raw is Map<Object?, Object?>) {
        final parsed = CategorySchema.fromJson(Map<String, Object?>.from(raw));
        await diskCache.write(
          cacheKey,
          parsed.toJson(),
          etag: response.headers.value('etag'),
          schemaVersion: parsed.schemaVersion,
        );
        return parsed;
      }
    } on Object {
      if (cachedSchema != null) {
        return cachedSchema;
      }
      rethrow;
    }

    if (cachedSchema != null) {
      return cachedSchema;
    }
    throw FormatException(
      'Unable to parse category schema for "$categoryKey".',
    );
  }
}

/// Per-category dynamic schema provider (`GET /v1/categories/:key/schema`).
final categorySchemaProvider = AsyncNotifierProvider.family<
    CategorySchemaNotifier, CategorySchema, String>(
  CategorySchemaNotifier.new,
);
