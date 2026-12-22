import 'package:flutter/foundation.dart';

/// Maximum number of listings allowed in the client-side compare tray (`01 US-04.04`).
const int kMaxCompareItems = 4;

/// Lightweight listing summary stored in the persistent compare tray.
@immutable
class CompareTrayItem {
  const CompareTrayItem({
    required this.id,
    required this.modeKey,
    required this.title,
    required this.priceInr,
    this.publicCode,
    this.categoryKey,
    this.listingType = 'SALE',
    this.thumbnailUrl,
    this.localityName,
    this.isSold = false,
  });

  final String id;
  final String? publicCode;
  final String modeKey;
  final String? categoryKey;
  final String title;
  final int priceInr;
  final String listingType;
  final String? thumbnailUrl;
  final String? localityName;
  final bool isSold;

  factory CompareTrayItem.fromJson(Map<String, Object?> json) {
    return CompareTrayItem(
      id: (json['id'] ?? '').toString(),
      publicCode: json['publicCode']?.toString(),
      modeKey: (json['modeKey'] ?? 'all').toString(),
      categoryKey: json['categoryKey']?.toString(),
      title: (json['title'] ?? '').toString(),
      priceInr: (json['priceInr'] as num?)?.toInt() ?? 0,
      listingType: (json['listingType'] ?? 'SALE').toString(),
      thumbnailUrl: json['thumbnailUrl']?.toString(),
      localityName: json['localityName']?.toString(),
      isSold: json['isSold'] == true,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'id': id,
        if (publicCode != null) 'publicCode': publicCode,
        'modeKey': modeKey,
        if (categoryKey != null) 'categoryKey': categoryKey,
        'title': title,
        'priceInr': priceInr,
        'listingType': listingType,
        if (thumbnailUrl != null) 'thumbnailUrl': thumbnailUrl,
        if (localityName != null) 'localityName': localityName,
        'isSold': isSold,
      };

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CompareTrayItem && other.id == id);

  @override
  int get hashCode => id.hashCode;
}

/// Outcome returned when attempting to add an item to `compareTrayProvider`.
enum CompareTrayAddOutcome {
  added,
  addedCrossModeWarning,
  alreadyInTray,
  limitReached,
}

/// Immutable state for the side-by-side comparison tray (`max 4` items).
@immutable
class CompareTrayState {
  const CompareTrayState({
    this.items = const <CompareTrayItem>[],
  });

  final List<CompareTrayItem> items;

  int get count => items.length;
  bool get isFull => items.length >= kMaxCompareItems;
  bool get canCompare => items.length >= 2;

  List<String> get ids => items.map((e) => e.id).toList(growable: false);

  bool contains(String id) => items.any((e) => e.id == id);

  /// Distinct normalized mode keys present in the tray (ignoring `'all'`).
  Set<String> get distinctModes {
    final modes = <String>{};
    for (final item in items) {
      final normalized = item.modeKey.trim().toLowerCase();
      if (normalized.isNotEmpty && normalized != 'all') {
        modes.add(normalized);
      }
    }
    return modes;
  }

  bool get hasCrossModeItems => distinctModes.length > 1;
}

/// One column in the comparison matrix returned by `GET /v1/listings/compare`.
@immutable
class CompareListingColumn {
  const CompareListingColumn({
    required this.id,
    required this.title,
    required this.priceInr,
    required this.modeKey,
    this.publicCode,
    this.categoryKey,
    this.listingType = 'SALE',
    this.status = 'ACTIVE',
    this.localityName,
    this.distanceMeters,
    this.priceVerdict,
    this.condition,
    this.sellerDisplayName,
    this.sellerRatingAvg,
    this.sellerSoldCount,
    this.thumbnailUrl,
    this.inrPerCent,
    this.inrPerSqft,
    this.inrPerKm,
    this.attributes = const <String, String>{},
  });

  final String id;
  final String? publicCode;
  final String modeKey;
  final String? categoryKey;
  final String title;
  final int priceInr;
  final String listingType;
  final String status;
  final String? localityName;
  final num? distanceMeters;
  final String? priceVerdict;
  final String? condition;
  final String? sellerDisplayName;
  final double? sellerRatingAvg;
  final int? sellerSoldCount;
  final String? thumbnailUrl;
  final int? inrPerCent;
  final int? inrPerSqft;
  final int? inrPerKm;
  final Map<String, String> attributes;

  bool get isSold => status.toUpperCase() == 'SOLD';

  factory CompareListingColumn.fromJson(Map<String, Object?> json) {
    final priceObj = json['price'];
    int parsedPrice = (json['priceInr'] as num?)?.toInt() ?? 0;
    String parsedListingType = (json['listingType'] ?? 'SALE').toString();
    if (priceObj is Map<Object?, Object?>) {
      parsedPrice = (priceObj['amountInr'] as num?)?.toInt() ?? parsedPrice;
      parsedListingType = (priceObj['listingType'] ?? parsedListingType).toString();
    }

    String? thumbUrl = json['thumbnailUrl']?.toString();
    final thumbObj = json['thumbnail'];
    if (thumbUrl == null && thumbObj is Map<Object?, Object?>) {
      final variants = thumbObj['variants'];
      if (variants is Map<Object?, Object?>) {
        thumbUrl = (variants['thumb320'] ?? variants['card720'] ?? variants['url'])
            ?.toString();
      } else {
        thumbUrl = thumbObj['url']?.toString();
      }
    }

    String? sellerName = json['sellerDisplayName']?.toString();
    double? sellerRating = (json['sellerRatingAvg'] as num?)?.toDouble();
    int? sellerSold = (json['sellerSoldCount'] as num?)?.toInt();
    final sellerObj = json['seller'];
    if (sellerObj is Map<Object?, Object?>) {
      sellerName ??= sellerObj['displayName']?.toString();
      sellerRating ??= (sellerObj['ratingAvg'] as num?)?.toDouble();
      sellerSold ??= (sellerObj['soldCount'] as num?)?.toInt();
    }

    final rawAttrs = json['attributes'];
    final attrs = <String, String>{};
    if (rawAttrs is Map<Object?, Object?>) {
      for (final entry in rawAttrs.entries) {
        if (entry.key != null && entry.value != null) {
          attrs[entry.key.toString()] = entry.value.toString();
        }
      }
    }

    final unitRates = json['unitRates'];
    int? perCent = (json['inrPerCent'] as num?)?.toInt();
    int? perSqft = (json['inrPerSqft'] as num?)?.toInt();
    int? perKm = (json['inrPerKm'] as num?)?.toInt();
    if (unitRates is Map<Object?, Object?>) {
      perCent ??= (unitRates['inrPerCent'] as num?)?.toInt();
      perSqft ??= (unitRates['inrPerSqft'] as num?)?.toInt();
      perKm ??= (unitRates['inrPerKm'] as num?)?.toInt();
    }

    return CompareListingColumn(
      id: (json['id'] ?? '').toString(),
      publicCode: json['publicCode']?.toString(),
      modeKey: (json['modeKey'] ?? 'all').toString(),
      categoryKey: json['categoryKey']?.toString(),
      title: (json['title'] ?? '').toString(),
      priceInr: parsedPrice,
      listingType: parsedListingType,
      status: (json['status'] ?? 'ACTIVE').toString(),
      localityName: json['localityName']?.toString(),
      distanceMeters: json['distanceMeters'] as num?,
      priceVerdict: json['priceVerdict']?.toString(),
      condition: json['condition']?.toString(),
      sellerDisplayName: sellerName,
      sellerRatingAvg: sellerRating,
      sellerSoldCount: sellerSold,
      thumbnailUrl: thumbUrl,
      inrPerCent: perCent,
      inrPerSqft: perSqft,
      inrPerKm: perKm,
      attributes: attrs,
    );
  }
}

/// One metric row inside the side-by-side comparison table.
@immutable
class CompareAttributeRow {
  const CompareAttributeRow({
    required this.key,
    required this.label,
    required this.values,
    this.unit,
    this.bestListingId,
  });

  final String key;
  final String label;
  final String? unit;
  final String? bestListingId;
  final Map<String, String?> values;

  /// Returns `true` when compared columns do not all share the same non-null value.
  bool get hasDifference {
    final normalized = values.values
        .map((v) => v?.trim().toLowerCase() ?? '')
        .toSet();
    return normalized.length > 1;
  }

  factory CompareAttributeRow.fromJson(Map<String, Object?> json) {
    final rawValues = json['values'];
    final mapped = <String, String?>{};
    if (rawValues is Map<Object?, Object?>) {
      for (final entry in rawValues.entries) {
        if (entry.key != null) {
          mapped[entry.key.toString()] = entry.value?.toString();
        }
      }
    }
    return CompareAttributeRow(
      key: (json['key'] ?? '').toString(),
      label: (json['label'] ?? json['key'] ?? '').toString(),
      unit: json['unit']?.toString(),
      bestListingId: json['bestListingId']?.toString(),
      values: mapped,
    );
  }
}

/// Full comparison matrix payload returned by `GET /v1/listings/compare`.
@immutable
class CompareMatrixDto {
  const CompareMatrixDto({
    required this.columns,
    required this.attributeRows,
    this.lowestPriceId,
    this.bestValueId,
  });

  final List<CompareListingColumn> columns;
  final List<CompareAttributeRow> attributeRows;
  final String? lowestPriceId;
  final String? bestValueId;

  bool get hasCrossMode {
    final modes = <String>{};
    for (final col in columns) {
      final m = col.modeKey.trim().toLowerCase();
      if (m.isNotEmpty && m != 'all') {
        modes.add(m);
      }
    }
    return modes.length > 1;
  }

  /// Best `₹/cent` listing ID if at least one column reports `inrPerCent`.
  String? get bestInrPerCentId {
    CompareListingColumn? best;
    for (final col in columns) {
      final rate = col.inrPerCent;
      if (rate == null || rate <= 0) continue;
      if (best == null || rate < best.inrPerCent!) {
        best = col;
      }
    }
    return best?.id;
  }

  /// Best `₹/km` listing ID if at least one column reports `inrPerKm`.
  String? get bestInrPerKmId {
    CompareListingColumn? best;
    for (final col in columns) {
      final rate = col.inrPerKm;
      if (rate == null || rate <= 0) continue;
      if (best == null || rate < best.inrPerKm!) {
        best = col;
      }
    }
    return best?.id;
  }

  factory CompareMatrixDto.fromJson(Map<String, Object?> json) {
    final rawCols = json['listings'] ?? json['items'] ?? json['columns'];
    final cols = <CompareListingColumn>[];
    if (rawCols is List<Object?>) {
      for (final item in rawCols) {
        if (item is Map<Object?, Object?>) {
          cols.add(CompareListingColumn.fromJson(Map<String, Object?>.from(item)));
        }
      }
    }

    final rawRows = json['attributeRows'] ?? json['rows'];
    final rows = <CompareAttributeRow>[];
    if (rawRows is List<Object?>) {
      for (final item in rawRows) {
        if (item is Map<Object?, Object?>) {
          rows.add(CompareAttributeRow.fromJson(Map<String, Object?>.from(item)));
        }
      }
    }

    final priceComparison = json['priceComparison'];
    String? lowestId = json['lowestPriceId']?.toString();
    String? bestId = json['bestValueId']?.toString();
    if (priceComparison is Map<Object?, Object?>) {
      lowestId ??= priceComparison['lowestPriceId']?.toString();
      bestId ??= priceComparison['bestValueId']?.toString();
    }

    if (lowestId == null && cols.isNotEmpty) {
      CompareListingColumn? minCol;
      for (final col in cols) {
        if (minCol == null || col.priceInr < minCol.priceInr) {
          minCol = col;
        }
      }
      lowestId = minCol?.id;
    }

    return CompareMatrixDto(
      columns: cols,
      attributeRows: rows,
      lowestPriceId: lowestId,
      bestValueId: bestId,
    );
  }
}
