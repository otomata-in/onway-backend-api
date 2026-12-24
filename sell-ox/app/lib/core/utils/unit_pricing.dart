import 'package:flutter/widgets.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/core/utils/inr_formatter.dart';

/// Seller entry basis in Step 4 of the Sell Wizard.
enum PricingInputBasis {
  perUnit,
  total,
}

/// Canonical unit-pricing classification mirroring `@sellox/contracts` `unitPricing.ts`.
enum CategoryPricingKind {
  /// Per-unit rate is a primary market quote (`real_estate.land` per cent, `commercial.wholesale_lot` per unit).
  primaryUnit,

  /// Total price is primary with derived area rate (`real_estate.{house,apartment,villa}` on SALE, `real_estate.commercial_space`).
  areaRate,

  /// Strictly single discrete product (`gadgets.*`, `motors.*`, `appliances.*`, `furniture.*`, `fashion.*`, `hobbies.*`, `pets.*`, `free.*`).
  none,
}

/// Resolved per-unit pricing metadata for cards, detail hero, My Listings, and Sell Wizard.
@immutable
class ResolvedUnitPrice {
  const ResolvedUnitPrice({
    required this.kind,
    required this.valueInr,
    required this.unit,
    required this.unitPlural,
    required this.isPrimaryUnitRate,
    required this.compactFormatted,
    required this.exactFormatted,
    required this.pinFormatted,
    this.quantity,
  });

  final CategoryPricingKind kind;
  final int valueInr;
  final String unit;
  final String unitPlural;
  final double? quantity;
  final bool isPrimaryUnitRate;
  final String compactFormatted;
  final String exactFormatted;
  final String pinFormatted;
}

/// Pure Dart 1-for-1 mirror of `packages/contracts/src/unitPricing.ts`.
abstract final class UnitPricingResolver {
  static const List<String> _singleItemModePrefixes = <String>[
    'gadgets.',
    'motors.',
    'appliances.',
    'furniture.',
    'fashion.',
    'hobbies.',
    'free.',
  ];

  static const Set<String> _livePetCategories = <String>{
    'pets.dogs',
    'pets.cats',
    'pets.fish_aquarium',
    'pets.birds_legal',
    'pets.adoption',
  };

  static const List<String> areaUnitOptions = <String>[
    'cents',
    'acres',
    'sqft',
    'sqm',
  ];

  static const List<String> lotUnitOptions = <String>[
    'unit',
    'piece',
    'pack',
    'box',
    'kg',
    'ton',
    'litre',
    'meter',
  ];

  static double? toPositiveDouble(Object? val) {
    if (val is num) {
      final d = val.toDouble();
      if (d.isFinite && d > 0) return d;
      return null;
    }
    if (val is String) {
      final trimmed = val.trim();
      if (trimmed.isEmpty) return null;
      final parsed = double.tryParse(trimmed);
      if (parsed != null && parsed.isFinite && parsed > 0) {
        return parsed;
      }
    }
    return null;
  }

  static int? toPositiveInt(Object? val) {
    final d = toPositiveDouble(val);
    if (d == null) return null;
    final rounded = d.round();
    return rounded > 0 ? rounded : null;
  }

  static String _trimTrailingZeros(String fixed) {
    if (!fixed.contains('.')) return fixed;
    return fixed
        .replaceFirst(RegExp(r'\.0+$'), '')
        .replaceFirstMapped(RegExp(r'(\.\d*[1-9])0+$'), (m) => m.group(1)!);
  }

  /// Exact Indian-grouped rupee string (`₹7,50,000`, `₹4,533`).
  static String formatExactUnitInr(num amountInr) {
    final rounded = amountInr.round().clamp(0, 1 << 62);
    return '₹${InrFormatter.groupIndianDigits(rounded)}';
  }

  /// Readable unit rate matching `unitPricing.ts`:
  /// - `>= 1 Cr`: `₹1.25 Cr`
  /// - `>= 1 L`: `₹7.5 L`
  /// - `< 1 L`: exact Indian commas (`₹4,533`, `₹200`)
  static String formatReadableUnitInr(num amountInr) {
    final rounded = amountInr.round().clamp(0, 1 << 62);
    if (rounded >= 10000000) {
      return '₹${_trimTrailingZeros((rounded / 10000000.0).toStringAsFixed(2))} Cr';
    }
    if (rounded >= 100000) {
      return '₹${_trimTrailingZeros((rounded / 100000.0).toStringAsFixed(2))} L';
    }
    return formatExactUnitInr(rounded);
  }

  /// Ultra-compact pin rate (`₹7.5L`, `₹4.5k`).
  static String formatPinCompactInr(num amountInr) {
    final rounded = amountInr.round().clamp(0, 1 << 62);
    if (rounded >= 10000000) {
      return '₹${_trimTrailingZeros((rounded / 10000000.0).toStringAsFixed(1))}Cr';
    }
    if (rounded >= 100000) {
      return '₹${_trimTrailingZeros((rounded / 100000.0).toStringAsFixed(1))}L';
    }
    if (rounded >= 1000) {
      return '₹${_trimTrailingZeros((rounded / 1000.0).toStringAsFixed(1))}k';
    }
    return '₹$rounded';
  }

  /// Formats a numeric quantity cleanly (`6.0` -> `'6'`, `6.25` -> `'6.25'`, `1500` -> `'1,500'`).
  static String formatQuantity(num value) {
    final d = value.toDouble();
    if ((d - d.roundToDouble()).abs() < 1e-6) {
      return InrFormatter.groupIndianDigits(d.round());
    }
    return _trimTrailingZeros(d.toStringAsFixed(2));
  }

  static ({String singular, String plural}) normalizeAreaUnitLabels(
    Object? rawUnit,
  ) {
    final norm = rawUnit?.toString().trim().toLowerCase() ?? '';
    if (norm == 'acre' || norm == 'acres') {
      return (singular: 'acre', plural: 'acres');
    }
    if (norm == 'sqft' || norm == 'sq_ft' || norm == 'sq.ft') {
      return (singular: 'sqft', plural: 'sq.ft');
    }
    if (norm == 'sqm' || norm == 'sq_m' || norm == 'sq.m') {
      return (singular: 'sqm', plural: 'sq.m');
    }
    return (singular: 'cent', plural: 'cents');
  }

  static ({String singular, String plural}) normalizeLotUnitLabels(
    Object? rawUnit,
  ) {
    final norm = rawUnit?.toString().trim().toLowerCase() ?? '';
    switch (norm) {
      case 'piece':
      case 'pieces':
      case 'pc':
      case 'pcs':
        return (singular: 'piece', plural: 'pieces');
      case 'pack':
      case 'packs':
        return (singular: 'pack', plural: 'packs');
      case 'box':
      case 'boxes':
        return (singular: 'box', plural: 'boxes');
      case 'kg':
      case 'kgs':
        return (singular: 'kg', plural: 'kg');
      case 'ton':
      case 'tons':
      case 'tonne':
        return (singular: 'ton', plural: 'tons');
      case 'litre':
      case 'litres':
      case 'liter':
        return (singular: 'litre', plural: 'litres');
      case 'meter':
      case 'meters':
      case 'metre':
        return (singular: 'meter', plural: 'meters');
      default:
        return (singular: 'unit', plural: 'units');
    }
  }

  /// Human-readable unit title (e.g. `'Cent'`, `'Acre'`, `'Sq.ft'`, `'Piece'`, `'Unit'`).
  static String unitTitleLabel(String unit, {bool isMl = false}) {
    final norm = unit.trim().toLowerCase();
    if (isMl) {
      return _mlUnitWord(norm);
    }
    return switch (norm) {
      'cent' || 'cents' => 'Cent',
      'acre' || 'acres' => 'Acre',
      'sqft' || 'sq_ft' || 'sq.ft' => 'Sq.ft',
      'sqft/mo' => 'Sq.ft / mo',
      'sqm' || 'sq_m' || 'sq.m' => 'Sq.m',
      'piece' || 'pieces' => 'Piece',
      'pack' || 'packs' => 'Pack',
      'box' || 'boxes' => 'Box',
      'kg' || 'kgs' => 'Kg',
      'ton' || 'tons' => 'Ton',
      'litre' || 'litres' => 'Litre',
      'meter' || 'meters' => 'Meter',
      _ => 'Unit',
    };
  }

  /// Segmented toggle label (e.g. `'Per Cent'`, `'Per Sq.ft'`, `'Per Piece'`).
  static String perUnitToggleLabel(String unit, {bool isMl = false}) {
    if (isMl) {
      return '${_mlUnitWord(unit)} നിരക്ക്';
    }
    return 'Per ${unitTitleLabel(unit)}';
  }

  /// Formats quantity + unit phrase (`'6 cents'`, `'1 cent'`, `'50 pieces'`, `'6 സെന്റ്'`).
  static String formatQuantityWithUnit(
    double quantity,
    String singularUnit, {
    String? pluralUnit,
    Locale locale = const Locale('en'),
  }) {
    final qtyText = formatQuantity(quantity);
    if (locale.languageCode == 'ml') {
      return '$qtyText ${_mlUnitWord(singularUnit)}';
    }
    final isOne = (quantity - 1.0).abs() < 1e-6;
    final label = isOne
        ? _exactEnUnitLabel(singularUnit)
        : (pluralUnit ?? '${singularUnit}s');
    return '$qtyText $label';
  }

  static String _exactEnUnitLabel(String unit) {
    return switch (unit.trim().toLowerCase()) {
      'sqft' => 'sq.ft',
      'sqm' => 'sq.m',
      'sqft/mo' => 'sq.ft/mo',
      _ => unit.trim(),
    };
  }

  static String _mlUnitWord(String unit) {
    final norm = unit.trim().toLowerCase();
    if (norm.endsWith('/mo')) {
      final base = norm.substring(0, norm.length - 3);
      return '${_mlUnitWord(base)}/മാസം';
    }
    return switch (norm) {
      'cent' || 'cents' => 'സെന്റ്',
      'acre' || 'acres' => 'ഏക്കർ',
      'sqft' || 'sq_ft' || 'sq.ft' => 'ച.അടി',
      'sqm' || 'sq_m' || 'sq.m' => 'ച.മീ',
      'piece' || 'pieces' => 'എണ്ണം',
      'pack' || 'packs' => 'പായ്ക്ക്',
      'box' || 'boxes' => 'ബോക്സ്',
      'kg' || 'kgs' => 'കി.ഗ്രാം',
      'ton' || 'tons' => 'ടൺ',
      'litre' || 'litres' => 'ലിറ്റർ',
      'meter' || 'meters' => 'മീറ്റർ',
      _ => 'യൂണിറ്റ്',
    };
  }

  static bool _isForceSingleItemKey(String normalizedCategoryKey) {
    if (normalizedCategoryKey.isEmpty) return true;
    for (final prefix in _singleItemModePrefixes) {
      if (normalizedCategoryKey.startsWith(prefix)) {
        return true;
      }
    }
    if (_livePetCategories.contains(normalizedCategoryKey)) {
      return true;
    }
    return false;
  }

  /// Classifies whether a category uses per-unit pricing (`primaryUnit` or `areaRate`)
  /// vs. strictly exact single-item pricing (`none`).
  static CategoryPricingKind classifyCategory(
    String categoryKey,
    String listingType,
  ) {
    final normType = listingType.trim().toUpperCase();
    if (normType == 'GIVEAWAY') {
      return CategoryPricingKind.none;
    }
    final key = categoryKey.trim().toLowerCase();
    if (_isForceSingleItemKey(key)) {
      return CategoryPricingKind.none;
    }

    if (key == 'real_estate.land' && normType == 'SALE') {
      return CategoryPricingKind.primaryUnit;
    }
    if (key == 'commercial.wholesale_lot' && normType == 'SALE') {
      return CategoryPricingKind.primaryUnit;
    }
    if (key == 'real_estate.commercial_space' &&
        (normType == 'SALE' || normType == 'RENT')) {
      return CategoryPricingKind.areaRate;
    }
    if ((key == 'real_estate.house' ||
            key == 'real_estate.apartment' ||
            key == 'real_estate.villa') &&
        normType == 'SALE') {
      return CategoryPricingKind.areaRate;
    }

    return CategoryPricingKind.none;
  }

  static int _resolveUnitValue(
    int priceInr,
    double quantity,
    double? storedPerUnit,
  ) {
    final derived = (priceInr / quantity).round();
    if (storedPerUnit != null && storedPerUnit >= 1) {
      final reconstructed = storedPerUnit * quantity;
      final tolerance = priceInr * 0.02 > 50 ? priceInr * 0.02 : 50.0;
      if ((reconstructed - priceInr).abs() <= tolerance) {
        return storedPerUnit.round();
      }
    }
    return derived >= 1 ? derived : 1;
  }

  static ResolvedUnitPrice _buildResolved({
    required CategoryPricingKind kind,
    required int valueInr,
    required String unit,
    required String unitPlural,
    required bool isPrimaryUnitRate,
    required Locale locale,
    double? quantity,
    String? serverCompactOverride,
    bool usePrettyExactSqft = false,
  }) {
    final isMl = locale.languageCode == 'ml';
    final compact = isMl
        ? '${formatReadableUnitInr(valueInr)}/${_mlUnitWord(unit)}'
        : (serverCompactOverride != null && serverCompactOverride.isNotEmpty
            ? serverCompactOverride
            : '${formatReadableUnitInr(valueInr)}/$unit');

    final exactUnit = isMl
        ? _mlUnitWord(unit)
        : (usePrettyExactSqft ? _exactEnUnitLabel(unit) : unit);
    final exact = '${formatExactUnitInr(valueInr)} / $exactUnit';
    final pin = '${formatPinCompactInr(valueInr)}/$unit';

    return ResolvedUnitPrice(
      kind: kind,
      valueInr: valueInr,
      unit: unit,
      unitPlural: unitPlural,
      quantity: quantity,
      isPrimaryUnitRate: isPrimaryUnitRate,
      compactFormatted: compact,
      exactFormatted: exact,
      pinFormatted: pin,
    );
  }

  /// Resolves canonical per-unit pricing for unit/area listings, or `null` for all
  /// single-item discrete products (`gadgets.*`, `motors.*`, `appliances.*`, `furniture.*`, etc.).
  static ResolvedUnitPrice? resolve({
    required String categoryKey,
    required String listingType,
    required int priceInr,
    Map<String, Object?> attributes = const <String, Object?>{},
    double? boundaryAreaCent,
    PricePerUnitDisplay? serverPricePerUnit,
    Locale locale = const Locale('en'),
  }) {
    final normType = listingType.trim().toUpperCase();
    if (normType == 'GIVEAWAY' || priceInr <= 0) {
      return null;
    }

    final key = categoryKey.trim().toLowerCase();
    if (_isForceSingleItemKey(key)) {
      return null;
    }

    final kind = classifyCategory(key, normType);
    final isMultiLotCapable = normType == 'SALE' &&
        (key == 'commercial.wholesale_lot' ||
            key.startsWith('commercial.') ||
            key == 'pets.food_accessories');

    // Never emit per-unit pricing on non-unit categories, even if serverPricePerUnit is passed.
    if (kind == CategoryPricingKind.none && !isMultiLotCapable) {
      return null;
    }

    final storedPerUnit = toPositiveDouble(attributes['price_per_unit_inr']);

    // 1. Plots & Land (`real_estate.land` on `SALE`)
    if (key == 'real_estate.land' && normType == 'SALE') {
      final explicitArea = toPositiveDouble(attributes['area_value']) ??
          toPositiveDouble(attributes['area_cent']) ??
          toPositiveDouble(attributes['plot_area_cents']) ??
          toPositiveDouble(attributes['area']);
      final boundaryCent = toPositiveDouble(boundaryAreaCent);
      final quantity = explicitArea ?? boundaryCent;

      if (quantity != null && quantity > 0) {
        final rawUnit =
            explicitArea != null ? (attributes['area_unit'] ?? 'cents') : 'cents';
        final unitMeta = normalizeAreaUnitLabels(rawUnit);
        final value = _resolveUnitValue(priceInr, quantity, storedPerUnit);
        return _buildResolved(
          kind: CategoryPricingKind.primaryUnit,
          valueInr: value,
          unit: unitMeta.singular,
          unitPlural: unitMeta.plural,
          quantity: double.parse(quantity.toStringAsFixed(2)),
          isPrimaryUnitRate: true,
          locale: locale,
        );
      }

      if (storedPerUnit != null && storedPerUnit >= 1) {
        final unitMeta = normalizeAreaUnitLabels(
          attributes['price_unit'] ?? attributes['area_unit'] ?? 'cents',
        );
        return _buildResolved(
          kind: CategoryPricingKind.primaryUnit,
          valueInr: storedPerUnit.round(),
          unit: unitMeta.singular,
          unitPlural: unitMeta.plural,
          quantity: null,
          isPrimaryUnitRate: true,
          locale: locale,
        );
      }

      if (serverPricePerUnit != null && serverPricePerUnit.value > 0) {
        final unitMeta = normalizeAreaUnitLabels(serverPricePerUnit.unit);
        final val = serverPricePerUnit.value.round();
        return _buildResolved(
          kind: CategoryPricingKind.primaryUnit,
          valueInr: val,
          unit: unitMeta.singular,
          unitPlural: unitMeta.plural,
          quantity: null,
          isPrimaryUnitRate: true,
          locale: locale,
          serverCompactOverride: serverPricePerUnit.formatted.trim(),
        );
      }

      return null;
    }

    // 2. Wholesale & Multi-Unit Lots (`commercial.wholesale_lot` / `commercial.*` with `lot_quantity > 1`)
    if (isMultiLotCapable) {
      final lotQty = toPositiveDouble(attributes['lot_quantity']) ??
          toPositiveDouble(attributes['quantity']) ??
          toPositiveDouble(attributes['unit_count']);
      if (lotQty != null) {
        if (lotQty > 1) {
          final unitMeta = normalizeLotUnitLabels(
            attributes['lot_unit'] ?? attributes['price_unit'] ?? 'unit',
          );
          final value = _resolveUnitValue(priceInr, lotQty, storedPerUnit);
          return _buildResolved(
            kind: CategoryPricingKind.primaryUnit,
            valueInr: value,
            unit: unitMeta.singular,
            unitPlural: unitMeta.plural,
            quantity: (lotQty * 100).round() / 100.0,
            isPrimaryUnitRate: true,
            locale: locale,
          );
        }
        return null;
      }

      if (attributes.isEmpty &&
          serverPricePerUnit != null &&
          serverPricePerUnit.value > 0) {
        final unitMeta = normalizeLotUnitLabels(serverPricePerUnit.unit);
        final val = serverPricePerUnit.value.round();
        return _buildResolved(
          kind: CategoryPricingKind.primaryUnit,
          valueInr: val,
          unit: unitMeta.singular,
          unitPlural: unitMeta.plural,
          quantity: null,
          isPrimaryUnitRate: true,
          locale: locale,
          serverCompactOverride: serverPricePerUnit.formatted.trim(),
        );
      }

      return null;
    }

    if (kind == CategoryPricingKind.none) {
      return null;
    }

    // 3. Commercial Space (`real_estate.commercial_space`, SALE or RENT)
    if (key == 'real_estate.commercial_space') {
      final areaVal = toPositiveDouble(attributes['area_value']) ??
          toPositiveDouble(attributes['built_up_sqft']) ??
          toPositiveDouble(attributes['area_sqft_normalized']);
      if (areaVal != null && areaVal > 0) {
        final baseUnit = normalizeAreaUnitLabels(
          attributes.containsKey('area_value')
              ? (attributes['area_unit'] ?? 'sqft')
              : 'sqft',
        );
        final unit =
            normType == 'RENT' ? '${baseUnit.singular}/mo' : baseUnit.singular;
        final value = _resolveUnitValue(priceInr, areaVal, storedPerUnit);
        return _buildResolved(
          kind: CategoryPricingKind.areaRate,
          valueInr: value,
          unit: unit,
          unitPlural: baseUnit.plural,
          quantity: double.parse(areaVal.toStringAsFixed(2)),
          isPrimaryUnitRate: false,
          locale: locale,
          usePrettyExactSqft: true,
        );
      }

      if (serverPricePerUnit != null && serverPricePerUnit.value > 0) {
        final rawU = serverPricePerUnit.unit.trim();
        final baseUnit = normalizeAreaUnitLabels(
          rawU.endsWith('/mo') ? rawU.substring(0, rawU.length - 3) : rawU,
        );
        final unit = rawU.isNotEmpty
            ? rawU
            : (normType == 'RENT' ? '${baseUnit.singular}/mo' : baseUnit.singular);
        return _buildResolved(
          kind: CategoryPricingKind.areaRate,
          valueInr: serverPricePerUnit.value.round(),
          unit: unit,
          unitPlural: baseUnit.plural,
          quantity: null,
          isPrimaryUnitRate: false,
          locale: locale,
          serverCompactOverride: serverPricePerUnit.formatted.trim(),
          usePrettyExactSqft: true,
        );
      }

      return null;
    }

    // 4. Residential Buildings (`real_estate.{house,apartment,villa}` on SALE)
    if ((key == 'real_estate.house' ||
            key == 'real_estate.apartment' ||
            key == 'real_estate.villa') &&
        normType == 'SALE') {
      final builtUpSqft = toPositiveDouble(attributes['built_up_sqft']) ??
          toPositiveDouble(attributes['carpet_sqft']) ??
          toPositiveDouble(attributes['area_sqft']);
      if (builtUpSqft != null && builtUpSqft > 0) {
        final value = _resolveUnitValue(priceInr, builtUpSqft, storedPerUnit);
        return _buildResolved(
          kind: CategoryPricingKind.areaRate,
          valueInr: value,
          unit: 'sqft',
          unitPlural: 'sq.ft',
          quantity: builtUpSqft.roundToDouble(),
          isPrimaryUnitRate: false,
          locale: locale,
          usePrettyExactSqft: true,
        );
      }

      if (serverPricePerUnit != null && serverPricePerUnit.value > 0) {
        return _buildResolved(
          kind: CategoryPricingKind.areaRate,
          valueInr: serverPricePerUnit.value.round(),
          unit: 'sqft',
          unitPlural: 'sq.ft',
          quantity: null,
          isPrimaryUnitRate: false,
          locale: locale,
          serverCompactOverride: serverPricePerUnit.formatted.trim(),
          usePrettyExactSqft: true,
        );
      }
    }

    return null;
  }
}
