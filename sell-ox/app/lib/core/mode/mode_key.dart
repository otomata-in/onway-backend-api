import 'package:flutter/material.dart';

/// All 11 canonical Sell-Ox marketplace modes (`00 §4.1`, `06 §2.2`).
///
/// Includes the 6 MVP modes (`all`, `real_estate`, `motors`, `gadgets`,
/// `appliances`, `furniture`) and the 5 Phase 3 expansion modes (`fashion`,
/// `hobbies`, `pets`, `commercial`, `free`).
enum SellOxModeKey {
  all(
    wireKey: 'all',
    defaultRadiusKm: 5,
    themePrimaryHex: '#4F46E5',
    iconKey: 'ox_all',
    icon: Icons.grid_view_rounded,
    labelEn: 'All Items',
    labelMl: 'എല്ലാം',
    descriptionEn: 'Everything nearby across categories',
    descriptionMl: 'സമീപത്തുള്ള എല്ലാ ഇനങ്ങളും',
    isMvp: true,
    isVirtual: true,
    displayOrder: 0,
  ),
  realEstate(
    wireKey: 'real_estate',
    defaultRadiusKm: 10,
    themePrimaryHex: '#059669',
    iconKey: 'home_work',
    icon: Icons.home_work_rounded,
    labelEn: 'Real Estate',
    labelMl: 'റിയൽ എസ്റ്റേറ്റ്',
    descriptionEn: 'Plots, houses, flats & rentals',
    descriptionMl: 'ഭൂമി, വീടുകൾ, ഫ്ലാറ്റുകൾ & വാടക',
    isMvp: true,
    isVirtual: false,
    displayOrder: 1,
  ),
  motors(
    wireKey: 'motors',
    defaultRadiusKm: 15,
    themePrimaryHex: '#DC2626',
    iconKey: 'directions_car',
    icon: Icons.directions_car_rounded,
    labelEn: 'Motors',
    labelMl: 'വാഹനങ്ങൾ',
    descriptionEn: 'Cars, bikes, scooters & parts',
    descriptionMl: 'കാറുകൾ, ബൈക്കുകൾ & സ്പെയർ പാർട്സ്',
    isMvp: true,
    isVirtual: false,
    displayOrder: 2,
  ),
  gadgets(
    wireKey: 'gadgets',
    defaultRadiusKm: 5,
    themePrimaryHex: '#7C3AED',
    iconKey: 'smartphone',
    icon: Icons.smartphone_rounded,
    labelEn: 'Mobiles & Gadgets',
    labelMl: 'മൊബൈൽ & ഗാഡ്ജറ്റുകൾ',
    descriptionEn: 'Phones, laptops, cameras & audio',
    descriptionMl: 'ഫോണുകൾ, ലാപ്‌ടോപ്പുകൾ & ക്യാമറകൾ',
    isMvp: true,
    isVirtual: false,
    displayOrder: 3,
  ),
  appliances(
    wireKey: 'appliances',
    defaultRadiusKm: 5,
    themePrimaryHex: '#0891B2',
    iconKey: 'kitchen',
    icon: Icons.kitchen_rounded,
    labelEn: 'Home Appliances',
    labelMl: 'ഗൃഹോപകരണങ്ങൾ',
    descriptionEn: 'Fridges, ACs, TVs & kitchen gear',
    descriptionMl: 'ഫ്രിഡ്ജ്, എസി, ടിവി & അടുക്കള ഉപകരണങ്ങൾ',
    isMvp: true,
    isVirtual: false,
    displayOrder: 4,
  ),
  furniture(
    wireKey: 'furniture',
    defaultRadiusKm: 5,
    themePrimaryHex: '#B45309',
    iconKey: 'chair',
    icon: Icons.chair_rounded,
    labelEn: 'Furniture & Home',
    labelMl: 'ഫർണിച്ചർ',
    descriptionEn: 'Sofas, beds, tables & home decor',
    descriptionMl: 'സോഫ, കട്ടിൽ, മേശകൾ & ഹോം ഡെക്കോർ',
    isMvp: true,
    isVirtual: false,
    displayOrder: 5,
  ),
  fashion(
    wireKey: 'fashion',
    defaultRadiusKm: 5,
    themePrimaryHex: '#DB2777',
    iconKey: 'checkroom',
    icon: Icons.checkroom_rounded,
    labelEn: 'Fashion & Lifestyle',
    labelMl: 'ഫാഷൻ',
    descriptionEn: 'Apparel, watches & accessories',
    descriptionMl: 'വസ്ത്രങ്ങൾ, വാച്ചുകൾ & ആക്സസറികൾ',
    isMvp: false,
    isVirtual: false,
    displayOrder: 6,
  ),
  hobbies(
    wireKey: 'hobbies',
    defaultRadiusKm: 10,
    themePrimaryHex: '#0D9488',
    iconKey: 'sports_esports',
    icon: Icons.sports_esports_rounded,
    labelEn: 'Hobbies, Books & Sports',
    labelMl: 'ഹോബികൾ',
    descriptionEn: 'Books, instruments & sports gear',
    descriptionMl: 'പുസ്തകങ്ങൾ, സംഗീത ഉപകരണങ്ങൾ & സ്പോർട്സ്',
    isMvp: false,
    isVirtual: false,
    displayOrder: 7,
  ),
  pets(
    wireKey: 'pets',
    defaultRadiusKm: 15,
    themePrimaryHex: '#D97706',
    iconKey: 'pets',
    icon: Icons.pets_rounded,
    labelEn: 'Pets & Supplies',
    labelMl: 'വളർത്തുമൃഗങ്ങൾ',
    descriptionEn: 'Pet supplies & accessories',
    descriptionMl: 'വളർത്തുമൃഗങ്ങളും അനുബന്ധ സാധനങ്ങളും',
    isMvp: false,
    isVirtual: false,
    displayOrder: 8,
  ),
  commercial(
    wireKey: 'commercial',
    defaultRadiusKm: 25,
    themePrimaryHex: '#475569',
    iconKey: 'factory',
    icon: Icons.factory_rounded,
    labelEn: 'Commercial & Industrial',
    labelMl: 'വ്യാവസായികം',
    descriptionEn: 'Shop equipment & machinery',
    descriptionMl: 'വ്യാവസായിക ഉപകരണങ്ങളും മെഷിനറികളും',
    isMvp: false,
    isVirtual: false,
    displayOrder: 9,
  ),
  free(
    wireKey: 'free',
    defaultRadiusKm: 3,
    themePrimaryHex: '#16A34A',
    iconKey: 'card_giftcard',
    icon: Icons.card_giftcard_rounded,
    labelEn: 'Free & Giveaway',
    labelMl: 'സൗജന്യം',
    descriptionEn: 'Community giveaways at zero cost',
    descriptionMl: 'സൗജന്യമായി കൈമാറുന്ന ഇനങ്ങൾ',
    isMvp: false,
    isVirtual: false,
    displayOrder: 10,
  );

  const SellOxModeKey({
    required this.wireKey,
    required this.defaultRadiusKm,
    required this.themePrimaryHex,
    required this.iconKey,
    required this.icon,
    required this.labelEn,
    required this.labelMl,
    required this.descriptionEn,
    required this.descriptionMl,
    required this.isMvp,
    required this.isVirtual,
    required this.displayOrder,
  });

  final String wireKey;
  final int defaultRadiusKm;
  final String themePrimaryHex;
  final String iconKey;
  final IconData icon;
  final String labelEn;
  final String labelMl;
  final String descriptionEn;
  final String descriptionMl;
  final bool isMvp;
  final bool isVirtual;
  final int displayOrder;

  /// The 6 enabled MVP modes (`00 §4.1`).
  static const List<SellOxModeKey> mvpModes = <SellOxModeKey>[
    SellOxModeKey.all,
    SellOxModeKey.realEstate,
    SellOxModeKey.motors,
    SellOxModeKey.gadgets,
    SellOxModeKey.appliances,
    SellOxModeKey.furniture,
  ];

  /// The 5 Phase 3 "Coming Soon" modes (`00 §4.1`).
  static const List<SellOxModeKey> phase3Modes = <SellOxModeKey>[
    SellOxModeKey.fashion,
    SellOxModeKey.hobbies,
    SellOxModeKey.pets,
    SellOxModeKey.commercial,
    SellOxModeKey.free,
  ];

  /// Looks up a [SellOxModeKey] by canonical wire key (`real_estate`, etc.),
  /// returning `null` if unknown.
  static SellOxModeKey? tryFromWire(String? rawKey) {
    if (rawKey == null || rawKey.isEmpty) {
      return null;
    }
    final normalized = rawKey.trim().toLowerCase();
    for (final candidate in SellOxModeKey.values) {
      if (candidate.wireKey == normalized) {
        return candidate;
      }
    }
    return null;
  }

  /// Resolves a [SellOxModeKey] by wire key, defaulting to [fallback] (`all`).
  static SellOxModeKey fromWire(
    String? rawKey, {
    SellOxModeKey fallback = SellOxModeKey.all,
  }) {
    return tryFromWire(rawKey) ?? fallback;
  }

  /// Maps server/seed `iconKey` strings across modes and categories to Material [IconData].
  static IconData iconForKey(String? rawIconKey) {
    return switch (rawIconKey?.trim()) {
      'ox_all' => Icons.grid_view_rounded,
      'home_work' => Icons.home_work_rounded,
      'directions_car' => Icons.directions_car_rounded,
      'smartphone' => Icons.smartphone_rounded,
      'kitchen' => Icons.kitchen_rounded,
      'chair' => Icons.chair_rounded,
      'checkroom' => Icons.checkroom_rounded,
      'sports_esports' => Icons.sports_esports_rounded,
      'pets' => Icons.pets_rounded,
      'factory' => Icons.factory_rounded,
      'card_giftcard' => Icons.card_giftcard_rounded,
      'landscape' => Icons.landscape_rounded,
      'home' => Icons.home_rounded,
      'apartment' => Icons.apartment_rounded,
      'villa' => Icons.villa_rounded,
      'storefront' => Icons.storefront_rounded,
      'hotel' => Icons.hotel_rounded,
      'two_wheeler' => Icons.two_wheeler_rounded,
      'electric_scooter' => Icons.electric_scooter_rounded,
      'local_shipping' => Icons.local_shipping_rounded,
      'pedal_bike' => Icons.pedal_bike_rounded,
      'build' => Icons.build_rounded,
      'tablet_mac' => Icons.tablet_mac_rounded,
      'laptop_mac' => Icons.laptop_mac_rounded,
      'photo_camera' => Icons.photo_camera_rounded,
      'watch' => Icons.watch_rounded,
      'headphones' => Icons.headphones_rounded,
      'cable' => Icons.cable_rounded,
      'local_laundry_service' => Icons.local_laundry_service_rounded,
      'ac_unit' => Icons.ac_unit_rounded,
      'tv' => Icons.tv_rounded,
      'microwave' => Icons.microwave_rounded,
      'water_drop' => Icons.water_drop_rounded,
      'blender' => Icons.blender_rounded,
      'electrical_services' => Icons.electrical_services_rounded,
      'weekend' => Icons.weekend_rounded,
      'bed' => Icons.bed_rounded,
      'door_sliding' => Icons.door_sliding_rounded,
      'table_restaurant' => Icons.table_restaurant_rounded,
      'desk' => Icons.desk_rounded,
      'light' => Icons.light_rounded,
      'chair_alt' => Icons.chair_alt_rounded,
      _ => Icons.category_rounded,
    };
  }

  /// Localized mode label for [locale] (`en` or `ml`, never uppercased per `06 §3.1`).
  String labelForLocale(Locale locale) =>
      locale.languageCode == 'ml' ? labelMl : labelEn;

  /// Localized mode subtitle description for [locale] (`en` or `ml`).
  String descriptionForLocale(Locale locale) =>
      locale.languageCode == 'ml' ? descriptionMl : descriptionEn;
}
