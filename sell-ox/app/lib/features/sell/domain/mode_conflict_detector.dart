/// Detected mismatch between the seller's active wizard mode and the item
/// described in their title/notes.
class ModeConflictMatch {
  const ModeConflictMatch({
    required this.suggestedModeKey,
    required this.suggestedCategoryKey,
    required this.suggestedModeLabel,
  });

  final String suggestedModeKey;
  final String suggestedCategoryKey;
  final String suggestedModeLabel;
}

/// Fast, offline heuristic detector that catches obvious mode conflicts during
/// manual listing creation (e.g., posting an iPhone or car while in Real Estate)
/// without false-positives on legitimate cross-mentions like "shop for mobile store".
abstract final class ModeConflictDetector {
  static const Map<String, String> modeLabels = <String, String>{
    'real_estate': 'Real Estate',
    'motors': 'Motors',
    'gadgets': 'Mobiles & Gadgets',
    'appliances': 'Home Appliances',
    'furniture': 'Furniture',
    'fashion': 'Fashion',
    'commercial': 'Commercial',
    'hobbies': 'Hobbies & Sports',
    'pets': 'Pets',
    'free': 'Free / Giveaway',
  };

  static String labelForMode(String modeKey) =>
      modeLabels[modeKey] ?? modeKey;

  static final RegExp _realEstateGuard = RegExp(
    r'\b(plot|plots|cent|cents|acre|acres|sqft|sq\.?\s*ft|bhk|villa|apartment|flat|house|land|property|commercial\s+space|shop\s+for|office\s+space|pg|hostel|penthouse|duplex|godown|warehouse)\b',
    caseSensitive: false,
  );

  static final RegExp _freeGiveawayPattern = RegExp(
    r'\b(giveaway|free\s+pickup|free\s+to\s+pick\s+up|donating\s+for\s+free|giving\s+away\s+for\s+free|free\s+giveaway)\b',
    caseSensitive: false,
  );

  static final RegExp _pricedSalePattern = RegExp(
    r'(?:₹|rs\.?|inr)\s*\d+|\b\d+(?:\.\d+)?\s*(?:k|lakh|lakhs|lac|lacs|crore|crores|cr)\b|\b(?:lakh|lakhs|crore|crores)\b|\b(?:price|asking|selling\s+for|for\s+sale\s+at|rate)\s*[:\-]?\s*(?:₹|rs\.?|inr)?\s*\d+|\b\d{1,3}(?:,\d{2,3})+\b|\b[1-9]\d{4,}\b(?!\s*(?:gb|mb|tb|mah|watt|w|ml|gm|g|kg|km|kms|cc|sqft|mm|cm|hz)\b)',
    caseSensitive: false,
  );

  static final List<({RegExp pattern, String mode, String category})> _rules =
      <({RegExp pattern, String mode, String category})>[
    (
      pattern: _freeGiveawayPattern,
      mode: 'free',
      category: 'free.household',
    ),
    (
      pattern: RegExp(
        r'\b(iphone|samsung\s+galaxy|oneplus|redmi|xiaomi|realme|pixel\s+\d|vivo\s+v|oppo\s+reno|iqoo|nothing\s+phone|smartphone|mobile\s+phone)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.mobile',
    ),
    (
      pattern: RegExp(
        r'\b(macbook|laptop|thinkpad|dell\s+latitude|dell\s+xps|hp\s+pavilion|hp\s+elitebook|asus\s+rog|lenovo\s+ideapad|chromebook|i5\s+\d+th|i7\s+\d+th|ryzen\s+\d)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.laptop',
    ),
    (
      pattern: RegExp(
        r'\b(ipad|galaxy\s+tab|tablet)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.tablet',
    ),
    (
      pattern: RegExp(
        r'\b(dslr|mirrorless|gopro|camera)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.camera',
    ),
    (
      pattern: RegExp(
        r'\b(playstation|ps5|ps4|xbox|nintendo\s+switch)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.gaming',
    ),
    (
      pattern: RegExp(
        r'\b(smartwatch|apple\s+watch|galaxy\s+watch)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.smartwatch',
    ),
    (
      pattern: RegExp(
        r'\b(airpods|headphones?|earbuds|earphones|bluetooth\s+speaker|soundbar)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.audio',
    ),
    (
      pattern: RegExp(
        r'\b(maruti|hyundai|tata\s+nexon|mahindra|honda\s+city|toyota\s+innova|kia\s+seltos|swift\s+vxi|swift\s+zxi|baleno|creta|fortuner|sedan|suv|hatchback)\b',
        caseSensitive: false,
      ),
      mode: 'motors',
      category: 'motors.car',
    ),
    (
      pattern: RegExp(
        r'\b(royal\s+enfield|activa|jupiter|access\s+125|pulsar|duke\s+\d+|yamaha\s+r15|mt[\s-]?15|splendor|bullet\s+350|scooter|motorcycle|motorbike)\b',
        caseSensitive: false,
      ),
      mode: 'motors',
      category: 'motors.bike',
    ),
    (
      pattern: RegExp(
        r'\b(cnc|generator|dg\s+set|excavator|jcb|lathe\s+machine|welding\s+machine)\b',
        caseSensitive: false,
      ),
      mode: 'commercial',
      category: 'commercial.machinery',
    ),
    (
      pattern: RegExp(
        r'\b(commercial\s+kitchen|restaurant\s+equipment|bakery\s+oven|deep\s+fryer|hotel\s+equipment)\b',
        caseSensitive: false,
      ),
      mode: 'commercial',
      category: 'commercial.restaurant_kitchen',
    ),
    (
      pattern: RegExp(
        r'\b(wholesale\s+lot|bulk\s+lot|surplus\s+stock|liquidation\s+stock)\b',
        caseSensitive: false,
      ),
      mode: 'commercial',
      category: 'commercial.wholesale_lot',
    ),
    (
      pattern: RegExp(
        r'\b(clinic\s+equipment|dental\s+chair|hospital\s+bed|medical\s+equipment|autoclave)\b',
        caseSensitive: false,
      ),
      mode: 'commercial',
      category: 'commercial.medical_clinic',
    ),
    (
      pattern: RegExp(
        r'\b(tractor|power\s+tiller|tiller|rotavator|harvester)\b',
        caseSensitive: false,
      ),
      mode: 'commercial',
      category: 'commercial.agricultural',
    ),
    (
      pattern: RegExp(
        r'\b(refrigerator|fridge)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.refrigerator',
    ),
    (
      pattern: RegExp(
        r'\b(washing\s+machine)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.washing_machine',
    ),
    (
      pattern: RegExp(
        r'\b(split\s+ac|window\s+ac|inverter\s+ac|air\s+conditioner|ac)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.air_conditioner',
    ),
    (
      pattern: RegExp(
        r'\b(smart\s+tv|oled\s+tv|led\s+tv|qled\s+tv|television|tv)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.television',
    ),
    (
      pattern: RegExp(
        r'\b(microwave\s+oven|microwave)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.microwave',
    ),
    (
      pattern: RegExp(
        r'\b(water\s+purifier)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.water_purifier',
    ),
    (
      pattern: RegExp(
        r'\b(sofa\s+set|sofa|recliner|couch)\b',
        caseSensitive: false,
      ),
      mode: 'furniture',
      category: 'furniture.sofa',
    ),
    (
      pattern: RegExp(
        r'\b(king\s+size\s+bed|queen\s+size\s+bed|double\s+bed|single\s+bed|bunk\s+bed|mattress)\b|(?<!hospital\s)\bbed\b',
        caseSensitive: false,
      ),
      mode: 'furniture',
      category: 'furniture.bed',
    ),
    (
      pattern: RegExp(
        r'\b(wardrobe|almirah)\b',
        caseSensitive: false,
      ),
      mode: 'furniture',
      category: 'furniture.wardrobe',
    ),
    (
      pattern: RegExp(
        r'\b(dining\s+table)\b',
        caseSensitive: false,
      ),
      mode: 'furniture',
      category: 'furniture.dining',
    ),
    (
      pattern: RegExp(
        r'\b(study\s+table|office\s+chair|bookshelf)\b',
        caseSensitive: false,
      ),
      mode: 'furniture',
      category: 'furniture.table_chair',
    ),
    (
      pattern: RegExp(
        r'\b(saree|lehenga|kurti|kurta|salwar|sherwani)\b',
        caseSensitive: false,
      ),
      mode: 'fashion',
      category: 'fashion.ethnic_bridal',
    ),
    (
      pattern: RegExp(
        r'\b(sneakers|running\s+shoes|formal\s+shoes|heels|loafers)\b',
        caseSensitive: false,
      ),
      mode: 'fashion',
      category: 'fashion.footwear',
    ),
    (
      pattern: RegExp(
        r'\b(handbag|tote\s+bag|sling\s+bag|clutch\s+bag)\b',
        caseSensitive: false,
      ),
      mode: 'fashion',
      category: 'fashion.bags_accessories',
    ),
    (
      pattern: RegExp(
        r'\b(wristwatch|analog\s+watch|watch)\b',
        caseSensitive: false,
      ),
      mode: 'fashion',
      category: 'fashion.watches',
    ),
    (
      pattern: RegExp(
        r'\b(dress|gown)\b',
        caseSensitive: false,
      ),
      mode: 'fashion',
      category: 'fashion.womens',
    ),
    (
      pattern: RegExp(
        r'\b(jacket|blazer)\b',
        caseSensitive: false,
      ),
      mode: 'fashion',
      category: 'fashion.mens',
    ),
    (
      pattern: RegExp(
        r'\b(guitar|piano|violin|ukulele|harmonium|tabla)\b|(?<!(?:gaming|mechanical|wireless|bluetooth|usb|pc|laptop)\s)\bkeyboard\b',
        caseSensitive: false,
      ),
      mode: 'hobbies',
      category: 'hobbies.musical_instruments',
    ),
    (
      pattern: RegExp(
        r'\b(cricket\s+bat|badminton|dumbbells?|treadmill|exercise\s+bike)\b',
        caseSensitive: false,
      ),
      mode: 'hobbies',
      category: 'hobbies.sports_fitness',
    ),
    (
      pattern: RegExp(
        r'\b(books?|novels?|textbooks?|ncert)\b',
        caseSensitive: false,
      ),
      mode: 'hobbies',
      category: 'hobbies.books',
    ),
    (
      pattern: RegExp(
        r'\b(bicycle|mountain\s+bike|road\s+bike)\b|(?<!(?:wash|washing|spin|rinse|life|billing)\s)\bcycle\b',
        caseSensitive: false,
      ),
      mode: 'hobbies',
      category: 'hobbies.cycles_outdoor',
    ),
    (
      pattern: RegExp(
        r'\b(board\s+games?|chess\s+board|carrom\s+board)\b',
        caseSensitive: false,
      ),
      mode: 'hobbies',
      category: 'hobbies.board_games',
    ),
    (
      pattern: RegExp(
        r'\b(oil\s+painting|canvas\s+painting|painting)\b',
        caseSensitive: false,
      ),
      mode: 'hobbies',
      category: 'hobbies.art_collectibles',
    ),
    (
      pattern: RegExp(
        r'\b(persian\s+cat|kittens?|cats?)\b',
        caseSensitive: false,
      ),
      mode: 'pets',
      category: 'pets.cats',
    ),
    (
      pattern: RegExp(
        r'\b(aquarium|aquarium\s+fish|fish)\b',
        caseSensitive: false,
      ),
      mode: 'pets',
      category: 'pets.fish_aquarium',
    ),
    (
      pattern: RegExp(
        r'\b(puppy|puppies|labrador|golden\s+retriever|german\s+shepherd|shih\s+tzu)\b',
        caseSensitive: false,
      ),
      mode: 'pets',
      category: 'pets.dogs',
    ),
  ];

  /// Returns a [ModeConflictMatch] if [title]/[description] strongly belong to a
  /// different mode than [currentModeKey], or `null` if aligned/ambiguous.
  static ModeConflictMatch? detectMismatch({
    required String currentModeKey,
    required String title,
    String description = '',
  }) {
    final active = currentModeKey.trim().toLowerCase();
    if (active.isEmpty || active == 'all') {
      return null;
    }
    final combined = '${title.trim()} ${description.trim()}'.trim();
    if (combined.length < 4) {
      return null;
    }

    // If user is in a non-real-estate mode but clearly describing land/property:
    if (active != 'real_estate' && _realEstateGuard.hasMatch(title)) {
      final isPlot = RegExp(
        r'\b(plot|plots|cent|cents|acre|acres|land)\b',
        caseSensitive: false,
      ).hasMatch(title);
      return ModeConflictMatch(
        suggestedModeKey: 'real_estate',
        suggestedCategoryKey: isPlot ? 'real_estate.land' : 'real_estate.house',
        suggestedModeLabel: labelForMode('real_estate'),
      );
    }

    // Avoid false positives when the user is legitimately posting real estate
    // (e.g. "Commercial space ideal for mobile shop" or "Villa with car parking").
    if (active == 'real_estate' && _realEstateGuard.hasMatch(combined)) {
      return null;
    }

    // Check title first (highest signal), then description only if title is short.
    final scanText = title.trim().length >= 8 ? title : combined;

    // In free mode, allow legitimate giveaways (household items, books, furniture,
    // etc.) unless the seller clearly mentions a sale price or a vehicle sale.
    if (active == 'free') {
      final hasPricedSale = _pricedSalePattern.hasMatch(combined);
      final isExplicitGiveaway = _freeGiveawayPattern.hasMatch(combined);
      if (hasPricedSale) {
        for (final rule in _rules) {
          if (rule.mode != 'free' && rule.pattern.hasMatch(scanText)) {
            return ModeConflictMatch(
              suggestedModeKey: rule.mode,
              suggestedCategoryKey: rule.category,
              suggestedModeLabel: labelForMode(rule.mode),
            );
          }
        }
      }
      if (!isExplicitGiveaway) {
        for (final rule in _rules) {
          if (rule.mode == 'motors' && rule.pattern.hasMatch(scanText)) {
            return ModeConflictMatch(
              suggestedModeKey: rule.mode,
              suggestedCategoryKey: rule.category,
              suggestedModeLabel: labelForMode(rule.mode),
            );
          }
        }
      }
      return null;
    }

    for (final rule in _rules) {
      if (rule.mode != active && rule.pattern.hasMatch(scanText)) {
        return ModeConflictMatch(
          suggestedModeKey: rule.mode,
          suggestedCategoryKey: rule.category,
          suggestedModeLabel: labelForMode(rule.mode),
        );
      }
    }

    return null;
  }
}

