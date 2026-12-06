import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../../core/config/app_config.dart';

/// All 20 Prisma `ConstructionCategory` values with display metadata,
/// sub-types/examples, and Material [IconData].
enum ConstructionCategory {
  buildingContractor(
    apiValue: 'BUILDING_CONTRACTOR',
    title: 'Building Contractor',
    shortTitle: 'Contractor',
    subTypes: [
      'Turnkey Home',
      'Commercial Building',
      'Renovation & Extension',
      'Compound Wall',
    ],
    icon: Icons.apartment_rounded,
  ),
  concrete(
    apiValue: 'CONCRETE',
    title: 'Concrete & RMC',
    shortTitle: 'Concrete',
    subTypes: [
      'Ready-Mix Concrete (RMC)',
      'Slab Casting',
      'Concrete Pump',
      'Precast Slabs',
    ],
    icon: Icons.foundation_rounded,
  ),
  steel(
    apiValue: 'STEEL',
    title: 'Steel & Rebar',
    shortTitle: 'Steel',
    subTypes: [
      'TMT Bars',
      'Bar Bending & Fixing',
      'Structural Steel',
      'Binding Wire & Mesh',
    ],
    icon: Icons.grid_on_rounded,
  ),
  earthwork(
    apiValue: 'EARTHWORK',
    title: 'Earthwork & Grading',
    shortTitle: 'Earthwork',
    subTypes: [
      'Site Clearing',
      'Plot Leveling',
      'Foundation Trenching',
      'Retaining Wall Prep',
    ],
    icon: Icons.landscape_rounded,
  ),
  jcbExcavator(
    apiValue: 'JCB_EXCAVATOR',
    title: 'JCB & Excavator',
    shortTitle: 'JCB',
    subTypes: [
      'JCB 3DX Backhoe',
      'Hitachi Track Excavator',
      'Rock Breaker',
      'Mini Excavator',
    ],
    icon: Icons.construction_rounded,
  ),
  tipperLorry(
    apiValue: 'TIPPER_LORRY',
    title: 'Tipper & Lorry',
    shortTitle: 'Tipper',
    subTypes: [
      '6-Wheeler Tipper',
      '10-Wheeler Taurus',
      'Debris Removal',
      'Bulk Material Haul',
    ],
    icon: Icons.local_shipping_rounded,
  ),
  soilSandGravel(
    apiValue: 'SOIL_SAND_GRAVEL',
    title: 'Soil, Sand & Gravel',
    shortTitle: 'Sand & Soil',
    subTypes: [
      'M-Sand',
      'P-Sand (Plastering)',
      '20mm / 40mm Jelly',
      'Red Filling Soil',
    ],
    icon: Icons.terrain_rounded,
  ),
  brickBlock(
    apiValue: 'BRICK_BLOCK',
    title: 'Bricks & Blocks',
    shortTitle: 'Bricks',
    subTypes: [
      'Red Clay Bricks',
      'Solid Concrete Blocks',
      'AAC Lightweight Blocks',
      'Interlock Pavers',
    ],
    icon: Icons.view_module_rounded,
  ),
  cementMaterials(
    apiValue: 'CEMENT_MATERIALS',
    title: 'Cement & Materials',
    shortTitle: 'Cement',
    subTypes: [
      'OPC 53 Grade Cement',
      'PPC Cement',
      'White Cement & Putty',
      'Waterproofing Chemicals',
    ],
    icon: Icons.inventory_2_rounded,
  ),
  carpentry(
    apiValue: 'CARPENTRY',
    title: 'Carpentry & Woodwork',
    shortTitle: 'Carpentry',
    subTypes: [
      'Centering & Shuttering',
      'Doors & Windows',
      'Modular Kitchen',
      'Timber Roofing',
    ],
    icon: Icons.carpenter_rounded,
  ),
  plumbingContractor(
    apiValue: 'PLUMBING_CONTRACTOR',
    title: 'Plumbing',
    shortTitle: 'Plumbing',
    subTypes: [
      'Concealed Piping',
      'Bathroom Sanitaryware',
      'Borewell & Pump Setup',
      'Septic & Drainage',
    ],
    icon: Icons.plumbing_rounded,
  ),
  electricalContractor(
    apiValue: 'ELECTRICAL_CONTRACTOR',
    title: 'Electrical',
    shortTitle: 'Electrical',
    subTypes: [
      'House Concealed Wiring',
      'DB & Inverter Setup',
      '3-Phase Commercial',
      'Solar & Earthing',
    ],
    icon: Icons.electrical_services_rounded,
  ),
  paintingContractor(
    apiValue: 'PAINTING_CONTRACTOR',
    title: 'Painting & Putty',
    shortTitle: 'Painting',
    subTypes: [
      'Wall Putty & Primer',
      'Interior Emulsion',
      'Exterior Weathercoat',
      'Texture & Wood Polish',
    ],
    icon: Icons.format_paint_rounded,
  ),
  tileGranite(
    apiValue: 'TILE_GRANITE',
    title: 'Tiles & Granite',
    shortTitle: 'Tiles',
    subTypes: [
      'Vitrified Flooring',
      'Granite Kitchen Counter',
      'Bathroom Wall Cladding',
      'Marble Laying & Polish',
    ],
    icon: Icons.dashboard_rounded,
  ),
  weldingFab(
    apiValue: 'WELDING_FAB',
    title: 'Welding & Fabrication',
    shortTitle: 'Welding',
    subTypes: [
      'MS Gates & Grills',
      'SS Handrails',
      'Truss Fabrication',
      'Rolling Shutters',
    ],
    icon: Icons.hardware_rounded,
  ),
  aluminiumGlass(
    apiValue: 'ALUMINIUM_GLASS',
    title: 'Aluminium & Glass',
    shortTitle: 'Alu & Glass',
    subTypes: [
      'Sliding Windows',
      'UPVC Doors & Frames',
      'Toughened Glass Partition',
      'ACP Cladding',
    ],
    icon: Icons.window_rounded,
  ),
  roofing(
    apiValue: 'ROOFING',
    title: 'Roofing & Truss',
    shortTitle: 'Roofing',
    subTypes: [
      'GI / Profile Sheets',
      'Ceramic Roof Tiles',
      'Terrace Waterproofing',
      'Pergola & Skylight',
    ],
    icon: Icons.roofing_rounded,
  ),
  craneLifting(
    apiValue: 'CRANE_LIFTING',
    title: 'Crane & Lifting',
    shortTitle: 'Cranes',
    subTypes: [
      'Hydra Mobile Crane',
      'Material Hoist / Lift',
      'Tower Crane Hire',
      'Heavy Truss Erection',
    ],
    icon: Icons.precision_manufacturing_rounded,
  ),
  surveyorArchitect(
    apiValue: 'SURVEYOR_ARCHITECT',
    title: 'Surveyor & Architect',
    shortTitle: 'Architect',
    subTypes: [
      '2D Plan & 3D Elevation',
      'Land Digital Survey',
      'Structural Engineering',
      'Permit & Municipality Plan',
    ],
    icon: Icons.architecture_rounded,
  ),
  workforceSupplier(
    apiValue: 'WORKFORCE_SUPPLIER',
    title: 'Workforce Supplier',
    shortTitle: 'Workforce',
    subTypes: [
      'Masons & Helpers Gang',
      'Bar Benders Team',
      'Tile & Marble Crew',
      'Site Supervisors',
    ],
    icon: Icons.groups_rounded,
  );

  final String apiValue;
  final String title;
  final String shortTitle;
  final List<String> subTypes;
  final IconData icon;

  const ConstructionCategory({
    required this.apiValue,
    required this.title,
    required this.shortTitle,
    required this.subTypes,
    required this.icon,
  });

  static ConstructionCategory fromApi(String? raw) {
    if (raw == null || raw.isEmpty) {
      return ConstructionCategory.buildingContractor;
    }
    final normalized = raw.trim().toUpperCase();
    for (final cat in ConstructionCategory.values) {
      if (cat.apiValue == normalized || cat.name.toUpperCase() == normalized) {
        return cat;
      }
    }
    return ConstructionCategory.buildingContractor;
  }
}

enum ConstructionPostStatus {
  open('OPEN', 'Open'),
  quoted('QUOTED', 'Quoted'),
  assigned('ASSIGNED', 'Assigned'),
  completed('COMPLETED', 'Completed');

  final String apiValue;
  final String label;
  const ConstructionPostStatus(this.apiValue, this.label);

  static ConstructionPostStatus fromApi(String? raw) {
    final normalized = raw?.trim().toUpperCase() ?? '';
    return ConstructionPostStatus.values.firstWhere(
      (e) => e.apiValue == normalized,
      orElse: () => ConstructionPostStatus.open,
    );
  }
}

enum QuoteStatus {
  pending('PENDING', 'Pending'),
  accepted('ACCEPTED', 'Accepted'),
  rejected('REJECTED', 'Rejected');

  final String apiValue;
  final String label;
  const QuoteStatus(this.apiValue, this.label);

  static QuoteStatus fromApi(String? raw) {
    final normalized = raw?.trim().toUpperCase() ?? '';
    return QuoteStatus.values.firstWhere(
      (e) => e.apiValue == normalized,
      orElse: () => QuoteStatus.pending,
    );
  }
}

enum ProjectStatus {
  planning('PLANNING', 'Planning'),
  active('ACTIVE', 'Active'),
  completed('COMPLETED', 'Completed');

  final String apiValue;
  final String label;
  const ProjectStatus(this.apiValue, this.label);

  static ProjectStatus fromApi(String? raw) {
    final normalized = raw?.trim().toUpperCase() ?? '';
    return ProjectStatus.values.firstWhere(
      (e) => e.apiValue == normalized,
      orElse: () => ProjectStatus.active,
    );
  }
}

enum MilestoneStatus {
  pending('PENDING', 'Pending'),
  inProgress('IN_PROGRESS', 'In Progress'),
  completed('COMPLETED', 'Completed');

  final String apiValue;
  final String label;
  const MilestoneStatus(this.apiValue, this.label);

  MilestoneStatus get next {
    switch (this) {
      case MilestoneStatus.pending:
        return MilestoneStatus.inProgress;
      case MilestoneStatus.inProgress:
        return MilestoneStatus.completed;
      case MilestoneStatus.completed:
        return MilestoneStatus.pending;
    }
  }

  static MilestoneStatus fromApi(String? raw) {
    final normalized = raw?.trim().toUpperCase() ?? '';
    return MilestoneStatus.values.firstWhere(
      (e) => e.apiValue == normalized,
      orElse: () => MilestoneStatus.pending,
    );
  }
}

/// Default milestones seeded on every newly created construction project.
const List<String> kDefaultProjectMilestones = [
  'Foundation',
  'Walls',
  'Roof',
  'Finishing',
  'Handover',
];

String formatInr(double amount) {
  final formatter = NumberFormat.currency(
    locale: 'en_IN',
    symbol: '₹',
    decimalDigits: amount % 1 == 0 ? 0 : 2,
  );
  return formatter.format(amount);
}

String formatCompactInr(double amount) {
  if (amount >= 10000000) {
    return '₹${(amount / 10000000).toStringAsFixed(2)}Cr';
  }
  if (amount >= 100000) {
    return '₹${(amount / 100000).toStringAsFixed(2)}L';
  }
  if (amount >= 1000) {
    final k = amount / 1000;
    return '₹${k % 1 == 0 ? k.toInt() : k.toStringAsFixed(1)}K';
  }
  return formatInr(amount);
}

List<String> _parseStringList(dynamic raw, {bool resolveMedia = false}) {
  List<dynamic> list = const [];
  if (raw is List) {
    list = raw;
  } else if (raw is String && raw.trim().isNotEmpty) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is List) list = decoded;
    } catch (_) {
      return raw
          .split(',')
          .map((s) => s.trim())
          .where((s) => s.isNotEmpty)
          .toList();
    }
  }
  return list
      .map((e) => e?.toString().trim() ?? '')
      .where((s) => s.isNotEmpty)
      .map((s) => resolveMedia ? AppConfig.resolveMediaUrl(s) : s)
      .where((s) => s.isNotEmpty)
      .toList();
}

DateTime _parseDate(dynamic raw) {
  if (raw is DateTime) return raw;
  if (raw is String && raw.isNotEmpty) {
    return DateTime.tryParse(raw) ?? DateTime.now();
  }
  return DateTime.now();
}

DateTime? _parseNullableDate(dynamic raw) {
  if (raw == null) return null;
  if (raw is DateTime) return raw;
  if (raw is String && raw.isNotEmpty) return DateTime.tryParse(raw);
  return null;
}

class ConstructionProviderModel {
  final String id;
  final String userId;
  final String companyName;
  final ConstructionCategory type;
  final List<String> services;
  final String description;
  final String locality;
  final List<String> gallery;
  final double rating;
  final int projectsCompleted;
  final bool isVerified;
  final double lat;
  final double lng;
  final DateTime createdAt;
  final DateTime updatedAt;
  final String? phone;
  final String? contactName;
  final String? avatarUrl;
  final double? distanceKm;
  final List<EquipmentListingModel> equipment;
  final List<MaterialListingModel> materials;

  const ConstructionProviderModel({
    required this.id,
    required this.userId,
    required this.companyName,
    required this.type,
    this.services = const [],
    this.description = '',
    this.locality = '',
    this.gallery = const [],
    this.rating = 5.0,
    this.projectsCompleted = 0,
    this.isVerified = false,
    required this.lat,
    required this.lng,
    required this.createdAt,
    required this.updatedAt,
    this.phone,
    this.contactName,
    this.avatarUrl,
    this.distanceKm,
    this.equipment = const [],
    this.materials = const [],
  });

  factory ConstructionProviderModel.fromJson(Map<String, dynamic> json) {
    final userMap = json['user'] as Map<String, dynamic>?;
    final id = json['id']?.toString() ?? '';
    final companyName = json['companyName']?.toString() ?? 'Contractor';
    final locality = json['locality']?.toString() ?? '';
    final phone =
        json['phone']?.toString() ?? userMap?['phone']?.toString();
    final isVerified = json['isVerified'] as bool? ?? false;
    final rating = (json['rating'] as num?)?.toDouble() ?? 5.0;

    final rawEquipment = json['equipment'] as List<dynamic>? ?? const [];
    final rawMaterials = json['materials'] as List<dynamic>? ?? const [];

    return ConstructionProviderModel(
      id: id,
      userId: json['userId']?.toString() ?? '',
      companyName: companyName,
      type: ConstructionCategory.fromApi(json['type']?.toString()),
      services: _parseStringList(json['services']),
      description: json['description']?.toString() ?? '',
      locality: locality,
      gallery: _parseStringList(json['gallery'], resolveMedia: true),
      rating: rating,
      projectsCompleted: (json['projectsCompleted'] as num?)?.toInt() ?? 0,
      isVerified: isVerified,
      lat: (json['lat'] as num?)?.toDouble() ?? 0.0,
      lng: (json['lng'] as num?)?.toDouble() ?? 0.0,
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      phone: phone,
      contactName: userMap?['displayName']?.toString(),
      avatarUrl: userMap?['avatarUrl'] != null
          ? AppConfig.resolveMediaUrl(userMap!['avatarUrl'].toString())
          : null,
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      equipment: rawEquipment
          .whereType<Map<String, dynamic>>()
          .map(
            (e) => EquipmentListingModel.fromJson({
              ...e,
              'providerId': e['providerId'] ?? id,
              'providerName': e['providerName'] ?? companyName,
              'providerLocality': e['providerLocality'] ?? locality,
              'providerPhone': e['providerPhone'] ?? phone,
              'providerVerified': e['providerVerified'] ?? isVerified,
              'providerRating': e['providerRating'] ?? rating,
            }),
          )
          .toList(),
      materials: rawMaterials
          .whereType<Map<String, dynamic>>()
          .map(
            (m) => MaterialListingModel.fromJson({
              ...m,
              'providerId': m['providerId'] ?? id,
              'providerName': m['providerName'] ?? companyName,
              'providerLocality': m['providerLocality'] ?? locality,
              'providerPhone': m['providerPhone'] ?? phone,
              'providerVerified': m['providerVerified'] ?? isVerified,
              'providerRating': m['providerRating'] ?? rating,
            }),
          )
          .toList(),
    );
  }
}

class EquipmentListingModel {
  final String id;
  final String providerId;
  final String name;
  final String category;
  final String rateType;
  final double rate;
  final String description;
  final bool isAvailable;
  final DateTime createdAt;
  final String? providerName;
  final String? providerLocality;
  final String? providerPhone;
  final bool providerVerified;
  final double providerRating;
  final double? distanceKm;

  const EquipmentListingModel({
    required this.id,
    required this.providerId,
    required this.name,
    required this.category,
    this.rateType = 'HOURLY',
    required this.rate,
    this.description = '',
    this.isAvailable = true,
    required this.createdAt,
    this.providerName,
    this.providerLocality,
    this.providerPhone,
    this.providerVerified = false,
    this.providerRating = 5.0,
    this.distanceKm,
  });

  String get rateUnitLabel => switch (rateType.toUpperCase()) {
        'HOURLY' => 'hr',
        'DAILY' => 'day',
        'LOAD' => 'load',
        'TRIP' => 'trip',
        'MONTHLY' => 'month',
        _ => rateType.toLowerCase(),
      };

  String get formattedRate => '${formatInr(rate)} / $rateUnitLabel';

  factory EquipmentListingModel.fromJson(Map<String, dynamic> json) {
    final provider = json['provider'] as Map<String, dynamic>?;
    final providerUser = provider?['user'] as Map<String, dynamic>?;
    return EquipmentListingModel(
      id: json['id']?.toString() ?? '',
      providerId: json['providerId']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Equipment',
      category: json['category']?.toString() ?? 'Heavy Machinery',
      rateType: json['rateType']?.toString() ?? 'HOURLY',
      rate: (json['rate'] as num?)?.toDouble() ?? 0.0,
      description: json['description']?.toString() ?? '',
      isAvailable: json['isAvailable'] as bool? ?? true,
      createdAt: _parseDate(json['createdAt']),
      providerName:
          json['providerName']?.toString() ?? provider?['companyName']?.toString(),
      providerLocality:
          json['providerLocality']?.toString() ?? provider?['locality']?.toString(),
      providerPhone: json['providerPhone']?.toString() ??
          provider?['phone']?.toString() ??
          providerUser?['phone']?.toString(),
      providerVerified: json['providerVerified'] as bool? ??
          provider?['isVerified'] as bool? ??
          false,
      providerRating: (json['providerRating'] as num?)?.toDouble() ??
          (provider?['rating'] as num?)?.toDouble() ??
          5.0,
      distanceKm: (json['distanceKm'] as num?)?.toDouble() ??
          (provider?['distanceKm'] as num?)?.toDouble(),
    );
  }
}

class MaterialListingModel {
  final String id;
  final String providerId;
  final String name;
  final String category;
  final double unitPrice;
  final String unit;
  final String minOrder;
  final bool deliveryAvailable;
  final DateTime createdAt;
  final String? providerName;
  final String? providerLocality;
  final String? providerPhone;
  final bool providerVerified;
  final double providerRating;
  final double? distanceKm;

  const MaterialListingModel({
    required this.id,
    required this.providerId,
    required this.name,
    required this.category,
    required this.unitPrice,
    this.unit = 'unit',
    this.minOrder = '1 load',
    this.deliveryAvailable = true,
    required this.createdAt,
    this.providerName,
    this.providerLocality,
    this.providerPhone,
    this.providerVerified = false,
    this.providerRating = 5.0,
    this.distanceKm,
  });

  String get formattedPrice => '${formatInr(unitPrice)} / $unit';

  factory MaterialListingModel.fromJson(Map<String, dynamic> json) {
    final provider = json['provider'] as Map<String, dynamic>?;
    final providerUser = provider?['user'] as Map<String, dynamic>?;
    return MaterialListingModel(
      id: json['id']?.toString() ?? '',
      providerId: json['providerId']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Material',
      category: json['category']?.toString() ?? 'Building Material',
      unitPrice: (json['unitPrice'] as num?)?.toDouble() ?? 0.0,
      unit: json['unit']?.toString() ?? 'unit',
      minOrder: json['minOrder']?.toString() ?? '1 load',
      deliveryAvailable: json['deliveryAvailable'] as bool? ?? true,
      createdAt: _parseDate(json['createdAt']),
      providerName:
          json['providerName']?.toString() ?? provider?['companyName']?.toString(),
      providerLocality:
          json['providerLocality']?.toString() ?? provider?['locality']?.toString(),
      providerPhone: json['providerPhone']?.toString() ??
          provider?['phone']?.toString() ??
          providerUser?['phone']?.toString(),
      providerVerified: json['providerVerified'] as bool? ??
          provider?['isVerified'] as bool? ??
          false,
      providerRating: (json['providerRating'] as num?)?.toDouble() ??
          (provider?['rating'] as num?)?.toDouble() ??
          5.0,
      distanceKm: (json['distanceKm'] as num?)?.toDouble() ??
          (provider?['distanceKm'] as num?)?.toDouble(),
    );
  }
}

class ConstructionQuoteModel {
  final String id;
  final String postId;
  final String providerId;
  final double amount;
  final String notes;
  final QuoteStatus status;
  final DateTime createdAt;
  final ConstructionProviderModel? provider;

  const ConstructionQuoteModel({
    required this.id,
    required this.postId,
    required this.providerId,
    required this.amount,
    this.notes = '',
    this.status = QuoteStatus.pending,
    required this.createdAt,
    this.provider,
  });

  String get providerName => provider?.companyName ?? 'Contractor';
  bool get providerVerified => provider?.isVerified ?? false;
  double get providerRating => provider?.rating ?? 5.0;
  String? get providerPhone => provider?.phone;

  ConstructionQuoteModel copyWith({QuoteStatus? status}) =>
      ConstructionQuoteModel(
        id: id,
        postId: postId,
        providerId: providerId,
        amount: amount,
        notes: notes,
        status: status ?? this.status,
        createdAt: createdAt,
        provider: provider,
      );

  factory ConstructionQuoteModel.fromJson(Map<String, dynamic> json) {
    final providerMap = json['provider'] as Map<String, dynamic>?;
    return ConstructionQuoteModel(
      id: json['id']?.toString() ?? '',
      postId: json['postId']?.toString() ?? '',
      providerId: json['providerId']?.toString() ?? '',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      notes: json['notes']?.toString() ?? '',
      status: QuoteStatus.fromApi(json['status']?.toString()),
      createdAt: _parseDate(json['createdAt']),
      provider: providerMap != null
          ? ConstructionProviderModel.fromJson(providerMap)
          : null,
    );
  }
}

class ConstructionPostModel {
  final String id;
  final String posterId;
  final ConstructionCategory category;
  final String subType;
  final String description;
  final String locality;
  final double lat;
  final double lng;
  final double? budgetMin;
  final double? budgetMax;
  final String timeline;
  final List<String> photos;
  final ConstructionPostStatus status;
  final DateTime createdAt;
  final DateTime updatedAt;
  final String? posterName;
  final String? posterPhone;
  final double? distanceKm;
  final List<ConstructionQuoteModel> quotes;
  final int quotesCount;

  const ConstructionPostModel({
    required this.id,
    required this.posterId,
    required this.category,
    this.subType = '',
    required this.description,
    this.locality = '',
    required this.lat,
    required this.lng,
    this.budgetMin,
    this.budgetMax,
    this.timeline = 'This week',
    this.photos = const [],
    this.status = ConstructionPostStatus.open,
    required this.createdAt,
    required this.updatedAt,
    this.posterName,
    this.posterPhone,
    this.distanceKm,
    this.quotes = const [],
    this.quotesCount = 0,
  });

  String get budgetLabel {
    if (budgetMin == null && budgetMax == null) {
      return 'Open for Quotes';
    }
    if (budgetMin != null && budgetMax != null) {
      return '${formatCompactInr(budgetMin!)} – ${formatCompactInr(budgetMax!)}';
    }
    if (budgetMin != null) {
      return 'From ${formatCompactInr(budgetMin!)}';
    }
    return 'Up to ${formatCompactInr(budgetMax!)}';
  }

  ConstructionPostModel copyWith({
    ConstructionPostStatus? status,
    List<ConstructionQuoteModel>? quotes,
    int? quotesCount,
  }) =>
      ConstructionPostModel(
        id: id,
        posterId: posterId,
        category: category,
        subType: subType,
        description: description,
        locality: locality,
        lat: lat,
        lng: lng,
        budgetMin: budgetMin,
        budgetMax: budgetMax,
        timeline: timeline,
        photos: photos,
        status: status ?? this.status,
        createdAt: createdAt,
        updatedAt: updatedAt,
        posterName: posterName,
        posterPhone: posterPhone,
        distanceKm: distanceKm,
        quotes: quotes ?? this.quotes,
        quotesCount: quotesCount ?? this.quotesCount,
      );

  factory ConstructionPostModel.fromJson(Map<String, dynamic> json) {
    final poster = json['poster'] as Map<String, dynamic>?;
    final countMap = json['_count'] as Map<String, dynamic>?;
    final rawQuotes = (json['quotes'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .map(ConstructionQuoteModel.fromJson)
        .toList();

    return ConstructionPostModel(
      id: json['id']?.toString() ?? '',
      posterId: json['posterId']?.toString() ?? '',
      category: ConstructionCategory.fromApi(json['category']?.toString()),
      subType: json['subType']?.toString() ?? '',
      description: json['description']?.toString() ?? '',
      locality: json['locality']?.toString() ?? '',
      lat: (json['lat'] as num?)?.toDouble() ?? 0.0,
      lng: (json['lng'] as num?)?.toDouble() ?? 0.0,
      budgetMin: (json['budgetMin'] as num?)?.toDouble(),
      budgetMax: (json['budgetMax'] as num?)?.toDouble(),
      timeline: json['timeline']?.toString() ?? 'This week',
      photos: _parseStringList(json['photos'], resolveMedia: true),
      status: ConstructionPostStatus.fromApi(json['status']?.toString()),
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      posterName: poster?['displayName']?.toString(),
      posterPhone: poster?['phone']?.toString(),
      distanceKm: (json['distanceKm'] as num?)?.toDouble(),
      quotes: rawQuotes,
      quotesCount: (countMap?['quotes'] as num?)?.toInt() ?? rawQuotes.length,
    );
  }
}

class ProjectMilestoneModel {
  final String id;
  final String projectId;
  final String title;
  final MilestoneStatus status;
  final DateTime? date;
  final String notes;
  final List<String> photos;
  final int orderIndex;

  const ProjectMilestoneModel({
    required this.id,
    required this.projectId,
    required this.title,
    this.status = MilestoneStatus.pending,
    this.date,
    this.notes = '',
    this.photos = const [],
    this.orderIndex = 0,
  });

  ProjectMilestoneModel copyWith({
    MilestoneStatus? status,
    DateTime? date,
    String? notes,
  }) =>
      ProjectMilestoneModel(
        id: id,
        projectId: projectId,
        title: title,
        status: status ?? this.status,
        date: date ?? this.date,
        notes: notes ?? this.notes,
        photos: photos,
        orderIndex: orderIndex,
      );

  factory ProjectMilestoneModel.fromJson(Map<String, dynamic> json) {
    return ProjectMilestoneModel(
      id: json['id']?.toString() ?? '',
      projectId: json['projectId']?.toString() ?? '',
      title: json['title']?.toString() ?? 'Milestone',
      status: MilestoneStatus.fromApi(json['status']?.toString()),
      date: _parseNullableDate(json['date']),
      notes: json['notes']?.toString() ?? '',
      photos: _parseStringList(json['photos'], resolveMedia: true),
      orderIndex: (json['orderIndex'] as num?)?.toInt() ?? 0,
    );
  }
}

class ProjectExpenseModel {
  final String id;
  final String projectId;
  final String description;
  final double amount;
  final String category;
  final DateTime date;
  final DateTime createdAt;

  const ProjectExpenseModel({
    required this.id,
    required this.projectId,
    required this.description,
    required this.amount,
    this.category = 'Materials',
    required this.date,
    required this.createdAt,
  });

  factory ProjectExpenseModel.fromJson(Map<String, dynamic> json) {
    return ProjectExpenseModel(
      id: json['id']?.toString() ?? '',
      projectId: json['projectId']?.toString() ?? '',
      description: json['description']?.toString() ?? 'Expense',
      amount: (json['amount'] as num?)?.toDouble() ?? 0.0,
      category: json['category']?.toString() ?? 'Materials',
      date: _parseDate(json['date']),
      createdAt: _parseDate(json['createdAt']),
    );
  }
}

class ProjectModel {
  final String id;
  final String userId;
  final String name;
  final String description;
  final String locality;
  final double lat;
  final double lng;
  final ProjectStatus status;
  final DateTime createdAt;
  final DateTime updatedAt;
  final List<ProjectMilestoneModel> milestones;
  final List<ProjectExpenseModel> expenses;

  const ProjectModel({
    required this.id,
    required this.userId,
    required this.name,
    this.description = '',
    this.locality = '',
    required this.lat,
    required this.lng,
    this.status = ProjectStatus.active,
    required this.createdAt,
    required this.updatedAt,
    this.milestones = const [],
    this.expenses = const [],
  });

  int get completedMilestonesCount =>
      milestones.where((m) => m.status == MilestoneStatus.completed).length;

  double get milestoneProgress => milestones.isEmpty
      ? 0.0
      : completedMilestonesCount / milestones.length;

  double get totalSpent =>
      expenses.fold<double>(0.0, (sum, e) => sum + e.amount);

  ProjectModel copyWith({
    ProjectStatus? status,
    List<ProjectMilestoneModel>? milestones,
    List<ProjectExpenseModel>? expenses,
  }) =>
      ProjectModel(
        id: id,
        userId: userId,
        name: name,
        description: description,
        locality: locality,
        lat: lat,
        lng: lng,
        status: status ?? this.status,
        createdAt: createdAt,
        updatedAt: updatedAt,
        milestones: milestones ?? this.milestones,
        expenses: expenses ?? this.expenses,
      );

  factory ProjectModel.fromJson(Map<String, dynamic> json) {
    final rawMilestones = (json['milestones'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .map(ProjectMilestoneModel.fromJson)
        .toList()
      ..sort((a, b) => a.orderIndex.compareTo(b.orderIndex));

    final rawExpenses = (json['expenses'] as List<dynamic>? ?? const [])
        .whereType<Map<String, dynamic>>()
        .map(ProjectExpenseModel.fromJson)
        .toList()
      ..sort((a, b) => b.date.compareTo(a.date));

    return ProjectModel(
      id: json['id']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Untitled Project',
      description: json['description']?.toString() ?? '',
      locality: json['locality']?.toString() ?? '',
      lat: (json['lat'] as num?)?.toDouble() ?? 0.0,
      lng: (json['lng'] as num?)?.toDouble() ?? 0.0,
      status: ProjectStatus.fromApi(json['status']?.toString()),
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      milestones: rawMilestones,
      expenses: rawExpenses,
    );
  }
}
