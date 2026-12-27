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

  static final List<({RegExp pattern, String mode, String category})> _rules =
      <({RegExp pattern, String mode, String category})>[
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
        r'\b(ipad|galaxy\s+tab|tablet|dslr|mirrorless|gopro|playstation|ps5|ps4|xbox|nintendo\s+switch|airpods|smartwatch|apple\s+watch)\b',
        caseSensitive: false,
      ),
      mode: 'gadgets',
      category: 'gadgets.accessories',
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
        r'\b(refrigerator|fridge|washing\s+machine|split\s+ac|window\s+ac|air\s+conditioner|microwave\s+oven|water\s+purifier|smart\s+tv|oled\s+tv|led\s+tv)\b',
        caseSensitive: false,
      ),
      mode: 'appliances',
      category: 'appliances.other',
    ),
    (
      pattern: RegExp(
        r'\b(sofa\s+set|recliner|king\s+size\s+bed|queen\s+size\s+bed|wardrobe|almirah|dining\s+table|study\s+table|office\s+chair|bookshelf)\b',
        caseSensitive: false,
      ),
      mode: 'furniture',
      category: 'furniture.other',
    ),
    (
      pattern: RegExp(
        r'\b(puppy|puppies|kitten|kittens|labrador|golden\s+retriever|persian\s+cat|german\s+shepherd|aquarium\s+fish|shih\s+tzu)\b',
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
    if (active.isEmpty || active == 'all' || active == 'free') {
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

