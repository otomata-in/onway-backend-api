import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/config/app_config.dart';

/// Canonical property types matching `PropertyType` in the backend schema.
enum PropertyTypeOption {
  land(apiValue: 'LAND', label: 'Land', icon: Icons.landscape_rounded),
  house(apiValue: 'HOUSE', label: 'House', icon: Icons.home_rounded),
  apartment(
    apiValue: 'APARTMENT',
    label: 'Apartment',
    icon: Icons.apartment_rounded,
  ),
  villa(apiValue: 'VILLA', label: 'Villa', icon: Icons.villa_rounded),
  commercial(
    apiValue: 'COMMERCIAL',
    label: 'Commercial',
    icon: Icons.storefront_rounded,
  ),
  farm(apiValue: 'FARM', label: 'Farm', icon: Icons.agriculture_rounded);

  const PropertyTypeOption({
    required this.apiValue,
    required this.label,
    required this.icon,
  });

  final String apiValue;
  final String label;
  final IconData icon;

  static PropertyTypeOption fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final value in PropertyTypeOption.values) {
      if (value.apiValue == normalized) return value;
    }
    return PropertyTypeOption.land;
  }
}

/// Budget filter buckets for the property map and search filters.
enum PropertyBudgetRange {
  all(label: 'Any Budget', minPrice: null, maxPrice: null),
  under25L(label: '< ₹25L', minPrice: null, maxPrice: 2500000),
  from25LTo75L(label: '₹25L–₹75L', minPrice: 2500000, maxPrice: 7500000),
  from75LTo2Cr(label: '₹75L–₹2Cr', minPrice: 7500000, maxPrice: 20000000),
  above2Cr(label: '₹2Cr+', minPrice: 20000000, maxPrice: null);

  const PropertyBudgetRange({
    required this.label,
    required this.minPrice,
    required this.maxPrice,
  });

  final String label;
  final double? minPrice;
  final double? maxPrice;
}

/// Sort modes supported by the listings feed.
enum PropertySortOption {
  newest(label: 'Newest', apiValue: 'newest'),
  priceLowHigh(label: 'Price: Low → High', apiValue: 'price_asc'),
  priceHighLow(label: 'Price: High → Low', apiValue: 'price_desc'),
  nearest(label: 'Nearest', apiValue: 'nearest'),
  mostViewed(label: 'Most Viewed', apiValue: 'views');

  const PropertySortOption({required this.label, required this.apiValue});

  final String label;
  final String apiValue;
}

/// Formats an Indian Rupee amount cleanly in Lakhs / Crores.
String formatInrPrice(double price, {bool compact = true}) {
  if (price <= 0) return 'Price on request';
  if (price >= 10000000) {
    final cr = price / 10000000;
    final formatted = _trimDecimal(cr, compact ? 2 : 2);
    return '₹$formatted Cr';
  }
  if (price >= 100000) {
    final lakhs = price / 100000;
    final formatted = _trimDecimal(lakhs, compact ? 1 : 2);
    return '₹$formatted L';
  }
  if (price >= 1000) {
    final k = price / 1000;
    if (compact) {
      return '₹${_trimDecimal(k, 0)}K';
    }
  }
  return '₹${_formatIndianInt(price.round())}';
}

String _trimDecimal(double value, int decimals) {
  final fixed = value.toStringAsFixed(decimals);
  if (!fixed.contains('.')) return fixed;
  return fixed.replaceFirst(RegExp(r'\.?0+$'), '');
}

String _formatIndianInt(int number) {
  final s = number.toString();
  if (s.length <= 3) return s;
  final lastThree = s.substring(s.length - 3);
  final rest = s.substring(0, s.length - 3);
  final buffer = StringBuffer();
  for (int i = 0; i < rest.length; i++) {
    final reverseIdx = rest.length - i;
    buffer.write(rest[i]);
    if (reverseIdx > 1 && reverseIdx.isOdd) {
      buffer.write(',');
    }
  }
  return '${buffer.toString()},$lastThree';
}

/// Parses property boundary polygons from GeoJSON (`Polygon`, `Feature`,
/// `coordinates`), `[{lat, lng}]` lists, `[[lat, lng]]` lists, or JSON strings.
List<LatLng> parseBoundaryPoints(dynamic raw) {
  if (raw == null) return const [];

  dynamic value = raw;
  if (value is String) {
    final trimmed = value.trim();
    if (trimmed.isEmpty) return const [];
    try {
      value = jsonDecode(trimmed);
    } catch (_) {
      return const [];
    }
  }

  if (value is Map) {
    final map = Map<String, dynamic>.from(value);
    final type = (map['type'] as String? ?? '').toLowerCase();
    if (type == 'feature' && map['geometry'] != null) {
      return parseBoundaryPoints(map['geometry']);
    }
    if (type == 'polygon' && map['coordinates'] is List) {
      final rings = map['coordinates'] as List;
      if (rings.isNotEmpty && rings.first is List) {
        return _parseGeoJsonRing(rings.first as List);
      }
      return const [];
    }
    if (map['coordinates'] is List) {
      return parseBoundaryPoints(map['coordinates']);
    }
    if (map['points'] is List) {
      return parseBoundaryPoints(map['points']);
    }
    final single = _latLngFromMap(map);
    return single != null ? [single] : const [];
  }

  if (value is List) {
    // Handle nested GeoJSON ring passed directly: [[[lng, lat], ...]]
    if (value.length == 1 &&
        value.first is List &&
        (value.first as List).isNotEmpty &&
        (value.first as List).first is List) {
      return _parseGeoJsonRing(value.first as List);
    }

    final points = <LatLng>[];
    for (final item in value) {
      if (item is Map) {
        final pt = _latLngFromMap(Map<String, dynamic>.from(item));
        if (pt != null) points.add(pt);
      } else if (item is List && item.length >= 2) {
        final a = (item[0] as num?)?.toDouble();
        final b = (item[1] as num?)?.toDouble();
        if (a != null && b != null) {
          // Heuristic for bare coordinate pairs: if first value exceeds valid
          // latitude range [-90, 90], treat as GeoJSON [lng, lat].
          if (a.abs() > 90 && b.abs() <= 90) {
            points.add(LatLng(b, a));
          } else {
            points.add(LatLng(a, b));
          }
        }
      }
    }
    return _stripClosingDuplicate(points);
  }

  return const [];
}

List<LatLng> _parseGeoJsonRing(List ring) {
  final points = <LatLng>[];
  for (final coord in ring) {
    if (coord is List && coord.length >= 2) {
      final lng = (coord[0] as num?)?.toDouble();
      final lat = (coord[1] as num?)?.toDouble();
      if (lat != null && lng != null) {
        points.add(LatLng(lat, lng));
      }
    } else if (coord is Map) {
      final pt = _latLngFromMap(Map<String, dynamic>.from(coord));
      if (pt != null) points.add(pt);
    }
  }
  return _stripClosingDuplicate(points);
}

LatLng? _latLngFromMap(Map<String, dynamic> map) {
  final lat = (map['lat'] ?? map['latitude']) as num?;
  final lng = (map['lng'] ?? map['lon'] ?? map['longitude']) as num?;
  if (lat == null || lng == null) return null;
  return LatLng(lat.toDouble(), lng.toDouble());
}

List<LatLng> _stripClosingDuplicate(List<LatLng> points) {
  if (points.length >= 4) {
    final first = points.first;
    final last = points.last;
    if ((first.latitude - last.latitude).abs() < 1e-7 &&
        (first.longitude - last.longitude).abs() < 1e-7) {
      return points.sublist(0, points.length - 1);
    }
  }
  return points;
}

List<String> _parsePhotos(dynamic raw) {
  dynamic value = raw;
  if (value is String) {
    final trimmed = value.trim();
    if (trimmed.isEmpty) return const [];
    try {
      value = jsonDecode(trimmed);
    } catch (_) {
      final resolved = AppConfig.resolveMediaUrl(trimmed);
      return resolved.isEmpty ? const [] : [resolved];
    }
  }
  if (value is! List) return const [];
  final result = <String>[];
  for (final item in value) {
    String? rawUrl;
    if (item is String) {
      rawUrl = item;
    } else if (item is Map) {
      rawUrl = (item['url'] ?? item['photoUrl'] ?? item['src']) as String?;
    }
    if (rawUrl != null && rawUrl.trim().isNotEmpty) {
      final resolved = AppConfig.resolveMediaUrl(rawUrl);
      if (resolved.isNotEmpty) result.add(resolved);
    }
  }
  return result;
}

@immutable
class PropertyListing {
  final String id;
  final String userId;
  final PropertyTypeOption type;
  final String title;
  final String description;
  final double price;
  final double area;
  final String areaUnit;
  final String? facing;
  final bool roadAccess;
  final bool water;
  final bool electricity;
  final bool negotiable;
  final String locality;
  final String district;
  final double lat;
  final double lng;
  final List<LatLng> boundary;
  final List<String> photos;
  final String contactPreference;
  final int viewsCount;
  final String status;
  final bool isSaved;
  final double? distanceKm;
  final int inquiriesCount;
  final DateTime createdAt;
  final DateTime updatedAt;
  final String ownerName;
  final String ownerHandle;
  final String ownerAvatar;
  final String ownerPhone;
  final bool ownerIsAgent;

  const PropertyListing({
    required this.id,
    required this.userId,
    required this.type,
    required this.title,
    this.description = '',
    required this.price,
    required this.area,
    this.areaUnit = 'cents',
    this.facing,
    this.roadAccess = true,
    this.water = true,
    this.electricity = true,
    this.negotiable = true,
    this.locality = '',
    this.district = '',
    required this.lat,
    required this.lng,
    this.boundary = const [],
    this.photos = const [],
    this.contactPreference = 'PHONE',
    this.viewsCount = 0,
    this.status = 'ACTIVE',
    this.isSaved = false,
    this.distanceKm,
    this.inquiriesCount = 0,
    required this.createdAt,
    required this.updatedAt,
    this.ownerName = 'Owner',
    this.ownerHandle = '',
    this.ownerAvatar = '',
    this.ownerPhone = '',
    this.ownerIsAgent = false,
  });

  LatLng get center => LatLng(lat, lng);

  bool get isSold => status.toUpperCase() == 'SOLD';
  bool get isActive => status.toUpperCase() == 'ACTIVE';

  String get formattedPrice => formatInrPrice(price);
  String get compactPrice => formatInrPrice(price, compact: true);

  String get formattedArea {
    final areaStr = _trimDecimal(area, 2);
    return '$areaStr $areaUnit';
  }

  String? get pricePerUnitLabel {
    if (price <= 0 || area <= 0) return null;
    final perUnit = price / area;
    final singularUnit = areaUnit.endsWith('s') && areaUnit.length > 1
        ? areaUnit.substring(0, areaUnit.length - 1)
        : areaUnit;
    return '${formatInrPrice(perUnit)}/$singularUnit';
  }

  String get locationLabel {
    final parts = [locality.trim(), district.trim()]
        .where((part) => part.isNotEmpty)
        .toList();
    return parts.isEmpty ? 'Location pinned' : parts.join(', ');
  }

  bool isOwnedBy(String? currentUserId) =>
      currentUserId != null &&
      currentUserId.isNotEmpty &&
      userId == currentUserId;

  PropertyListing copyWith({
    String? id,
    String? userId,
    PropertyTypeOption? type,
    String? title,
    String? description,
    double? price,
    double? area,
    String? areaUnit,
    String? facing,
    bool? roadAccess,
    bool? water,
    bool? electricity,
    bool? negotiable,
    String? locality,
    String? district,
    double? lat,
    double? lng,
    List<LatLng>? boundary,
    List<String>? photos,
    String? contactPreference,
    int? viewsCount,
    String? status,
    bool? isSaved,
    double? distanceKm,
    int? inquiriesCount,
    DateTime? createdAt,
    DateTime? updatedAt,
    String? ownerName,
    String? ownerHandle,
    String? ownerAvatar,
    String? ownerPhone,
    bool? ownerIsAgent,
  }) {
    return PropertyListing(
      id: id ?? this.id,
      userId: userId ?? this.userId,
      type: type ?? this.type,
      title: title ?? this.title,
      description: description ?? this.description,
      price: price ?? this.price,
      area: area ?? this.area,
      areaUnit: areaUnit ?? this.areaUnit,
      facing: facing ?? this.facing,
      roadAccess: roadAccess ?? this.roadAccess,
      water: water ?? this.water,
      electricity: electricity ?? this.electricity,
      negotiable: negotiable ?? this.negotiable,
      locality: locality ?? this.locality,
      district: district ?? this.district,
      lat: lat ?? this.lat,
      lng: lng ?? this.lng,
      boundary: boundary ?? this.boundary,
      photos: photos ?? this.photos,
      contactPreference: contactPreference ?? this.contactPreference,
      viewsCount: viewsCount ?? this.viewsCount,
      status: status ?? this.status,
      isSaved: isSaved ?? this.isSaved,
      distanceKm: distanceKm ?? this.distanceKm,
      inquiriesCount: inquiriesCount ?? this.inquiriesCount,
      createdAt: createdAt ?? this.createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
      ownerName: ownerName ?? this.ownerName,
      ownerHandle: ownerHandle ?? this.ownerHandle,
      ownerAvatar: ownerAvatar ?? this.ownerAvatar,
      ownerPhone: ownerPhone ?? this.ownerPhone,
      ownerIsAgent: ownerIsAgent ?? this.ownerIsAgent,
    );
  }

  factory PropertyListing.fromJson(Map<String, dynamic> json) {
    final userRaw = json['user'] ?? json['owner'] ?? json['seller'];
    final userMap = userRaw is Map
        ? Map<String, dynamic>.from(userRaw)
        : null;
    final countRaw = json['_count'];
    final countMap = countRaw is Map
        ? Map<String, dynamic>.from(countRaw)
        : null;

    final ownerName = (json['ownerName'] as String?) ??
        (userMap?['displayName'] as String?) ??
        (userMap?['name'] as String?) ??
        'Property Owner';
    final ownerHandle =
        (json['ownerHandle'] as String?) ?? (userMap?['handle'] as String?) ?? '';
    final ownerAvatar = AppConfig.resolveMediaUrl(
      (json['ownerAvatar'] as String?) ??
          (userMap?['avatarUrl'] as String?) ??
          '',
    );
    final ownerPhone = (json['ownerPhone'] as String?) ??
        (json['phone'] as String?) ??
        (userMap?['phone'] as String?) ??
        '';
    final ownerIsAgent = (json['ownerIsAgent'] as bool?) ??
        (userMap?['realEstateAgent'] != null);

    final latVal = (json['lat'] ?? json['latitude']) as num?;
    final lngVal = (json['lng'] ?? json['lon'] ?? json['longitude']) as num?;

    final createdAt = json['createdAt'] is String
        ? DateTime.tryParse(json['createdAt'] as String) ?? DateTime.now()
        : DateTime.now();
    final updatedAt = json['updatedAt'] is String
        ? DateTime.tryParse(json['updatedAt'] as String) ?? createdAt
        : createdAt;

    final savedByList = json['savedBy'];
    final inferredSaved = (json['isSaved'] as bool?) ??
        (json['saved'] as bool?) ??
        (savedByList is List && savedByList.isNotEmpty);

    return PropertyListing(
      id: json['id'] as String? ?? '',
      userId: json['userId'] as String? ?? userMap?['id'] as String? ?? '',
      type: PropertyTypeOption.fromApi(json['type'] as String?),
      title: json['title'] as String? ?? 'Property Listing',
      description: json['description'] as String? ?? '',
      price: (json['price'] as num?)?.toDouble() ?? 0.0,
      area: (json['area'] as num?)?.toDouble() ?? 0.0,
      areaUnit: json['areaUnit'] as String? ?? 'cents',
      facing: json['facing'] as String?,
      roadAccess: json['roadAccess'] as bool? ?? true,
      water: json['water'] as bool? ?? true,
      electricity: json['electricity'] as bool? ?? true,
      negotiable: json['negotiable'] as bool? ?? true,
      locality: json['locality'] as String? ?? '',
      district: json['district'] as String? ?? '',
      lat: latVal?.toDouble() ?? 0.0,
      lng: lngVal?.toDouble() ?? 0.0,
      boundary: parseBoundaryPoints(json['boundary'] ?? json['boundaryGeoJson']),
      photos: _parsePhotos(json['photos']),
      contactPreference: json['contactPreference'] as String? ?? 'PHONE',
      viewsCount: (json['viewsCount'] as num?)?.toInt() ?? 0,
      status: (json['status'] as String? ?? 'ACTIVE').toUpperCase(),
      isSaved: inferredSaved,
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      inquiriesCount: (json['inquiriesCount'] as num?)?.toInt() ??
          (countMap?['inquiries'] as num?)?.toInt() ??
          0,
      createdAt: createdAt,
      updatedAt: updatedAt,
      ownerName: ownerName.trim().isEmpty ? 'Property Owner' : ownerName,
      ownerHandle: ownerHandle,
      ownerAvatar: ownerAvatar,
      ownerPhone: ownerPhone,
      ownerIsAgent: ownerIsAgent,
    );
  }
}

@immutable
class RealEstateAgentModel {
  final String id;
  final String userId;
  final String? licenseNo;
  final String agency;
  final String locality;
  final String bio;
  final double rating;
  final int listingsCount;
  final bool isVerified;
  final DateTime createdAt;
  final String displayName;
  final String handle;
  final String avatarUrl;
  final String phone;

  const RealEstateAgentModel({
    required this.id,
    required this.userId,
    this.licenseNo,
    this.agency = '',
    this.locality = '',
    this.bio = '',
    this.rating = 5.0,
    this.listingsCount = 0,
    this.isVerified = false,
    required this.createdAt,
    this.displayName = 'Agent',
    this.handle = '',
    this.avatarUrl = '',
    this.phone = '',
  });

  factory RealEstateAgentModel.fromJson(Map<String, dynamic> json) {
    final userRaw = json['user'];
    final userMap = userRaw is Map
        ? Map<String, dynamic>.from(userRaw)
        : null;
    final name = (json['displayName'] as String?) ??
        (userMap?['displayName'] as String?) ??
        'Real Estate Agent';
    return RealEstateAgentModel(
      id: json['id'] as String? ?? '',
      userId: json['userId'] as String? ?? userMap?['id'] as String? ?? '',
      licenseNo: json['licenseNo'] as String?,
      agency: json['agency'] as String? ?? '',
      locality: json['locality'] as String? ?? '',
      bio: json['bio'] as String? ?? '',
      rating: (json['rating'] as num?)?.toDouble() ?? 5.0,
      listingsCount: (json['listingsCount'] as num?)?.toInt() ?? 0,
      isVerified: json['isVerified'] as bool? ?? false,
      createdAt: json['createdAt'] is String
          ? DateTime.tryParse(json['createdAt'] as String) ?? DateTime.now()
          : DateTime.now(),
      displayName: name.trim().isEmpty ? 'Real Estate Agent' : name,
      handle:
          (json['handle'] as String?) ?? (userMap?['handle'] as String?) ?? '',
      avatarUrl: AppConfig.resolveMediaUrl(
        (json['avatarUrl'] as String?) ??
            (userMap?['avatarUrl'] as String?) ??
            '',
      ),
      phone: (json['phone'] as String?) ?? (userMap?['phone'] as String?) ?? '',
    );
  }
}

@immutable
class PropertyInquiryModel {
  final String id;
  final String fromUserId;
  final String propertyId;
  final String type;
  final String? message;
  final DateTime createdAt;
  final String fromUserName;
  final String fromUserHandle;
  final String fromUserAvatar;
  final String fromUserPhone;
  final String propertyTitle;
  final String propertyLocality;
  final double propertyPrice;
  final String propertyPhoto;
  final PropertyTypeOption propertyType;
  final String propertyStatus;
  final String propertyOwnerId;
  final PropertyListing? property;

  const PropertyInquiryModel({
    required this.id,
    required this.fromUserId,
    required this.propertyId,
    this.type = 'CALL',
    this.message,
    required this.createdAt,
    this.fromUserName = 'Buyer',
    this.fromUserHandle = '',
    this.fromUserAvatar = '',
    this.fromUserPhone = '',
    this.propertyTitle = 'Property',
    this.propertyLocality = '',
    this.propertyPrice = 0.0,
    this.propertyPhoto = '',
    this.propertyType = PropertyTypeOption.land,
    this.propertyStatus = 'ACTIVE',
    this.propertyOwnerId = '',
    this.property,
  });

  bool isReceivedBy(String? currentUserId) =>
      currentUserId != null &&
      currentUserId.isNotEmpty &&
      propertyOwnerId == currentUserId &&
      fromUserId != currentUserId;

  factory PropertyInquiryModel.fromJson(Map<String, dynamic> json) {
    final fromRaw = json['fromUser'] ?? json['user'] ?? json['buyer'];
    final fromMap = fromRaw is Map
        ? Map<String, dynamic>.from(fromRaw)
        : null;
    final propRaw = json['property'];
    final propMap = propRaw is Map
        ? Map<String, dynamic>.from(propRaw)
        : null;
    final parsedProp =
        propMap != null ? PropertyListing.fromJson(propMap) : null;

    return PropertyInquiryModel(
      id: json['id'] as String? ?? '',
      fromUserId: json['fromUserId'] as String? ??
          fromMap?['id'] as String? ??
          '',
      propertyId: json['propertyId'] as String? ?? parsedProp?.id ?? '',
      type: (json['type'] as String? ?? 'CALL').toUpperCase(),
      message: json['message'] as String?,
      createdAt: json['createdAt'] is String
          ? DateTime.tryParse(json['createdAt'] as String) ?? DateTime.now()
          : DateTime.now(),
      fromUserName: (json['fromUserName'] as String?) ??
          (fromMap?['displayName'] as String?) ??
          'Interested Buyer',
      fromUserHandle: (json['fromUserHandle'] as String?) ??
          (fromMap?['handle'] as String?) ??
          '',
      fromUserAvatar: AppConfig.resolveMediaUrl(
        (json['fromUserAvatar'] as String?) ??
            (fromMap?['avatarUrl'] as String?) ??
            '',
      ),
      fromUserPhone: (json['fromUserPhone'] as String?) ??
          (fromMap?['phone'] as String?) ??
          '',
      propertyTitle: (json['propertyTitle'] as String?) ??
          parsedProp?.title ??
          'Property Listing',
      propertyLocality: (json['propertyLocality'] as String?) ??
          parsedProp?.locationLabel ??
          '',
      propertyPrice: (json['propertyPrice'] as num?)?.toDouble() ??
          parsedProp?.price ??
          0.0,
      propertyPhoto: (parsedProp != null && parsedProp.photos.isNotEmpty)
          ? parsedProp.photos.first
          : AppConfig.resolveMediaUrl(json['propertyPhoto'] as String? ?? ''),
      propertyType: parsedProp?.type ??
          PropertyTypeOption.fromApi(json['propertyType'] as String?),
      propertyStatus:
          parsedProp?.status ?? (json['propertyStatus'] as String? ?? 'ACTIVE'),
      propertyOwnerId: (json['propertyOwnerId'] as String?) ??
          parsedProp?.userId ??
          '',
      property: parsedProp,
    );
  }
}

@immutable
class AreaPriceStat {
  final String areaName;
  final double avgPricePerCent;
  final int listingsCount;
  final double minPrice;
  final double maxPrice;

  const AreaPriceStat({
    required this.areaName,
    required this.avgPricePerCent,
    this.listingsCount = 0,
    this.minPrice = 0,
    this.maxPrice = 0,
  });

  factory AreaPriceStat.fromJson(Map<String, dynamic> json) {
    return AreaPriceStat(
      areaName: (json['areaName'] ??
              json['locality'] ??
              json['district'] ??
              json['area'] ??
              'Local Area')
          .toString(),
      avgPricePerCent: ((json['avgPricePerCent'] ??
                  json['pricePerCent'] ??
                  json['avgPrice']) as num?)
              ?.toDouble() ??
          0.0,
      listingsCount:
          ((json['listingsCount'] ?? json['count']) as num?)?.toInt() ?? 0,
      minPrice: (json['minPrice'] as num?)?.toDouble() ?? 0.0,
      maxPrice: (json['maxPrice'] as num?)?.toDouble() ?? 0.0,
    );
  }
}

@immutable
class PropertyTypeStat {
  final PropertyTypeOption type;
  final int count;
  final double avgPrice;
  final double sharePercent;

  const PropertyTypeStat({
    required this.type,
    required this.count,
    this.avgPrice = 0,
    this.sharePercent = 0,
  });

  factory PropertyTypeStat.fromJson(Map<String, dynamic> json) {
    return PropertyTypeStat(
      type: PropertyTypeOption.fromApi(json['type'] as String?),
      count: (json['count'] as num?)?.toInt() ?? 0,
      avgPrice: (json['avgPrice'] as num?)?.toDouble() ?? 0.0,
      sharePercent:
          ((json['sharePercent'] ?? json['percentage']) as num?)?.toDouble() ??
              0.0,
    );
  }
}

@immutable
class TopSellerEntry {
  final String userId;
  final String displayName;
  final String handle;
  final String avatarUrl;
  final int listingsCount;
  final int soldCount;
  final int totalViews;
  final bool isVerifiedAgent;
  final String agency;

  const TopSellerEntry({
    required this.userId,
    required this.displayName,
    this.handle = '',
    this.avatarUrl = '',
    this.listingsCount = 0,
    this.soldCount = 0,
    this.totalViews = 0,
    this.isVerifiedAgent = false,
    this.agency = '',
  });

  factory TopSellerEntry.fromJson(Map<String, dynamic> json) {
    final userRaw = json['user'];
    final userMap = userRaw is Map
        ? Map<String, dynamic>.from(userRaw)
        : null;
    return TopSellerEntry(
      userId: json['userId'] as String? ?? userMap?['id'] as String? ?? '',
      displayName: (json['displayName'] as String?) ??
          (userMap?['displayName'] as String?) ??
          'Seller',
      handle:
          (json['handle'] as String?) ?? (userMap?['handle'] as String?) ?? '',
      avatarUrl: AppConfig.resolveMediaUrl(
        (json['avatarUrl'] as String?) ??
            (userMap?['avatarUrl'] as String?) ??
            '',
      ),
      listingsCount: ((json['listingsCount'] ?? json['count']) as num?)
              ?.toInt() ??
          0,
      soldCount: (json['soldCount'] as num?)?.toInt() ?? 0,
      totalViews: (json['totalViews'] as num?)?.toInt() ?? 0,
      isVerifiedAgent: (json['isVerifiedAgent'] as bool?) ??
          (json['isVerified'] as bool?) ??
          false,
      agency: json['agency'] as String? ?? '',
    );
  }
}

@immutable
class MarketStatsSnapshot {
  final int totalActiveListings;
  final int totalSoldListings;
  final double avgPricePerCent;
  final double avgPropertyPrice;
  final int verifiedAgentsCount;
  final List<AreaPriceStat> areaBreakdown;
  final List<PropertyTypeStat> typeBreakdown;
  final List<TopSellerEntry> topSellers;

  const MarketStatsSnapshot({
    this.totalActiveListings = 0,
    this.totalSoldListings = 0,
    this.avgPricePerCent = 0,
    this.avgPropertyPrice = 0,
    this.verifiedAgentsCount = 0,
    this.areaBreakdown = const [],
    this.typeBreakdown = const [],
    this.topSellers = const [],
  });

  factory MarketStatsSnapshot.fromJson(Map<String, dynamic> json) {
    final summary = json['summary'] is Map
        ? Map<String, dynamic>.from(json['summary'] as Map)
        : json;

    final rawAreas = json['areaBreakdown'] ??
        json['areaStats'] ??
        json['areas'] ??
        json['avgPriceByArea'];
    final areas = (rawAreas is List ? rawAreas : const [])
        .whereType<Map>()
        .map((e) => AreaPriceStat.fromJson(Map<String, dynamic>.from(e)))
        .toList();

    final rawTypes = json['typeBreakdown'] ??
        json['propertyTypeBreakdown'] ??
        json['byType'];
    final types = <PropertyTypeStat>[];
    if (rawTypes is List) {
      for (final item in rawTypes) {
        if (item is Map) {
          types.add(
            PropertyTypeStat.fromJson(Map<String, dynamic>.from(item)),
          );
        }
      }
    } else if (rawTypes is Map) {
      rawTypes.forEach((key, val) {
        if (val is Map) {
          types.add(
            PropertyTypeStat.fromJson({
              ...Map<String, dynamic>.from(val),
              'type': key.toString(),
            }),
          );
        } else if (val is num) {
          types.add(
            PropertyTypeStat(
              type: PropertyTypeOption.fromApi(key.toString()),
              count: val.toInt(),
            ),
          );
        }
      });
    }

    final totalTyped = types.fold<int>(0, (sum, t) => sum + t.count);
    final normalizedTypes = totalTyped > 0
        ? types
            .map(
              (t) => t.sharePercent > 0
                  ? t
                  : PropertyTypeStat(
                      type: t.type,
                      count: t.count,
                      avgPrice: t.avgPrice,
                      sharePercent: (t.count / totalTyped) * 100,
                    ),
            )
            .toList()
        : types;

    final rawSellers =
        json['topSellers'] ?? json['leaderboard'] ?? json['sellers'];
    final sellers = (rawSellers is List ? rawSellers : const [])
        .whereType<Map>()
        .map((e) => TopSellerEntry.fromJson(Map<String, dynamic>.from(e)))
        .toList();

    return MarketStatsSnapshot(
      totalActiveListings: ((summary['totalActiveListings'] ??
                  summary['activeListings'] ??
                  summary['totalListings']) as num?)
              ?.toInt() ??
          0,
      totalSoldListings: ((summary['totalSoldListings'] ??
                  summary['soldListings'] ??
                  summary['soldCount']) as num?)
              ?.toInt() ??
          0,
      avgPricePerCent: ((summary['avgPricePerCent'] ??
                  summary['overallAvgPricePerCent']) as num?)
              ?.toDouble() ??
          0.0,
      avgPropertyPrice: ((summary['avgPropertyPrice'] ??
                  summary['avgPrice']) as num?)
              ?.toDouble() ??
          0.0,
      verifiedAgentsCount: ((summary['verifiedAgentsCount'] ??
                  summary['agentsCount']) as num?)
              ?.toInt() ??
          0,
      areaBreakdown: areas,
      typeBreakdown: normalizedTypes,
      topSellers: sellers,
    );
  }
}
