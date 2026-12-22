import 'dart:async';
import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/mode/mode_key.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';

/// Bilingual (`en` + `ml`) text pair matching `LocalizedTextSchema` (`00 D-24`, `04 §1.7`).
@immutable
class LocalizedNames {
  const LocalizedNames({
    required this.en,
    required this.ml,
  });

  factory LocalizedNames.fromJson(
    Object? rawNames, {
    String fallbackEn = '',
    String? fallbackMl,
  }) {
    if (rawNames is Map<Object?, Object?>) {
      final enVal = rawNames['en']?.toString().trim() ?? '';
      final mlVal = rawNames['ml']?.toString().trim() ?? '';
      final resolvedEn = enVal.isNotEmpty ? enVal : fallbackEn;
      final resolvedMl =
          mlVal.isNotEmpty ? mlVal : (fallbackMl ?? resolvedEn);
      return LocalizedNames(en: resolvedEn, ml: resolvedMl);
    }
    return LocalizedNames(
      en: fallbackEn,
      ml: fallbackMl ?? fallbackEn,
    );
  }

  final String en;
  final String ml;

  String forLocale(Locale locale) =>
      locale.languageCode == 'ml' && ml.isNotEmpty ? ml : en;

  String forLanguageCode(String code) =>
      code.trim().toLowerCase() == 'ml' && ml.isNotEmpty ? ml : en;

  Map<String, Object?> toJson() => <String, Object?>{
        'en': en,
        'ml': ml,
      };

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LocalizedNames && other.en == en && other.ml == ml);

  @override
  int get hashCode => Object.hash(en, ml);
}

/// Lightweight domain representation of a marketplace mode (`00 §4.1`, `04 §1.7`).
@immutable
class ModeDefinition {
  const ModeDefinition({
    required this.key,
    required this.name,
    required this.names,
    required this.descriptions,
    required this.themePrimary,
    required this.iconKey,
    required this.defaultRadiusKm,
    required this.displayOrder,
    required this.enabled,
    required this.isVirtual,
  });

  factory ModeDefinition.fromModeKey(
    SellOxModeKey modeKey, {
    bool? enabled,
  }) {
    return ModeDefinition(
      key: modeKey.wireKey,
      name: modeKey.labelEn,
      names: LocalizedNames(en: modeKey.labelEn, ml: modeKey.labelMl),
      descriptions: LocalizedNames(
        en: modeKey.descriptionEn,
        ml: modeKey.descriptionMl,
      ),
      themePrimary: modeKey.themePrimaryHex,
      iconKey: modeKey.iconKey,
      defaultRadiusKm: modeKey.defaultRadiusKm,
      displayOrder: modeKey.displayOrder,
      enabled: enabled ?? modeKey.isMvp,
      isVirtual: modeKey.isVirtual,
    );
  }

  factory ModeDefinition.fromJson(Map<String, Object?> json) {
    final key = (json['key']?.toString() ?? '').trim();
    final knownKey = SellOxModeKey.tryFromWire(key);
    final rawName = (json['name']?.toString() ?? knownKey?.labelEn ?? key).trim();
    final names = LocalizedNames.fromJson(
      json['names'],
      fallbackEn: rawName,
      fallbackMl: knownKey?.labelMl,
    );
    final descriptions = LocalizedNames.fromJson(
      json['descriptions'],
      fallbackEn: knownKey?.descriptionEn ?? names.en,
      fallbackMl: knownKey?.descriptionMl ?? names.ml,
    );
    final rawRadius = json['defaultRadiusKm'];
    final defaultRadiusKm = rawRadius is num
        ? rawRadius.toInt()
        : (knownKey?.defaultRadiusKm ?? 5);
    final rawOrder = json['displayOrder'];
    final displayOrder = rawOrder is num
        ? rawOrder.toInt()
        : (knownKey?.displayOrder ?? 99);

    return ModeDefinition(
      key: key,
      name: rawName,
      names: names,
      descriptions: descriptions,
      themePrimary: (json['themePrimary']?.toString() ??
              knownKey?.themePrimaryHex ??
              '#4F46E5')
          .trim(),
      iconKey: (json['iconKey']?.toString() ?? knownKey?.iconKey ?? 'category')
          .trim(),
      defaultRadiusKm: defaultRadiusKm,
      displayOrder: displayOrder,
      enabled: json['enabled'] is bool
          ? json['enabled'] as bool
          : (knownKey?.isMvp ?? true),
      isVirtual: json['isVirtual'] is bool
          ? json['isVirtual'] as bool
          : (knownKey?.isVirtual ?? (key == 'all')),
    );
  }

  final String key;
  final String name;
  final LocalizedNames names;
  final LocalizedNames descriptions;
  final String themePrimary;
  final String iconKey;
  final int defaultRadiusKm;
  final int displayOrder;
  final bool enabled;
  final bool isVirtual;

  SellOxModeKey? get modeKey => SellOxModeKey.tryFromWire(key);

  IconData get icon => SellOxModeKey.iconForKey(iconKey);

  String localizedName(Locale locale) => names.forLocale(locale);

  String localizedDescription(Locale locale) => descriptions.forLocale(locale);

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'key': key,
      'name': name,
      'names': names.toJson(),
      'descriptions': descriptions.toJson(),
      'themePrimary': themePrimary,
      'iconKey': iconKey,
      'defaultRadiusKm': defaultRadiusKm,
      'displayOrder': displayOrder,
      'enabled': enabled,
      'isVirtual': isVirtual,
    };
  }
}

/// Lightweight domain summary for a leaf category (`00 §4.2`, `04 §2.3`).
@immutable
class CategorySummary {
  const CategorySummary({
    required this.key,
    required this.parentKey,
    required this.modeKey,
    required this.name,
    required this.names,
    required this.iconKey,
    this.schemaVersion = 1,
    this.enabled = true,
    this.activeCountApprox = 0,
  });

  factory CategorySummary.fromJson(Map<String, Object?> json) {
    final key = (json['key']?.toString() ?? '').trim();
    final modeKey = (json['modeKey']?.toString() ??
            json['parentKey']?.toString() ??
            key.split('.').first)
        .trim();
    final parentKey = (json['parentKey']?.toString() ?? modeKey).trim();
    final name = (json['name']?.toString() ?? key).trim();
    final names = LocalizedNames.fromJson(
      json['names'],
      fallbackEn: name,
    );
    final rawSchemaVersion = json['schemaVersion'];
    final rawCount = json['activeCountApprox'];

    return CategorySummary(
      key: key,
      parentKey: parentKey,
      modeKey: modeKey,
      name: name,
      names: names,
      iconKey: (json['iconKey']?.toString() ?? 'category').trim(),
      schemaVersion: rawSchemaVersion is num ? rawSchemaVersion.toInt() : 1,
      enabled: json['enabled'] != false,
      activeCountApprox: rawCount is num ? rawCount.toInt() : 0,
    );
  }

  final String key;
  final String parentKey;
  final String modeKey;
  final String name;
  final LocalizedNames names;
  final String iconKey;
  final int schemaVersion;
  final bool enabled;
  final int activeCountApprox;

  IconData get icon => SellOxModeKey.iconForKey(iconKey);

  String localizedName(Locale locale) => names.forLocale(locale);

  Map<String, Object?> toJson() {
    return <String, Object?>{
      'key': key,
      'parentKey': parentKey,
      'modeKey': modeKey,
      'name': name,
      'names': names.toJson(),
      'iconKey': iconKey,
      'schemaVersion': schemaVersion,
      'enabled': enabled,
      'activeCountApprox': activeCountApprox,
    };
  }
}

/// Origin of the currently active [ModeCatalog].
enum ModeCatalogSource {
  embeddedSeed,
  assetSeed,
  diskCache,
  network,
}

/// Complete mode & category catalog powering `ModeTopBar`, `ModeSelectorSheet`,
/// Browse category rails, and Sell category pickers (`07 §3.1`).
@immutable
class ModeCatalog {
  ModeCatalog({
    required List<ModeDefinition> modes,
    required List<CategorySummary> categories,
    this.schemaVersion = 1,
    this.modesEtag,
    this.categoriesEtag,
    DateTime? updatedAt,
    DateTime? lastValidatedAt,
    this.source = ModeCatalogSource.embeddedSeed,
  })  : modes = List<ModeDefinition>.unmodifiable(
          List<ModeDefinition>.of(modes)
            ..sort((a, b) => a.displayOrder.compareTo(b.displayOrder)),
        ),
        categories = List<CategorySummary>.unmodifiable(categories),
        categoriesByMode = _indexCategoriesByMode(categories),
        updatedAt = (updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0, isUtc: true))
            .toUtc(),
        lastValidatedAt =
            (lastValidatedAt ?? updatedAt ?? DateTime.fromMillisecondsSinceEpoch(0, isUtc: true))
                .toUtc();

  static const String seedAssetPath = 'assets/seed/modes_bootstrap.json';

  /// Parses `assets/seed/modes_bootstrap.json` structure (`{ schemaVersion, modes, categories }`).
  factory ModeCatalog.fromBootstrapJson(
    Map<String, Object?> json, {
    ModeCatalogSource source = ModeCatalogSource.assetSeed,
    DateTime? timestamp,
    String? modesEtag,
    String? categoriesEtag,
  }) {
    final rawModes = json['modes'];
    final parsedModes = rawModes is List<Object?>
        ? rawModes
            .whereType<Map<Object?, Object?>>()
            .map((m) => ModeDefinition.fromJson(Map<String, Object?>.from(m)))
            .toList(growable: false)
        : SellOxModeKey.mvpModes
            .map(ModeDefinition.fromModeKey)
            .toList(growable: false);

    final rawCategories = json['categories'];
    final parsedCategories = rawCategories is List<Object?>
        ? rawCategories
            .whereType<Map<Object?, Object?>>()
            .map((c) => CategorySummary.fromJson(Map<String, Object?>.from(c)))
            .toList(growable: false)
        : _embeddedSeedCategories;

    final rawVersion = json['schemaVersion'];
    final now = (timestamp ?? DateTime.now()).toUtc();

    return ModeCatalog(
      schemaVersion: rawVersion is num ? rawVersion.toInt() : 1,
      modes: parsedModes,
      categories: parsedCategories,
      modesEtag: modesEtag,
      categoriesEtag: categoriesEtag,
      updatedAt: now,
      lastValidatedAt: now,
      source: source,
    );
  }

  /// Synchronously constructs the 6-MVP-mode, 36-category baseline (`<= 0.5 ms`)
  /// matching `assets/seed/modes_bootstrap.json` so `build()` never blocks UI render.
  factory ModeCatalog.embeddedSeed({DateTime? timestamp}) {
    final now = (timestamp ?? DateTime.now()).toUtc();
    return ModeCatalog(
      schemaVersion: 1,
      modes: SellOxModeKey.mvpModes
          .map(ModeDefinition.fromModeKey)
          .toList(growable: false),
      categories: _embeddedSeedCategories,
      updatedAt: now,
      lastValidatedAt: now,
      source: ModeCatalogSource.embeddedSeed,
    );
  }

  /// Loads and parses bundled `assets/seed/modes_bootstrap.json` from [bundle].
  static Future<ModeCatalog> loadFromSeedAsset({
    AssetBundle? bundle,
    DateTime? timestamp,
  }) async {
    final raw = await (bundle ?? rootBundle).loadString(seedAssetPath);
    final decoded = jsonDecode(raw);
    if (decoded is! Map<Object?, Object?>) {
      throw const FormatException('modes_bootstrap.json root must be a JSON object.');
    }
    return ModeCatalog.fromBootstrapJson(
      Map<String, Object?>.from(decoded),
      source: ModeCatalogSource.assetSeed,
      timestamp: timestamp,
    );
  }

  static Map<String, List<CategorySummary>> _indexCategoriesByMode(
    List<CategorySummary> categories,
  ) {
    final grouped = <String, List<CategorySummary>>{};
    final allEnabled = <CategorySummary>[];

    for (final cat in categories) {
      grouped.putIfAbsent(cat.modeKey, () => <CategorySummary>[]).add(cat);
      if (cat.enabled) {
        allEnabled.add(cat);
      }
    }
    grouped['all'] = allEnabled;

    return Map<String, List<CategorySummary>>.unmodifiable(
      grouped.map(
        (key, list) => MapEntry<String, List<CategorySummary>>(
          key,
          List<CategorySummary>.unmodifiable(list),
        ),
      ),
    );
  }

  final int schemaVersion;
  final List<ModeDefinition> modes;
  final List<CategorySummary> categories;
  final Map<String, List<CategorySummary>> categoriesByMode;
  final String? modesEtag;
  final String? categoriesEtag;
  final DateTime updatedAt;
  final DateTime lastValidatedAt;
  final ModeCatalogSource source;

  /// Enabled selectable modes sorted by `displayOrder` (6 MVP modes by default).
  List<ModeDefinition> get enabledModes =>
      modes.where((m) => m.enabled).toList(growable: false);

  /// Phase 3 "Coming Soon" disabled modes shown in `ModeSelectorSheet`.
  List<ModeDefinition> get comingSoonModes {
    final existingByKey = <String, ModeDefinition>{
      for (final mode in modes) mode.key: mode,
    };
    final list = <ModeDefinition>[];

    for (final mode in modes) {
      if (!mode.enabled) {
        list.add(mode);
      }
    }
    for (final p3 in SellOxModeKey.phase3Modes) {
      if (!existingByKey.containsKey(p3.wireKey)) {
        list.add(ModeDefinition.fromModeKey(p3, enabled: false));
      }
    }
    list.sort((a, b) => a.displayOrder.compareTo(b.displayOrder));
    return List<ModeDefinition>.unmodifiable(list);
  }

  /// Resolves a [ModeDefinition] for [wireKey], falling back to canonical enum metadata.
  ModeDefinition modeForKey(String wireKey) {
    for (final mode in modes) {
      if (mode.key == wireKey) {
        return mode;
      }
    }
    final fallbackKey = SellOxModeKey.fromWire(wireKey);
    return ModeDefinition.fromModeKey(fallbackKey);
  }

  /// Resolves a [ModeDefinition] for [modeKey].
  ModeDefinition modeFor(SellOxModeKey modeKey) => modeForKey(modeKey.wireKey);

  /// Returns all categories belonging to [modeKey] (or all enabled categories for `'all'`).
  List<CategorySummary> categoriesForMode(String modeKey) =>
      categoriesByMode[modeKey] ?? const <CategorySummary>[];

  /// Looks up a single [CategorySummary] by canonical key (e.g. `'motors.bike'`).
  CategorySummary? categoryByKey(String categoryKey) {
    for (final cat in categories) {
      if (cat.key == categoryKey) {
        return cat;
      }
    }
    return null;
  }

  ModeCatalog copyWith({
    int? schemaVersion,
    List<ModeDefinition>? modes,
    List<CategorySummary>? categories,
    String? modesEtag,
    String? categoriesEtag,
    DateTime? updatedAt,
    DateTime? lastValidatedAt,
    ModeCatalogSource? source,
  }) {
    return ModeCatalog(
      schemaVersion: schemaVersion ?? this.schemaVersion,
      modes: modes ?? this.modes,
      categories: categories ?? this.categories,
      modesEtag: modesEtag ?? this.modesEtag,
      categoriesEtag: categoriesEtag ?? this.categoriesEtag,
      updatedAt: updatedAt ?? this.updatedAt,
      lastValidatedAt: lastValidatedAt ?? this.lastValidatedAt,
      source: source ?? this.source,
    );
  }
}

CategorySummary _seedCat(
  String key,
  String modeKey,
  String en,
  String ml,
  String iconKey,
) {
  return CategorySummary(
    key: key,
    parentKey: modeKey,
    modeKey: modeKey,
    name: en,
    names: LocalizedNames(en: en, ml: ml),
    iconKey: iconKey,
  );
}

/// Exact 36 MVP leaf categories mirroring `assets/seed/modes_bootstrap.json` (`00 §4.2`).
final List<CategorySummary> _embeddedSeedCategories =
    List<CategorySummary>.unmodifiable(<CategorySummary>[
  // real_estate (6)
  _seedCat('real_estate.land', 'real_estate', 'Land & Plots', 'ഭൂമിയും പ്ലോട്ടുകളും', 'landscape'),
  _seedCat('real_estate.house', 'real_estate', 'Independent Houses', 'വീടുകൾ', 'home'),
  _seedCat('real_estate.apartment', 'real_estate', 'Apartments & Flats', 'അപ്പാർട്ട്മെന്റുകൾ', 'apartment'),
  _seedCat('real_estate.villa', 'real_estate', 'Villas', 'വില്ലകൾ', 'villa'),
  _seedCat('real_estate.commercial_space', 'real_estate', 'Commercial Spaces', 'വാണിജ്യ കെട്ടിടങ്ങൾ', 'storefront'),
  _seedCat('real_estate.pg_hostel', 'real_estate', 'PG & Hostels', 'പി.ജി & ഹോസ്റ്റലുകൾ', 'hotel'),
  // motors (6)
  _seedCat('motors.car', 'motors', 'Cars', 'കാറുകൾ', 'directions_car'),
  _seedCat('motors.bike', 'motors', 'Motorcycles & Bikes', 'ബൈക്കുകൾ', 'two_wheeler'),
  _seedCat('motors.scooter', 'motors', 'Scooters', 'സ്കൂട്ടറുകൾ', 'electric_scooter'),
  _seedCat('motors.commercial_vehicle', 'motors', 'Commercial Vehicles', 'വാണിജ്യ വാഹനങ്ങൾ', 'local_shipping'),
  _seedCat('motors.bicycle', 'motors', 'Bicycles', 'സൈക്കിളുകൾ', 'pedal_bike'),
  _seedCat('motors.spare_parts', 'motors', 'Spare Parts & Accessories', 'സ്പെയർ പാർട്സ്', 'build'),
  // gadgets (8)
  _seedCat('gadgets.mobile', 'gadgets', 'Mobile Phones', 'മൊബൈൽ ഫോണുകൾ', 'smartphone'),
  _seedCat('gadgets.tablet', 'gadgets', 'Tablets', 'ടാബ്‌ലെറ്റുകൾ', 'tablet_mac'),
  _seedCat('gadgets.laptop', 'gadgets', 'Laptops & Computers', 'ലാപ്‌ടോപ്പുകൾ', 'laptop_mac'),
  _seedCat('gadgets.camera', 'gadgets', 'Cameras & Lenses', 'ക്യാമറകൾ', 'photo_camera'),
  _seedCat('gadgets.smartwatch', 'gadgets', 'Smartwatches & Wearables', 'സ്മാർട്ട് വാച്ചുകൾ', 'watch'),
  _seedCat('gadgets.audio', 'gadgets', 'Audio & Headphones', 'ഓഡിയോ & ഹെഡ്ഫോണുകൾ', 'headphones'),
  _seedCat('gadgets.gaming', 'gadgets', 'Gaming Consoles & Gear', 'ഗെയിമിംഗ്', 'sports_esports'),
  _seedCat('gadgets.accessories', 'gadgets', 'Mobile & Tech Accessories', 'ആക്സസറികൾ', 'cable'),
  // appliances (8)
  _seedCat('appliances.refrigerator', 'appliances', 'Refrigerators', 'ഫ്രിഡ്ജുകൾ', 'kitchen'),
  _seedCat('appliances.washing_machine', 'appliances', 'Washing Machines', 'വാഷിംഗ് മെഷീനുകൾ', 'local_laundry_service'),
  _seedCat('appliances.air_conditioner', 'appliances', 'Air Conditioners', 'എയർ കണ്ടീഷണറുകൾ', 'ac_unit'),
  _seedCat('appliances.television', 'appliances', 'Televisions', 'ടെലിവിഷനുകൾ', 'tv'),
  _seedCat('appliances.microwave', 'appliances', 'Microwaves & Ovens', 'മൈക്രോവേവ് & അവ്നുകൾ', 'microwave'),
  _seedCat('appliances.water_purifier', 'appliances', 'Water Purifiers', 'വാട്ടർ പ്യൂരിഫയറുകൾ', 'water_drop'),
  _seedCat('appliances.kitchen', 'appliances', 'Kitchen Appliances', 'അടുക്കള ഉപകരണങ്ങൾ', 'blender'),
  _seedCat('appliances.other', 'appliances', 'Other Home Appliances', 'മറ്റ് ഗൃഹോപകരണങ്ങൾ', 'electrical_services'),
  // furniture (8)
  _seedCat('furniture.sofa', 'furniture', 'Sofas & Couches', 'സോഫകൾ', 'weekend'),
  _seedCat('furniture.bed', 'furniture', 'Beds & Mattresses', 'കട്ടിലുകളും കിടക്കകളും', 'bed'),
  _seedCat('furniture.wardrobe', 'furniture', 'Wardrobes & Cabinets', 'അലമാരകൾ', 'door_sliding'),
  _seedCat('furniture.dining', 'furniture', 'Dining Tables & Sets', 'ഡൈനിംഗ് ടേബിളുകൾ', 'table_restaurant'),
  _seedCat('furniture.table_chair', 'furniture', 'Tables & Chairs', 'മേശകളും കസേരകളും', 'chair'),
  _seedCat('furniture.office', 'furniture', 'Office Furniture', 'ഓഫീസ് ഫർണിച്ചർ', 'desk'),
  _seedCat('furniture.decor', 'furniture', 'Home Decor & Lighting', 'ഹോം ഡെക്കോർ', 'light'),
  _seedCat('furniture.other', 'furniture', 'Other Furniture', 'മറ്റ് ഫർണിച്ചറുകൾ', 'chair_alt'),
]);

/// Controls whether [ModeConfigNotifier] triggers background SWR automatically on `build()`.
final modeConfigAutoRevalidateProvider = Provider<bool>((ref) => true);

/// Optional preloaded [ModeCatalog] hook for `main.dart` bootstrap or unit tests.
final initialModeCatalogProvider = Provider<ModeCatalog?>((ref) => null);

/// Instant-boot + SWR ETag revalidating controller for `/v1/modes` and `/v1/categories` (`07 §3.1`).
class ModeConfigNotifier extends Notifier<ModeCatalog> {
  static const String modesCacheKey = 'modes_v1';
  static const String categoriesCacheKey = 'categories_v1';

  bool _disposed = false;
  Future<ModeCatalog>? _hydratingFuture;
  Future<ModeCatalog>? _revalidatingFuture;

  @override
  ModeCatalog build() {
    _disposed = false;
    ref.onDispose(() {
      _disposed = true;
    });

    final preloaded = ref.watch(initialModeCatalogProvider);
    final initial = preloaded ?? ModeCatalog.embeddedSeed();

    if (ref.read(modeConfigAutoRevalidateProvider)) {
      unawaited(_bootstrapSwr());
    }

    return initial;
  }

  Future<void> _bootstrapSwr() async {
    await hydrateFromCacheOrSeed();
    if (!_disposed) {
      await revalidate();
    }
  }

  /// Hydrates [ModeCatalog] from [DiskJsonCache] (`modes_v1` + `categories_v1`),
  /// falling back to bundled `assets/seed/modes_bootstrap.json`.
  Future<ModeCatalog> hydrateFromCacheOrSeed({AssetBundle? bundle}) {
    final existing = _hydratingFuture;
    if (existing != null) {
      return existing;
    }
    final future = _doHydrateFromCacheOrSeed(bundle: bundle);
    _hydratingFuture = future;
    return future;
  }

  Future<ModeCatalog> _doHydrateFromCacheOrSeed({AssetBundle? bundle}) async {
    try {
      final diskCache = ref.read(diskJsonCacheProvider);
      final modesEntry = await diskCache.read(modesCacheKey);
      final categoriesEntry = await diskCache.read(categoriesCacheKey);

      final parsedModes = _parseModesList(modesEntry?.data);
      final parsedCategories = _parseCategoriesList(categoriesEntry?.data);

      if (parsedModes != null &&
          parsedModes.isNotEmpty &&
          parsedCategories != null &&
          parsedCategories.isNotEmpty) {
        final hydrated = ModeCatalog(
          modes: parsedModes,
          categories: parsedCategories,
          modesEtag: modesEntry?.etag,
          categoriesEtag: categoriesEntry?.etag,
          updatedAt: modesEntry?.updatedAt ?? DateTime.now().toUtc(),
          lastValidatedAt:
              modesEntry?.lastValidatedAt ?? DateTime.now().toUtc(),
          source: ModeCatalogSource.diskCache,
        );
        return _setState(hydrated);
      }

      try {
        final fromAsset = await ModeCatalog.loadFromSeedAsset(bundle: bundle);
        final merged = ModeCatalog(
          schemaVersion: fromAsset.schemaVersion,
          modes: parsedModes != null && parsedModes.isNotEmpty
              ? parsedModes
              : fromAsset.modes,
          categories: parsedCategories != null && parsedCategories.isNotEmpty
              ? parsedCategories
              : fromAsset.categories,
          modesEtag: modesEntry?.etag,
          categoriesEtag: categoriesEntry?.etag,
          updatedAt: fromAsset.updatedAt,
          lastValidatedAt: fromAsset.lastValidatedAt,
          source: ModeCatalogSource.assetSeed,
        );
        return _setState(merged);
      } on Object {
        return state;
      }
    } finally {
      _hydratingFuture = null;
    }
  }

  /// Background stale-while-revalidate refresh of `GET /v1/modes` and
  /// `GET /v1/categories?mode=all` using `If-None-Match` ETags (`304` handling).
  Future<ModeCatalog> revalidate() async {
    final pendingHydrate = _hydratingFuture;
    if (pendingHydrate != null) {
      await pendingHydrate;
    }

    final inFlight = _revalidatingFuture;
    if (inFlight != null) {
      return inFlight;
    }

    final future = _doRevalidate();
    _revalidatingFuture = future;
    return future;
  }

  Future<ModeCatalog> _doRevalidate() async {
    try {
      final diskCache = ref.read(diskJsonCacheProvider);
      final dio = ref.read(apiDioProvider);
      final current = state;

      List<ModeDefinition> nextModes = current.modes;
      List<CategorySummary> nextCategories = current.categories;
      String? nextModesEtag = current.modesEtag;
      String? nextCategoriesEtag = current.categoriesEtag;
      var networkUpdated = false;
      var touchedValidation = false;

      // 1. Revalidate GET /v1/modes
      try {
        final modesResp = await dio.get<Object?>(
          Endpoints.modes,
          options: Options(
            headers: <String, Object?>{
              if (current.modesEtag != null && current.modesEtag!.isNotEmpty)
                'If-None-Match': current.modesEtag,
            },
            extra: const <String, Object?>{'skipAuth': true},
            validateStatus: _is2xxOr304,
          ),
        );

        if (modesResp.statusCode == 304) {
          final refreshedEtag =
              modesResp.headers.value('etag') ?? current.modesEtag;
          await diskCache.touchValidated(modesCacheKey, etag: refreshedEtag);
          nextModesEtag = refreshedEtag;
          touchedValidation = true;
        } else if (modesResp.statusCode == 200) {
          final parsed = _extractAndParseModes(modesResp.data);
          if (parsed != null && parsed.isNotEmpty) {
            nextModes = parsed;
            nextModesEtag = modesResp.headers.value('etag');
            await diskCache.write(
              modesCacheKey,
              parsed.map((m) => m.toJson()).toList(growable: false),
              etag: nextModesEtag,
            );
            networkUpdated = true;
          }
        }
      } on Object {
        // Keep stale modes on network error.
      }

      // 2. Revalidate GET /v1/categories?mode=all
      try {
        final catsResp = await dio.get<Object?>(
          Endpoints.categories,
          queryParameters: const <String, Object?>{'mode': 'all'},
          options: Options(
            headers: <String, Object?>{
              if (current.categoriesEtag != null &&
                  current.categoriesEtag!.isNotEmpty)
                'If-None-Match': current.categoriesEtag,
            },
            extra: const <String, Object?>{'skipAuth': true},
            validateStatus: _is2xxOr304,
          ),
        );

        if (catsResp.statusCode == 304) {
          final refreshedEtag =
              catsResp.headers.value('etag') ?? current.categoriesEtag;
          await diskCache.touchValidated(
            categoriesCacheKey,
            etag: refreshedEtag,
          );
          nextCategoriesEtag = refreshedEtag;
          touchedValidation = true;
        } else if (catsResp.statusCode == 200) {
          final parsed = _extractAndParseCategories(catsResp.data);
          if (parsed != null && parsed.isNotEmpty) {
            nextCategories = parsed;
            nextCategoriesEtag = catsResp.headers.value('etag');
            await diskCache.write(
              categoriesCacheKey,
              parsed.map((c) => c.toJson()).toList(growable: false),
              etag: nextCategoriesEtag,
            );
            networkUpdated = true;
          }
        }
      } on Object {
        // Keep stale categories on network error.
      }

      final now = DateTime.now().toUtc();
      if (networkUpdated) {
        return _setState(
          current.copyWith(
            modes: nextModes,
            categories: nextCategories,
            modesEtag: nextModesEtag,
            categoriesEtag: nextCategoriesEtag,
            updatedAt: now,
            lastValidatedAt: now,
            source: ModeCatalogSource.network,
          ),
        );
      }

      if (touchedValidation) {
        return _setState(
          current.copyWith(
            modesEtag: nextModesEtag,
            categoriesEtag: nextCategoriesEtag,
            lastValidatedAt: now,
          ),
        );
      }

      return state;
    } finally {
      _revalidatingFuture = null;
    }
  }

  static bool _is2xxOr304(int? status) =>
      (status != null && status >= 200 && status < 300) || status == 304;

  static List<ModeDefinition>? _extractAndParseModes(Object? responseData) {
    if (responseData is Map<Object?, Object?>) {
      return _parseModesList(responseData['data'] ?? responseData['modes']);
    }
    return _parseModesList(responseData);
  }

  static List<ModeDefinition>? _parseModesList(Object? rawList) {
    if (rawList is! List<Object?>) {
      return null;
    }
    return rawList
        .whereType<Map<Object?, Object?>>()
        .map((item) => ModeDefinition.fromJson(Map<String, Object?>.from(item)))
        .where((m) => m.key.isNotEmpty)
        .toList(growable: false);
  }

  static List<CategorySummary>? _extractAndParseCategories(
    Object? responseData,
  ) {
    if (responseData is Map<Object?, Object?>) {
      return _parseCategoriesList(
        responseData['data'] ?? responseData['categories'],
      );
    }
    return _parseCategoriesList(responseData);
  }

  static List<CategorySummary>? _parseCategoriesList(Object? rawList) {
    if (rawList is! List<Object?>) {
      return null;
    }
    return rawList
        .whereType<Map<Object?, Object?>>()
        .map((item) => CategorySummary.fromJson(Map<String, Object?>.from(item)))
        .where((c) => c.key.isNotEmpty)
        .toList(growable: false);
  }

  ModeCatalog _setState(ModeCatalog next) {
    if (!_disposed) {
      state = next;
    }
    return next;
  }
}

/// Global instant-boot SWR mode and category catalog provider (`07 §3.1`).
final modeConfigProvider = NotifierProvider<ModeConfigNotifier, ModeCatalog>(
  ModeConfigNotifier.new,
);
