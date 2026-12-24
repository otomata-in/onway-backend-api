// GENERATED CODE — DO NOT EDIT BY HAND.
// Source: packages/contracts/openapi.json
// Regenerate via: pnpm --filter @sellox/contracts codegen:dart

import 'package:freezed_annotation/freezed_annotation.dart';

import 'enums.dart';

const DeepCollectionEquality _deepEquals = DeepCollectionEquality();
const Object _unset = Object();

Map<String, dynamic> _asJsonMap(Object? raw) {
  if (raw is Map<String, dynamic>) {
    return raw;
  }
  if (raw is Map<Object?, Object?>) {
    return raw.map<String, dynamic>(
      (Object? key, Object? value) =>
          MapEntry<String, dynamic>(key.toString(), value),
    );
  }
  throw FormatException('Expected JSON object map, got ${raw.runtimeType}');
}

List<Object?> _asJsonList(Object? raw) {
  if (raw is List<Object?>) {
    return raw;
  }
  throw FormatException('Expected JSON array list, got ${raw.runtimeType}');
}

@immutable
class AcceptOfferRequest {
  const AcceptOfferRequest({
    this.note,
  });

  factory AcceptOfferRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AcceptOfferRequest(
      note: data['note'] as String?,
    );
  }

  final String? note;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (note != null) 'note': note,
  };

  AcceptOfferRequest copyWith({
    Object? note = _unset,
  }) => AcceptOfferRequest(
    note: identical(note, _unset) ? this.note : note as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AcceptOfferRequest &&
          other.note == note);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    note,
  ]);

  @override
  String toString() => 'AcceptOfferRequest(note: $note)';
}

@immutable
class ActiveBoostSummaryDto {
  const ActiveBoostSummaryDto({
    required this.amountInr,
    required this.createdAt,
    this.endsAt,
    required this.id,
    required this.listingId,
    required this.listingPublicCode,
    required this.listingTitle,
    required this.paymentStatus,
    required this.plan,
    this.startsAt,
    required this.status,
  });

  factory ActiveBoostSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ActiveBoostSummaryDto(
      amountInr: (data['amountInr'] as num).toInt(),
      createdAt: data['createdAt'] as String,
      endsAt: data['endsAt'] as String?,
      id: data['id'] as String,
      listingId: data['listingId'] as String,
      listingPublicCode: data['listingPublicCode'] as String,
      listingTitle: data['listingTitle'] as String,
      paymentStatus: PaymentStatus.fromJson(data['paymentStatus']),
      plan: BoostPlan.fromJson(data['plan']),
      startsAt: data['startsAt'] as String?,
      status: BoostStatus.fromJson(data['status']),
    );
  }

  final int amountInr;
  final String createdAt;
  final String? endsAt;
  final String id;
  final String listingId;
  final String listingPublicCode;
  final String listingTitle;
  final PaymentStatus paymentStatus;
  final BoostPlan plan;
  final String? startsAt;
  final BoostStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    'createdAt': createdAt,
    'endsAt': endsAt,
    'id': id,
    'listingId': listingId,
    'listingPublicCode': listingPublicCode,
    'listingTitle': listingTitle,
    'paymentStatus': paymentStatus.toJson(),
    'plan': plan.toJson(),
    'startsAt': startsAt,
    'status': status.toJson(),
  };

  ActiveBoostSummaryDto copyWith({
    int? amountInr,
    String? createdAt,
    Object? endsAt = _unset,
    String? id,
    String? listingId,
    String? listingPublicCode,
    String? listingTitle,
    PaymentStatus? paymentStatus,
    BoostPlan? plan,
    Object? startsAt = _unset,
    BoostStatus? status,
  }) => ActiveBoostSummaryDto(
    amountInr: amountInr ?? this.amountInr,
    createdAt: createdAt ?? this.createdAt,
    endsAt: identical(endsAt, _unset) ? this.endsAt : endsAt as String?,
    id: id ?? this.id,
    listingId: listingId ?? this.listingId,
    listingPublicCode: listingPublicCode ?? this.listingPublicCode,
    listingTitle: listingTitle ?? this.listingTitle,
    paymentStatus: paymentStatus ?? this.paymentStatus,
    plan: plan ?? this.plan,
    startsAt: identical(startsAt, _unset) ? this.startsAt : startsAt as String?,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ActiveBoostSummaryDto &&
          other.amountInr == amountInr &&
          other.createdAt == createdAt &&
          other.endsAt == endsAt &&
          other.id == id &&
          other.listingId == listingId &&
          other.listingPublicCode == listingPublicCode &&
          other.listingTitle == listingTitle &&
          other.paymentStatus == paymentStatus &&
          other.plan == plan &&
          other.startsAt == startsAt &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    createdAt,
    endsAt,
    id,
    listingId,
    listingPublicCode,
    listingTitle,
    paymentStatus,
    plan,
    startsAt,
    status,
  ]);

  @override
  String toString() => 'ActiveBoostSummaryDto(amountInr: $amountInr, createdAt: $createdAt, endsAt: $endsAt, id: $id, listingId: $listingId, listingPublicCode: $listingPublicCode, listingTitle: $listingTitle, paymentStatus: $paymentStatus, plan: $plan, startsAt: $startsAt, status: $status)';
}

@immutable
class AdminAppealsListResponse {
  const AdminAppealsListResponse({
    required this.items,
    required this.pagination,
  });

  factory AdminAppealsListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminAppealsListResponse(
      items: _asJsonList(data['items']).map<ModerationAppealDto>((Object? item0) => ModerationAppealDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      pagination: PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
    );
  }

  final List<ModerationAppealDto> items;
  final PaginationMeta pagination;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((ModerationAppealDto item0) => item0.toJson()).toList(growable: false),
    'pagination': pagination.toJson(),
  };

  AdminAppealsListResponse copyWith({
    List<ModerationAppealDto>? items,
    PaginationMeta? pagination,
  }) => AdminAppealsListResponse(
    items: items ?? this.items,
    pagination: pagination ?? this.pagination,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminAppealsListResponse &&
          _deepEquals.equals(other.items, items) &&
          other.pagination == pagination);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    pagination,
  ]);

  @override
  String toString() => 'AdminAppealsListResponse(items: $items, pagination: $pagination)';
}

@immutable
class AdminFlaggedMcpSignalDto {
  const AdminFlaggedMcpSignalDto({
    required this.createdAt,
    required this.riskLevel,
    required this.score,
    required this.signalId,
    required this.targetId,
    required this.targetType,
  });

  factory AdminFlaggedMcpSignalDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminFlaggedMcpSignalDto(
      createdAt: data['createdAt'] as String,
      riskLevel: data['riskLevel'] as String,
      score: (data['score'] as num).toInt(),
      signalId: data['signalId'] as String,
      targetId: data['targetId'] as String,
      targetType: data['targetType'] as String,
    );
  }

  final String createdAt;
  final String riskLevel;
  final int score;
  final String signalId;
  final String targetId;
  final String targetType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'createdAt': createdAt,
    'riskLevel': riskLevel,
    'score': score,
    'signalId': signalId,
    'targetId': targetId,
    'targetType': targetType,
  };

  AdminFlaggedMcpSignalDto copyWith({
    String? createdAt,
    String? riskLevel,
    int? score,
    String? signalId,
    String? targetId,
    String? targetType,
  }) => AdminFlaggedMcpSignalDto(
    createdAt: createdAt ?? this.createdAt,
    riskLevel: riskLevel ?? this.riskLevel,
    score: score ?? this.score,
    signalId: signalId ?? this.signalId,
    targetId: targetId ?? this.targetId,
    targetType: targetType ?? this.targetType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminFlaggedMcpSignalDto &&
          other.createdAt == createdAt &&
          other.riskLevel == riskLevel &&
          other.score == score &&
          other.signalId == signalId &&
          other.targetId == targetId &&
          other.targetType == targetType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    riskLevel,
    score,
    signalId,
    targetId,
    targetType,
  ]);

  @override
  String toString() => 'AdminFlaggedMcpSignalDto(createdAt: $createdAt, riskLevel: $riskLevel, score: $score, signalId: $signalId, targetId: $targetId, targetType: $targetType)';
}

@immutable
class AdminLocalityDto {
  const AdminLocalityDto({
    required this.aliases,
    required this.center,
    required this.defaultRadiusKm,
    required this.district,
    required this.hasBoundary,
    required this.id,
    required this.isServiceActive,
    required this.launchPhase,
    required this.name,
    required this.names,
    required this.slug,
    required this.state,
    required this.updatedAt,
  });

  factory AdminLocalityDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminLocalityDto(
      aliases: _asJsonList(data['aliases']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      center: GeoPoint.fromJson(_asJsonMap(data['center'])),
      defaultRadiusKm: (data['defaultRadiusKm'] as num).toDouble(),
      district: data['district'] as String,
      hasBoundary: data['hasBoundary'] as bool,
      id: data['id'] as String,
      isServiceActive: data['isServiceActive'] as bool,
      launchPhase: (data['launchPhase'] as num).toInt(),
      name: data['name'] as String,
      names: LocalizedText.fromJson(_asJsonMap(data['names'])),
      slug: data['slug'] as String,
      state: data['state'] as String,
      updatedAt: data['updatedAt'] as String,
    );
  }

  final List<String> aliases;
  final GeoPoint center;
  final double defaultRadiusKm;
  final String district;
  final bool hasBoundary;
  final String id;
  final bool isServiceActive;
  final int launchPhase;
  final String name;
  final LocalizedText names;
  final String slug;
  final String state;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'aliases': aliases,
    'center': center.toJson(),
    'defaultRadiusKm': defaultRadiusKm,
    'district': district,
    'hasBoundary': hasBoundary,
    'id': id,
    'isServiceActive': isServiceActive,
    'launchPhase': launchPhase,
    'name': name,
    'names': names.toJson(),
    'slug': slug,
    'state': state,
    'updatedAt': updatedAt,
  };

  AdminLocalityDto copyWith({
    List<String>? aliases,
    GeoPoint? center,
    double? defaultRadiusKm,
    String? district,
    bool? hasBoundary,
    String? id,
    bool? isServiceActive,
    int? launchPhase,
    String? name,
    LocalizedText? names,
    String? slug,
    String? state,
    String? updatedAt,
  }) => AdminLocalityDto(
    aliases: aliases ?? this.aliases,
    center: center ?? this.center,
    defaultRadiusKm: defaultRadiusKm ?? this.defaultRadiusKm,
    district: district ?? this.district,
    hasBoundary: hasBoundary ?? this.hasBoundary,
    id: id ?? this.id,
    isServiceActive: isServiceActive ?? this.isServiceActive,
    launchPhase: launchPhase ?? this.launchPhase,
    name: name ?? this.name,
    names: names ?? this.names,
    slug: slug ?? this.slug,
    state: state ?? this.state,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminLocalityDto &&
          _deepEquals.equals(other.aliases, aliases) &&
          other.center == center &&
          other.defaultRadiusKm == defaultRadiusKm &&
          other.district == district &&
          other.hasBoundary == hasBoundary &&
          other.id == id &&
          other.isServiceActive == isServiceActive &&
          other.launchPhase == launchPhase &&
          other.name == name &&
          other.names == names &&
          other.slug == slug &&
          other.state == state &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(aliases),
    center,
    defaultRadiusKm,
    district,
    hasBoundary,
    id,
    isServiceActive,
    launchPhase,
    name,
    names,
    slug,
    state,
    updatedAt,
  ]);

  @override
  String toString() => 'AdminLocalityDto(aliases: $aliases, center: $center, defaultRadiusKm: $defaultRadiusKm, district: $district, hasBoundary: $hasBoundary, id: $id, isServiceActive: $isServiceActive, launchPhase: $launchPhase, name: $name, names: $names, slug: $slug, state: $state, updatedAt: $updatedAt)';
}

@immutable
class AdminMcpTopClientDto {
  const AdminMcpTopClientDto({
    required this.callCount,
    required this.clientId,
    required this.clientName,
    required this.errorCount,
    required this.totalResultRows,
  });

  factory AdminMcpTopClientDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminMcpTopClientDto(
      callCount: (data['callCount'] as num).toInt(),
      clientId: data['clientId'] as String,
      clientName: data['clientName'] as String,
      errorCount: (data['errorCount'] as num).toInt(),
      totalResultRows: (data['totalResultRows'] as num).toInt(),
    );
  }

  final int callCount;
  final String clientId;
  final String clientName;
  final int errorCount;
  final int totalResultRows;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'callCount': callCount,
    'clientId': clientId,
    'clientName': clientName,
    'errorCount': errorCount,
    'totalResultRows': totalResultRows,
  };

  AdminMcpTopClientDto copyWith({
    int? callCount,
    String? clientId,
    String? clientName,
    int? errorCount,
    int? totalResultRows,
  }) => AdminMcpTopClientDto(
    callCount: callCount ?? this.callCount,
    clientId: clientId ?? this.clientId,
    clientName: clientName ?? this.clientName,
    errorCount: errorCount ?? this.errorCount,
    totalResultRows: totalResultRows ?? this.totalResultRows,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminMcpTopClientDto &&
          other.callCount == callCount &&
          other.clientId == clientId &&
          other.clientName == clientName &&
          other.errorCount == errorCount &&
          other.totalResultRows == totalResultRows);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    callCount,
    clientId,
    clientName,
    errorCount,
    totalResultRows,
  ]);

  @override
  String toString() => 'AdminMcpTopClientDto(callCount: $callCount, clientId: $clientId, clientName: $clientName, errorCount: $errorCount, totalResultRows: $totalResultRows)';
}

@immutable
class AdminMcpUsageResponse {
  const AdminMcpUsageResponse({
    required this.activeOauthTokenCount,
    required this.activePatCount,
    required this.errorCalls,
    required this.flaggedScrapingSignals,
    required this.generatedAt,
    required this.quotaExceededCalls,
    required this.topClients,
    required this.totalCalls,
    required this.windowHours,
  });

  factory AdminMcpUsageResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminMcpUsageResponse(
      activeOauthTokenCount: (data['activeOauthTokenCount'] as num).toInt(),
      activePatCount: (data['activePatCount'] as num).toInt(),
      errorCalls: (data['errorCalls'] as num).toInt(),
      flaggedScrapingSignals: _asJsonList(data['flaggedScrapingSignals']).map<AdminFlaggedMcpSignalDto>((Object? item0) => AdminFlaggedMcpSignalDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      generatedAt: data['generatedAt'] as String,
      quotaExceededCalls: (data['quotaExceededCalls'] as num).toInt(),
      topClients: _asJsonList(data['topClients']).map<AdminMcpTopClientDto>((Object? item0) => AdminMcpTopClientDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      totalCalls: (data['totalCalls'] as num).toInt(),
      windowHours: (data['windowHours'] as num).toInt(),
    );
  }

  final int activeOauthTokenCount;
  final int activePatCount;
  final int errorCalls;
  final List<AdminFlaggedMcpSignalDto> flaggedScrapingSignals;
  final String generatedAt;
  final int quotaExceededCalls;
  final List<AdminMcpTopClientDto> topClients;
  final int totalCalls;
  final int windowHours;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeOauthTokenCount': activeOauthTokenCount,
    'activePatCount': activePatCount,
    'errorCalls': errorCalls,
    'flaggedScrapingSignals': flaggedScrapingSignals.map<Map<String, dynamic>>((AdminFlaggedMcpSignalDto item0) => item0.toJson()).toList(growable: false),
    'generatedAt': generatedAt,
    'quotaExceededCalls': quotaExceededCalls,
    'topClients': topClients.map<Map<String, dynamic>>((AdminMcpTopClientDto item0) => item0.toJson()).toList(growable: false),
    'totalCalls': totalCalls,
    'windowHours': windowHours,
  };

  AdminMcpUsageResponse copyWith({
    int? activeOauthTokenCount,
    int? activePatCount,
    int? errorCalls,
    List<AdminFlaggedMcpSignalDto>? flaggedScrapingSignals,
    String? generatedAt,
    int? quotaExceededCalls,
    List<AdminMcpTopClientDto>? topClients,
    int? totalCalls,
    int? windowHours,
  }) => AdminMcpUsageResponse(
    activeOauthTokenCount: activeOauthTokenCount ?? this.activeOauthTokenCount,
    activePatCount: activePatCount ?? this.activePatCount,
    errorCalls: errorCalls ?? this.errorCalls,
    flaggedScrapingSignals: flaggedScrapingSignals ?? this.flaggedScrapingSignals,
    generatedAt: generatedAt ?? this.generatedAt,
    quotaExceededCalls: quotaExceededCalls ?? this.quotaExceededCalls,
    topClients: topClients ?? this.topClients,
    totalCalls: totalCalls ?? this.totalCalls,
    windowHours: windowHours ?? this.windowHours,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminMcpUsageResponse &&
          other.activeOauthTokenCount == activeOauthTokenCount &&
          other.activePatCount == activePatCount &&
          other.errorCalls == errorCalls &&
          _deepEquals.equals(other.flaggedScrapingSignals, flaggedScrapingSignals) &&
          other.generatedAt == generatedAt &&
          other.quotaExceededCalls == quotaExceededCalls &&
          _deepEquals.equals(other.topClients, topClients) &&
          other.totalCalls == totalCalls &&
          other.windowHours == windowHours);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeOauthTokenCount,
    activePatCount,
    errorCalls,
    _deepEquals.hash(flaggedScrapingSignals),
    generatedAt,
    quotaExceededCalls,
    _deepEquals.hash(topClients),
    totalCalls,
    windowHours,
  ]);

  @override
  String toString() => 'AdminMcpUsageResponse(activeOauthTokenCount: $activeOauthTokenCount, activePatCount: $activePatCount, errorCalls: $errorCalls, flaggedScrapingSignals: $flaggedScrapingSignals, generatedAt: $generatedAt, quotaExceededCalls: $quotaExceededCalls, topClients: $topClients, totalCalls: $totalCalls, windowHours: $windowHours)';
}

@immutable
class AdminMetricsDto {
  const AdminMetricsDto({
    required this.activeListingsByMode,
    required this.highRiskListingsLast24h,
    required this.mcpCallsLast24h,
    this.medianModerationSlaMinutes,
    required this.newUsersLast24h,
    required this.openReports,
    required this.pendingReviewListings,
  });

  factory AdminMetricsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminMetricsDto(
      activeListingsByMode: _asJsonMap(data['activeListingsByMode']).map<String, int>((String k0, Object? v0) => MapEntry<String, int>(k0, (v0 as num).toInt())),
      highRiskListingsLast24h: (data['highRiskListingsLast24h'] as num).toInt(),
      mcpCallsLast24h: (data['mcpCallsLast24h'] as num).toInt(),
      medianModerationSlaMinutes: (data['medianModerationSlaMinutes'] as num?)?.toDouble(),
      newUsersLast24h: (data['newUsersLast24h'] as num).toInt(),
      openReports: (data['openReports'] as num).toInt(),
      pendingReviewListings: (data['pendingReviewListings'] as num).toInt(),
    );
  }

  final Map<String, int> activeListingsByMode;
  final int highRiskListingsLast24h;
  final int mcpCallsLast24h;
  final double? medianModerationSlaMinutes;
  final int newUsersLast24h;
  final int openReports;
  final int pendingReviewListings;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeListingsByMode': activeListingsByMode,
    'highRiskListingsLast24h': highRiskListingsLast24h,
    'mcpCallsLast24h': mcpCallsLast24h,
    'medianModerationSlaMinutes': medianModerationSlaMinutes,
    'newUsersLast24h': newUsersLast24h,
    'openReports': openReports,
    'pendingReviewListings': pendingReviewListings,
  };

  AdminMetricsDto copyWith({
    Map<String, int>? activeListingsByMode,
    int? highRiskListingsLast24h,
    int? mcpCallsLast24h,
    Object? medianModerationSlaMinutes = _unset,
    int? newUsersLast24h,
    int? openReports,
    int? pendingReviewListings,
  }) => AdminMetricsDto(
    activeListingsByMode: activeListingsByMode ?? this.activeListingsByMode,
    highRiskListingsLast24h: highRiskListingsLast24h ?? this.highRiskListingsLast24h,
    mcpCallsLast24h: mcpCallsLast24h ?? this.mcpCallsLast24h,
    medianModerationSlaMinutes: identical(medianModerationSlaMinutes, _unset) ? this.medianModerationSlaMinutes : medianModerationSlaMinutes as double?,
    newUsersLast24h: newUsersLast24h ?? this.newUsersLast24h,
    openReports: openReports ?? this.openReports,
    pendingReviewListings: pendingReviewListings ?? this.pendingReviewListings,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminMetricsDto &&
          _deepEquals.equals(other.activeListingsByMode, activeListingsByMode) &&
          other.highRiskListingsLast24h == highRiskListingsLast24h &&
          other.mcpCallsLast24h == mcpCallsLast24h &&
          other.medianModerationSlaMinutes == medianModerationSlaMinutes &&
          other.newUsersLast24h == newUsersLast24h &&
          other.openReports == openReports &&
          other.pendingReviewListings == pendingReviewListings);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(activeListingsByMode),
    highRiskListingsLast24h,
    mcpCallsLast24h,
    medianModerationSlaMinutes,
    newUsersLast24h,
    openReports,
    pendingReviewListings,
  ]);

  @override
  String toString() => 'AdminMetricsDto(activeListingsByMode: $activeListingsByMode, highRiskListingsLast24h: $highRiskListingsLast24h, mcpCallsLast24h: $mcpCallsLast24h, medianModerationSlaMinutes: $medianModerationSlaMinutes, newUsersLast24h: $newUsersLast24h, openReports: $openReports, pendingReviewListings: $pendingReviewListings)';
}

@immutable
class AdminRevokeApiTokenResponse {
  const AdminRevokeApiTokenResponse({
    required this.cacheKeyEvicted,
    required this.id,
    required this.revoked,
    required this.revokedAt,
    required this.tokenPrefix,
  });

  factory AdminRevokeApiTokenResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AdminRevokeApiTokenResponse(
      cacheKeyEvicted: data['cacheKeyEvicted'] as bool,
      id: data['id'] as String,
      revoked: data['revoked'] as bool,
      revokedAt: data['revokedAt'] as String,
      tokenPrefix: data['tokenPrefix'] as String,
    );
  }

  final bool cacheKeyEvicted;
  final String id;
  final bool revoked;
  final String revokedAt;
  final String tokenPrefix;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'cacheKeyEvicted': cacheKeyEvicted,
    'id': id,
    'revoked': revoked,
    'revokedAt': revokedAt,
    'tokenPrefix': tokenPrefix,
  };

  AdminRevokeApiTokenResponse copyWith({
    bool? cacheKeyEvicted,
    String? id,
    bool? revoked,
    String? revokedAt,
    String? tokenPrefix,
  }) => AdminRevokeApiTokenResponse(
    cacheKeyEvicted: cacheKeyEvicted ?? this.cacheKeyEvicted,
    id: id ?? this.id,
    revoked: revoked ?? this.revoked,
    revokedAt: revokedAt ?? this.revokedAt,
    tokenPrefix: tokenPrefix ?? this.tokenPrefix,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AdminRevokeApiTokenResponse &&
          other.cacheKeyEvicted == cacheKeyEvicted &&
          other.id == id &&
          other.revoked == revoked &&
          other.revokedAt == revokedAt &&
          other.tokenPrefix == tokenPrefix);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    cacheKeyEvicted,
    id,
    revoked,
    revokedAt,
    tokenPrefix,
  ]);

  @override
  String toString() => 'AdminRevokeApiTokenResponse(cacheKeyEvicted: $cacheKeyEvicted, id: $id, revoked: $revoked, revokedAt: $revokedAt, tokenPrefix: $tokenPrefix)';
}

@immutable
class AgentActionDecisionResponse {
  const AgentActionDecisionResponse({
    required this.action,
  });

  factory AgentActionDecisionResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AgentActionDecisionResponse(
      action: AgentActionDto.fromJson(_asJsonMap(data['action'])),
    );
  }

  final AgentActionDto action;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'action': action.toJson(),
  };

  AgentActionDecisionResponse copyWith({
    AgentActionDto? action,
  }) => AgentActionDecisionResponse(
    action: action ?? this.action,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AgentActionDecisionResponse &&
          other.action == action);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    action,
  ]);

  @override
  String toString() => 'AgentActionDecisionResponse(action: $action)';
}

@immutable
class AgentActionDto {
  const AgentActionDto({
    this.clientName,
    required this.createdAt,
    this.decidedAt,
    this.errorMessage,
    this.executedAt,
    required this.expiresAt,
    required this.id,
    required this.kind,
    required this.payload,
    required this.payloadDigest,
    this.resultSummary,
    required this.status,
    required this.summary,
    this.targetConversationId,
    this.targetListingId,
    this.tokenId,
    required this.updatedAt,
    required this.userId,
  });

  factory AgentActionDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AgentActionDto(
      clientName: data['clientName'] as String?,
      createdAt: data['createdAt'] as String,
      decidedAt: data['decidedAt'] as String?,
      errorMessage: data['errorMessage'] as String?,
      executedAt: data['executedAt'] as String?,
      expiresAt: data['expiresAt'] as String,
      id: data['id'] as String,
      kind: AgentActionKind.fromJson(data['kind']),
      payload: _asJsonMap(data['payload']),
      payloadDigest: data['payloadDigest'] as String,
      resultSummary: data['resultSummary'] as String?,
      status: AgentActionStatus.fromJson(data['status']),
      summary: data['summary'] as String,
      targetConversationId: data['targetConversationId'] as String?,
      targetListingId: data['targetListingId'] as String?,
      tokenId: data['tokenId'] as String?,
      updatedAt: data['updatedAt'] as String,
      userId: data['userId'] as String,
    );
  }

  final String? clientName;
  final String createdAt;
  final String? decidedAt;
  final String? errorMessage;
  final String? executedAt;
  final String expiresAt;
  final String id;
  final AgentActionKind kind;
  final Map<String, dynamic> payload;
  final String payloadDigest;
  final String? resultSummary;
  final AgentActionStatus status;
  final String summary;
  final String? targetConversationId;
  final String? targetListingId;
  final String? tokenId;
  final String updatedAt;
  final String userId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clientName': clientName,
    'createdAt': createdAt,
    if (decidedAt != null) 'decidedAt': decidedAt,
    if (errorMessage != null) 'errorMessage': errorMessage,
    if (executedAt != null) 'executedAt': executedAt,
    'expiresAt': expiresAt,
    'id': id,
    'kind': kind.toJson(),
    'payload': payload,
    'payloadDigest': payloadDigest,
    if (resultSummary != null) 'resultSummary': resultSummary,
    'status': status.toJson(),
    'summary': summary,
    if (targetConversationId != null) 'targetConversationId': targetConversationId,
    if (targetListingId != null) 'targetListingId': targetListingId,
    if (tokenId != null) 'tokenId': tokenId,
    'updatedAt': updatedAt,
    'userId': userId,
  };

  AgentActionDto copyWith({
    Object? clientName = _unset,
    String? createdAt,
    Object? decidedAt = _unset,
    Object? errorMessage = _unset,
    Object? executedAt = _unset,
    String? expiresAt,
    String? id,
    AgentActionKind? kind,
    Map<String, dynamic>? payload,
    String? payloadDigest,
    Object? resultSummary = _unset,
    AgentActionStatus? status,
    String? summary,
    Object? targetConversationId = _unset,
    Object? targetListingId = _unset,
    Object? tokenId = _unset,
    String? updatedAt,
    String? userId,
  }) => AgentActionDto(
    clientName: identical(clientName, _unset) ? this.clientName : clientName as String?,
    createdAt: createdAt ?? this.createdAt,
    decidedAt: identical(decidedAt, _unset) ? this.decidedAt : decidedAt as String?,
    errorMessage: identical(errorMessage, _unset) ? this.errorMessage : errorMessage as String?,
    executedAt: identical(executedAt, _unset) ? this.executedAt : executedAt as String?,
    expiresAt: expiresAt ?? this.expiresAt,
    id: id ?? this.id,
    kind: kind ?? this.kind,
    payload: payload ?? this.payload,
    payloadDigest: payloadDigest ?? this.payloadDigest,
    resultSummary: identical(resultSummary, _unset) ? this.resultSummary : resultSummary as String?,
    status: status ?? this.status,
    summary: summary ?? this.summary,
    targetConversationId: identical(targetConversationId, _unset) ? this.targetConversationId : targetConversationId as String?,
    targetListingId: identical(targetListingId, _unset) ? this.targetListingId : targetListingId as String?,
    tokenId: identical(tokenId, _unset) ? this.tokenId : tokenId as String?,
    updatedAt: updatedAt ?? this.updatedAt,
    userId: userId ?? this.userId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AgentActionDto &&
          other.clientName == clientName &&
          other.createdAt == createdAt &&
          other.decidedAt == decidedAt &&
          other.errorMessage == errorMessage &&
          other.executedAt == executedAt &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.kind == kind &&
          _deepEquals.equals(other.payload, payload) &&
          other.payloadDigest == payloadDigest &&
          other.resultSummary == resultSummary &&
          other.status == status &&
          other.summary == summary &&
          other.targetConversationId == targetConversationId &&
          other.targetListingId == targetListingId &&
          other.tokenId == tokenId &&
          other.updatedAt == updatedAt &&
          other.userId == userId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientName,
    createdAt,
    decidedAt,
    errorMessage,
    executedAt,
    expiresAt,
    id,
    kind,
    _deepEquals.hash(payload),
    payloadDigest,
    resultSummary,
    status,
    summary,
    targetConversationId,
    targetListingId,
    tokenId,
    updatedAt,
    userId,
  ]);

  @override
  String toString() => 'AgentActionDto(clientName: $clientName, createdAt: $createdAt, decidedAt: $decidedAt, errorMessage: $errorMessage, executedAt: $executedAt, expiresAt: $expiresAt, id: $id, kind: $kind, payload: $payload, payloadDigest: $payloadDigest, resultSummary: $resultSummary, status: $status, summary: $summary, targetConversationId: $targetConversationId, targetListingId: $targetListingId, tokenId: $tokenId, updatedAt: $updatedAt, userId: $userId)';
}

@immutable
class AgentActionListResponse {
  const AgentActionListResponse({
    required this.items,
    required this.pagination,
    required this.pendingCount,
  });

  factory AgentActionListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AgentActionListResponse(
      items: _asJsonList(data['items']).map<AgentActionDto>((Object? item0) => AgentActionDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      pagination: PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
      pendingCount: (data['pendingCount'] as num).toInt(),
    );
  }

  final List<AgentActionDto> items;
  final PaginationMeta pagination;
  final int pendingCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((AgentActionDto item0) => item0.toJson()).toList(growable: false),
    'pagination': pagination.toJson(),
    'pendingCount': pendingCount,
  };

  AgentActionListResponse copyWith({
    List<AgentActionDto>? items,
    PaginationMeta? pagination,
    int? pendingCount,
  }) => AgentActionListResponse(
    items: items ?? this.items,
    pagination: pagination ?? this.pagination,
    pendingCount: pendingCount ?? this.pendingCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AgentActionListResponse &&
          _deepEquals.equals(other.items, items) &&
          other.pagination == pagination &&
          other.pendingCount == pendingCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    pagination,
    pendingCount,
  ]);

  @override
  String toString() => 'AgentActionListResponse(items: $items, pagination: $pagination, pendingCount: $pendingCount)';
}

@immutable
class AiChatDoneEvent {
  const AiChatDoneEvent({
    required this.data,
    required this.event,
  });

  factory AiChatDoneEvent.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatDoneEvent(
      data: AiChatDoneEventData.fromJson(_asJsonMap(data['data'])),
      event: AiChatDoneEventEvent.fromJson(data['event']),
    );
  }

  final AiChatDoneEventData data;
  final AiChatDoneEventEvent event;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.toJson(),
    'event': event.toJson(),
  };

  AiChatDoneEvent copyWith({
    AiChatDoneEventData? data,
    AiChatDoneEventEvent? event,
  }) => AiChatDoneEvent(
    data: data ?? this.data,
    event: event ?? this.event,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatDoneEvent &&
          other.data == data &&
          other.event == event);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    data,
    event,
  ]);

  @override
  String toString() => 'AiChatDoneEvent(data: $data, event: $event)';
}

@immutable
class AiChatDoneEventData {
  const AiChatDoneEventData({
    this.finishReason = AiChatDoneEventDataFinishReason.stop,
    required this.requestId,
    required this.sessionId,
  });

  factory AiChatDoneEventData.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatDoneEventData(
      finishReason: data['finishReason'] == null ? AiChatDoneEventDataFinishReason.stop : AiChatDoneEventDataFinishReason.fromJson(data['finishReason']),
      requestId: data['requestId'] as String,
      sessionId: data['sessionId'] as String,
    );
  }

  final AiChatDoneEventDataFinishReason finishReason;
  final String requestId;
  final String sessionId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'finishReason': finishReason.toJson(),
    'requestId': requestId,
    'sessionId': sessionId,
  };

  AiChatDoneEventData copyWith({
    AiChatDoneEventDataFinishReason? finishReason,
    String? requestId,
    String? sessionId,
  }) => AiChatDoneEventData(
    finishReason: finishReason ?? this.finishReason,
    requestId: requestId ?? this.requestId,
    sessionId: sessionId ?? this.sessionId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatDoneEventData &&
          other.finishReason == finishReason &&
          other.requestId == requestId &&
          other.sessionId == sessionId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    finishReason,
    requestId,
    sessionId,
  ]);

  @override
  String toString() => 'AiChatDoneEventData(finishReason: $finishReason, requestId: $requestId, sessionId: $sessionId)';
}

@immutable
class AiChatErrorEvent {
  const AiChatErrorEvent({
    required this.data,
    required this.event,
  });

  factory AiChatErrorEvent.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatErrorEvent(
      data: AiChatErrorEventData.fromJson(_asJsonMap(data['data'])),
      event: AiChatErrorEventEvent.fromJson(data['event']),
    );
  }

  final AiChatErrorEventData data;
  final AiChatErrorEventEvent event;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.toJson(),
    'event': event.toJson(),
  };

  AiChatErrorEvent copyWith({
    AiChatErrorEventData? data,
    AiChatErrorEventEvent? event,
  }) => AiChatErrorEvent(
    data: data ?? this.data,
    event: event ?? this.event,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatErrorEvent &&
          other.data == data &&
          other.event == event);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    data,
    event,
  ]);

  @override
  String toString() => 'AiChatErrorEvent(data: $data, event: $event)';
}

@immutable
class AiChatErrorEventData {
  const AiChatErrorEventData({
    required this.code,
    required this.message,
    this.retryable = false,
  });

  factory AiChatErrorEventData.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatErrorEventData(
      code: ErrorCode.fromJson(data['code']),
      message: data['message'] as String,
      retryable: (data['retryable'] as bool?) ?? false,
    );
  }

  final ErrorCode code;
  final String message;
  final bool retryable;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'code': code.toJson(),
    'message': message,
    'retryable': retryable,
  };

  AiChatErrorEventData copyWith({
    ErrorCode? code,
    String? message,
    bool? retryable,
  }) => AiChatErrorEventData(
    code: code ?? this.code,
    message: message ?? this.message,
    retryable: retryable ?? this.retryable,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatErrorEventData &&
          other.code == code &&
          other.message == message &&
          other.retryable == retryable);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    code,
    message,
    retryable,
  ]);

  @override
  String toString() => 'AiChatErrorEventData(code: $code, message: $message, retryable: $retryable)';
}

@immutable
class AiChatHistoryMessage {
  const AiChatHistoryMessage({
    required this.content,
    required this.role,
  });

  factory AiChatHistoryMessage.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatHistoryMessage(
      content: data['content'] as String,
      role: AiChatRole.fromJson(data['role']),
    );
  }

  final String content;
  final AiChatRole role;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'content': content,
    'role': role.toJson(),
  };

  AiChatHistoryMessage copyWith({
    String? content,
    AiChatRole? role,
  }) => AiChatHistoryMessage(
    content: content ?? this.content,
    role: role ?? this.role,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatHistoryMessage &&
          other.content == content &&
          other.role == role);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    content,
    role,
  ]);

  @override
  String toString() => 'AiChatHistoryMessage(content: $content, role: $role)';
}

@immutable
class AiChatHitlConfirmEvent {
  const AiChatHitlConfirmEvent({
    required this.data,
    required this.event,
  });

  factory AiChatHitlConfirmEvent.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatHitlConfirmEvent(
      data: AiChatHitlConfirmEventData.fromJson(_asJsonMap(data['data'])),
      event: AiChatHitlConfirmEventEvent.fromJson(data['event']),
    );
  }

  final AiChatHitlConfirmEventData data;
  final AiChatHitlConfirmEventEvent event;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.toJson(),
    'event': event.toJson(),
  };

  AiChatHitlConfirmEvent copyWith({
    AiChatHitlConfirmEventData? data,
    AiChatHitlConfirmEventEvent? event,
  }) => AiChatHitlConfirmEvent(
    data: data ?? this.data,
    event: event ?? this.event,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatHitlConfirmEvent &&
          other.data == data &&
          other.event == event);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    data,
    event,
  ]);

  @override
  String toString() => 'AiChatHitlConfirmEvent(data: $data, event: $event)';
}

@immutable
class AiChatHitlConfirmEventData {
  const AiChatHitlConfirmEventData({
    required this.agentActionId,
    required this.expiresAt,
    required this.kind,
    required this.payloadDigest,
    required this.summary,
  });

  factory AiChatHitlConfirmEventData.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatHitlConfirmEventData(
      agentActionId: data['agentActionId'] as String,
      expiresAt: data['expiresAt'] as String,
      kind: AgentActionKind.fromJson(data['kind']),
      payloadDigest: data['payloadDigest'] as String,
      summary: data['summary'] as String,
    );
  }

  final String agentActionId;
  final String expiresAt;
  final AgentActionKind kind;
  final String payloadDigest;
  final String summary;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'agentActionId': agentActionId,
    'expiresAt': expiresAt,
    'kind': kind.toJson(),
    'payloadDigest': payloadDigest,
    'summary': summary,
  };

  AiChatHitlConfirmEventData copyWith({
    String? agentActionId,
    String? expiresAt,
    AgentActionKind? kind,
    String? payloadDigest,
    String? summary,
  }) => AiChatHitlConfirmEventData(
    agentActionId: agentActionId ?? this.agentActionId,
    expiresAt: expiresAt ?? this.expiresAt,
    kind: kind ?? this.kind,
    payloadDigest: payloadDigest ?? this.payloadDigest,
    summary: summary ?? this.summary,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatHitlConfirmEventData &&
          other.agentActionId == agentActionId &&
          other.expiresAt == expiresAt &&
          other.kind == kind &&
          other.payloadDigest == payloadDigest &&
          other.summary == summary);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    agentActionId,
    expiresAt,
    kind,
    payloadDigest,
    summary,
  ]);

  @override
  String toString() => 'AiChatHitlConfirmEventData(agentActionId: $agentActionId, expiresAt: $expiresAt, kind: $kind, payloadDigest: $payloadDigest, summary: $summary)';
}

@immutable
class AiChatListingCardsEvent {
  const AiChatListingCardsEvent({
    required this.data,
    required this.event,
  });

  factory AiChatListingCardsEvent.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatListingCardsEvent(
      data: AiChatListingCardsEventData.fromJson(_asJsonMap(data['data'])),
      event: AiChatListingCardsEventEvent.fromJson(data['event']),
    );
  }

  final AiChatListingCardsEventData data;
  final AiChatListingCardsEventEvent event;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.toJson(),
    'event': event.toJson(),
  };

  AiChatListingCardsEvent copyWith({
    AiChatListingCardsEventData? data,
    AiChatListingCardsEventEvent? event,
  }) => AiChatListingCardsEvent(
    data: data ?? this.data,
    event: event ?? this.event,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatListingCardsEvent &&
          other.data == data &&
          other.event == event);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    data,
    event,
  ]);

  @override
  String toString() => 'AiChatListingCardsEvent(data: $data, event: $event)';
}

@immutable
class AiChatListingCardsEventData {
  const AiChatListingCardsEventData({
    required this.listings,
    this.querySummary,
  });

  factory AiChatListingCardsEventData.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatListingCardsEventData(
      listings: _asJsonList(data['listings']).map<ListingCardDto>((Object? item0) => ListingCardDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      querySummary: data['querySummary'] as String?,
    );
  }

  final List<ListingCardDto> listings;
  final String? querySummary;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'listings': listings.map<Map<String, dynamic>>((ListingCardDto item0) => item0.toJson()).toList(growable: false),
    if (querySummary != null) 'querySummary': querySummary,
  };

  AiChatListingCardsEventData copyWith({
    List<ListingCardDto>? listings,
    Object? querySummary = _unset,
  }) => AiChatListingCardsEventData(
    listings: listings ?? this.listings,
    querySummary: identical(querySummary, _unset) ? this.querySummary : querySummary as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatListingCardsEventData &&
          _deepEquals.equals(other.listings, listings) &&
          other.querySummary == querySummary);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(listings),
    querySummary,
  ]);

  @override
  String toString() => 'AiChatListingCardsEventData(listings: $listings, querySummary: $querySummary)';
}

@immutable
class AiChatRequest {
  const AiChatRequest({
    this.history = const <AiChatHistoryMessage>[],
    this.locale = Language.en,
    required this.message,
    this.modeKey,
    this.point,
    this.sessionId,
  });

  factory AiChatRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatRequest(
      history: data['history'] == null ? const <AiChatHistoryMessage>[] : _asJsonList(data['history']).map<AiChatHistoryMessage>((Object? item0) => AiChatHistoryMessage.fromJson(_asJsonMap(item0))).toList(growable: false),
      locale: data['locale'] == null ? Language.en : Language.fromJson(data['locale']),
      message: data['message'] as String,
      modeKey: data['modeKey'] == null ? null : ModeKey.fromJson(data['modeKey']),
      point: data['point'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['point'])),
      sessionId: data['sessionId'] as String?,
    );
  }

  final List<AiChatHistoryMessage> history;
  final Language locale;
  final String message;
  final ModeKey? modeKey;
  final GeoPoint? point;
  final String? sessionId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'history': history.map<Map<String, dynamic>>((AiChatHistoryMessage item0) => item0.toJson()).toList(growable: false),
    'locale': locale.toJson(),
    'message': message,
    if (modeKey != null) 'modeKey': modeKey!.toJson(),
    if (point != null) 'point': point!.toJson(),
    if (sessionId != null) 'sessionId': sessionId,
  };

  AiChatRequest copyWith({
    List<AiChatHistoryMessage>? history,
    Language? locale,
    String? message,
    Object? modeKey = _unset,
    Object? point = _unset,
    Object? sessionId = _unset,
  }) => AiChatRequest(
    history: history ?? this.history,
    locale: locale ?? this.locale,
    message: message ?? this.message,
    modeKey: identical(modeKey, _unset) ? this.modeKey : modeKey as ModeKey?,
    point: identical(point, _unset) ? this.point : point as GeoPoint?,
    sessionId: identical(sessionId, _unset) ? this.sessionId : sessionId as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatRequest &&
          _deepEquals.equals(other.history, history) &&
          other.locale == locale &&
          other.message == message &&
          other.modeKey == modeKey &&
          other.point == point &&
          other.sessionId == sessionId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(history),
    locale,
    message,
    modeKey,
    point,
    sessionId,
  ]);

  @override
  String toString() => 'AiChatRequest(history: $history, locale: $locale, message: $message, modeKey: $modeKey, point: $point, sessionId: $sessionId)';
}

@immutable
class AiChatTextDeltaEvent {
  const AiChatTextDeltaEvent({
    required this.data,
    required this.event,
  });

  factory AiChatTextDeltaEvent.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatTextDeltaEvent(
      data: AiChatTextDeltaEventData.fromJson(_asJsonMap(data['data'])),
      event: AiChatTextDeltaEventEvent.fromJson(data['event']),
    );
  }

  final AiChatTextDeltaEventData data;
  final AiChatTextDeltaEventEvent event;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.toJson(),
    'event': event.toJson(),
  };

  AiChatTextDeltaEvent copyWith({
    AiChatTextDeltaEventData? data,
    AiChatTextDeltaEventEvent? event,
  }) => AiChatTextDeltaEvent(
    data: data ?? this.data,
    event: event ?? this.event,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatTextDeltaEvent &&
          other.data == data &&
          other.event == event);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    data,
    event,
  ]);

  @override
  String toString() => 'AiChatTextDeltaEvent(data: $data, event: $event)';
}

@immutable
class AiChatTextDeltaEventData {
  const AiChatTextDeltaEventData({
    required this.delta,
    this.sequence,
  });

  factory AiChatTextDeltaEventData.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatTextDeltaEventData(
      delta: data['delta'] as String,
      sequence: (data['sequence'] as num?)?.toInt(),
    );
  }

  final String delta;
  final int? sequence;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'delta': delta,
    if (sequence != null) 'sequence': sequence,
  };

  AiChatTextDeltaEventData copyWith({
    String? delta,
    Object? sequence = _unset,
  }) => AiChatTextDeltaEventData(
    delta: delta ?? this.delta,
    sequence: identical(sequence, _unset) ? this.sequence : sequence as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatTextDeltaEventData &&
          other.delta == delta &&
          other.sequence == sequence);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    delta,
    sequence,
  ]);

  @override
  String toString() => 'AiChatTextDeltaEventData(delta: $delta, sequence: $sequence)';
}

@immutable
class AiChatToolCallEvent {
  const AiChatToolCallEvent({
    required this.data,
    required this.event,
  });

  factory AiChatToolCallEvent.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatToolCallEvent(
      data: AiChatToolCallEventData.fromJson(_asJsonMap(data['data'])),
      event: AiChatToolCallEventEvent.fromJson(data['event']),
    );
  }

  final AiChatToolCallEventData data;
  final AiChatToolCallEventEvent event;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.toJson(),
    'event': event.toJson(),
  };

  AiChatToolCallEvent copyWith({
    AiChatToolCallEventData? data,
    AiChatToolCallEventEvent? event,
  }) => AiChatToolCallEvent(
    data: data ?? this.data,
    event: event ?? this.event,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatToolCallEvent &&
          other.data == data &&
          other.event == event);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    data,
    event,
  ]);

  @override
  String toString() => 'AiChatToolCallEvent(data: $data, event: $event)';
}

@immutable
class AiChatToolCallEventData {
  const AiChatToolCallEventData({
    required this.callId,
    required this.status,
    this.summary,
    required this.tool,
  });

  factory AiChatToolCallEventData.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiChatToolCallEventData(
      callId: data['callId'] as String,
      status: AiChatToolCallEventDataStatus.fromJson(data['status']),
      summary: data['summary'] as String?,
      tool: data['tool'] as String,
    );
  }

  final String callId;
  final AiChatToolCallEventDataStatus status;
  final String? summary;
  final String tool;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'callId': callId,
    'status': status.toJson(),
    if (summary != null) 'summary': summary,
    'tool': tool,
  };

  AiChatToolCallEventData copyWith({
    String? callId,
    AiChatToolCallEventDataStatus? status,
    Object? summary = _unset,
    String? tool,
  }) => AiChatToolCallEventData(
    callId: callId ?? this.callId,
    status: status ?? this.status,
    summary: identical(summary, _unset) ? this.summary : summary as String?,
    tool: tool ?? this.tool,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiChatToolCallEventData &&
          other.callId == callId &&
          other.status == status &&
          other.summary == summary &&
          other.tool == tool);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    callId,
    status,
    summary,
    tool,
  ]);

  @override
  String toString() => 'AiChatToolCallEventData(callId: $callId, status: $status, summary: $summary, tool: $tool)';
}

@immutable
class AiDraftJobDto {
  const AiDraftJobDto({
    this.completedAt,
    required this.createdAt,
    this.errorMessage,
    required this.id,
    required this.mediaIds,
    required this.status,
    this.suggestion,
    required this.updatedAt,
  });

  factory AiDraftJobDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiDraftJobDto(
      completedAt: data['completedAt'] as String?,
      createdAt: data['createdAt'] as String,
      errorMessage: data['errorMessage'] as String?,
      id: data['id'] as String,
      mediaIds: _asJsonList(data['mediaIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      status: AiJobStatus.fromJson(data['status']),
      suggestion: data['suggestion'] == null ? null : AiDraftSuggestionDto.fromJson(_asJsonMap(data['suggestion'])),
      updatedAt: data['updatedAt'] as String,
    );
  }

  final String? completedAt;
  final String createdAt;
  final String? errorMessage;
  final String id;
  final List<String> mediaIds;
  final AiJobStatus status;
  final AiDraftSuggestionDto? suggestion;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (completedAt != null) 'completedAt': completedAt,
    'createdAt': createdAt,
    if (errorMessage != null) 'errorMessage': errorMessage,
    'id': id,
    'mediaIds': mediaIds,
    'status': status.toJson(),
    'suggestion': suggestion?.toJson(),
    'updatedAt': updatedAt,
  };

  AiDraftJobDto copyWith({
    Object? completedAt = _unset,
    String? createdAt,
    Object? errorMessage = _unset,
    String? id,
    List<String>? mediaIds,
    AiJobStatus? status,
    Object? suggestion = _unset,
    String? updatedAt,
  }) => AiDraftJobDto(
    completedAt: identical(completedAt, _unset) ? this.completedAt : completedAt as String?,
    createdAt: createdAt ?? this.createdAt,
    errorMessage: identical(errorMessage, _unset) ? this.errorMessage : errorMessage as String?,
    id: id ?? this.id,
    mediaIds: mediaIds ?? this.mediaIds,
    status: status ?? this.status,
    suggestion: identical(suggestion, _unset) ? this.suggestion : suggestion as AiDraftSuggestionDto?,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiDraftJobDto &&
          other.completedAt == completedAt &&
          other.createdAt == createdAt &&
          other.errorMessage == errorMessage &&
          other.id == id &&
          _deepEquals.equals(other.mediaIds, mediaIds) &&
          other.status == status &&
          other.suggestion == suggestion &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    completedAt,
    createdAt,
    errorMessage,
    id,
    _deepEquals.hash(mediaIds),
    status,
    suggestion,
    updatedAt,
  ]);

  @override
  String toString() => 'AiDraftJobDto(completedAt: $completedAt, createdAt: $createdAt, errorMessage: $errorMessage, id: $id, mediaIds: $mediaIds, status: $status, suggestion: $suggestion, updatedAt: $updatedAt)';
}

@immutable
class AiDraftSuggestionDto {
  const AiDraftSuggestionDto({
    required this.attributes,
    required this.categoryKey,
    this.condition,
    required this.confidenceMap,
    required this.description,
    required this.listingType,
    required this.modeKey,
    this.qualityWarnings = const <AiQualityWarningDto>[],
    this.suggestedPriceInr,
    required this.title,
  });

  factory AiDraftSuggestionDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiDraftSuggestionDto(
      attributes: _asJsonMap(data['attributes']),
      categoryKey: data['categoryKey'] as String,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      confidenceMap: _asJsonMap(data['confidenceMap']).map<String, double>((String k0, Object? v0) => MapEntry<String, double>(k0, (v0 as num).toDouble())),
      description: LocalizedText.fromJson(_asJsonMap(data['description'])),
      listingType: ListingType.fromJson(data['listingType']),
      modeKey: ModeKey.fromJson(data['modeKey']),
      qualityWarnings: data['qualityWarnings'] == null ? const <AiQualityWarningDto>[] : _asJsonList(data['qualityWarnings']).map<AiQualityWarningDto>((Object? item0) => AiQualityWarningDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      suggestedPriceInr: (data['suggestedPriceInr'] as num?)?.toInt(),
      title: LocalizedText.fromJson(_asJsonMap(data['title'])),
    );
  }

  final Map<String, dynamic> attributes;
  final String categoryKey;
  final ItemCondition? condition;
  final Map<String, double> confidenceMap;
  final LocalizedText description;
  final ListingType listingType;
  final ModeKey modeKey;
  final List<AiQualityWarningDto> qualityWarnings;
  final int? suggestedPriceInr;
  final LocalizedText title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'attributes': attributes,
    'categoryKey': categoryKey,
    'condition': condition?.toJson(),
    'confidenceMap': confidenceMap,
    'description': description.toJson(),
    'listingType': listingType.toJson(),
    'modeKey': modeKey.toJson(),
    'qualityWarnings': qualityWarnings.map<Map<String, dynamic>>((AiQualityWarningDto item0) => item0.toJson()).toList(growable: false),
    'suggestedPriceInr': suggestedPriceInr,
    'title': title.toJson(),
  };

  AiDraftSuggestionDto copyWith({
    Map<String, dynamic>? attributes,
    String? categoryKey,
    Object? condition = _unset,
    Map<String, double>? confidenceMap,
    LocalizedText? description,
    ListingType? listingType,
    ModeKey? modeKey,
    List<AiQualityWarningDto>? qualityWarnings,
    Object? suggestedPriceInr = _unset,
    LocalizedText? title,
  }) => AiDraftSuggestionDto(
    attributes: attributes ?? this.attributes,
    categoryKey: categoryKey ?? this.categoryKey,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    confidenceMap: confidenceMap ?? this.confidenceMap,
    description: description ?? this.description,
    listingType: listingType ?? this.listingType,
    modeKey: modeKey ?? this.modeKey,
    qualityWarnings: qualityWarnings ?? this.qualityWarnings,
    suggestedPriceInr: identical(suggestedPriceInr, _unset) ? this.suggestedPriceInr : suggestedPriceInr as int?,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiDraftSuggestionDto &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          _deepEquals.equals(other.confidenceMap, confidenceMap) &&
          other.description == description &&
          other.listingType == listingType &&
          other.modeKey == modeKey &&
          _deepEquals.equals(other.qualityWarnings, qualityWarnings) &&
          other.suggestedPriceInr == suggestedPriceInr &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(attributes),
    categoryKey,
    condition,
    _deepEquals.hash(confidenceMap),
    description,
    listingType,
    modeKey,
    _deepEquals.hash(qualityWarnings),
    suggestedPriceInr,
    title,
  ]);

  @override
  String toString() => 'AiDraftSuggestionDto(attributes: $attributes, categoryKey: $categoryKey, condition: $condition, confidenceMap: $confidenceMap, description: $description, listingType: $listingType, modeKey: $modeKey, qualityWarnings: $qualityWarnings, suggestedPriceInr: $suggestedPriceInr, title: $title)';
}

@immutable
class AiQualityWarningDto {
  const AiQualityWarningDto({
    required this.code,
    this.field,
    required this.message,
    required this.severity,
  });

  factory AiQualityWarningDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AiQualityWarningDto(
      code: data['code'] as String,
      field: data['field'] as String?,
      message: data['message'] as String,
      severity: AiQualityWarningSeverity.fromJson(data['severity']),
    );
  }

  final String code;
  final String? field;
  final String message;
  final AiQualityWarningSeverity severity;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'code': code,
    if (field != null) 'field': field,
    'message': message,
    'severity': severity.toJson(),
  };

  AiQualityWarningDto copyWith({
    String? code,
    Object? field = _unset,
    String? message,
    AiQualityWarningSeverity? severity,
  }) => AiQualityWarningDto(
    code: code ?? this.code,
    field: identical(field, _unset) ? this.field : field as String?,
    message: message ?? this.message,
    severity: severity ?? this.severity,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AiQualityWarningDto &&
          other.code == code &&
          other.field == field &&
          other.message == message &&
          other.severity == severity);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    code,
    field,
    message,
    severity,
  ]);

  @override
  String toString() => 'AiQualityWarningDto(code: $code, field: $field, message: $message, severity: $severity)';
}

@immutable
class AnswerQuestionRequest {
  const AnswerQuestionRequest({
    required this.answer,
  });

  factory AnswerQuestionRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AnswerQuestionRequest(
      answer: data['answer'] as String,
    );
  }

  final String answer;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'answer': answer,
  };

  AnswerQuestionRequest copyWith({
    String? answer,
  }) => AnswerQuestionRequest(
    answer: answer ?? this.answer,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AnswerQuestionRequest &&
          other.answer == answer);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    answer,
  ]);

  @override
  String toString() => 'AnswerQuestionRequest(answer: $answer)';
}

@immutable
class ApiErrorBody {
  const ApiErrorBody({
    required this.code,
    this.details,
    this.localizedMessage,
    required this.message,
    required this.requestId,
  });

  factory ApiErrorBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ApiErrorBody(
      code: ErrorCode.fromJson(data['code']),
      details: data['details'] == null ? null : _asJsonList(data['details']).map<ApiErrorDetail>((Object? item0) => ApiErrorDetail.fromJson(_asJsonMap(item0))).toList(growable: false),
      localizedMessage: data['localizedMessage'] as String?,
      message: data['message'] as String,
      requestId: data['requestId'] as String,
    );
  }

  final ErrorCode code;
  final List<ApiErrorDetail>? details;
  final String? localizedMessage;
  final String message;
  final String requestId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'code': code.toJson(),
    if (details != null) 'details': details!.map<Map<String, dynamic>>((ApiErrorDetail item0) => item0.toJson()).toList(growable: false),
    if (localizedMessage != null) 'localizedMessage': localizedMessage,
    'message': message,
    'requestId': requestId,
  };

  ApiErrorBody copyWith({
    ErrorCode? code,
    Object? details = _unset,
    Object? localizedMessage = _unset,
    String? message,
    String? requestId,
  }) => ApiErrorBody(
    code: code ?? this.code,
    details: identical(details, _unset) ? this.details : details as List<ApiErrorDetail>?,
    localizedMessage: identical(localizedMessage, _unset) ? this.localizedMessage : localizedMessage as String?,
    message: message ?? this.message,
    requestId: requestId ?? this.requestId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ApiErrorBody &&
          other.code == code &&
          _deepEquals.equals(other.details, details) &&
          other.localizedMessage == localizedMessage &&
          other.message == message &&
          other.requestId == requestId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    code,
    _deepEquals.hash(details),
    localizedMessage,
    message,
    requestId,
  ]);

  @override
  String toString() => 'ApiErrorBody(code: $code, details: $details, localizedMessage: $localizedMessage, message: $message, requestId: $requestId)';
}

@immutable
class ApiErrorDetail {
  const ApiErrorDetail({
    this.field,
    this.issue,
    required this.message,
  });

  factory ApiErrorDetail.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ApiErrorDetail(
      field: data['field'] as String?,
      issue: data['issue'] as String?,
      message: data['message'] as String,
    );
  }

  final String? field;
  final String? issue;
  final String message;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (field != null) 'field': field,
    if (issue != null) 'issue': issue,
    'message': message,
  };

  ApiErrorDetail copyWith({
    Object? field = _unset,
    Object? issue = _unset,
    String? message,
  }) => ApiErrorDetail(
    field: identical(field, _unset) ? this.field : field as String?,
    issue: identical(issue, _unset) ? this.issue : issue as String?,
    message: message ?? this.message,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ApiErrorDetail &&
          other.field == field &&
          other.issue == issue &&
          other.message == message);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    field,
    issue,
    message,
  ]);

  @override
  String toString() => 'ApiErrorDetail(field: $field, issue: $issue, message: $message)';
}

@immutable
class ApiErrorEnvelope {
  const ApiErrorEnvelope({
    required this.error,
  });

  factory ApiErrorEnvelope.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ApiErrorEnvelope(
      error: ApiErrorBody.fromJson(_asJsonMap(data['error'])),
    );
  }

  final ApiErrorBody error;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'error': error.toJson(),
  };

  ApiErrorEnvelope copyWith({
    ApiErrorBody? error,
  }) => ApiErrorEnvelope(
    error: error ?? this.error,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ApiErrorEnvelope &&
          other.error == error);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    error,
  ]);

  @override
  String toString() => 'ApiErrorEnvelope(error: $error)';
}

@immutable
class ApproveAgentActionRequest {
  const ApproveAgentActionRequest({
    this.amountInr,
    this.note,
    this.payloadDigest,
    this.priceInr,
  });

  factory ApproveAgentActionRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ApproveAgentActionRequest(
      amountInr: (data['amountInr'] as num?)?.toInt(),
      note: data['note'] as String?,
      payloadDigest: data['payloadDigest'] as String?,
      priceInr: (data['priceInr'] as num?)?.toInt(),
    );
  }

  final int? amountInr;
  final String? note;
  final String? payloadDigest;
  final int? priceInr;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (amountInr != null) 'amountInr': amountInr,
    if (note != null) 'note': note,
    if (payloadDigest != null) 'payloadDigest': payloadDigest,
    if (priceInr != null) 'priceInr': priceInr,
  };

  ApproveAgentActionRequest copyWith({
    Object? amountInr = _unset,
    Object? note = _unset,
    Object? payloadDigest = _unset,
    Object? priceInr = _unset,
  }) => ApproveAgentActionRequest(
    amountInr: identical(amountInr, _unset) ? this.amountInr : amountInr as int?,
    note: identical(note, _unset) ? this.note : note as String?,
    payloadDigest: identical(payloadDigest, _unset) ? this.payloadDigest : payloadDigest as String?,
    priceInr: identical(priceInr, _unset) ? this.priceInr : priceInr as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ApproveAgentActionRequest &&
          other.amountInr == amountInr &&
          other.note == note &&
          other.payloadDigest == payloadDigest &&
          other.priceInr == priceInr);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    note,
    payloadDigest,
    priceInr,
  ]);

  @override
  String toString() => 'ApproveAgentActionRequest(amountInr: $amountInr, note: $note, payloadDigest: $payloadDigest, priceInr: $priceInr)';
}

@immutable
class ArchiveConversationBody {
  const ArchiveConversationBody({
    this.archived = true,
  });

  factory ArchiveConversationBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ArchiveConversationBody(
      archived: (data['archived'] as bool?) ?? true,
    );
  }

  final bool archived;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'archived': archived,
  };

  ArchiveConversationBody copyWith({
    bool? archived,
  }) => ArchiveConversationBody(
    archived: archived ?? this.archived,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ArchiveConversationBody &&
          other.archived == archived);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    archived,
  ]);

  @override
  String toString() => 'ArchiveConversationBody(archived: $archived)';
}

@immutable
class ArchiveConversationResponse {
  const ArchiveConversationResponse({
    required this.archived,
    required this.id,
  });

  factory ArchiveConversationResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ArchiveConversationResponse(
      archived: data['archived'] as bool,
      id: data['id'] as String,
    );
  }

  final bool archived;
  final String id;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'archived': archived,
    'id': id,
  };

  ArchiveConversationResponse copyWith({
    bool? archived,
    String? id,
  }) => ArchiveConversationResponse(
    archived: archived ?? this.archived,
    id: id ?? this.id,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ArchiveConversationResponse &&
          other.archived == archived &&
          other.id == id);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    archived,
    id,
  ]);

  @override
  String toString() => 'ArchiveConversationResponse(archived: $archived, id: $id)';
}

@immutable
class AttributeRangeFilter {
  const AttributeRangeFilter({
    this.max,
    this.min,
  });

  factory AttributeRangeFilter.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AttributeRangeFilter(
      max: (data['max'] as num?)?.toDouble(),
      min: (data['min'] as num?)?.toDouble(),
    );
  }

  final double? max;
  final double? min;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (max != null) 'max': max,
    if (min != null) 'min': min,
  };

  AttributeRangeFilter copyWith({
    Object? max = _unset,
    Object? min = _unset,
  }) => AttributeRangeFilter(
    max: identical(max, _unset) ? this.max : max as double?,
    min: identical(min, _unset) ? this.min : min as double?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AttributeRangeFilter &&
          other.max == max &&
          other.min == min);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    max,
    min,
  ]);

  @override
  String toString() => 'AttributeRangeFilter(max: $max, min: $min)';
}

@immutable
class AuthSessionResponse {
  const AuthSessionResponse({
    required this.accessToken,
    required this.expiresInSec,
    required this.isNewUser,
    required this.refreshToken,
    required this.user,
  });

  factory AuthSessionResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AuthSessionResponse(
      accessToken: data['accessToken'] as String,
      expiresInSec: (data['expiresInSec'] as num).toInt(),
      isNewUser: data['isNewUser'] as bool,
      refreshToken: data['refreshToken'] as String,
      user: AuthSessionUser.fromJson(_asJsonMap(data['user'])),
    );
  }

  final String accessToken;
  final int expiresInSec;
  final bool isNewUser;
  final String refreshToken;
  final AuthSessionUser user;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'accessToken': accessToken,
    'expiresInSec': expiresInSec,
    'isNewUser': isNewUser,
    'refreshToken': refreshToken,
    'user': user.toJson(),
  };

  AuthSessionResponse copyWith({
    String? accessToken,
    int? expiresInSec,
    bool? isNewUser,
    String? refreshToken,
    AuthSessionUser? user,
  }) => AuthSessionResponse(
    accessToken: accessToken ?? this.accessToken,
    expiresInSec: expiresInSec ?? this.expiresInSec,
    isNewUser: isNewUser ?? this.isNewUser,
    refreshToken: refreshToken ?? this.refreshToken,
    user: user ?? this.user,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AuthSessionResponse &&
          other.accessToken == accessToken &&
          other.expiresInSec == expiresInSec &&
          other.isNewUser == isNewUser &&
          other.refreshToken == refreshToken &&
          other.user == user);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    accessToken,
    expiresInSec,
    isNewUser,
    refreshToken,
    user,
  ]);

  @override
  String toString() => 'AuthSessionResponse(accessToken: $accessToken, expiresInSec: $expiresInSec, isNewUser: $isNewUser, refreshToken: $refreshToken, user: $user)';
}

@immutable
class AuthSessionUser {
  const AuthSessionUser({
    this.avatarUrl,
    required this.displayName,
    this.email,
    required this.id,
    required this.language,
    this.phoneMasked,
    required this.role,
    required this.status,
    required this.verifications,
  });

  factory AuthSessionUser.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return AuthSessionUser(
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      email: data['email'] as String?,
      id: data['id'] as String,
      language: Language.fromJson(data['language']),
      phoneMasked: data['phoneMasked'] as String?,
      role: UserRole.fromJson(data['role']),
      status: UserStatus.fromJson(data['status']),
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String displayName;
  final String? email;
  final String id;
  final Language language;
  final String? phoneMasked;
  final UserRole role;
  final UserStatus status;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (avatarUrl != null) 'avatarUrl': avatarUrl,
    'displayName': displayName,
    if (email != null) 'email': email,
    'id': id,
    'language': language.toJson(),
    if (phoneMasked != null) 'phoneMasked': phoneMasked,
    'role': role.toJson(),
    'status': status.toJson(),
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  AuthSessionUser copyWith({
    Object? avatarUrl = _unset,
    String? displayName,
    Object? email = _unset,
    String? id,
    Language? language,
    Object? phoneMasked = _unset,
    UserRole? role,
    UserStatus? status,
    List<VerificationType>? verifications,
  }) => AuthSessionUser(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    email: identical(email, _unset) ? this.email : email as String?,
    id: id ?? this.id,
    language: language ?? this.language,
    phoneMasked: identical(phoneMasked, _unset) ? this.phoneMasked : phoneMasked as String?,
    role: role ?? this.role,
    status: status ?? this.status,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is AuthSessionUser &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.email == email &&
          other.id == id &&
          other.language == language &&
          other.phoneMasked == phoneMasked &&
          other.role == role &&
          other.status == status &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    displayName,
    email,
    id,
    language,
    phoneMasked,
    role,
    status,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'AuthSessionUser(avatarUrl: $avatarUrl, displayName: $displayName, email: $email, id: $id, language: $language, phoneMasked: $phoneMasked, role: $role, status: $status, verifications: $verifications)';
}

@immutable
class BatchCreateListingDraftsRequest {
  const BatchCreateListingDraftsRequest({
    required this.items,
    this.source = BatchDraftSource.csvImport,
  });

  factory BatchCreateListingDraftsRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BatchCreateListingDraftsRequest(
      items: _asJsonList(data['items']).map<BatchListingDraftItem>((Object? item0) => BatchListingDraftItem.fromJson(_asJsonMap(item0))).toList(growable: false),
      source: data['source'] == null ? BatchDraftSource.csvImport : BatchDraftSource.fromJson(data['source']),
    );
  }

  final List<BatchListingDraftItem> items;
  final BatchDraftSource source;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((BatchListingDraftItem item0) => item0.toJson()).toList(growable: false),
    'source': source.toJson(),
  };

  BatchCreateListingDraftsRequest copyWith({
    List<BatchListingDraftItem>? items,
    BatchDraftSource? source,
  }) => BatchCreateListingDraftsRequest(
    items: items ?? this.items,
    source: source ?? this.source,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BatchCreateListingDraftsRequest &&
          _deepEquals.equals(other.items, items) &&
          other.source == source);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    source,
  ]);

  @override
  String toString() => 'BatchCreateListingDraftsRequest(items: $items, source: $source)';
}

@immutable
class BatchCreateListingDraftsResponse {
  const BatchCreateListingDraftsResponse({
    required this.created,
    required this.createdCount,
    this.errors = const <BatchDraftRowErrorDto>[],
    this.failedCount = 0,
  });

  factory BatchCreateListingDraftsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BatchCreateListingDraftsResponse(
      created: _asJsonList(data['created']).map<BatchDraftCreatedItemDto>((Object? item0) => BatchDraftCreatedItemDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      createdCount: (data['createdCount'] as num).toInt(),
      errors: data['errors'] == null ? const <BatchDraftRowErrorDto>[] : _asJsonList(data['errors']).map<BatchDraftRowErrorDto>((Object? item0) => BatchDraftRowErrorDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      failedCount: (data['failedCount'] as num?)?.toInt() ?? 0,
    );
  }

  final List<BatchDraftCreatedItemDto> created;
  final int createdCount;
  final List<BatchDraftRowErrorDto> errors;
  final int failedCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'created': created.map<Map<String, dynamic>>((BatchDraftCreatedItemDto item0) => item0.toJson()).toList(growable: false),
    'createdCount': createdCount,
    'errors': errors.map<Map<String, dynamic>>((BatchDraftRowErrorDto item0) => item0.toJson()).toList(growable: false),
    'failedCount': failedCount,
  };

  BatchCreateListingDraftsResponse copyWith({
    List<BatchDraftCreatedItemDto>? created,
    int? createdCount,
    List<BatchDraftRowErrorDto>? errors,
    int? failedCount,
  }) => BatchCreateListingDraftsResponse(
    created: created ?? this.created,
    createdCount: createdCount ?? this.createdCount,
    errors: errors ?? this.errors,
    failedCount: failedCount ?? this.failedCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BatchCreateListingDraftsResponse &&
          _deepEquals.equals(other.created, created) &&
          other.createdCount == createdCount &&
          _deepEquals.equals(other.errors, errors) &&
          other.failedCount == failedCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(created),
    createdCount,
    _deepEquals.hash(errors),
    failedCount,
  ]);

  @override
  String toString() => 'BatchCreateListingDraftsResponse(created: $created, createdCount: $createdCount, errors: $errors, failedCount: $failedCount)';
}

@immutable
class BatchDraftCreatedItemDto {
  const BatchDraftCreatedItemDto({
    required this.categoryKey,
    this.clientRefId,
    required this.index,
    required this.listingId,
    required this.publicCode,
    this.status = BatchDraftCreatedItemDtoStatus.draft,
  });

  factory BatchDraftCreatedItemDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BatchDraftCreatedItemDto(
      categoryKey: data['categoryKey'] as String,
      clientRefId: data['clientRefId'] as String?,
      index: (data['index'] as num).toInt(),
      listingId: data['listingId'] as String,
      publicCode: data['publicCode'] as String,
      status: data['status'] == null ? BatchDraftCreatedItemDtoStatus.draft : BatchDraftCreatedItemDtoStatus.fromJson(data['status']),
    );
  }

  final String categoryKey;
  final String? clientRefId;
  final int index;
  final String listingId;
  final String publicCode;
  final BatchDraftCreatedItemDtoStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'categoryKey': categoryKey,
    if (clientRefId != null) 'clientRefId': clientRefId,
    'index': index,
    'listingId': listingId,
    'publicCode': publicCode,
    'status': status.toJson(),
  };

  BatchDraftCreatedItemDto copyWith({
    String? categoryKey,
    Object? clientRefId = _unset,
    int? index,
    String? listingId,
    String? publicCode,
    BatchDraftCreatedItemDtoStatus? status,
  }) => BatchDraftCreatedItemDto(
    categoryKey: categoryKey ?? this.categoryKey,
    clientRefId: identical(clientRefId, _unset) ? this.clientRefId : clientRefId as String?,
    index: index ?? this.index,
    listingId: listingId ?? this.listingId,
    publicCode: publicCode ?? this.publicCode,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BatchDraftCreatedItemDto &&
          other.categoryKey == categoryKey &&
          other.clientRefId == clientRefId &&
          other.index == index &&
          other.listingId == listingId &&
          other.publicCode == publicCode &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    categoryKey,
    clientRefId,
    index,
    listingId,
    publicCode,
    status,
  ]);

  @override
  String toString() => 'BatchDraftCreatedItemDto(categoryKey: $categoryKey, clientRefId: $clientRefId, index: $index, listingId: $listingId, publicCode: $publicCode, status: $status)';
}

@immutable
class BatchDraftRowErrorDto {
  const BatchDraftRowErrorDto({
    this.clientRefId,
    required this.code,
    required this.index,
    required this.message,
  });

  factory BatchDraftRowErrorDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BatchDraftRowErrorDto(
      clientRefId: data['clientRefId'] as String?,
      code: ErrorCode.fromJson(data['code']),
      index: (data['index'] as num).toInt(),
      message: data['message'] as String,
    );
  }

  final String? clientRefId;
  final ErrorCode code;
  final int index;
  final String message;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (clientRefId != null) 'clientRefId': clientRefId,
    'code': code.toJson(),
    'index': index,
    'message': message,
  };

  BatchDraftRowErrorDto copyWith({
    Object? clientRefId = _unset,
    ErrorCode? code,
    int? index,
    String? message,
  }) => BatchDraftRowErrorDto(
    clientRefId: identical(clientRefId, _unset) ? this.clientRefId : clientRefId as String?,
    code: code ?? this.code,
    index: index ?? this.index,
    message: message ?? this.message,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BatchDraftRowErrorDto &&
          other.clientRefId == clientRefId &&
          other.code == code &&
          other.index == index &&
          other.message == message);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientRefId,
    code,
    index,
    message,
  ]);

  @override
  String toString() => 'BatchDraftRowErrorDto(clientRefId: $clientRefId, code: $code, index: $index, message: $message)';
}

@immutable
class BatchListingDraftItem {
  const BatchListingDraftItem({
    this.attributes = const <String, dynamic>{},
    this.boundary,
    required this.categoryKey,
    this.clientRefId,
    this.condition,
    this.description,
    this.listingType = ListingType.sale,
    this.localityId,
    required this.location,
    this.locationPrecision = LocationPrecision.approximate,
    this.mediaIds,
    this.negotiable = true,
    this.openToExchange = false,
    this.priceInr,
    this.title,
  });

  factory BatchListingDraftItem.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BatchListingDraftItem(
      attributes: data['attributes'] == null ? const <String, dynamic>{} : _asJsonMap(data['attributes']),
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      categoryKey: data['categoryKey'] as String,
      clientRefId: data['clientRefId'] as String?,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      description: data['description'] as String?,
      listingType: data['listingType'] == null ? ListingType.sale : ListingType.fromJson(data['listingType']),
      localityId: data['localityId'] as String?,
      location: GeoPoint.fromJson(_asJsonMap(data['location'])),
      locationPrecision: data['locationPrecision'] == null ? LocationPrecision.approximate : LocationPrecision.fromJson(data['locationPrecision']),
      mediaIds: data['mediaIds'] == null ? null : _asJsonList(data['mediaIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      negotiable: (data['negotiable'] as bool?) ?? true,
      openToExchange: (data['openToExchange'] as bool?) ?? false,
      priceInr: (data['priceInr'] as num?)?.toInt(),
      title: data['title'] as String?,
    );
  }

  final Map<String, dynamic> attributes;
  final GeoPolygon? boundary;
  final String categoryKey;
  final String? clientRefId;
  final ItemCondition? condition;
  final String? description;
  final ListingType listingType;
  final String? localityId;
  final GeoPoint location;
  final LocationPrecision locationPrecision;
  final List<String>? mediaIds;
  final bool negotiable;
  final bool openToExchange;
  final int? priceInr;
  final String? title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'attributes': attributes,
    if (boundary != null) 'boundary': boundary!.toJson(),
    'categoryKey': categoryKey,
    if (clientRefId != null) 'clientRefId': clientRefId,
    if (condition != null) 'condition': condition!.toJson(),
    if (description != null) 'description': description,
    'listingType': listingType.toJson(),
    if (localityId != null) 'localityId': localityId,
    'location': location.toJson(),
    'locationPrecision': locationPrecision.toJson(),
    if (mediaIds != null) 'mediaIds': mediaIds,
    'negotiable': negotiable,
    'openToExchange': openToExchange,
    if (priceInr != null) 'priceInr': priceInr,
    if (title != null) 'title': title,
  };

  BatchListingDraftItem copyWith({
    Map<String, dynamic>? attributes,
    Object? boundary = _unset,
    String? categoryKey,
    Object? clientRefId = _unset,
    Object? condition = _unset,
    Object? description = _unset,
    ListingType? listingType,
    Object? localityId = _unset,
    GeoPoint? location,
    LocationPrecision? locationPrecision,
    Object? mediaIds = _unset,
    bool? negotiable,
    bool? openToExchange,
    Object? priceInr = _unset,
    Object? title = _unset,
  }) => BatchListingDraftItem(
    attributes: attributes ?? this.attributes,
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    categoryKey: categoryKey ?? this.categoryKey,
    clientRefId: identical(clientRefId, _unset) ? this.clientRefId : clientRefId as String?,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    description: identical(description, _unset) ? this.description : description as String?,
    listingType: listingType ?? this.listingType,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    location: location ?? this.location,
    locationPrecision: locationPrecision ?? this.locationPrecision,
    mediaIds: identical(mediaIds, _unset) ? this.mediaIds : mediaIds as List<String>?,
    negotiable: negotiable ?? this.negotiable,
    openToExchange: openToExchange ?? this.openToExchange,
    priceInr: identical(priceInr, _unset) ? this.priceInr : priceInr as int?,
    title: identical(title, _unset) ? this.title : title as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BatchListingDraftItem &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.boundary == boundary &&
          other.categoryKey == categoryKey &&
          other.clientRefId == clientRefId &&
          other.condition == condition &&
          other.description == description &&
          other.listingType == listingType &&
          other.localityId == localityId &&
          other.location == location &&
          other.locationPrecision == locationPrecision &&
          _deepEquals.equals(other.mediaIds, mediaIds) &&
          other.negotiable == negotiable &&
          other.openToExchange == openToExchange &&
          other.priceInr == priceInr &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(attributes),
    boundary,
    categoryKey,
    clientRefId,
    condition,
    description,
    listingType,
    localityId,
    location,
    locationPrecision,
    _deepEquals.hash(mediaIds),
    negotiable,
    openToExchange,
    priceInr,
    title,
  ]);

  @override
  String toString() => 'BatchListingDraftItem(attributes: $attributes, boundary: $boundary, categoryKey: $categoryKey, clientRefId: $clientRefId, condition: $condition, description: $description, listingType: $listingType, localityId: $localityId, location: $location, locationPrecision: $locationPrecision, mediaIds: $mediaIds, negotiable: $negotiable, openToExchange: $openToExchange, priceInr: $priceInr, title: $title)';
}

@immutable
class BlockActionResponse {
  const BlockActionResponse({
    required this.blocked,
    required this.blockedUserId,
  });

  factory BlockActionResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BlockActionResponse(
      blocked: data['blocked'] as bool,
      blockedUserId: data['blockedUserId'] as String,
    );
  }

  final bool blocked;
  final String blockedUserId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'blocked': blocked,
    'blockedUserId': blockedUserId,
  };

  BlockActionResponse copyWith({
    bool? blocked,
    String? blockedUserId,
  }) => BlockActionResponse(
    blocked: blocked ?? this.blocked,
    blockedUserId: blockedUserId ?? this.blockedUserId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BlockActionResponse &&
          other.blocked == blocked &&
          other.blockedUserId == blockedUserId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    blocked,
    blockedUserId,
  ]);

  @override
  String toString() => 'BlockActionResponse(blocked: $blocked, blockedUserId: $blockedUserId)';
}

@immutable
class BlockUserDto {
  const BlockUserDto({
    this.avatarUrl,
    required this.blockedAt,
    required this.displayName,
    required this.userId,
  });

  factory BlockUserDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BlockUserDto(
      avatarUrl: data['avatarUrl'] as String?,
      blockedAt: data['blockedAt'] as String,
      displayName: data['displayName'] as String,
      userId: data['userId'] as String,
    );
  }

  final String? avatarUrl;
  final String blockedAt;
  final String displayName;
  final String userId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'blockedAt': blockedAt,
    'displayName': displayName,
    'userId': userId,
  };

  BlockUserDto copyWith({
    Object? avatarUrl = _unset,
    String? blockedAt,
    String? displayName,
    String? userId,
  }) => BlockUserDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    blockedAt: blockedAt ?? this.blockedAt,
    displayName: displayName ?? this.displayName,
    userId: userId ?? this.userId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BlockUserDto &&
          other.avatarUrl == avatarUrl &&
          other.blockedAt == blockedAt &&
          other.displayName == displayName &&
          other.userId == userId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    blockedAt,
    displayName,
    userId,
  ]);

  @override
  String toString() => 'BlockUserDto(avatarUrl: $avatarUrl, blockedAt: $blockedAt, displayName: $displayName, userId: $userId)';
}

@immutable
class BoostCheckoutResponse {
  const BoostCheckoutResponse({
    required this.amountInr,
    required this.boostId,
    this.checkoutUrl,
    this.currency = BoostCheckoutResponseCurrency.inr,
    required this.expiresAt,
    required this.listingId,
    required this.paymentId,
    required this.plan,
    required this.provider,
    required this.providerOrderId,
    required this.status,
  });

  factory BoostCheckoutResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BoostCheckoutResponse(
      amountInr: (data['amountInr'] as num).toInt(),
      boostId: data['boostId'] as String,
      checkoutUrl: data['checkoutUrl'] as String?,
      currency: data['currency'] == null ? BoostCheckoutResponseCurrency.inr : BoostCheckoutResponseCurrency.fromJson(data['currency']),
      expiresAt: data['expiresAt'] as String,
      listingId: data['listingId'] as String,
      paymentId: data['paymentId'] as String,
      plan: BoostPlan.fromJson(data['plan']),
      provider: PaymentProvider.fromJson(data['provider']),
      providerOrderId: data['providerOrderId'] as String,
      status: PaymentStatus.fromJson(data['status']),
    );
  }

  final int amountInr;
  final String boostId;
  final String? checkoutUrl;
  final BoostCheckoutResponseCurrency currency;
  final String expiresAt;
  final String listingId;
  final String paymentId;
  final BoostPlan plan;
  final PaymentProvider provider;
  final String providerOrderId;
  final PaymentStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    'boostId': boostId,
    if (checkoutUrl != null) 'checkoutUrl': checkoutUrl,
    'currency': currency.toJson(),
    'expiresAt': expiresAt,
    'listingId': listingId,
    'paymentId': paymentId,
    'plan': plan.toJson(),
    'provider': provider.toJson(),
    'providerOrderId': providerOrderId,
    'status': status.toJson(),
  };

  BoostCheckoutResponse copyWith({
    int? amountInr,
    String? boostId,
    Object? checkoutUrl = _unset,
    BoostCheckoutResponseCurrency? currency,
    String? expiresAt,
    String? listingId,
    String? paymentId,
    BoostPlan? plan,
    PaymentProvider? provider,
    String? providerOrderId,
    PaymentStatus? status,
  }) => BoostCheckoutResponse(
    amountInr: amountInr ?? this.amountInr,
    boostId: boostId ?? this.boostId,
    checkoutUrl: identical(checkoutUrl, _unset) ? this.checkoutUrl : checkoutUrl as String?,
    currency: currency ?? this.currency,
    expiresAt: expiresAt ?? this.expiresAt,
    listingId: listingId ?? this.listingId,
    paymentId: paymentId ?? this.paymentId,
    plan: plan ?? this.plan,
    provider: provider ?? this.provider,
    providerOrderId: providerOrderId ?? this.providerOrderId,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BoostCheckoutResponse &&
          other.amountInr == amountInr &&
          other.boostId == boostId &&
          other.checkoutUrl == checkoutUrl &&
          other.currency == currency &&
          other.expiresAt == expiresAt &&
          other.listingId == listingId &&
          other.paymentId == paymentId &&
          other.plan == plan &&
          other.provider == provider &&
          other.providerOrderId == providerOrderId &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    boostId,
    checkoutUrl,
    currency,
    expiresAt,
    listingId,
    paymentId,
    plan,
    provider,
    providerOrderId,
    status,
  ]);

  @override
  String toString() => 'BoostCheckoutResponse(amountInr: $amountInr, boostId: $boostId, checkoutUrl: $checkoutUrl, currency: $currency, expiresAt: $expiresAt, listingId: $listingId, paymentId: $paymentId, plan: $plan, provider: $provider, providerOrderId: $providerOrderId, status: $status)';
}

@immutable
class BoostPlanDto {
  const BoostPlanDto({
    this.currency = BoostCheckoutResponseCurrency.inr,
    required this.description,
    required this.durationDays,
    required this.features,
    required this.name,
    required this.plan,
    required this.priceInr,
    this.recommended = false,
  });

  factory BoostPlanDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BoostPlanDto(
      currency: data['currency'] == null ? BoostCheckoutResponseCurrency.inr : BoostCheckoutResponseCurrency.fromJson(data['currency']),
      description: LocalizedText.fromJson(_asJsonMap(data['description'])),
      durationDays: (data['durationDays'] as num).toInt(),
      features: _asJsonList(data['features']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      name: LocalizedText.fromJson(_asJsonMap(data['name'])),
      plan: BoostPlan.fromJson(data['plan']),
      priceInr: (data['priceInr'] as num).toInt(),
      recommended: (data['recommended'] as bool?) ?? false,
    );
  }

  final BoostCheckoutResponseCurrency currency;
  final LocalizedText description;
  final int durationDays;
  final List<String> features;
  final LocalizedText name;
  final BoostPlan plan;
  final int priceInr;
  final bool recommended;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'currency': currency.toJson(),
    'description': description.toJson(),
    'durationDays': durationDays,
    'features': features,
    'name': name.toJson(),
    'plan': plan.toJson(),
    'priceInr': priceInr,
    'recommended': recommended,
  };

  BoostPlanDto copyWith({
    BoostCheckoutResponseCurrency? currency,
    LocalizedText? description,
    int? durationDays,
    List<String>? features,
    LocalizedText? name,
    BoostPlan? plan,
    int? priceInr,
    bool? recommended,
  }) => BoostPlanDto(
    currency: currency ?? this.currency,
    description: description ?? this.description,
    durationDays: durationDays ?? this.durationDays,
    features: features ?? this.features,
    name: name ?? this.name,
    plan: plan ?? this.plan,
    priceInr: priceInr ?? this.priceInr,
    recommended: recommended ?? this.recommended,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BoostPlanDto &&
          other.currency == currency &&
          other.description == description &&
          other.durationDays == durationDays &&
          _deepEquals.equals(other.features, features) &&
          other.name == name &&
          other.plan == plan &&
          other.priceInr == priceInr &&
          other.recommended == recommended);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    currency,
    description,
    durationDays,
    _deepEquals.hash(features),
    name,
    plan,
    priceInr,
    recommended,
  ]);

  @override
  String toString() => 'BoostPlanDto(currency: $currency, description: $description, durationDays: $durationDays, features: $features, name: $name, plan: $plan, priceInr: $priceInr, recommended: $recommended)';
}

@immutable
class BoostPlansListResponse {
  const BoostPlansListResponse({
    required this.plans,
  });

  factory BoostPlansListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return BoostPlansListResponse(
      plans: _asJsonList(data['plans']).map<BoostPlanDto>((Object? item0) => BoostPlanDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<BoostPlanDto> plans;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'plans': plans.map<Map<String, dynamic>>((BoostPlanDto item0) => item0.toJson()).toList(growable: false),
  };

  BoostPlansListResponse copyWith({
    List<BoostPlanDto>? plans,
  }) => BoostPlansListResponse(
    plans: plans ?? this.plans,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is BoostPlansListResponse &&
          _deepEquals.equals(other.plans, plans));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(plans),
  ]);

  @override
  String toString() => 'BoostPlansListResponse(plans: $plans)';
}

@immutable
class CancelVisitRequest {
  const CancelVisitRequest({
    this.expectedVersion,
    this.reason,
  });

  factory CancelVisitRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CancelVisitRequest(
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      reason: data['reason'] as String?,
    );
  }

  final int? expectedVersion;
  final String? reason;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (reason != null) 'reason': reason,
  };

  CancelVisitRequest copyWith({
    Object? expectedVersion = _unset,
    Object? reason = _unset,
  }) => CancelVisitRequest(
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    reason: identical(reason, _unset) ? this.reason : reason as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CancelVisitRequest &&
          other.expectedVersion == expectedVersion &&
          other.reason == reason);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expectedVersion,
    reason,
  ]);

  @override
  String toString() => 'CancelVisitRequest(expectedVersion: $expectedVersion, reason: $reason)';
}

@immutable
class CaptureReservationRequest {
  const CaptureReservationRequest({
    this.expectedVersion,
    this.holdDurationHours,
    this.providerEventId,
    this.providerPaymentId,
  });

  factory CaptureReservationRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CaptureReservationRequest(
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      holdDurationHours: (data['holdDurationHours'] as num?)?.toInt(),
      providerEventId: data['providerEventId'] as String?,
      providerPaymentId: data['providerPaymentId'] as String?,
    );
  }

  final int? expectedVersion;
  final int? holdDurationHours;
  final String? providerEventId;
  final String? providerPaymentId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (holdDurationHours != null) 'holdDurationHours': holdDurationHours,
    if (providerEventId != null) 'providerEventId': providerEventId,
    if (providerPaymentId != null) 'providerPaymentId': providerPaymentId,
  };

  CaptureReservationRequest copyWith({
    Object? expectedVersion = _unset,
    Object? holdDurationHours = _unset,
    Object? providerEventId = _unset,
    Object? providerPaymentId = _unset,
  }) => CaptureReservationRequest(
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    holdDurationHours: identical(holdDurationHours, _unset) ? this.holdDurationHours : holdDurationHours as int?,
    providerEventId: identical(providerEventId, _unset) ? this.providerEventId : providerEventId as String?,
    providerPaymentId: identical(providerPaymentId, _unset) ? this.providerPaymentId : providerPaymentId as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CaptureReservationRequest &&
          other.expectedVersion == expectedVersion &&
          other.holdDurationHours == holdDurationHours &&
          other.providerEventId == providerEventId &&
          other.providerPaymentId == providerPaymentId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expectedVersion,
    holdDurationHours,
    providerEventId,
    providerPaymentId,
  ]);

  @override
  String toString() => 'CaptureReservationRequest(expectedVersion: $expectedVersion, holdDurationHours: $holdDurationHours, providerEventId: $providerEventId, providerPaymentId: $providerPaymentId)';
}

@immutable
class CategoryCardSlot {
  const CategoryCardSlot({
    required this.fieldKey,
    required this.formatTemplate,
    this.iconKey,
    this.slot,
  });

  factory CategoryCardSlot.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryCardSlot(
      fieldKey: data['fieldKey'] as String,
      formatTemplate: LocalizedText.fromJson(_asJsonMap(data['formatTemplate'])),
      iconKey: data['iconKey'] as String?,
      slot: (data['slot'] as num?)?.toInt(),
    );
  }

  final String fieldKey;
  final LocalizedText formatTemplate;
  final String? iconKey;
  final int? slot;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'fieldKey': fieldKey,
    'formatTemplate': formatTemplate.toJson(),
    if (iconKey != null) 'iconKey': iconKey,
    if (slot != null) 'slot': slot,
  };

  CategoryCardSlot copyWith({
    String? fieldKey,
    LocalizedText? formatTemplate,
    Object? iconKey = _unset,
    Object? slot = _unset,
  }) => CategoryCardSlot(
    fieldKey: fieldKey ?? this.fieldKey,
    formatTemplate: formatTemplate ?? this.formatTemplate,
    iconKey: identical(iconKey, _unset) ? this.iconKey : iconKey as String?,
    slot: identical(slot, _unset) ? this.slot : slot as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryCardSlot &&
          other.fieldKey == fieldKey &&
          other.formatTemplate == formatTemplate &&
          other.iconKey == iconKey &&
          other.slot == slot);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    fieldKey,
    formatTemplate,
    iconKey,
    slot,
  ]);

  @override
  String toString() => 'CategoryCardSlot(fieldKey: $fieldKey, formatTemplate: $formatTemplate, iconKey: $iconKey, slot: $slot)';
}

@immutable
class CategoryDetailSection {
  const CategoryDetailSection({
    required this.fieldKeys,
    required this.id,
    required this.title,
  });

  factory CategoryDetailSection.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryDetailSection(
      fieldKeys: _asJsonList(data['fieldKeys']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      id: data['id'] as String,
      title: LocalizedText.fromJson(_asJsonMap(data['title'])),
    );
  }

  final List<String> fieldKeys;
  final String id;
  final LocalizedText title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'fieldKeys': fieldKeys,
    'id': id,
    'title': title.toJson(),
  };

  CategoryDetailSection copyWith({
    List<String>? fieldKeys,
    String? id,
    LocalizedText? title,
  }) => CategoryDetailSection(
    fieldKeys: fieldKeys ?? this.fieldKeys,
    id: id ?? this.id,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryDetailSection &&
          _deepEquals.equals(other.fieldKeys, fieldKeys) &&
          other.id == id &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(fieldKeys),
    id,
    title,
  ]);

  @override
  String toString() => 'CategoryDetailSection(fieldKeys: $fieldKeys, id: $id, title: $title)';
}

@immutable
class CategoryFacetConfig {
  const CategoryFacetConfig({
    required this.fieldKey,
    required this.filterType,
    this.presets,
    this.priority = 0,
    this.quickChip = false,
  });

  factory CategoryFacetConfig.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFacetConfig(
      fieldKey: data['fieldKey'] as String,
      filterType: CategoryFacetFilterType.fromJson(data['filterType']),
      presets: data['presets'] == null ? null : _asJsonList(data['presets']).map<CategoryFacetPreset>((Object? item0) => CategoryFacetPreset.fromJson(_asJsonMap(item0))).toList(growable: false),
      priority: (data['priority'] as num?)?.toInt() ?? 0,
      quickChip: (data['quickChip'] as bool?) ?? false,
    );
  }

  final String fieldKey;
  final CategoryFacetFilterType filterType;
  final List<CategoryFacetPreset>? presets;
  final int priority;
  final bool quickChip;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'fieldKey': fieldKey,
    'filterType': filterType.toJson(),
    if (presets != null) 'presets': presets!.map<Map<String, dynamic>>((CategoryFacetPreset item0) => item0.toJson()).toList(growable: false),
    'priority': priority,
    'quickChip': quickChip,
  };

  CategoryFacetConfig copyWith({
    String? fieldKey,
    CategoryFacetFilterType? filterType,
    Object? presets = _unset,
    int? priority,
    bool? quickChip,
  }) => CategoryFacetConfig(
    fieldKey: fieldKey ?? this.fieldKey,
    filterType: filterType ?? this.filterType,
    presets: identical(presets, _unset) ? this.presets : presets as List<CategoryFacetPreset>?,
    priority: priority ?? this.priority,
    quickChip: quickChip ?? this.quickChip,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFacetConfig &&
          other.fieldKey == fieldKey &&
          other.filterType == filterType &&
          _deepEquals.equals(other.presets, presets) &&
          other.priority == priority &&
          other.quickChip == quickChip);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    fieldKey,
    filterType,
    _deepEquals.hash(presets),
    priority,
    quickChip,
  ]);

  @override
  String toString() => 'CategoryFacetConfig(fieldKey: $fieldKey, filterType: $filterType, presets: $presets, priority: $priority, quickChip: $quickChip)';
}

@immutable
class CategoryFacetPreset {
  const CategoryFacetPreset({
    required this.label,
    this.max,
    this.min,
    this.value,
  });

  factory CategoryFacetPreset.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFacetPreset(
      label: LocalizedText.fromJson(_asJsonMap(data['label'])),
      max: (data['max'] as num?)?.toDouble(),
      min: (data['min'] as num?)?.toDouble(),
      value: data['value'],
    );
  }

  final LocalizedText label;
  final double? max;
  final double? min;
  final Object? value;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'label': label.toJson(),
    if (max != null) 'max': max,
    if (min != null) 'min': min,
    if (value != null) 'value': value,
  };

  CategoryFacetPreset copyWith({
    LocalizedText? label,
    Object? max = _unset,
    Object? min = _unset,
    Object? value = _unset,
  }) => CategoryFacetPreset(
    label: label ?? this.label,
    max: identical(max, _unset) ? this.max : max as double?,
    min: identical(min, _unset) ? this.min : min as double?,
    value: identical(value, _unset) ? this.value : value,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFacetPreset &&
          other.label == label &&
          other.max == max &&
          other.min == min &&
          _deepEquals.equals(other.value, value));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    label,
    max,
    min,
    _deepEquals.hash(value),
  ]);

  @override
  String toString() => 'CategoryFacetPreset(label: $label, max: $max, min: $min, value: $value)';
}

@immutable
class CategoryFieldDef {
  const CategoryFieldDef({
    this.applicableListingTypes,
    this.cardSlot,
    this.facetConfig,
    required this.key,
    required this.label,
    this.options,
    this.required,
    this.requiredForPublish = false,
    required this.type,
    this.uiHint,
    this.unit,
    this.validation,
    this.visibleWhen,
  });

  factory CategoryFieldDef.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFieldDef(
      applicableListingTypes: data['applicableListingTypes'] == null ? null : _asJsonList(data['applicableListingTypes']).map<ListingType>((Object? item0) => ListingType.fromJson(item0)).toList(growable: false),
      cardSlot: (data['cardSlot'] as num?)?.toInt(),
      facetConfig: data['facetConfig'] == null ? null : CategoryFieldFacetConfig.fromJson(_asJsonMap(data['facetConfig'])),
      key: data['key'] as String,
      label: LocalizedText.fromJson(_asJsonMap(data['label'])),
      options: data['options'] == null ? null : _asJsonList(data['options']).map<CategoryFieldOption>((Object? item0) => CategoryFieldOption.fromJson(_asJsonMap(item0))).toList(growable: false),
      required: data['required'] as bool?,
      requiredForPublish: (data['requiredForPublish'] as bool?) ?? false,
      type: CategoryFieldType.fromJson(data['type']),
      uiHint: data['uiHint'] == null ? null : CategoryFieldUiHint.fromJson(_asJsonMap(data['uiHint'])),
      unit: data['unit'] == null ? null : CategoryFieldUnit.fromJson(_asJsonMap(data['unit'])),
      validation: data['validation'] == null ? null : CategoryFieldValidation.fromJson(_asJsonMap(data['validation'])),
      visibleWhen: data['visibleWhen'] == null ? null : CategoryVisibleWhen.fromJson(_asJsonMap(data['visibleWhen'])),
    );
  }

  final List<ListingType>? applicableListingTypes;
  final int? cardSlot;
  final CategoryFieldFacetConfig? facetConfig;
  final String key;
  final LocalizedText label;
  final List<CategoryFieldOption>? options;
  final bool? required;
  final bool requiredForPublish;
  final CategoryFieldType type;
  final CategoryFieldUiHint? uiHint;
  final CategoryFieldUnit? unit;
  final CategoryFieldValidation? validation;
  final CategoryVisibleWhen? visibleWhen;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (applicableListingTypes != null) 'applicableListingTypes': applicableListingTypes!.map<String>((ListingType item0) => item0.toJson()).toList(growable: false),
    if (cardSlot != null) 'cardSlot': cardSlot,
    if (facetConfig != null) 'facetConfig': facetConfig!.toJson(),
    'key': key,
    'label': label.toJson(),
    if (options != null) 'options': options!.map<Map<String, dynamic>>((CategoryFieldOption item0) => item0.toJson()).toList(growable: false),
    if (required != null) 'required': required,
    'requiredForPublish': requiredForPublish,
    'type': type.toJson(),
    if (uiHint != null) 'uiHint': uiHint!.toJson(),
    if (unit != null) 'unit': unit!.toJson(),
    if (validation != null) 'validation': validation!.toJson(),
    if (visibleWhen != null) 'visibleWhen': visibleWhen!.toJson(),
  };

  CategoryFieldDef copyWith({
    Object? applicableListingTypes = _unset,
    Object? cardSlot = _unset,
    Object? facetConfig = _unset,
    String? key,
    LocalizedText? label,
    Object? options = _unset,
    Object? required = _unset,
    bool? requiredForPublish,
    CategoryFieldType? type,
    Object? uiHint = _unset,
    Object? unit = _unset,
    Object? validation = _unset,
    Object? visibleWhen = _unset,
  }) => CategoryFieldDef(
    applicableListingTypes: identical(applicableListingTypes, _unset) ? this.applicableListingTypes : applicableListingTypes as List<ListingType>?,
    cardSlot: identical(cardSlot, _unset) ? this.cardSlot : cardSlot as int?,
    facetConfig: identical(facetConfig, _unset) ? this.facetConfig : facetConfig as CategoryFieldFacetConfig?,
    key: key ?? this.key,
    label: label ?? this.label,
    options: identical(options, _unset) ? this.options : options as List<CategoryFieldOption>?,
    required: identical(required, _unset) ? this.required : required as bool?,
    requiredForPublish: requiredForPublish ?? this.requiredForPublish,
    type: type ?? this.type,
    uiHint: identical(uiHint, _unset) ? this.uiHint : uiHint as CategoryFieldUiHint?,
    unit: identical(unit, _unset) ? this.unit : unit as CategoryFieldUnit?,
    validation: identical(validation, _unset) ? this.validation : validation as CategoryFieldValidation?,
    visibleWhen: identical(visibleWhen, _unset) ? this.visibleWhen : visibleWhen as CategoryVisibleWhen?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFieldDef &&
          _deepEquals.equals(other.applicableListingTypes, applicableListingTypes) &&
          other.cardSlot == cardSlot &&
          other.facetConfig == facetConfig &&
          other.key == key &&
          other.label == label &&
          _deepEquals.equals(other.options, options) &&
          other.required == required &&
          other.requiredForPublish == requiredForPublish &&
          other.type == type &&
          other.uiHint == uiHint &&
          other.unit == unit &&
          other.validation == validation &&
          other.visibleWhen == visibleWhen);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(applicableListingTypes),
    cardSlot,
    facetConfig,
    key,
    label,
    _deepEquals.hash(options),
    required,
    requiredForPublish,
    type,
    uiHint,
    unit,
    validation,
    visibleWhen,
  ]);

  @override
  String toString() => 'CategoryFieldDef(applicableListingTypes: $applicableListingTypes, cardSlot: $cardSlot, facetConfig: $facetConfig, key: $key, label: $label, options: $options, required: $required, requiredForPublish: $requiredForPublish, type: $type, uiHint: $uiHint, unit: $unit, validation: $validation, visibleWhen: $visibleWhen)';
}

@immutable
class CategoryFieldFacetConfig {
  const CategoryFieldFacetConfig({
    required this.filterType,
    this.presets,
    this.priority = 0,
    this.quickChip = false,
  });

  factory CategoryFieldFacetConfig.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFieldFacetConfig(
      filterType: CategoryFacetFilterType.fromJson(data['filterType']),
      presets: data['presets'] == null ? null : _asJsonList(data['presets']).map<CategoryFacetPreset>((Object? item0) => CategoryFacetPreset.fromJson(_asJsonMap(item0))).toList(growable: false),
      priority: (data['priority'] as num?)?.toInt() ?? 0,
      quickChip: (data['quickChip'] as bool?) ?? false,
    );
  }

  final CategoryFacetFilterType filterType;
  final List<CategoryFacetPreset>? presets;
  final int priority;
  final bool quickChip;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'filterType': filterType.toJson(),
    if (presets != null) 'presets': presets!.map<Map<String, dynamic>>((CategoryFacetPreset item0) => item0.toJson()).toList(growable: false),
    'priority': priority,
    'quickChip': quickChip,
  };

  CategoryFieldFacetConfig copyWith({
    CategoryFacetFilterType? filterType,
    Object? presets = _unset,
    int? priority,
    bool? quickChip,
  }) => CategoryFieldFacetConfig(
    filterType: filterType ?? this.filterType,
    presets: identical(presets, _unset) ? this.presets : presets as List<CategoryFacetPreset>?,
    priority: priority ?? this.priority,
    quickChip: quickChip ?? this.quickChip,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFieldFacetConfig &&
          other.filterType == filterType &&
          _deepEquals.equals(other.presets, presets) &&
          other.priority == priority &&
          other.quickChip == quickChip);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    filterType,
    _deepEquals.hash(presets),
    priority,
    quickChip,
  ]);

  @override
  String toString() => 'CategoryFieldFacetConfig(filterType: $filterType, presets: $presets, priority: $priority, quickChip: $quickChip)';
}

@immutable
class CategoryFieldOption {
  const CategoryFieldOption({
    required this.label,
    required this.value,
  });

  factory CategoryFieldOption.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFieldOption(
      label: LocalizedText.fromJson(_asJsonMap(data['label'])),
      value: data['value'] as String,
    );
  }

  final LocalizedText label;
  final String value;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'label': label.toJson(),
    'value': value,
  };

  CategoryFieldOption copyWith({
    LocalizedText? label,
    String? value,
  }) => CategoryFieldOption(
    label: label ?? this.label,
    value: value ?? this.value,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFieldOption &&
          other.label == label &&
          other.value == value);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    label,
    value,
  ]);

  @override
  String toString() => 'CategoryFieldOption(label: $label, value: $value)';
}

@immutable
class CategoryFieldUiHint {
  const CategoryFieldUiHint({
    required this.group,
    this.placeholder,
    required this.widget,
  });

  factory CategoryFieldUiHint.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFieldUiHint(
      group: data['group'] as String,
      placeholder: data['placeholder'] == null ? null : LocalizedText.fromJson(_asJsonMap(data['placeholder'])),
      widget: CategoryFieldUiHintWidget.fromJson(data['widget']),
    );
  }

  final String group;
  final LocalizedText? placeholder;
  final CategoryFieldUiHintWidget widget;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'group': group,
    if (placeholder != null) 'placeholder': placeholder!.toJson(),
    'widget': widget.toJson(),
  };

  CategoryFieldUiHint copyWith({
    String? group,
    Object? placeholder = _unset,
    CategoryFieldUiHintWidget? widget,
  }) => CategoryFieldUiHint(
    group: group ?? this.group,
    placeholder: identical(placeholder, _unset) ? this.placeholder : placeholder as LocalizedText?,
    widget: widget ?? this.widget,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFieldUiHint &&
          other.group == group &&
          other.placeholder == placeholder &&
          other.widget == widget);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    group,
    placeholder,
    widget,
  ]);

  @override
  String toString() => 'CategoryFieldUiHint(group: $group, placeholder: $placeholder, widget: $widget)';
}

@immutable
class CategoryFieldUnit {
  const CategoryFieldUnit({
    required this.en,
    this.key,
    required this.ml,
  });

  factory CategoryFieldUnit.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFieldUnit(
      en: data['en'] as String,
      key: data['key'] as String?,
      ml: data['ml'] as String,
    );
  }

  final String en;
  final String? key;
  final String ml;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'en': en,
    if (key != null) 'key': key,
    'ml': ml,
  };

  CategoryFieldUnit copyWith({
    String? en,
    Object? key = _unset,
    String? ml,
  }) => CategoryFieldUnit(
    en: en ?? this.en,
    key: identical(key, _unset) ? this.key : key as String?,
    ml: ml ?? this.ml,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFieldUnit &&
          other.en == en &&
          other.key == key &&
          other.ml == ml);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    en,
    key,
    ml,
  ]);

  @override
  String toString() => 'CategoryFieldUnit(en: $en, key: $key, ml: $ml)';
}

@immutable
class CategoryFieldValidation {
  const CategoryFieldValidation({
    this.max,
    this.maxItems,
    this.maxLength,
    this.min,
    this.minItems,
    this.minLength,
    this.pattern,
  });

  factory CategoryFieldValidation.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryFieldValidation(
      max: (data['max'] as num?)?.toDouble(),
      maxItems: (data['maxItems'] as num?)?.toInt(),
      maxLength: (data['maxLength'] as num?)?.toInt(),
      min: (data['min'] as num?)?.toDouble(),
      minItems: (data['minItems'] as num?)?.toInt(),
      minLength: (data['minLength'] as num?)?.toInt(),
      pattern: data['pattern'] as String?,
    );
  }

  final double? max;
  final int? maxItems;
  final int? maxLength;
  final double? min;
  final int? minItems;
  final int? minLength;
  final String? pattern;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (max != null) 'max': max,
    if (maxItems != null) 'maxItems': maxItems,
    if (maxLength != null) 'maxLength': maxLength,
    if (min != null) 'min': min,
    if (minItems != null) 'minItems': minItems,
    if (minLength != null) 'minLength': minLength,
    if (pattern != null) 'pattern': pattern,
  };

  CategoryFieldValidation copyWith({
    Object? max = _unset,
    Object? maxItems = _unset,
    Object? maxLength = _unset,
    Object? min = _unset,
    Object? minItems = _unset,
    Object? minLength = _unset,
    Object? pattern = _unset,
  }) => CategoryFieldValidation(
    max: identical(max, _unset) ? this.max : max as double?,
    maxItems: identical(maxItems, _unset) ? this.maxItems : maxItems as int?,
    maxLength: identical(maxLength, _unset) ? this.maxLength : maxLength as int?,
    min: identical(min, _unset) ? this.min : min as double?,
    minItems: identical(minItems, _unset) ? this.minItems : minItems as int?,
    minLength: identical(minLength, _unset) ? this.minLength : minLength as int?,
    pattern: identical(pattern, _unset) ? this.pattern : pattern as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryFieldValidation &&
          other.max == max &&
          other.maxItems == maxItems &&
          other.maxLength == maxLength &&
          other.min == min &&
          other.minItems == minItems &&
          other.minLength == minLength &&
          other.pattern == pattern);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    max,
    maxItems,
    maxLength,
    min,
    minItems,
    minLength,
    pattern,
  ]);

  @override
  String toString() => 'CategoryFieldValidation(max: $max, maxItems: $maxItems, maxLength: $maxLength, min: $min, minItems: $minItems, minLength: $minLength, pattern: $pattern)';
}

@immutable
class CategoryMapPinTemplate {
  const CategoryMapPinTemplate({
    this.badgeFieldKey,
    required this.iconKey,
    this.showBoundary = false,
  });

  factory CategoryMapPinTemplate.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryMapPinTemplate(
      badgeFieldKey: data['badgeFieldKey'] as String?,
      iconKey: data['iconKey'] as String,
      showBoundary: (data['showBoundary'] as bool?) ?? false,
    );
  }

  final String? badgeFieldKey;
  final String iconKey;
  final bool showBoundary;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (badgeFieldKey != null) 'badgeFieldKey': badgeFieldKey,
    'iconKey': iconKey,
    'showBoundary': showBoundary,
  };

  CategoryMapPinTemplate copyWith({
    Object? badgeFieldKey = _unset,
    String? iconKey,
    bool? showBoundary,
  }) => CategoryMapPinTemplate(
    badgeFieldKey: identical(badgeFieldKey, _unset) ? this.badgeFieldKey : badgeFieldKey as String?,
    iconKey: iconKey ?? this.iconKey,
    showBoundary: showBoundary ?? this.showBoundary,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryMapPinTemplate &&
          other.badgeFieldKey == badgeFieldKey &&
          other.iconKey == iconKey &&
          other.showBoundary == showBoundary);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    badgeFieldKey,
    iconKey,
    showBoundary,
  ]);

  @override
  String toString() => 'CategoryMapPinTemplate(badgeFieldKey: $badgeFieldKey, iconKey: $iconKey, showBoundary: $showBoundary)';
}

@immutable
class CategoryNodeDto {
  const CategoryNodeDto({
    this.activeCountApprox,
    required this.enabled,
    required this.iconKey,
    required this.key,
    required this.modeKey,
    required this.name,
    required this.names,
    this.parentKey,
    required this.schemaVersion,
  });

  factory CategoryNodeDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryNodeDto(
      activeCountApprox: (data['activeCountApprox'] as num?)?.toInt(),
      enabled: data['enabled'] as bool,
      iconKey: data['iconKey'] as String,
      key: data['key'] as String,
      modeKey: ModeKey.fromJson(data['modeKey']),
      name: data['name'] as String,
      names: LocalizedText.fromJson(_asJsonMap(data['names'])),
      parentKey: data['parentKey'] as String?,
      schemaVersion: (data['schemaVersion'] as num).toInt(),
    );
  }

  final int? activeCountApprox;
  final bool enabled;
  final String iconKey;
  final String key;
  final ModeKey modeKey;
  final String name;
  final LocalizedText names;
  final String? parentKey;
  final int schemaVersion;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (activeCountApprox != null) 'activeCountApprox': activeCountApprox,
    'enabled': enabled,
    'iconKey': iconKey,
    'key': key,
    'modeKey': modeKey.toJson(),
    'name': name,
    'names': names.toJson(),
    if (parentKey != null) 'parentKey': parentKey,
    'schemaVersion': schemaVersion,
  };

  CategoryNodeDto copyWith({
    Object? activeCountApprox = _unset,
    bool? enabled,
    String? iconKey,
    String? key,
    ModeKey? modeKey,
    String? name,
    LocalizedText? names,
    Object? parentKey = _unset,
    int? schemaVersion,
  }) => CategoryNodeDto(
    activeCountApprox: identical(activeCountApprox, _unset) ? this.activeCountApprox : activeCountApprox as int?,
    enabled: enabled ?? this.enabled,
    iconKey: iconKey ?? this.iconKey,
    key: key ?? this.key,
    modeKey: modeKey ?? this.modeKey,
    name: name ?? this.name,
    names: names ?? this.names,
    parentKey: identical(parentKey, _unset) ? this.parentKey : parentKey as String?,
    schemaVersion: schemaVersion ?? this.schemaVersion,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryNodeDto &&
          other.activeCountApprox == activeCountApprox &&
          other.enabled == enabled &&
          other.iconKey == iconKey &&
          other.key == key &&
          other.modeKey == modeKey &&
          other.name == name &&
          other.names == names &&
          other.parentKey == parentKey &&
          other.schemaVersion == schemaVersion);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeCountApprox,
    enabled,
    iconKey,
    key,
    modeKey,
    name,
    names,
    parentKey,
    schemaVersion,
  ]);

  @override
  String toString() => 'CategoryNodeDto(activeCountApprox: $activeCountApprox, enabled: $enabled, iconKey: $iconKey, key: $key, modeKey: $modeKey, name: $name, names: $names, parentKey: $parentKey, schemaVersion: $schemaVersion)';
}

@immutable
class CategorySchemaDto {
  const CategorySchemaDto({
    required this.allowedListingTypes,
    this.cardSlots = const <CategoryCardSlot>[],
    required this.categoryKey,
    this.detailSections = const <CategoryDetailSection>[],
    this.facets = const <CategoryFacetConfig>[],
    this.fairPriceModelKey,
    required this.fields,
    this.mapPinTemplate,
    required this.modeKey,
    required this.name,
    required this.requiresCondition,
    required this.schemaVersion,
    this.sellSteps = const <CategorySellStep>[],
    this.supportsBoundary = false,
  });

  factory CategorySchemaDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategorySchemaDto(
      allowedListingTypes: _asJsonList(data['allowedListingTypes']).map<ListingType>((Object? item0) => ListingType.fromJson(item0)).toList(growable: false),
      cardSlots: data['cardSlots'] == null ? const <CategoryCardSlot>[] : _asJsonList(data['cardSlots']).map<CategoryCardSlot>((Object? item0) => CategoryCardSlot.fromJson(_asJsonMap(item0))).toList(growable: false),
      categoryKey: data['categoryKey'] as String,
      detailSections: data['detailSections'] == null ? const <CategoryDetailSection>[] : _asJsonList(data['detailSections']).map<CategoryDetailSection>((Object? item0) => CategoryDetailSection.fromJson(_asJsonMap(item0))).toList(growable: false),
      facets: data['facets'] == null ? const <CategoryFacetConfig>[] : _asJsonList(data['facets']).map<CategoryFacetConfig>((Object? item0) => CategoryFacetConfig.fromJson(_asJsonMap(item0))).toList(growable: false),
      fairPriceModelKey: data['fairPriceModelKey'] as String?,
      fields: _asJsonList(data['fields']).map<CategoryFieldDef>((Object? item0) => CategoryFieldDef.fromJson(_asJsonMap(item0))).toList(growable: false),
      mapPinTemplate: data['mapPinTemplate'] == null ? null : CategoryMapPinTemplate.fromJson(_asJsonMap(data['mapPinTemplate'])),
      modeKey: ModeKey.fromJson(data['modeKey']),
      name: LocalizedText.fromJson(_asJsonMap(data['name'])),
      requiresCondition: data['requiresCondition'] as bool,
      schemaVersion: (data['schemaVersion'] as num).toInt(),
      sellSteps: data['sellSteps'] == null ? const <CategorySellStep>[] : _asJsonList(data['sellSteps']).map<CategorySellStep>((Object? item0) => CategorySellStep.fromJson(_asJsonMap(item0))).toList(growable: false),
      supportsBoundary: (data['supportsBoundary'] as bool?) ?? false,
    );
  }

  final List<ListingType> allowedListingTypes;
  final List<CategoryCardSlot> cardSlots;
  final String categoryKey;
  final List<CategoryDetailSection> detailSections;
  final List<CategoryFacetConfig> facets;
  final String? fairPriceModelKey;
  final List<CategoryFieldDef> fields;
  final CategoryMapPinTemplate? mapPinTemplate;
  final ModeKey modeKey;
  final LocalizedText name;
  final bool requiresCondition;
  final int schemaVersion;
  final List<CategorySellStep> sellSteps;
  final bool supportsBoundary;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'allowedListingTypes': allowedListingTypes.map<String>((ListingType item0) => item0.toJson()).toList(growable: false),
    'cardSlots': cardSlots.map<Map<String, dynamic>>((CategoryCardSlot item0) => item0.toJson()).toList(growable: false),
    'categoryKey': categoryKey,
    'detailSections': detailSections.map<Map<String, dynamic>>((CategoryDetailSection item0) => item0.toJson()).toList(growable: false),
    'facets': facets.map<Map<String, dynamic>>((CategoryFacetConfig item0) => item0.toJson()).toList(growable: false),
    if (fairPriceModelKey != null) 'fairPriceModelKey': fairPriceModelKey,
    'fields': fields.map<Map<String, dynamic>>((CategoryFieldDef item0) => item0.toJson()).toList(growable: false),
    if (mapPinTemplate != null) 'mapPinTemplate': mapPinTemplate!.toJson(),
    'modeKey': modeKey.toJson(),
    'name': name.toJson(),
    'requiresCondition': requiresCondition,
    'schemaVersion': schemaVersion,
    'sellSteps': sellSteps.map<Map<String, dynamic>>((CategorySellStep item0) => item0.toJson()).toList(growable: false),
    'supportsBoundary': supportsBoundary,
  };

  CategorySchemaDto copyWith({
    List<ListingType>? allowedListingTypes,
    List<CategoryCardSlot>? cardSlots,
    String? categoryKey,
    List<CategoryDetailSection>? detailSections,
    List<CategoryFacetConfig>? facets,
    Object? fairPriceModelKey = _unset,
    List<CategoryFieldDef>? fields,
    Object? mapPinTemplate = _unset,
    ModeKey? modeKey,
    LocalizedText? name,
    bool? requiresCondition,
    int? schemaVersion,
    List<CategorySellStep>? sellSteps,
    bool? supportsBoundary,
  }) => CategorySchemaDto(
    allowedListingTypes: allowedListingTypes ?? this.allowedListingTypes,
    cardSlots: cardSlots ?? this.cardSlots,
    categoryKey: categoryKey ?? this.categoryKey,
    detailSections: detailSections ?? this.detailSections,
    facets: facets ?? this.facets,
    fairPriceModelKey: identical(fairPriceModelKey, _unset) ? this.fairPriceModelKey : fairPriceModelKey as String?,
    fields: fields ?? this.fields,
    mapPinTemplate: identical(mapPinTemplate, _unset) ? this.mapPinTemplate : mapPinTemplate as CategoryMapPinTemplate?,
    modeKey: modeKey ?? this.modeKey,
    name: name ?? this.name,
    requiresCondition: requiresCondition ?? this.requiresCondition,
    schemaVersion: schemaVersion ?? this.schemaVersion,
    sellSteps: sellSteps ?? this.sellSteps,
    supportsBoundary: supportsBoundary ?? this.supportsBoundary,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategorySchemaDto &&
          _deepEquals.equals(other.allowedListingTypes, allowedListingTypes) &&
          _deepEquals.equals(other.cardSlots, cardSlots) &&
          other.categoryKey == categoryKey &&
          _deepEquals.equals(other.detailSections, detailSections) &&
          _deepEquals.equals(other.facets, facets) &&
          other.fairPriceModelKey == fairPriceModelKey &&
          _deepEquals.equals(other.fields, fields) &&
          other.mapPinTemplate == mapPinTemplate &&
          other.modeKey == modeKey &&
          other.name == name &&
          other.requiresCondition == requiresCondition &&
          other.schemaVersion == schemaVersion &&
          _deepEquals.equals(other.sellSteps, sellSteps) &&
          other.supportsBoundary == supportsBoundary);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(allowedListingTypes),
    _deepEquals.hash(cardSlots),
    categoryKey,
    _deepEquals.hash(detailSections),
    _deepEquals.hash(facets),
    fairPriceModelKey,
    _deepEquals.hash(fields),
    mapPinTemplate,
    modeKey,
    name,
    requiresCondition,
    schemaVersion,
    _deepEquals.hash(sellSteps),
    supportsBoundary,
  ]);

  @override
  String toString() => 'CategorySchemaDto(allowedListingTypes: $allowedListingTypes, cardSlots: $cardSlots, categoryKey: $categoryKey, detailSections: $detailSections, facets: $facets, fairPriceModelKey: $fairPriceModelKey, fields: $fields, mapPinTemplate: $mapPinTemplate, modeKey: $modeKey, name: $name, requiresCondition: $requiresCondition, schemaVersion: $schemaVersion, sellSteps: $sellSteps, supportsBoundary: $supportsBoundary)';
}

@immutable
class CategorySellStep {
  const CategorySellStep({
    required this.fieldKeys,
    required this.stepKey,
    required this.title,
  });

  factory CategorySellStep.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategorySellStep(
      fieldKeys: _asJsonList(data['fieldKeys']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      stepKey: data['stepKey'] as String,
      title: LocalizedText.fromJson(_asJsonMap(data['title'])),
    );
  }

  final List<String> fieldKeys;
  final String stepKey;
  final LocalizedText title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'fieldKeys': fieldKeys,
    'stepKey': stepKey,
    'title': title.toJson(),
  };

  CategorySellStep copyWith({
    List<String>? fieldKeys,
    String? stepKey,
    LocalizedText? title,
  }) => CategorySellStep(
    fieldKeys: fieldKeys ?? this.fieldKeys,
    stepKey: stepKey ?? this.stepKey,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategorySellStep &&
          _deepEquals.equals(other.fieldKeys, fieldKeys) &&
          other.stepKey == stepKey &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(fieldKeys),
    stepKey,
    title,
  ]);

  @override
  String toString() => 'CategorySellStep(fieldKeys: $fieldKeys, stepKey: $stepKey, title: $title)';
}

@immutable
class CategoryVisibleWhen {
  const CategoryVisibleWhen({
    required this.fieldKey,
    required this.op,
    required this.value,
  });

  factory CategoryVisibleWhen.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CategoryVisibleWhen(
      fieldKey: data['fieldKey'] as String,
      op: VisibleWhenOperator.fromJson(data['op']),
      value: data['value'] as Object,
    );
  }

  final String fieldKey;
  final VisibleWhenOperator op;
  final Object value;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'fieldKey': fieldKey,
    'op': op.toJson(),
    'value': value,
  };

  CategoryVisibleWhen copyWith({
    String? fieldKey,
    VisibleWhenOperator? op,
    Object? value,
  }) => CategoryVisibleWhen(
    fieldKey: fieldKey ?? this.fieldKey,
    op: op ?? this.op,
    value: value ?? this.value,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CategoryVisibleWhen &&
          other.fieldKey == fieldKey &&
          other.op == op &&
          _deepEquals.equals(other.value, value));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    fieldKey,
    op,
    _deepEquals.hash(value),
  ]);

  @override
  String toString() => 'CategoryVisibleWhen(fieldKey: $fieldKey, op: $op, value: $value)';
}

@immutable
class CompareAttributeRowDto {
  const CompareAttributeRowDto({
    this.bestListingId,
    required this.key,
    required this.label,
    this.unit,
    required this.values,
  });

  factory CompareAttributeRowDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CompareAttributeRowDto(
      bestListingId: data['bestListingId'] as String?,
      key: data['key'] as String,
      label: data['label'] as String,
      unit: data['unit'] as String?,
      values: _asJsonMap(data['values']),
    );
  }

  final String? bestListingId;
  final String key;
  final String label;
  final String? unit;
  final Map<String, dynamic> values;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (bestListingId != null) 'bestListingId': bestListingId,
    'key': key,
    'label': label,
    if (unit != null) 'unit': unit,
    'values': values,
  };

  CompareAttributeRowDto copyWith({
    Object? bestListingId = _unset,
    String? key,
    String? label,
    Object? unit = _unset,
    Map<String, dynamic>? values,
  }) => CompareAttributeRowDto(
    bestListingId: identical(bestListingId, _unset) ? this.bestListingId : bestListingId as String?,
    key: key ?? this.key,
    label: label ?? this.label,
    unit: identical(unit, _unset) ? this.unit : unit as String?,
    values: values ?? this.values,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CompareAttributeRowDto &&
          other.bestListingId == bestListingId &&
          other.key == key &&
          other.label == label &&
          other.unit == unit &&
          _deepEquals.equals(other.values, values));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    bestListingId,
    key,
    label,
    unit,
    _deepEquals.hash(values),
  ]);

  @override
  String toString() => 'CompareAttributeRowDto(bestListingId: $bestListingId, key: $key, label: $label, unit: $unit, values: $values)';
}

@immutable
class CompareListingsResponse {
  const CompareListingsResponse({
    required this.attributeRows,
    required this.listings,
    required this.priceComparison,
  });

  factory CompareListingsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CompareListingsResponse(
      attributeRows: _asJsonList(data['attributeRows']).map<CompareAttributeRowDto>((Object? item0) => CompareAttributeRowDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      listings: _asJsonList(data['listings']).map<ListingDetailDto>((Object? item0) => ListingDetailDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      priceComparison: ComparePriceSummaryDto.fromJson(_asJsonMap(data['priceComparison'])),
    );
  }

  final List<CompareAttributeRowDto> attributeRows;
  final List<ListingDetailDto> listings;
  final ComparePriceSummaryDto priceComparison;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'attributeRows': attributeRows.map<Map<String, dynamic>>((CompareAttributeRowDto item0) => item0.toJson()).toList(growable: false),
    'listings': listings.map<Map<String, dynamic>>((ListingDetailDto item0) => item0.toJson()).toList(growable: false),
    'priceComparison': priceComparison.toJson(),
  };

  CompareListingsResponse copyWith({
    List<CompareAttributeRowDto>? attributeRows,
    List<ListingDetailDto>? listings,
    ComparePriceSummaryDto? priceComparison,
  }) => CompareListingsResponse(
    attributeRows: attributeRows ?? this.attributeRows,
    listings: listings ?? this.listings,
    priceComparison: priceComparison ?? this.priceComparison,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CompareListingsResponse &&
          _deepEquals.equals(other.attributeRows, attributeRows) &&
          _deepEquals.equals(other.listings, listings) &&
          other.priceComparison == priceComparison);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(attributeRows),
    _deepEquals.hash(listings),
    priceComparison,
  ]);

  @override
  String toString() => 'CompareListingsResponse(attributeRows: $attributeRows, listings: $listings, priceComparison: $priceComparison)';
}

@immutable
class ComparePriceSummaryDto {
  const ComparePriceSummaryDto({
    this.bestValueId,
    this.lowestPriceId,
  });

  factory ComparePriceSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ComparePriceSummaryDto(
      bestValueId: data['bestValueId'] as String?,
      lowestPriceId: data['lowestPriceId'] as String?,
    );
  }

  final String? bestValueId;
  final String? lowestPriceId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'bestValueId': bestValueId,
    'lowestPriceId': lowestPriceId,
  };

  ComparePriceSummaryDto copyWith({
    Object? bestValueId = _unset,
    Object? lowestPriceId = _unset,
  }) => ComparePriceSummaryDto(
    bestValueId: identical(bestValueId, _unset) ? this.bestValueId : bestValueId as String?,
    lowestPriceId: identical(lowestPriceId, _unset) ? this.lowestPriceId : lowestPriceId as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ComparePriceSummaryDto &&
          other.bestValueId == bestValueId &&
          other.lowestPriceId == lowestPriceId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    bestValueId,
    lowestPriceId,
  ]);

  @override
  String toString() => 'ComparePriceSummaryDto(bestValueId: $bestValueId, lowestPriceId: $lowestPriceId)';
}

@immutable
class CompleteUploadBody {
  const CompleteUploadBody({
    this.etag,
  });

  factory CompleteUploadBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CompleteUploadBody(
      etag: data['etag'] as String?,
    );
  }

  final String? etag;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (etag != null) 'etag': etag,
  };

  CompleteUploadBody copyWith({
    Object? etag = _unset,
  }) => CompleteUploadBody(
    etag: identical(etag, _unset) ? this.etag : etag as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CompleteUploadBody &&
          other.etag == etag);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    etag,
  ]);

  @override
  String toString() => 'CompleteUploadBody(etag: $etag)';
}

@immutable
class CompleteUploadResponse {
  const CompleteUploadResponse({
    required this.id,
    required this.status,
  });

  factory CompleteUploadResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CompleteUploadResponse(
      id: data['id'] as String,
      status: MediaStatus.fromJson(data['status']),
    );
  }

  final String id;
  final MediaStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'id': id,
    'status': status.toJson(),
  };

  CompleteUploadResponse copyWith({
    String? id,
    MediaStatus? status,
  }) => CompleteUploadResponse(
    id: id ?? this.id,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CompleteUploadResponse &&
          other.id == id &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    id,
    status,
  ]);

  @override
  String toString() => 'CompleteUploadResponse(id: $id, status: $status)';
}

@immutable
class CompleteVisitRequest {
  const CompleteVisitRequest({
    this.expectedVersion,
    this.notes,
    this.outcome = VisitCompletionOutcome.completed,
  });

  factory CompleteVisitRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CompleteVisitRequest(
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      notes: data['notes'] as String?,
      outcome: data['outcome'] == null ? VisitCompletionOutcome.completed : VisitCompletionOutcome.fromJson(data['outcome']),
    );
  }

  final int? expectedVersion;
  final String? notes;
  final VisitCompletionOutcome outcome;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (notes != null) 'notes': notes,
    'outcome': outcome.toJson(),
  };

  CompleteVisitRequest copyWith({
    Object? expectedVersion = _unset,
    Object? notes = _unset,
    VisitCompletionOutcome? outcome,
  }) => CompleteVisitRequest(
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    outcome: outcome ?? this.outcome,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CompleteVisitRequest &&
          other.expectedVersion == expectedVersion &&
          other.notes == notes &&
          other.outcome == outcome);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expectedVersion,
    notes,
    outcome,
  ]);

  @override
  String toString() => 'CompleteVisitRequest(expectedVersion: $expectedVersion, notes: $notes, outcome: $outcome)';
}

@immutable
class ConfirmVisitRequest {
  const ConfirmVisitRequest({
    this.expectedVersion,
    this.note,
    this.revealExactLocation = false,
  });

  factory ConfirmVisitRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConfirmVisitRequest(
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      note: data['note'] as String?,
      revealExactLocation: (data['revealExactLocation'] as bool?) ?? false,
    );
  }

  final int? expectedVersion;
  final String? note;
  final bool revealExactLocation;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (note != null) 'note': note,
    'revealExactLocation': revealExactLocation,
  };

  ConfirmVisitRequest copyWith({
    Object? expectedVersion = _unset,
    Object? note = _unset,
    bool? revealExactLocation,
  }) => ConfirmVisitRequest(
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    note: identical(note, _unset) ? this.note : note as String?,
    revealExactLocation: revealExactLocation ?? this.revealExactLocation,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConfirmVisitRequest &&
          other.expectedVersion == expectedVersion &&
          other.note == note &&
          other.revealExactLocation == revealExactLocation);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expectedVersion,
    note,
    revealExactLocation,
  ]);

  @override
  String toString() => 'ConfirmVisitRequest(expectedVersion: $expectedVersion, note: $note, revealExactLocation: $revealExactLocation)';
}

@immutable
class ConnectedOAuthClientDto {
  const ConnectedOAuthClientDto({
    required this.clientId,
    required this.clientName,
    required this.createdAt,
    this.expiresAt,
    required this.id,
    this.lastUsedAt,
    required this.scopes,
  });

  factory ConnectedOAuthClientDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConnectedOAuthClientDto(
      clientId: data['clientId'] as String,
      clientName: data['clientName'] as String,
      createdAt: data['createdAt'] as String,
      expiresAt: data['expiresAt'] as String?,
      id: data['id'] as String,
      lastUsedAt: data['lastUsedAt'] as String?,
      scopes: _asJsonList(data['scopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
    );
  }

  final String clientId;
  final String clientName;
  final String createdAt;
  final String? expiresAt;
  final String id;
  final String? lastUsedAt;
  final List<McpScope> scopes;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clientId': clientId,
    'clientName': clientName,
    'createdAt': createdAt,
    'expiresAt': expiresAt,
    'id': id,
    'lastUsedAt': lastUsedAt,
    'scopes': scopes.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
  };

  ConnectedOAuthClientDto copyWith({
    String? clientId,
    String? clientName,
    String? createdAt,
    Object? expiresAt = _unset,
    String? id,
    Object? lastUsedAt = _unset,
    List<McpScope>? scopes,
  }) => ConnectedOAuthClientDto(
    clientId: clientId ?? this.clientId,
    clientName: clientName ?? this.clientName,
    createdAt: createdAt ?? this.createdAt,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    id: id ?? this.id,
    lastUsedAt: identical(lastUsedAt, _unset) ? this.lastUsedAt : lastUsedAt as String?,
    scopes: scopes ?? this.scopes,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConnectedOAuthClientDto &&
          other.clientId == clientId &&
          other.clientName == clientName &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.lastUsedAt == lastUsedAt &&
          _deepEquals.equals(other.scopes, scopes));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    clientName,
    createdAt,
    expiresAt,
    id,
    lastUsedAt,
    _deepEquals.hash(scopes),
  ]);

  @override
  String toString() => 'ConnectedOAuthClientDto(clientId: $clientId, clientName: $clientName, createdAt: $createdAt, expiresAt: $expiresAt, id: $id, lastUsedAt: $lastUsedAt, scopes: $scopes)';
}

@immutable
class ConnectedOAuthClientsResponse {
  const ConnectedOAuthClientsResponse({
    required this.clients,
  });

  factory ConnectedOAuthClientsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConnectedOAuthClientsResponse(
      clients: _asJsonList(data['clients']).map<ConnectedOAuthClientDto>((Object? item0) => ConnectedOAuthClientDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<ConnectedOAuthClientDto> clients;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clients': clients.map<Map<String, dynamic>>((ConnectedOAuthClientDto item0) => item0.toJson()).toList(growable: false),
  };

  ConnectedOAuthClientsResponse copyWith({
    List<ConnectedOAuthClientDto>? clients,
  }) => ConnectedOAuthClientsResponse(
    clients: clients ?? this.clients,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConnectedOAuthClientsResponse &&
          _deepEquals.equals(other.clients, clients));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(clients),
  ]);

  @override
  String toString() => 'ConnectedOAuthClientsResponse(clients: $clients)';
}

@immutable
class ConversationCounterpartDto {
  const ConversationCounterpartDto({
    this.avatarUrl,
    required this.displayName,
    required this.id,
    this.lastActiveAt,
    required this.verifications,
  });

  factory ConversationCounterpartDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConversationCounterpartDto(
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      lastActiveAt: data['lastActiveAt'] as String?,
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String displayName;
  final String id;
  final String? lastActiveAt;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'displayName': displayName,
    'id': id,
    'lastActiveAt': lastActiveAt,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  ConversationCounterpartDto copyWith({
    Object? avatarUrl = _unset,
    String? displayName,
    String? id,
    Object? lastActiveAt = _unset,
    List<VerificationType>? verifications,
  }) => ConversationCounterpartDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    lastActiveAt: identical(lastActiveAt, _unset) ? this.lastActiveAt : lastActiveAt as String?,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConversationCounterpartDto &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.id == id &&
          other.lastActiveAt == lastActiveAt &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    displayName,
    id,
    lastActiveAt,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'ConversationCounterpartDto(avatarUrl: $avatarUrl, displayName: $displayName, id: $id, lastActiveAt: $lastActiveAt, verifications: $verifications)';
}

@immutable
class ConversationDetailDto {
  const ConversationDetailDto({
    this.activeOffer,
    required this.buyerId,
    this.canMakeOffer = false,
    this.canSendMessages = true,
    required this.counterpart,
    this.counterpartLastReadAt,
    required this.createdAt,
    required this.dealStage,
    this.exactLocationRevealed = false,
    required this.id,
    this.isArchived = false,
    this.isMuted = false,
    this.lastMessage,
    this.lastMessageAt,
    required this.listing,
    this.revealedPoint,
    required this.sellerId,
    required this.status,
    required this.unreadCount,
    this.upcomingVisit,
    this.updatedAt,
    this.version,
  });

  factory ConversationDetailDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConversationDetailDto(
      activeOffer: data['activeOffer'] == null ? null : OfferSummaryDto.fromJson(_asJsonMap(data['activeOffer'])),
      buyerId: data['buyerId'] as String,
      canMakeOffer: (data['canMakeOffer'] as bool?) ?? false,
      canSendMessages: (data['canSendMessages'] as bool?) ?? true,
      counterpart: ConversationCounterpartDto.fromJson(_asJsonMap(data['counterpart'])),
      counterpartLastReadAt: data['counterpartLastReadAt'] as String?,
      createdAt: data['createdAt'] as String,
      dealStage: DealStage.fromJson(data['dealStage']),
      exactLocationRevealed: (data['exactLocationRevealed'] as bool?) ?? false,
      id: data['id'] as String,
      isArchived: (data['isArchived'] as bool?) ?? false,
      isMuted: (data['isMuted'] as bool?) ?? false,
      lastMessage: data['lastMessage'] == null ? null : MessageDto.fromJson(_asJsonMap(data['lastMessage'])),
      lastMessageAt: data['lastMessageAt'] as String?,
      listing: ConversationListingSummaryDto.fromJson(_asJsonMap(data['listing'])),
      revealedPoint: data['revealedPoint'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['revealedPoint'])),
      sellerId: data['sellerId'] as String,
      status: ConversationStatus.fromJson(data['status']),
      unreadCount: (data['unreadCount'] as num).toInt(),
      upcomingVisit: data['upcomingVisit'] == null ? null : VisitSummaryDto.fromJson(_asJsonMap(data['upcomingVisit'])),
      updatedAt: data['updatedAt'] as String?,
      version: (data['version'] as num?)?.toInt(),
    );
  }

  final OfferSummaryDto? activeOffer;
  final String buyerId;
  final bool canMakeOffer;
  final bool canSendMessages;
  final ConversationCounterpartDto counterpart;
  final String? counterpartLastReadAt;
  final String createdAt;
  final DealStage dealStage;
  final bool exactLocationRevealed;
  final String id;
  final bool isArchived;
  final bool isMuted;
  final MessageDto? lastMessage;
  final String? lastMessageAt;
  final ConversationListingSummaryDto listing;
  final GeoPoint? revealedPoint;
  final String sellerId;
  final ConversationStatus status;
  final int unreadCount;
  final VisitSummaryDto? upcomingVisit;
  final String? updatedAt;
  final int? version;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeOffer': activeOffer?.toJson(),
    'buyerId': buyerId,
    'canMakeOffer': canMakeOffer,
    'canSendMessages': canSendMessages,
    'counterpart': counterpart.toJson(),
    if (counterpartLastReadAt != null) 'counterpartLastReadAt': counterpartLastReadAt,
    'createdAt': createdAt,
    'dealStage': dealStage.toJson(),
    'exactLocationRevealed': exactLocationRevealed,
    'id': id,
    'isArchived': isArchived,
    'isMuted': isMuted,
    'lastMessage': lastMessage?.toJson(),
    'lastMessageAt': lastMessageAt,
    'listing': listing.toJson(),
    if (revealedPoint != null) 'revealedPoint': revealedPoint!.toJson(),
    'sellerId': sellerId,
    'status': status.toJson(),
    'unreadCount': unreadCount,
    'upcomingVisit': upcomingVisit?.toJson(),
    if (updatedAt != null) 'updatedAt': updatedAt,
    if (version != null) 'version': version,
  };

  ConversationDetailDto copyWith({
    Object? activeOffer = _unset,
    String? buyerId,
    bool? canMakeOffer,
    bool? canSendMessages,
    ConversationCounterpartDto? counterpart,
    Object? counterpartLastReadAt = _unset,
    String? createdAt,
    DealStage? dealStage,
    bool? exactLocationRevealed,
    String? id,
    bool? isArchived,
    bool? isMuted,
    Object? lastMessage = _unset,
    Object? lastMessageAt = _unset,
    ConversationListingSummaryDto? listing,
    Object? revealedPoint = _unset,
    String? sellerId,
    ConversationStatus? status,
    int? unreadCount,
    Object? upcomingVisit = _unset,
    Object? updatedAt = _unset,
    Object? version = _unset,
  }) => ConversationDetailDto(
    activeOffer: identical(activeOffer, _unset) ? this.activeOffer : activeOffer as OfferSummaryDto?,
    buyerId: buyerId ?? this.buyerId,
    canMakeOffer: canMakeOffer ?? this.canMakeOffer,
    canSendMessages: canSendMessages ?? this.canSendMessages,
    counterpart: counterpart ?? this.counterpart,
    counterpartLastReadAt: identical(counterpartLastReadAt, _unset) ? this.counterpartLastReadAt : counterpartLastReadAt as String?,
    createdAt: createdAt ?? this.createdAt,
    dealStage: dealStage ?? this.dealStage,
    exactLocationRevealed: exactLocationRevealed ?? this.exactLocationRevealed,
    id: id ?? this.id,
    isArchived: isArchived ?? this.isArchived,
    isMuted: isMuted ?? this.isMuted,
    lastMessage: identical(lastMessage, _unset) ? this.lastMessage : lastMessage as MessageDto?,
    lastMessageAt: identical(lastMessageAt, _unset) ? this.lastMessageAt : lastMessageAt as String?,
    listing: listing ?? this.listing,
    revealedPoint: identical(revealedPoint, _unset) ? this.revealedPoint : revealedPoint as GeoPoint?,
    sellerId: sellerId ?? this.sellerId,
    status: status ?? this.status,
    unreadCount: unreadCount ?? this.unreadCount,
    upcomingVisit: identical(upcomingVisit, _unset) ? this.upcomingVisit : upcomingVisit as VisitSummaryDto?,
    updatedAt: identical(updatedAt, _unset) ? this.updatedAt : updatedAt as String?,
    version: identical(version, _unset) ? this.version : version as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConversationDetailDto &&
          other.activeOffer == activeOffer &&
          other.buyerId == buyerId &&
          other.canMakeOffer == canMakeOffer &&
          other.canSendMessages == canSendMessages &&
          other.counterpart == counterpart &&
          other.counterpartLastReadAt == counterpartLastReadAt &&
          other.createdAt == createdAt &&
          other.dealStage == dealStage &&
          other.exactLocationRevealed == exactLocationRevealed &&
          other.id == id &&
          other.isArchived == isArchived &&
          other.isMuted == isMuted &&
          other.lastMessage == lastMessage &&
          other.lastMessageAt == lastMessageAt &&
          other.listing == listing &&
          other.revealedPoint == revealedPoint &&
          other.sellerId == sellerId &&
          other.status == status &&
          other.unreadCount == unreadCount &&
          other.upcomingVisit == upcomingVisit &&
          other.updatedAt == updatedAt &&
          other.version == version);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeOffer,
    buyerId,
    canMakeOffer,
    canSendMessages,
    counterpart,
    counterpartLastReadAt,
    createdAt,
    dealStage,
    exactLocationRevealed,
    id,
    isArchived,
    isMuted,
    lastMessage,
    lastMessageAt,
    listing,
    revealedPoint,
    sellerId,
    status,
    unreadCount,
    upcomingVisit,
    updatedAt,
    version,
  ]);

  @override
  String toString() => 'ConversationDetailDto(activeOffer: $activeOffer, buyerId: $buyerId, canMakeOffer: $canMakeOffer, canSendMessages: $canSendMessages, counterpart: $counterpart, counterpartLastReadAt: $counterpartLastReadAt, createdAt: $createdAt, dealStage: $dealStage, exactLocationRevealed: $exactLocationRevealed, id: $id, isArchived: $isArchived, isMuted: $isMuted, lastMessage: $lastMessage, lastMessageAt: $lastMessageAt, listing: $listing, revealedPoint: $revealedPoint, sellerId: $sellerId, status: $status, unreadCount: $unreadCount, upcomingVisit: $upcomingVisit, updatedAt: $updatedAt, version: $version)';
}

@immutable
class ConversationListingSummaryDto {
  const ConversationListingSummaryDto({
    required this.categoryKey,
    required this.id,
    required this.modeKey,
    required this.price,
    required this.publicCode,
    required this.status,
    this.thumbnail,
    required this.title,
  });

  factory ConversationListingSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConversationListingSummaryDto(
      categoryKey: data['categoryKey'] as String,
      id: data['id'] as String,
      modeKey: ModeKey.fromJson(data['modeKey']),
      price: PriceDisplay.fromJson(_asJsonMap(data['price'])),
      publicCode: data['publicCode'] as String,
      status: ListingStatus.fromJson(data['status']),
      thumbnail: data['thumbnail'] == null ? null : ListingMediaDto.fromJson(_asJsonMap(data['thumbnail'])),
      title: data['title'] as String,
    );
  }

  final String categoryKey;
  final String id;
  final ModeKey modeKey;
  final PriceDisplay price;
  final String publicCode;
  final ListingStatus status;
  final ListingMediaDto? thumbnail;
  final String title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'categoryKey': categoryKey,
    'id': id,
    'modeKey': modeKey.toJson(),
    'price': price.toJson(),
    'publicCode': publicCode,
    'status': status.toJson(),
    'thumbnail': thumbnail?.toJson(),
    'title': title,
  };

  ConversationListingSummaryDto copyWith({
    String? categoryKey,
    String? id,
    ModeKey? modeKey,
    PriceDisplay? price,
    String? publicCode,
    ListingStatus? status,
    Object? thumbnail = _unset,
    String? title,
  }) => ConversationListingSummaryDto(
    categoryKey: categoryKey ?? this.categoryKey,
    id: id ?? this.id,
    modeKey: modeKey ?? this.modeKey,
    price: price ?? this.price,
    publicCode: publicCode ?? this.publicCode,
    status: status ?? this.status,
    thumbnail: identical(thumbnail, _unset) ? this.thumbnail : thumbnail as ListingMediaDto?,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConversationListingSummaryDto &&
          other.categoryKey == categoryKey &&
          other.id == id &&
          other.modeKey == modeKey &&
          other.price == price &&
          other.publicCode == publicCode &&
          other.status == status &&
          other.thumbnail == thumbnail &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    categoryKey,
    id,
    modeKey,
    price,
    publicCode,
    status,
    thumbnail,
    title,
  ]);

  @override
  String toString() => 'ConversationListingSummaryDto(categoryKey: $categoryKey, id: $id, modeKey: $modeKey, price: $price, publicCode: $publicCode, status: $status, thumbnail: $thumbnail, title: $title)';
}

@immutable
class ConversationSummaryDto {
  const ConversationSummaryDto({
    this.activeOffer,
    required this.buyerId,
    required this.counterpart,
    required this.createdAt,
    required this.dealStage,
    required this.id,
    this.isArchived = false,
    this.isMuted = false,
    this.lastMessage,
    this.lastMessageAt,
    required this.listing,
    required this.sellerId,
    required this.status,
    required this.unreadCount,
    this.upcomingVisit,
  });

  factory ConversationSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ConversationSummaryDto(
      activeOffer: data['activeOffer'] == null ? null : OfferSummaryDto.fromJson(_asJsonMap(data['activeOffer'])),
      buyerId: data['buyerId'] as String,
      counterpart: ConversationCounterpartDto.fromJson(_asJsonMap(data['counterpart'])),
      createdAt: data['createdAt'] as String,
      dealStage: DealStage.fromJson(data['dealStage']),
      id: data['id'] as String,
      isArchived: (data['isArchived'] as bool?) ?? false,
      isMuted: (data['isMuted'] as bool?) ?? false,
      lastMessage: data['lastMessage'] == null ? null : MessageDto.fromJson(_asJsonMap(data['lastMessage'])),
      lastMessageAt: data['lastMessageAt'] as String?,
      listing: ConversationListingSummaryDto.fromJson(_asJsonMap(data['listing'])),
      sellerId: data['sellerId'] as String,
      status: ConversationStatus.fromJson(data['status']),
      unreadCount: (data['unreadCount'] as num).toInt(),
      upcomingVisit: data['upcomingVisit'] == null ? null : VisitSummaryDto.fromJson(_asJsonMap(data['upcomingVisit'])),
    );
  }

  final OfferSummaryDto? activeOffer;
  final String buyerId;
  final ConversationCounterpartDto counterpart;
  final String createdAt;
  final DealStage dealStage;
  final String id;
  final bool isArchived;
  final bool isMuted;
  final MessageDto? lastMessage;
  final String? lastMessageAt;
  final ConversationListingSummaryDto listing;
  final String sellerId;
  final ConversationStatus status;
  final int unreadCount;
  final VisitSummaryDto? upcomingVisit;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeOffer': activeOffer?.toJson(),
    'buyerId': buyerId,
    'counterpart': counterpart.toJson(),
    'createdAt': createdAt,
    'dealStage': dealStage.toJson(),
    'id': id,
    'isArchived': isArchived,
    'isMuted': isMuted,
    'lastMessage': lastMessage?.toJson(),
    'lastMessageAt': lastMessageAt,
    'listing': listing.toJson(),
    'sellerId': sellerId,
    'status': status.toJson(),
    'unreadCount': unreadCount,
    if (upcomingVisit != null) 'upcomingVisit': upcomingVisit!.toJson(),
  };

  ConversationSummaryDto copyWith({
    Object? activeOffer = _unset,
    String? buyerId,
    ConversationCounterpartDto? counterpart,
    String? createdAt,
    DealStage? dealStage,
    String? id,
    bool? isArchived,
    bool? isMuted,
    Object? lastMessage = _unset,
    Object? lastMessageAt = _unset,
    ConversationListingSummaryDto? listing,
    String? sellerId,
    ConversationStatus? status,
    int? unreadCount,
    Object? upcomingVisit = _unset,
  }) => ConversationSummaryDto(
    activeOffer: identical(activeOffer, _unset) ? this.activeOffer : activeOffer as OfferSummaryDto?,
    buyerId: buyerId ?? this.buyerId,
    counterpart: counterpart ?? this.counterpart,
    createdAt: createdAt ?? this.createdAt,
    dealStage: dealStage ?? this.dealStage,
    id: id ?? this.id,
    isArchived: isArchived ?? this.isArchived,
    isMuted: isMuted ?? this.isMuted,
    lastMessage: identical(lastMessage, _unset) ? this.lastMessage : lastMessage as MessageDto?,
    lastMessageAt: identical(lastMessageAt, _unset) ? this.lastMessageAt : lastMessageAt as String?,
    listing: listing ?? this.listing,
    sellerId: sellerId ?? this.sellerId,
    status: status ?? this.status,
    unreadCount: unreadCount ?? this.unreadCount,
    upcomingVisit: identical(upcomingVisit, _unset) ? this.upcomingVisit : upcomingVisit as VisitSummaryDto?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ConversationSummaryDto &&
          other.activeOffer == activeOffer &&
          other.buyerId == buyerId &&
          other.counterpart == counterpart &&
          other.createdAt == createdAt &&
          other.dealStage == dealStage &&
          other.id == id &&
          other.isArchived == isArchived &&
          other.isMuted == isMuted &&
          other.lastMessage == lastMessage &&
          other.lastMessageAt == lastMessageAt &&
          other.listing == listing &&
          other.sellerId == sellerId &&
          other.status == status &&
          other.unreadCount == unreadCount &&
          other.upcomingVisit == upcomingVisit);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeOffer,
    buyerId,
    counterpart,
    createdAt,
    dealStage,
    id,
    isArchived,
    isMuted,
    lastMessage,
    lastMessageAt,
    listing,
    sellerId,
    status,
    unreadCount,
    upcomingVisit,
  ]);

  @override
  String toString() => 'ConversationSummaryDto(activeOffer: $activeOffer, buyerId: $buyerId, counterpart: $counterpart, createdAt: $createdAt, dealStage: $dealStage, id: $id, isArchived: $isArchived, isMuted: $isMuted, lastMessage: $lastMessage, lastMessageAt: $lastMessageAt, listing: $listing, sellerId: $sellerId, status: $status, unreadCount: $unreadCount, upcomingVisit: $upcomingVisit)';
}

@immutable
class CounterOfferRequest {
  const CounterOfferRequest({
    required this.amountInr,
    this.exchangeText,
    this.expiresAt,
    this.expiresInHours = 48,
    this.note,
  });

  factory CounterOfferRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CounterOfferRequest(
      amountInr: (data['amountInr'] as num).toInt(),
      exchangeText: data['exchangeText'] as String?,
      expiresAt: data['expiresAt'] as String?,
      expiresInHours: (data['expiresInHours'] as num?)?.toInt() ?? 48,
      note: data['note'] as String?,
    );
  }

  final int amountInr;
  final String? exchangeText;
  final String? expiresAt;
  final int expiresInHours;
  final String? note;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    if (exchangeText != null) 'exchangeText': exchangeText,
    if (expiresAt != null) 'expiresAt': expiresAt,
    'expiresInHours': expiresInHours,
    if (note != null) 'note': note,
  };

  CounterOfferRequest copyWith({
    int? amountInr,
    Object? exchangeText = _unset,
    Object? expiresAt = _unset,
    int? expiresInHours,
    Object? note = _unset,
  }) => CounterOfferRequest(
    amountInr: amountInr ?? this.amountInr,
    exchangeText: identical(exchangeText, _unset) ? this.exchangeText : exchangeText as String?,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    expiresInHours: expiresInHours ?? this.expiresInHours,
    note: identical(note, _unset) ? this.note : note as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CounterOfferRequest &&
          other.amountInr == amountInr &&
          other.exchangeText == exchangeText &&
          other.expiresAt == expiresAt &&
          other.expiresInHours == expiresInHours &&
          other.note == note);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    exchangeText,
    expiresAt,
    expiresInHours,
    note,
  ]);

  @override
  String toString() => 'CounterOfferRequest(amountInr: $amountInr, exchangeText: $exchangeText, expiresAt: $expiresAt, expiresInHours: $expiresInHours, note: $note)';
}

@immutable
class CreateAiDraftRequest {
  const CreateAiDraftRequest({
    this.categoryKeyHint,
    this.listingTypeHint,
    this.locale = Language.en,
    required this.mediaIds,
    this.modeKeyHint,
    this.userNote,
  });

  factory CreateAiDraftRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateAiDraftRequest(
      categoryKeyHint: data['categoryKeyHint'] as String?,
      listingTypeHint: data['listingTypeHint'] == null ? null : ListingType.fromJson(data['listingTypeHint']),
      locale: data['locale'] == null ? Language.en : Language.fromJson(data['locale']),
      mediaIds: _asJsonList(data['mediaIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      modeKeyHint: data['modeKeyHint'] == null ? null : ModeKey.fromJson(data['modeKeyHint']),
      userNote: data['userNote'] as String?,
    );
  }

  final String? categoryKeyHint;
  final ListingType? listingTypeHint;
  final Language locale;
  final List<String> mediaIds;
  final ModeKey? modeKeyHint;
  final String? userNote;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (categoryKeyHint != null) 'categoryKeyHint': categoryKeyHint,
    if (listingTypeHint != null) 'listingTypeHint': listingTypeHint!.toJson(),
    'locale': locale.toJson(),
    'mediaIds': mediaIds,
    if (modeKeyHint != null) 'modeKeyHint': modeKeyHint!.toJson(),
    if (userNote != null) 'userNote': userNote,
  };

  CreateAiDraftRequest copyWith({
    Object? categoryKeyHint = _unset,
    Object? listingTypeHint = _unset,
    Language? locale,
    List<String>? mediaIds,
    Object? modeKeyHint = _unset,
    Object? userNote = _unset,
  }) => CreateAiDraftRequest(
    categoryKeyHint: identical(categoryKeyHint, _unset) ? this.categoryKeyHint : categoryKeyHint as String?,
    listingTypeHint: identical(listingTypeHint, _unset) ? this.listingTypeHint : listingTypeHint as ListingType?,
    locale: locale ?? this.locale,
    mediaIds: mediaIds ?? this.mediaIds,
    modeKeyHint: identical(modeKeyHint, _unset) ? this.modeKeyHint : modeKeyHint as ModeKey?,
    userNote: identical(userNote, _unset) ? this.userNote : userNote as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateAiDraftRequest &&
          other.categoryKeyHint == categoryKeyHint &&
          other.listingTypeHint == listingTypeHint &&
          other.locale == locale &&
          _deepEquals.equals(other.mediaIds, mediaIds) &&
          other.modeKeyHint == modeKeyHint &&
          other.userNote == userNote);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    categoryKeyHint,
    listingTypeHint,
    locale,
    _deepEquals.hash(mediaIds),
    modeKeyHint,
    userNote,
  ]);

  @override
  String toString() => 'CreateAiDraftRequest(categoryKeyHint: $categoryKeyHint, listingTypeHint: $listingTypeHint, locale: $locale, mediaIds: $mediaIds, modeKeyHint: $modeKeyHint, userNote: $userNote)';
}

@immutable
class CreateBoostCheckoutRequest {
  const CreateBoostCheckoutRequest({
    required this.listingId,
    required this.plan,
    this.provider = PaymentProvider.razorpay,
    this.returnUrl,
  });

  factory CreateBoostCheckoutRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateBoostCheckoutRequest(
      listingId: data['listingId'] as String,
      plan: BoostPlan.fromJson(data['plan']),
      provider: data['provider'] == null ? PaymentProvider.razorpay : PaymentProvider.fromJson(data['provider']),
      returnUrl: data['returnUrl'] as String?,
    );
  }

  final String listingId;
  final BoostPlan plan;
  final PaymentProvider provider;
  final String? returnUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'listingId': listingId,
    'plan': plan.toJson(),
    'provider': provider.toJson(),
    if (returnUrl != null) 'returnUrl': returnUrl,
  };

  CreateBoostCheckoutRequest copyWith({
    String? listingId,
    BoostPlan? plan,
    PaymentProvider? provider,
    Object? returnUrl = _unset,
  }) => CreateBoostCheckoutRequest(
    listingId: listingId ?? this.listingId,
    plan: plan ?? this.plan,
    provider: provider ?? this.provider,
    returnUrl: identical(returnUrl, _unset) ? this.returnUrl : returnUrl as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateBoostCheckoutRequest &&
          other.listingId == listingId &&
          other.plan == plan &&
          other.provider == provider &&
          other.returnUrl == returnUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    listingId,
    plan,
    provider,
    returnUrl,
  ]);

  @override
  String toString() => 'CreateBoostCheckoutRequest(listingId: $listingId, plan: $plan, provider: $provider, returnUrl: $returnUrl)';
}

@immutable
class CreateConversationBody {
  const CreateConversationBody({
    this.initialMessage,
    required this.listingId,
  });

  factory CreateConversationBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateConversationBody(
      initialMessage: data['initialMessage'] as String?,
      listingId: data['listingId'] as String,
    );
  }

  final String? initialMessage;
  final String listingId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (initialMessage != null) 'initialMessage': initialMessage,
    'listingId': listingId,
  };

  CreateConversationBody copyWith({
    Object? initialMessage = _unset,
    String? listingId,
  }) => CreateConversationBody(
    initialMessage: identical(initialMessage, _unset) ? this.initialMessage : initialMessage as String?,
    listingId: listingId ?? this.listingId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateConversationBody &&
          other.initialMessage == initialMessage &&
          other.listingId == listingId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    initialMessage,
    listingId,
  ]);

  @override
  String toString() => 'CreateConversationBody(initialMessage: $initialMessage, listingId: $listingId)';
}

@immutable
class CreateDealReviewRequest {
  const CreateDealReviewRequest({
    this.comment,
    required this.rating,
    this.tags = const <DealReviewTag>[],
  });

  factory CreateDealReviewRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateDealReviewRequest(
      comment: data['comment'] as String?,
      rating: (data['rating'] as num).toInt(),
      tags: data['tags'] == null ? const <DealReviewTag>[] : _asJsonList(data['tags']).map<DealReviewTag>((Object? item0) => DealReviewTag.fromJson(item0)).toList(growable: false),
    );
  }

  final String? comment;
  final int rating;
  final List<DealReviewTag> tags;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (comment != null) 'comment': comment,
    'rating': rating,
    'tags': tags.map<String>((DealReviewTag item0) => item0.toJson()).toList(growable: false),
  };

  CreateDealReviewRequest copyWith({
    Object? comment = _unset,
    int? rating,
    List<DealReviewTag>? tags,
  }) => CreateDealReviewRequest(
    comment: identical(comment, _unset) ? this.comment : comment as String?,
    rating: rating ?? this.rating,
    tags: tags ?? this.tags,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateDealReviewRequest &&
          other.comment == comment &&
          other.rating == rating &&
          _deepEquals.equals(other.tags, tags));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    comment,
    rating,
    _deepEquals.hash(tags),
  ]);

  @override
  String toString() => 'CreateDealReviewRequest(comment: $comment, rating: $rating, tags: $tags)';
}

@immutable
class CreateGrievanceBody {
  const CreateGrievanceBody({
    required this.category,
    required this.contactEmail,
    required this.contactName,
    this.contactPhone,
    required this.description,
    this.isStatutory = false,
    required this.subject,
    this.targetListingId,
  });

  factory CreateGrievanceBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateGrievanceBody(
      category: GrievanceCategory.fromJson(data['category']),
      contactEmail: data['contactEmail'] as String,
      contactName: data['contactName'] as String,
      contactPhone: data['contactPhone'] as String?,
      description: data['description'] as String,
      isStatutory: (data['isStatutory'] as bool?) ?? false,
      subject: data['subject'] as String,
      targetListingId: data['targetListingId'] as String?,
    );
  }

  final GrievanceCategory category;
  final String contactEmail;
  final String contactName;
  final String? contactPhone;
  final String description;
  final bool isStatutory;
  final String subject;
  final String? targetListingId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'category': category.toJson(),
    'contactEmail': contactEmail,
    'contactName': contactName,
    if (contactPhone != null) 'contactPhone': contactPhone,
    'description': description,
    'isStatutory': isStatutory,
    'subject': subject,
    if (targetListingId != null) 'targetListingId': targetListingId,
  };

  CreateGrievanceBody copyWith({
    GrievanceCategory? category,
    String? contactEmail,
    String? contactName,
    Object? contactPhone = _unset,
    String? description,
    bool? isStatutory,
    String? subject,
    Object? targetListingId = _unset,
  }) => CreateGrievanceBody(
    category: category ?? this.category,
    contactEmail: contactEmail ?? this.contactEmail,
    contactName: contactName ?? this.contactName,
    contactPhone: identical(contactPhone, _unset) ? this.contactPhone : contactPhone as String?,
    description: description ?? this.description,
    isStatutory: isStatutory ?? this.isStatutory,
    subject: subject ?? this.subject,
    targetListingId: identical(targetListingId, _unset) ? this.targetListingId : targetListingId as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateGrievanceBody &&
          other.category == category &&
          other.contactEmail == contactEmail &&
          other.contactName == contactName &&
          other.contactPhone == contactPhone &&
          other.description == description &&
          other.isStatutory == isStatutory &&
          other.subject == subject &&
          other.targetListingId == targetListingId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    category,
    contactEmail,
    contactName,
    contactPhone,
    description,
    isStatutory,
    subject,
    targetListingId,
  ]);

  @override
  String toString() => 'CreateGrievanceBody(category: $category, contactEmail: $contactEmail, contactName: $contactName, contactPhone: $contactPhone, description: $description, isStatutory: $isStatutory, subject: $subject, targetListingId: $targetListingId)';
}

@immutable
class CreateListingDraftBody {
  const CreateListingDraftBody({
    this.attributes = const <String, dynamic>{},
    this.boundary,
    required this.categoryKey,
    this.condition,
    this.description,
    this.listingType = ListingType.sale,
    this.localityId,
    required this.location,
    this.locationPrecision = LocationPrecision.approximate,
    this.negotiable = true,
    this.openToExchange = false,
    this.priceInr,
    this.title,
  });

  factory CreateListingDraftBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateListingDraftBody(
      attributes: data['attributes'] == null ? const <String, dynamic>{} : _asJsonMap(data['attributes']),
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      categoryKey: data['categoryKey'] as String,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      description: data['description'] as String?,
      listingType: data['listingType'] == null ? ListingType.sale : ListingType.fromJson(data['listingType']),
      localityId: data['localityId'] as String?,
      location: GeoPoint.fromJson(_asJsonMap(data['location'])),
      locationPrecision: data['locationPrecision'] == null ? LocationPrecision.approximate : LocationPrecision.fromJson(data['locationPrecision']),
      negotiable: (data['negotiable'] as bool?) ?? true,
      openToExchange: (data['openToExchange'] as bool?) ?? false,
      priceInr: (data['priceInr'] as num?)?.toInt(),
      title: data['title'] as String?,
    );
  }

  final Map<String, dynamic> attributes;
  final GeoPolygon? boundary;
  final String categoryKey;
  final ItemCondition? condition;
  final String? description;
  final ListingType listingType;
  final String? localityId;
  final GeoPoint location;
  final LocationPrecision locationPrecision;
  final bool negotiable;
  final bool openToExchange;
  final int? priceInr;
  final String? title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'attributes': attributes,
    if (boundary != null) 'boundary': boundary!.toJson(),
    'categoryKey': categoryKey,
    if (condition != null) 'condition': condition!.toJson(),
    if (description != null) 'description': description,
    'listingType': listingType.toJson(),
    if (localityId != null) 'localityId': localityId,
    'location': location.toJson(),
    'locationPrecision': locationPrecision.toJson(),
    'negotiable': negotiable,
    'openToExchange': openToExchange,
    if (priceInr != null) 'priceInr': priceInr,
    if (title != null) 'title': title,
  };

  CreateListingDraftBody copyWith({
    Map<String, dynamic>? attributes,
    Object? boundary = _unset,
    String? categoryKey,
    Object? condition = _unset,
    Object? description = _unset,
    ListingType? listingType,
    Object? localityId = _unset,
    GeoPoint? location,
    LocationPrecision? locationPrecision,
    bool? negotiable,
    bool? openToExchange,
    Object? priceInr = _unset,
    Object? title = _unset,
  }) => CreateListingDraftBody(
    attributes: attributes ?? this.attributes,
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    categoryKey: categoryKey ?? this.categoryKey,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    description: identical(description, _unset) ? this.description : description as String?,
    listingType: listingType ?? this.listingType,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    location: location ?? this.location,
    locationPrecision: locationPrecision ?? this.locationPrecision,
    negotiable: negotiable ?? this.negotiable,
    openToExchange: openToExchange ?? this.openToExchange,
    priceInr: identical(priceInr, _unset) ? this.priceInr : priceInr as int?,
    title: identical(title, _unset) ? this.title : title as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateListingDraftBody &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.boundary == boundary &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          other.description == description &&
          other.listingType == listingType &&
          other.localityId == localityId &&
          other.location == location &&
          other.locationPrecision == locationPrecision &&
          other.negotiable == negotiable &&
          other.openToExchange == openToExchange &&
          other.priceInr == priceInr &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(attributes),
    boundary,
    categoryKey,
    condition,
    description,
    listingType,
    localityId,
    location,
    locationPrecision,
    negotiable,
    openToExchange,
    priceInr,
    title,
  ]);

  @override
  String toString() => 'CreateListingDraftBody(attributes: $attributes, boundary: $boundary, categoryKey: $categoryKey, condition: $condition, description: $description, listingType: $listingType, localityId: $localityId, location: $location, locationPrecision: $locationPrecision, negotiable: $negotiable, openToExchange: $openToExchange, priceInr: $priceInr, title: $title)';
}

@immutable
class CreateModerationAppealRequest {
  const CreateModerationAppealRequest({
    this.evidenceMediaIds = const <String>[],
    required this.moderationActionId,
    required this.reasonText,
  });

  factory CreateModerationAppealRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateModerationAppealRequest(
      evidenceMediaIds: data['evidenceMediaIds'] == null ? const <String>[] : _asJsonList(data['evidenceMediaIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      moderationActionId: data['moderationActionId'] as String,
      reasonText: data['reasonText'] as String,
    );
  }

  final List<String> evidenceMediaIds;
  final String moderationActionId;
  final String reasonText;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'evidenceMediaIds': evidenceMediaIds,
    'moderationActionId': moderationActionId,
    'reasonText': reasonText,
  };

  CreateModerationAppealRequest copyWith({
    List<String>? evidenceMediaIds,
    String? moderationActionId,
    String? reasonText,
  }) => CreateModerationAppealRequest(
    evidenceMediaIds: evidenceMediaIds ?? this.evidenceMediaIds,
    moderationActionId: moderationActionId ?? this.moderationActionId,
    reasonText: reasonText ?? this.reasonText,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateModerationAppealRequest &&
          _deepEquals.equals(other.evidenceMediaIds, evidenceMediaIds) &&
          other.moderationActionId == moderationActionId &&
          other.reasonText == reasonText);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(evidenceMediaIds),
    moderationActionId,
    reasonText,
  ]);

  @override
  String toString() => 'CreateModerationAppealRequest(evidenceMediaIds: $evidenceMediaIds, moderationActionId: $moderationActionId, reasonText: $reasonText)';
}

@immutable
class CreateOfferRequest {
  const CreateOfferRequest({
    required this.amountInr,
    this.exchangeText,
    this.expiresAt,
    this.expiresInHours = 48,
    this.note,
  });

  factory CreateOfferRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateOfferRequest(
      amountInr: (data['amountInr'] as num).toInt(),
      exchangeText: data['exchangeText'] as String?,
      expiresAt: data['expiresAt'] as String?,
      expiresInHours: (data['expiresInHours'] as num?)?.toInt() ?? 48,
      note: data['note'] as String?,
    );
  }

  final int amountInr;
  final String? exchangeText;
  final String? expiresAt;
  final int expiresInHours;
  final String? note;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    if (exchangeText != null) 'exchangeText': exchangeText,
    if (expiresAt != null) 'expiresAt': expiresAt,
    'expiresInHours': expiresInHours,
    if (note != null) 'note': note,
  };

  CreateOfferRequest copyWith({
    int? amountInr,
    Object? exchangeText = _unset,
    Object? expiresAt = _unset,
    int? expiresInHours,
    Object? note = _unset,
  }) => CreateOfferRequest(
    amountInr: amountInr ?? this.amountInr,
    exchangeText: identical(exchangeText, _unset) ? this.exchangeText : exchangeText as String?,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    expiresInHours: expiresInHours ?? this.expiresInHours,
    note: identical(note, _unset) ? this.note : note as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateOfferRequest &&
          other.amountInr == amountInr &&
          other.exchangeText == exchangeText &&
          other.expiresAt == expiresAt &&
          other.expiresInHours == expiresInHours &&
          other.note == note);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    exchangeText,
    expiresAt,
    expiresInHours,
    note,
  ]);

  @override
  String toString() => 'CreateOfferRequest(amountInr: $amountInr, exchangeText: $exchangeText, expiresAt: $expiresAt, expiresInHours: $expiresInHours, note: $note)';
}

@immutable
class CreatePartnerBookingRequest {
  const CreatePartnerBookingRequest({
    required this.contactName,
    required this.contactPhoneE164,
    this.conversationId,
    this.dropoffLocation,
    required this.listingId,
    this.notes,
    this.pickupLocation,
    required this.quoteId,
    required this.scheduledAt,
    this.serviceLocation,
  });

  factory CreatePartnerBookingRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreatePartnerBookingRequest(
      contactName: data['contactName'] as String,
      contactPhoneE164: data['contactPhoneE164'] as String,
      conversationId: data['conversationId'] as String?,
      dropoffLocation: data['dropoffLocation'] == null ? null : PartnerServiceLocation.fromJson(_asJsonMap(data['dropoffLocation'])),
      listingId: data['listingId'] as String,
      notes: data['notes'] as String?,
      pickupLocation: data['pickupLocation'] == null ? null : PartnerServiceLocation.fromJson(_asJsonMap(data['pickupLocation'])),
      quoteId: data['quoteId'] as String,
      scheduledAt: data['scheduledAt'] as String,
      serviceLocation: data['serviceLocation'] == null ? null : PartnerServiceLocation.fromJson(_asJsonMap(data['serviceLocation'])),
    );
  }

  final String contactName;
  final String contactPhoneE164;
  final String? conversationId;
  final PartnerServiceLocation? dropoffLocation;
  final String listingId;
  final String? notes;
  final PartnerServiceLocation? pickupLocation;
  final String quoteId;
  final String scheduledAt;
  final PartnerServiceLocation? serviceLocation;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'contactName': contactName,
    'contactPhoneE164': contactPhoneE164,
    if (conversationId != null) 'conversationId': conversationId,
    if (dropoffLocation != null) 'dropoffLocation': dropoffLocation!.toJson(),
    'listingId': listingId,
    if (notes != null) 'notes': notes,
    if (pickupLocation != null) 'pickupLocation': pickupLocation!.toJson(),
    'quoteId': quoteId,
    'scheduledAt': scheduledAt,
    if (serviceLocation != null) 'serviceLocation': serviceLocation!.toJson(),
  };

  CreatePartnerBookingRequest copyWith({
    String? contactName,
    String? contactPhoneE164,
    Object? conversationId = _unset,
    Object? dropoffLocation = _unset,
    String? listingId,
    Object? notes = _unset,
    Object? pickupLocation = _unset,
    String? quoteId,
    String? scheduledAt,
    Object? serviceLocation = _unset,
  }) => CreatePartnerBookingRequest(
    contactName: contactName ?? this.contactName,
    contactPhoneE164: contactPhoneE164 ?? this.contactPhoneE164,
    conversationId: identical(conversationId, _unset) ? this.conversationId : conversationId as String?,
    dropoffLocation: identical(dropoffLocation, _unset) ? this.dropoffLocation : dropoffLocation as PartnerServiceLocation?,
    listingId: listingId ?? this.listingId,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    pickupLocation: identical(pickupLocation, _unset) ? this.pickupLocation : pickupLocation as PartnerServiceLocation?,
    quoteId: quoteId ?? this.quoteId,
    scheduledAt: scheduledAt ?? this.scheduledAt,
    serviceLocation: identical(serviceLocation, _unset) ? this.serviceLocation : serviceLocation as PartnerServiceLocation?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreatePartnerBookingRequest &&
          other.contactName == contactName &&
          other.contactPhoneE164 == contactPhoneE164 &&
          other.conversationId == conversationId &&
          other.dropoffLocation == dropoffLocation &&
          other.listingId == listingId &&
          other.notes == notes &&
          other.pickupLocation == pickupLocation &&
          other.quoteId == quoteId &&
          other.scheduledAt == scheduledAt &&
          other.serviceLocation == serviceLocation);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    contactName,
    contactPhoneE164,
    conversationId,
    dropoffLocation,
    listingId,
    notes,
    pickupLocation,
    quoteId,
    scheduledAt,
    serviceLocation,
  ]);

  @override
  String toString() => 'CreatePartnerBookingRequest(contactName: $contactName, contactPhoneE164: $contactPhoneE164, conversationId: $conversationId, dropoffLocation: $dropoffLocation, listingId: $listingId, notes: $notes, pickupLocation: $pickupLocation, quoteId: $quoteId, scheduledAt: $scheduledAt, serviceLocation: $serviceLocation)';
}

@immutable
class CreatePatTokenBody {
  const CreatePatTokenBody({
    this.expiresInDays = 90,
    required this.name,
    required this.scopes,
  });

  factory CreatePatTokenBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreatePatTokenBody(
      expiresInDays: (data['expiresInDays'] as num?)?.toInt() ?? 90,
      name: data['name'] as String,
      scopes: _asJsonList(data['scopes']).map<Phase1McpReadScope>((Object? item0) => Phase1McpReadScope.fromJson(item0)).toList(growable: false),
    );
  }

  final int expiresInDays;
  final String name;
  final List<Phase1McpReadScope> scopes;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'expiresInDays': expiresInDays,
    'name': name,
    'scopes': scopes.map<String>((Phase1McpReadScope item0) => item0.toJson()).toList(growable: false),
  };

  CreatePatTokenBody copyWith({
    int? expiresInDays,
    String? name,
    List<Phase1McpReadScope>? scopes,
  }) => CreatePatTokenBody(
    expiresInDays: expiresInDays ?? this.expiresInDays,
    name: name ?? this.name,
    scopes: scopes ?? this.scopes,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreatePatTokenBody &&
          other.expiresInDays == expiresInDays &&
          other.name == name &&
          _deepEquals.equals(other.scopes, scopes));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expiresInDays,
    name,
    _deepEquals.hash(scopes),
  ]);

  @override
  String toString() => 'CreatePatTokenBody(expiresInDays: $expiresInDays, name: $name, scopes: $scopes)';
}

@immutable
class CreatePublicApiKeyRequest {
  const CreatePublicApiKeyRequest({
    this.allowedOrigins = const <String>[],
    this.expiresInDays = 90,
    required this.name,
    this.scopes,
    this.tier = PublicApiTier.sandbox,
    this.webhookUrl,
  });

  factory CreatePublicApiKeyRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreatePublicApiKeyRequest(
      allowedOrigins: data['allowedOrigins'] == null ? const <String>[] : _asJsonList(data['allowedOrigins']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      expiresInDays: (data['expiresInDays'] as num?)?.toInt() ?? 90,
      name: data['name'] as String,
      scopes: data['scopes'] == null ? null : _asJsonList(data['scopes']).map<PublicApiScope>((Object? item0) => PublicApiScope.fromJson(item0)).toList(growable: false),
      tier: data['tier'] == null ? PublicApiTier.sandbox : PublicApiTier.fromJson(data['tier']),
      webhookUrl: data['webhookUrl'] as String?,
    );
  }

  final List<String> allowedOrigins;
  final int expiresInDays;
  final String name;
  final List<PublicApiScope>? scopes;
  final PublicApiTier tier;
  final String? webhookUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'allowedOrigins': allowedOrigins,
    'expiresInDays': expiresInDays,
    'name': name,
    if (scopes != null) 'scopes': scopes!.map<String>((PublicApiScope item0) => item0.toJson()).toList(growable: false),
    'tier': tier.toJson(),
    if (webhookUrl != null) 'webhookUrl': webhookUrl,
  };

  CreatePublicApiKeyRequest copyWith({
    List<String>? allowedOrigins,
    int? expiresInDays,
    String? name,
    Object? scopes = _unset,
    PublicApiTier? tier,
    Object? webhookUrl = _unset,
  }) => CreatePublicApiKeyRequest(
    allowedOrigins: allowedOrigins ?? this.allowedOrigins,
    expiresInDays: expiresInDays ?? this.expiresInDays,
    name: name ?? this.name,
    scopes: identical(scopes, _unset) ? this.scopes : scopes as List<PublicApiScope>?,
    tier: tier ?? this.tier,
    webhookUrl: identical(webhookUrl, _unset) ? this.webhookUrl : webhookUrl as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreatePublicApiKeyRequest &&
          _deepEquals.equals(other.allowedOrigins, allowedOrigins) &&
          other.expiresInDays == expiresInDays &&
          other.name == name &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.tier == tier &&
          other.webhookUrl == webhookUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(allowedOrigins),
    expiresInDays,
    name,
    _deepEquals.hash(scopes),
    tier,
    webhookUrl,
  ]);

  @override
  String toString() => 'CreatePublicApiKeyRequest(allowedOrigins: $allowedOrigins, expiresInDays: $expiresInDays, name: $name, scopes: $scopes, tier: $tier, webhookUrl: $webhookUrl)';
}

@immutable
class CreateQuestionRequest {
  const CreateQuestionRequest({
    required this.body,
    this.isAnonymous = false,
  });

  factory CreateQuestionRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateQuestionRequest(
      body: data['body'] as String,
      isAnonymous: (data['isAnonymous'] as bool?) ?? false,
    );
  }

  final String body;
  final bool isAnonymous;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'body': body,
    'isAnonymous': isAnonymous,
  };

  CreateQuestionRequest copyWith({
    String? body,
    bool? isAnonymous,
  }) => CreateQuestionRequest(
    body: body ?? this.body,
    isAnonymous: isAnonymous ?? this.isAnonymous,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateQuestionRequest &&
          other.body == body &&
          other.isAnonymous == isAnonymous);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    body,
    isAnonymous,
  ]);

  @override
  String toString() => 'CreateQuestionRequest(body: $body, isAnonymous: $isAnonymous)';
}

@immutable
class CreateReportBody {
  const CreateReportBody({
    this.details,
    required this.reason,
    required this.targetId,
    required this.targetType,
  });

  factory CreateReportBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateReportBody(
      details: data['details'] as String?,
      reason: ReportReason.fromJson(data['reason']),
      targetId: data['targetId'] as String,
      targetType: ReportTargetType.fromJson(data['targetType']),
    );
  }

  final String? details;
  final ReportReason reason;
  final String targetId;
  final ReportTargetType targetType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (details != null) 'details': details,
    'reason': reason.toJson(),
    'targetId': targetId,
    'targetType': targetType.toJson(),
  };

  CreateReportBody copyWith({
    Object? details = _unset,
    ReportReason? reason,
    String? targetId,
    ReportTargetType? targetType,
  }) => CreateReportBody(
    details: identical(details, _unset) ? this.details : details as String?,
    reason: reason ?? this.reason,
    targetId: targetId ?? this.targetId,
    targetType: targetType ?? this.targetType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateReportBody &&
          other.details == details &&
          other.reason == reason &&
          other.targetId == targetId &&
          other.targetType == targetType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    details,
    reason,
    targetId,
    targetType,
  ]);

  @override
  String toString() => 'CreateReportBody(details: $details, reason: $reason, targetId: $targetId, targetType: $targetType)';
}

@immutable
class CreateReservationHoldRequest {
  const CreateReservationHoldRequest({
    this.complianceDisclosureAccepted = true,
    required this.conversationId,
    required this.holdAmountInr,
    this.holdDurationHours = 48,
    required this.listingId,
    required this.listingPriceInr,
    this.notes,
    this.provider = PaymentProvider.razorpay,
    this.returnUrl,
  });

  factory CreateReservationHoldRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateReservationHoldRequest(
      complianceDisclosureAccepted: (data['complianceDisclosureAccepted'] as bool?) ?? true,
      conversationId: data['conversationId'] as String,
      holdAmountInr: (data['holdAmountInr'] as num).toInt(),
      holdDurationHours: (data['holdDurationHours'] as num?)?.toInt() ?? 48,
      listingId: data['listingId'] as String,
      listingPriceInr: (data['listingPriceInr'] as num).toInt(),
      notes: data['notes'] as String?,
      provider: data['provider'] == null ? PaymentProvider.razorpay : PaymentProvider.fromJson(data['provider']),
      returnUrl: data['returnUrl'] as String?,
    );
  }

  final bool complianceDisclosureAccepted;
  final String conversationId;
  final int holdAmountInr;
  final int holdDurationHours;
  final String listingId;
  final int listingPriceInr;
  final String? notes;
  final PaymentProvider provider;
  final String? returnUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'complianceDisclosureAccepted': complianceDisclosureAccepted,
    'conversationId': conversationId,
    'holdAmountInr': holdAmountInr,
    'holdDurationHours': holdDurationHours,
    'listingId': listingId,
    'listingPriceInr': listingPriceInr,
    if (notes != null) 'notes': notes,
    'provider': provider.toJson(),
    if (returnUrl != null) 'returnUrl': returnUrl,
  };

  CreateReservationHoldRequest copyWith({
    bool? complianceDisclosureAccepted,
    String? conversationId,
    int? holdAmountInr,
    int? holdDurationHours,
    String? listingId,
    int? listingPriceInr,
    Object? notes = _unset,
    PaymentProvider? provider,
    Object? returnUrl = _unset,
  }) => CreateReservationHoldRequest(
    complianceDisclosureAccepted: complianceDisclosureAccepted ?? this.complianceDisclosureAccepted,
    conversationId: conversationId ?? this.conversationId,
    holdAmountInr: holdAmountInr ?? this.holdAmountInr,
    holdDurationHours: holdDurationHours ?? this.holdDurationHours,
    listingId: listingId ?? this.listingId,
    listingPriceInr: listingPriceInr ?? this.listingPriceInr,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    provider: provider ?? this.provider,
    returnUrl: identical(returnUrl, _unset) ? this.returnUrl : returnUrl as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateReservationHoldRequest &&
          other.complianceDisclosureAccepted == complianceDisclosureAccepted &&
          other.conversationId == conversationId &&
          other.holdAmountInr == holdAmountInr &&
          other.holdDurationHours == holdDurationHours &&
          other.listingId == listingId &&
          other.listingPriceInr == listingPriceInr &&
          other.notes == notes &&
          other.provider == provider &&
          other.returnUrl == returnUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    complianceDisclosureAccepted,
    conversationId,
    holdAmountInr,
    holdDurationHours,
    listingId,
    listingPriceInr,
    notes,
    provider,
    returnUrl,
  ]);

  @override
  String toString() => 'CreateReservationHoldRequest(complianceDisclosureAccepted: $complianceDisclosureAccepted, conversationId: $conversationId, holdAmountInr: $holdAmountInr, holdDurationHours: $holdDurationHours, listingId: $listingId, listingPriceInr: $listingPriceInr, notes: $notes, provider: $provider, returnUrl: $returnUrl)';
}

@immutable
class CreateSavedSearchBody {
  const CreateSavedSearchBody({
    this.alertFrequency = AlertFrequency.instant,
    this.categoryKey,
    this.center,
    this.filtersJson = const <String, dynamic>{},
    required this.modeKey,
    required this.name,
    this.polygon,
    this.queryText,
    this.radiusKm,
  });

  factory CreateSavedSearchBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreateSavedSearchBody(
      alertFrequency: data['alertFrequency'] == null ? AlertFrequency.instant : AlertFrequency.fromJson(data['alertFrequency']),
      categoryKey: data['categoryKey'] as String?,
      center: data['center'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['center'])),
      filtersJson: data['filtersJson'] == null ? const <String, dynamic>{} : _asJsonMap(data['filtersJson']),
      modeKey: ModeKey.fromJson(data['modeKey']),
      name: data['name'] as String,
      polygon: data['polygon'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['polygon'])),
      queryText: data['queryText'] as String?,
      radiusKm: (data['radiusKm'] as num?)?.toDouble(),
    );
  }

  final AlertFrequency alertFrequency;
  final String? categoryKey;
  final GeoPoint? center;
  final Map<String, dynamic> filtersJson;
  final ModeKey modeKey;
  final String name;
  final GeoPolygon? polygon;
  final String? queryText;
  final double? radiusKm;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'alertFrequency': alertFrequency.toJson(),
    if (categoryKey != null) 'categoryKey': categoryKey,
    if (center != null) 'center': center!.toJson(),
    'filtersJson': filtersJson,
    'modeKey': modeKey.toJson(),
    'name': name,
    if (polygon != null) 'polygon': polygon!.toJson(),
    if (queryText != null) 'queryText': queryText,
    if (radiusKm != null) 'radiusKm': radiusKm,
  };

  CreateSavedSearchBody copyWith({
    AlertFrequency? alertFrequency,
    Object? categoryKey = _unset,
    Object? center = _unset,
    Map<String, dynamic>? filtersJson,
    ModeKey? modeKey,
    String? name,
    Object? polygon = _unset,
    Object? queryText = _unset,
    Object? radiusKm = _unset,
  }) => CreateSavedSearchBody(
    alertFrequency: alertFrequency ?? this.alertFrequency,
    categoryKey: identical(categoryKey, _unset) ? this.categoryKey : categoryKey as String?,
    center: identical(center, _unset) ? this.center : center as GeoPoint?,
    filtersJson: filtersJson ?? this.filtersJson,
    modeKey: modeKey ?? this.modeKey,
    name: name ?? this.name,
    polygon: identical(polygon, _unset) ? this.polygon : polygon as GeoPolygon?,
    queryText: identical(queryText, _unset) ? this.queryText : queryText as String?,
    radiusKm: identical(radiusKm, _unset) ? this.radiusKm : radiusKm as double?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreateSavedSearchBody &&
          other.alertFrequency == alertFrequency &&
          other.categoryKey == categoryKey &&
          other.center == center &&
          _deepEquals.equals(other.filtersJson, filtersJson) &&
          other.modeKey == modeKey &&
          other.name == name &&
          other.polygon == polygon &&
          other.queryText == queryText &&
          other.radiusKm == radiusKm);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    alertFrequency,
    categoryKey,
    center,
    _deepEquals.hash(filtersJson),
    modeKey,
    name,
    polygon,
    queryText,
    radiusKm,
  ]);

  @override
  String toString() => 'CreateSavedSearchBody(alertFrequency: $alertFrequency, categoryKey: $categoryKey, center: $center, filtersJson: $filtersJson, modeKey: $modeKey, name: $name, polygon: $polygon, queryText: $queryText, radiusKm: $radiusKm)';
}

@immutable
class CreatedPatTokenResponse {
  const CreatedPatTokenResponse({
    required this.createdAt,
    this.expiresAt,
    required this.id,
    required this.kind,
    this.lastUsedAt,
    required this.name,
    required this.plaintextToken,
    required this.quotaTier,
    required this.scopes,
    required this.tokenPrefix,
  });

  factory CreatedPatTokenResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreatedPatTokenResponse(
      createdAt: data['createdAt'] as String,
      expiresAt: data['expiresAt'] as String?,
      id: data['id'] as String,
      kind: ApiTokenKind.fromJson(data['kind']),
      lastUsedAt: data['lastUsedAt'] as String?,
      name: data['name'] as String,
      plaintextToken: data['plaintextToken'] as String,
      quotaTier: QuotaTier.fromJson(data['quotaTier']),
      scopes: _asJsonList(data['scopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      tokenPrefix: data['tokenPrefix'] as String,
    );
  }

  final String createdAt;
  final String? expiresAt;
  final String id;
  final ApiTokenKind kind;
  final String? lastUsedAt;
  final String name;
  final String plaintextToken;
  final QuotaTier quotaTier;
  final List<McpScope> scopes;
  final String tokenPrefix;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'createdAt': createdAt,
    'expiresAt': expiresAt,
    'id': id,
    'kind': kind.toJson(),
    'lastUsedAt': lastUsedAt,
    'name': name,
    'plaintextToken': plaintextToken,
    'quotaTier': quotaTier.toJson(),
    'scopes': scopes.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    'tokenPrefix': tokenPrefix,
  };

  CreatedPatTokenResponse copyWith({
    String? createdAt,
    Object? expiresAt = _unset,
    String? id,
    ApiTokenKind? kind,
    Object? lastUsedAt = _unset,
    String? name,
    String? plaintextToken,
    QuotaTier? quotaTier,
    List<McpScope>? scopes,
    String? tokenPrefix,
  }) => CreatedPatTokenResponse(
    createdAt: createdAt ?? this.createdAt,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    id: id ?? this.id,
    kind: kind ?? this.kind,
    lastUsedAt: identical(lastUsedAt, _unset) ? this.lastUsedAt : lastUsedAt as String?,
    name: name ?? this.name,
    plaintextToken: plaintextToken ?? this.plaintextToken,
    quotaTier: quotaTier ?? this.quotaTier,
    scopes: scopes ?? this.scopes,
    tokenPrefix: tokenPrefix ?? this.tokenPrefix,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreatedPatTokenResponse &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.kind == kind &&
          other.lastUsedAt == lastUsedAt &&
          other.name == name &&
          other.plaintextToken == plaintextToken &&
          other.quotaTier == quotaTier &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.tokenPrefix == tokenPrefix);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    expiresAt,
    id,
    kind,
    lastUsedAt,
    name,
    plaintextToken,
    quotaTier,
    _deepEquals.hash(scopes),
    tokenPrefix,
  ]);

  @override
  String toString() => 'CreatedPatTokenResponse(createdAt: $createdAt, expiresAt: $expiresAt, id: $id, kind: $kind, lastUsedAt: $lastUsedAt, name: $name, plaintextToken: $plaintextToken, quotaTier: $quotaTier, scopes: $scopes, tokenPrefix: $tokenPrefix)';
}

@immutable
class CreatedPublicApiKeyResponse {
  const CreatedPublicApiKeyResponse({
    this.allowedOrigins = const <String>[],
    required this.createdAt,
    required this.dailyQuota,
    this.expiresAt,
    required this.id,
    required this.keyPrefix,
    this.lastUsedAt,
    required this.name,
    required this.plaintextKey,
    required this.rateLimitRpm,
    required this.scopes,
    required this.status,
    required this.tier,
    this.webhookUrl,
  });

  factory CreatedPublicApiKeyResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return CreatedPublicApiKeyResponse(
      allowedOrigins: data['allowedOrigins'] == null ? const <String>[] : _asJsonList(data['allowedOrigins']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      createdAt: data['createdAt'] as String,
      dailyQuota: (data['dailyQuota'] as num).toInt(),
      expiresAt: data['expiresAt'] as String?,
      id: data['id'] as String,
      keyPrefix: data['keyPrefix'] as String,
      lastUsedAt: data['lastUsedAt'] as String?,
      name: data['name'] as String,
      plaintextKey: data['plaintextKey'] as String,
      rateLimitRpm: (data['rateLimitRpm'] as num).toInt(),
      scopes: _asJsonList(data['scopes']).map<PublicApiScope>((Object? item0) => PublicApiScope.fromJson(item0)).toList(growable: false),
      status: PublicApiKeyStatus.fromJson(data['status']),
      tier: PublicApiTier.fromJson(data['tier']),
      webhookUrl: data['webhookUrl'] as String?,
    );
  }

  final List<String> allowedOrigins;
  final String createdAt;
  final int dailyQuota;
  final String? expiresAt;
  final String id;
  final String keyPrefix;
  final String? lastUsedAt;
  final String name;
  final String plaintextKey;
  final int rateLimitRpm;
  final List<PublicApiScope> scopes;
  final PublicApiKeyStatus status;
  final PublicApiTier tier;
  final String? webhookUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'allowedOrigins': allowedOrigins,
    'createdAt': createdAt,
    'dailyQuota': dailyQuota,
    'expiresAt': expiresAt,
    'id': id,
    'keyPrefix': keyPrefix,
    'lastUsedAt': lastUsedAt,
    'name': name,
    'plaintextKey': plaintextKey,
    'rateLimitRpm': rateLimitRpm,
    'scopes': scopes.map<String>((PublicApiScope item0) => item0.toJson()).toList(growable: false),
    'status': status.toJson(),
    'tier': tier.toJson(),
    if (webhookUrl != null) 'webhookUrl': webhookUrl,
  };

  CreatedPublicApiKeyResponse copyWith({
    List<String>? allowedOrigins,
    String? createdAt,
    int? dailyQuota,
    Object? expiresAt = _unset,
    String? id,
    String? keyPrefix,
    Object? lastUsedAt = _unset,
    String? name,
    String? plaintextKey,
    int? rateLimitRpm,
    List<PublicApiScope>? scopes,
    PublicApiKeyStatus? status,
    PublicApiTier? tier,
    Object? webhookUrl = _unset,
  }) => CreatedPublicApiKeyResponse(
    allowedOrigins: allowedOrigins ?? this.allowedOrigins,
    createdAt: createdAt ?? this.createdAt,
    dailyQuota: dailyQuota ?? this.dailyQuota,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    id: id ?? this.id,
    keyPrefix: keyPrefix ?? this.keyPrefix,
    lastUsedAt: identical(lastUsedAt, _unset) ? this.lastUsedAt : lastUsedAt as String?,
    name: name ?? this.name,
    plaintextKey: plaintextKey ?? this.plaintextKey,
    rateLimitRpm: rateLimitRpm ?? this.rateLimitRpm,
    scopes: scopes ?? this.scopes,
    status: status ?? this.status,
    tier: tier ?? this.tier,
    webhookUrl: identical(webhookUrl, _unset) ? this.webhookUrl : webhookUrl as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is CreatedPublicApiKeyResponse &&
          _deepEquals.equals(other.allowedOrigins, allowedOrigins) &&
          other.createdAt == createdAt &&
          other.dailyQuota == dailyQuota &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.keyPrefix == keyPrefix &&
          other.lastUsedAt == lastUsedAt &&
          other.name == name &&
          other.plaintextKey == plaintextKey &&
          other.rateLimitRpm == rateLimitRpm &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.status == status &&
          other.tier == tier &&
          other.webhookUrl == webhookUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(allowedOrigins),
    createdAt,
    dailyQuota,
    expiresAt,
    id,
    keyPrefix,
    lastUsedAt,
    name,
    plaintextKey,
    rateLimitRpm,
    _deepEquals.hash(scopes),
    status,
    tier,
    webhookUrl,
  ]);

  @override
  String toString() => 'CreatedPublicApiKeyResponse(allowedOrigins: $allowedOrigins, createdAt: $createdAt, dailyQuota: $dailyQuota, expiresAt: $expiresAt, id: $id, keyPrefix: $keyPrefix, lastUsedAt: $lastUsedAt, name: $name, plaintextKey: $plaintextKey, rateLimitRpm: $rateLimitRpm, scopes: $scopes, status: $status, tier: $tier, webhookUrl: $webhookUrl)';
}

@immutable
class DealReviewDto {
  const DealReviewDto({
    this.comment,
    required this.conversationId,
    required this.createdAt,
    this.editCount = 0,
    this.editableUntil,
    this.editedAt,
    required this.id,
    this.isHidden = false,
    this.listingId,
    this.listingTitle,
    required this.rating,
    required this.revieweeId,
    this.reviewer,
    required this.reviewerId,
    this.tags = const <DealReviewTag>[],
    this.updatedAt,
  });

  factory DealReviewDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DealReviewDto(
      comment: data['comment'] as String?,
      conversationId: data['conversationId'] as String,
      createdAt: data['createdAt'] as String,
      editCount: (data['editCount'] as num?)?.toInt() ?? 0,
      editableUntil: data['editableUntil'] as String?,
      editedAt: data['editedAt'] as String?,
      id: data['id'] as String,
      isHidden: (data['isHidden'] as bool?) ?? false,
      listingId: data['listingId'] as String?,
      listingTitle: data['listingTitle'] as String?,
      rating: (data['rating'] as num).toInt(),
      revieweeId: data['revieweeId'] as String,
      reviewer: data['reviewer'] == null ? null : DealReviewerSummaryDto.fromJson(_asJsonMap(data['reviewer'])),
      reviewerId: data['reviewerId'] as String,
      tags: data['tags'] == null ? const <DealReviewTag>[] : _asJsonList(data['tags']).map<DealReviewTag>((Object? item0) => DealReviewTag.fromJson(item0)).toList(growable: false),
      updatedAt: data['updatedAt'] as String?,
    );
  }

  final String? comment;
  final String conversationId;
  final String createdAt;
  final int editCount;
  final String? editableUntil;
  final String? editedAt;
  final String id;
  final bool isHidden;
  final String? listingId;
  final String? listingTitle;
  final int rating;
  final String revieweeId;
  final DealReviewerSummaryDto? reviewer;
  final String reviewerId;
  final List<DealReviewTag> tags;
  final String? updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'comment': comment,
    'conversationId': conversationId,
    'createdAt': createdAt,
    'editCount': editCount,
    if (editableUntil != null) 'editableUntil': editableUntil,
    if (editedAt != null) 'editedAt': editedAt,
    'id': id,
    'isHidden': isHidden,
    if (listingId != null) 'listingId': listingId,
    if (listingTitle != null) 'listingTitle': listingTitle,
    'rating': rating,
    'revieweeId': revieweeId,
    if (reviewer != null) 'reviewer': reviewer!.toJson(),
    'reviewerId': reviewerId,
    'tags': tags.map<String>((DealReviewTag item0) => item0.toJson()).toList(growable: false),
    if (updatedAt != null) 'updatedAt': updatedAt,
  };

  DealReviewDto copyWith({
    Object? comment = _unset,
    String? conversationId,
    String? createdAt,
    int? editCount,
    Object? editableUntil = _unset,
    Object? editedAt = _unset,
    String? id,
    bool? isHidden,
    Object? listingId = _unset,
    Object? listingTitle = _unset,
    int? rating,
    String? revieweeId,
    Object? reviewer = _unset,
    String? reviewerId,
    List<DealReviewTag>? tags,
    Object? updatedAt = _unset,
  }) => DealReviewDto(
    comment: identical(comment, _unset) ? this.comment : comment as String?,
    conversationId: conversationId ?? this.conversationId,
    createdAt: createdAt ?? this.createdAt,
    editCount: editCount ?? this.editCount,
    editableUntil: identical(editableUntil, _unset) ? this.editableUntil : editableUntil as String?,
    editedAt: identical(editedAt, _unset) ? this.editedAt : editedAt as String?,
    id: id ?? this.id,
    isHidden: isHidden ?? this.isHidden,
    listingId: identical(listingId, _unset) ? this.listingId : listingId as String?,
    listingTitle: identical(listingTitle, _unset) ? this.listingTitle : listingTitle as String?,
    rating: rating ?? this.rating,
    revieweeId: revieweeId ?? this.revieweeId,
    reviewer: identical(reviewer, _unset) ? this.reviewer : reviewer as DealReviewerSummaryDto?,
    reviewerId: reviewerId ?? this.reviewerId,
    tags: tags ?? this.tags,
    updatedAt: identical(updatedAt, _unset) ? this.updatedAt : updatedAt as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DealReviewDto &&
          other.comment == comment &&
          other.conversationId == conversationId &&
          other.createdAt == createdAt &&
          other.editCount == editCount &&
          other.editableUntil == editableUntil &&
          other.editedAt == editedAt &&
          other.id == id &&
          other.isHidden == isHidden &&
          other.listingId == listingId &&
          other.listingTitle == listingTitle &&
          other.rating == rating &&
          other.revieweeId == revieweeId &&
          other.reviewer == reviewer &&
          other.reviewerId == reviewerId &&
          _deepEquals.equals(other.tags, tags) &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    comment,
    conversationId,
    createdAt,
    editCount,
    editableUntil,
    editedAt,
    id,
    isHidden,
    listingId,
    listingTitle,
    rating,
    revieweeId,
    reviewer,
    reviewerId,
    _deepEquals.hash(tags),
    updatedAt,
  ]);

  @override
  String toString() => 'DealReviewDto(comment: $comment, conversationId: $conversationId, createdAt: $createdAt, editCount: $editCount, editableUntil: $editableUntil, editedAt: $editedAt, id: $id, isHidden: $isHidden, listingId: $listingId, listingTitle: $listingTitle, rating: $rating, revieweeId: $revieweeId, reviewer: $reviewer, reviewerId: $reviewerId, tags: $tags, updatedAt: $updatedAt)';
}

@immutable
class DealReviewerSummaryDto {
  const DealReviewerSummaryDto({
    this.avatarUrl,
    required this.displayName,
    required this.id,
    this.verifications = const <VerificationType>[],
  });

  factory DealReviewerSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DealReviewerSummaryDto(
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      verifications: data['verifications'] == null ? const <VerificationType>[] : _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String displayName;
  final String id;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'displayName': displayName,
    'id': id,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  DealReviewerSummaryDto copyWith({
    Object? avatarUrl = _unset,
    String? displayName,
    String? id,
    List<VerificationType>? verifications,
  }) => DealReviewerSummaryDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DealReviewerSummaryDto &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.id == id &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    displayName,
    id,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'DealReviewerSummaryDto(avatarUrl: $avatarUrl, displayName: $displayName, id: $id, verifications: $verifications)';
}

@immutable
class DecideModerationAppealRequest {
  const DecideModerationAppealRequest({
    required this.decision,
    this.decisionNote,
    this.expectedVersion,
    required this.reasonCode,
  });

  factory DecideModerationAppealRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DecideModerationAppealRequest(
      decision: ModerationAppealDecision.fromJson(data['decision']),
      decisionNote: data['decisionNote'] as String?,
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      reasonCode: data['reasonCode'] as String,
    );
  }

  final ModerationAppealDecision decision;
  final String? decisionNote;
  final int? expectedVersion;
  final String reasonCode;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'decision': decision.toJson(),
    if (decisionNote != null) 'decisionNote': decisionNote,
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    'reasonCode': reasonCode,
  };

  DecideModerationAppealRequest copyWith({
    ModerationAppealDecision? decision,
    Object? decisionNote = _unset,
    Object? expectedVersion = _unset,
    String? reasonCode,
  }) => DecideModerationAppealRequest(
    decision: decision ?? this.decision,
    decisionNote: identical(decisionNote, _unset) ? this.decisionNote : decisionNote as String?,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    reasonCode: reasonCode ?? this.reasonCode,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DecideModerationAppealRequest &&
          other.decision == decision &&
          other.decisionNote == decisionNote &&
          other.expectedVersion == expectedVersion &&
          other.reasonCode == reasonCode);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    decision,
    decisionNote,
    expectedVersion,
    reasonCode,
  ]);

  @override
  String toString() => 'DecideModerationAppealRequest(decision: $decision, decisionNote: $decisionNote, expectedVersion: $expectedVersion, reasonCode: $reasonCode)';
}

@immutable
class DeclineOfferRequest {
  const DeclineOfferRequest({
    this.reason,
  });

  factory DeclineOfferRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DeclineOfferRequest(
      reason: data['reason'] as String?,
    );
  }

  final String? reason;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (reason != null) 'reason': reason,
  };

  DeclineOfferRequest copyWith({
    Object? reason = _unset,
  }) => DeclineOfferRequest(
    reason: identical(reason, _unset) ? this.reason : reason as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DeclineOfferRequest &&
          other.reason == reason);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    reason,
  ]);

  @override
  String toString() => 'DeclineOfferRequest(reason: $reason)';
}

@immutable
class DeleteDeviceResponse {
  const DeleteDeviceResponse({
    required this.deleted,
  });

  factory DeleteDeviceResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DeleteDeviceResponse(
      deleted: data['deleted'] as bool,
    );
  }

  final bool deleted;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'deleted': deleted,
  };

  DeleteDeviceResponse copyWith({
    bool? deleted,
  }) => DeleteDeviceResponse(
    deleted: deleted ?? this.deleted,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DeleteDeviceResponse &&
          other.deleted == deleted);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    deleted,
  ]);

  @override
  String toString() => 'DeleteDeviceResponse(deleted: $deleted)';
}

@immutable
class DeleteMeBody {
  const DeleteMeBody({
    required this.confirmText,
    this.reason,
  });

  factory DeleteMeBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DeleteMeBody(
      confirmText: DeleteMeBodyConfirmText.fromJson(data['confirmText']),
      reason: data['reason'] as String?,
    );
  }

  final DeleteMeBodyConfirmText confirmText;
  final String? reason;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'confirmText': confirmText.toJson(),
    if (reason != null) 'reason': reason,
  };

  DeleteMeBody copyWith({
    DeleteMeBodyConfirmText? confirmText,
    Object? reason = _unset,
  }) => DeleteMeBody(
    confirmText: confirmText ?? this.confirmText,
    reason: identical(reason, _unset) ? this.reason : reason as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DeleteMeBody &&
          other.confirmText == confirmText &&
          other.reason == reason);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    confirmText,
    reason,
  ]);

  @override
  String toString() => 'DeleteMeBody(confirmText: $confirmText, reason: $reason)';
}

@immutable
class DeleteMeResponse {
  const DeleteMeResponse({
    required this.scheduledPurgeAt,
    required this.status,
  });

  factory DeleteMeResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DeleteMeResponse(
      scheduledPurgeAt: data['scheduledPurgeAt'] as String,
      status: UserStatus.fromJson(data['status']),
    );
  }

  final String scheduledPurgeAt;
  final UserStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'scheduledPurgeAt': scheduledPurgeAt,
    'status': status.toJson(),
  };

  DeleteMeResponse copyWith({
    String? scheduledPurgeAt,
    UserStatus? status,
  }) => DeleteMeResponse(
    scheduledPurgeAt: scheduledPurgeAt ?? this.scheduledPurgeAt,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DeleteMeResponse &&
          other.scheduledPurgeAt == scheduledPurgeAt &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    scheduledPurgeAt,
    status,
  ]);

  @override
  String toString() => 'DeleteMeResponse(scheduledPurgeAt: $scheduledPurgeAt, status: $status)';
}

@immutable
class DeleteMediaResponse {
  const DeleteMediaResponse({
    required this.deleted,
  });

  factory DeleteMediaResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DeleteMediaResponse(
      deleted: data['deleted'] as bool,
    );
  }

  final bool deleted;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'deleted': deleted,
  };

  DeleteMediaResponse copyWith({
    bool? deleted,
  }) => DeleteMediaResponse(
    deleted: deleted ?? this.deleted,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DeleteMediaResponse &&
          other.deleted == deleted);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    deleted,
  ]);

  @override
  String toString() => 'DeleteMediaResponse(deleted: $deleted)';
}

@immutable
class DeleteSavedSearchResponse {
  const DeleteSavedSearchResponse({
    required this.deleted,
  });

  factory DeleteSavedSearchResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DeleteSavedSearchResponse(
      deleted: data['deleted'] as bool,
    );
  }

  final bool deleted;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'deleted': deleted,
  };

  DeleteSavedSearchResponse copyWith({
    bool? deleted,
  }) => DeleteSavedSearchResponse(
    deleted: deleted ?? this.deleted,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DeleteSavedSearchResponse &&
          other.deleted == deleted);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    deleted,
  ]);

  @override
  String toString() => 'DeleteSavedSearchResponse(deleted: $deleted)';
}

@immutable
class DisconnectMcpClientResponse {
  const DisconnectMcpClientResponse({
    required this.clientId,
    required this.disconnected,
    required this.revokedAccessTokens,
    required this.revokedRefreshTokens,
  });

  factory DisconnectMcpClientResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return DisconnectMcpClientResponse(
      clientId: data['clientId'] as String,
      disconnected: data['disconnected'] as bool,
      revokedAccessTokens: (data['revokedAccessTokens'] as num).toInt(),
      revokedRefreshTokens: (data['revokedRefreshTokens'] as num).toInt(),
    );
  }

  final String clientId;
  final bool disconnected;
  final int revokedAccessTokens;
  final int revokedRefreshTokens;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clientId': clientId,
    'disconnected': disconnected,
    'revokedAccessTokens': revokedAccessTokens,
    'revokedRefreshTokens': revokedRefreshTokens,
  };

  DisconnectMcpClientResponse copyWith({
    String? clientId,
    bool? disconnected,
    int? revokedAccessTokens,
    int? revokedRefreshTokens,
  }) => DisconnectMcpClientResponse(
    clientId: clientId ?? this.clientId,
    disconnected: disconnected ?? this.disconnected,
    revokedAccessTokens: revokedAccessTokens ?? this.revokedAccessTokens,
    revokedRefreshTokens: revokedRefreshTokens ?? this.revokedRefreshTokens,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is DisconnectMcpClientResponse &&
          other.clientId == clientId &&
          other.disconnected == disconnected &&
          other.revokedAccessTokens == revokedAccessTokens &&
          other.revokedRefreshTokens == revokedRefreshTokens);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    disconnected,
    revokedAccessTokens,
    revokedRefreshTokens,
  ]);

  @override
  String toString() => 'DisconnectMcpClientResponse(clientId: $clientId, disconnected: $disconnected, revokedAccessTokens: $revokedAccessTokens, revokedRefreshTokens: $revokedRefreshTokens)';
}

@immutable
class EmailVerificationRequestBody {
  const EmailVerificationRequestBody({
    required this.email,
  });

  factory EmailVerificationRequestBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return EmailVerificationRequestBody(
      email: data['email'] as String,
    );
  }

  final String email;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'email': email,
  };

  EmailVerificationRequestBody copyWith({
    String? email,
  }) => EmailVerificationRequestBody(
    email: email ?? this.email,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is EmailVerificationRequestBody &&
          other.email == email);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    email,
  ]);

  @override
  String toString() => 'EmailVerificationRequestBody(email: $email)';
}

@immutable
class EmailVerificationRequestResponse {
  const EmailVerificationRequestResponse({
    required this.challengeId,
    required this.expiresAt,
    required this.maskedEmail,
    this.resendAfterSec = 60,
  });

  factory EmailVerificationRequestResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return EmailVerificationRequestResponse(
      challengeId: data['challengeId'] as String,
      expiresAt: data['expiresAt'] as String,
      maskedEmail: data['maskedEmail'] as String,
      resendAfterSec: (data['resendAfterSec'] as num?)?.toInt() ?? 60,
    );
  }

  final String challengeId;
  final String expiresAt;
  final String maskedEmail;
  final int resendAfterSec;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'challengeId': challengeId,
    'expiresAt': expiresAt,
    'maskedEmail': maskedEmail,
    'resendAfterSec': resendAfterSec,
  };

  EmailVerificationRequestResponse copyWith({
    String? challengeId,
    String? expiresAt,
    String? maskedEmail,
    int? resendAfterSec,
  }) => EmailVerificationRequestResponse(
    challengeId: challengeId ?? this.challengeId,
    expiresAt: expiresAt ?? this.expiresAt,
    maskedEmail: maskedEmail ?? this.maskedEmail,
    resendAfterSec: resendAfterSec ?? this.resendAfterSec,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is EmailVerificationRequestResponse &&
          other.challengeId == challengeId &&
          other.expiresAt == expiresAt &&
          other.maskedEmail == maskedEmail &&
          other.resendAfterSec == resendAfterSec);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    challengeId,
    expiresAt,
    maskedEmail,
    resendAfterSec,
  ]);

  @override
  String toString() => 'EmailVerificationRequestResponse(challengeId: $challengeId, expiresAt: $expiresAt, maskedEmail: $maskedEmail, resendAfterSec: $resendAfterSec)';
}

@immutable
class EmailVerificationVerifyBody {
  const EmailVerificationVerifyBody({
    required this.challengeId,
    required this.code,
  });

  factory EmailVerificationVerifyBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return EmailVerificationVerifyBody(
      challengeId: data['challengeId'] as String,
      code: data['code'] as String,
    );
  }

  final String challengeId;
  final String code;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'challengeId': challengeId,
    'code': code,
  };

  EmailVerificationVerifyBody copyWith({
    String? challengeId,
    String? code,
  }) => EmailVerificationVerifyBody(
    challengeId: challengeId ?? this.challengeId,
    code: code ?? this.code,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is EmailVerificationVerifyBody &&
          other.challengeId == challengeId &&
          other.code == code);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    challengeId,
    code,
  ]);

  @override
  String toString() => 'EmailVerificationVerifyBody(challengeId: $challengeId, code: $code)';
}

@immutable
class FairPriceBand {
  const FairPriceBand({
    this.bandMaxInr,
    this.bandMinInr,
    required this.comparableCount,
    this.deltaPct,
    required this.explanation,
    this.medianInr,
    required this.radiusKm,
    required this.verdict,
    required this.windowDays,
  });

  factory FairPriceBand.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return FairPriceBand(
      bandMaxInr: (data['bandMaxInr'] as num?)?.toInt(),
      bandMinInr: (data['bandMinInr'] as num?)?.toInt(),
      comparableCount: (data['comparableCount'] as num).toInt(),
      deltaPct: (data['deltaPct'] as num?)?.toDouble(),
      explanation: data['explanation'] as String,
      medianInr: (data['medianInr'] as num?)?.toInt(),
      radiusKm: (data['radiusKm'] as num).toDouble(),
      verdict: PriceVerdict.fromJson(data['verdict']),
      windowDays: (data['windowDays'] as num).toInt(),
    );
  }

  final int? bandMaxInr;
  final int? bandMinInr;
  final int comparableCount;
  final double? deltaPct;
  final String explanation;
  final int? medianInr;
  final double radiusKm;
  final PriceVerdict verdict;
  final int windowDays;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'bandMaxInr': bandMaxInr,
    'bandMinInr': bandMinInr,
    'comparableCount': comparableCount,
    'deltaPct': deltaPct,
    'explanation': explanation,
    'medianInr': medianInr,
    'radiusKm': radiusKm,
    'verdict': verdict.toJson(),
    'windowDays': windowDays,
  };

  FairPriceBand copyWith({
    Object? bandMaxInr = _unset,
    Object? bandMinInr = _unset,
    int? comparableCount,
    Object? deltaPct = _unset,
    String? explanation,
    Object? medianInr = _unset,
    double? radiusKm,
    PriceVerdict? verdict,
    int? windowDays,
  }) => FairPriceBand(
    bandMaxInr: identical(bandMaxInr, _unset) ? this.bandMaxInr : bandMaxInr as int?,
    bandMinInr: identical(bandMinInr, _unset) ? this.bandMinInr : bandMinInr as int?,
    comparableCount: comparableCount ?? this.comparableCount,
    deltaPct: identical(deltaPct, _unset) ? this.deltaPct : deltaPct as double?,
    explanation: explanation ?? this.explanation,
    medianInr: identical(medianInr, _unset) ? this.medianInr : medianInr as int?,
    radiusKm: radiusKm ?? this.radiusKm,
    verdict: verdict ?? this.verdict,
    windowDays: windowDays ?? this.windowDays,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is FairPriceBand &&
          other.bandMaxInr == bandMaxInr &&
          other.bandMinInr == bandMinInr &&
          other.comparableCount == comparableCount &&
          other.deltaPct == deltaPct &&
          other.explanation == explanation &&
          other.medianInr == medianInr &&
          other.radiusKm == radiusKm &&
          other.verdict == verdict &&
          other.windowDays == windowDays);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    bandMaxInr,
    bandMinInr,
    comparableCount,
    deltaPct,
    explanation,
    medianInr,
    radiusKm,
    verdict,
    windowDays,
  ]);

  @override
  String toString() => 'FairPriceBand(bandMaxInr: $bandMaxInr, bandMinInr: $bandMinInr, comparableCount: $comparableCount, deltaPct: $deltaPct, explanation: $explanation, medianInr: $medianInr, radiusKm: $radiusKm, verdict: $verdict, windowDays: $windowDays)';
}

@immutable
class FeedRailDto {
  const FeedRailDto({
    required this.items,
    required this.key,
    required this.title,
    this.titles,
  });

  factory FeedRailDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return FeedRailDto(
      items: _asJsonList(data['items']).map<ListingCardDto>((Object? item0) => ListingCardDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      key: data['key'] as String,
      title: data['title'] as String,
      titles: data['titles'] == null ? null : LocalizedText.fromJson(_asJsonMap(data['titles'])),
    );
  }

  final List<ListingCardDto> items;
  final String key;
  final String title;
  final LocalizedText? titles;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((ListingCardDto item0) => item0.toJson()).toList(growable: false),
    'key': key,
    'title': title,
    if (titles != null) 'titles': titles!.toJson(),
  };

  FeedRailDto copyWith({
    List<ListingCardDto>? items,
    String? key,
    String? title,
    Object? titles = _unset,
  }) => FeedRailDto(
    items: items ?? this.items,
    key: key ?? this.key,
    title: title ?? this.title,
    titles: identical(titles, _unset) ? this.titles : titles as LocalizedText?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is FeedRailDto &&
          _deepEquals.equals(other.items, items) &&
          other.key == key &&
          other.title == title &&
          other.titles == titles);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    key,
    title,
    titles,
  ]);

  @override
  String toString() => 'FeedRailDto(items: $items, key: $key, title: $title, titles: $titles)';
}

@immutable
class FeedResponse {
  const FeedResponse({
    required this.rails,
  });

  factory FeedResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return FeedResponse(
      rails: _asJsonList(data['rails']).map<FeedRailDto>((Object? item0) => FeedRailDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<FeedRailDto> rails;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'rails': rails.map<Map<String, dynamic>>((FeedRailDto item0) => item0.toJson()).toList(growable: false),
  };

  FeedResponse copyWith({
    List<FeedRailDto>? rails,
  }) => FeedResponse(
    rails: rails ?? this.rails,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is FeedResponse &&
          _deepEquals.equals(other.rails, rails));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(rails),
  ]);

  @override
  String toString() => 'FeedResponse(rails: $rails)';
}

@immutable
class GeoBoundsDto {
  const GeoBoundsDto({
    required this.maxLat,
    required this.maxLng,
    required this.minLat,
    required this.minLng,
  });

  factory GeoBoundsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GeoBoundsDto(
      maxLat: (data['maxLat'] as num).toDouble(),
      maxLng: (data['maxLng'] as num).toDouble(),
      minLat: (data['minLat'] as num).toDouble(),
      minLng: (data['minLng'] as num).toDouble(),
    );
  }

  final double maxLat;
  final double maxLng;
  final double minLat;
  final double minLng;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'maxLat': maxLat,
    'maxLng': maxLng,
    'minLat': minLat,
    'minLng': minLng,
  };

  GeoBoundsDto copyWith({
    double? maxLat,
    double? maxLng,
    double? minLat,
    double? minLng,
  }) => GeoBoundsDto(
    maxLat: maxLat ?? this.maxLat,
    maxLng: maxLng ?? this.maxLng,
    minLat: minLat ?? this.minLat,
    minLng: minLng ?? this.minLng,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GeoBoundsDto &&
          other.maxLat == maxLat &&
          other.maxLng == maxLng &&
          other.minLat == minLat &&
          other.minLng == minLng);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    maxLat,
    maxLng,
    minLat,
    minLng,
  ]);

  @override
  String toString() => 'GeoBoundsDto(maxLat: $maxLat, maxLng: $maxLng, minLat: $minLat, minLng: $minLng)';
}

@immutable
class GeoPoint {
  const GeoPoint({
    required this.lat,
    required this.lng,
  });

  factory GeoPoint.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GeoPoint(
      lat: (data['lat'] as num).toDouble(),
      lng: (data['lng'] as num).toDouble(),
    );
  }

  final double lat;
  final double lng;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'lat': lat,
    'lng': lng,
  };

  GeoPoint copyWith({
    double? lat,
    double? lng,
  }) => GeoPoint(
    lat: lat ?? this.lat,
    lng: lng ?? this.lng,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GeoPoint &&
          other.lat == lat &&
          other.lng == lng);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    lat,
    lng,
  ]);

  @override
  String toString() => 'GeoPoint(lat: $lat, lng: $lng)';
}

@immutable
class GeoPolygon {
  const GeoPolygon({
    required this.coordinates,
    required this.type,
  });

  factory GeoPolygon.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GeoPolygon(
      coordinates: _asJsonList(data['coordinates']).map<List<List<double>>>((Object? item0) => _asJsonList(item0).map<List<double>>((Object? item1) => _asJsonList(item1).map<double>((Object? item2) => (item2 as num).toDouble()).toList(growable: false)).toList(growable: false)).toList(growable: false),
      type: GeoPolygonType.fromJson(data['type']),
    );
  }

  final List<List<List<double>>> coordinates;
  final GeoPolygonType type;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'coordinates': coordinates,
    'type': type.toJson(),
  };

  GeoPolygon copyWith({
    List<List<List<double>>>? coordinates,
    GeoPolygonType? type,
  }) => GeoPolygon(
    coordinates: coordinates ?? this.coordinates,
    type: type ?? this.type,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GeoPolygon &&
          _deepEquals.equals(other.coordinates, coordinates) &&
          other.type == type);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(coordinates),
    type,
  ]);

  @override
  String toString() => 'GeoPolygon(coordinates: $coordinates, type: $type)';
}

@immutable
class GoogleAuthBody {
  const GoogleAuthBody({
    this.deviceName,
    required this.idToken,
    this.referralCode,
  });

  factory GoogleAuthBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GoogleAuthBody(
      deviceName: data['deviceName'] as String?,
      idToken: data['idToken'] as String,
      referralCode: data['referralCode'] as String?,
    );
  }

  final String? deviceName;
  final String idToken;
  final String? referralCode;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (deviceName != null) 'deviceName': deviceName,
    'idToken': idToken,
    if (referralCode != null) 'referralCode': referralCode,
  };

  GoogleAuthBody copyWith({
    Object? deviceName = _unset,
    String? idToken,
    Object? referralCode = _unset,
  }) => GoogleAuthBody(
    deviceName: identical(deviceName, _unset) ? this.deviceName : deviceName as String?,
    idToken: idToken ?? this.idToken,
    referralCode: identical(referralCode, _unset) ? this.referralCode : referralCode as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GoogleAuthBody &&
          other.deviceName == deviceName &&
          other.idToken == idToken &&
          other.referralCode == referralCode);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    deviceName,
    idToken,
    referralCode,
  ]);

  @override
  String toString() => 'GoogleAuthBody(deviceName: $deviceName, idToken: $idToken, referralCode: $referralCode)';
}

@immutable
class GovtIdVerificationInitRequest {
  const GovtIdVerificationInitRequest({
    this.consentGranted = true,
    required this.documentType,
    required this.redirectReturnUrl,
  });

  factory GovtIdVerificationInitRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GovtIdVerificationInitRequest(
      consentGranted: (data['consentGranted'] as bool?) ?? true,
      documentType: GovtIdDocumentType.fromJson(data['documentType']),
      redirectReturnUrl: data['redirectReturnUrl'] as String,
    );
  }

  final bool consentGranted;
  final GovtIdDocumentType documentType;
  final String redirectReturnUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'consentGranted': consentGranted,
    'documentType': documentType.toJson(),
    'redirectReturnUrl': redirectReturnUrl,
  };

  GovtIdVerificationInitRequest copyWith({
    bool? consentGranted,
    GovtIdDocumentType? documentType,
    String? redirectReturnUrl,
  }) => GovtIdVerificationInitRequest(
    consentGranted: consentGranted ?? this.consentGranted,
    documentType: documentType ?? this.documentType,
    redirectReturnUrl: redirectReturnUrl ?? this.redirectReturnUrl,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GovtIdVerificationInitRequest &&
          other.consentGranted == consentGranted &&
          other.documentType == documentType &&
          other.redirectReturnUrl == redirectReturnUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    consentGranted,
    documentType,
    redirectReturnUrl,
  ]);

  @override
  String toString() => 'GovtIdVerificationInitRequest(consentGranted: $consentGranted, documentType: $documentType, redirectReturnUrl: $redirectReturnUrl)';
}

@immutable
class GovtIdVerificationStatusDto {
  const GovtIdVerificationStatusDto({
    this.documentType,
    this.expiresAt,
    this.maskedTarget,
    required this.providerRef,
    this.providerSessionUrl,
    this.rejectedReason,
    required this.status,
    this.type = GovtIdVerificationStatusDtoType.govtId,
    required this.verificationId,
    this.verifiedAt,
  });

  factory GovtIdVerificationStatusDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GovtIdVerificationStatusDto(
      documentType: data['documentType'] == null ? null : GovtIdDocumentType.fromJson(data['documentType']),
      expiresAt: data['expiresAt'] as String?,
      maskedTarget: data['maskedTarget'] as String?,
      providerRef: data['providerRef'] as String,
      providerSessionUrl: data['providerSessionUrl'] as String?,
      rejectedReason: data['rejectedReason'] as String?,
      status: VerificationStatus.fromJson(data['status']),
      type: data['type'] == null ? GovtIdVerificationStatusDtoType.govtId : GovtIdVerificationStatusDtoType.fromJson(data['type']),
      verificationId: data['verificationId'] as String,
      verifiedAt: data['verifiedAt'] as String?,
    );
  }

  final GovtIdDocumentType? documentType;
  final String? expiresAt;
  final String? maskedTarget;
  final String providerRef;
  final String? providerSessionUrl;
  final String? rejectedReason;
  final VerificationStatus status;
  final GovtIdVerificationStatusDtoType type;
  final String verificationId;
  final String? verifiedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (documentType != null) 'documentType': documentType!.toJson(),
    if (expiresAt != null) 'expiresAt': expiresAt,
    'maskedTarget': maskedTarget,
    'providerRef': providerRef,
    if (providerSessionUrl != null) 'providerSessionUrl': providerSessionUrl,
    if (rejectedReason != null) 'rejectedReason': rejectedReason,
    'status': status.toJson(),
    'type': type.toJson(),
    'verificationId': verificationId,
    'verifiedAt': verifiedAt,
  };

  GovtIdVerificationStatusDto copyWith({
    Object? documentType = _unset,
    Object? expiresAt = _unset,
    Object? maskedTarget = _unset,
    String? providerRef,
    Object? providerSessionUrl = _unset,
    Object? rejectedReason = _unset,
    VerificationStatus? status,
    GovtIdVerificationStatusDtoType? type,
    String? verificationId,
    Object? verifiedAt = _unset,
  }) => GovtIdVerificationStatusDto(
    documentType: identical(documentType, _unset) ? this.documentType : documentType as GovtIdDocumentType?,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    maskedTarget: identical(maskedTarget, _unset) ? this.maskedTarget : maskedTarget as String?,
    providerRef: providerRef ?? this.providerRef,
    providerSessionUrl: identical(providerSessionUrl, _unset) ? this.providerSessionUrl : providerSessionUrl as String?,
    rejectedReason: identical(rejectedReason, _unset) ? this.rejectedReason : rejectedReason as String?,
    status: status ?? this.status,
    type: type ?? this.type,
    verificationId: verificationId ?? this.verificationId,
    verifiedAt: identical(verifiedAt, _unset) ? this.verifiedAt : verifiedAt as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GovtIdVerificationStatusDto &&
          other.documentType == documentType &&
          other.expiresAt == expiresAt &&
          other.maskedTarget == maskedTarget &&
          other.providerRef == providerRef &&
          other.providerSessionUrl == providerSessionUrl &&
          other.rejectedReason == rejectedReason &&
          other.status == status &&
          other.type == type &&
          other.verificationId == verificationId &&
          other.verifiedAt == verifiedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    documentType,
    expiresAt,
    maskedTarget,
    providerRef,
    providerSessionUrl,
    rejectedReason,
    status,
    type,
    verificationId,
    verifiedAt,
  ]);

  @override
  String toString() => 'GovtIdVerificationStatusDto(documentType: $documentType, expiresAt: $expiresAt, maskedTarget: $maskedTarget, providerRef: $providerRef, providerSessionUrl: $providerSessionUrl, rejectedReason: $rejectedReason, status: $status, type: $type, verificationId: $verificationId, verifiedAt: $verifiedAt)';
}

@immutable
class GrievanceOfficerDto {
  const GrievanceOfficerDto({
    required this.acknowledgementHours,
    required this.address,
    required this.designation,
    required this.email,
    required this.grievanceEndpoint,
    required this.name,
    required this.resolutionDays,
  });

  factory GrievanceOfficerDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GrievanceOfficerDto(
      acknowledgementHours: (data['acknowledgementHours'] as num).toInt(),
      address: LocalizedText.fromJson(_asJsonMap(data['address'])),
      designation: LocalizedText.fromJson(_asJsonMap(data['designation'])),
      email: data['email'] as String,
      grievanceEndpoint: data['grievanceEndpoint'] as String,
      name: data['name'] as String,
      resolutionDays: (data['resolutionDays'] as num).toInt(),
    );
  }

  final int acknowledgementHours;
  final LocalizedText address;
  final LocalizedText designation;
  final String email;
  final String grievanceEndpoint;
  final String name;
  final int resolutionDays;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'acknowledgementHours': acknowledgementHours,
    'address': address.toJson(),
    'designation': designation.toJson(),
    'email': email,
    'grievanceEndpoint': grievanceEndpoint,
    'name': name,
    'resolutionDays': resolutionDays,
  };

  GrievanceOfficerDto copyWith({
    int? acknowledgementHours,
    LocalizedText? address,
    LocalizedText? designation,
    String? email,
    String? grievanceEndpoint,
    String? name,
    int? resolutionDays,
  }) => GrievanceOfficerDto(
    acknowledgementHours: acknowledgementHours ?? this.acknowledgementHours,
    address: address ?? this.address,
    designation: designation ?? this.designation,
    email: email ?? this.email,
    grievanceEndpoint: grievanceEndpoint ?? this.grievanceEndpoint,
    name: name ?? this.name,
    resolutionDays: resolutionDays ?? this.resolutionDays,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GrievanceOfficerDto &&
          other.acknowledgementHours == acknowledgementHours &&
          other.address == address &&
          other.designation == designation &&
          other.email == email &&
          other.grievanceEndpoint == grievanceEndpoint &&
          other.name == name &&
          other.resolutionDays == resolutionDays);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    acknowledgementHours,
    address,
    designation,
    email,
    grievanceEndpoint,
    name,
    resolutionDays,
  ]);

  @override
  String toString() => 'GrievanceOfficerDto(acknowledgementHours: $acknowledgementHours, address: $address, designation: $designation, email: $email, grievanceEndpoint: $grievanceEndpoint, name: $name, resolutionDays: $resolutionDays)';
}

@immutable
class GrievanceTicketDto {
  const GrievanceTicketDto({
    this.acknowledgedAt,
    required this.category,
    required this.createdAt,
    this.description,
    required this.id,
    required this.isStatutory,
    this.resolutionNotes,
    this.resolvedAt,
    required this.slaDueAt,
    required this.status,
    required this.subject,
    this.targetListingId,
    required this.ticketCode,
  });

  factory GrievanceTicketDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GrievanceTicketDto(
      acknowledgedAt: data['acknowledgedAt'] as String?,
      category: GrievanceCategory.fromJson(data['category']),
      createdAt: data['createdAt'] as String,
      description: data['description'] as String?,
      id: data['id'] as String,
      isStatutory: data['isStatutory'] as bool,
      resolutionNotes: data['resolutionNotes'] as String?,
      resolvedAt: data['resolvedAt'] as String?,
      slaDueAt: data['slaDueAt'] as String,
      status: GrievanceStatus.fromJson(data['status']),
      subject: data['subject'] as String,
      targetListingId: data['targetListingId'] as String?,
      ticketCode: data['ticketCode'] as String,
    );
  }

  final String? acknowledgedAt;
  final GrievanceCategory category;
  final String createdAt;
  final String? description;
  final String id;
  final bool isStatutory;
  final String? resolutionNotes;
  final String? resolvedAt;
  final String slaDueAt;
  final GrievanceStatus status;
  final String subject;
  final String? targetListingId;
  final String ticketCode;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'acknowledgedAt': acknowledgedAt,
    'category': category.toJson(),
    'createdAt': createdAt,
    if (description != null) 'description': description,
    'id': id,
    'isStatutory': isStatutory,
    if (resolutionNotes != null) 'resolutionNotes': resolutionNotes,
    'resolvedAt': resolvedAt,
    'slaDueAt': slaDueAt,
    'status': status.toJson(),
    'subject': subject,
    if (targetListingId != null) 'targetListingId': targetListingId,
    'ticketCode': ticketCode,
  };

  GrievanceTicketDto copyWith({
    Object? acknowledgedAt = _unset,
    GrievanceCategory? category,
    String? createdAt,
    Object? description = _unset,
    String? id,
    bool? isStatutory,
    Object? resolutionNotes = _unset,
    Object? resolvedAt = _unset,
    String? slaDueAt,
    GrievanceStatus? status,
    String? subject,
    Object? targetListingId = _unset,
    String? ticketCode,
  }) => GrievanceTicketDto(
    acknowledgedAt: identical(acknowledgedAt, _unset) ? this.acknowledgedAt : acknowledgedAt as String?,
    category: category ?? this.category,
    createdAt: createdAt ?? this.createdAt,
    description: identical(description, _unset) ? this.description : description as String?,
    id: id ?? this.id,
    isStatutory: isStatutory ?? this.isStatutory,
    resolutionNotes: identical(resolutionNotes, _unset) ? this.resolutionNotes : resolutionNotes as String?,
    resolvedAt: identical(resolvedAt, _unset) ? this.resolvedAt : resolvedAt as String?,
    slaDueAt: slaDueAt ?? this.slaDueAt,
    status: status ?? this.status,
    subject: subject ?? this.subject,
    targetListingId: identical(targetListingId, _unset) ? this.targetListingId : targetListingId as String?,
    ticketCode: ticketCode ?? this.ticketCode,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GrievanceTicketDto &&
          other.acknowledgedAt == acknowledgedAt &&
          other.category == category &&
          other.createdAt == createdAt &&
          other.description == description &&
          other.id == id &&
          other.isStatutory == isStatutory &&
          other.resolutionNotes == resolutionNotes &&
          other.resolvedAt == resolvedAt &&
          other.slaDueAt == slaDueAt &&
          other.status == status &&
          other.subject == subject &&
          other.targetListingId == targetListingId &&
          other.ticketCode == ticketCode);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    acknowledgedAt,
    category,
    createdAt,
    description,
    id,
    isStatutory,
    resolutionNotes,
    resolvedAt,
    slaDueAt,
    status,
    subject,
    targetListingId,
    ticketCode,
  ]);

  @override
  String toString() => 'GrievanceTicketDto(acknowledgedAt: $acknowledgedAt, category: $category, createdAt: $createdAt, description: $description, id: $id, isStatutory: $isStatutory, resolutionNotes: $resolutionNotes, resolvedAt: $resolvedAt, slaDueAt: $slaDueAt, status: $status, subject: $subject, targetListingId: $targetListingId, ticketCode: $ticketCode)';
}

@immutable
class HealthStatusDto {
  const HealthStatusDto({
    required this.service,
    required this.status,
    required this.timestamp,
    required this.uptimeSec,
    required this.version,
  });

  factory HealthStatusDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return HealthStatusDto(
      service: data['service'] as String,
      status: HealthStatusValue.fromJson(data['status']),
      timestamp: data['timestamp'] as String,
      uptimeSec: (data['uptimeSec'] as num).toDouble(),
      version: data['version'] as String,
    );
  }

  final String service;
  final HealthStatusValue status;
  final String timestamp;
  final double uptimeSec;
  final String version;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'service': service,
    'status': status.toJson(),
    'timestamp': timestamp,
    'uptimeSec': uptimeSec,
    'version': version,
  };

  HealthStatusDto copyWith({
    String? service,
    HealthStatusValue? status,
    String? timestamp,
    double? uptimeSec,
    String? version,
  }) => HealthStatusDto(
    service: service ?? this.service,
    status: status ?? this.status,
    timestamp: timestamp ?? this.timestamp,
    uptimeSec: uptimeSec ?? this.uptimeSec,
    version: version ?? this.version,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is HealthStatusDto &&
          other.service == service &&
          other.status == status &&
          other.timestamp == timestamp &&
          other.uptimeSec == uptimeSec &&
          other.version == version);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    service,
    status,
    timestamp,
    uptimeSec,
    version,
  ]);

  @override
  String toString() => 'HealthStatusDto(service: $service, status: $status, timestamp: $timestamp, uptimeSec: $uptimeSec, version: $version)';
}

@immutable
class HeatmapCellDto {
  const HeatmapCellDto({
    required this.cellId,
    required this.center,
    this.medianInr,
    required this.metric,
    required this.sampleCount,
    required this.suppressed,
    this.value,
  });

  factory HeatmapCellDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return HeatmapCellDto(
      cellId: data['cellId'] as String,
      center: GeoPoint.fromJson(_asJsonMap(data['center'])),
      medianInr: (data['medianInr'] as num?)?.toInt(),
      metric: HeatmapMetric.fromJson(data['metric']),
      sampleCount: (data['sampleCount'] as num).toInt(),
      suppressed: data['suppressed'] as bool,
      value: (data['value'] as num?)?.toDouble(),
    );
  }

  final String cellId;
  final GeoPoint center;
  final int? medianInr;
  final HeatmapMetric metric;
  final int sampleCount;
  final bool suppressed;
  final double? value;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'cellId': cellId,
    'center': center.toJson(),
    'medianInr': medianInr,
    'metric': metric.toJson(),
    'sampleCount': sampleCount,
    'suppressed': suppressed,
    'value': value,
  };

  HeatmapCellDto copyWith({
    String? cellId,
    GeoPoint? center,
    Object? medianInr = _unset,
    HeatmapMetric? metric,
    int? sampleCount,
    bool? suppressed,
    Object? value = _unset,
  }) => HeatmapCellDto(
    cellId: cellId ?? this.cellId,
    center: center ?? this.center,
    medianInr: identical(medianInr, _unset) ? this.medianInr : medianInr as int?,
    metric: metric ?? this.metric,
    sampleCount: sampleCount ?? this.sampleCount,
    suppressed: suppressed ?? this.suppressed,
    value: identical(value, _unset) ? this.value : value as double?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is HeatmapCellDto &&
          other.cellId == cellId &&
          other.center == center &&
          other.medianInr == medianInr &&
          other.metric == metric &&
          other.sampleCount == sampleCount &&
          other.suppressed == suppressed &&
          other.value == value);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    cellId,
    center,
    medianInr,
    metric,
    sampleCount,
    suppressed,
    value,
  ]);

  @override
  String toString() => 'HeatmapCellDto(cellId: $cellId, center: $center, medianInr: $medianInr, metric: $metric, sampleCount: $sampleCount, suppressed: $suppressed, value: $value)';
}

@immutable
class HeatmapResponse {
  const HeatmapResponse({
    required this.cells,
    required this.generatedAt,
    this.kThreshold = 5,
    required this.metric,
    required this.resolution,
    required this.suppressedCellCount,
  });

  factory HeatmapResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return HeatmapResponse(
      cells: _asJsonList(data['cells']).map<HeatmapCellDto>((Object? item0) => HeatmapCellDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      generatedAt: data['generatedAt'] as String,
      kThreshold: (data['kThreshold'] as num?)?.toInt() ?? 5,
      metric: HeatmapMetric.fromJson(data['metric']),
      resolution: (data['resolution'] as num).toInt(),
      suppressedCellCount: (data['suppressedCellCount'] as num).toInt(),
    );
  }

  final List<HeatmapCellDto> cells;
  final String generatedAt;
  final int kThreshold;
  final HeatmapMetric metric;
  final int resolution;
  final int suppressedCellCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'cells': cells.map<Map<String, dynamic>>((HeatmapCellDto item0) => item0.toJson()).toList(growable: false),
    'generatedAt': generatedAt,
    'kThreshold': kThreshold,
    'metric': metric.toJson(),
    'resolution': resolution,
    'suppressedCellCount': suppressedCellCount,
  };

  HeatmapResponse copyWith({
    List<HeatmapCellDto>? cells,
    String? generatedAt,
    int? kThreshold,
    HeatmapMetric? metric,
    int? resolution,
    int? suppressedCellCount,
  }) => HeatmapResponse(
    cells: cells ?? this.cells,
    generatedAt: generatedAt ?? this.generatedAt,
    kThreshold: kThreshold ?? this.kThreshold,
    metric: metric ?? this.metric,
    resolution: resolution ?? this.resolution,
    suppressedCellCount: suppressedCellCount ?? this.suppressedCellCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is HeatmapResponse &&
          _deepEquals.equals(other.cells, cells) &&
          other.generatedAt == generatedAt &&
          other.kThreshold == kThreshold &&
          other.metric == metric &&
          other.resolution == resolution &&
          other.suppressedCellCount == suppressedCellCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(cells),
    generatedAt,
    kThreshold,
    metric,
    resolution,
    suppressedCellCount,
  ]);

  @override
  String toString() => 'HeatmapResponse(cells: $cells, generatedAt: $generatedAt, kThreshold: $kThreshold, metric: $metric, resolution: $resolution, suppressedCellCount: $suppressedCellCount)';
}

@immutable
class ImageSearchMatchDto {
  const ImageSearchMatchDto({
    required this.listing,
    required this.similarity,
  });

  factory ImageSearchMatchDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ImageSearchMatchDto(
      listing: ListingCardDto.fromJson(_asJsonMap(data['listing'])),
      similarity: (data['similarity'] as num).toDouble(),
    );
  }

  final ListingCardDto listing;
  final double similarity;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'listing': listing.toJson(),
    'similarity': similarity,
  };

  ImageSearchMatchDto copyWith({
    ListingCardDto? listing,
    double? similarity,
  }) => ImageSearchMatchDto(
    listing: listing ?? this.listing,
    similarity: similarity ?? this.similarity,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ImageSearchMatchDto &&
          other.listing == listing &&
          other.similarity == similarity);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    listing,
    similarity,
  ]);

  @override
  String toString() => 'ImageSearchMatchDto(listing: $listing, similarity: $similarity)';
}

@immutable
class ImageSearchRequest {
  const ImageSearchRequest({
    required this.imageBase64,
    this.limit = 12,
    required this.mimeType,
    this.modeKey,
    this.queryMediaId,
  });

  factory ImageSearchRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ImageSearchRequest(
      imageBase64: data['imageBase64'] as String,
      limit: (data['limit'] as num?)?.toInt() ?? 12,
      mimeType: data['mimeType'] as String,
      modeKey: data['modeKey'] == null ? null : ModeKey.fromJson(data['modeKey']),
      queryMediaId: data['queryMediaId'] as String?,
    );
  }

  final String imageBase64;
  final int limit;
  final String mimeType;
  final ModeKey? modeKey;
  final String? queryMediaId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'imageBase64': imageBase64,
    'limit': limit,
    'mimeType': mimeType,
    if (modeKey != null) 'modeKey': modeKey!.toJson(),
    if (queryMediaId != null) 'queryMediaId': queryMediaId,
  };

  ImageSearchRequest copyWith({
    String? imageBase64,
    int? limit,
    String? mimeType,
    Object? modeKey = _unset,
    Object? queryMediaId = _unset,
  }) => ImageSearchRequest(
    imageBase64: imageBase64 ?? this.imageBase64,
    limit: limit ?? this.limit,
    mimeType: mimeType ?? this.mimeType,
    modeKey: identical(modeKey, _unset) ? this.modeKey : modeKey as ModeKey?,
    queryMediaId: identical(queryMediaId, _unset) ? this.queryMediaId : queryMediaId as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ImageSearchRequest &&
          other.imageBase64 == imageBase64 &&
          other.limit == limit &&
          other.mimeType == mimeType &&
          other.modeKey == modeKey &&
          other.queryMediaId == queryMediaId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    imageBase64,
    limit,
    mimeType,
    modeKey,
    queryMediaId,
  ]);

  @override
  String toString() => 'ImageSearchRequest(imageBase64: $imageBase64, limit: $limit, mimeType: $mimeType, modeKey: $modeKey, queryMediaId: $queryMediaId)';
}

@immutable
class ImageSearchResponse {
  const ImageSearchResponse({
    required this.matches,
    required this.modelVersion,
    this.queryMediaId,
    required this.tookMs,
  });

  factory ImageSearchResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ImageSearchResponse(
      matches: _asJsonList(data['matches']).map<ImageSearchMatchDto>((Object? item0) => ImageSearchMatchDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      modelVersion: data['modelVersion'] as String,
      queryMediaId: data['queryMediaId'] as String?,
      tookMs: (data['tookMs'] as num).toInt(),
    );
  }

  final List<ImageSearchMatchDto> matches;
  final String modelVersion;
  final String? queryMediaId;
  final int tookMs;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'matches': matches.map<Map<String, dynamic>>((ImageSearchMatchDto item0) => item0.toJson()).toList(growable: false),
    'modelVersion': modelVersion,
    if (queryMediaId != null) 'queryMediaId': queryMediaId,
    'tookMs': tookMs,
  };

  ImageSearchResponse copyWith({
    List<ImageSearchMatchDto>? matches,
    String? modelVersion,
    Object? queryMediaId = _unset,
    int? tookMs,
  }) => ImageSearchResponse(
    matches: matches ?? this.matches,
    modelVersion: modelVersion ?? this.modelVersion,
    queryMediaId: identical(queryMediaId, _unset) ? this.queryMediaId : queryMediaId as String?,
    tookMs: tookMs ?? this.tookMs,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ImageSearchResponse &&
          _deepEquals.equals(other.matches, matches) &&
          other.modelVersion == modelVersion &&
          other.queryMediaId == queryMediaId &&
          other.tookMs == tookMs);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(matches),
    modelVersion,
    queryMediaId,
    tookMs,
  ]);

  @override
  String toString() => 'ImageSearchResponse(matches: $matches, modelVersion: $modelVersion, queryMediaId: $queryMediaId, tookMs: $tookMs)';
}

@immutable
class InternalMcpWriteRequest {
  const InternalMcpWriteRequest({
    required this.clientName,
    this.expiresInMinutes = 1440,
    required this.idempotencyKey,
    required this.kind,
    required this.payload,
    required this.payloadDigest,
    required this.scopes,
    required this.summary,
    this.targetConversationId,
    this.targetListingId,
    required this.tokenId,
    required this.userId,
  });

  factory InternalMcpWriteRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return InternalMcpWriteRequest(
      clientName: data['clientName'] as String,
      expiresInMinutes: (data['expiresInMinutes'] as num?)?.toInt() ?? 1440,
      idempotencyKey: data['idempotencyKey'] as String,
      kind: AgentActionKind.fromJson(data['kind']),
      payload: _asJsonMap(data['payload']),
      payloadDigest: data['payloadDigest'] as String,
      scopes: _asJsonList(data['scopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      summary: data['summary'] as String,
      targetConversationId: data['targetConversationId'] as String?,
      targetListingId: data['targetListingId'] as String?,
      tokenId: data['tokenId'] as String,
      userId: data['userId'] as String,
    );
  }

  final String clientName;
  final int expiresInMinutes;
  final String idempotencyKey;
  final AgentActionKind kind;
  final Map<String, dynamic> payload;
  final String payloadDigest;
  final List<McpScope> scopes;
  final String summary;
  final String? targetConversationId;
  final String? targetListingId;
  final String tokenId;
  final String userId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clientName': clientName,
    'expiresInMinutes': expiresInMinutes,
    'idempotencyKey': idempotencyKey,
    'kind': kind.toJson(),
    'payload': payload,
    'payloadDigest': payloadDigest,
    'scopes': scopes.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    'summary': summary,
    if (targetConversationId != null) 'targetConversationId': targetConversationId,
    if (targetListingId != null) 'targetListingId': targetListingId,
    'tokenId': tokenId,
    'userId': userId,
  };

  InternalMcpWriteRequest copyWith({
    String? clientName,
    int? expiresInMinutes,
    String? idempotencyKey,
    AgentActionKind? kind,
    Map<String, dynamic>? payload,
    String? payloadDigest,
    List<McpScope>? scopes,
    String? summary,
    Object? targetConversationId = _unset,
    Object? targetListingId = _unset,
    String? tokenId,
    String? userId,
  }) => InternalMcpWriteRequest(
    clientName: clientName ?? this.clientName,
    expiresInMinutes: expiresInMinutes ?? this.expiresInMinutes,
    idempotencyKey: idempotencyKey ?? this.idempotencyKey,
    kind: kind ?? this.kind,
    payload: payload ?? this.payload,
    payloadDigest: payloadDigest ?? this.payloadDigest,
    scopes: scopes ?? this.scopes,
    summary: summary ?? this.summary,
    targetConversationId: identical(targetConversationId, _unset) ? this.targetConversationId : targetConversationId as String?,
    targetListingId: identical(targetListingId, _unset) ? this.targetListingId : targetListingId as String?,
    tokenId: tokenId ?? this.tokenId,
    userId: userId ?? this.userId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is InternalMcpWriteRequest &&
          other.clientName == clientName &&
          other.expiresInMinutes == expiresInMinutes &&
          other.idempotencyKey == idempotencyKey &&
          other.kind == kind &&
          _deepEquals.equals(other.payload, payload) &&
          other.payloadDigest == payloadDigest &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.summary == summary &&
          other.targetConversationId == targetConversationId &&
          other.targetListingId == targetListingId &&
          other.tokenId == tokenId &&
          other.userId == userId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientName,
    expiresInMinutes,
    idempotencyKey,
    kind,
    _deepEquals.hash(payload),
    payloadDigest,
    _deepEquals.hash(scopes),
    summary,
    targetConversationId,
    targetListingId,
    tokenId,
    userId,
  ]);

  @override
  String toString() => 'InternalMcpWriteRequest(clientName: $clientName, expiresInMinutes: $expiresInMinutes, idempotencyKey: $idempotencyKey, kind: $kind, payload: $payload, payloadDigest: $payloadDigest, scopes: $scopes, summary: $summary, targetConversationId: $targetConversationId, targetListingId: $targetListingId, tokenId: $tokenId, userId: $userId)';
}

@immutable
class InternalMcpWriteResponse {
  const InternalMcpWriteResponse({
    required this.actionId,
    required this.expiresAt,
    required this.payloadDigest,
    required this.status,
  });

  factory InternalMcpWriteResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return InternalMcpWriteResponse(
      actionId: data['actionId'] as String,
      expiresAt: data['expiresAt'] as String,
      payloadDigest: data['payloadDigest'] as String,
      status: AgentActionStatus.fromJson(data['status']),
    );
  }

  final String actionId;
  final String expiresAt;
  final String payloadDigest;
  final AgentActionStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'actionId': actionId,
    'expiresAt': expiresAt,
    'payloadDigest': payloadDigest,
    'status': status.toJson(),
  };

  InternalMcpWriteResponse copyWith({
    String? actionId,
    String? expiresAt,
    String? payloadDigest,
    AgentActionStatus? status,
  }) => InternalMcpWriteResponse(
    actionId: actionId ?? this.actionId,
    expiresAt: expiresAt ?? this.expiresAt,
    payloadDigest: payloadDigest ?? this.payloadDigest,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is InternalMcpWriteResponse &&
          other.actionId == actionId &&
          other.expiresAt == expiresAt &&
          other.payloadDigest == payloadDigest &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    actionId,
    expiresAt,
    payloadDigest,
    status,
  ]);

  @override
  String toString() => 'InternalMcpWriteResponse(actionId: $actionId, expiresAt: $expiresAt, payloadDigest: $payloadDigest, status: $status)';
}

@immutable
class LegalDocumentLinkDto {
  const LegalDocumentLinkDto({
    required this.summary,
    required this.title,
    required this.updatedAt,
    required this.url,
    required this.version,
  });

  factory LegalDocumentLinkDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return LegalDocumentLinkDto(
      summary: LocalizedText.fromJson(_asJsonMap(data['summary'])),
      title: LocalizedText.fromJson(_asJsonMap(data['title'])),
      updatedAt: data['updatedAt'] as String,
      url: data['url'] as String,
      version: data['version'] as String,
    );
  }

  final LocalizedText summary;
  final LocalizedText title;
  final String updatedAt;
  final String url;
  final String version;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'summary': summary.toJson(),
    'title': title.toJson(),
    'updatedAt': updatedAt,
    'url': url,
    'version': version,
  };

  LegalDocumentLinkDto copyWith({
    LocalizedText? summary,
    LocalizedText? title,
    String? updatedAt,
    String? url,
    String? version,
  }) => LegalDocumentLinkDto(
    summary: summary ?? this.summary,
    title: title ?? this.title,
    updatedAt: updatedAt ?? this.updatedAt,
    url: url ?? this.url,
    version: version ?? this.version,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LegalDocumentLinkDto &&
          other.summary == summary &&
          other.title == title &&
          other.updatedAt == updatedAt &&
          other.url == url &&
          other.version == version);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    summary,
    title,
    updatedAt,
    url,
    version,
  ]);

  @override
  String toString() => 'LegalDocumentLinkDto(summary: $summary, title: $title, updatedAt: $updatedAt, url: $url, version: $version)';
}

@immutable
class ListOffersResponse {
  const ListOffersResponse({
    required this.items,
    required this.pagination,
  });

  factory ListOffersResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListOffersResponse(
      items: _asJsonList(data['items']).map<OfferSummaryDto>((Object? item0) => OfferSummaryDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      pagination: PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
    );
  }

  final List<OfferSummaryDto> items;
  final PaginationMeta pagination;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((OfferSummaryDto item0) => item0.toJson()).toList(growable: false),
    'pagination': pagination.toJson(),
  };

  ListOffersResponse copyWith({
    List<OfferSummaryDto>? items,
    PaginationMeta? pagination,
  }) => ListOffersResponse(
    items: items ?? this.items,
    pagination: pagination ?? this.pagination,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListOffersResponse &&
          _deepEquals.equals(other.items, items) &&
          other.pagination == pagination);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    pagination,
  ]);

  @override
  String toString() => 'ListOffersResponse(items: $items, pagination: $pagination)';
}

@immutable
class ListingCardDto {
  const ListingCardDto({
    this.boostPlan,
    required this.cardSpecs,
    required this.categoryKey,
    this.condition,
    this.distanceMeters,
    required this.district,
    this.etaMinutes,
    this.expiresAt,
    required this.fairPriceVerdict,
    required this.hasBoundary,
    required this.id,
    required this.isPromoted,
    this.isWatched,
    required this.listingType,
    required this.localityName,
    required this.locationPrecision,
    required this.mediaCount,
    required this.modeKey,
    required this.openToExchange,
    required this.price,
    required this.publicCode,
    required this.publicPoint,
    this.publishedAt,
    required this.seller,
    this.sellerStats,
    required this.status,
    this.thumbnail,
    required this.title,
  });

  factory ListingCardDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingCardDto(
      boostPlan: data['boostPlan'] == null ? null : BoostPlan.fromJson(data['boostPlan']),
      cardSpecs: _asJsonList(data['cardSpecs']).map<ListingCardSpecDto>((Object? item0) => ListingCardSpecDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      categoryKey: data['categoryKey'] as String,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      distanceMeters: (data['distanceMeters'] as num?)?.toInt(),
      district: data['district'] as String,
      etaMinutes: (data['etaMinutes'] as num?)?.toInt(),
      expiresAt: data['expiresAt'] as String?,
      fairPriceVerdict: PriceVerdict.fromJson(data['fairPriceVerdict']),
      hasBoundary: data['hasBoundary'] as bool,
      id: data['id'] as String,
      isPromoted: data['isPromoted'] as bool,
      isWatched: data['isWatched'] as bool?,
      listingType: ListingType.fromJson(data['listingType']),
      localityName: data['localityName'] as String,
      locationPrecision: LocationPrecision.fromJson(data['locationPrecision']),
      mediaCount: (data['mediaCount'] as num).toInt(),
      modeKey: ModeKey.fromJson(data['modeKey']),
      openToExchange: data['openToExchange'] as bool,
      price: PriceDisplay.fromJson(_asJsonMap(data['price'])),
      publicCode: data['publicCode'] as String,
      publicPoint: GeoPoint.fromJson(_asJsonMap(data['publicPoint'])),
      publishedAt: data['publishedAt'] as String?,
      seller: ListingSellerSummaryDto.fromJson(_asJsonMap(data['seller'])),
      sellerStats: data['sellerStats'] == null ? null : SellerListingTelemetryDto.fromJson(_asJsonMap(data['sellerStats'])),
      status: ListingStatus.fromJson(data['status']),
      thumbnail: data['thumbnail'] == null ? null : ListingMediaDto.fromJson(_asJsonMap(data['thumbnail'])),
      title: data['title'] as String,
    );
  }

  final BoostPlan? boostPlan;
  final List<ListingCardSpecDto> cardSpecs;
  final String categoryKey;
  final ItemCondition? condition;
  final int? distanceMeters;
  final String district;
  final int? etaMinutes;
  final String? expiresAt;
  final PriceVerdict fairPriceVerdict;
  final bool hasBoundary;
  final String id;
  final bool isPromoted;
  final bool? isWatched;
  final ListingType listingType;
  final String localityName;
  final LocationPrecision locationPrecision;
  final int mediaCount;
  final ModeKey modeKey;
  final bool openToExchange;
  final PriceDisplay price;
  final String publicCode;
  final GeoPoint publicPoint;
  final String? publishedAt;
  final ListingSellerSummaryDto seller;
  final SellerListingTelemetryDto? sellerStats;
  final ListingStatus status;
  final ListingMediaDto? thumbnail;
  final String title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (boostPlan != null) 'boostPlan': boostPlan!.toJson(),
    'cardSpecs': cardSpecs.map<Map<String, dynamic>>((ListingCardSpecDto item0) => item0.toJson()).toList(growable: false),
    'categoryKey': categoryKey,
    'condition': condition?.toJson(),
    if (distanceMeters != null) 'distanceMeters': distanceMeters,
    'district': district,
    if (etaMinutes != null) 'etaMinutes': etaMinutes,
    'expiresAt': expiresAt,
    'fairPriceVerdict': fairPriceVerdict.toJson(),
    'hasBoundary': hasBoundary,
    'id': id,
    'isPromoted': isPromoted,
    if (isWatched != null) 'isWatched': isWatched,
    'listingType': listingType.toJson(),
    'localityName': localityName,
    'locationPrecision': locationPrecision.toJson(),
    'mediaCount': mediaCount,
    'modeKey': modeKey.toJson(),
    'openToExchange': openToExchange,
    'price': price.toJson(),
    'publicCode': publicCode,
    'publicPoint': publicPoint.toJson(),
    'publishedAt': publishedAt,
    'seller': seller.toJson(),
    if (sellerStats != null) 'sellerStats': sellerStats!.toJson(),
    'status': status.toJson(),
    'thumbnail': thumbnail?.toJson(),
    'title': title,
  };

  ListingCardDto copyWith({
    Object? boostPlan = _unset,
    List<ListingCardSpecDto>? cardSpecs,
    String? categoryKey,
    Object? condition = _unset,
    Object? distanceMeters = _unset,
    String? district,
    Object? etaMinutes = _unset,
    Object? expiresAt = _unset,
    PriceVerdict? fairPriceVerdict,
    bool? hasBoundary,
    String? id,
    bool? isPromoted,
    Object? isWatched = _unset,
    ListingType? listingType,
    String? localityName,
    LocationPrecision? locationPrecision,
    int? mediaCount,
    ModeKey? modeKey,
    bool? openToExchange,
    PriceDisplay? price,
    String? publicCode,
    GeoPoint? publicPoint,
    Object? publishedAt = _unset,
    ListingSellerSummaryDto? seller,
    Object? sellerStats = _unset,
    ListingStatus? status,
    Object? thumbnail = _unset,
    String? title,
  }) => ListingCardDto(
    boostPlan: identical(boostPlan, _unset) ? this.boostPlan : boostPlan as BoostPlan?,
    cardSpecs: cardSpecs ?? this.cardSpecs,
    categoryKey: categoryKey ?? this.categoryKey,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    distanceMeters: identical(distanceMeters, _unset) ? this.distanceMeters : distanceMeters as int?,
    district: district ?? this.district,
    etaMinutes: identical(etaMinutes, _unset) ? this.etaMinutes : etaMinutes as int?,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    fairPriceVerdict: fairPriceVerdict ?? this.fairPriceVerdict,
    hasBoundary: hasBoundary ?? this.hasBoundary,
    id: id ?? this.id,
    isPromoted: isPromoted ?? this.isPromoted,
    isWatched: identical(isWatched, _unset) ? this.isWatched : isWatched as bool?,
    listingType: listingType ?? this.listingType,
    localityName: localityName ?? this.localityName,
    locationPrecision: locationPrecision ?? this.locationPrecision,
    mediaCount: mediaCount ?? this.mediaCount,
    modeKey: modeKey ?? this.modeKey,
    openToExchange: openToExchange ?? this.openToExchange,
    price: price ?? this.price,
    publicCode: publicCode ?? this.publicCode,
    publicPoint: publicPoint ?? this.publicPoint,
    publishedAt: identical(publishedAt, _unset) ? this.publishedAt : publishedAt as String?,
    seller: seller ?? this.seller,
    sellerStats: identical(sellerStats, _unset) ? this.sellerStats : sellerStats as SellerListingTelemetryDto?,
    status: status ?? this.status,
    thumbnail: identical(thumbnail, _unset) ? this.thumbnail : thumbnail as ListingMediaDto?,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingCardDto &&
          other.boostPlan == boostPlan &&
          _deepEquals.equals(other.cardSpecs, cardSpecs) &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          other.distanceMeters == distanceMeters &&
          other.district == district &&
          other.etaMinutes == etaMinutes &&
          other.expiresAt == expiresAt &&
          other.fairPriceVerdict == fairPriceVerdict &&
          other.hasBoundary == hasBoundary &&
          other.id == id &&
          other.isPromoted == isPromoted &&
          other.isWatched == isWatched &&
          other.listingType == listingType &&
          other.localityName == localityName &&
          other.locationPrecision == locationPrecision &&
          other.mediaCount == mediaCount &&
          other.modeKey == modeKey &&
          other.openToExchange == openToExchange &&
          other.price == price &&
          other.publicCode == publicCode &&
          other.publicPoint == publicPoint &&
          other.publishedAt == publishedAt &&
          other.seller == seller &&
          other.sellerStats == sellerStats &&
          other.status == status &&
          other.thumbnail == thumbnail &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    boostPlan,
    _deepEquals.hash(cardSpecs),
    categoryKey,
    condition,
    distanceMeters,
    district,
    etaMinutes,
    expiresAt,
    fairPriceVerdict,
    hasBoundary,
    id,
    isPromoted,
    isWatched,
    listingType,
    localityName,
    locationPrecision,
    mediaCount,
    modeKey,
    openToExchange,
    price,
    publicCode,
    publicPoint,
    publishedAt,
    seller,
    sellerStats,
    status,
    thumbnail,
    title,
  ]);

  @override
  String toString() => 'ListingCardDto(boostPlan: $boostPlan, cardSpecs: $cardSpecs, categoryKey: $categoryKey, condition: $condition, distanceMeters: $distanceMeters, district: $district, etaMinutes: $etaMinutes, expiresAt: $expiresAt, fairPriceVerdict: $fairPriceVerdict, hasBoundary: $hasBoundary, id: $id, isPromoted: $isPromoted, isWatched: $isWatched, listingType: $listingType, localityName: $localityName, locationPrecision: $locationPrecision, mediaCount: $mediaCount, modeKey: $modeKey, openToExchange: $openToExchange, price: $price, publicCode: $publicCode, publicPoint: $publicPoint, publishedAt: $publishedAt, seller: $seller, sellerStats: $sellerStats, status: $status, thumbnail: $thumbnail, title: $title)';
}

@immutable
class ListingCardSpecDto {
  const ListingCardSpecDto({
    this.iconKey,
    required this.key,
    required this.label,
    required this.valueText,
  });

  factory ListingCardSpecDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingCardSpecDto(
      iconKey: data['iconKey'] as String?,
      key: data['key'] as String,
      label: data['label'] as String,
      valueText: data['valueText'] as String,
    );
  }

  final String? iconKey;
  final String key;
  final String label;
  final String valueText;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (iconKey != null) 'iconKey': iconKey,
    'key': key,
    'label': label,
    'valueText': valueText,
  };

  ListingCardSpecDto copyWith({
    Object? iconKey = _unset,
    String? key,
    String? label,
    String? valueText,
  }) => ListingCardSpecDto(
    iconKey: identical(iconKey, _unset) ? this.iconKey : iconKey as String?,
    key: key ?? this.key,
    label: label ?? this.label,
    valueText: valueText ?? this.valueText,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingCardSpecDto &&
          other.iconKey == iconKey &&
          other.key == key &&
          other.label == label &&
          other.valueText == valueText);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    iconKey,
    key,
    label,
    valueText,
  ]);

  @override
  String toString() => 'ListingCardSpecDto(iconKey: $iconKey, key: $key, label: $label, valueText: $valueText)';
}

@immutable
class ListingDetailDto {
  const ListingDetailDto({
    this.approxRadiusMeters,
    required this.attributes,
    this.boostPlan,
    this.boundary,
    required this.cardSpecs,
    required this.categoryKey,
    this.condition,
    required this.createdAt,
    required this.description,
    this.distanceMeters,
    required this.district,
    this.etaMinutes,
    this.expiresAt,
    this.fairPriceBand,
    required this.fairPriceVerdict,
    required this.hasBoundary,
    required this.id,
    required this.isPromoted,
    this.isWatched,
    required this.listingType,
    required this.localityName,
    required this.locationPrecision,
    required this.media,
    required this.mediaCount,
    required this.modeKey,
    required this.openToExchange,
    required this.price,
    required this.priceChangeCount,
    required this.publicCode,
    required this.publicPoint,
    this.publishedAt,
    required this.relistCount,
    this.riskNotice,
    required this.schemaVersion,
    required this.seller,
    this.sellerStats,
    required this.stats,
    required this.status,
    this.thumbnail,
    required this.title,
    required this.updatedAt,
    this.version,
    this.viewerContext,
  });

  factory ListingDetailDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingDetailDto(
      approxRadiusMeters: (data['approxRadiusMeters'] as num?)?.toInt(),
      attributes: _asJsonMap(data['attributes']),
      boostPlan: data['boostPlan'] == null ? null : BoostPlan.fromJson(data['boostPlan']),
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      cardSpecs: _asJsonList(data['cardSpecs']).map<ListingCardSpecDto>((Object? item0) => ListingCardSpecDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      categoryKey: data['categoryKey'] as String,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      createdAt: data['createdAt'] as String,
      description: data['description'] as String,
      distanceMeters: (data['distanceMeters'] as num?)?.toInt(),
      district: data['district'] as String,
      etaMinutes: (data['etaMinutes'] as num?)?.toInt(),
      expiresAt: data['expiresAt'] as String?,
      fairPriceBand: data['fairPriceBand'] == null ? null : FairPriceBand.fromJson(_asJsonMap(data['fairPriceBand'])),
      fairPriceVerdict: PriceVerdict.fromJson(data['fairPriceVerdict']),
      hasBoundary: data['hasBoundary'] as bool,
      id: data['id'] as String,
      isPromoted: data['isPromoted'] as bool,
      isWatched: data['isWatched'] as bool?,
      listingType: ListingType.fromJson(data['listingType']),
      localityName: data['localityName'] as String,
      locationPrecision: LocationPrecision.fromJson(data['locationPrecision']),
      media: _asJsonList(data['media']).map<ListingMediaDto>((Object? item0) => ListingMediaDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      mediaCount: (data['mediaCount'] as num).toInt(),
      modeKey: ModeKey.fromJson(data['modeKey']),
      openToExchange: data['openToExchange'] as bool,
      price: PriceDisplay.fromJson(_asJsonMap(data['price'])),
      priceChangeCount: (data['priceChangeCount'] as num).toInt(),
      publicCode: data['publicCode'] as String,
      publicPoint: GeoPoint.fromJson(_asJsonMap(data['publicPoint'])),
      publishedAt: data['publishedAt'] as String?,
      relistCount: (data['relistCount'] as num).toInt(),
      riskNotice: data['riskNotice'] == null ? null : ListingRiskNoticeDto.fromJson(_asJsonMap(data['riskNotice'])),
      schemaVersion: (data['schemaVersion'] as num).toInt(),
      seller: SellerPublicDto.fromJson(_asJsonMap(data['seller'])),
      sellerStats: data['sellerStats'] == null ? null : SellerListingTelemetryDto.fromJson(_asJsonMap(data['sellerStats'])),
      stats: ListingStatsSummaryDto.fromJson(_asJsonMap(data['stats'])),
      status: ListingStatus.fromJson(data['status']),
      thumbnail: data['thumbnail'] == null ? null : ListingMediaDto.fromJson(_asJsonMap(data['thumbnail'])),
      title: data['title'] as String,
      updatedAt: data['updatedAt'] as String,
      version: (data['version'] as num?)?.toInt(),
      viewerContext: data['viewerContext'] == null ? null : ListingViewerContextDto.fromJson(_asJsonMap(data['viewerContext'])),
    );
  }

  final int? approxRadiusMeters;
  final Map<String, dynamic> attributes;
  final BoostPlan? boostPlan;
  final GeoPolygon? boundary;
  final List<ListingCardSpecDto> cardSpecs;
  final String categoryKey;
  final ItemCondition? condition;
  final String createdAt;
  final String description;
  final int? distanceMeters;
  final String district;
  final int? etaMinutes;
  final String? expiresAt;
  final FairPriceBand? fairPriceBand;
  final PriceVerdict fairPriceVerdict;
  final bool hasBoundary;
  final String id;
  final bool isPromoted;
  final bool? isWatched;
  final ListingType listingType;
  final String localityName;
  final LocationPrecision locationPrecision;
  final List<ListingMediaDto> media;
  final int mediaCount;
  final ModeKey modeKey;
  final bool openToExchange;
  final PriceDisplay price;
  final int priceChangeCount;
  final String publicCode;
  final GeoPoint publicPoint;
  final String? publishedAt;
  final int relistCount;
  final ListingRiskNoticeDto? riskNotice;
  final int schemaVersion;
  final SellerPublicDto seller;
  final SellerListingTelemetryDto? sellerStats;
  final ListingStatsSummaryDto stats;
  final ListingStatus status;
  final ListingMediaDto? thumbnail;
  final String title;
  final String updatedAt;
  final int? version;
  final ListingViewerContextDto? viewerContext;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'approxRadiusMeters': approxRadiusMeters,
    'attributes': attributes,
    if (boostPlan != null) 'boostPlan': boostPlan!.toJson(),
    'boundary': boundary?.toJson(),
    'cardSpecs': cardSpecs.map<Map<String, dynamic>>((ListingCardSpecDto item0) => item0.toJson()).toList(growable: false),
    'categoryKey': categoryKey,
    'condition': condition?.toJson(),
    'createdAt': createdAt,
    'description': description,
    if (distanceMeters != null) 'distanceMeters': distanceMeters,
    'district': district,
    if (etaMinutes != null) 'etaMinutes': etaMinutes,
    'expiresAt': expiresAt,
    'fairPriceBand': fairPriceBand?.toJson(),
    'fairPriceVerdict': fairPriceVerdict.toJson(),
    'hasBoundary': hasBoundary,
    'id': id,
    'isPromoted': isPromoted,
    if (isWatched != null) 'isWatched': isWatched,
    'listingType': listingType.toJson(),
    'localityName': localityName,
    'locationPrecision': locationPrecision.toJson(),
    'media': media.map<Map<String, dynamic>>((ListingMediaDto item0) => item0.toJson()).toList(growable: false),
    'mediaCount': mediaCount,
    'modeKey': modeKey.toJson(),
    'openToExchange': openToExchange,
    'price': price.toJson(),
    'priceChangeCount': priceChangeCount,
    'publicCode': publicCode,
    'publicPoint': publicPoint.toJson(),
    'publishedAt': publishedAt,
    'relistCount': relistCount,
    'riskNotice': riskNotice?.toJson(),
    'schemaVersion': schemaVersion,
    'seller': seller.toJson(),
    if (sellerStats != null) 'sellerStats': sellerStats!.toJson(),
    'stats': stats.toJson(),
    'status': status.toJson(),
    'thumbnail': thumbnail?.toJson(),
    'title': title,
    'updatedAt': updatedAt,
    if (version != null) 'version': version,
    if (viewerContext != null) 'viewerContext': viewerContext!.toJson(),
  };

  ListingDetailDto copyWith({
    Object? approxRadiusMeters = _unset,
    Map<String, dynamic>? attributes,
    Object? boostPlan = _unset,
    Object? boundary = _unset,
    List<ListingCardSpecDto>? cardSpecs,
    String? categoryKey,
    Object? condition = _unset,
    String? createdAt,
    String? description,
    Object? distanceMeters = _unset,
    String? district,
    Object? etaMinutes = _unset,
    Object? expiresAt = _unset,
    Object? fairPriceBand = _unset,
    PriceVerdict? fairPriceVerdict,
    bool? hasBoundary,
    String? id,
    bool? isPromoted,
    Object? isWatched = _unset,
    ListingType? listingType,
    String? localityName,
    LocationPrecision? locationPrecision,
    List<ListingMediaDto>? media,
    int? mediaCount,
    ModeKey? modeKey,
    bool? openToExchange,
    PriceDisplay? price,
    int? priceChangeCount,
    String? publicCode,
    GeoPoint? publicPoint,
    Object? publishedAt = _unset,
    int? relistCount,
    Object? riskNotice = _unset,
    int? schemaVersion,
    SellerPublicDto? seller,
    Object? sellerStats = _unset,
    ListingStatsSummaryDto? stats,
    ListingStatus? status,
    Object? thumbnail = _unset,
    String? title,
    String? updatedAt,
    Object? version = _unset,
    Object? viewerContext = _unset,
  }) => ListingDetailDto(
    approxRadiusMeters: identical(approxRadiusMeters, _unset) ? this.approxRadiusMeters : approxRadiusMeters as int?,
    attributes: attributes ?? this.attributes,
    boostPlan: identical(boostPlan, _unset) ? this.boostPlan : boostPlan as BoostPlan?,
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    cardSpecs: cardSpecs ?? this.cardSpecs,
    categoryKey: categoryKey ?? this.categoryKey,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    createdAt: createdAt ?? this.createdAt,
    description: description ?? this.description,
    distanceMeters: identical(distanceMeters, _unset) ? this.distanceMeters : distanceMeters as int?,
    district: district ?? this.district,
    etaMinutes: identical(etaMinutes, _unset) ? this.etaMinutes : etaMinutes as int?,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    fairPriceBand: identical(fairPriceBand, _unset) ? this.fairPriceBand : fairPriceBand as FairPriceBand?,
    fairPriceVerdict: fairPriceVerdict ?? this.fairPriceVerdict,
    hasBoundary: hasBoundary ?? this.hasBoundary,
    id: id ?? this.id,
    isPromoted: isPromoted ?? this.isPromoted,
    isWatched: identical(isWatched, _unset) ? this.isWatched : isWatched as bool?,
    listingType: listingType ?? this.listingType,
    localityName: localityName ?? this.localityName,
    locationPrecision: locationPrecision ?? this.locationPrecision,
    media: media ?? this.media,
    mediaCount: mediaCount ?? this.mediaCount,
    modeKey: modeKey ?? this.modeKey,
    openToExchange: openToExchange ?? this.openToExchange,
    price: price ?? this.price,
    priceChangeCount: priceChangeCount ?? this.priceChangeCount,
    publicCode: publicCode ?? this.publicCode,
    publicPoint: publicPoint ?? this.publicPoint,
    publishedAt: identical(publishedAt, _unset) ? this.publishedAt : publishedAt as String?,
    relistCount: relistCount ?? this.relistCount,
    riskNotice: identical(riskNotice, _unset) ? this.riskNotice : riskNotice as ListingRiskNoticeDto?,
    schemaVersion: schemaVersion ?? this.schemaVersion,
    seller: seller ?? this.seller,
    sellerStats: identical(sellerStats, _unset) ? this.sellerStats : sellerStats as SellerListingTelemetryDto?,
    stats: stats ?? this.stats,
    status: status ?? this.status,
    thumbnail: identical(thumbnail, _unset) ? this.thumbnail : thumbnail as ListingMediaDto?,
    title: title ?? this.title,
    updatedAt: updatedAt ?? this.updatedAt,
    version: identical(version, _unset) ? this.version : version as int?,
    viewerContext: identical(viewerContext, _unset) ? this.viewerContext : viewerContext as ListingViewerContextDto?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingDetailDto &&
          other.approxRadiusMeters == approxRadiusMeters &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.boostPlan == boostPlan &&
          other.boundary == boundary &&
          _deepEquals.equals(other.cardSpecs, cardSpecs) &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          other.createdAt == createdAt &&
          other.description == description &&
          other.distanceMeters == distanceMeters &&
          other.district == district &&
          other.etaMinutes == etaMinutes &&
          other.expiresAt == expiresAt &&
          other.fairPriceBand == fairPriceBand &&
          other.fairPriceVerdict == fairPriceVerdict &&
          other.hasBoundary == hasBoundary &&
          other.id == id &&
          other.isPromoted == isPromoted &&
          other.isWatched == isWatched &&
          other.listingType == listingType &&
          other.localityName == localityName &&
          other.locationPrecision == locationPrecision &&
          _deepEquals.equals(other.media, media) &&
          other.mediaCount == mediaCount &&
          other.modeKey == modeKey &&
          other.openToExchange == openToExchange &&
          other.price == price &&
          other.priceChangeCount == priceChangeCount &&
          other.publicCode == publicCode &&
          other.publicPoint == publicPoint &&
          other.publishedAt == publishedAt &&
          other.relistCount == relistCount &&
          other.riskNotice == riskNotice &&
          other.schemaVersion == schemaVersion &&
          other.seller == seller &&
          other.sellerStats == sellerStats &&
          other.stats == stats &&
          other.status == status &&
          other.thumbnail == thumbnail &&
          other.title == title &&
          other.updatedAt == updatedAt &&
          other.version == version &&
          other.viewerContext == viewerContext);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    approxRadiusMeters,
    _deepEquals.hash(attributes),
    boostPlan,
    boundary,
    _deepEquals.hash(cardSpecs),
    categoryKey,
    condition,
    createdAt,
    description,
    distanceMeters,
    district,
    etaMinutes,
    expiresAt,
    fairPriceBand,
    fairPriceVerdict,
    hasBoundary,
    id,
    isPromoted,
    isWatched,
    listingType,
    localityName,
    locationPrecision,
    _deepEquals.hash(media),
    mediaCount,
    modeKey,
    openToExchange,
    price,
    priceChangeCount,
    publicCode,
    publicPoint,
    publishedAt,
    relistCount,
    riskNotice,
    schemaVersion,
    seller,
    sellerStats,
    stats,
    status,
    thumbnail,
    title,
    updatedAt,
    version,
    viewerContext,
  ]);

  @override
  String toString() => 'ListingDetailDto(approxRadiusMeters: $approxRadiusMeters, attributes: $attributes, boostPlan: $boostPlan, boundary: $boundary, cardSpecs: $cardSpecs, categoryKey: $categoryKey, condition: $condition, createdAt: $createdAt, description: $description, distanceMeters: $distanceMeters, district: $district, etaMinutes: $etaMinutes, expiresAt: $expiresAt, fairPriceBand: $fairPriceBand, fairPriceVerdict: $fairPriceVerdict, hasBoundary: $hasBoundary, id: $id, isPromoted: $isPromoted, isWatched: $isWatched, listingType: $listingType, localityName: $localityName, locationPrecision: $locationPrecision, media: $media, mediaCount: $mediaCount, modeKey: $modeKey, openToExchange: $openToExchange, price: $price, priceChangeCount: $priceChangeCount, publicCode: $publicCode, publicPoint: $publicPoint, publishedAt: $publishedAt, relistCount: $relistCount, riskNotice: $riskNotice, schemaVersion: $schemaVersion, seller: $seller, sellerStats: $sellerStats, stats: $stats, status: $status, thumbnail: $thumbnail, title: $title, updatedAt: $updatedAt, version: $version, viewerContext: $viewerContext)';
}

@immutable
class ListingInspectionStatusDto {
  const ListingInspectionStatusDto({
    this.badgeLabel,
    this.bookingId,
    this.inspectedAt,
    this.inspectionReport,
    required this.isInspected,
    required this.listingId,
    this.partnerId,
    this.partnerName,
    this.partnerType,
    this.status,
  });

  factory ListingInspectionStatusDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingInspectionStatusDto(
      badgeLabel: data['badgeLabel'] == null ? null : ListingInspectionStatusDtoBadgeLabel.fromJson(data['badgeLabel']),
      bookingId: data['bookingId'] as String?,
      inspectedAt: data['inspectedAt'] as String?,
      inspectionReport: data['inspectionReport'] == null ? null : PartnerInspectionReportSummaryDto.fromJson(_asJsonMap(data['inspectionReport'])),
      isInspected: data['isInspected'] as bool,
      listingId: data['listingId'] as String,
      partnerId: data['partnerId'] as String?,
      partnerName: data['partnerName'] as String?,
      partnerType: data['partnerType'] == null ? null : InspectionPartnerType.fromJson(data['partnerType']),
      status: data['status'] == null ? null : PartnerBookingStatus.fromJson(data['status']),
    );
  }

  final ListingInspectionStatusDtoBadgeLabel? badgeLabel;
  final String? bookingId;
  final String? inspectedAt;
  final PartnerInspectionReportSummaryDto? inspectionReport;
  final bool isInspected;
  final String listingId;
  final String? partnerId;
  final String? partnerName;
  final InspectionPartnerType? partnerType;
  final PartnerBookingStatus? status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'badgeLabel': badgeLabel?.toJson(),
    'bookingId': bookingId,
    'inspectedAt': inspectedAt,
    'inspectionReport': inspectionReport?.toJson(),
    'isInspected': isInspected,
    'listingId': listingId,
    'partnerId': partnerId,
    'partnerName': partnerName,
    'partnerType': partnerType?.toJson(),
    'status': status?.toJson(),
  };

  ListingInspectionStatusDto copyWith({
    Object? badgeLabel = _unset,
    Object? bookingId = _unset,
    Object? inspectedAt = _unset,
    Object? inspectionReport = _unset,
    bool? isInspected,
    String? listingId,
    Object? partnerId = _unset,
    Object? partnerName = _unset,
    Object? partnerType = _unset,
    Object? status = _unset,
  }) => ListingInspectionStatusDto(
    badgeLabel: identical(badgeLabel, _unset) ? this.badgeLabel : badgeLabel as ListingInspectionStatusDtoBadgeLabel?,
    bookingId: identical(bookingId, _unset) ? this.bookingId : bookingId as String?,
    inspectedAt: identical(inspectedAt, _unset) ? this.inspectedAt : inspectedAt as String?,
    inspectionReport: identical(inspectionReport, _unset) ? this.inspectionReport : inspectionReport as PartnerInspectionReportSummaryDto?,
    isInspected: isInspected ?? this.isInspected,
    listingId: listingId ?? this.listingId,
    partnerId: identical(partnerId, _unset) ? this.partnerId : partnerId as String?,
    partnerName: identical(partnerName, _unset) ? this.partnerName : partnerName as String?,
    partnerType: identical(partnerType, _unset) ? this.partnerType : partnerType as InspectionPartnerType?,
    status: identical(status, _unset) ? this.status : status as PartnerBookingStatus?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingInspectionStatusDto &&
          other.badgeLabel == badgeLabel &&
          other.bookingId == bookingId &&
          other.inspectedAt == inspectedAt &&
          other.inspectionReport == inspectionReport &&
          other.isInspected == isInspected &&
          other.listingId == listingId &&
          other.partnerId == partnerId &&
          other.partnerName == partnerName &&
          other.partnerType == partnerType &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    badgeLabel,
    bookingId,
    inspectedAt,
    inspectionReport,
    isInspected,
    listingId,
    partnerId,
    partnerName,
    partnerType,
    status,
  ]);

  @override
  String toString() => 'ListingInspectionStatusDto(badgeLabel: $badgeLabel, bookingId: $bookingId, inspectedAt: $inspectedAt, inspectionReport: $inspectionReport, isInspected: $isInspected, listingId: $listingId, partnerId: $partnerId, partnerName: $partnerName, partnerType: $partnerType, status: $status)';
}

@immutable
class ListingMediaDto {
  const ListingMediaDto({
    this.blurHash,
    this.durationSec,
    this.height,
    required this.id,
    required this.sortOrder,
    required this.status,
    required this.takenInApp,
    required this.type,
    required this.variants,
    this.width,
  });

  factory ListingMediaDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingMediaDto(
      blurHash: data['blurHash'] as String?,
      durationSec: (data['durationSec'] as num?)?.toInt(),
      height: (data['height'] as num?)?.toInt(),
      id: data['id'] as String,
      sortOrder: (data['sortOrder'] as num).toInt(),
      status: MediaStatus.fromJson(data['status']),
      takenInApp: data['takenInApp'] as bool,
      type: MediaKind.fromJson(data['type']),
      variants: MediaVariants.fromJson(_asJsonMap(data['variants'])),
      width: (data['width'] as num?)?.toInt(),
    );
  }

  final String? blurHash;
  final int? durationSec;
  final int? height;
  final String id;
  final int sortOrder;
  final MediaStatus status;
  final bool takenInApp;
  final MediaKind type;
  final MediaVariants variants;
  final int? width;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'blurHash': blurHash,
    if (durationSec != null) 'durationSec': durationSec,
    'height': height,
    'id': id,
    'sortOrder': sortOrder,
    'status': status.toJson(),
    'takenInApp': takenInApp,
    'type': type.toJson(),
    'variants': variants.toJson(),
    'width': width,
  };

  ListingMediaDto copyWith({
    Object? blurHash = _unset,
    Object? durationSec = _unset,
    Object? height = _unset,
    String? id,
    int? sortOrder,
    MediaStatus? status,
    bool? takenInApp,
    MediaKind? type,
    MediaVariants? variants,
    Object? width = _unset,
  }) => ListingMediaDto(
    blurHash: identical(blurHash, _unset) ? this.blurHash : blurHash as String?,
    durationSec: identical(durationSec, _unset) ? this.durationSec : durationSec as int?,
    height: identical(height, _unset) ? this.height : height as int?,
    id: id ?? this.id,
    sortOrder: sortOrder ?? this.sortOrder,
    status: status ?? this.status,
    takenInApp: takenInApp ?? this.takenInApp,
    type: type ?? this.type,
    variants: variants ?? this.variants,
    width: identical(width, _unset) ? this.width : width as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingMediaDto &&
          other.blurHash == blurHash &&
          other.durationSec == durationSec &&
          other.height == height &&
          other.id == id &&
          other.sortOrder == sortOrder &&
          other.status == status &&
          other.takenInApp == takenInApp &&
          other.type == type &&
          other.variants == variants &&
          other.width == width);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    blurHash,
    durationSec,
    height,
    id,
    sortOrder,
    status,
    takenInApp,
    type,
    variants,
    width,
  ]);

  @override
  String toString() => 'ListingMediaDto(blurHash: $blurHash, durationSec: $durationSec, height: $height, id: $id, sortOrder: $sortOrder, status: $status, takenInApp: $takenInApp, type: $type, variants: $variants, width: $width)';
}

@immutable
class ListingQuestionDto {
  const ListingQuestionDto({
    this.answer,
    this.answeredAt,
    this.answeredBy,
    this.asker,
    required this.body,
    required this.createdAt,
    required this.id,
    this.isPinned = false,
    this.isVisible = true,
    required this.listingId,
    required this.updatedAt,
  });

  factory ListingQuestionDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingQuestionDto(
      answer: data['answer'] as String?,
      answeredAt: data['answeredAt'] as String?,
      answeredBy: data['answeredBy'] == null ? null : QuestionAuthorSummaryDto.fromJson(_asJsonMap(data['answeredBy'])),
      asker: data['asker'] == null ? null : QuestionAuthorSummaryDto.fromJson(_asJsonMap(data['asker'])),
      body: data['body'] as String,
      createdAt: data['createdAt'] as String,
      id: data['id'] as String,
      isPinned: (data['isPinned'] as bool?) ?? false,
      isVisible: (data['isVisible'] as bool?) ?? true,
      listingId: data['listingId'] as String,
      updatedAt: data['updatedAt'] as String,
    );
  }

  final String? answer;
  final String? answeredAt;
  final QuestionAuthorSummaryDto? answeredBy;
  final QuestionAuthorSummaryDto? asker;
  final String body;
  final String createdAt;
  final String id;
  final bool isPinned;
  final bool isVisible;
  final String listingId;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'answer': answer,
    'answeredAt': answeredAt,
    'answeredBy': answeredBy?.toJson(),
    'asker': asker?.toJson(),
    'body': body,
    'createdAt': createdAt,
    'id': id,
    'isPinned': isPinned,
    'isVisible': isVisible,
    'listingId': listingId,
    'updatedAt': updatedAt,
  };

  ListingQuestionDto copyWith({
    Object? answer = _unset,
    Object? answeredAt = _unset,
    Object? answeredBy = _unset,
    Object? asker = _unset,
    String? body,
    String? createdAt,
    String? id,
    bool? isPinned,
    bool? isVisible,
    String? listingId,
    String? updatedAt,
  }) => ListingQuestionDto(
    answer: identical(answer, _unset) ? this.answer : answer as String?,
    answeredAt: identical(answeredAt, _unset) ? this.answeredAt : answeredAt as String?,
    answeredBy: identical(answeredBy, _unset) ? this.answeredBy : answeredBy as QuestionAuthorSummaryDto?,
    asker: identical(asker, _unset) ? this.asker : asker as QuestionAuthorSummaryDto?,
    body: body ?? this.body,
    createdAt: createdAt ?? this.createdAt,
    id: id ?? this.id,
    isPinned: isPinned ?? this.isPinned,
    isVisible: isVisible ?? this.isVisible,
    listingId: listingId ?? this.listingId,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingQuestionDto &&
          other.answer == answer &&
          other.answeredAt == answeredAt &&
          other.answeredBy == answeredBy &&
          other.asker == asker &&
          other.body == body &&
          other.createdAt == createdAt &&
          other.id == id &&
          other.isPinned == isPinned &&
          other.isVisible == isVisible &&
          other.listingId == listingId &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    answer,
    answeredAt,
    answeredBy,
    asker,
    body,
    createdAt,
    id,
    isPinned,
    isVisible,
    listingId,
    updatedAt,
  ]);

  @override
  String toString() => 'ListingQuestionDto(answer: $answer, answeredAt: $answeredAt, answeredBy: $answeredBy, asker: $asker, body: $body, createdAt: $createdAt, id: $id, isPinned: $isPinned, isVisible: $isVisible, listingId: $listingId, updatedAt: $updatedAt)';
}

@immutable
class ListingQuestionsListResponse {
  const ListingQuestionsListResponse({
    required this.items,
    required this.pagination,
    required this.totalCount,
    required this.unansweredCount,
  });

  factory ListingQuestionsListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingQuestionsListResponse(
      items: _asJsonList(data['items']).map<ListingQuestionDto>((Object? item0) => ListingQuestionDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      pagination: PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
      totalCount: (data['totalCount'] as num).toInt(),
      unansweredCount: (data['unansweredCount'] as num).toInt(),
    );
  }

  final List<ListingQuestionDto> items;
  final PaginationMeta pagination;
  final int totalCount;
  final int unansweredCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((ListingQuestionDto item0) => item0.toJson()).toList(growable: false),
    'pagination': pagination.toJson(),
    'totalCount': totalCount,
    'unansweredCount': unansweredCount,
  };

  ListingQuestionsListResponse copyWith({
    List<ListingQuestionDto>? items,
    PaginationMeta? pagination,
    int? totalCount,
    int? unansweredCount,
  }) => ListingQuestionsListResponse(
    items: items ?? this.items,
    pagination: pagination ?? this.pagination,
    totalCount: totalCount ?? this.totalCount,
    unansweredCount: unansweredCount ?? this.unansweredCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingQuestionsListResponse &&
          _deepEquals.equals(other.items, items) &&
          other.pagination == pagination &&
          other.totalCount == totalCount &&
          other.unansweredCount == unansweredCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    pagination,
    totalCount,
    unansweredCount,
  ]);

  @override
  String toString() => 'ListingQuestionsListResponse(items: $items, pagination: $pagination, totalCount: $totalCount, unansweredCount: $unansweredCount)';
}

@immutable
class ListingRiskNoticeDto {
  const ListingRiskNoticeDto({
    required this.level,
    required this.reasons,
  });

  factory ListingRiskNoticeDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingRiskNoticeDto(
      level: RiskLevel.fromJson(data['level']),
      reasons: _asJsonList(data['reasons']).map<String>((Object? item0) => item0 as String).toList(growable: false),
    );
  }

  final RiskLevel level;
  final List<String> reasons;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'level': level.toJson(),
    'reasons': reasons,
  };

  ListingRiskNoticeDto copyWith({
    RiskLevel? level,
    List<String>? reasons,
  }) => ListingRiskNoticeDto(
    level: level ?? this.level,
    reasons: reasons ?? this.reasons,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingRiskNoticeDto &&
          other.level == level &&
          _deepEquals.equals(other.reasons, reasons));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    level,
    _deepEquals.hash(reasons),
  ]);

  @override
  String toString() => 'ListingRiskNoticeDto(level: $level, reasons: $reasons)';
}

@immutable
class ListingSellerSummaryDto {
  const ListingSellerSummaryDto({
    this.avatarUrl,
    required this.displayName,
    required this.id,
    this.ratingAvg,
    required this.verifications,
  });

  factory ListingSellerSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingSellerSummaryDto(
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      ratingAvg: (data['ratingAvg'] as num?)?.toDouble(),
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String displayName;
  final String id;
  final double? ratingAvg;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'displayName': displayName,
    'id': id,
    'ratingAvg': ratingAvg,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  ListingSellerSummaryDto copyWith({
    Object? avatarUrl = _unset,
    String? displayName,
    String? id,
    Object? ratingAvg = _unset,
    List<VerificationType>? verifications,
  }) => ListingSellerSummaryDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    ratingAvg: identical(ratingAvg, _unset) ? this.ratingAvg : ratingAvg as double?,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingSellerSummaryDto &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.id == id &&
          other.ratingAvg == ratingAvg &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    displayName,
    id,
    ratingAvg,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'ListingSellerSummaryDto(avatarUrl: $avatarUrl, displayName: $displayName, id: $id, ratingAvg: $ratingAvg, verifications: $verifications)';
}

@immutable
class ListingStatsSummaryDto {
  const ListingStatsSummaryDto({
    required this.saves,
    required this.views,
  });

  factory ListingStatsSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingStatsSummaryDto(
      saves: (data['saves'] as num).toInt(),
      views: (data['views'] as num).toInt(),
    );
  }

  final int saves;
  final int views;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'saves': saves,
    'views': views,
  };

  ListingStatsSummaryDto copyWith({
    int? saves,
    int? views,
  }) => ListingStatsSummaryDto(
    saves: saves ?? this.saves,
    views: views ?? this.views,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingStatsSummaryDto &&
          other.saves == saves &&
          other.views == views);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    saves,
    views,
  ]);

  @override
  String toString() => 'ListingStatsSummaryDto(saves: $saves, views: $views)';
}

@immutable
class ListingStatusChangeResponse {
  const ListingStatusChangeResponse({
    required this.id,
    required this.status,
  });

  factory ListingStatusChangeResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingStatusChangeResponse(
      id: data['id'] as String,
      status: ListingStatus.fromJson(data['status']),
    );
  }

  final String id;
  final ListingStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'id': id,
    'status': status.toJson(),
  };

  ListingStatusChangeResponse copyWith({
    String? id,
    ListingStatus? status,
  }) => ListingStatusChangeResponse(
    id: id ?? this.id,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingStatusChangeResponse &&
          other.id == id &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    id,
    status,
  ]);

  @override
  String toString() => 'ListingStatusChangeResponse(id: $id, status: $status)';
}

@immutable
class ListingViewerContextDto {
  const ListingViewerContextDto({
    this.conversationId,
    required this.hasReported,
    required this.isOwner,
    required this.isWatched,
  });

  factory ListingViewerContextDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ListingViewerContextDto(
      conversationId: data['conversationId'] as String?,
      hasReported: data['hasReported'] as bool,
      isOwner: data['isOwner'] as bool,
      isWatched: data['isWatched'] as bool,
    );
  }

  final String? conversationId;
  final bool hasReported;
  final bool isOwner;
  final bool isWatched;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'conversationId': conversationId,
    'hasReported': hasReported,
    'isOwner': isOwner,
    'isWatched': isWatched,
  };

  ListingViewerContextDto copyWith({
    Object? conversationId = _unset,
    bool? hasReported,
    bool? isOwner,
    bool? isWatched,
  }) => ListingViewerContextDto(
    conversationId: identical(conversationId, _unset) ? this.conversationId : conversationId as String?,
    hasReported: hasReported ?? this.hasReported,
    isOwner: isOwner ?? this.isOwner,
    isWatched: isWatched ?? this.isWatched,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ListingViewerContextDto &&
          other.conversationId == conversationId &&
          other.hasReported == hasReported &&
          other.isOwner == isOwner &&
          other.isWatched == isWatched);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    conversationId,
    hasReported,
    isOwner,
    isWatched,
  ]);

  @override
  String toString() => 'ListingViewerContextDto(conversationId: $conversationId, hasReported: $hasReported, isOwner: $isOwner, isWatched: $isWatched)';
}

@immutable
class LocalityDto {
  const LocalityDto({
    this.activeListingsCount,
    required this.center,
    required this.defaultRadiusKm,
    required this.district,
    required this.id,
    required this.name,
    required this.names,
    required this.state,
  });

  factory LocalityDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return LocalityDto(
      activeListingsCount: (data['activeListingsCount'] as num?)?.toInt(),
      center: GeoPoint.fromJson(_asJsonMap(data['center'])),
      defaultRadiusKm: (data['defaultRadiusKm'] as num).toDouble(),
      district: data['district'] as String,
      id: data['id'] as String,
      name: data['name'] as String,
      names: LocalizedText.fromJson(_asJsonMap(data['names'])),
      state: data['state'] as String,
    );
  }

  final int? activeListingsCount;
  final GeoPoint center;
  final double defaultRadiusKm;
  final String district;
  final String id;
  final String name;
  final LocalizedText names;
  final String state;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (activeListingsCount != null) 'activeListingsCount': activeListingsCount,
    'center': center.toJson(),
    'defaultRadiusKm': defaultRadiusKm,
    'district': district,
    'id': id,
    'name': name,
    'names': names.toJson(),
    'state': state,
  };

  LocalityDto copyWith({
    Object? activeListingsCount = _unset,
    GeoPoint? center,
    double? defaultRadiusKm,
    String? district,
    String? id,
    String? name,
    LocalizedText? names,
    String? state,
  }) => LocalityDto(
    activeListingsCount: identical(activeListingsCount, _unset) ? this.activeListingsCount : activeListingsCount as int?,
    center: center ?? this.center,
    defaultRadiusKm: defaultRadiusKm ?? this.defaultRadiusKm,
    district: district ?? this.district,
    id: id ?? this.id,
    name: name ?? this.name,
    names: names ?? this.names,
    state: state ?? this.state,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LocalityDto &&
          other.activeListingsCount == activeListingsCount &&
          other.center == center &&
          other.defaultRadiusKm == defaultRadiusKm &&
          other.district == district &&
          other.id == id &&
          other.name == name &&
          other.names == names &&
          other.state == state);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeListingsCount,
    center,
    defaultRadiusKm,
    district,
    id,
    name,
    names,
    state,
  ]);

  @override
  String toString() => 'LocalityDto(activeListingsCount: $activeListingsCount, center: $center, defaultRadiusKm: $defaultRadiusKm, district: $district, id: $id, name: $name, names: $names, state: $state)';
}

@immutable
class LocalitySearchQuery {
  const LocalitySearchQuery({
    this.district,
    this.lat,
    this.limit = 10,
    this.lng,
    this.q,
  });

  factory LocalitySearchQuery.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return LocalitySearchQuery(
      district: data['district'] as String?,
      lat: (data['lat'] as num?)?.toDouble(),
      limit: (data['limit'] as num?)?.toInt() ?? 10,
      lng: (data['lng'] as num?)?.toDouble(),
      q: data['q'] as String?,
    );
  }

  final String? district;
  final double? lat;
  final int limit;
  final double? lng;
  final String? q;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (district != null) 'district': district,
    if (lat != null) 'lat': lat,
    'limit': limit,
    if (lng != null) 'lng': lng,
    if (q != null) 'q': q,
  };

  LocalitySearchQuery copyWith({
    Object? district = _unset,
    Object? lat = _unset,
    int? limit,
    Object? lng = _unset,
    Object? q = _unset,
  }) => LocalitySearchQuery(
    district: identical(district, _unset) ? this.district : district as String?,
    lat: identical(lat, _unset) ? this.lat : lat as double?,
    limit: limit ?? this.limit,
    lng: identical(lng, _unset) ? this.lng : lng as double?,
    q: identical(q, _unset) ? this.q : q as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LocalitySearchQuery &&
          other.district == district &&
          other.lat == lat &&
          other.limit == limit &&
          other.lng == lng &&
          other.q == q);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    district,
    lat,
    limit,
    lng,
    q,
  ]);

  @override
  String toString() => 'LocalitySearchQuery(district: $district, lat: $lat, limit: $limit, lng: $lng, q: $q)';
}

@immutable
class LocalizedText {
  const LocalizedText({
    required this.en,
    required this.ml,
  });

  factory LocalizedText.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return LocalizedText(
      en: data['en'] as String,
      ml: data['ml'] as String,
    );
  }

  final String en;
  final String ml;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'en': en,
    'ml': ml,
  };

  LocalizedText copyWith({
    String? en,
    String? ml,
  }) => LocalizedText(
    en: en ?? this.en,
    ml: ml ?? this.ml,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LocalizedText &&
          other.en == en &&
          other.ml == ml);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    en,
    ml,
  ]);

  @override
  String toString() => 'LocalizedText(en: $en, ml: $ml)';
}

@immutable
class LogoutBody {
  const LogoutBody({
    this.allDevices = false,
    this.deviceId,
    this.refreshToken,
  });

  factory LogoutBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return LogoutBody(
      allDevices: (data['allDevices'] as bool?) ?? false,
      deviceId: data['deviceId'] as String?,
      refreshToken: data['refreshToken'] as String?,
    );
  }

  final bool allDevices;
  final String? deviceId;
  final String? refreshToken;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'allDevices': allDevices,
    if (deviceId != null) 'deviceId': deviceId,
    if (refreshToken != null) 'refreshToken': refreshToken,
  };

  LogoutBody copyWith({
    bool? allDevices,
    Object? deviceId = _unset,
    Object? refreshToken = _unset,
  }) => LogoutBody(
    allDevices: allDevices ?? this.allDevices,
    deviceId: identical(deviceId, _unset) ? this.deviceId : deviceId as String?,
    refreshToken: identical(refreshToken, _unset) ? this.refreshToken : refreshToken as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LogoutBody &&
          other.allDevices == allDevices &&
          other.deviceId == deviceId &&
          other.refreshToken == refreshToken);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    allDevices,
    deviceId,
    refreshToken,
  ]);

  @override
  String toString() => 'LogoutBody(allDevices: $allDevices, deviceId: $deviceId, refreshToken: $refreshToken)';
}

@immutable
class LogoutResponse {
  const LogoutResponse({
    required this.loggedOut,
  });

  factory LogoutResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return LogoutResponse(
      loggedOut: data['loggedOut'] as bool,
    );
  }

  final bool loggedOut;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'loggedOut': loggedOut,
  };

  LogoutResponse copyWith({
    bool? loggedOut,
  }) => LogoutResponse(
    loggedOut: loggedOut ?? this.loggedOut,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is LogoutResponse &&
          other.loggedOut == loggedOut);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    loggedOut,
  ]);

  @override
  String toString() => 'LogoutResponse(loggedOut: $loggedOut)';
}

@immutable
class MapClusterDto {
  const MapClusterDto({
    required this.bounds,
    required this.clusterId,
    required this.count,
    required this.expandZoom,
    this.medianPriceInr,
    this.minPriceInr,
    required this.point,
  });

  factory MapClusterDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MapClusterDto(
      bounds: GeoBoundsDto.fromJson(_asJsonMap(data['bounds'])),
      clusterId: data['clusterId'] as String,
      count: (data['count'] as num).toInt(),
      expandZoom: (data['expandZoom'] as num).toInt(),
      medianPriceInr: (data['medianPriceInr'] as num?)?.toInt(),
      minPriceInr: (data['minPriceInr'] as num?)?.toInt(),
      point: GeoPoint.fromJson(_asJsonMap(data['point'])),
    );
  }

  final GeoBoundsDto bounds;
  final String clusterId;
  final int count;
  final int expandZoom;
  final int? medianPriceInr;
  final int? minPriceInr;
  final GeoPoint point;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'bounds': bounds.toJson(),
    'clusterId': clusterId,
    'count': count,
    'expandZoom': expandZoom,
    'medianPriceInr': medianPriceInr,
    'minPriceInr': minPriceInr,
    'point': point.toJson(),
  };

  MapClusterDto copyWith({
    GeoBoundsDto? bounds,
    String? clusterId,
    int? count,
    int? expandZoom,
    Object? medianPriceInr = _unset,
    Object? minPriceInr = _unset,
    GeoPoint? point,
  }) => MapClusterDto(
    bounds: bounds ?? this.bounds,
    clusterId: clusterId ?? this.clusterId,
    count: count ?? this.count,
    expandZoom: expandZoom ?? this.expandZoom,
    medianPriceInr: identical(medianPriceInr, _unset) ? this.medianPriceInr : medianPriceInr as int?,
    minPriceInr: identical(minPriceInr, _unset) ? this.minPriceInr : minPriceInr as int?,
    point: point ?? this.point,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MapClusterDto &&
          other.bounds == bounds &&
          other.clusterId == clusterId &&
          other.count == count &&
          other.expandZoom == expandZoom &&
          other.medianPriceInr == medianPriceInr &&
          other.minPriceInr == minPriceInr &&
          other.point == point);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    bounds,
    clusterId,
    count,
    expandZoom,
    medianPriceInr,
    minPriceInr,
    point,
  ]);

  @override
  String toString() => 'MapClusterDto(bounds: $bounds, clusterId: $clusterId, count: $count, expandZoom: $expandZoom, medianPriceInr: $medianPriceInr, minPriceInr: $minPriceInr, point: $point)';
}

@immutable
class MapPinDto {
  const MapPinDto({
    this.boundary,
    required this.categoryKey,
    this.distanceMeters,
    this.etaMinutes,
    required this.hasBoundary,
    this.isNewSince = false,
    required this.isPromoted,
    required this.listingId,
    required this.listingType,
    this.locationPrecision,
    required this.modeKey,
    required this.priceInr,
    required this.priceVerdict,
    required this.publicCode,
    required this.publicLocation,
    required this.shortPrice,
    this.thumbnailUrl,
    this.title,
  });

  factory MapPinDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MapPinDto(
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      categoryKey: data['categoryKey'] as String,
      distanceMeters: (data['distanceMeters'] as num?)?.toInt(),
      etaMinutes: (data['etaMinutes'] as num?)?.toInt(),
      hasBoundary: data['hasBoundary'] as bool,
      isNewSince: (data['isNewSince'] as bool?) ?? false,
      isPromoted: data['isPromoted'] as bool,
      listingId: data['listingId'] as String,
      listingType: ListingType.fromJson(data['listingType']),
      locationPrecision: data['locationPrecision'] == null ? null : LocationPrecision.fromJson(data['locationPrecision']),
      modeKey: ModeKey.fromJson(data['modeKey']),
      priceInr: (data['priceInr'] as num).toInt(),
      priceVerdict: PriceVerdict.fromJson(data['priceVerdict']),
      publicCode: data['publicCode'] as String,
      publicLocation: GeoPoint.fromJson(_asJsonMap(data['publicLocation'])),
      shortPrice: data['shortPrice'] as String,
      thumbnailUrl: data['thumbnailUrl'] as String?,
      title: data['title'] as String?,
    );
  }

  final GeoPolygon? boundary;
  final String categoryKey;
  final int? distanceMeters;
  final int? etaMinutes;
  final bool hasBoundary;
  final bool isNewSince;
  final bool isPromoted;
  final String listingId;
  final ListingType listingType;
  final LocationPrecision? locationPrecision;
  final ModeKey modeKey;
  final int priceInr;
  final PriceVerdict priceVerdict;
  final String publicCode;
  final GeoPoint publicLocation;
  final String shortPrice;
  final String? thumbnailUrl;
  final String? title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (boundary != null) 'boundary': boundary!.toJson(),
    'categoryKey': categoryKey,
    if (distanceMeters != null) 'distanceMeters': distanceMeters,
    if (etaMinutes != null) 'etaMinutes': etaMinutes,
    'hasBoundary': hasBoundary,
    'isNewSince': isNewSince,
    'isPromoted': isPromoted,
    'listingId': listingId,
    'listingType': listingType.toJson(),
    if (locationPrecision != null) 'locationPrecision': locationPrecision!.toJson(),
    'modeKey': modeKey.toJson(),
    'priceInr': priceInr,
    'priceVerdict': priceVerdict.toJson(),
    'publicCode': publicCode,
    'publicLocation': publicLocation.toJson(),
    'shortPrice': shortPrice,
    if (thumbnailUrl != null) 'thumbnailUrl': thumbnailUrl,
    if (title != null) 'title': title,
  };

  MapPinDto copyWith({
    Object? boundary = _unset,
    String? categoryKey,
    Object? distanceMeters = _unset,
    Object? etaMinutes = _unset,
    bool? hasBoundary,
    bool? isNewSince,
    bool? isPromoted,
    String? listingId,
    ListingType? listingType,
    Object? locationPrecision = _unset,
    ModeKey? modeKey,
    int? priceInr,
    PriceVerdict? priceVerdict,
    String? publicCode,
    GeoPoint? publicLocation,
    String? shortPrice,
    Object? thumbnailUrl = _unset,
    Object? title = _unset,
  }) => MapPinDto(
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    categoryKey: categoryKey ?? this.categoryKey,
    distanceMeters: identical(distanceMeters, _unset) ? this.distanceMeters : distanceMeters as int?,
    etaMinutes: identical(etaMinutes, _unset) ? this.etaMinutes : etaMinutes as int?,
    hasBoundary: hasBoundary ?? this.hasBoundary,
    isNewSince: isNewSince ?? this.isNewSince,
    isPromoted: isPromoted ?? this.isPromoted,
    listingId: listingId ?? this.listingId,
    listingType: listingType ?? this.listingType,
    locationPrecision: identical(locationPrecision, _unset) ? this.locationPrecision : locationPrecision as LocationPrecision?,
    modeKey: modeKey ?? this.modeKey,
    priceInr: priceInr ?? this.priceInr,
    priceVerdict: priceVerdict ?? this.priceVerdict,
    publicCode: publicCode ?? this.publicCode,
    publicLocation: publicLocation ?? this.publicLocation,
    shortPrice: shortPrice ?? this.shortPrice,
    thumbnailUrl: identical(thumbnailUrl, _unset) ? this.thumbnailUrl : thumbnailUrl as String?,
    title: identical(title, _unset) ? this.title : title as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MapPinDto &&
          other.boundary == boundary &&
          other.categoryKey == categoryKey &&
          other.distanceMeters == distanceMeters &&
          other.etaMinutes == etaMinutes &&
          other.hasBoundary == hasBoundary &&
          other.isNewSince == isNewSince &&
          other.isPromoted == isPromoted &&
          other.listingId == listingId &&
          other.listingType == listingType &&
          other.locationPrecision == locationPrecision &&
          other.modeKey == modeKey &&
          other.priceInr == priceInr &&
          other.priceVerdict == priceVerdict &&
          other.publicCode == publicCode &&
          other.publicLocation == publicLocation &&
          other.shortPrice == shortPrice &&
          other.thumbnailUrl == thumbnailUrl &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    boundary,
    categoryKey,
    distanceMeters,
    etaMinutes,
    hasBoundary,
    isNewSince,
    isPromoted,
    listingId,
    listingType,
    locationPrecision,
    modeKey,
    priceInr,
    priceVerdict,
    publicCode,
    publicLocation,
    shortPrice,
    thumbnailUrl,
    title,
  ]);

  @override
  String toString() => 'MapPinDto(boundary: $boundary, categoryKey: $categoryKey, distanceMeters: $distanceMeters, etaMinutes: $etaMinutes, hasBoundary: $hasBoundary, isNewSince: $isNewSince, isPromoted: $isPromoted, listingId: $listingId, listingType: $listingType, locationPrecision: $locationPrecision, modeKey: $modeKey, priceInr: $priceInr, priceVerdict: $priceVerdict, publicCode: $publicCode, publicLocation: $publicLocation, shortPrice: $shortPrice, thumbnailUrl: $thumbnailUrl, title: $title)';
}

@immutable
class MapViewportResponse {
  const MapViewportResponse({
    required this.clusters,
    required this.mode,
    required this.pins,
    required this.totalInViewport,
    required this.zoom,
  });

  factory MapViewportResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MapViewportResponse(
      clusters: _asJsonList(data['clusters']).map<MapClusterDto>((Object? item0) => MapClusterDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      mode: ModeKey.fromJson(data['mode']),
      pins: _asJsonList(data['pins']).map<MapPinDto>((Object? item0) => MapPinDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      totalInViewport: (data['totalInViewport'] as num).toInt(),
      zoom: (data['zoom'] as num).toInt(),
    );
  }

  final List<MapClusterDto> clusters;
  final ModeKey mode;
  final List<MapPinDto> pins;
  final int totalInViewport;
  final int zoom;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clusters': clusters.map<Map<String, dynamic>>((MapClusterDto item0) => item0.toJson()).toList(growable: false),
    'mode': mode.toJson(),
    'pins': pins.map<Map<String, dynamic>>((MapPinDto item0) => item0.toJson()).toList(growable: false),
    'totalInViewport': totalInViewport,
    'zoom': zoom,
  };

  MapViewportResponse copyWith({
    List<MapClusterDto>? clusters,
    ModeKey? mode,
    List<MapPinDto>? pins,
    int? totalInViewport,
    int? zoom,
  }) => MapViewportResponse(
    clusters: clusters ?? this.clusters,
    mode: mode ?? this.mode,
    pins: pins ?? this.pins,
    totalInViewport: totalInViewport ?? this.totalInViewport,
    zoom: zoom ?? this.zoom,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MapViewportResponse &&
          _deepEquals.equals(other.clusters, clusters) &&
          other.mode == mode &&
          _deepEquals.equals(other.pins, pins) &&
          other.totalInViewport == totalInViewport &&
          other.zoom == zoom);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(clusters),
    mode,
    _deepEquals.hash(pins),
    totalInViewport,
    zoom,
  ]);

  @override
  String toString() => 'MapViewportResponse(clusters: $clusters, mode: $mode, pins: $pins, totalInViewport: $totalInViewport, zoom: $zoom)';
}

@immutable
class MarkConversationReadBody {
  const MarkConversationReadBody({
    required this.lastReadMessageId,
  });

  factory MarkConversationReadBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarkConversationReadBody(
      lastReadMessageId: data['lastReadMessageId'] as String,
    );
  }

  final String lastReadMessageId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'lastReadMessageId': lastReadMessageId,
  };

  MarkConversationReadBody copyWith({
    String? lastReadMessageId,
  }) => MarkConversationReadBody(
    lastReadMessageId: lastReadMessageId ?? this.lastReadMessageId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarkConversationReadBody &&
          other.lastReadMessageId == lastReadMessageId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    lastReadMessageId,
  ]);

  @override
  String toString() => 'MarkConversationReadBody(lastReadMessageId: $lastReadMessageId)';
}

@immutable
class MarkConversationReadResponse {
  const MarkConversationReadResponse({
    required this.conversationId,
    required this.lastReadMessageId,
    required this.unreadCount,
  });

  factory MarkConversationReadResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarkConversationReadResponse(
      conversationId: data['conversationId'] as String,
      lastReadMessageId: data['lastReadMessageId'] as String,
      unreadCount: (data['unreadCount'] as num).toInt(),
    );
  }

  final String conversationId;
  final String lastReadMessageId;
  final int unreadCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'conversationId': conversationId,
    'lastReadMessageId': lastReadMessageId,
    'unreadCount': unreadCount,
  };

  MarkConversationReadResponse copyWith({
    String? conversationId,
    String? lastReadMessageId,
    int? unreadCount,
  }) => MarkConversationReadResponse(
    conversationId: conversationId ?? this.conversationId,
    lastReadMessageId: lastReadMessageId ?? this.lastReadMessageId,
    unreadCount: unreadCount ?? this.unreadCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarkConversationReadResponse &&
          other.conversationId == conversationId &&
          other.lastReadMessageId == lastReadMessageId &&
          other.unreadCount == unreadCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    conversationId,
    lastReadMessageId,
    unreadCount,
  ]);

  @override
  String toString() => 'MarkConversationReadResponse(conversationId: $conversationId, lastReadMessageId: $lastReadMessageId, unreadCount: $unreadCount)';
}

@immutable
class MarkNotificationsReadBody {
  const MarkNotificationsReadBody({
    this.all,
    this.notificationIds,
  });

  factory MarkNotificationsReadBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarkNotificationsReadBody(
      all: data['all'] as bool?,
      notificationIds: data['notificationIds'] == null ? null : _asJsonList(data['notificationIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
    );
  }

  final bool? all;
  final List<String>? notificationIds;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (all != null) 'all': all,
    if (notificationIds != null) 'notificationIds': notificationIds,
  };

  MarkNotificationsReadBody copyWith({
    Object? all = _unset,
    Object? notificationIds = _unset,
  }) => MarkNotificationsReadBody(
    all: identical(all, _unset) ? this.all : all as bool?,
    notificationIds: identical(notificationIds, _unset) ? this.notificationIds : notificationIds as List<String>?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarkNotificationsReadBody &&
          other.all == all &&
          _deepEquals.equals(other.notificationIds, notificationIds));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    all,
    _deepEquals.hash(notificationIds),
  ]);

  @override
  String toString() => 'MarkNotificationsReadBody(all: $all, notificationIds: $notificationIds)';
}

@immutable
class MarkNotificationsReadResponse {
  const MarkNotificationsReadResponse({
    required this.markedCount,
    required this.unreadCount,
  });

  factory MarkNotificationsReadResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarkNotificationsReadResponse(
      markedCount: (data['markedCount'] as num).toInt(),
      unreadCount: (data['unreadCount'] as num).toInt(),
    );
  }

  final int markedCount;
  final int unreadCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'markedCount': markedCount,
    'unreadCount': unreadCount,
  };

  MarkNotificationsReadResponse copyWith({
    int? markedCount,
    int? unreadCount,
  }) => MarkNotificationsReadResponse(
    markedCount: markedCount ?? this.markedCount,
    unreadCount: unreadCount ?? this.unreadCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarkNotificationsReadResponse &&
          other.markedCount == markedCount &&
          other.unreadCount == unreadCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    markedCount,
    unreadCount,
  ]);

  @override
  String toString() => 'MarkNotificationsReadResponse(markedCount: $markedCount, unreadCount: $unreadCount)';
}

@immutable
class MarkSoldBody {
  const MarkSoldBody({
    this.buyerConversationId,
    this.channel = SoldChannel.selloxChat,
    this.expectedVersion,
    this.soldPriceInr,
  });

  factory MarkSoldBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarkSoldBody(
      buyerConversationId: data['buyerConversationId'] as String?,
      channel: data['channel'] == null ? SoldChannel.selloxChat : SoldChannel.fromJson(data['channel']),
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      soldPriceInr: (data['soldPriceInr'] as num?)?.toInt(),
    );
  }

  final String? buyerConversationId;
  final SoldChannel channel;
  final int? expectedVersion;
  final int? soldPriceInr;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (buyerConversationId != null) 'buyerConversationId': buyerConversationId,
    'channel': channel.toJson(),
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (soldPriceInr != null) 'soldPriceInr': soldPriceInr,
  };

  MarkSoldBody copyWith({
    Object? buyerConversationId = _unset,
    SoldChannel? channel,
    Object? expectedVersion = _unset,
    Object? soldPriceInr = _unset,
  }) => MarkSoldBody(
    buyerConversationId: identical(buyerConversationId, _unset) ? this.buyerConversationId : buyerConversationId as String?,
    channel: channel ?? this.channel,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    soldPriceInr: identical(soldPriceInr, _unset) ? this.soldPriceInr : soldPriceInr as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarkSoldBody &&
          other.buyerConversationId == buyerConversationId &&
          other.channel == channel &&
          other.expectedVersion == expectedVersion &&
          other.soldPriceInr == soldPriceInr);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    buyerConversationId,
    channel,
    expectedVersion,
    soldPriceInr,
  ]);

  @override
  String toString() => 'MarkSoldBody(buyerConversationId: $buyerConversationId, channel: $channel, expectedVersion: $expectedVersion, soldPriceInr: $soldPriceInr)';
}

@immutable
class MarketStatsDto {
  const MarketStatsDto({
    this.activeCount,
    this.avgDaysOnMarket,
    required this.categoryKey,
    required this.count,
    required this.insufficientSample,
    this.listingType,
    this.localityName,
    this.medianInr,
    this.p25Inr,
    this.p75Inr,
    this.pricePerUnit,
    this.soldCount,
    this.windowDays = 90,
  });

  factory MarketStatsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarketStatsDto(
      activeCount: (data['activeCount'] as num?)?.toInt(),
      avgDaysOnMarket: (data['avgDaysOnMarket'] as num?)?.toDouble(),
      categoryKey: data['categoryKey'] as String,
      count: (data['count'] as num).toInt(),
      insufficientSample: data['insufficientSample'] as bool,
      listingType: data['listingType'] == null ? null : ListingType.fromJson(data['listingType']),
      localityName: data['localityName'] as String?,
      medianInr: (data['medianInr'] as num?)?.toInt(),
      p25Inr: (data['p25Inr'] as num?)?.toInt(),
      p75Inr: (data['p75Inr'] as num?)?.toInt(),
      pricePerUnit: data['pricePerUnit'] == null ? null : MarketStatsPricePerUnitDto.fromJson(_asJsonMap(data['pricePerUnit'])),
      soldCount: (data['soldCount'] as num?)?.toInt(),
      windowDays: (data['windowDays'] as num?)?.toInt() ?? 90,
    );
  }

  final int? activeCount;
  final double? avgDaysOnMarket;
  final String categoryKey;
  final int count;
  final bool insufficientSample;
  final ListingType? listingType;
  final String? localityName;
  final int? medianInr;
  final int? p25Inr;
  final int? p75Inr;
  final MarketStatsPricePerUnitDto? pricePerUnit;
  final int? soldCount;
  final int windowDays;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (activeCount != null) 'activeCount': activeCount,
    'avgDaysOnMarket': avgDaysOnMarket,
    'categoryKey': categoryKey,
    'count': count,
    'insufficientSample': insufficientSample,
    if (listingType != null) 'listingType': listingType!.toJson(),
    if (localityName != null) 'localityName': localityName,
    'medianInr': medianInr,
    'p25Inr': p25Inr,
    'p75Inr': p75Inr,
    if (pricePerUnit != null) 'pricePerUnit': pricePerUnit!.toJson(),
    if (soldCount != null) 'soldCount': soldCount,
    'windowDays': windowDays,
  };

  MarketStatsDto copyWith({
    Object? activeCount = _unset,
    Object? avgDaysOnMarket = _unset,
    String? categoryKey,
    int? count,
    bool? insufficientSample,
    Object? listingType = _unset,
    Object? localityName = _unset,
    Object? medianInr = _unset,
    Object? p25Inr = _unset,
    Object? p75Inr = _unset,
    Object? pricePerUnit = _unset,
    Object? soldCount = _unset,
    int? windowDays,
  }) => MarketStatsDto(
    activeCount: identical(activeCount, _unset) ? this.activeCount : activeCount as int?,
    avgDaysOnMarket: identical(avgDaysOnMarket, _unset) ? this.avgDaysOnMarket : avgDaysOnMarket as double?,
    categoryKey: categoryKey ?? this.categoryKey,
    count: count ?? this.count,
    insufficientSample: insufficientSample ?? this.insufficientSample,
    listingType: identical(listingType, _unset) ? this.listingType : listingType as ListingType?,
    localityName: identical(localityName, _unset) ? this.localityName : localityName as String?,
    medianInr: identical(medianInr, _unset) ? this.medianInr : medianInr as int?,
    p25Inr: identical(p25Inr, _unset) ? this.p25Inr : p25Inr as int?,
    p75Inr: identical(p75Inr, _unset) ? this.p75Inr : p75Inr as int?,
    pricePerUnit: identical(pricePerUnit, _unset) ? this.pricePerUnit : pricePerUnit as MarketStatsPricePerUnitDto?,
    soldCount: identical(soldCount, _unset) ? this.soldCount : soldCount as int?,
    windowDays: windowDays ?? this.windowDays,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarketStatsDto &&
          other.activeCount == activeCount &&
          other.avgDaysOnMarket == avgDaysOnMarket &&
          other.categoryKey == categoryKey &&
          other.count == count &&
          other.insufficientSample == insufficientSample &&
          other.listingType == listingType &&
          other.localityName == localityName &&
          other.medianInr == medianInr &&
          other.p25Inr == p25Inr &&
          other.p75Inr == p75Inr &&
          other.pricePerUnit == pricePerUnit &&
          other.soldCount == soldCount &&
          other.windowDays == windowDays);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeCount,
    avgDaysOnMarket,
    categoryKey,
    count,
    insufficientSample,
    listingType,
    localityName,
    medianInr,
    p25Inr,
    p75Inr,
    pricePerUnit,
    soldCount,
    windowDays,
  ]);

  @override
  String toString() => 'MarketStatsDto(activeCount: $activeCount, avgDaysOnMarket: $avgDaysOnMarket, categoryKey: $categoryKey, count: $count, insufficientSample: $insufficientSample, listingType: $listingType, localityName: $localityName, medianInr: $medianInr, p25Inr: $p25Inr, p75Inr: $p75Inr, pricePerUnit: $pricePerUnit, soldCount: $soldCount, windowDays: $windowDays)';
}

@immutable
class MarketStatsPricePerUnitDto {
  const MarketStatsPricePerUnitDto({
    this.medianInr,
    this.p25Inr,
    this.p75Inr,
    required this.unit,
  });

  factory MarketStatsPricePerUnitDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MarketStatsPricePerUnitDto(
      medianInr: (data['medianInr'] as num?)?.toInt(),
      p25Inr: (data['p25Inr'] as num?)?.toInt(),
      p75Inr: (data['p75Inr'] as num?)?.toInt(),
      unit: data['unit'] as String,
    );
  }

  final int? medianInr;
  final int? p25Inr;
  final int? p75Inr;
  final String unit;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'medianInr': medianInr,
    'p25Inr': p25Inr,
    'p75Inr': p75Inr,
    'unit': unit,
  };

  MarketStatsPricePerUnitDto copyWith({
    Object? medianInr = _unset,
    Object? p25Inr = _unset,
    Object? p75Inr = _unset,
    String? unit,
  }) => MarketStatsPricePerUnitDto(
    medianInr: identical(medianInr, _unset) ? this.medianInr : medianInr as int?,
    p25Inr: identical(p25Inr, _unset) ? this.p25Inr : p25Inr as int?,
    p75Inr: identical(p75Inr, _unset) ? this.p75Inr : p75Inr as int?,
    unit: unit ?? this.unit,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MarketStatsPricePerUnitDto &&
          other.medianInr == medianInr &&
          other.p25Inr == p25Inr &&
          other.p75Inr == p75Inr &&
          other.unit == unit);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    medianInr,
    p25Inr,
    p75Inr,
    unit,
  ]);

  @override
  String toString() => 'MarketStatsPricePerUnitDto(medianInr: $medianInr, p25Inr: $p25Inr, p75Inr: $p75Inr, unit: $unit)';
}

@immutable
class MaskedCallInitiateRequest {
  const MaskedCallInitiateRequest({
    this.conversationId,
    this.listingId,
  });

  factory MaskedCallInitiateRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MaskedCallInitiateRequest(
      conversationId: data['conversationId'] as String?,
      listingId: data['listingId'] as String?,
    );
  }

  final String? conversationId;
  final String? listingId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (conversationId != null) 'conversationId': conversationId,
    if (listingId != null) 'listingId': listingId,
  };

  MaskedCallInitiateRequest copyWith({
    Object? conversationId = _unset,
    Object? listingId = _unset,
  }) => MaskedCallInitiateRequest(
    conversationId: identical(conversationId, _unset) ? this.conversationId : conversationId as String?,
    listingId: identical(listingId, _unset) ? this.listingId : listingId as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MaskedCallInitiateRequest &&
          other.conversationId == conversationId &&
          other.listingId == listingId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    conversationId,
    listingId,
  ]);

  @override
  String toString() => 'MaskedCallInitiateRequest(conversationId: $conversationId, listingId: $listingId)';
}

@immutable
class MaskedCallResponse {
  const MaskedCallResponse({
    required this.callId,
    required this.expiresAt,
    required this.maskedNumber,
    this.providerRef,
    required this.status,
  });

  factory MaskedCallResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MaskedCallResponse(
      callId: data['callId'] as String,
      expiresAt: data['expiresAt'] as String,
      maskedNumber: data['maskedNumber'] as String,
      providerRef: data['providerRef'] as String?,
      status: MaskedCallStatus.fromJson(data['status']),
    );
  }

  final String callId;
  final String expiresAt;
  final String maskedNumber;
  final String? providerRef;
  final MaskedCallStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'callId': callId,
    'expiresAt': expiresAt,
    'maskedNumber': maskedNumber,
    if (providerRef != null) 'providerRef': providerRef,
    'status': status.toJson(),
  };

  MaskedCallResponse copyWith({
    String? callId,
    String? expiresAt,
    String? maskedNumber,
    Object? providerRef = _unset,
    MaskedCallStatus? status,
  }) => MaskedCallResponse(
    callId: callId ?? this.callId,
    expiresAt: expiresAt ?? this.expiresAt,
    maskedNumber: maskedNumber ?? this.maskedNumber,
    providerRef: identical(providerRef, _unset) ? this.providerRef : providerRef as String?,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MaskedCallResponse &&
          other.callId == callId &&
          other.expiresAt == expiresAt &&
          other.maskedNumber == maskedNumber &&
          other.providerRef == providerRef &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    callId,
    expiresAt,
    maskedNumber,
    providerRef,
    status,
  ]);

  @override
  String toString() => 'MaskedCallResponse(callId: $callId, expiresAt: $expiresAt, maskedNumber: $maskedNumber, providerRef: $providerRef, status: $status)';
}

@immutable
class McpAuditEntryDto {
  const McpAuditEntryDto({
    this.clientName,
    required this.createdAt,
    required this.durationMs,
    this.errorCode,
    required this.id,
    this.resultCount,
    required this.scopesUsed,
    required this.status,
    this.tokenKind,
    required this.tool,
  });

  factory McpAuditEntryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return McpAuditEntryDto(
      clientName: data['clientName'] as String?,
      createdAt: data['createdAt'] as String,
      durationMs: (data['durationMs'] as num).toInt(),
      errorCode: data['errorCode'] == null ? null : ErrorCode.fromJson(data['errorCode']),
      id: data['id'] as String,
      resultCount: (data['resultCount'] as num?)?.toInt(),
      scopesUsed: _asJsonList(data['scopesUsed']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      status: McpAuditStatus.fromJson(data['status']),
      tokenKind: data['tokenKind'] == null ? null : ApiTokenKind.fromJson(data['tokenKind']),
      tool: data['tool'] as String,
    );
  }

  final String? clientName;
  final String createdAt;
  final int durationMs;
  final ErrorCode? errorCode;
  final String id;
  final int? resultCount;
  final List<McpScope> scopesUsed;
  final McpAuditStatus status;
  final ApiTokenKind? tokenKind;
  final String tool;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clientName': clientName,
    'createdAt': createdAt,
    'durationMs': durationMs,
    if (errorCode != null) 'errorCode': errorCode!.toJson(),
    'id': id,
    'resultCount': resultCount,
    'scopesUsed': scopesUsed.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    'status': status.toJson(),
    'tokenKind': tokenKind?.toJson(),
    'tool': tool,
  };

  McpAuditEntryDto copyWith({
    Object? clientName = _unset,
    String? createdAt,
    int? durationMs,
    Object? errorCode = _unset,
    String? id,
    Object? resultCount = _unset,
    List<McpScope>? scopesUsed,
    McpAuditStatus? status,
    Object? tokenKind = _unset,
    String? tool,
  }) => McpAuditEntryDto(
    clientName: identical(clientName, _unset) ? this.clientName : clientName as String?,
    createdAt: createdAt ?? this.createdAt,
    durationMs: durationMs ?? this.durationMs,
    errorCode: identical(errorCode, _unset) ? this.errorCode : errorCode as ErrorCode?,
    id: id ?? this.id,
    resultCount: identical(resultCount, _unset) ? this.resultCount : resultCount as int?,
    scopesUsed: scopesUsed ?? this.scopesUsed,
    status: status ?? this.status,
    tokenKind: identical(tokenKind, _unset) ? this.tokenKind : tokenKind as ApiTokenKind?,
    tool: tool ?? this.tool,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is McpAuditEntryDto &&
          other.clientName == clientName &&
          other.createdAt == createdAt &&
          other.durationMs == durationMs &&
          other.errorCode == errorCode &&
          other.id == id &&
          other.resultCount == resultCount &&
          _deepEquals.equals(other.scopesUsed, scopesUsed) &&
          other.status == status &&
          other.tokenKind == tokenKind &&
          other.tool == tool);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientName,
    createdAt,
    durationMs,
    errorCode,
    id,
    resultCount,
    _deepEquals.hash(scopesUsed),
    status,
    tokenKind,
    tool,
  ]);

  @override
  String toString() => 'McpAuditEntryDto(clientName: $clientName, createdAt: $createdAt, durationMs: $durationMs, errorCode: $errorCode, id: $id, resultCount: $resultCount, scopesUsed: $scopesUsed, status: $status, tokenKind: $tokenKind, tool: $tool)';
}

@immutable
class McpClientPoliciesListResponse {
  const McpClientPoliciesListResponse({
    required this.policies,
  });

  factory McpClientPoliciesListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return McpClientPoliciesListResponse(
      policies: _asJsonList(data['policies']).map<McpClientPolicyDto>((Object? item0) => McpClientPolicyDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<McpClientPolicyDto> policies;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'policies': policies.map<Map<String, dynamic>>((McpClientPolicyDto item0) => item0.toJson()).toList(growable: false),
  };

  McpClientPoliciesListResponse copyWith({
    List<McpClientPolicyDto>? policies,
  }) => McpClientPoliciesListResponse(
    policies: policies ?? this.policies,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is McpClientPoliciesListResponse &&
          _deepEquals.equals(other.policies, policies));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(policies),
  ]);

  @override
  String toString() => 'McpClientPoliciesListResponse(policies: $policies)';
}

@immutable
class McpClientPolicyDto {
  const McpClientPolicyDto({
    required this.clientId,
    required this.clientName,
    required this.defaultRule,
    this.grantedScopes = const <McpScope>[],
    this.kindOverrides,
    required this.updatedAt,
  });

  factory McpClientPolicyDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return McpClientPolicyDto(
      clientId: data['clientId'] as String,
      clientName: data['clientName'] as String,
      defaultRule: McpClientApprovalRule.fromJson(data['defaultRule']),
      grantedScopes: data['grantedScopes'] == null ? const <McpScope>[] : _asJsonList(data['grantedScopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      kindOverrides: data['kindOverrides'] == null ? null : McpClientPolicyDtoKindOverrides.fromJson(_asJsonMap(data['kindOverrides'])),
      updatedAt: data['updatedAt'] as String,
    );
  }

  final String clientId;
  final String clientName;
  final McpClientApprovalRule defaultRule;
  final List<McpScope> grantedScopes;
  final McpClientPolicyDtoKindOverrides? kindOverrides;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'clientId': clientId,
    'clientName': clientName,
    'defaultRule': defaultRule.toJson(),
    'grantedScopes': grantedScopes.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    if (kindOverrides != null) 'kindOverrides': kindOverrides!.toJson(),
    'updatedAt': updatedAt,
  };

  McpClientPolicyDto copyWith({
    String? clientId,
    String? clientName,
    McpClientApprovalRule? defaultRule,
    List<McpScope>? grantedScopes,
    Object? kindOverrides = _unset,
    String? updatedAt,
  }) => McpClientPolicyDto(
    clientId: clientId ?? this.clientId,
    clientName: clientName ?? this.clientName,
    defaultRule: defaultRule ?? this.defaultRule,
    grantedScopes: grantedScopes ?? this.grantedScopes,
    kindOverrides: identical(kindOverrides, _unset) ? this.kindOverrides : kindOverrides as McpClientPolicyDtoKindOverrides?,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is McpClientPolicyDto &&
          other.clientId == clientId &&
          other.clientName == clientName &&
          other.defaultRule == defaultRule &&
          _deepEquals.equals(other.grantedScopes, grantedScopes) &&
          other.kindOverrides == kindOverrides &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    clientName,
    defaultRule,
    _deepEquals.hash(grantedScopes),
    kindOverrides,
    updatedAt,
  ]);

  @override
  String toString() => 'McpClientPolicyDto(clientId: $clientId, clientName: $clientName, defaultRule: $defaultRule, grantedScopes: $grantedScopes, kindOverrides: $kindOverrides, updatedAt: $updatedAt)';
}

@immutable
class McpClientPolicyDtoKindOverrides {
  const McpClientPolicyDtoKindOverrides({
    this.askQuestion,
    this.markSold,
    this.publishListing,
    this.renewListing,
    this.sendMessage,
    this.sendOffer,
    this.updateListing,
  });

  factory McpClientPolicyDtoKindOverrides.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return McpClientPolicyDtoKindOverrides(
      askQuestion: data['ASK_QUESTION'] == null ? null : McpClientApprovalRule.fromJson(data['ASK_QUESTION']),
      markSold: data['MARK_SOLD'] == null ? null : McpClientApprovalRule.fromJson(data['MARK_SOLD']),
      publishListing: data['PUBLISH_LISTING'] == null ? null : McpClientApprovalRule.fromJson(data['PUBLISH_LISTING']),
      renewListing: data['RENEW_LISTING'] == null ? null : McpClientApprovalRule.fromJson(data['RENEW_LISTING']),
      sendMessage: data['SEND_MESSAGE'] == null ? null : McpClientApprovalRule.fromJson(data['SEND_MESSAGE']),
      sendOffer: data['SEND_OFFER'] == null ? null : McpClientApprovalRule.fromJson(data['SEND_OFFER']),
      updateListing: data['UPDATE_LISTING'] == null ? null : McpClientApprovalRule.fromJson(data['UPDATE_LISTING']),
    );
  }

  final McpClientApprovalRule? askQuestion;
  final McpClientApprovalRule? markSold;
  final McpClientApprovalRule? publishListing;
  final McpClientApprovalRule? renewListing;
  final McpClientApprovalRule? sendMessage;
  final McpClientApprovalRule? sendOffer;
  final McpClientApprovalRule? updateListing;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (askQuestion != null) 'ASK_QUESTION': askQuestion!.toJson(),
    if (markSold != null) 'MARK_SOLD': markSold!.toJson(),
    if (publishListing != null) 'PUBLISH_LISTING': publishListing!.toJson(),
    if (renewListing != null) 'RENEW_LISTING': renewListing!.toJson(),
    if (sendMessage != null) 'SEND_MESSAGE': sendMessage!.toJson(),
    if (sendOffer != null) 'SEND_OFFER': sendOffer!.toJson(),
    if (updateListing != null) 'UPDATE_LISTING': updateListing!.toJson(),
  };

  McpClientPolicyDtoKindOverrides copyWith({
    Object? askQuestion = _unset,
    Object? markSold = _unset,
    Object? publishListing = _unset,
    Object? renewListing = _unset,
    Object? sendMessage = _unset,
    Object? sendOffer = _unset,
    Object? updateListing = _unset,
  }) => McpClientPolicyDtoKindOverrides(
    askQuestion: identical(askQuestion, _unset) ? this.askQuestion : askQuestion as McpClientApprovalRule?,
    markSold: identical(markSold, _unset) ? this.markSold : markSold as McpClientApprovalRule?,
    publishListing: identical(publishListing, _unset) ? this.publishListing : publishListing as McpClientApprovalRule?,
    renewListing: identical(renewListing, _unset) ? this.renewListing : renewListing as McpClientApprovalRule?,
    sendMessage: identical(sendMessage, _unset) ? this.sendMessage : sendMessage as McpClientApprovalRule?,
    sendOffer: identical(sendOffer, _unset) ? this.sendOffer : sendOffer as McpClientApprovalRule?,
    updateListing: identical(updateListing, _unset) ? this.updateListing : updateListing as McpClientApprovalRule?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is McpClientPolicyDtoKindOverrides &&
          other.askQuestion == askQuestion &&
          other.markSold == markSold &&
          other.publishListing == publishListing &&
          other.renewListing == renewListing &&
          other.sendMessage == sendMessage &&
          other.sendOffer == sendOffer &&
          other.updateListing == updateListing);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    askQuestion,
    markSold,
    publishListing,
    renewListing,
    sendMessage,
    sendOffer,
    updateListing,
  ]);

  @override
  String toString() => 'McpClientPolicyDtoKindOverrides(askQuestion: $askQuestion, markSold: $markSold, publishListing: $publishListing, renewListing: $renewListing, sendMessage: $sendMessage, sendOffer: $sendOffer, updateListing: $updateListing)';
}

@immutable
class McpQuotaSummaryDto {
  const McpQuotaSummaryDto({
    required this.dailyLimit,
    required this.dailyUsed,
    this.exportsDailyLimitRows = 2000,
    this.exportsUsedRows = 0,
    required this.resetAt,
    required this.tier,
  });

  factory McpQuotaSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return McpQuotaSummaryDto(
      dailyLimit: (data['dailyLimit'] as num).toInt(),
      dailyUsed: (data['dailyUsed'] as num).toInt(),
      exportsDailyLimitRows: (data['exportsDailyLimitRows'] as num?)?.toInt() ?? 2000,
      exportsUsedRows: (data['exportsUsedRows'] as num?)?.toInt() ?? 0,
      resetAt: data['resetAt'] as String,
      tier: QuotaTier.fromJson(data['tier']),
    );
  }

  final int dailyLimit;
  final int dailyUsed;
  final int exportsDailyLimitRows;
  final int exportsUsedRows;
  final String resetAt;
  final QuotaTier tier;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'dailyLimit': dailyLimit,
    'dailyUsed': dailyUsed,
    'exportsDailyLimitRows': exportsDailyLimitRows,
    'exportsUsedRows': exportsUsedRows,
    'resetAt': resetAt,
    'tier': tier.toJson(),
  };

  McpQuotaSummaryDto copyWith({
    int? dailyLimit,
    int? dailyUsed,
    int? exportsDailyLimitRows,
    int? exportsUsedRows,
    String? resetAt,
    QuotaTier? tier,
  }) => McpQuotaSummaryDto(
    dailyLimit: dailyLimit ?? this.dailyLimit,
    dailyUsed: dailyUsed ?? this.dailyUsed,
    exportsDailyLimitRows: exportsDailyLimitRows ?? this.exportsDailyLimitRows,
    exportsUsedRows: exportsUsedRows ?? this.exportsUsedRows,
    resetAt: resetAt ?? this.resetAt,
    tier: tier ?? this.tier,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is McpQuotaSummaryDto &&
          other.dailyLimit == dailyLimit &&
          other.dailyUsed == dailyUsed &&
          other.exportsDailyLimitRows == exportsDailyLimitRows &&
          other.exportsUsedRows == exportsUsedRows &&
          other.resetAt == resetAt &&
          other.tier == tier);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    dailyLimit,
    dailyUsed,
    exportsDailyLimitRows,
    exportsUsedRows,
    resetAt,
    tier,
  ]);

  @override
  String toString() => 'McpQuotaSummaryDto(dailyLimit: $dailyLimit, dailyUsed: $dailyUsed, exportsDailyLimitRows: $exportsDailyLimitRows, exportsUsedRows: $exportsUsedRows, resetAt: $resetAt, tier: $tier)';
}

@immutable
class McpStatusDto {
  const McpStatusDto({
    required this.activePatCount,
    this.allowedScopes,
    required this.connectedOauthClientsCount,
    this.maxActivePatLimit = 10,
    required this.mcpEndpointUrl,
    required this.oauthEnabled,
    required this.quota,
    required this.serverStatus,
    required this.writesEnabled,
  });

  factory McpStatusDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return McpStatusDto(
      activePatCount: (data['activePatCount'] as num).toInt(),
      allowedScopes: data['allowedScopes'] == null ? null : _asJsonList(data['allowedScopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      connectedOauthClientsCount: (data['connectedOauthClientsCount'] as num).toInt(),
      maxActivePatLimit: (data['maxActivePatLimit'] as num?)?.toInt() ?? 10,
      mcpEndpointUrl: data['mcpEndpointUrl'] as String,
      oauthEnabled: data['oauthEnabled'] as bool,
      quota: McpQuotaSummaryDto.fromJson(_asJsonMap(data['quota'])),
      serverStatus: McpServerHealth.fromJson(data['serverStatus']),
      writesEnabled: data['writesEnabled'] as bool,
    );
  }

  final int activePatCount;
  final List<McpScope>? allowedScopes;
  final int connectedOauthClientsCount;
  final int maxActivePatLimit;
  final String mcpEndpointUrl;
  final bool oauthEnabled;
  final McpQuotaSummaryDto quota;
  final McpServerHealth serverStatus;
  final bool writesEnabled;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activePatCount': activePatCount,
    if (allowedScopes != null) 'allowedScopes': allowedScopes!.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    'connectedOauthClientsCount': connectedOauthClientsCount,
    'maxActivePatLimit': maxActivePatLimit,
    'mcpEndpointUrl': mcpEndpointUrl,
    'oauthEnabled': oauthEnabled,
    'quota': quota.toJson(),
    'serverStatus': serverStatus.toJson(),
    'writesEnabled': writesEnabled,
  };

  McpStatusDto copyWith({
    int? activePatCount,
    Object? allowedScopes = _unset,
    int? connectedOauthClientsCount,
    int? maxActivePatLimit,
    String? mcpEndpointUrl,
    bool? oauthEnabled,
    McpQuotaSummaryDto? quota,
    McpServerHealth? serverStatus,
    bool? writesEnabled,
  }) => McpStatusDto(
    activePatCount: activePatCount ?? this.activePatCount,
    allowedScopes: identical(allowedScopes, _unset) ? this.allowedScopes : allowedScopes as List<McpScope>?,
    connectedOauthClientsCount: connectedOauthClientsCount ?? this.connectedOauthClientsCount,
    maxActivePatLimit: maxActivePatLimit ?? this.maxActivePatLimit,
    mcpEndpointUrl: mcpEndpointUrl ?? this.mcpEndpointUrl,
    oauthEnabled: oauthEnabled ?? this.oauthEnabled,
    quota: quota ?? this.quota,
    serverStatus: serverStatus ?? this.serverStatus,
    writesEnabled: writesEnabled ?? this.writesEnabled,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is McpStatusDto &&
          other.activePatCount == activePatCount &&
          _deepEquals.equals(other.allowedScopes, allowedScopes) &&
          other.connectedOauthClientsCount == connectedOauthClientsCount &&
          other.maxActivePatLimit == maxActivePatLimit &&
          other.mcpEndpointUrl == mcpEndpointUrl &&
          other.oauthEnabled == oauthEnabled &&
          other.quota == quota &&
          other.serverStatus == serverStatus &&
          other.writesEnabled == writesEnabled);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activePatCount,
    _deepEquals.hash(allowedScopes),
    connectedOauthClientsCount,
    maxActivePatLimit,
    mcpEndpointUrl,
    oauthEnabled,
    quota,
    serverStatus,
    writesEnabled,
  ]);

  @override
  String toString() => 'McpStatusDto(activePatCount: $activePatCount, allowedScopes: $allowedScopes, connectedOauthClientsCount: $connectedOauthClientsCount, maxActivePatLimit: $maxActivePatLimit, mcpEndpointUrl: $mcpEndpointUrl, oauthEnabled: $oauthEnabled, quota: $quota, serverStatus: $serverStatus, writesEnabled: $writesEnabled)';
}

@immutable
class MeBoostsResponse {
  const MeBoostsResponse({
    required this.active,
    required this.history,
  });

  factory MeBoostsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MeBoostsResponse(
      active: _asJsonList(data['active']).map<ActiveBoostSummaryDto>((Object? item0) => ActiveBoostSummaryDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      history: _asJsonList(data['history']).map<ActiveBoostSummaryDto>((Object? item0) => ActiveBoostSummaryDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<ActiveBoostSummaryDto> active;
  final List<ActiveBoostSummaryDto> history;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'active': active.map<Map<String, dynamic>>((ActiveBoostSummaryDto item0) => item0.toJson()).toList(growable: false),
    'history': history.map<Map<String, dynamic>>((ActiveBoostSummaryDto item0) => item0.toJson()).toList(growable: false),
  };

  MeBoostsResponse copyWith({
    List<ActiveBoostSummaryDto>? active,
    List<ActiveBoostSummaryDto>? history,
  }) => MeBoostsResponse(
    active: active ?? this.active,
    history: history ?? this.history,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MeBoostsResponse &&
          _deepEquals.equals(other.active, active) &&
          _deepEquals.equals(other.history, history));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(active),
    _deepEquals.hash(history),
  ]);

  @override
  String toString() => 'MeBoostsResponse(active: $active, history: $history)';
}

@immutable
class MediaVariants {
  const MediaVariants({
    this.card720,
    this.full1440,
    this.poster720,
    this.thumb320,
    this.video720p,
  });

  factory MediaVariants.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MediaVariants(
      card720: data['card720'] as String?,
      full1440: data['full1440'] as String?,
      poster720: data['poster720'] as String?,
      thumb320: data['thumb320'] as String?,
      video720p: data['video720p'] as String?,
    );
  }

  final String? card720;
  final String? full1440;
  final String? poster720;
  final String? thumb320;
  final String? video720p;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'card720': card720,
    'full1440': full1440,
    if (poster720 != null) 'poster720': poster720,
    'thumb320': thumb320,
    if (video720p != null) 'video720p': video720p,
  };

  MediaVariants copyWith({
    Object? card720 = _unset,
    Object? full1440 = _unset,
    Object? poster720 = _unset,
    Object? thumb320 = _unset,
    Object? video720p = _unset,
  }) => MediaVariants(
    card720: identical(card720, _unset) ? this.card720 : card720 as String?,
    full1440: identical(full1440, _unset) ? this.full1440 : full1440 as String?,
    poster720: identical(poster720, _unset) ? this.poster720 : poster720 as String?,
    thumb320: identical(thumb320, _unset) ? this.thumb320 : thumb320 as String?,
    video720p: identical(video720p, _unset) ? this.video720p : video720p as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MediaVariants &&
          other.card720 == card720 &&
          other.full1440 == full1440 &&
          other.poster720 == poster720 &&
          other.thumb320 == thumb320 &&
          other.video720p == video720p);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    card720,
    full1440,
    poster720,
    thumb320,
    video720p,
  ]);

  @override
  String toString() => 'MediaVariants(card720: $card720, full1440: $full1440, poster720: $poster720, thumb320: $thumb320, video720p: $video720p)';
}

@immutable
class MessageDto {
  const MessageDto({
    this.body,
    this.clientTempId,
    required this.conversationId,
    required this.createdAt,
    required this.id,
    this.media,
    this.offer,
    this.riskWarnings = const <MessageRiskWarningDto>[],
    this.senderId,
    required this.type,
    this.visit,
  });

  factory MessageDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MessageDto(
      body: data['body'] as String?,
      clientTempId: data['clientTempId'] as String?,
      conversationId: data['conversationId'] as String,
      createdAt: data['createdAt'] as String,
      id: data['id'] as String,
      media: data['media'] == null ? null : ListingMediaDto.fromJson(_asJsonMap(data['media'])),
      offer: data['offer'] == null ? null : OfferSummaryDto.fromJson(_asJsonMap(data['offer'])),
      riskWarnings: data['riskWarnings'] == null ? const <MessageRiskWarningDto>[] : _asJsonList(data['riskWarnings']).map<MessageRiskWarningDto>((Object? item0) => MessageRiskWarningDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      senderId: data['senderId'] as String?,
      type: MessageKind.fromJson(data['type']),
      visit: data['visit'] == null ? null : VisitSummaryDto.fromJson(_asJsonMap(data['visit'])),
    );
  }

  final String? body;
  final String? clientTempId;
  final String conversationId;
  final String createdAt;
  final String id;
  final ListingMediaDto? media;
  final OfferSummaryDto? offer;
  final List<MessageRiskWarningDto> riskWarnings;
  final String? senderId;
  final MessageKind type;
  final VisitSummaryDto? visit;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'body': body,
    if (clientTempId != null) 'clientTempId': clientTempId,
    'conversationId': conversationId,
    'createdAt': createdAt,
    'id': id,
    if (media != null) 'media': media!.toJson(),
    if (offer != null) 'offer': offer!.toJson(),
    'riskWarnings': riskWarnings.map<Map<String, dynamic>>((MessageRiskWarningDto item0) => item0.toJson()).toList(growable: false),
    'senderId': senderId,
    'type': type.toJson(),
    if (visit != null) 'visit': visit!.toJson(),
  };

  MessageDto copyWith({
    Object? body = _unset,
    Object? clientTempId = _unset,
    String? conversationId,
    String? createdAt,
    String? id,
    Object? media = _unset,
    Object? offer = _unset,
    List<MessageRiskWarningDto>? riskWarnings,
    Object? senderId = _unset,
    MessageKind? type,
    Object? visit = _unset,
  }) => MessageDto(
    body: identical(body, _unset) ? this.body : body as String?,
    clientTempId: identical(clientTempId, _unset) ? this.clientTempId : clientTempId as String?,
    conversationId: conversationId ?? this.conversationId,
    createdAt: createdAt ?? this.createdAt,
    id: id ?? this.id,
    media: identical(media, _unset) ? this.media : media as ListingMediaDto?,
    offer: identical(offer, _unset) ? this.offer : offer as OfferSummaryDto?,
    riskWarnings: riskWarnings ?? this.riskWarnings,
    senderId: identical(senderId, _unset) ? this.senderId : senderId as String?,
    type: type ?? this.type,
    visit: identical(visit, _unset) ? this.visit : visit as VisitSummaryDto?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MessageDto &&
          other.body == body &&
          other.clientTempId == clientTempId &&
          other.conversationId == conversationId &&
          other.createdAt == createdAt &&
          other.id == id &&
          other.media == media &&
          other.offer == offer &&
          _deepEquals.equals(other.riskWarnings, riskWarnings) &&
          other.senderId == senderId &&
          other.type == type &&
          other.visit == visit);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    body,
    clientTempId,
    conversationId,
    createdAt,
    id,
    media,
    offer,
    _deepEquals.hash(riskWarnings),
    senderId,
    type,
    visit,
  ]);

  @override
  String toString() => 'MessageDto(body: $body, clientTempId: $clientTempId, conversationId: $conversationId, createdAt: $createdAt, id: $id, media: $media, offer: $offer, riskWarnings: $riskWarnings, senderId: $senderId, type: $type, visit: $visit)';
}

@immutable
class MessageRiskWarningDto {
  const MessageRiskWarningDto({
    required this.bannerText,
    required this.signal,
  });

  factory MessageRiskWarningDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MessageRiskWarningDto(
      bannerText: data['bannerText'] as String,
      signal: RiskSignalType.fromJson(data['signal']),
    );
  }

  final String bannerText;
  final RiskSignalType signal;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'bannerText': bannerText,
    'signal': signal.toJson(),
  };

  MessageRiskWarningDto copyWith({
    String? bannerText,
    RiskSignalType? signal,
  }) => MessageRiskWarningDto(
    bannerText: bannerText ?? this.bannerText,
    signal: signal ?? this.signal,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MessageRiskWarningDto &&
          other.bannerText == bannerText &&
          other.signal == signal);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    bannerText,
    signal,
  ]);

  @override
  String toString() => 'MessageRiskWarningDto(bannerText: $bannerText, signal: $signal)';
}

@immutable
class MetaFeatureFlagsDto {
  const MetaFeatureFlagsDto({
    required this.aiListingDraft,
    required this.boosts,
    required this.fairPriceBands,
    required this.maskedCalls,
    required this.mcpWrites,
    this.paidBoosts,
    this.referralBoosts,
    required this.structuredOffers,
    required this.videoUploads,
    required this.visits,
  });

  factory MetaFeatureFlagsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MetaFeatureFlagsDto(
      aiListingDraft: data['aiListingDraft'] as bool,
      boosts: data['boosts'] as bool,
      fairPriceBands: data['fairPriceBands'] as bool,
      maskedCalls: data['maskedCalls'] as bool,
      mcpWrites: data['mcpWrites'] as bool,
      paidBoosts: data['paidBoosts'] as bool?,
      referralBoosts: data['referralBoosts'] as bool?,
      structuredOffers: data['structuredOffers'] as bool,
      videoUploads: data['videoUploads'] as bool,
      visits: data['visits'] as bool,
    );
  }

  final bool aiListingDraft;
  final bool boosts;
  final bool fairPriceBands;
  final bool maskedCalls;
  final bool mcpWrites;
  final bool? paidBoosts;
  final bool? referralBoosts;
  final bool structuredOffers;
  final bool videoUploads;
  final bool visits;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'aiListingDraft': aiListingDraft,
    'boosts': boosts,
    'fairPriceBands': fairPriceBands,
    'maskedCalls': maskedCalls,
    'mcpWrites': mcpWrites,
    if (paidBoosts != null) 'paidBoosts': paidBoosts,
    if (referralBoosts != null) 'referralBoosts': referralBoosts,
    'structuredOffers': structuredOffers,
    'videoUploads': videoUploads,
    'visits': visits,
  };

  MetaFeatureFlagsDto copyWith({
    bool? aiListingDraft,
    bool? boosts,
    bool? fairPriceBands,
    bool? maskedCalls,
    bool? mcpWrites,
    Object? paidBoosts = _unset,
    Object? referralBoosts = _unset,
    bool? structuredOffers,
    bool? videoUploads,
    bool? visits,
  }) => MetaFeatureFlagsDto(
    aiListingDraft: aiListingDraft ?? this.aiListingDraft,
    boosts: boosts ?? this.boosts,
    fairPriceBands: fairPriceBands ?? this.fairPriceBands,
    maskedCalls: maskedCalls ?? this.maskedCalls,
    mcpWrites: mcpWrites ?? this.mcpWrites,
    paidBoosts: identical(paidBoosts, _unset) ? this.paidBoosts : paidBoosts as bool?,
    referralBoosts: identical(referralBoosts, _unset) ? this.referralBoosts : referralBoosts as bool?,
    structuredOffers: structuredOffers ?? this.structuredOffers,
    videoUploads: videoUploads ?? this.videoUploads,
    visits: visits ?? this.visits,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaFeatureFlagsDto &&
          other.aiListingDraft == aiListingDraft &&
          other.boosts == boosts &&
          other.fairPriceBands == fairPriceBands &&
          other.maskedCalls == maskedCalls &&
          other.mcpWrites == mcpWrites &&
          other.paidBoosts == paidBoosts &&
          other.referralBoosts == referralBoosts &&
          other.structuredOffers == structuredOffers &&
          other.videoUploads == videoUploads &&
          other.visits == visits);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    aiListingDraft,
    boosts,
    fairPriceBands,
    maskedCalls,
    mcpWrites,
    paidBoosts,
    referralBoosts,
    structuredOffers,
    videoUploads,
    visits,
  ]);

  @override
  String toString() => 'MetaFeatureFlagsDto(aiListingDraft: $aiListingDraft, boosts: $boosts, fairPriceBands: $fairPriceBands, maskedCalls: $maskedCalls, mcpWrites: $mcpWrites, paidBoosts: $paidBoosts, referralBoosts: $referralBoosts, structuredOffers: $structuredOffers, videoUploads: $videoUploads, visits: $visits)';
}

@immutable
class MetaLegalDto {
  const MetaLegalDto({
    this.communityGuidelines,
    required this.grievanceOfficer,
    required this.jurisdiction,
    required this.privacyPolicy,
    required this.termsOfService,
  });

  factory MetaLegalDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MetaLegalDto(
      communityGuidelines: data['communityGuidelines'] == null ? null : LegalDocumentLinkDto.fromJson(_asJsonMap(data['communityGuidelines'])),
      grievanceOfficer: GrievanceOfficerDto.fromJson(_asJsonMap(data['grievanceOfficer'])),
      jurisdiction: LocalizedText.fromJson(_asJsonMap(data['jurisdiction'])),
      privacyPolicy: LegalDocumentLinkDto.fromJson(_asJsonMap(data['privacyPolicy'])),
      termsOfService: LegalDocumentLinkDto.fromJson(_asJsonMap(data['termsOfService'])),
    );
  }

  final LegalDocumentLinkDto? communityGuidelines;
  final GrievanceOfficerDto grievanceOfficer;
  final LocalizedText jurisdiction;
  final LegalDocumentLinkDto privacyPolicy;
  final LegalDocumentLinkDto termsOfService;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (communityGuidelines != null) 'communityGuidelines': communityGuidelines!.toJson(),
    'grievanceOfficer': grievanceOfficer.toJson(),
    'jurisdiction': jurisdiction.toJson(),
    'privacyPolicy': privacyPolicy.toJson(),
    'termsOfService': termsOfService.toJson(),
  };

  MetaLegalDto copyWith({
    Object? communityGuidelines = _unset,
    GrievanceOfficerDto? grievanceOfficer,
    LocalizedText? jurisdiction,
    LegalDocumentLinkDto? privacyPolicy,
    LegalDocumentLinkDto? termsOfService,
  }) => MetaLegalDto(
    communityGuidelines: identical(communityGuidelines, _unset) ? this.communityGuidelines : communityGuidelines as LegalDocumentLinkDto?,
    grievanceOfficer: grievanceOfficer ?? this.grievanceOfficer,
    jurisdiction: jurisdiction ?? this.jurisdiction,
    privacyPolicy: privacyPolicy ?? this.privacyPolicy,
    termsOfService: termsOfService ?? this.termsOfService,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaLegalDto &&
          other.communityGuidelines == communityGuidelines &&
          other.grievanceOfficer == grievanceOfficer &&
          other.jurisdiction == jurisdiction &&
          other.privacyPolicy == privacyPolicy &&
          other.termsOfService == termsOfService);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    communityGuidelines,
    grievanceOfficer,
    jurisdiction,
    privacyPolicy,
    termsOfService,
  ]);

  @override
  String toString() => 'MetaLegalDto(communityGuidelines: $communityGuidelines, grievanceOfficer: $grievanceOfficer, jurisdiction: $jurisdiction, privacyPolicy: $privacyPolicy, termsOfService: $termsOfService)';
}

@immutable
class MetaLimitsDto {
  const MetaLimitsDto({
    required this.maxActiveListingsFree,
    required this.maxActiveListingsPro,
    required this.maxImageBytes,
    required this.maxPhotosPerListing,
    required this.maxVideoBytes,
  });

  factory MetaLimitsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MetaLimitsDto(
      maxActiveListingsFree: (data['maxActiveListingsFree'] as num).toInt(),
      maxActiveListingsPro: (data['maxActiveListingsPro'] as num).toInt(),
      maxImageBytes: (data['maxImageBytes'] as num).toInt(),
      maxPhotosPerListing: (data['maxPhotosPerListing'] as num).toInt(),
      maxVideoBytes: (data['maxVideoBytes'] as num).toInt(),
    );
  }

  final int maxActiveListingsFree;
  final int maxActiveListingsPro;
  final int maxImageBytes;
  final int maxPhotosPerListing;
  final int maxVideoBytes;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'maxActiveListingsFree': maxActiveListingsFree,
    'maxActiveListingsPro': maxActiveListingsPro,
    'maxImageBytes': maxImageBytes,
    'maxPhotosPerListing': maxPhotosPerListing,
    'maxVideoBytes': maxVideoBytes,
  };

  MetaLimitsDto copyWith({
    int? maxActiveListingsFree,
    int? maxActiveListingsPro,
    int? maxImageBytes,
    int? maxPhotosPerListing,
    int? maxVideoBytes,
  }) => MetaLimitsDto(
    maxActiveListingsFree: maxActiveListingsFree ?? this.maxActiveListingsFree,
    maxActiveListingsPro: maxActiveListingsPro ?? this.maxActiveListingsPro,
    maxImageBytes: maxImageBytes ?? this.maxImageBytes,
    maxPhotosPerListing: maxPhotosPerListing ?? this.maxPhotosPerListing,
    maxVideoBytes: maxVideoBytes ?? this.maxVideoBytes,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaLimitsDto &&
          other.maxActiveListingsFree == maxActiveListingsFree &&
          other.maxActiveListingsPro == maxActiveListingsPro &&
          other.maxImageBytes == maxImageBytes &&
          other.maxPhotosPerListing == maxPhotosPerListing &&
          other.maxVideoBytes == maxVideoBytes);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    maxActiveListingsFree,
    maxActiveListingsPro,
    maxImageBytes,
    maxPhotosPerListing,
    maxVideoBytes,
  ]);

  @override
  String toString() => 'MetaLimitsDto(maxActiveListingsFree: $maxActiveListingsFree, maxActiveListingsPro: $maxActiveListingsPro, maxImageBytes: $maxImageBytes, maxPhotosPerListing: $maxPhotosPerListing, maxVideoBytes: $maxVideoBytes)';
}

@immutable
class MetaMapConfigDto {
  const MetaMapConfigDto({
    required this.attribution,
    this.darkTileUrl,
    required this.defaultCenter,
    required this.defaultZoom,
    required this.tileUrl,
  });

  factory MetaMapConfigDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MetaMapConfigDto(
      attribution: data['attribution'] as String,
      darkTileUrl: data['darkTileUrl'] as String?,
      defaultCenter: GeoPoint.fromJson(_asJsonMap(data['defaultCenter'])),
      defaultZoom: (data['defaultZoom'] as num).toInt(),
      tileUrl: data['tileUrl'] as String,
    );
  }

  final String attribution;
  final String? darkTileUrl;
  final GeoPoint defaultCenter;
  final int defaultZoom;
  final String tileUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'attribution': attribution,
    if (darkTileUrl != null) 'darkTileUrl': darkTileUrl,
    'defaultCenter': defaultCenter.toJson(),
    'defaultZoom': defaultZoom,
    'tileUrl': tileUrl,
  };

  MetaMapConfigDto copyWith({
    String? attribution,
    Object? darkTileUrl = _unset,
    GeoPoint? defaultCenter,
    int? defaultZoom,
    String? tileUrl,
  }) => MetaMapConfigDto(
    attribution: attribution ?? this.attribution,
    darkTileUrl: identical(darkTileUrl, _unset) ? this.darkTileUrl : darkTileUrl as String?,
    defaultCenter: defaultCenter ?? this.defaultCenter,
    defaultZoom: defaultZoom ?? this.defaultZoom,
    tileUrl: tileUrl ?? this.tileUrl,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaMapConfigDto &&
          other.attribution == attribution &&
          other.darkTileUrl == darkTileUrl &&
          other.defaultCenter == defaultCenter &&
          other.defaultZoom == defaultZoom &&
          other.tileUrl == tileUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    attribution,
    darkTileUrl,
    defaultCenter,
    defaultZoom,
    tileUrl,
  ]);

  @override
  String toString() => 'MetaMapConfigDto(attribution: $attribution, darkTileUrl: $darkTileUrl, defaultCenter: $defaultCenter, defaultZoom: $defaultZoom, tileUrl: $tileUrl)';
}

@immutable
class MetaServiceAreaDto {
  const MetaServiceAreaDto({
    required this.browseRestricted,
    required this.sellAllowedDistricts,
  });

  factory MetaServiceAreaDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MetaServiceAreaDto(
      browseRestricted: data['browseRestricted'] as bool,
      sellAllowedDistricts: _asJsonList(data['sellAllowedDistricts']).map<String>((Object? item0) => item0 as String).toList(growable: false),
    );
  }

  final bool browseRestricted;
  final List<String> sellAllowedDistricts;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'browseRestricted': browseRestricted,
    'sellAllowedDistricts': sellAllowedDistricts,
  };

  MetaServiceAreaDto copyWith({
    bool? browseRestricted,
    List<String>? sellAllowedDistricts,
  }) => MetaServiceAreaDto(
    browseRestricted: browseRestricted ?? this.browseRestricted,
    sellAllowedDistricts: sellAllowedDistricts ?? this.sellAllowedDistricts,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaServiceAreaDto &&
          other.browseRestricted == browseRestricted &&
          _deepEquals.equals(other.sellAllowedDistricts, sellAllowedDistricts));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    browseRestricted,
    _deepEquals.hash(sellAllowedDistricts),
  ]);

  @override
  String toString() => 'MetaServiceAreaDto(browseRestricted: $browseRestricted, sellAllowedDistricts: $sellAllowedDistricts)';
}

@immutable
class MetaVersionDto {
  const MetaVersionDto({
    required this.features,
    required this.forceUpdate,
    required this.latestVersion,
    required this.limits,
    required this.map,
    required this.minSupportedVersion,
    required this.serviceArea,
  });

  factory MetaVersionDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return MetaVersionDto(
      features: MetaFeatureFlagsDto.fromJson(_asJsonMap(data['features'])),
      forceUpdate: data['forceUpdate'] as bool,
      latestVersion: PlatformVersionMapDto.fromJson(_asJsonMap(data['latestVersion'])),
      limits: MetaLimitsDto.fromJson(_asJsonMap(data['limits'])),
      map: MetaMapConfigDto.fromJson(_asJsonMap(data['map'])),
      minSupportedVersion: PlatformVersionMapDto.fromJson(_asJsonMap(data['minSupportedVersion'])),
      serviceArea: MetaServiceAreaDto.fromJson(_asJsonMap(data['serviceArea'])),
    );
  }

  final MetaFeatureFlagsDto features;
  final bool forceUpdate;
  final PlatformVersionMapDto latestVersion;
  final MetaLimitsDto limits;
  final MetaMapConfigDto map;
  final PlatformVersionMapDto minSupportedVersion;
  final MetaServiceAreaDto serviceArea;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'features': features.toJson(),
    'forceUpdate': forceUpdate,
    'latestVersion': latestVersion.toJson(),
    'limits': limits.toJson(),
    'map': map.toJson(),
    'minSupportedVersion': minSupportedVersion.toJson(),
    'serviceArea': serviceArea.toJson(),
  };

  MetaVersionDto copyWith({
    MetaFeatureFlagsDto? features,
    bool? forceUpdate,
    PlatformVersionMapDto? latestVersion,
    MetaLimitsDto? limits,
    MetaMapConfigDto? map,
    PlatformVersionMapDto? minSupportedVersion,
    MetaServiceAreaDto? serviceArea,
  }) => MetaVersionDto(
    features: features ?? this.features,
    forceUpdate: forceUpdate ?? this.forceUpdate,
    latestVersion: latestVersion ?? this.latestVersion,
    limits: limits ?? this.limits,
    map: map ?? this.map,
    minSupportedVersion: minSupportedVersion ?? this.minSupportedVersion,
    serviceArea: serviceArea ?? this.serviceArea,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is MetaVersionDto &&
          other.features == features &&
          other.forceUpdate == forceUpdate &&
          other.latestVersion == latestVersion &&
          other.limits == limits &&
          other.map == map &&
          other.minSupportedVersion == minSupportedVersion &&
          other.serviceArea == serviceArea);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    features,
    forceUpdate,
    latestVersion,
    limits,
    map,
    minSupportedVersion,
    serviceArea,
  ]);

  @override
  String toString() => 'MetaVersionDto(features: $features, forceUpdate: $forceUpdate, latestVersion: $latestVersion, limits: $limits, map: $map, minSupportedVersion: $minSupportedVersion, serviceArea: $serviceArea)';
}

@immutable
class ModeSummaryDto {
  const ModeSummaryDto({
    required this.defaultRadiusKm,
    required this.displayOrder,
    required this.enabled,
    required this.iconKey,
    required this.isVirtual,
    required this.key,
    required this.name,
    required this.names,
    required this.themePrimary,
  });

  factory ModeSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModeSummaryDto(
      defaultRadiusKm: (data['defaultRadiusKm'] as num).toInt(),
      displayOrder: (data['displayOrder'] as num).toInt(),
      enabled: data['enabled'] as bool,
      iconKey: data['iconKey'] as String,
      isVirtual: data['isVirtual'] as bool,
      key: ModeKey.fromJson(data['key']),
      name: data['name'] as String,
      names: LocalizedText.fromJson(_asJsonMap(data['names'])),
      themePrimary: data['themePrimary'] as String,
    );
  }

  final int defaultRadiusKm;
  final int displayOrder;
  final bool enabled;
  final String iconKey;
  final bool isVirtual;
  final ModeKey key;
  final String name;
  final LocalizedText names;
  final String themePrimary;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'defaultRadiusKm': defaultRadiusKm,
    'displayOrder': displayOrder,
    'enabled': enabled,
    'iconKey': iconKey,
    'isVirtual': isVirtual,
    'key': key.toJson(),
    'name': name,
    'names': names.toJson(),
    'themePrimary': themePrimary,
  };

  ModeSummaryDto copyWith({
    int? defaultRadiusKm,
    int? displayOrder,
    bool? enabled,
    String? iconKey,
    bool? isVirtual,
    ModeKey? key,
    String? name,
    LocalizedText? names,
    String? themePrimary,
  }) => ModeSummaryDto(
    defaultRadiusKm: defaultRadiusKm ?? this.defaultRadiusKm,
    displayOrder: displayOrder ?? this.displayOrder,
    enabled: enabled ?? this.enabled,
    iconKey: iconKey ?? this.iconKey,
    isVirtual: isVirtual ?? this.isVirtual,
    key: key ?? this.key,
    name: name ?? this.name,
    names: names ?? this.names,
    themePrimary: themePrimary ?? this.themePrimary,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModeSummaryDto &&
          other.defaultRadiusKm == defaultRadiusKm &&
          other.displayOrder == displayOrder &&
          other.enabled == enabled &&
          other.iconKey == iconKey &&
          other.isVirtual == isVirtual &&
          other.key == key &&
          other.name == name &&
          other.names == names &&
          other.themePrimary == themePrimary);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    defaultRadiusKm,
    displayOrder,
    enabled,
    iconKey,
    isVirtual,
    key,
    name,
    names,
    themePrimary,
  ]);

  @override
  String toString() => 'ModeSummaryDto(defaultRadiusKm: $defaultRadiusKm, displayOrder: $displayOrder, enabled: $enabled, iconKey: $iconKey, isVirtual: $isVirtual, key: $key, name: $name, names: $names, themePrimary: $themePrimary)';
}

@immutable
class ModerateListingBody {
  const ModerateListingBody({
    required this.action,
    this.note,
    required this.reasonCode,
    this.resolveReportIds,
  });

  factory ModerateListingBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerateListingBody(
      action: ListingModerationAction.fromJson(data['action']),
      note: data['note'] as String?,
      reasonCode: data['reasonCode'] as String,
      resolveReportIds: data['resolveReportIds'] == null ? null : _asJsonList(data['resolveReportIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
    );
  }

  final ListingModerationAction action;
  final String? note;
  final String reasonCode;
  final List<String>? resolveReportIds;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'action': action.toJson(),
    if (note != null) 'note': note,
    'reasonCode': reasonCode,
    if (resolveReportIds != null) 'resolveReportIds': resolveReportIds,
  };

  ModerateListingBody copyWith({
    ListingModerationAction? action,
    Object? note = _unset,
    String? reasonCode,
    Object? resolveReportIds = _unset,
  }) => ModerateListingBody(
    action: action ?? this.action,
    note: identical(note, _unset) ? this.note : note as String?,
    reasonCode: reasonCode ?? this.reasonCode,
    resolveReportIds: identical(resolveReportIds, _unset) ? this.resolveReportIds : resolveReportIds as List<String>?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerateListingBody &&
          other.action == action &&
          other.note == note &&
          other.reasonCode == reasonCode &&
          _deepEquals.equals(other.resolveReportIds, resolveReportIds));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    action,
    note,
    reasonCode,
    _deepEquals.hash(resolveReportIds),
  ]);

  @override
  String toString() => 'ModerateListingBody(action: $action, note: $note, reasonCode: $reasonCode, resolveReportIds: $resolveReportIds)';
}

@immutable
class ModerateListingResponse {
  const ModerateListingResponse({
    required this.listingId,
    required this.moderationActionId,
    required this.newStatus,
  });

  factory ModerateListingResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerateListingResponse(
      listingId: data['listingId'] as String,
      moderationActionId: data['moderationActionId'] as String,
      newStatus: ListingStatus.fromJson(data['newStatus']),
    );
  }

  final String listingId;
  final String moderationActionId;
  final ListingStatus newStatus;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'listingId': listingId,
    'moderationActionId': moderationActionId,
    'newStatus': newStatus.toJson(),
  };

  ModerateListingResponse copyWith({
    String? listingId,
    String? moderationActionId,
    ListingStatus? newStatus,
  }) => ModerateListingResponse(
    listingId: listingId ?? this.listingId,
    moderationActionId: moderationActionId ?? this.moderationActionId,
    newStatus: newStatus ?? this.newStatus,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerateListingResponse &&
          other.listingId == listingId &&
          other.moderationActionId == moderationActionId &&
          other.newStatus == newStatus);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    listingId,
    moderationActionId,
    newStatus,
  ]);

  @override
  String toString() => 'ModerateListingResponse(listingId: $listingId, moderationActionId: $moderationActionId, newStatus: $newStatus)';
}

@immutable
class ModerationAppealDto {
  const ModerationAppealDto({
    this.actionCreatedAt,
    this.actionType,
    required this.appellantId,
    required this.createdAt,
    this.decidedAt,
    this.decisionNote,
    this.evidenceMediaIds = const <String>[],
    required this.id,
    this.isTier4PermanentBan = false,
    required this.moderationActionId,
    required this.originalModeratorId,
    this.reasonCode,
    required this.reasonText,
    this.reviewerId,
    required this.status,
    this.targetId,
    this.targetType,
    required this.updatedAt,
    this.version = 1,
  });

  factory ModerationAppealDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerationAppealDto(
      actionCreatedAt: data['actionCreatedAt'] as String?,
      actionType: data['actionType'] == null ? null : ModerationActionType.fromJson(data['actionType']),
      appellantId: data['appellantId'] as String,
      createdAt: data['createdAt'] as String,
      decidedAt: data['decidedAt'] as String?,
      decisionNote: data['decisionNote'] as String?,
      evidenceMediaIds: data['evidenceMediaIds'] == null ? const <String>[] : _asJsonList(data['evidenceMediaIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      id: data['id'] as String,
      isTier4PermanentBan: (data['isTier4PermanentBan'] as bool?) ?? false,
      moderationActionId: data['moderationActionId'] as String,
      originalModeratorId: data['originalModeratorId'] as String,
      reasonCode: data['reasonCode'] as String?,
      reasonText: data['reasonText'] as String,
      reviewerId: data['reviewerId'] as String?,
      status: AppealStatus.fromJson(data['status']),
      targetId: data['targetId'] as String?,
      targetType: data['targetType'] == null ? null : ReportTargetType.fromJson(data['targetType']),
      updatedAt: data['updatedAt'] as String,
      version: (data['version'] as num?)?.toInt() ?? 1,
    );
  }

  final String? actionCreatedAt;
  final ModerationActionType? actionType;
  final String appellantId;
  final String createdAt;
  final String? decidedAt;
  final String? decisionNote;
  final List<String> evidenceMediaIds;
  final String id;
  final bool isTier4PermanentBan;
  final String moderationActionId;
  final String originalModeratorId;
  final String? reasonCode;
  final String reasonText;
  final String? reviewerId;
  final AppealStatus status;
  final String? targetId;
  final ReportTargetType? targetType;
  final String updatedAt;
  final int version;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (actionCreatedAt != null) 'actionCreatedAt': actionCreatedAt,
    if (actionType != null) 'actionType': actionType!.toJson(),
    'appellantId': appellantId,
    'createdAt': createdAt,
    'decidedAt': decidedAt,
    'decisionNote': decisionNote,
    'evidenceMediaIds': evidenceMediaIds,
    'id': id,
    'isTier4PermanentBan': isTier4PermanentBan,
    'moderationActionId': moderationActionId,
    'originalModeratorId': originalModeratorId,
    if (reasonCode != null) 'reasonCode': reasonCode,
    'reasonText': reasonText,
    'reviewerId': reviewerId,
    'status': status.toJson(),
    if (targetId != null) 'targetId': targetId,
    if (targetType != null) 'targetType': targetType!.toJson(),
    'updatedAt': updatedAt,
    'version': version,
  };

  ModerationAppealDto copyWith({
    Object? actionCreatedAt = _unset,
    Object? actionType = _unset,
    String? appellantId,
    String? createdAt,
    Object? decidedAt = _unset,
    Object? decisionNote = _unset,
    List<String>? evidenceMediaIds,
    String? id,
    bool? isTier4PermanentBan,
    String? moderationActionId,
    String? originalModeratorId,
    Object? reasonCode = _unset,
    String? reasonText,
    Object? reviewerId = _unset,
    AppealStatus? status,
    Object? targetId = _unset,
    Object? targetType = _unset,
    String? updatedAt,
    int? version,
  }) => ModerationAppealDto(
    actionCreatedAt: identical(actionCreatedAt, _unset) ? this.actionCreatedAt : actionCreatedAt as String?,
    actionType: identical(actionType, _unset) ? this.actionType : actionType as ModerationActionType?,
    appellantId: appellantId ?? this.appellantId,
    createdAt: createdAt ?? this.createdAt,
    decidedAt: identical(decidedAt, _unset) ? this.decidedAt : decidedAt as String?,
    decisionNote: identical(decisionNote, _unset) ? this.decisionNote : decisionNote as String?,
    evidenceMediaIds: evidenceMediaIds ?? this.evidenceMediaIds,
    id: id ?? this.id,
    isTier4PermanentBan: isTier4PermanentBan ?? this.isTier4PermanentBan,
    moderationActionId: moderationActionId ?? this.moderationActionId,
    originalModeratorId: originalModeratorId ?? this.originalModeratorId,
    reasonCode: identical(reasonCode, _unset) ? this.reasonCode : reasonCode as String?,
    reasonText: reasonText ?? this.reasonText,
    reviewerId: identical(reviewerId, _unset) ? this.reviewerId : reviewerId as String?,
    status: status ?? this.status,
    targetId: identical(targetId, _unset) ? this.targetId : targetId as String?,
    targetType: identical(targetType, _unset) ? this.targetType : targetType as ReportTargetType?,
    updatedAt: updatedAt ?? this.updatedAt,
    version: version ?? this.version,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerationAppealDto &&
          other.actionCreatedAt == actionCreatedAt &&
          other.actionType == actionType &&
          other.appellantId == appellantId &&
          other.createdAt == createdAt &&
          other.decidedAt == decidedAt &&
          other.decisionNote == decisionNote &&
          _deepEquals.equals(other.evidenceMediaIds, evidenceMediaIds) &&
          other.id == id &&
          other.isTier4PermanentBan == isTier4PermanentBan &&
          other.moderationActionId == moderationActionId &&
          other.originalModeratorId == originalModeratorId &&
          other.reasonCode == reasonCode &&
          other.reasonText == reasonText &&
          other.reviewerId == reviewerId &&
          other.status == status &&
          other.targetId == targetId &&
          other.targetType == targetType &&
          other.updatedAt == updatedAt &&
          other.version == version);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    actionCreatedAt,
    actionType,
    appellantId,
    createdAt,
    decidedAt,
    decisionNote,
    _deepEquals.hash(evidenceMediaIds),
    id,
    isTier4PermanentBan,
    moderationActionId,
    originalModeratorId,
    reasonCode,
    reasonText,
    reviewerId,
    status,
    targetId,
    targetType,
    updatedAt,
    version,
  ]);

  @override
  String toString() => 'ModerationAppealDto(actionCreatedAt: $actionCreatedAt, actionType: $actionType, appellantId: $appellantId, createdAt: $createdAt, decidedAt: $decidedAt, decisionNote: $decisionNote, evidenceMediaIds: $evidenceMediaIds, id: $id, isTier4PermanentBan: $isTier4PermanentBan, moderationActionId: $moderationActionId, originalModeratorId: $originalModeratorId, reasonCode: $reasonCode, reasonText: $reasonText, reviewerId: $reviewerId, status: $status, targetId: $targetId, targetType: $targetType, updatedAt: $updatedAt, version: $version)';
}

@immutable
class ModerationListingSnapshotDto {
  const ModerationListingSnapshotDto({
    required this.categoryKey,
    required this.createdAt,
    required this.district,
    required this.id,
    this.isPromoted = false,
    required this.listingType,
    required this.localityName,
    required this.modeKey,
    required this.priceInr,
    required this.publicCode,
    required this.publicLocation,
    this.publishedAt,
    required this.status,
    this.thumbnailUrl,
    required this.title,
  });

  factory ModerationListingSnapshotDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerationListingSnapshotDto(
      categoryKey: data['categoryKey'] as String,
      createdAt: data['createdAt'] as String,
      district: data['district'] as String,
      id: data['id'] as String,
      isPromoted: (data['isPromoted'] as bool?) ?? false,
      listingType: ListingType.fromJson(data['listingType']),
      localityName: data['localityName'] as String,
      modeKey: ModeKey.fromJson(data['modeKey']),
      priceInr: (data['priceInr'] as num).toInt(),
      publicCode: data['publicCode'] as String,
      publicLocation: GeoPoint.fromJson(_asJsonMap(data['publicLocation'])),
      publishedAt: data['publishedAt'] as String?,
      status: ListingStatus.fromJson(data['status']),
      thumbnailUrl: data['thumbnailUrl'] as String?,
      title: data['title'] as String,
    );
  }

  final String categoryKey;
  final String createdAt;
  final String district;
  final String id;
  final bool isPromoted;
  final ListingType listingType;
  final String localityName;
  final ModeKey modeKey;
  final int priceInr;
  final String publicCode;
  final GeoPoint publicLocation;
  final String? publishedAt;
  final ListingStatus status;
  final String? thumbnailUrl;
  final String title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'categoryKey': categoryKey,
    'createdAt': createdAt,
    'district': district,
    'id': id,
    'isPromoted': isPromoted,
    'listingType': listingType.toJson(),
    'localityName': localityName,
    'modeKey': modeKey.toJson(),
    'priceInr': priceInr,
    'publicCode': publicCode,
    'publicLocation': publicLocation.toJson(),
    'publishedAt': publishedAt,
    'status': status.toJson(),
    'thumbnailUrl': thumbnailUrl,
    'title': title,
  };

  ModerationListingSnapshotDto copyWith({
    String? categoryKey,
    String? createdAt,
    String? district,
    String? id,
    bool? isPromoted,
    ListingType? listingType,
    String? localityName,
    ModeKey? modeKey,
    int? priceInr,
    String? publicCode,
    GeoPoint? publicLocation,
    Object? publishedAt = _unset,
    ListingStatus? status,
    Object? thumbnailUrl = _unset,
    String? title,
  }) => ModerationListingSnapshotDto(
    categoryKey: categoryKey ?? this.categoryKey,
    createdAt: createdAt ?? this.createdAt,
    district: district ?? this.district,
    id: id ?? this.id,
    isPromoted: isPromoted ?? this.isPromoted,
    listingType: listingType ?? this.listingType,
    localityName: localityName ?? this.localityName,
    modeKey: modeKey ?? this.modeKey,
    priceInr: priceInr ?? this.priceInr,
    publicCode: publicCode ?? this.publicCode,
    publicLocation: publicLocation ?? this.publicLocation,
    publishedAt: identical(publishedAt, _unset) ? this.publishedAt : publishedAt as String?,
    status: status ?? this.status,
    thumbnailUrl: identical(thumbnailUrl, _unset) ? this.thumbnailUrl : thumbnailUrl as String?,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerationListingSnapshotDto &&
          other.categoryKey == categoryKey &&
          other.createdAt == createdAt &&
          other.district == district &&
          other.id == id &&
          other.isPromoted == isPromoted &&
          other.listingType == listingType &&
          other.localityName == localityName &&
          other.modeKey == modeKey &&
          other.priceInr == priceInr &&
          other.publicCode == publicCode &&
          other.publicLocation == publicLocation &&
          other.publishedAt == publishedAt &&
          other.status == status &&
          other.thumbnailUrl == thumbnailUrl &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    categoryKey,
    createdAt,
    district,
    id,
    isPromoted,
    listingType,
    localityName,
    modeKey,
    priceInr,
    publicCode,
    publicLocation,
    publishedAt,
    status,
    thumbnailUrl,
    title,
  ]);

  @override
  String toString() => 'ModerationListingSnapshotDto(categoryKey: $categoryKey, createdAt: $createdAt, district: $district, id: $id, isPromoted: $isPromoted, listingType: $listingType, localityName: $localityName, modeKey: $modeKey, priceInr: $priceInr, publicCode: $publicCode, publicLocation: $publicLocation, publishedAt: $publishedAt, status: $status, thumbnailUrl: $thumbnailUrl, title: $title)';
}

@immutable
class ModerationQueueItemDto {
  const ModerationQueueItemDto({
    this.hasOpenAppeal = false,
    required this.highestRiskScore,
    required this.listing,
    required this.openReportCount,
    required this.openReports,
    required this.priorityScore,
    required this.queuedSince,
    required this.riskLevel,
    required this.riskSignals,
    required this.seller,
    this.verifiedReportCount = 0,
  });

  factory ModerationQueueItemDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerationQueueItemDto(
      hasOpenAppeal: (data['hasOpenAppeal'] as bool?) ?? false,
      highestRiskScore: (data['highestRiskScore'] as num).toInt(),
      listing: ModerationListingSnapshotDto.fromJson(_asJsonMap(data['listing'])),
      openReportCount: (data['openReportCount'] as num).toInt(),
      openReports: _asJsonList(data['openReports']).map<ModerationReportSummaryDto>((Object? item0) => ModerationReportSummaryDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      priorityScore: (data['priorityScore'] as num).toDouble(),
      queuedSince: data['queuedSince'] as String,
      riskLevel: RiskLevel.fromJson(data['riskLevel']),
      riskSignals: _asJsonList(data['riskSignals']).map<ModerationRiskSignalSummaryDto>((Object? item0) => ModerationRiskSignalSummaryDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      seller: ModerationSellerSummaryDto.fromJson(_asJsonMap(data['seller'])),
      verifiedReportCount: (data['verifiedReportCount'] as num?)?.toInt() ?? 0,
    );
  }

  final bool hasOpenAppeal;
  final int highestRiskScore;
  final ModerationListingSnapshotDto listing;
  final int openReportCount;
  final List<ModerationReportSummaryDto> openReports;
  final double priorityScore;
  final String queuedSince;
  final RiskLevel riskLevel;
  final List<ModerationRiskSignalSummaryDto> riskSignals;
  final ModerationSellerSummaryDto seller;
  final int verifiedReportCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'hasOpenAppeal': hasOpenAppeal,
    'highestRiskScore': highestRiskScore,
    'listing': listing.toJson(),
    'openReportCount': openReportCount,
    'openReports': openReports.map<Map<String, dynamic>>((ModerationReportSummaryDto item0) => item0.toJson()).toList(growable: false),
    'priorityScore': priorityScore,
    'queuedSince': queuedSince,
    'riskLevel': riskLevel.toJson(),
    'riskSignals': riskSignals.map<Map<String, dynamic>>((ModerationRiskSignalSummaryDto item0) => item0.toJson()).toList(growable: false),
    'seller': seller.toJson(),
    'verifiedReportCount': verifiedReportCount,
  };

  ModerationQueueItemDto copyWith({
    bool? hasOpenAppeal,
    int? highestRiskScore,
    ModerationListingSnapshotDto? listing,
    int? openReportCount,
    List<ModerationReportSummaryDto>? openReports,
    double? priorityScore,
    String? queuedSince,
    RiskLevel? riskLevel,
    List<ModerationRiskSignalSummaryDto>? riskSignals,
    ModerationSellerSummaryDto? seller,
    int? verifiedReportCount,
  }) => ModerationQueueItemDto(
    hasOpenAppeal: hasOpenAppeal ?? this.hasOpenAppeal,
    highestRiskScore: highestRiskScore ?? this.highestRiskScore,
    listing: listing ?? this.listing,
    openReportCount: openReportCount ?? this.openReportCount,
    openReports: openReports ?? this.openReports,
    priorityScore: priorityScore ?? this.priorityScore,
    queuedSince: queuedSince ?? this.queuedSince,
    riskLevel: riskLevel ?? this.riskLevel,
    riskSignals: riskSignals ?? this.riskSignals,
    seller: seller ?? this.seller,
    verifiedReportCount: verifiedReportCount ?? this.verifiedReportCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerationQueueItemDto &&
          other.hasOpenAppeal == hasOpenAppeal &&
          other.highestRiskScore == highestRiskScore &&
          other.listing == listing &&
          other.openReportCount == openReportCount &&
          _deepEquals.equals(other.openReports, openReports) &&
          other.priorityScore == priorityScore &&
          other.queuedSince == queuedSince &&
          other.riskLevel == riskLevel &&
          _deepEquals.equals(other.riskSignals, riskSignals) &&
          other.seller == seller &&
          other.verifiedReportCount == verifiedReportCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    hasOpenAppeal,
    highestRiskScore,
    listing,
    openReportCount,
    _deepEquals.hash(openReports),
    priorityScore,
    queuedSince,
    riskLevel,
    _deepEquals.hash(riskSignals),
    seller,
    verifiedReportCount,
  ]);

  @override
  String toString() => 'ModerationQueueItemDto(hasOpenAppeal: $hasOpenAppeal, highestRiskScore: $highestRiskScore, listing: $listing, openReportCount: $openReportCount, openReports: $openReports, priorityScore: $priorityScore, queuedSince: $queuedSince, riskLevel: $riskLevel, riskSignals: $riskSignals, seller: $seller, verifiedReportCount: $verifiedReportCount)';
}

@immutable
class ModerationReportSummaryDto {
  const ModerationReportSummaryDto({
    required this.createdAt,
    this.details,
    required this.id,
    required this.reason,
    required this.reporterId,
    required this.status,
  });

  factory ModerationReportSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerationReportSummaryDto(
      createdAt: data['createdAt'] as String,
      details: data['details'] as String?,
      id: data['id'] as String,
      reason: ReportReason.fromJson(data['reason']),
      reporterId: data['reporterId'] as String,
      status: ReportStatus.fromJson(data['status']),
    );
  }

  final String createdAt;
  final String? details;
  final String id;
  final ReportReason reason;
  final String reporterId;
  final ReportStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'createdAt': createdAt,
    'details': details,
    'id': id,
    'reason': reason.toJson(),
    'reporterId': reporterId,
    'status': status.toJson(),
  };

  ModerationReportSummaryDto copyWith({
    String? createdAt,
    Object? details = _unset,
    String? id,
    ReportReason? reason,
    String? reporterId,
    ReportStatus? status,
  }) => ModerationReportSummaryDto(
    createdAt: createdAt ?? this.createdAt,
    details: identical(details, _unset) ? this.details : details as String?,
    id: id ?? this.id,
    reason: reason ?? this.reason,
    reporterId: reporterId ?? this.reporterId,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerationReportSummaryDto &&
          other.createdAt == createdAt &&
          other.details == details &&
          other.id == id &&
          other.reason == reason &&
          other.reporterId == reporterId &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    details,
    id,
    reason,
    reporterId,
    status,
  ]);

  @override
  String toString() => 'ModerationReportSummaryDto(createdAt: $createdAt, details: $details, id: $id, reason: $reason, reporterId: $reporterId, status: $status)';
}

@immutable
class ModerationRiskSignalSummaryDto {
  const ModerationRiskSignalSummaryDto({
    required this.createdAt,
    this.details = const <String, dynamic>{},
    required this.id,
    required this.riskLevel,
    required this.score,
    required this.signalType,
  });

  factory ModerationRiskSignalSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerationRiskSignalSummaryDto(
      createdAt: data['createdAt'] as String,
      details: data['details'] == null ? const <String, dynamic>{} : _asJsonMap(data['details']),
      id: data['id'] as String,
      riskLevel: RiskLevel.fromJson(data['riskLevel']),
      score: (data['score'] as num).toInt(),
      signalType: RiskSignalType.fromJson(data['signalType']),
    );
  }

  final String createdAt;
  final Map<String, dynamic> details;
  final String id;
  final RiskLevel riskLevel;
  final int score;
  final RiskSignalType signalType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'createdAt': createdAt,
    'details': details,
    'id': id,
    'riskLevel': riskLevel.toJson(),
    'score': score,
    'signalType': signalType.toJson(),
  };

  ModerationRiskSignalSummaryDto copyWith({
    String? createdAt,
    Map<String, dynamic>? details,
    String? id,
    RiskLevel? riskLevel,
    int? score,
    RiskSignalType? signalType,
  }) => ModerationRiskSignalSummaryDto(
    createdAt: createdAt ?? this.createdAt,
    details: details ?? this.details,
    id: id ?? this.id,
    riskLevel: riskLevel ?? this.riskLevel,
    score: score ?? this.score,
    signalType: signalType ?? this.signalType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerationRiskSignalSummaryDto &&
          other.createdAt == createdAt &&
          _deepEquals.equals(other.details, details) &&
          other.id == id &&
          other.riskLevel == riskLevel &&
          other.score == score &&
          other.signalType == signalType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    _deepEquals.hash(details),
    id,
    riskLevel,
    score,
    signalType,
  ]);

  @override
  String toString() => 'ModerationRiskSignalSummaryDto(createdAt: $createdAt, details: $details, id: $id, riskLevel: $riskLevel, score: $score, signalType: $signalType)';
}

@immutable
class ModerationSellerSummaryDto {
  const ModerationSellerSummaryDto({
    required this.createdAt,
    required this.displayName,
    required this.id,
    required this.status,
    required this.strikeCount60d,
    required this.trustScore,
    required this.verifications,
  });

  factory ModerationSellerSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ModerationSellerSummaryDto(
      createdAt: data['createdAt'] as String,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      status: UserStatus.fromJson(data['status']),
      strikeCount60d: (data['strikeCount60d'] as num).toInt(),
      trustScore: (data['trustScore'] as num).toInt(),
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String createdAt;
  final String displayName;
  final String id;
  final UserStatus status;
  final int strikeCount60d;
  final int trustScore;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'createdAt': createdAt,
    'displayName': displayName,
    'id': id,
    'status': status.toJson(),
    'strikeCount60d': strikeCount60d,
    'trustScore': trustScore,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  ModerationSellerSummaryDto copyWith({
    String? createdAt,
    String? displayName,
    String? id,
    UserStatus? status,
    int? strikeCount60d,
    int? trustScore,
    List<VerificationType>? verifications,
  }) => ModerationSellerSummaryDto(
    createdAt: createdAt ?? this.createdAt,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    status: status ?? this.status,
    strikeCount60d: strikeCount60d ?? this.strikeCount60d,
    trustScore: trustScore ?? this.trustScore,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ModerationSellerSummaryDto &&
          other.createdAt == createdAt &&
          other.displayName == displayName &&
          other.id == id &&
          other.status == status &&
          other.strikeCount60d == strikeCount60d &&
          other.trustScore == trustScore &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    displayName,
    id,
    status,
    strikeCount60d,
    trustScore,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'ModerationSellerSummaryDto(createdAt: $createdAt, displayName: $displayName, id: $id, status: $status, strikeCount60d: $strikeCount60d, trustScore: $trustScore, verifications: $verifications)';
}

@immutable
class NlParsedFiltersDto {
  const NlParsedFiltersDto({
    this.attributes = const <String, dynamic>{},
    this.category,
    this.condition,
    this.listingType,
    this.location,
    this.mode,
    this.priceMax,
    this.priceMin,
    this.remainingTextQuery = '',
  });

  factory NlParsedFiltersDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return NlParsedFiltersDto(
      attributes: data['attributes'] == null ? const <String, dynamic>{} : _asJsonMap(data['attributes']),
      category: data['category'] as String?,
      condition: data['condition'] == null ? null : _asJsonList(data['condition']).map<ItemCondition>((Object? item0) => ItemCondition.fromJson(item0)).toList(growable: false),
      listingType: data['listingType'] == null ? null : ListingType.fromJson(data['listingType']),
      location: data['location'] == null ? null : NlParsedLocationDto.fromJson(_asJsonMap(data['location'])),
      mode: data['mode'] == null ? null : ModeKey.fromJson(data['mode']),
      priceMax: (data['priceMax'] as num?)?.toInt(),
      priceMin: (data['priceMin'] as num?)?.toInt(),
      remainingTextQuery: (data['remainingTextQuery'] as String?) ?? '',
    );
  }

  final Map<String, dynamic> attributes;
  final String? category;
  final List<ItemCondition>? condition;
  final ListingType? listingType;
  final NlParsedLocationDto? location;
  final ModeKey? mode;
  final int? priceMax;
  final int? priceMin;
  final String remainingTextQuery;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'attributes': attributes,
    if (category != null) 'category': category,
    if (condition != null) 'condition': condition!.map<String>((ItemCondition item0) => item0.toJson()).toList(growable: false),
    if (listingType != null) 'listingType': listingType!.toJson(),
    if (location != null) 'location': location!.toJson(),
    if (mode != null) 'mode': mode!.toJson(),
    if (priceMax != null) 'priceMax': priceMax,
    if (priceMin != null) 'priceMin': priceMin,
    'remainingTextQuery': remainingTextQuery,
  };

  NlParsedFiltersDto copyWith({
    Map<String, dynamic>? attributes,
    Object? category = _unset,
    Object? condition = _unset,
    Object? listingType = _unset,
    Object? location = _unset,
    Object? mode = _unset,
    Object? priceMax = _unset,
    Object? priceMin = _unset,
    String? remainingTextQuery,
  }) => NlParsedFiltersDto(
    attributes: attributes ?? this.attributes,
    category: identical(category, _unset) ? this.category : category as String?,
    condition: identical(condition, _unset) ? this.condition : condition as List<ItemCondition>?,
    listingType: identical(listingType, _unset) ? this.listingType : listingType as ListingType?,
    location: identical(location, _unset) ? this.location : location as NlParsedLocationDto?,
    mode: identical(mode, _unset) ? this.mode : mode as ModeKey?,
    priceMax: identical(priceMax, _unset) ? this.priceMax : priceMax as int?,
    priceMin: identical(priceMin, _unset) ? this.priceMin : priceMin as int?,
    remainingTextQuery: remainingTextQuery ?? this.remainingTextQuery,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is NlParsedFiltersDto &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.category == category &&
          _deepEquals.equals(other.condition, condition) &&
          other.listingType == listingType &&
          other.location == location &&
          other.mode == mode &&
          other.priceMax == priceMax &&
          other.priceMin == priceMin &&
          other.remainingTextQuery == remainingTextQuery);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(attributes),
    category,
    _deepEquals.hash(condition),
    listingType,
    location,
    mode,
    priceMax,
    priceMin,
    remainingTextQuery,
  ]);

  @override
  String toString() => 'NlParsedFiltersDto(attributes: $attributes, category: $category, condition: $condition, listingType: $listingType, location: $location, mode: $mode, priceMax: $priceMax, priceMin: $priceMin, remainingTextQuery: $remainingTextQuery)';
}

@immutable
class NlParsedLocationDto {
  const NlParsedLocationDto({
    required this.lat,
    required this.lng,
    this.localityId,
    required this.name,
    this.names,
    required this.radiusKm,
  });

  factory NlParsedLocationDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return NlParsedLocationDto(
      lat: (data['lat'] as num).toDouble(),
      lng: (data['lng'] as num).toDouble(),
      localityId: data['localityId'] as String?,
      name: data['name'] as String,
      names: data['names'] == null ? null : LocalizedText.fromJson(_asJsonMap(data['names'])),
      radiusKm: (data['radiusKm'] as num).toDouble(),
    );
  }

  final double lat;
  final double lng;
  final String? localityId;
  final String name;
  final LocalizedText? names;
  final double radiusKm;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'lat': lat,
    'lng': lng,
    if (localityId != null) 'localityId': localityId,
    'name': name,
    if (names != null) 'names': names!.toJson(),
    'radiusKm': radiusKm,
  };

  NlParsedLocationDto copyWith({
    double? lat,
    double? lng,
    Object? localityId = _unset,
    String? name,
    Object? names = _unset,
    double? radiusKm,
  }) => NlParsedLocationDto(
    lat: lat ?? this.lat,
    lng: lng ?? this.lng,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    name: name ?? this.name,
    names: identical(names, _unset) ? this.names : names as LocalizedText?,
    radiusKm: radiusKm ?? this.radiusKm,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is NlParsedLocationDto &&
          other.lat == lat &&
          other.lng == lng &&
          other.localityId == localityId &&
          other.name == name &&
          other.names == names &&
          other.radiusKm == radiusKm);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    lat,
    lng,
    localityId,
    name,
    names,
    radiusKm,
  ]);

  @override
  String toString() => 'NlParsedLocationDto(lat: $lat, lng: $lng, localityId: $localityId, name: $name, names: $names, radiusKm: $radiusKm)';
}

@immutable
class NlSearchParseBody {
  const NlSearchParseBody({
    this.lat,
    this.lng,
    this.modeHint,
    required this.query,
  });

  factory NlSearchParseBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return NlSearchParseBody(
      lat: (data['lat'] as num?)?.toDouble(),
      lng: (data['lng'] as num?)?.toDouble(),
      modeHint: data['modeHint'] == null ? null : ModeKey.fromJson(data['modeHint']),
      query: data['query'] as String,
    );
  }

  final double? lat;
  final double? lng;
  final ModeKey? modeHint;
  final String query;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (lat != null) 'lat': lat,
    if (lng != null) 'lng': lng,
    if (modeHint != null) 'modeHint': modeHint!.toJson(),
    'query': query,
  };

  NlSearchParseBody copyWith({
    Object? lat = _unset,
    Object? lng = _unset,
    Object? modeHint = _unset,
    String? query,
  }) => NlSearchParseBody(
    lat: identical(lat, _unset) ? this.lat : lat as double?,
    lng: identical(lng, _unset) ? this.lng : lng as double?,
    modeHint: identical(modeHint, _unset) ? this.modeHint : modeHint as ModeKey?,
    query: query ?? this.query,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is NlSearchParseBody &&
          other.lat == lat &&
          other.lng == lng &&
          other.modeHint == modeHint &&
          other.query == query);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    lat,
    lng,
    modeHint,
    query,
  ]);

  @override
  String toString() => 'NlSearchParseBody(lat: $lat, lng: $lng, modeHint: $modeHint, query: $query)';
}

@immutable
class NlSearchParseResponse {
  const NlSearchParseResponse({
    this.chips = const <ParsedSearchChip>[],
    required this.confidence,
    this.explanations = const <String>[],
    required this.parsed,
    required this.parserSource,
  });

  factory NlSearchParseResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return NlSearchParseResponse(
      chips: data['chips'] == null ? const <ParsedSearchChip>[] : _asJsonList(data['chips']).map<ParsedSearchChip>((Object? item0) => ParsedSearchChip.fromJson(_asJsonMap(item0))).toList(growable: false),
      confidence: (data['confidence'] as num).toDouble(),
      explanations: data['explanations'] == null ? const <String>[] : _asJsonList(data['explanations']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      parsed: NlParsedFiltersDto.fromJson(_asJsonMap(data['parsed'])),
      parserSource: NlParserSource.fromJson(data['parserSource']),
    );
  }

  final List<ParsedSearchChip> chips;
  final double confidence;
  final List<String> explanations;
  final NlParsedFiltersDto parsed;
  final NlParserSource parserSource;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'chips': chips.map<Map<String, dynamic>>((ParsedSearchChip item0) => item0.toJson()).toList(growable: false),
    'confidence': confidence,
    'explanations': explanations,
    'parsed': parsed.toJson(),
    'parserSource': parserSource.toJson(),
  };

  NlSearchParseResponse copyWith({
    List<ParsedSearchChip>? chips,
    double? confidence,
    List<String>? explanations,
    NlParsedFiltersDto? parsed,
    NlParserSource? parserSource,
  }) => NlSearchParseResponse(
    chips: chips ?? this.chips,
    confidence: confidence ?? this.confidence,
    explanations: explanations ?? this.explanations,
    parsed: parsed ?? this.parsed,
    parserSource: parserSource ?? this.parserSource,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is NlSearchParseResponse &&
          _deepEquals.equals(other.chips, chips) &&
          other.confidence == confidence &&
          _deepEquals.equals(other.explanations, explanations) &&
          other.parsed == parsed &&
          other.parserSource == parserSource);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(chips),
    confidence,
    _deepEquals.hash(explanations),
    parsed,
    parserSource,
  ]);

  @override
  String toString() => 'NlSearchParseResponse(chips: $chips, confidence: $confidence, explanations: $explanations, parsed: $parsed, parserSource: $parserSource)';
}

@immutable
class NotificationDto {
  const NotificationDto({
    required this.body,
    required this.createdAt,
    this.deepLink,
    this.entityId,
    this.entityType,
    required this.id,
    required this.isRead,
    this.readAt,
    required this.title,
    required this.type,
  });

  factory NotificationDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return NotificationDto(
      body: data['body'] as String,
      createdAt: data['createdAt'] as String,
      deepLink: data['deepLink'] as String?,
      entityId: data['entityId'] as String?,
      entityType: data['entityType'] as String?,
      id: data['id'] as String,
      isRead: data['isRead'] as bool,
      readAt: data['readAt'] as String?,
      title: data['title'] as String,
      type: NotificationType.fromJson(data['type']),
    );
  }

  final String body;
  final String createdAt;
  final String? deepLink;
  final String? entityId;
  final String? entityType;
  final String id;
  final bool isRead;
  final String? readAt;
  final String title;
  final NotificationType type;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'body': body,
    'createdAt': createdAt,
    'deepLink': deepLink,
    if (entityId != null) 'entityId': entityId,
    if (entityType != null) 'entityType': entityType,
    'id': id,
    'isRead': isRead,
    if (readAt != null) 'readAt': readAt,
    'title': title,
    'type': type.toJson(),
  };

  NotificationDto copyWith({
    String? body,
    String? createdAt,
    Object? deepLink = _unset,
    Object? entityId = _unset,
    Object? entityType = _unset,
    String? id,
    bool? isRead,
    Object? readAt = _unset,
    String? title,
    NotificationType? type,
  }) => NotificationDto(
    body: body ?? this.body,
    createdAt: createdAt ?? this.createdAt,
    deepLink: identical(deepLink, _unset) ? this.deepLink : deepLink as String?,
    entityId: identical(entityId, _unset) ? this.entityId : entityId as String?,
    entityType: identical(entityType, _unset) ? this.entityType : entityType as String?,
    id: id ?? this.id,
    isRead: isRead ?? this.isRead,
    readAt: identical(readAt, _unset) ? this.readAt : readAt as String?,
    title: title ?? this.title,
    type: type ?? this.type,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is NotificationDto &&
          other.body == body &&
          other.createdAt == createdAt &&
          other.deepLink == deepLink &&
          other.entityId == entityId &&
          other.entityType == entityType &&
          other.id == id &&
          other.isRead == isRead &&
          other.readAt == readAt &&
          other.title == title &&
          other.type == type);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    body,
    createdAt,
    deepLink,
    entityId,
    entityType,
    id,
    isRead,
    readAt,
    title,
    type,
  ]);

  @override
  String toString() => 'NotificationDto(body: $body, createdAt: $createdAt, deepLink: $deepLink, entityId: $entityId, entityType: $entityType, id: $id, isRead: $isRead, readAt: $readAt, title: $title, type: $type)';
}

@immutable
class OAuthAuthCodeTokenRequest {
  const OAuthAuthCodeTokenRequest({
    required this.clientId,
    this.clientSecret,
    required this.code,
    required this.codeVerifier,
    required this.grantType,
    required this.redirectUri,
  });

  factory OAuthAuthCodeTokenRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthAuthCodeTokenRequest(
      clientId: data['client_id'] as String,
      clientSecret: data['client_secret'] as String?,
      code: data['code'] as String,
      codeVerifier: data['code_verifier'] as String,
      grantType: OAuthAuthCodeTokenRequestGrantType.fromJson(data['grant_type']),
      redirectUri: data['redirect_uri'] as String,
    );
  }

  final String clientId;
  final String? clientSecret;
  final String code;
  final String codeVerifier;
  final OAuthAuthCodeTokenRequestGrantType grantType;
  final String redirectUri;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'client_id': clientId,
    if (clientSecret != null) 'client_secret': clientSecret,
    'code': code,
    'code_verifier': codeVerifier,
    'grant_type': grantType.toJson(),
    'redirect_uri': redirectUri,
  };

  OAuthAuthCodeTokenRequest copyWith({
    String? clientId,
    Object? clientSecret = _unset,
    String? code,
    String? codeVerifier,
    OAuthAuthCodeTokenRequestGrantType? grantType,
    String? redirectUri,
  }) => OAuthAuthCodeTokenRequest(
    clientId: clientId ?? this.clientId,
    clientSecret: identical(clientSecret, _unset) ? this.clientSecret : clientSecret as String?,
    code: code ?? this.code,
    codeVerifier: codeVerifier ?? this.codeVerifier,
    grantType: grantType ?? this.grantType,
    redirectUri: redirectUri ?? this.redirectUri,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthAuthCodeTokenRequest &&
          other.clientId == clientId &&
          other.clientSecret == clientSecret &&
          other.code == code &&
          other.codeVerifier == codeVerifier &&
          other.grantType == grantType &&
          other.redirectUri == redirectUri);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    clientSecret,
    code,
    codeVerifier,
    grantType,
    redirectUri,
  ]);

  @override
  String toString() => 'OAuthAuthCodeTokenRequest(clientId: $clientId, clientSecret: $clientSecret, code: $code, codeVerifier: $codeVerifier, grantType: $grantType, redirectUri: $redirectUri)';
}

@immutable
class OAuthAuthorizeDecisionRequest {
  const OAuthAuthorizeDecisionRequest({
    required this.approved,
    required this.clientId,
    required this.codeChallenge,
    required this.codeChallengeMethod,
    required this.redirectUri,
    required this.scopes,
    required this.state,
  });

  factory OAuthAuthorizeDecisionRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthAuthorizeDecisionRequest(
      approved: data['approved'] as bool,
      clientId: data['client_id'] as String,
      codeChallenge: data['code_challenge'] as String,
      codeChallengeMethod: OAuthAuthorizeDecisionRequestCodeChallengeMethod.fromJson(data['code_challenge_method']),
      redirectUri: data['redirect_uri'] as String,
      scopes: _asJsonList(data['scopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      state: data['state'] as String,
    );
  }

  final bool approved;
  final String clientId;
  final String codeChallenge;
  final OAuthAuthorizeDecisionRequestCodeChallengeMethod codeChallengeMethod;
  final String redirectUri;
  final List<McpScope> scopes;
  final String state;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'approved': approved,
    'client_id': clientId,
    'code_challenge': codeChallenge,
    'code_challenge_method': codeChallengeMethod.toJson(),
    'redirect_uri': redirectUri,
    'scopes': scopes.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    'state': state,
  };

  OAuthAuthorizeDecisionRequest copyWith({
    bool? approved,
    String? clientId,
    String? codeChallenge,
    OAuthAuthorizeDecisionRequestCodeChallengeMethod? codeChallengeMethod,
    String? redirectUri,
    List<McpScope>? scopes,
    String? state,
  }) => OAuthAuthorizeDecisionRequest(
    approved: approved ?? this.approved,
    clientId: clientId ?? this.clientId,
    codeChallenge: codeChallenge ?? this.codeChallenge,
    codeChallengeMethod: codeChallengeMethod ?? this.codeChallengeMethod,
    redirectUri: redirectUri ?? this.redirectUri,
    scopes: scopes ?? this.scopes,
    state: state ?? this.state,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthAuthorizeDecisionRequest &&
          other.approved == approved &&
          other.clientId == clientId &&
          other.codeChallenge == codeChallenge &&
          other.codeChallengeMethod == codeChallengeMethod &&
          other.redirectUri == redirectUri &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.state == state);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    approved,
    clientId,
    codeChallenge,
    codeChallengeMethod,
    redirectUri,
    _deepEquals.hash(scopes),
    state,
  ]);

  @override
  String toString() => 'OAuthAuthorizeDecisionRequest(approved: $approved, clientId: $clientId, codeChallenge: $codeChallenge, codeChallengeMethod: $codeChallengeMethod, redirectUri: $redirectUri, scopes: $scopes, state: $state)';
}

@immutable
class OAuthAuthorizeRequest {
  const OAuthAuthorizeRequest({
    required this.clientId,
    required this.codeChallenge,
    required this.codeChallengeMethod,
    required this.redirectUri,
    this.resource,
    required this.responseType,
    required this.scope,
    required this.state,
  });

  factory OAuthAuthorizeRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthAuthorizeRequest(
      clientId: data['client_id'] as String,
      codeChallenge: data['code_challenge'] as String,
      codeChallengeMethod: OAuthAuthorizeDecisionRequestCodeChallengeMethod.fromJson(data['code_challenge_method']),
      redirectUri: data['redirect_uri'] as String,
      resource: data['resource'] as String?,
      responseType: OAuthAuthorizeRequestResponseType.fromJson(data['response_type']),
      scope: data['scope'] as String,
      state: data['state'] as String,
    );
  }

  final String clientId;
  final String codeChallenge;
  final OAuthAuthorizeDecisionRequestCodeChallengeMethod codeChallengeMethod;
  final String redirectUri;
  final String? resource;
  final OAuthAuthorizeRequestResponseType responseType;
  final String scope;
  final String state;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'client_id': clientId,
    'code_challenge': codeChallenge,
    'code_challenge_method': codeChallengeMethod.toJson(),
    'redirect_uri': redirectUri,
    if (resource != null) 'resource': resource,
    'response_type': responseType.toJson(),
    'scope': scope,
    'state': state,
  };

  OAuthAuthorizeRequest copyWith({
    String? clientId,
    String? codeChallenge,
    OAuthAuthorizeDecisionRequestCodeChallengeMethod? codeChallengeMethod,
    String? redirectUri,
    Object? resource = _unset,
    OAuthAuthorizeRequestResponseType? responseType,
    String? scope,
    String? state,
  }) => OAuthAuthorizeRequest(
    clientId: clientId ?? this.clientId,
    codeChallenge: codeChallenge ?? this.codeChallenge,
    codeChallengeMethod: codeChallengeMethod ?? this.codeChallengeMethod,
    redirectUri: redirectUri ?? this.redirectUri,
    resource: identical(resource, _unset) ? this.resource : resource as String?,
    responseType: responseType ?? this.responseType,
    scope: scope ?? this.scope,
    state: state ?? this.state,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthAuthorizeRequest &&
          other.clientId == clientId &&
          other.codeChallenge == codeChallenge &&
          other.codeChallengeMethod == codeChallengeMethod &&
          other.redirectUri == redirectUri &&
          other.resource == resource &&
          other.responseType == responseType &&
          other.scope == scope &&
          other.state == state);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    codeChallenge,
    codeChallengeMethod,
    redirectUri,
    resource,
    responseType,
    scope,
    state,
  ]);

  @override
  String toString() => 'OAuthAuthorizeRequest(clientId: $clientId, codeChallenge: $codeChallenge, codeChallengeMethod: $codeChallengeMethod, redirectUri: $redirectUri, resource: $resource, responseType: $responseType, scope: $scope, state: $state)';
}

@immutable
class OAuthAuthorizeResponse {
  const OAuthAuthorizeResponse({
    this.code,
    this.error,
    required this.redirectUrl,
    required this.state,
  });

  factory OAuthAuthorizeResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthAuthorizeResponse(
      code: data['code'] as String?,
      error: data['error'] == null ? null : OAuthAuthorizeResponseError.fromJson(data['error']),
      redirectUrl: data['redirectUrl'] as String,
      state: data['state'] as String,
    );
  }

  final String? code;
  final OAuthAuthorizeResponseError? error;
  final String redirectUrl;
  final String state;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (code != null) 'code': code,
    if (error != null) 'error': error!.toJson(),
    'redirectUrl': redirectUrl,
    'state': state,
  };

  OAuthAuthorizeResponse copyWith({
    Object? code = _unset,
    Object? error = _unset,
    String? redirectUrl,
    String? state,
  }) => OAuthAuthorizeResponse(
    code: identical(code, _unset) ? this.code : code as String?,
    error: identical(error, _unset) ? this.error : error as OAuthAuthorizeResponseError?,
    redirectUrl: redirectUrl ?? this.redirectUrl,
    state: state ?? this.state,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthAuthorizeResponse &&
          other.code == code &&
          other.error == error &&
          other.redirectUrl == redirectUrl &&
          other.state == state);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    code,
    error,
    redirectUrl,
    state,
  ]);

  @override
  String toString() => 'OAuthAuthorizeResponse(code: $code, error: $error, redirectUrl: $redirectUrl, state: $state)';
}

@immutable
class OAuthDcrRequest {
  const OAuthDcrRequest({
    required this.clientName,
    this.clientUri,
    this.grantTypes,
    required this.redirectUris,
    this.responseTypes,
    this.scope,
    this.tokenEndpointAuthMethod = OAuthClientAuthMethod.none,
  });

  factory OAuthDcrRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthDcrRequest(
      clientName: data['client_name'] as String,
      clientUri: data['client_uri'] as String?,
      grantTypes: data['grant_types'] == null ? null : _asJsonList(data['grant_types']).map<OAuthGrantType>((Object? item0) => OAuthGrantType.fromJson(item0)).toList(growable: false),
      redirectUris: _asJsonList(data['redirect_uris']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      responseTypes: data['response_types'] == null ? null : _asJsonList(data['response_types']).map<OAuthAuthorizeRequestResponseType>((Object? item0) => OAuthAuthorizeRequestResponseType.fromJson(item0)).toList(growable: false),
      scope: data['scope'] as String?,
      tokenEndpointAuthMethod: data['token_endpoint_auth_method'] == null ? OAuthClientAuthMethod.none : OAuthClientAuthMethod.fromJson(data['token_endpoint_auth_method']),
    );
  }

  final String clientName;
  final String? clientUri;
  final List<OAuthGrantType>? grantTypes;
  final List<String> redirectUris;
  final List<OAuthAuthorizeRequestResponseType>? responseTypes;
  final String? scope;
  final OAuthClientAuthMethod tokenEndpointAuthMethod;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'client_name': clientName,
    if (clientUri != null) 'client_uri': clientUri,
    if (grantTypes != null) 'grant_types': grantTypes!.map<String>((OAuthGrantType item0) => item0.toJson()).toList(growable: false),
    'redirect_uris': redirectUris,
    if (responseTypes != null) 'response_types': responseTypes!.map<String>((OAuthAuthorizeRequestResponseType item0) => item0.toJson()).toList(growable: false),
    if (scope != null) 'scope': scope,
    'token_endpoint_auth_method': tokenEndpointAuthMethod.toJson(),
  };

  OAuthDcrRequest copyWith({
    String? clientName,
    Object? clientUri = _unset,
    Object? grantTypes = _unset,
    List<String>? redirectUris,
    Object? responseTypes = _unset,
    Object? scope = _unset,
    OAuthClientAuthMethod? tokenEndpointAuthMethod,
  }) => OAuthDcrRequest(
    clientName: clientName ?? this.clientName,
    clientUri: identical(clientUri, _unset) ? this.clientUri : clientUri as String?,
    grantTypes: identical(grantTypes, _unset) ? this.grantTypes : grantTypes as List<OAuthGrantType>?,
    redirectUris: redirectUris ?? this.redirectUris,
    responseTypes: identical(responseTypes, _unset) ? this.responseTypes : responseTypes as List<OAuthAuthorizeRequestResponseType>?,
    scope: identical(scope, _unset) ? this.scope : scope as String?,
    tokenEndpointAuthMethod: tokenEndpointAuthMethod ?? this.tokenEndpointAuthMethod,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthDcrRequest &&
          other.clientName == clientName &&
          other.clientUri == clientUri &&
          _deepEquals.equals(other.grantTypes, grantTypes) &&
          _deepEquals.equals(other.redirectUris, redirectUris) &&
          _deepEquals.equals(other.responseTypes, responseTypes) &&
          other.scope == scope &&
          other.tokenEndpointAuthMethod == tokenEndpointAuthMethod);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientName,
    clientUri,
    _deepEquals.hash(grantTypes),
    _deepEquals.hash(redirectUris),
    _deepEquals.hash(responseTypes),
    scope,
    tokenEndpointAuthMethod,
  ]);

  @override
  String toString() => 'OAuthDcrRequest(clientName: $clientName, clientUri: $clientUri, grantTypes: $grantTypes, redirectUris: $redirectUris, responseTypes: $responseTypes, scope: $scope, tokenEndpointAuthMethod: $tokenEndpointAuthMethod)';
}

@immutable
class OAuthDcrResponse {
  const OAuthDcrResponse({
    required this.clientId,
    required this.clientIdIssuedAt,
    required this.clientName,
    this.clientSecret,
    this.clientSecretExpiresAt,
    required this.grantTypes,
    required this.redirectUris,
    required this.responseTypes,
    this.scope,
    required this.tokenEndpointAuthMethod,
  });

  factory OAuthDcrResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthDcrResponse(
      clientId: data['client_id'] as String,
      clientIdIssuedAt: (data['client_id_issued_at'] as num).toInt(),
      clientName: data['client_name'] as String,
      clientSecret: data['client_secret'] as String?,
      clientSecretExpiresAt: (data['client_secret_expires_at'] as num?)?.toInt(),
      grantTypes: _asJsonList(data['grant_types']).map<OAuthGrantType>((Object? item0) => OAuthGrantType.fromJson(item0)).toList(growable: false),
      redirectUris: _asJsonList(data['redirect_uris']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      responseTypes: _asJsonList(data['response_types']).map<OAuthAuthorizeRequestResponseType>((Object? item0) => OAuthAuthorizeRequestResponseType.fromJson(item0)).toList(growable: false),
      scope: data['scope'] as String?,
      tokenEndpointAuthMethod: OAuthClientAuthMethod.fromJson(data['token_endpoint_auth_method']),
    );
  }

  final String clientId;
  final int clientIdIssuedAt;
  final String clientName;
  final String? clientSecret;
  final int? clientSecretExpiresAt;
  final List<OAuthGrantType> grantTypes;
  final List<String> redirectUris;
  final List<OAuthAuthorizeRequestResponseType> responseTypes;
  final String? scope;
  final OAuthClientAuthMethod tokenEndpointAuthMethod;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'client_id': clientId,
    'client_id_issued_at': clientIdIssuedAt,
    'client_name': clientName,
    if (clientSecret != null) 'client_secret': clientSecret,
    if (clientSecretExpiresAt != null) 'client_secret_expires_at': clientSecretExpiresAt,
    'grant_types': grantTypes.map<String>((OAuthGrantType item0) => item0.toJson()).toList(growable: false),
    'redirect_uris': redirectUris,
    'response_types': responseTypes.map<String>((OAuthAuthorizeRequestResponseType item0) => item0.toJson()).toList(growable: false),
    if (scope != null) 'scope': scope,
    'token_endpoint_auth_method': tokenEndpointAuthMethod.toJson(),
  };

  OAuthDcrResponse copyWith({
    String? clientId,
    int? clientIdIssuedAt,
    String? clientName,
    Object? clientSecret = _unset,
    Object? clientSecretExpiresAt = _unset,
    List<OAuthGrantType>? grantTypes,
    List<String>? redirectUris,
    List<OAuthAuthorizeRequestResponseType>? responseTypes,
    Object? scope = _unset,
    OAuthClientAuthMethod? tokenEndpointAuthMethod,
  }) => OAuthDcrResponse(
    clientId: clientId ?? this.clientId,
    clientIdIssuedAt: clientIdIssuedAt ?? this.clientIdIssuedAt,
    clientName: clientName ?? this.clientName,
    clientSecret: identical(clientSecret, _unset) ? this.clientSecret : clientSecret as String?,
    clientSecretExpiresAt: identical(clientSecretExpiresAt, _unset) ? this.clientSecretExpiresAt : clientSecretExpiresAt as int?,
    grantTypes: grantTypes ?? this.grantTypes,
    redirectUris: redirectUris ?? this.redirectUris,
    responseTypes: responseTypes ?? this.responseTypes,
    scope: identical(scope, _unset) ? this.scope : scope as String?,
    tokenEndpointAuthMethod: tokenEndpointAuthMethod ?? this.tokenEndpointAuthMethod,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthDcrResponse &&
          other.clientId == clientId &&
          other.clientIdIssuedAt == clientIdIssuedAt &&
          other.clientName == clientName &&
          other.clientSecret == clientSecret &&
          other.clientSecretExpiresAt == clientSecretExpiresAt &&
          _deepEquals.equals(other.grantTypes, grantTypes) &&
          _deepEquals.equals(other.redirectUris, redirectUris) &&
          _deepEquals.equals(other.responseTypes, responseTypes) &&
          other.scope == scope &&
          other.tokenEndpointAuthMethod == tokenEndpointAuthMethod);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    clientIdIssuedAt,
    clientName,
    clientSecret,
    clientSecretExpiresAt,
    _deepEquals.hash(grantTypes),
    _deepEquals.hash(redirectUris),
    _deepEquals.hash(responseTypes),
    scope,
    tokenEndpointAuthMethod,
  ]);

  @override
  String toString() => 'OAuthDcrResponse(clientId: $clientId, clientIdIssuedAt: $clientIdIssuedAt, clientName: $clientName, clientSecret: $clientSecret, clientSecretExpiresAt: $clientSecretExpiresAt, grantTypes: $grantTypes, redirectUris: $redirectUris, responseTypes: $responseTypes, scope: $scope, tokenEndpointAuthMethod: $tokenEndpointAuthMethod)';
}

@immutable
class OAuthRefreshTokenRequest {
  const OAuthRefreshTokenRequest({
    required this.clientId,
    this.clientSecret,
    required this.grantType,
    required this.refreshToken,
    this.scope,
  });

  factory OAuthRefreshTokenRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthRefreshTokenRequest(
      clientId: data['client_id'] as String,
      clientSecret: data['client_secret'] as String?,
      grantType: OAuthRefreshTokenRequestGrantType.fromJson(data['grant_type']),
      refreshToken: data['refresh_token'] as String,
      scope: data['scope'] as String?,
    );
  }

  final String clientId;
  final String? clientSecret;
  final OAuthRefreshTokenRequestGrantType grantType;
  final String refreshToken;
  final String? scope;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'client_id': clientId,
    if (clientSecret != null) 'client_secret': clientSecret,
    'grant_type': grantType.toJson(),
    'refresh_token': refreshToken,
    if (scope != null) 'scope': scope,
  };

  OAuthRefreshTokenRequest copyWith({
    String? clientId,
    Object? clientSecret = _unset,
    OAuthRefreshTokenRequestGrantType? grantType,
    String? refreshToken,
    Object? scope = _unset,
  }) => OAuthRefreshTokenRequest(
    clientId: clientId ?? this.clientId,
    clientSecret: identical(clientSecret, _unset) ? this.clientSecret : clientSecret as String?,
    grantType: grantType ?? this.grantType,
    refreshToken: refreshToken ?? this.refreshToken,
    scope: identical(scope, _unset) ? this.scope : scope as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthRefreshTokenRequest &&
          other.clientId == clientId &&
          other.clientSecret == clientSecret &&
          other.grantType == grantType &&
          other.refreshToken == refreshToken &&
          other.scope == scope);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    clientSecret,
    grantType,
    refreshToken,
    scope,
  ]);

  @override
  String toString() => 'OAuthRefreshTokenRequest(clientId: $clientId, clientSecret: $clientSecret, grantType: $grantType, refreshToken: $refreshToken, scope: $scope)';
}

@immutable
class OAuthRevokeRequest {
  const OAuthRevokeRequest({
    this.clientId,
    required this.token,
    this.tokenTypeHint,
  });

  factory OAuthRevokeRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthRevokeRequest(
      clientId: data['client_id'] as String?,
      token: data['token'] as String,
      tokenTypeHint: data['token_type_hint'] == null ? null : OAuthRevokeRequestTokenTypeHint.fromJson(data['token_type_hint']),
    );
  }

  final String? clientId;
  final String token;
  final OAuthRevokeRequestTokenTypeHint? tokenTypeHint;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (clientId != null) 'client_id': clientId,
    'token': token,
    if (tokenTypeHint != null) 'token_type_hint': tokenTypeHint!.toJson(),
  };

  OAuthRevokeRequest copyWith({
    Object? clientId = _unset,
    String? token,
    Object? tokenTypeHint = _unset,
  }) => OAuthRevokeRequest(
    clientId: identical(clientId, _unset) ? this.clientId : clientId as String?,
    token: token ?? this.token,
    tokenTypeHint: identical(tokenTypeHint, _unset) ? this.tokenTypeHint : tokenTypeHint as OAuthRevokeRequestTokenTypeHint?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthRevokeRequest &&
          other.clientId == clientId &&
          other.token == token &&
          other.tokenTypeHint == tokenTypeHint);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientId,
    token,
    tokenTypeHint,
  ]);

  @override
  String toString() => 'OAuthRevokeRequest(clientId: $clientId, token: $token, tokenTypeHint: $tokenTypeHint)';
}

@immutable
class OAuthRevokeResponse {
  const OAuthRevokeResponse({
    required this.revoked,
  });

  factory OAuthRevokeResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthRevokeResponse(
      revoked: data['revoked'] as bool,
    );
  }

  final bool revoked;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'revoked': revoked,
  };

  OAuthRevokeResponse copyWith({
    bool? revoked,
  }) => OAuthRevokeResponse(
    revoked: revoked ?? this.revoked,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthRevokeResponse &&
          other.revoked == revoked);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    revoked,
  ]);

  @override
  String toString() => 'OAuthRevokeResponse(revoked: $revoked)';
}

@immutable
class OAuthTokenResponse {
  const OAuthTokenResponse({
    required this.accessToken,
    required this.expiresIn,
    this.refreshToken,
    required this.scope,
    required this.tokenType,
  });

  factory OAuthTokenResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OAuthTokenResponse(
      accessToken: data['access_token'] as String,
      expiresIn: (data['expires_in'] as num).toInt(),
      refreshToken: data['refresh_token'] as String?,
      scope: data['scope'] as String,
      tokenType: OAuthTokenResponseTokenType.fromJson(data['token_type']),
    );
  }

  final String accessToken;
  final int expiresIn;
  final String? refreshToken;
  final String scope;
  final OAuthTokenResponseTokenType tokenType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'access_token': accessToken,
    'expires_in': expiresIn,
    if (refreshToken != null) 'refresh_token': refreshToken,
    'scope': scope,
    'token_type': tokenType.toJson(),
  };

  OAuthTokenResponse copyWith({
    String? accessToken,
    int? expiresIn,
    Object? refreshToken = _unset,
    String? scope,
    OAuthTokenResponseTokenType? tokenType,
  }) => OAuthTokenResponse(
    accessToken: accessToken ?? this.accessToken,
    expiresIn: expiresIn ?? this.expiresIn,
    refreshToken: identical(refreshToken, _unset) ? this.refreshToken : refreshToken as String?,
    scope: scope ?? this.scope,
    tokenType: tokenType ?? this.tokenType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OAuthTokenResponse &&
          other.accessToken == accessToken &&
          other.expiresIn == expiresIn &&
          other.refreshToken == refreshToken &&
          other.scope == scope &&
          other.tokenType == tokenType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    accessToken,
    expiresIn,
    refreshToken,
    scope,
    tokenType,
  ]);

  @override
  String toString() => 'OAuthTokenResponse(accessToken: $accessToken, expiresIn: $expiresIn, refreshToken: $refreshToken, scope: $scope, tokenType: $tokenType)';
}

@immutable
class OfferActionResponse {
  const OfferActionResponse({
    this.dealStage,
    required this.offer,
  });

  factory OfferActionResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OfferActionResponse(
      dealStage: data['dealStage'] == null ? null : DealStage.fromJson(data['dealStage']),
      offer: OfferSummaryDto.fromJson(_asJsonMap(data['offer'])),
    );
  }

  final DealStage? dealStage;
  final OfferSummaryDto offer;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (dealStage != null) 'dealStage': dealStage!.toJson(),
    'offer': offer.toJson(),
  };

  OfferActionResponse copyWith({
    Object? dealStage = _unset,
    OfferSummaryDto? offer,
  }) => OfferActionResponse(
    dealStage: identical(dealStage, _unset) ? this.dealStage : dealStage as DealStage?,
    offer: offer ?? this.offer,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OfferActionResponse &&
          other.dealStage == dealStage &&
          other.offer == offer);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    dealStage,
    offer,
  ]);

  @override
  String toString() => 'OfferActionResponse(dealStage: $dealStage, offer: $offer)';
}

@immutable
class OfferSummaryDto {
  const OfferSummaryDto({
    required this.amountInr,
    required this.conversationId,
    this.counterOfId,
    required this.createdAt,
    this.exchangeText,
    required this.expiresAt,
    required this.id,
    this.note,
    this.respondedAt,
    required this.senderId,
    required this.status,
  });

  factory OfferSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OfferSummaryDto(
      amountInr: (data['amountInr'] as num).toInt(),
      conversationId: data['conversationId'] as String,
      counterOfId: data['counterOfId'] as String?,
      createdAt: data['createdAt'] as String,
      exchangeText: data['exchangeText'] as String?,
      expiresAt: data['expiresAt'] as String,
      id: data['id'] as String,
      note: data['note'] as String?,
      respondedAt: data['respondedAt'] as String?,
      senderId: data['senderId'] as String,
      status: OfferStatus.fromJson(data['status']),
    );
  }

  final int amountInr;
  final String conversationId;
  final String? counterOfId;
  final String createdAt;
  final String? exchangeText;
  final String expiresAt;
  final String id;
  final String? note;
  final String? respondedAt;
  final String senderId;
  final OfferStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    'conversationId': conversationId,
    'counterOfId': counterOfId,
    'createdAt': createdAt,
    if (exchangeText != null) 'exchangeText': exchangeText,
    'expiresAt': expiresAt,
    'id': id,
    'note': note,
    'respondedAt': respondedAt,
    'senderId': senderId,
    'status': status.toJson(),
  };

  OfferSummaryDto copyWith({
    int? amountInr,
    String? conversationId,
    Object? counterOfId = _unset,
    String? createdAt,
    Object? exchangeText = _unset,
    String? expiresAt,
    String? id,
    Object? note = _unset,
    Object? respondedAt = _unset,
    String? senderId,
    OfferStatus? status,
  }) => OfferSummaryDto(
    amountInr: amountInr ?? this.amountInr,
    conversationId: conversationId ?? this.conversationId,
    counterOfId: identical(counterOfId, _unset) ? this.counterOfId : counterOfId as String?,
    createdAt: createdAt ?? this.createdAt,
    exchangeText: identical(exchangeText, _unset) ? this.exchangeText : exchangeText as String?,
    expiresAt: expiresAt ?? this.expiresAt,
    id: id ?? this.id,
    note: identical(note, _unset) ? this.note : note as String?,
    respondedAt: identical(respondedAt, _unset) ? this.respondedAt : respondedAt as String?,
    senderId: senderId ?? this.senderId,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OfferSummaryDto &&
          other.amountInr == amountInr &&
          other.conversationId == conversationId &&
          other.counterOfId == counterOfId &&
          other.createdAt == createdAt &&
          other.exchangeText == exchangeText &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.note == note &&
          other.respondedAt == respondedAt &&
          other.senderId == senderId &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    conversationId,
    counterOfId,
    createdAt,
    exchangeText,
    expiresAt,
    id,
    note,
    respondedAt,
    senderId,
    status,
  ]);

  @override
  String toString() => 'OfferSummaryDto(amountInr: $amountInr, conversationId: $conversationId, counterOfId: $counterOfId, createdAt: $createdAt, exchangeText: $exchangeText, expiresAt: $expiresAt, id: $id, note: $note, respondedAt: $respondedAt, senderId: $senderId, status: $status)';
}

@immutable
class OtpRequestBody {
  const OtpRequestBody({
    required this.phone,
    this.purpose = OtpPurpose.login,
  });

  factory OtpRequestBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OtpRequestBody(
      phone: data['phone'] as String,
      purpose: data['purpose'] == null ? OtpPurpose.login : OtpPurpose.fromJson(data['purpose']),
    );
  }

  final String phone;
  final OtpPurpose purpose;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'phone': phone,
    'purpose': purpose.toJson(),
  };

  OtpRequestBody copyWith({
    String? phone,
    OtpPurpose? purpose,
  }) => OtpRequestBody(
    phone: phone ?? this.phone,
    purpose: purpose ?? this.purpose,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OtpRequestBody &&
          other.phone == phone &&
          other.purpose == purpose);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    phone,
    purpose,
  ]);

  @override
  String toString() => 'OtpRequestBody(phone: $phone, purpose: $purpose)';
}

@immutable
class OtpRequestResponse {
  const OtpRequestResponse({
    required this.challengeId,
    required this.expiresAt,
    required this.maskedPhone,
    required this.resendAfterSec,
  });

  factory OtpRequestResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OtpRequestResponse(
      challengeId: data['challengeId'] as String,
      expiresAt: data['expiresAt'] as String,
      maskedPhone: data['maskedPhone'] as String,
      resendAfterSec: (data['resendAfterSec'] as num).toInt(),
    );
  }

  final String challengeId;
  final String expiresAt;
  final String maskedPhone;
  final int resendAfterSec;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'challengeId': challengeId,
    'expiresAt': expiresAt,
    'maskedPhone': maskedPhone,
    'resendAfterSec': resendAfterSec,
  };

  OtpRequestResponse copyWith({
    String? challengeId,
    String? expiresAt,
    String? maskedPhone,
    int? resendAfterSec,
  }) => OtpRequestResponse(
    challengeId: challengeId ?? this.challengeId,
    expiresAt: expiresAt ?? this.expiresAt,
    maskedPhone: maskedPhone ?? this.maskedPhone,
    resendAfterSec: resendAfterSec ?? this.resendAfterSec,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OtpRequestResponse &&
          other.challengeId == challengeId &&
          other.expiresAt == expiresAt &&
          other.maskedPhone == maskedPhone &&
          other.resendAfterSec == resendAfterSec);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    challengeId,
    expiresAt,
    maskedPhone,
    resendAfterSec,
  ]);

  @override
  String toString() => 'OtpRequestResponse(challengeId: $challengeId, expiresAt: $expiresAt, maskedPhone: $maskedPhone, resendAfterSec: $resendAfterSec)';
}

@immutable
class OtpVerifyBody {
  const OtpVerifyBody({
    required this.challengeId,
    this.deviceName,
    required this.otp,
    this.referralCode,
  });

  factory OtpVerifyBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OtpVerifyBody(
      challengeId: data['challengeId'] as String,
      deviceName: data['deviceName'] as String?,
      otp: data['otp'] as String,
      referralCode: data['referralCode'] as String?,
    );
  }

  final String challengeId;
  final String? deviceName;
  final String otp;
  final String? referralCode;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'challengeId': challengeId,
    if (deviceName != null) 'deviceName': deviceName,
    'otp': otp,
    if (referralCode != null) 'referralCode': referralCode,
  };

  OtpVerifyBody copyWith({
    String? challengeId,
    Object? deviceName = _unset,
    String? otp,
    Object? referralCode = _unset,
  }) => OtpVerifyBody(
    challengeId: challengeId ?? this.challengeId,
    deviceName: identical(deviceName, _unset) ? this.deviceName : deviceName as String?,
    otp: otp ?? this.otp,
    referralCode: identical(referralCode, _unset) ? this.referralCode : referralCode as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OtpVerifyBody &&
          other.challengeId == challengeId &&
          other.deviceName == deviceName &&
          other.otp == otp &&
          other.referralCode == referralCode);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    challengeId,
    deviceName,
    otp,
    referralCode,
  ]);

  @override
  String toString() => 'OtpVerifyBody(challengeId: $challengeId, deviceName: $deviceName, otp: $otp, referralCode: $referralCode)';
}

@immutable
class PaginationMeta {
  const PaginationMeta({
    this.cursor,
    required this.hasMore,
    required this.limit,
    this.nextCursor,
    this.totalApprox,
  });

  factory PaginationMeta.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PaginationMeta(
      cursor: data['cursor'] as String?,
      hasMore: data['hasMore'] as bool,
      limit: (data['limit'] as num).toInt(),
      nextCursor: data['nextCursor'] as String?,
      totalApprox: (data['totalApprox'] as num?)?.toInt(),
    );
  }

  final String? cursor;
  final bool hasMore;
  final int limit;
  final String? nextCursor;
  final int? totalApprox;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'cursor': cursor,
    'hasMore': hasMore,
    'limit': limit,
    'nextCursor': nextCursor,
    if (totalApprox != null) 'totalApprox': totalApprox,
  };

  PaginationMeta copyWith({
    Object? cursor = _unset,
    bool? hasMore,
    int? limit,
    Object? nextCursor = _unset,
    Object? totalApprox = _unset,
  }) => PaginationMeta(
    cursor: identical(cursor, _unset) ? this.cursor : cursor as String?,
    hasMore: hasMore ?? this.hasMore,
    limit: limit ?? this.limit,
    nextCursor: identical(nextCursor, _unset) ? this.nextCursor : nextCursor as String?,
    totalApprox: identical(totalApprox, _unset) ? this.totalApprox : totalApprox as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PaginationMeta &&
          other.cursor == cursor &&
          other.hasMore == hasMore &&
          other.limit == limit &&
          other.nextCursor == nextCursor &&
          other.totalApprox == totalApprox);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    cursor,
    hasMore,
    limit,
    nextCursor,
    totalApprox,
  ]);

  @override
  String toString() => 'PaginationMeta(cursor: $cursor, hasMore: $hasMore, limit: $limit, nextCursor: $nextCursor, totalApprox: $totalApprox)';
}

@immutable
class ParsedSearchChip {
  const ParsedSearchChip({
    required this.key,
    required this.kind,
    required this.label,
    this.labels,
    this.removable = true,
    this.value,
  });

  factory ParsedSearchChip.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ParsedSearchChip(
      key: data['key'] as String,
      kind: ParsedSearchChipKind.fromJson(data['kind']),
      label: data['label'] as String,
      labels: data['labels'] == null ? null : LocalizedText.fromJson(_asJsonMap(data['labels'])),
      removable: (data['removable'] as bool?) ?? true,
      value: data['value'],
    );
  }

  final String key;
  final ParsedSearchChipKind kind;
  final String label;
  final LocalizedText? labels;
  final bool removable;
  final Object? value;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'key': key,
    'kind': kind.toJson(),
    'label': label,
    if (labels != null) 'labels': labels!.toJson(),
    'removable': removable,
    if (value != null) 'value': value,
  };

  ParsedSearchChip copyWith({
    String? key,
    ParsedSearchChipKind? kind,
    String? label,
    Object? labels = _unset,
    bool? removable,
    Object? value = _unset,
  }) => ParsedSearchChip(
    key: key ?? this.key,
    kind: kind ?? this.kind,
    label: label ?? this.label,
    labels: identical(labels, _unset) ? this.labels : labels as LocalizedText?,
    removable: removable ?? this.removable,
    value: identical(value, _unset) ? this.value : value,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ParsedSearchChip &&
          other.key == key &&
          other.kind == kind &&
          other.label == label &&
          other.labels == labels &&
          other.removable == removable &&
          _deepEquals.equals(other.value, value));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    key,
    kind,
    label,
    labels,
    removable,
    _deepEquals.hash(value),
  ]);

  @override
  String toString() => 'ParsedSearchChip(key: $key, kind: $kind, label: $label, labels: $labels, removable: $removable, value: $value)';
}

@immutable
class PartnerBookingDto {
  const PartnerBookingDto({
    this.conversationId,
    required this.createdAt,
    this.currency = BoostCheckoutResponseCurrency.inr,
    this.externalReference,
    required this.id,
    this.inspectionReport,
    required this.listingId,
    required this.partnerId,
    required this.partnerName,
    required this.partnerType,
    required this.quoteId,
    required this.requestedByUserId,
    required this.scheduledAt,
    required this.sla,
    required this.status,
    required this.totalAmountInr,
    required this.updatedAt,
  });

  factory PartnerBookingDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerBookingDto(
      conversationId: data['conversationId'] as String?,
      createdAt: data['createdAt'] as String,
      currency: data['currency'] == null ? BoostCheckoutResponseCurrency.inr : BoostCheckoutResponseCurrency.fromJson(data['currency']),
      externalReference: data['externalReference'] as String?,
      id: data['id'] as String,
      inspectionReport: data['inspectionReport'] == null ? null : PartnerInspectionReportSummaryDto.fromJson(_asJsonMap(data['inspectionReport'])),
      listingId: data['listingId'] as String,
      partnerId: data['partnerId'] as String,
      partnerName: data['partnerName'] as String,
      partnerType: PartnerType.fromJson(data['partnerType']),
      quoteId: data['quoteId'] as String,
      requestedByUserId: data['requestedByUserId'] as String,
      scheduledAt: data['scheduledAt'] as String,
      sla: PartnerSlaSummaryDto.fromJson(_asJsonMap(data['sla'])),
      status: PartnerBookingStatus.fromJson(data['status']),
      totalAmountInr: (data['totalAmountInr'] as num).toInt(),
      updatedAt: data['updatedAt'] as String,
    );
  }

  final String? conversationId;
  final String createdAt;
  final BoostCheckoutResponseCurrency currency;
  final String? externalReference;
  final String id;
  final PartnerInspectionReportSummaryDto? inspectionReport;
  final String listingId;
  final String partnerId;
  final String partnerName;
  final PartnerType partnerType;
  final String quoteId;
  final String requestedByUserId;
  final String scheduledAt;
  final PartnerSlaSummaryDto sla;
  final PartnerBookingStatus status;
  final int totalAmountInr;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (conversationId != null) 'conversationId': conversationId,
    'createdAt': createdAt,
    'currency': currency.toJson(),
    if (externalReference != null) 'externalReference': externalReference,
    'id': id,
    if (inspectionReport != null) 'inspectionReport': inspectionReport!.toJson(),
    'listingId': listingId,
    'partnerId': partnerId,
    'partnerName': partnerName,
    'partnerType': partnerType.toJson(),
    'quoteId': quoteId,
    'requestedByUserId': requestedByUserId,
    'scheduledAt': scheduledAt,
    'sla': sla.toJson(),
    'status': status.toJson(),
    'totalAmountInr': totalAmountInr,
    'updatedAt': updatedAt,
  };

  PartnerBookingDto copyWith({
    Object? conversationId = _unset,
    String? createdAt,
    BoostCheckoutResponseCurrency? currency,
    Object? externalReference = _unset,
    String? id,
    Object? inspectionReport = _unset,
    String? listingId,
    String? partnerId,
    String? partnerName,
    PartnerType? partnerType,
    String? quoteId,
    String? requestedByUserId,
    String? scheduledAt,
    PartnerSlaSummaryDto? sla,
    PartnerBookingStatus? status,
    int? totalAmountInr,
    String? updatedAt,
  }) => PartnerBookingDto(
    conversationId: identical(conversationId, _unset) ? this.conversationId : conversationId as String?,
    createdAt: createdAt ?? this.createdAt,
    currency: currency ?? this.currency,
    externalReference: identical(externalReference, _unset) ? this.externalReference : externalReference as String?,
    id: id ?? this.id,
    inspectionReport: identical(inspectionReport, _unset) ? this.inspectionReport : inspectionReport as PartnerInspectionReportSummaryDto?,
    listingId: listingId ?? this.listingId,
    partnerId: partnerId ?? this.partnerId,
    partnerName: partnerName ?? this.partnerName,
    partnerType: partnerType ?? this.partnerType,
    quoteId: quoteId ?? this.quoteId,
    requestedByUserId: requestedByUserId ?? this.requestedByUserId,
    scheduledAt: scheduledAt ?? this.scheduledAt,
    sla: sla ?? this.sla,
    status: status ?? this.status,
    totalAmountInr: totalAmountInr ?? this.totalAmountInr,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerBookingDto &&
          other.conversationId == conversationId &&
          other.createdAt == createdAt &&
          other.currency == currency &&
          other.externalReference == externalReference &&
          other.id == id &&
          other.inspectionReport == inspectionReport &&
          other.listingId == listingId &&
          other.partnerId == partnerId &&
          other.partnerName == partnerName &&
          other.partnerType == partnerType &&
          other.quoteId == quoteId &&
          other.requestedByUserId == requestedByUserId &&
          other.scheduledAt == scheduledAt &&
          other.sla == sla &&
          other.status == status &&
          other.totalAmountInr == totalAmountInr &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    conversationId,
    createdAt,
    currency,
    externalReference,
    id,
    inspectionReport,
    listingId,
    partnerId,
    partnerName,
    partnerType,
    quoteId,
    requestedByUserId,
    scheduledAt,
    sla,
    status,
    totalAmountInr,
    updatedAt,
  ]);

  @override
  String toString() => 'PartnerBookingDto(conversationId: $conversationId, createdAt: $createdAt, currency: $currency, externalReference: $externalReference, id: $id, inspectionReport: $inspectionReport, listingId: $listingId, partnerId: $partnerId, partnerName: $partnerName, partnerType: $partnerType, quoteId: $quoteId, requestedByUserId: $requestedByUserId, scheduledAt: $scheduledAt, sla: $sla, status: $status, totalAmountInr: $totalAmountInr, updatedAt: $updatedAt)';
}

@immutable
class PartnerInspectionReportSummaryDto {
  const PartnerInspectionReportSummaryDto({
    required this.badgeEligible,
    required this.checkpointsPassed,
    required this.checkpointsTotal,
    this.highlights = const <String>[],
    required this.inspectedAt,
    this.majorIssuesCount = 0,
    required this.overallScorePct,
    required this.reportId,
    this.reportUrl,
    required this.verdict,
  });

  factory PartnerInspectionReportSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerInspectionReportSummaryDto(
      badgeEligible: data['badgeEligible'] as bool,
      checkpointsPassed: (data['checkpointsPassed'] as num).toInt(),
      checkpointsTotal: (data['checkpointsTotal'] as num).toInt(),
      highlights: data['highlights'] == null ? const <String>[] : _asJsonList(data['highlights']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      inspectedAt: data['inspectedAt'] as String,
      majorIssuesCount: (data['majorIssuesCount'] as num?)?.toInt() ?? 0,
      overallScorePct: (data['overallScorePct'] as num).toInt(),
      reportId: data['reportId'] as String,
      reportUrl: data['reportUrl'] as String?,
      verdict: InspectionVerdict.fromJson(data['verdict']),
    );
  }

  final bool badgeEligible;
  final int checkpointsPassed;
  final int checkpointsTotal;
  final List<String> highlights;
  final String inspectedAt;
  final int majorIssuesCount;
  final int overallScorePct;
  final String reportId;
  final String? reportUrl;
  final InspectionVerdict verdict;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'badgeEligible': badgeEligible,
    'checkpointsPassed': checkpointsPassed,
    'checkpointsTotal': checkpointsTotal,
    'highlights': highlights,
    'inspectedAt': inspectedAt,
    'majorIssuesCount': majorIssuesCount,
    'overallScorePct': overallScorePct,
    'reportId': reportId,
    if (reportUrl != null) 'reportUrl': reportUrl,
    'verdict': verdict.toJson(),
  };

  PartnerInspectionReportSummaryDto copyWith({
    bool? badgeEligible,
    int? checkpointsPassed,
    int? checkpointsTotal,
    List<String>? highlights,
    String? inspectedAt,
    int? majorIssuesCount,
    int? overallScorePct,
    String? reportId,
    Object? reportUrl = _unset,
    InspectionVerdict? verdict,
  }) => PartnerInspectionReportSummaryDto(
    badgeEligible: badgeEligible ?? this.badgeEligible,
    checkpointsPassed: checkpointsPassed ?? this.checkpointsPassed,
    checkpointsTotal: checkpointsTotal ?? this.checkpointsTotal,
    highlights: highlights ?? this.highlights,
    inspectedAt: inspectedAt ?? this.inspectedAt,
    majorIssuesCount: majorIssuesCount ?? this.majorIssuesCount,
    overallScorePct: overallScorePct ?? this.overallScorePct,
    reportId: reportId ?? this.reportId,
    reportUrl: identical(reportUrl, _unset) ? this.reportUrl : reportUrl as String?,
    verdict: verdict ?? this.verdict,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerInspectionReportSummaryDto &&
          other.badgeEligible == badgeEligible &&
          other.checkpointsPassed == checkpointsPassed &&
          other.checkpointsTotal == checkpointsTotal &&
          _deepEquals.equals(other.highlights, highlights) &&
          other.inspectedAt == inspectedAt &&
          other.majorIssuesCount == majorIssuesCount &&
          other.overallScorePct == overallScorePct &&
          other.reportId == reportId &&
          other.reportUrl == reportUrl &&
          other.verdict == verdict);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    badgeEligible,
    checkpointsPassed,
    checkpointsTotal,
    _deepEquals.hash(highlights),
    inspectedAt,
    majorIssuesCount,
    overallScorePct,
    reportId,
    reportUrl,
    verdict,
  ]);

  @override
  String toString() => 'PartnerInspectionReportSummaryDto(badgeEligible: $badgeEligible, checkpointsPassed: $checkpointsPassed, checkpointsTotal: $checkpointsTotal, highlights: $highlights, inspectedAt: $inspectedAt, majorIssuesCount: $majorIssuesCount, overallScorePct: $overallScorePct, reportId: $reportId, reportUrl: $reportUrl, verdict: $verdict)';
}

@immutable
class PartnerQuoteDto {
  const PartnerQuoteDto({
    required this.baseAmountInr,
    required this.createdAt,
    this.currency = BoostCheckoutResponseCurrency.inr,
    this.estimatedDistanceKm,
    required this.listingId,
    required this.partnerId,
    required this.partnerName,
    required this.partnerType,
    required this.quoteId,
    required this.sla,
    required this.taxAmountInr,
    required this.totalAmountInr,
    required this.validUntil,
  });

  factory PartnerQuoteDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerQuoteDto(
      baseAmountInr: (data['baseAmountInr'] as num).toInt(),
      createdAt: data['createdAt'] as String,
      currency: data['currency'] == null ? BoostCheckoutResponseCurrency.inr : BoostCheckoutResponseCurrency.fromJson(data['currency']),
      estimatedDistanceKm: (data['estimatedDistanceKm'] as num?)?.toDouble(),
      listingId: data['listingId'] as String,
      partnerId: data['partnerId'] as String,
      partnerName: data['partnerName'] as String,
      partnerType: PartnerType.fromJson(data['partnerType']),
      quoteId: data['quoteId'] as String,
      sla: PartnerSlaSummaryDto.fromJson(_asJsonMap(data['sla'])),
      taxAmountInr: (data['taxAmountInr'] as num).toInt(),
      totalAmountInr: (data['totalAmountInr'] as num).toInt(),
      validUntil: data['validUntil'] as String,
    );
  }

  final int baseAmountInr;
  final String createdAt;
  final BoostCheckoutResponseCurrency currency;
  final double? estimatedDistanceKm;
  final String listingId;
  final String partnerId;
  final String partnerName;
  final PartnerType partnerType;
  final String quoteId;
  final PartnerSlaSummaryDto sla;
  final int taxAmountInr;
  final int totalAmountInr;
  final String validUntil;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'baseAmountInr': baseAmountInr,
    'createdAt': createdAt,
    'currency': currency.toJson(),
    if (estimatedDistanceKm != null) 'estimatedDistanceKm': estimatedDistanceKm,
    'listingId': listingId,
    'partnerId': partnerId,
    'partnerName': partnerName,
    'partnerType': partnerType.toJson(),
    'quoteId': quoteId,
    'sla': sla.toJson(),
    'taxAmountInr': taxAmountInr,
    'totalAmountInr': totalAmountInr,
    'validUntil': validUntil,
  };

  PartnerQuoteDto copyWith({
    int? baseAmountInr,
    String? createdAt,
    BoostCheckoutResponseCurrency? currency,
    Object? estimatedDistanceKm = _unset,
    String? listingId,
    String? partnerId,
    String? partnerName,
    PartnerType? partnerType,
    String? quoteId,
    PartnerSlaSummaryDto? sla,
    int? taxAmountInr,
    int? totalAmountInr,
    String? validUntil,
  }) => PartnerQuoteDto(
    baseAmountInr: baseAmountInr ?? this.baseAmountInr,
    createdAt: createdAt ?? this.createdAt,
    currency: currency ?? this.currency,
    estimatedDistanceKm: identical(estimatedDistanceKm, _unset) ? this.estimatedDistanceKm : estimatedDistanceKm as double?,
    listingId: listingId ?? this.listingId,
    partnerId: partnerId ?? this.partnerId,
    partnerName: partnerName ?? this.partnerName,
    partnerType: partnerType ?? this.partnerType,
    quoteId: quoteId ?? this.quoteId,
    sla: sla ?? this.sla,
    taxAmountInr: taxAmountInr ?? this.taxAmountInr,
    totalAmountInr: totalAmountInr ?? this.totalAmountInr,
    validUntil: validUntil ?? this.validUntil,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerQuoteDto &&
          other.baseAmountInr == baseAmountInr &&
          other.createdAt == createdAt &&
          other.currency == currency &&
          other.estimatedDistanceKm == estimatedDistanceKm &&
          other.listingId == listingId &&
          other.partnerId == partnerId &&
          other.partnerName == partnerName &&
          other.partnerType == partnerType &&
          other.quoteId == quoteId &&
          other.sla == sla &&
          other.taxAmountInr == taxAmountInr &&
          other.totalAmountInr == totalAmountInr &&
          other.validUntil == validUntil);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    baseAmountInr,
    createdAt,
    currency,
    estimatedDistanceKm,
    listingId,
    partnerId,
    partnerName,
    partnerType,
    quoteId,
    sla,
    taxAmountInr,
    totalAmountInr,
    validUntil,
  ]);

  @override
  String toString() => 'PartnerQuoteDto(baseAmountInr: $baseAmountInr, createdAt: $createdAt, currency: $currency, estimatedDistanceKm: $estimatedDistanceKm, listingId: $listingId, partnerId: $partnerId, partnerName: $partnerName, partnerType: $partnerType, quoteId: $quoteId, sla: $sla, taxAmountInr: $taxAmountInr, totalAmountInr: $totalAmountInr, validUntil: $validUntil)';
}

@immutable
class PartnerQuoteRequest {
  const PartnerQuoteRequest({
    this.dropoffLocation,
    required this.listingId,
    this.notes,
    required this.partnerType,
    this.pickupLocation,
    required this.preferredDate,
    this.serviceLocation,
  });

  factory PartnerQuoteRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerQuoteRequest(
      dropoffLocation: data['dropoffLocation'] == null ? null : PartnerServiceLocation.fromJson(_asJsonMap(data['dropoffLocation'])),
      listingId: data['listingId'] as String,
      notes: data['notes'] as String?,
      partnerType: PartnerType.fromJson(data['partnerType']),
      pickupLocation: data['pickupLocation'] == null ? null : PartnerServiceLocation.fromJson(_asJsonMap(data['pickupLocation'])),
      preferredDate: data['preferredDate'] as String,
      serviceLocation: data['serviceLocation'] == null ? null : PartnerServiceLocation.fromJson(_asJsonMap(data['serviceLocation'])),
    );
  }

  final PartnerServiceLocation? dropoffLocation;
  final String listingId;
  final String? notes;
  final PartnerType partnerType;
  final PartnerServiceLocation? pickupLocation;
  final String preferredDate;
  final PartnerServiceLocation? serviceLocation;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (dropoffLocation != null) 'dropoffLocation': dropoffLocation!.toJson(),
    'listingId': listingId,
    if (notes != null) 'notes': notes,
    'partnerType': partnerType.toJson(),
    if (pickupLocation != null) 'pickupLocation': pickupLocation!.toJson(),
    'preferredDate': preferredDate,
    if (serviceLocation != null) 'serviceLocation': serviceLocation!.toJson(),
  };

  PartnerQuoteRequest copyWith({
    Object? dropoffLocation = _unset,
    String? listingId,
    Object? notes = _unset,
    PartnerType? partnerType,
    Object? pickupLocation = _unset,
    String? preferredDate,
    Object? serviceLocation = _unset,
  }) => PartnerQuoteRequest(
    dropoffLocation: identical(dropoffLocation, _unset) ? this.dropoffLocation : dropoffLocation as PartnerServiceLocation?,
    listingId: listingId ?? this.listingId,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    partnerType: partnerType ?? this.partnerType,
    pickupLocation: identical(pickupLocation, _unset) ? this.pickupLocation : pickupLocation as PartnerServiceLocation?,
    preferredDate: preferredDate ?? this.preferredDate,
    serviceLocation: identical(serviceLocation, _unset) ? this.serviceLocation : serviceLocation as PartnerServiceLocation?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerQuoteRequest &&
          other.dropoffLocation == dropoffLocation &&
          other.listingId == listingId &&
          other.notes == notes &&
          other.partnerType == partnerType &&
          other.pickupLocation == pickupLocation &&
          other.preferredDate == preferredDate &&
          other.serviceLocation == serviceLocation);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    dropoffLocation,
    listingId,
    notes,
    partnerType,
    pickupLocation,
    preferredDate,
    serviceLocation,
  ]);

  @override
  String toString() => 'PartnerQuoteRequest(dropoffLocation: $dropoffLocation, listingId: $listingId, notes: $notes, partnerType: $partnerType, pickupLocation: $pickupLocation, preferredDate: $preferredDate, serviceLocation: $serviceLocation)';
}

@immutable
class PartnerQuotesResponse {
  const PartnerQuotesResponse({
    required this.quotes,
  });

  factory PartnerQuotesResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerQuotesResponse(
      quotes: _asJsonList(data['quotes']).map<PartnerQuoteDto>((Object? item0) => PartnerQuoteDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<PartnerQuoteDto> quotes;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'quotes': quotes.map<Map<String, dynamic>>((PartnerQuoteDto item0) => item0.toJson()).toList(growable: false),
  };

  PartnerQuotesResponse copyWith({
    List<PartnerQuoteDto>? quotes,
  }) => PartnerQuotesResponse(
    quotes: quotes ?? this.quotes,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerQuotesResponse &&
          _deepEquals.equals(other.quotes, quotes));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(quotes),
  ]);

  @override
  String toString() => 'PartnerQuotesResponse(quotes: $quotes)';
}

@immutable
class PartnerServiceLocation {
  const PartnerServiceLocation({
    required this.district,
    this.floorNumber,
    this.hasServiceLift,
    required this.localityName,
    this.pincode,
    this.point,
    this.state = 'Kerala',
  });

  factory PartnerServiceLocation.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerServiceLocation(
      district: data['district'] as String,
      floorNumber: (data['floorNumber'] as num?)?.toInt(),
      hasServiceLift: data['hasServiceLift'] as bool?,
      localityName: data['localityName'] as String,
      pincode: data['pincode'] as String?,
      point: data['point'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['point'])),
      state: (data['state'] as String?) ?? 'Kerala',
    );
  }

  final String district;
  final int? floorNumber;
  final bool? hasServiceLift;
  final String localityName;
  final String? pincode;
  final GeoPoint? point;
  final String state;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'district': district,
    if (floorNumber != null) 'floorNumber': floorNumber,
    if (hasServiceLift != null) 'hasServiceLift': hasServiceLift,
    'localityName': localityName,
    if (pincode != null) 'pincode': pincode,
    if (point != null) 'point': point!.toJson(),
    'state': state,
  };

  PartnerServiceLocation copyWith({
    String? district,
    Object? floorNumber = _unset,
    Object? hasServiceLift = _unset,
    String? localityName,
    Object? pincode = _unset,
    Object? point = _unset,
    String? state,
  }) => PartnerServiceLocation(
    district: district ?? this.district,
    floorNumber: identical(floorNumber, _unset) ? this.floorNumber : floorNumber as int?,
    hasServiceLift: identical(hasServiceLift, _unset) ? this.hasServiceLift : hasServiceLift as bool?,
    localityName: localityName ?? this.localityName,
    pincode: identical(pincode, _unset) ? this.pincode : pincode as String?,
    point: identical(point, _unset) ? this.point : point as GeoPoint?,
    state: state ?? this.state,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerServiceLocation &&
          other.district == district &&
          other.floorNumber == floorNumber &&
          other.hasServiceLift == hasServiceLift &&
          other.localityName == localityName &&
          other.pincode == pincode &&
          other.point == point &&
          other.state == state);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    district,
    floorNumber,
    hasServiceLift,
    localityName,
    pincode,
    point,
    state,
  ]);

  @override
  String toString() => 'PartnerServiceLocation(district: $district, floorNumber: $floorNumber, hasServiceLift: $hasServiceLift, localityName: $localityName, pincode: $pincode, point: $point, state: $state)';
}

@immutable
class PartnerSlaSummaryDto {
  const PartnerSlaSummaryDto({
    this.breachReason,
    this.completedAt,
    required this.promisedCompletionHours,
    required this.promisedResponseMinutes,
    this.respondedAt,
    required this.slaDueAt,
    required this.status,
  });

  factory PartnerSlaSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerSlaSummaryDto(
      breachReason: data['breachReason'] as String?,
      completedAt: data['completedAt'] as String?,
      promisedCompletionHours: (data['promisedCompletionHours'] as num).toInt(),
      promisedResponseMinutes: (data['promisedResponseMinutes'] as num).toInt(),
      respondedAt: data['respondedAt'] as String?,
      slaDueAt: data['slaDueAt'] as String,
      status: PartnerSlaStatus.fromJson(data['status']),
    );
  }

  final String? breachReason;
  final String? completedAt;
  final int promisedCompletionHours;
  final int promisedResponseMinutes;
  final String? respondedAt;
  final String slaDueAt;
  final PartnerSlaStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (breachReason != null) 'breachReason': breachReason,
    if (completedAt != null) 'completedAt': completedAt,
    'promisedCompletionHours': promisedCompletionHours,
    'promisedResponseMinutes': promisedResponseMinutes,
    if (respondedAt != null) 'respondedAt': respondedAt,
    'slaDueAt': slaDueAt,
    'status': status.toJson(),
  };

  PartnerSlaSummaryDto copyWith({
    Object? breachReason = _unset,
    Object? completedAt = _unset,
    int? promisedCompletionHours,
    int? promisedResponseMinutes,
    Object? respondedAt = _unset,
    String? slaDueAt,
    PartnerSlaStatus? status,
  }) => PartnerSlaSummaryDto(
    breachReason: identical(breachReason, _unset) ? this.breachReason : breachReason as String?,
    completedAt: identical(completedAt, _unset) ? this.completedAt : completedAt as String?,
    promisedCompletionHours: promisedCompletionHours ?? this.promisedCompletionHours,
    promisedResponseMinutes: promisedResponseMinutes ?? this.promisedResponseMinutes,
    respondedAt: identical(respondedAt, _unset) ? this.respondedAt : respondedAt as String?,
    slaDueAt: slaDueAt ?? this.slaDueAt,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerSlaSummaryDto &&
          other.breachReason == breachReason &&
          other.completedAt == completedAt &&
          other.promisedCompletionHours == promisedCompletionHours &&
          other.promisedResponseMinutes == promisedResponseMinutes &&
          other.respondedAt == respondedAt &&
          other.slaDueAt == slaDueAt &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    breachReason,
    completedAt,
    promisedCompletionHours,
    promisedResponseMinutes,
    respondedAt,
    slaDueAt,
    status,
  ]);

  @override
  String toString() => 'PartnerSlaSummaryDto(breachReason: $breachReason, completedAt: $completedAt, promisedCompletionHours: $promisedCompletionHours, promisedResponseMinutes: $promisedResponseMinutes, respondedAt: $respondedAt, slaDueAt: $slaDueAt, status: $status)';
}

@immutable
class PartnerWebhookAckResponse {
  const PartnerWebhookAckResponse({
    required this.eventId,
    required this.processedAt,
    required this.received,
  });

  factory PartnerWebhookAckResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerWebhookAckResponse(
      eventId: data['eventId'] as String,
      processedAt: data['processedAt'] as String,
      received: data['received'] as bool,
    );
  }

  final String eventId;
  final String processedAt;
  final bool received;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'eventId': eventId,
    'processedAt': processedAt,
    'received': received,
  };

  PartnerWebhookAckResponse copyWith({
    String? eventId,
    String? processedAt,
    bool? received,
  }) => PartnerWebhookAckResponse(
    eventId: eventId ?? this.eventId,
    processedAt: processedAt ?? this.processedAt,
    received: received ?? this.received,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerWebhookAckResponse &&
          other.eventId == eventId &&
          other.processedAt == processedAt &&
          other.received == received);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    eventId,
    processedAt,
    received,
  ]);

  @override
  String toString() => 'PartnerWebhookAckResponse(eventId: $eventId, processedAt: $processedAt, received: $received)';
}

@immutable
class PartnerWebhookEventDto {
  const PartnerWebhookEventDto({
    required this.bookingId,
    required this.bookingStatus,
    required this.eventId,
    required this.eventType,
    this.externalReference,
    this.inspectionReport,
    required this.occurredAt,
    required this.partnerId,
    required this.partnerType,
    required this.signature,
    required this.sla,
  });

  factory PartnerWebhookEventDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PartnerWebhookEventDto(
      bookingId: data['bookingId'] as String,
      bookingStatus: PartnerBookingStatus.fromJson(data['bookingStatus']),
      eventId: data['eventId'] as String,
      eventType: PartnerWebhookEventType.fromJson(data['eventType']),
      externalReference: data['externalReference'] as String?,
      inspectionReport: data['inspectionReport'] == null ? null : PartnerInspectionReportSummaryDto.fromJson(_asJsonMap(data['inspectionReport'])),
      occurredAt: data['occurredAt'] as String,
      partnerId: data['partnerId'] as String,
      partnerType: PartnerType.fromJson(data['partnerType']),
      signature: data['signature'] as String,
      sla: PartnerSlaSummaryDto.fromJson(_asJsonMap(data['sla'])),
    );
  }

  final String bookingId;
  final PartnerBookingStatus bookingStatus;
  final String eventId;
  final PartnerWebhookEventType eventType;
  final String? externalReference;
  final PartnerInspectionReportSummaryDto? inspectionReport;
  final String occurredAt;
  final String partnerId;
  final PartnerType partnerType;
  final String signature;
  final PartnerSlaSummaryDto sla;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'bookingId': bookingId,
    'bookingStatus': bookingStatus.toJson(),
    'eventId': eventId,
    'eventType': eventType.toJson(),
    if (externalReference != null) 'externalReference': externalReference,
    if (inspectionReport != null) 'inspectionReport': inspectionReport!.toJson(),
    'occurredAt': occurredAt,
    'partnerId': partnerId,
    'partnerType': partnerType.toJson(),
    'signature': signature,
    'sla': sla.toJson(),
  };

  PartnerWebhookEventDto copyWith({
    String? bookingId,
    PartnerBookingStatus? bookingStatus,
    String? eventId,
    PartnerWebhookEventType? eventType,
    Object? externalReference = _unset,
    Object? inspectionReport = _unset,
    String? occurredAt,
    String? partnerId,
    PartnerType? partnerType,
    String? signature,
    PartnerSlaSummaryDto? sla,
  }) => PartnerWebhookEventDto(
    bookingId: bookingId ?? this.bookingId,
    bookingStatus: bookingStatus ?? this.bookingStatus,
    eventId: eventId ?? this.eventId,
    eventType: eventType ?? this.eventType,
    externalReference: identical(externalReference, _unset) ? this.externalReference : externalReference as String?,
    inspectionReport: identical(inspectionReport, _unset) ? this.inspectionReport : inspectionReport as PartnerInspectionReportSummaryDto?,
    occurredAt: occurredAt ?? this.occurredAt,
    partnerId: partnerId ?? this.partnerId,
    partnerType: partnerType ?? this.partnerType,
    signature: signature ?? this.signature,
    sla: sla ?? this.sla,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PartnerWebhookEventDto &&
          other.bookingId == bookingId &&
          other.bookingStatus == bookingStatus &&
          other.eventId == eventId &&
          other.eventType == eventType &&
          other.externalReference == externalReference &&
          other.inspectionReport == inspectionReport &&
          other.occurredAt == occurredAt &&
          other.partnerId == partnerId &&
          other.partnerType == partnerType &&
          other.signature == signature &&
          other.sla == sla);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    bookingId,
    bookingStatus,
    eventId,
    eventType,
    externalReference,
    inspectionReport,
    occurredAt,
    partnerId,
    partnerType,
    signature,
    sla,
  ]);

  @override
  String toString() => 'PartnerWebhookEventDto(bookingId: $bookingId, bookingStatus: $bookingStatus, eventId: $eventId, eventType: $eventType, externalReference: $externalReference, inspectionReport: $inspectionReport, occurredAt: $occurredAt, partnerId: $partnerId, partnerType: $partnerType, signature: $signature, sla: $sla)';
}

@immutable
class PatTokenSummaryDto {
  const PatTokenSummaryDto({
    required this.createdAt,
    this.expiresAt,
    required this.id,
    required this.kind,
    this.lastUsedAt,
    required this.name,
    required this.quotaTier,
    required this.scopes,
    required this.tokenPrefix,
  });

  factory PatTokenSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PatTokenSummaryDto(
      createdAt: data['createdAt'] as String,
      expiresAt: data['expiresAt'] as String?,
      id: data['id'] as String,
      kind: ApiTokenKind.fromJson(data['kind']),
      lastUsedAt: data['lastUsedAt'] as String?,
      name: data['name'] as String,
      quotaTier: QuotaTier.fromJson(data['quotaTier']),
      scopes: _asJsonList(data['scopes']).map<McpScope>((Object? item0) => McpScope.fromJson(item0)).toList(growable: false),
      tokenPrefix: data['tokenPrefix'] as String,
    );
  }

  final String createdAt;
  final String? expiresAt;
  final String id;
  final ApiTokenKind kind;
  final String? lastUsedAt;
  final String name;
  final QuotaTier quotaTier;
  final List<McpScope> scopes;
  final String tokenPrefix;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'createdAt': createdAt,
    'expiresAt': expiresAt,
    'id': id,
    'kind': kind.toJson(),
    'lastUsedAt': lastUsedAt,
    'name': name,
    'quotaTier': quotaTier.toJson(),
    'scopes': scopes.map<String>((McpScope item0) => item0.toJson()).toList(growable: false),
    'tokenPrefix': tokenPrefix,
  };

  PatTokenSummaryDto copyWith({
    String? createdAt,
    Object? expiresAt = _unset,
    String? id,
    ApiTokenKind? kind,
    Object? lastUsedAt = _unset,
    String? name,
    QuotaTier? quotaTier,
    List<McpScope>? scopes,
    String? tokenPrefix,
  }) => PatTokenSummaryDto(
    createdAt: createdAt ?? this.createdAt,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    id: id ?? this.id,
    kind: kind ?? this.kind,
    lastUsedAt: identical(lastUsedAt, _unset) ? this.lastUsedAt : lastUsedAt as String?,
    name: name ?? this.name,
    quotaTier: quotaTier ?? this.quotaTier,
    scopes: scopes ?? this.scopes,
    tokenPrefix: tokenPrefix ?? this.tokenPrefix,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PatTokenSummaryDto &&
          other.createdAt == createdAt &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.kind == kind &&
          other.lastUsedAt == lastUsedAt &&
          other.name == name &&
          other.quotaTier == quotaTier &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.tokenPrefix == tokenPrefix);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    expiresAt,
    id,
    kind,
    lastUsedAt,
    name,
    quotaTier,
    _deepEquals.hash(scopes),
    tokenPrefix,
  ]);

  @override
  String toString() => 'PatTokenSummaryDto(createdAt: $createdAt, expiresAt: $expiresAt, id: $id, kind: $kind, lastUsedAt: $lastUsedAt, name: $name, quotaTier: $quotaTier, scopes: $scopes, tokenPrefix: $tokenPrefix)';
}

@immutable
class PaymentWebhookPayloadDto {
  const PaymentWebhookPayloadDto({
    required this.amountInr,
    this.currency = BoostCheckoutResponseCurrency.inr,
    required this.eventId,
    required this.eventType,
    required this.occurredAt,
    required this.provider,
    required this.providerOrderId,
    this.providerPaymentId,
    this.rawMeta,
    this.signature,
    required this.status,
  });

  factory PaymentWebhookPayloadDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PaymentWebhookPayloadDto(
      amountInr: (data['amountInr'] as num).toInt(),
      currency: data['currency'] == null ? BoostCheckoutResponseCurrency.inr : BoostCheckoutResponseCurrency.fromJson(data['currency']),
      eventId: data['eventId'] as String,
      eventType: PaymentWebhookEventType.fromJson(data['eventType']),
      occurredAt: data['occurredAt'] as String,
      provider: PaymentProvider.fromJson(data['provider']),
      providerOrderId: data['providerOrderId'] as String,
      providerPaymentId: data['providerPaymentId'] as String?,
      rawMeta: data['rawMeta'] == null ? null : _asJsonMap(data['rawMeta']),
      signature: data['signature'] as String?,
      status: PaymentStatus.fromJson(data['status']),
    );
  }

  final int amountInr;
  final BoostCheckoutResponseCurrency currency;
  final String eventId;
  final PaymentWebhookEventType eventType;
  final String occurredAt;
  final PaymentProvider provider;
  final String providerOrderId;
  final String? providerPaymentId;
  final Map<String, dynamic>? rawMeta;
  final String? signature;
  final PaymentStatus status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    'currency': currency.toJson(),
    'eventId': eventId,
    'eventType': eventType.toJson(),
    'occurredAt': occurredAt,
    'provider': provider.toJson(),
    'providerOrderId': providerOrderId,
    if (providerPaymentId != null) 'providerPaymentId': providerPaymentId,
    if (rawMeta != null) 'rawMeta': rawMeta,
    if (signature != null) 'signature': signature,
    'status': status.toJson(),
  };

  PaymentWebhookPayloadDto copyWith({
    int? amountInr,
    BoostCheckoutResponseCurrency? currency,
    String? eventId,
    PaymentWebhookEventType? eventType,
    String? occurredAt,
    PaymentProvider? provider,
    String? providerOrderId,
    Object? providerPaymentId = _unset,
    Object? rawMeta = _unset,
    Object? signature = _unset,
    PaymentStatus? status,
  }) => PaymentWebhookPayloadDto(
    amountInr: amountInr ?? this.amountInr,
    currency: currency ?? this.currency,
    eventId: eventId ?? this.eventId,
    eventType: eventType ?? this.eventType,
    occurredAt: occurredAt ?? this.occurredAt,
    provider: provider ?? this.provider,
    providerOrderId: providerOrderId ?? this.providerOrderId,
    providerPaymentId: identical(providerPaymentId, _unset) ? this.providerPaymentId : providerPaymentId as String?,
    rawMeta: identical(rawMeta, _unset) ? this.rawMeta : rawMeta as Map<String, dynamic>?,
    signature: identical(signature, _unset) ? this.signature : signature as String?,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PaymentWebhookPayloadDto &&
          other.amountInr == amountInr &&
          other.currency == currency &&
          other.eventId == eventId &&
          other.eventType == eventType &&
          other.occurredAt == occurredAt &&
          other.provider == provider &&
          other.providerOrderId == providerOrderId &&
          other.providerPaymentId == providerPaymentId &&
          _deepEquals.equals(other.rawMeta, rawMeta) &&
          other.signature == signature &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    currency,
    eventId,
    eventType,
    occurredAt,
    provider,
    providerOrderId,
    providerPaymentId,
    _deepEquals.hash(rawMeta),
    signature,
    status,
  ]);

  @override
  String toString() => 'PaymentWebhookPayloadDto(amountInr: $amountInr, currency: $currency, eventId: $eventId, eventType: $eventType, occurredAt: $occurredAt, provider: $provider, providerOrderId: $providerOrderId, providerPaymentId: $providerPaymentId, rawMeta: $rawMeta, signature: $signature, status: $status)';
}

@immutable
class PaymentWebhookResponse {
  const PaymentWebhookResponse({
    this.boostId,
    required this.deduplicated,
    required this.received,
  });

  factory PaymentWebhookResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PaymentWebhookResponse(
      boostId: data['boostId'] as String?,
      deduplicated: data['deduplicated'] as bool,
      received: data['received'] as bool,
    );
  }

  final String? boostId;
  final bool deduplicated;
  final bool received;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'boostId': boostId,
    'deduplicated': deduplicated,
    'received': received,
  };

  PaymentWebhookResponse copyWith({
    Object? boostId = _unset,
    bool? deduplicated,
    bool? received,
  }) => PaymentWebhookResponse(
    boostId: identical(boostId, _unset) ? this.boostId : boostId as String?,
    deduplicated: deduplicated ?? this.deduplicated,
    received: received ?? this.received,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PaymentWebhookResponse &&
          other.boostId == boostId &&
          other.deduplicated == deduplicated &&
          other.received == received);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    boostId,
    deduplicated,
    received,
  ]);

  @override
  String toString() => 'PaymentWebhookResponse(boostId: $boostId, deduplicated: $deduplicated, received: $received)';
}

@immutable
class PlatformVersionMapDto {
  const PlatformVersionMapDto({
    required this.android,
    required this.ios,
    this.web,
  });

  factory PlatformVersionMapDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PlatformVersionMapDto(
      android: data['android'] as String,
      ios: data['ios'] as String,
      web: data['web'] as String?,
    );
  }

  final String android;
  final String ios;
  final String? web;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'android': android,
    'ios': ios,
    if (web != null) 'web': web,
  };

  PlatformVersionMapDto copyWith({
    String? android,
    String? ios,
    Object? web = _unset,
  }) => PlatformVersionMapDto(
    android: android ?? this.android,
    ios: ios ?? this.ios,
    web: identical(web, _unset) ? this.web : web as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PlatformVersionMapDto &&
          other.android == android &&
          other.ios == ios &&
          other.web == web);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    android,
    ios,
    web,
  ]);

  @override
  String toString() => 'PlatformVersionMapDto(android: $android, ios: $ios, web: $web)';
}

@immutable
class PresignUploadBody {
  const PresignUploadBody({
    this.clientExifCapturedAt,
    this.listingId,
    required this.mimeType,
    required this.purpose,
    required this.sizeBytes,
    this.takenInApp = false,
    this.type = MediaKind.image,
  });

  factory PresignUploadBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PresignUploadBody(
      clientExifCapturedAt: data['clientExifCapturedAt'] as String?,
      listingId: data['listingId'] as String?,
      mimeType: AllowedUploadMime.fromJson(data['mimeType']),
      purpose: MediaPurpose.fromJson(data['purpose']),
      sizeBytes: (data['sizeBytes'] as num).toInt(),
      takenInApp: (data['takenInApp'] as bool?) ?? false,
      type: data['type'] == null ? MediaKind.image : MediaKind.fromJson(data['type']),
    );
  }

  final String? clientExifCapturedAt;
  final String? listingId;
  final AllowedUploadMime mimeType;
  final MediaPurpose purpose;
  final int sizeBytes;
  final bool takenInApp;
  final MediaKind type;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (clientExifCapturedAt != null) 'clientExifCapturedAt': clientExifCapturedAt,
    if (listingId != null) 'listingId': listingId,
    'mimeType': mimeType.toJson(),
    'purpose': purpose.toJson(),
    'sizeBytes': sizeBytes,
    'takenInApp': takenInApp,
    'type': type.toJson(),
  };

  PresignUploadBody copyWith({
    Object? clientExifCapturedAt = _unset,
    Object? listingId = _unset,
    AllowedUploadMime? mimeType,
    MediaPurpose? purpose,
    int? sizeBytes,
    bool? takenInApp,
    MediaKind? type,
  }) => PresignUploadBody(
    clientExifCapturedAt: identical(clientExifCapturedAt, _unset) ? this.clientExifCapturedAt : clientExifCapturedAt as String?,
    listingId: identical(listingId, _unset) ? this.listingId : listingId as String?,
    mimeType: mimeType ?? this.mimeType,
    purpose: purpose ?? this.purpose,
    sizeBytes: sizeBytes ?? this.sizeBytes,
    takenInApp: takenInApp ?? this.takenInApp,
    type: type ?? this.type,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PresignUploadBody &&
          other.clientExifCapturedAt == clientExifCapturedAt &&
          other.listingId == listingId &&
          other.mimeType == mimeType &&
          other.purpose == purpose &&
          other.sizeBytes == sizeBytes &&
          other.takenInApp == takenInApp &&
          other.type == type);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    clientExifCapturedAt,
    listingId,
    mimeType,
    purpose,
    sizeBytes,
    takenInApp,
    type,
  ]);

  @override
  String toString() => 'PresignUploadBody(clientExifCapturedAt: $clientExifCapturedAt, listingId: $listingId, mimeType: $mimeType, purpose: $purpose, sizeBytes: $sizeBytes, takenInApp: $takenInApp, type: $type)';
}

@immutable
class PresignUploadResponse {
  const PresignUploadResponse({
    required this.expiresAt,
    required this.mediaId,
    required this.method,
    required this.objectKey,
    required this.requiredHeaders,
    required this.uploadUrl,
  });

  factory PresignUploadResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PresignUploadResponse(
      expiresAt: data['expiresAt'] as String,
      mediaId: data['mediaId'] as String,
      method: UploadHttpMethod.fromJson(data['method']),
      objectKey: data['objectKey'] as String,
      requiredHeaders: _asJsonMap(data['requiredHeaders']).map<String, String>((String k0, Object? v0) => MapEntry<String, String>(k0, v0 as String)),
      uploadUrl: data['uploadUrl'] as String,
    );
  }

  final String expiresAt;
  final String mediaId;
  final UploadHttpMethod method;
  final String objectKey;
  final Map<String, String> requiredHeaders;
  final String uploadUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'expiresAt': expiresAt,
    'mediaId': mediaId,
    'method': method.toJson(),
    'objectKey': objectKey,
    'requiredHeaders': requiredHeaders,
    'uploadUrl': uploadUrl,
  };

  PresignUploadResponse copyWith({
    String? expiresAt,
    String? mediaId,
    UploadHttpMethod? method,
    String? objectKey,
    Map<String, String>? requiredHeaders,
    String? uploadUrl,
  }) => PresignUploadResponse(
    expiresAt: expiresAt ?? this.expiresAt,
    mediaId: mediaId ?? this.mediaId,
    method: method ?? this.method,
    objectKey: objectKey ?? this.objectKey,
    requiredHeaders: requiredHeaders ?? this.requiredHeaders,
    uploadUrl: uploadUrl ?? this.uploadUrl,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PresignUploadResponse &&
          other.expiresAt == expiresAt &&
          other.mediaId == mediaId &&
          other.method == method &&
          other.objectKey == objectKey &&
          _deepEquals.equals(other.requiredHeaders, requiredHeaders) &&
          other.uploadUrl == uploadUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expiresAt,
    mediaId,
    method,
    objectKey,
    _deepEquals.hash(requiredHeaders),
    uploadUrl,
  ]);

  @override
  String toString() => 'PresignUploadResponse(expiresAt: $expiresAt, mediaId: $mediaId, method: $method, objectKey: $objectKey, requiredHeaders: $requiredHeaders, uploadUrl: $uploadUrl)';
}

@immutable
class PriceDisplay {
  const PriceDisplay({
    required this.amountInr,
    required this.formatted,
    required this.listingType,
    required this.negotiable,
    this.pricePerUnit,
    required this.shortFormatted,
  });

  factory PriceDisplay.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PriceDisplay(
      amountInr: (data['amountInr'] as num).toInt(),
      formatted: data['formatted'] as String,
      listingType: ListingType.fromJson(data['listingType']),
      negotiable: data['negotiable'] as bool,
      pricePerUnit: data['pricePerUnit'] == null ? null : PricePerUnitDisplay.fromJson(_asJsonMap(data['pricePerUnit'])),
      shortFormatted: data['shortFormatted'] as String,
    );
  }

  final int amountInr;
  final String formatted;
  final ListingType listingType;
  final bool negotiable;
  final PricePerUnitDisplay? pricePerUnit;
  final String shortFormatted;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'amountInr': amountInr,
    'formatted': formatted,
    'listingType': listingType.toJson(),
    'negotiable': negotiable,
    if (pricePerUnit != null) 'pricePerUnit': pricePerUnit!.toJson(),
    'shortFormatted': shortFormatted,
  };

  PriceDisplay copyWith({
    int? amountInr,
    String? formatted,
    ListingType? listingType,
    bool? negotiable,
    Object? pricePerUnit = _unset,
    String? shortFormatted,
  }) => PriceDisplay(
    amountInr: amountInr ?? this.amountInr,
    formatted: formatted ?? this.formatted,
    listingType: listingType ?? this.listingType,
    negotiable: negotiable ?? this.negotiable,
    pricePerUnit: identical(pricePerUnit, _unset) ? this.pricePerUnit : pricePerUnit as PricePerUnitDisplay?,
    shortFormatted: shortFormatted ?? this.shortFormatted,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PriceDisplay &&
          other.amountInr == amountInr &&
          other.formatted == formatted &&
          other.listingType == listingType &&
          other.negotiable == negotiable &&
          other.pricePerUnit == pricePerUnit &&
          other.shortFormatted == shortFormatted);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    amountInr,
    formatted,
    listingType,
    negotiable,
    pricePerUnit,
    shortFormatted,
  ]);

  @override
  String toString() => 'PriceDisplay(amountInr: $amountInr, formatted: $formatted, listingType: $listingType, negotiable: $negotiable, pricePerUnit: $pricePerUnit, shortFormatted: $shortFormatted)';
}

@immutable
class PriceEstimateRequest {
  const PriceEstimateRequest({
    this.askingPriceInr,
    this.attributes = const <String, dynamic>{},
    required this.categoryKey,
    this.condition,
    this.listingType = ListingType.sale,
    this.localityId,
    this.modeKey,
    required this.point,
    this.radiusKm = 25.0,
  });

  factory PriceEstimateRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PriceEstimateRequest(
      askingPriceInr: (data['askingPriceInr'] as num?)?.toInt(),
      attributes: data['attributes'] == null ? const <String, dynamic>{} : _asJsonMap(data['attributes']),
      categoryKey: data['categoryKey'] as String,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      listingType: data['listingType'] == null ? ListingType.sale : ListingType.fromJson(data['listingType']),
      localityId: data['localityId'] as String?,
      modeKey: data['modeKey'] == null ? null : ModeKey.fromJson(data['modeKey']),
      point: GeoPoint.fromJson(_asJsonMap(data['point'])),
      radiusKm: (data['radiusKm'] as num?)?.toDouble() ?? 25.0,
    );
  }

  final int? askingPriceInr;
  final Map<String, dynamic> attributes;
  final String categoryKey;
  final ItemCondition? condition;
  final ListingType listingType;
  final String? localityId;
  final ModeKey? modeKey;
  final GeoPoint point;
  final double radiusKm;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (askingPriceInr != null) 'askingPriceInr': askingPriceInr,
    'attributes': attributes,
    'categoryKey': categoryKey,
    if (condition != null) 'condition': condition!.toJson(),
    'listingType': listingType.toJson(),
    if (localityId != null) 'localityId': localityId,
    if (modeKey != null) 'modeKey': modeKey!.toJson(),
    'point': point.toJson(),
    'radiusKm': radiusKm,
  };

  PriceEstimateRequest copyWith({
    Object? askingPriceInr = _unset,
    Map<String, dynamic>? attributes,
    String? categoryKey,
    Object? condition = _unset,
    ListingType? listingType,
    Object? localityId = _unset,
    Object? modeKey = _unset,
    GeoPoint? point,
    double? radiusKm,
  }) => PriceEstimateRequest(
    askingPriceInr: identical(askingPriceInr, _unset) ? this.askingPriceInr : askingPriceInr as int?,
    attributes: attributes ?? this.attributes,
    categoryKey: categoryKey ?? this.categoryKey,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    listingType: listingType ?? this.listingType,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    modeKey: identical(modeKey, _unset) ? this.modeKey : modeKey as ModeKey?,
    point: point ?? this.point,
    radiusKm: radiusKm ?? this.radiusKm,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PriceEstimateRequest &&
          other.askingPriceInr == askingPriceInr &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          other.listingType == listingType &&
          other.localityId == localityId &&
          other.modeKey == modeKey &&
          other.point == point &&
          other.radiusKm == radiusKm);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    askingPriceInr,
    _deepEquals.hash(attributes),
    categoryKey,
    condition,
    listingType,
    localityId,
    modeKey,
    point,
    radiusKm,
  ]);

  @override
  String toString() => 'PriceEstimateRequest(askingPriceInr: $askingPriceInr, attributes: $attributes, categoryKey: $categoryKey, condition: $condition, listingType: $listingType, localityId: $localityId, modeKey: $modeKey, point: $point, radiusKm: $radiusKm)';
}

@immutable
class PriceEstimateResponse {
  const PriceEstimateResponse({
    required this.band,
    required this.categoryKey,
    required this.computedAt,
    required this.insight,
    required this.listingType,
  });

  factory PriceEstimateResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PriceEstimateResponse(
      band: FairPriceBand.fromJson(_asJsonMap(data['band'])),
      categoryKey: data['categoryKey'] as String,
      computedAt: data['computedAt'] as String,
      insight: PriceInsightDto.fromJson(_asJsonMap(data['insight'])),
      listingType: ListingType.fromJson(data['listingType']),
    );
  }

  final FairPriceBand band;
  final String categoryKey;
  final String computedAt;
  final PriceInsightDto insight;
  final ListingType listingType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'band': band.toJson(),
    'categoryKey': categoryKey,
    'computedAt': computedAt,
    'insight': insight.toJson(),
    'listingType': listingType.toJson(),
  };

  PriceEstimateResponse copyWith({
    FairPriceBand? band,
    String? categoryKey,
    String? computedAt,
    PriceInsightDto? insight,
    ListingType? listingType,
  }) => PriceEstimateResponse(
    band: band ?? this.band,
    categoryKey: categoryKey ?? this.categoryKey,
    computedAt: computedAt ?? this.computedAt,
    insight: insight ?? this.insight,
    listingType: listingType ?? this.listingType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PriceEstimateResponse &&
          other.band == band &&
          other.categoryKey == categoryKey &&
          other.computedAt == computedAt &&
          other.insight == insight &&
          other.listingType == listingType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    band,
    categoryKey,
    computedAt,
    insight,
    listingType,
  ]);

  @override
  String toString() => 'PriceEstimateResponse(band: $band, categoryKey: $categoryKey, computedAt: $computedAt, insight: $insight, listingType: $listingType)';
}

@immutable
class PriceInsightDto {
  const PriceInsightDto({
    required this.confidence,
    this.deltaPct,
    this.medianInr,
    this.p25Inr,
    this.p75Inr,
    this.pricePerUnitLabel,
    this.pricePerUnitValue,
    required this.radiusKm,
    required this.sampleCount,
    this.suggestedMaxInr,
    this.suggestedMinInr,
    required this.summaryText,
    required this.suppressed,
    required this.verdict,
    required this.windowDays,
  });

  factory PriceInsightDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PriceInsightDto(
      confidence: (data['confidence'] as num).toDouble(),
      deltaPct: (data['deltaPct'] as num?)?.toDouble(),
      medianInr: (data['medianInr'] as num?)?.toInt(),
      p25Inr: (data['p25Inr'] as num?)?.toInt(),
      p75Inr: (data['p75Inr'] as num?)?.toInt(),
      pricePerUnitLabel: data['pricePerUnitLabel'] as String?,
      pricePerUnitValue: (data['pricePerUnitValue'] as num?)?.toDouble(),
      radiusKm: (data['radiusKm'] as num).toDouble(),
      sampleCount: (data['sampleCount'] as num).toInt(),
      suggestedMaxInr: (data['suggestedMaxInr'] as num?)?.toInt(),
      suggestedMinInr: (data['suggestedMinInr'] as num?)?.toInt(),
      summaryText: data['summaryText'] as String,
      suppressed: data['suppressed'] as bool,
      verdict: PriceVerdict.fromJson(data['verdict']),
      windowDays: (data['windowDays'] as num).toInt(),
    );
  }

  final double confidence;
  final double? deltaPct;
  final int? medianInr;
  final int? p25Inr;
  final int? p75Inr;
  final String? pricePerUnitLabel;
  final double? pricePerUnitValue;
  final double radiusKm;
  final int sampleCount;
  final int? suggestedMaxInr;
  final int? suggestedMinInr;
  final String summaryText;
  final bool suppressed;
  final PriceVerdict verdict;
  final int windowDays;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'confidence': confidence,
    'deltaPct': deltaPct,
    'medianInr': medianInr,
    'p25Inr': p25Inr,
    'p75Inr': p75Inr,
    if (pricePerUnitLabel != null) 'pricePerUnitLabel': pricePerUnitLabel,
    if (pricePerUnitValue != null) 'pricePerUnitValue': pricePerUnitValue,
    'radiusKm': radiusKm,
    'sampleCount': sampleCount,
    'suggestedMaxInr': suggestedMaxInr,
    'suggestedMinInr': suggestedMinInr,
    'summaryText': summaryText,
    'suppressed': suppressed,
    'verdict': verdict.toJson(),
    'windowDays': windowDays,
  };

  PriceInsightDto copyWith({
    double? confidence,
    Object? deltaPct = _unset,
    Object? medianInr = _unset,
    Object? p25Inr = _unset,
    Object? p75Inr = _unset,
    Object? pricePerUnitLabel = _unset,
    Object? pricePerUnitValue = _unset,
    double? radiusKm,
    int? sampleCount,
    Object? suggestedMaxInr = _unset,
    Object? suggestedMinInr = _unset,
    String? summaryText,
    bool? suppressed,
    PriceVerdict? verdict,
    int? windowDays,
  }) => PriceInsightDto(
    confidence: confidence ?? this.confidence,
    deltaPct: identical(deltaPct, _unset) ? this.deltaPct : deltaPct as double?,
    medianInr: identical(medianInr, _unset) ? this.medianInr : medianInr as int?,
    p25Inr: identical(p25Inr, _unset) ? this.p25Inr : p25Inr as int?,
    p75Inr: identical(p75Inr, _unset) ? this.p75Inr : p75Inr as int?,
    pricePerUnitLabel: identical(pricePerUnitLabel, _unset) ? this.pricePerUnitLabel : pricePerUnitLabel as String?,
    pricePerUnitValue: identical(pricePerUnitValue, _unset) ? this.pricePerUnitValue : pricePerUnitValue as double?,
    radiusKm: radiusKm ?? this.radiusKm,
    sampleCount: sampleCount ?? this.sampleCount,
    suggestedMaxInr: identical(suggestedMaxInr, _unset) ? this.suggestedMaxInr : suggestedMaxInr as int?,
    suggestedMinInr: identical(suggestedMinInr, _unset) ? this.suggestedMinInr : suggestedMinInr as int?,
    summaryText: summaryText ?? this.summaryText,
    suppressed: suppressed ?? this.suppressed,
    verdict: verdict ?? this.verdict,
    windowDays: windowDays ?? this.windowDays,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PriceInsightDto &&
          other.confidence == confidence &&
          other.deltaPct == deltaPct &&
          other.medianInr == medianInr &&
          other.p25Inr == p25Inr &&
          other.p75Inr == p75Inr &&
          other.pricePerUnitLabel == pricePerUnitLabel &&
          other.pricePerUnitValue == pricePerUnitValue &&
          other.radiusKm == radiusKm &&
          other.sampleCount == sampleCount &&
          other.suggestedMaxInr == suggestedMaxInr &&
          other.suggestedMinInr == suggestedMinInr &&
          other.summaryText == summaryText &&
          other.suppressed == suppressed &&
          other.verdict == verdict &&
          other.windowDays == windowDays);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    confidence,
    deltaPct,
    medianInr,
    p25Inr,
    p75Inr,
    pricePerUnitLabel,
    pricePerUnitValue,
    radiusKm,
    sampleCount,
    suggestedMaxInr,
    suggestedMinInr,
    summaryText,
    suppressed,
    verdict,
    windowDays,
  ]);

  @override
  String toString() => 'PriceInsightDto(confidence: $confidence, deltaPct: $deltaPct, medianInr: $medianInr, p25Inr: $p25Inr, p75Inr: $p75Inr, pricePerUnitLabel: $pricePerUnitLabel, pricePerUnitValue: $pricePerUnitValue, radiusKm: $radiusKm, sampleCount: $sampleCount, suggestedMaxInr: $suggestedMaxInr, suggestedMinInr: $suggestedMinInr, summaryText: $summaryText, suppressed: $suppressed, verdict: $verdict, windowDays: $windowDays)';
}

@immutable
class PricePerUnitDisplay {
  const PricePerUnitDisplay({
    required this.formatted,
    required this.unit,
    required this.value,
  });

  factory PricePerUnitDisplay.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PricePerUnitDisplay(
      formatted: data['formatted'] as String,
      unit: data['unit'] as String,
      value: (data['value'] as num).toDouble(),
    );
  }

  final String formatted;
  final String unit;
  final double value;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'formatted': formatted,
    'unit': unit,
    'value': value,
  };

  PricePerUnitDisplay copyWith({
    String? formatted,
    String? unit,
    double? value,
  }) => PricePerUnitDisplay(
    formatted: formatted ?? this.formatted,
    unit: unit ?? this.unit,
    value: value ?? this.value,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PricePerUnitDisplay &&
          other.formatted == formatted &&
          other.unit == unit &&
          other.value == value);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    formatted,
    unit,
    value,
  ]);

  @override
  String toString() => 'PricePerUnitDisplay(formatted: $formatted, unit: $unit, value: $value)';
}

@immutable
class PriceTrendPointDto {
  const PriceTrendPointDto({
    this.medianInr,
    this.p25Inr,
    this.p75Inr,
    required this.periodStart,
    required this.sampleCount,
    required this.suppressed,
  });

  factory PriceTrendPointDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PriceTrendPointDto(
      medianInr: (data['medianInr'] as num?)?.toInt(),
      p25Inr: (data['p25Inr'] as num?)?.toInt(),
      p75Inr: (data['p75Inr'] as num?)?.toInt(),
      periodStart: data['periodStart'] as String,
      sampleCount: (data['sampleCount'] as num).toInt(),
      suppressed: data['suppressed'] as bool,
    );
  }

  final int? medianInr;
  final int? p25Inr;
  final int? p75Inr;
  final String periodStart;
  final int sampleCount;
  final bool suppressed;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'medianInr': medianInr,
    'p25Inr': p25Inr,
    'p75Inr': p75Inr,
    'periodStart': periodStart,
    'sampleCount': sampleCount,
    'suppressed': suppressed,
  };

  PriceTrendPointDto copyWith({
    Object? medianInr = _unset,
    Object? p25Inr = _unset,
    Object? p75Inr = _unset,
    String? periodStart,
    int? sampleCount,
    bool? suppressed,
  }) => PriceTrendPointDto(
    medianInr: identical(medianInr, _unset) ? this.medianInr : medianInr as int?,
    p25Inr: identical(p25Inr, _unset) ? this.p25Inr : p25Inr as int?,
    p75Inr: identical(p75Inr, _unset) ? this.p75Inr : p75Inr as int?,
    periodStart: periodStart ?? this.periodStart,
    sampleCount: sampleCount ?? this.sampleCount,
    suppressed: suppressed ?? this.suppressed,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PriceTrendPointDto &&
          other.medianInr == medianInr &&
          other.p25Inr == p25Inr &&
          other.p75Inr == p75Inr &&
          other.periodStart == periodStart &&
          other.sampleCount == sampleCount &&
          other.suppressed == suppressed);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    medianInr,
    p25Inr,
    p75Inr,
    periodStart,
    sampleCount,
    suppressed,
  ]);

  @override
  String toString() => 'PriceTrendPointDto(medianInr: $medianInr, p25Inr: $p25Inr, p75Inr: $p75Inr, periodStart: $periodStart, sampleCount: $sampleCount, suppressed: $suppressed)';
}

@immutable
class PriceTrendResponse {
  const PriceTrendResponse({
    required this.categoryKey,
    this.district,
    required this.generatedAt,
    required this.granularity,
    required this.listingType,
    this.localityId,
    this.minSampleThreshold = 5,
    required this.points,
  });

  factory PriceTrendResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PriceTrendResponse(
      categoryKey: data['categoryKey'] as String,
      district: data['district'] as String?,
      generatedAt: data['generatedAt'] as String,
      granularity: PriceTrendGranularity.fromJson(data['granularity']),
      listingType: ListingType.fromJson(data['listingType']),
      localityId: data['localityId'] as String?,
      minSampleThreshold: (data['minSampleThreshold'] as num?)?.toInt() ?? 5,
      points: _asJsonList(data['points']).map<PriceTrendPointDto>((Object? item0) => PriceTrendPointDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final String categoryKey;
  final String? district;
  final String generatedAt;
  final PriceTrendGranularity granularity;
  final ListingType listingType;
  final String? localityId;
  final int minSampleThreshold;
  final List<PriceTrendPointDto> points;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'categoryKey': categoryKey,
    'district': district,
    'generatedAt': generatedAt,
    'granularity': granularity.toJson(),
    'listingType': listingType.toJson(),
    'localityId': localityId,
    'minSampleThreshold': minSampleThreshold,
    'points': points.map<Map<String, dynamic>>((PriceTrendPointDto item0) => item0.toJson()).toList(growable: false),
  };

  PriceTrendResponse copyWith({
    String? categoryKey,
    Object? district = _unset,
    String? generatedAt,
    PriceTrendGranularity? granularity,
    ListingType? listingType,
    Object? localityId = _unset,
    int? minSampleThreshold,
    List<PriceTrendPointDto>? points,
  }) => PriceTrendResponse(
    categoryKey: categoryKey ?? this.categoryKey,
    district: identical(district, _unset) ? this.district : district as String?,
    generatedAt: generatedAt ?? this.generatedAt,
    granularity: granularity ?? this.granularity,
    listingType: listingType ?? this.listingType,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    minSampleThreshold: minSampleThreshold ?? this.minSampleThreshold,
    points: points ?? this.points,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PriceTrendResponse &&
          other.categoryKey == categoryKey &&
          other.district == district &&
          other.generatedAt == generatedAt &&
          other.granularity == granularity &&
          other.listingType == listingType &&
          other.localityId == localityId &&
          other.minSampleThreshold == minSampleThreshold &&
          _deepEquals.equals(other.points, points));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    categoryKey,
    district,
    generatedAt,
    granularity,
    listingType,
    localityId,
    minSampleThreshold,
    _deepEquals.hash(points),
  ]);

  @override
  String toString() => 'PriceTrendResponse(categoryKey: $categoryKey, district: $district, generatedAt: $generatedAt, granularity: $granularity, listingType: $listingType, localityId: $localityId, minSampleThreshold: $minSampleThreshold, points: $points)';
}

@immutable
class ProposeVisitRequest {
  const ProposeVisitRequest({
    this.customLocation,
    this.notes,
    this.safeMeetSpotId,
    required this.scheduledAt,
  });

  factory ProposeVisitRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ProposeVisitRequest(
      customLocation: data['customLocation'] == null ? null : VisitCustomLocationDto.fromJson(_asJsonMap(data['customLocation'])),
      notes: data['notes'] as String?,
      safeMeetSpotId: data['safeMeetSpotId'] as String?,
      scheduledAt: data['scheduledAt'] as String,
    );
  }

  final VisitCustomLocationDto? customLocation;
  final String? notes;
  final String? safeMeetSpotId;
  final String scheduledAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (customLocation != null) 'customLocation': customLocation!.toJson(),
    if (notes != null) 'notes': notes,
    if (safeMeetSpotId != null) 'safeMeetSpotId': safeMeetSpotId,
    'scheduledAt': scheduledAt,
  };

  ProposeVisitRequest copyWith({
    Object? customLocation = _unset,
    Object? notes = _unset,
    Object? safeMeetSpotId = _unset,
    String? scheduledAt,
  }) => ProposeVisitRequest(
    customLocation: identical(customLocation, _unset) ? this.customLocation : customLocation as VisitCustomLocationDto?,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    safeMeetSpotId: identical(safeMeetSpotId, _unset) ? this.safeMeetSpotId : safeMeetSpotId as String?,
    scheduledAt: scheduledAt ?? this.scheduledAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ProposeVisitRequest &&
          other.customLocation == customLocation &&
          other.notes == notes &&
          other.safeMeetSpotId == safeMeetSpotId &&
          other.scheduledAt == scheduledAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    customLocation,
    notes,
    safeMeetSpotId,
    scheduledAt,
  ]);

  @override
  String toString() => 'ProposeVisitRequest(customLocation: $customLocation, notes: $notes, safeMeetSpotId: $safeMeetSpotId, scheduledAt: $scheduledAt)';
}

@immutable
class PublicApiKeyDto {
  const PublicApiKeyDto({
    this.allowedOrigins = const <String>[],
    required this.createdAt,
    required this.dailyQuota,
    this.expiresAt,
    required this.id,
    required this.keyPrefix,
    this.lastUsedAt,
    required this.name,
    required this.rateLimitRpm,
    required this.scopes,
    required this.status,
    required this.tier,
    this.webhookUrl,
  });

  factory PublicApiKeyDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicApiKeyDto(
      allowedOrigins: data['allowedOrigins'] == null ? const <String>[] : _asJsonList(data['allowedOrigins']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      createdAt: data['createdAt'] as String,
      dailyQuota: (data['dailyQuota'] as num).toInt(),
      expiresAt: data['expiresAt'] as String?,
      id: data['id'] as String,
      keyPrefix: data['keyPrefix'] as String,
      lastUsedAt: data['lastUsedAt'] as String?,
      name: data['name'] as String,
      rateLimitRpm: (data['rateLimitRpm'] as num).toInt(),
      scopes: _asJsonList(data['scopes']).map<PublicApiScope>((Object? item0) => PublicApiScope.fromJson(item0)).toList(growable: false),
      status: PublicApiKeyStatus.fromJson(data['status']),
      tier: PublicApiTier.fromJson(data['tier']),
      webhookUrl: data['webhookUrl'] as String?,
    );
  }

  final List<String> allowedOrigins;
  final String createdAt;
  final int dailyQuota;
  final String? expiresAt;
  final String id;
  final String keyPrefix;
  final String? lastUsedAt;
  final String name;
  final int rateLimitRpm;
  final List<PublicApiScope> scopes;
  final PublicApiKeyStatus status;
  final PublicApiTier tier;
  final String? webhookUrl;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'allowedOrigins': allowedOrigins,
    'createdAt': createdAt,
    'dailyQuota': dailyQuota,
    'expiresAt': expiresAt,
    'id': id,
    'keyPrefix': keyPrefix,
    'lastUsedAt': lastUsedAt,
    'name': name,
    'rateLimitRpm': rateLimitRpm,
    'scopes': scopes.map<String>((PublicApiScope item0) => item0.toJson()).toList(growable: false),
    'status': status.toJson(),
    'tier': tier.toJson(),
    if (webhookUrl != null) 'webhookUrl': webhookUrl,
  };

  PublicApiKeyDto copyWith({
    List<String>? allowedOrigins,
    String? createdAt,
    int? dailyQuota,
    Object? expiresAt = _unset,
    String? id,
    String? keyPrefix,
    Object? lastUsedAt = _unset,
    String? name,
    int? rateLimitRpm,
    List<PublicApiScope>? scopes,
    PublicApiKeyStatus? status,
    PublicApiTier? tier,
    Object? webhookUrl = _unset,
  }) => PublicApiKeyDto(
    allowedOrigins: allowedOrigins ?? this.allowedOrigins,
    createdAt: createdAt ?? this.createdAt,
    dailyQuota: dailyQuota ?? this.dailyQuota,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    id: id ?? this.id,
    keyPrefix: keyPrefix ?? this.keyPrefix,
    lastUsedAt: identical(lastUsedAt, _unset) ? this.lastUsedAt : lastUsedAt as String?,
    name: name ?? this.name,
    rateLimitRpm: rateLimitRpm ?? this.rateLimitRpm,
    scopes: scopes ?? this.scopes,
    status: status ?? this.status,
    tier: tier ?? this.tier,
    webhookUrl: identical(webhookUrl, _unset) ? this.webhookUrl : webhookUrl as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicApiKeyDto &&
          _deepEquals.equals(other.allowedOrigins, allowedOrigins) &&
          other.createdAt == createdAt &&
          other.dailyQuota == dailyQuota &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.keyPrefix == keyPrefix &&
          other.lastUsedAt == lastUsedAt &&
          other.name == name &&
          other.rateLimitRpm == rateLimitRpm &&
          _deepEquals.equals(other.scopes, scopes) &&
          other.status == status &&
          other.tier == tier &&
          other.webhookUrl == webhookUrl);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(allowedOrigins),
    createdAt,
    dailyQuota,
    expiresAt,
    id,
    keyPrefix,
    lastUsedAt,
    name,
    rateLimitRpm,
    _deepEquals.hash(scopes),
    status,
    tier,
    webhookUrl,
  ]);

  @override
  String toString() => 'PublicApiKeyDto(allowedOrigins: $allowedOrigins, createdAt: $createdAt, dailyQuota: $dailyQuota, expiresAt: $expiresAt, id: $id, keyPrefix: $keyPrefix, lastUsedAt: $lastUsedAt, name: $name, rateLimitRpm: $rateLimitRpm, scopes: $scopes, status: $status, tier: $tier, webhookUrl: $webhookUrl)';
}

@immutable
class PublicApiKeysListResponse {
  const PublicApiKeysListResponse({
    required this.items,
  });

  factory PublicApiKeysListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicApiKeysListResponse(
      items: _asJsonList(data['items']).map<PublicApiKeyDto>((Object? item0) => PublicApiKeyDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<PublicApiKeyDto> items;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((PublicApiKeyDto item0) => item0.toJson()).toList(growable: false),
  };

  PublicApiKeysListResponse copyWith({
    List<PublicApiKeyDto>? items,
  }) => PublicApiKeysListResponse(
    items: items ?? this.items,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicApiKeysListResponse &&
          _deepEquals.equals(other.items, items));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
  ]);

  @override
  String toString() => 'PublicApiKeysListResponse(items: $items)';
}

@immutable
class PublicApiTierLimitsDto {
  const PublicApiTierLimitsDto({
    required this.isSandbox,
    required this.maxPageSize,
    required this.requestsPerDay,
    required this.requestsPerMinute,
    required this.tier,
  });

  factory PublicApiTierLimitsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicApiTierLimitsDto(
      isSandbox: data['isSandbox'] as bool,
      maxPageSize: (data['maxPageSize'] as num).toInt(),
      requestsPerDay: (data['requestsPerDay'] as num).toInt(),
      requestsPerMinute: (data['requestsPerMinute'] as num).toInt(),
      tier: PublicApiTier.fromJson(data['tier']),
    );
  }

  final bool isSandbox;
  final int maxPageSize;
  final int requestsPerDay;
  final int requestsPerMinute;
  final PublicApiTier tier;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'isSandbox': isSandbox,
    'maxPageSize': maxPageSize,
    'requestsPerDay': requestsPerDay,
    'requestsPerMinute': requestsPerMinute,
    'tier': tier.toJson(),
  };

  PublicApiTierLimitsDto copyWith({
    bool? isSandbox,
    int? maxPageSize,
    int? requestsPerDay,
    int? requestsPerMinute,
    PublicApiTier? tier,
  }) => PublicApiTierLimitsDto(
    isSandbox: isSandbox ?? this.isSandbox,
    maxPageSize: maxPageSize ?? this.maxPageSize,
    requestsPerDay: requestsPerDay ?? this.requestsPerDay,
    requestsPerMinute: requestsPerMinute ?? this.requestsPerMinute,
    tier: tier ?? this.tier,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicApiTierLimitsDto &&
          other.isSandbox == isSandbox &&
          other.maxPageSize == maxPageSize &&
          other.requestsPerDay == requestsPerDay &&
          other.requestsPerMinute == requestsPerMinute &&
          other.tier == tier);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    isSandbox,
    maxPageSize,
    requestsPerDay,
    requestsPerMinute,
    tier,
  ]);

  @override
  String toString() => 'PublicApiTierLimitsDto(isSandbox: $isSandbox, maxPageSize: $maxPageSize, requestsPerDay: $requestsPerDay, requestsPerMinute: $requestsPerMinute, tier: $tier)';
}

@immutable
class PublicListingDto {
  const PublicListingDto({
    this.apiVersion = PublicListingDtoApiVersion.v1,
    this.approxRadiusMeters,
    this.attributes = const <String, dynamic>{},
    this.boundary,
    this.canonicalWebUrl,
    this.cardSpecs = const <ListingCardSpecDto>[],
    required this.categoryKey,
    this.condition,
    this.description,
    required this.district,
    this.expiresAt,
    this.fairPriceBand,
    required this.fairPriceVerdict,
    this.hasBoundary = false,
    required this.id,
    this.isInspected = false,
    required this.listingType,
    required this.localityName,
    required this.locationPrecision,
    this.media,
    required this.mediaCount,
    required this.modeKey,
    required this.openToExchange,
    required this.price,
    required this.publicCode,
    required this.publicPoint,
    this.publishedAt,
    this.riskNotice,
    this.riskSignals,
    required this.seller,
    this.state = 'Kerala',
    required this.status,
    this.thumbnail,
    required this.title,
  });

  factory PublicListingDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicListingDto(
      apiVersion: data['apiVersion'] == null ? PublicListingDtoApiVersion.v1 : PublicListingDtoApiVersion.fromJson(data['apiVersion']),
      approxRadiusMeters: (data['approxRadiusMeters'] as num?)?.toInt(),
      attributes: data['attributes'] == null ? const <String, dynamic>{} : _asJsonMap(data['attributes']),
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      canonicalWebUrl: data['canonicalWebUrl'] as String?,
      cardSpecs: data['cardSpecs'] == null ? const <ListingCardSpecDto>[] : _asJsonList(data['cardSpecs']).map<ListingCardSpecDto>((Object? item0) => ListingCardSpecDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      categoryKey: data['categoryKey'] as String,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      description: data['description'] as String?,
      district: data['district'] as String,
      expiresAt: data['expiresAt'] as String?,
      fairPriceBand: data['fairPriceBand'] == null ? null : FairPriceBand.fromJson(_asJsonMap(data['fairPriceBand'])),
      fairPriceVerdict: PriceVerdict.fromJson(data['fairPriceVerdict']),
      hasBoundary: (data['hasBoundary'] as bool?) ?? false,
      id: data['id'] as String,
      isInspected: (data['isInspected'] as bool?) ?? false,
      listingType: ListingType.fromJson(data['listingType']),
      localityName: data['localityName'] as String,
      locationPrecision: LocationPrecision.fromJson(data['locationPrecision']),
      media: data['media'] == null ? null : _asJsonList(data['media']).map<ListingMediaDto>((Object? item0) => ListingMediaDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      mediaCount: (data['mediaCount'] as num).toInt(),
      modeKey: ModeKey.fromJson(data['modeKey']),
      openToExchange: data['openToExchange'] as bool,
      price: PriceDisplay.fromJson(_asJsonMap(data['price'])),
      publicCode: data['publicCode'] as String,
      publicPoint: GeoPoint.fromJson(_asJsonMap(data['publicPoint'])),
      publishedAt: data['publishedAt'] as String?,
      riskNotice: data['riskNotice'] == null ? null : PublicListingDtoRiskNotice.fromJson(_asJsonMap(data['riskNotice'])),
      riskSignals: data['riskSignals'] == null ? null : _asJsonList(data['riskSignals']).map<PublicListingRiskSignalDto>((Object? item0) => PublicListingRiskSignalDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      seller: PublicListingSellerDto.fromJson(_asJsonMap(data['seller'])),
      state: (data['state'] as String?) ?? 'Kerala',
      status: ListingStatus.fromJson(data['status']),
      thumbnail: data['thumbnail'] == null ? null : ListingMediaDto.fromJson(_asJsonMap(data['thumbnail'])),
      title: data['title'] as String,
    );
  }

  final PublicListingDtoApiVersion apiVersion;
  final int? approxRadiusMeters;
  final Map<String, dynamic> attributes;
  final GeoPolygon? boundary;
  final String? canonicalWebUrl;
  final List<ListingCardSpecDto> cardSpecs;
  final String categoryKey;
  final ItemCondition? condition;
  final String? description;
  final String district;
  final String? expiresAt;
  final FairPriceBand? fairPriceBand;
  final PriceVerdict fairPriceVerdict;
  final bool hasBoundary;
  final String id;
  final bool isInspected;
  final ListingType listingType;
  final String localityName;
  final LocationPrecision locationPrecision;
  final List<ListingMediaDto>? media;
  final int mediaCount;
  final ModeKey modeKey;
  final bool openToExchange;
  final PriceDisplay price;
  final String publicCode;
  final GeoPoint publicPoint;
  final String? publishedAt;
  final PublicListingDtoRiskNotice? riskNotice;
  final List<PublicListingRiskSignalDto>? riskSignals;
  final PublicListingSellerDto seller;
  final String state;
  final ListingStatus status;
  final ListingMediaDto? thumbnail;
  final String title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'apiVersion': apiVersion.toJson(),
    if (approxRadiusMeters != null) 'approxRadiusMeters': approxRadiusMeters,
    'attributes': attributes,
    if (boundary != null) 'boundary': boundary!.toJson(),
    if (canonicalWebUrl != null) 'canonicalWebUrl': canonicalWebUrl,
    'cardSpecs': cardSpecs.map<Map<String, dynamic>>((ListingCardSpecDto item0) => item0.toJson()).toList(growable: false),
    'categoryKey': categoryKey,
    'condition': condition?.toJson(),
    if (description != null) 'description': description,
    'district': district,
    'expiresAt': expiresAt,
    if (fairPriceBand != null) 'fairPriceBand': fairPriceBand!.toJson(),
    'fairPriceVerdict': fairPriceVerdict.toJson(),
    'hasBoundary': hasBoundary,
    'id': id,
    'isInspected': isInspected,
    'listingType': listingType.toJson(),
    'localityName': localityName,
    'locationPrecision': locationPrecision.toJson(),
    if (media != null) 'media': media!.map<Map<String, dynamic>>((ListingMediaDto item0) => item0.toJson()).toList(growable: false),
    'mediaCount': mediaCount,
    'modeKey': modeKey.toJson(),
    'openToExchange': openToExchange,
    'price': price.toJson(),
    'publicCode': publicCode,
    'publicPoint': publicPoint.toJson(),
    'publishedAt': publishedAt,
    if (riskNotice != null) 'riskNotice': riskNotice!.toJson(),
    if (riskSignals != null) 'riskSignals': riskSignals!.map<Map<String, dynamic>>((PublicListingRiskSignalDto item0) => item0.toJson()).toList(growable: false),
    'seller': seller.toJson(),
    'state': state,
    'status': status.toJson(),
    'thumbnail': thumbnail?.toJson(),
    'title': title,
  };

  PublicListingDto copyWith({
    PublicListingDtoApiVersion? apiVersion,
    Object? approxRadiusMeters = _unset,
    Map<String, dynamic>? attributes,
    Object? boundary = _unset,
    Object? canonicalWebUrl = _unset,
    List<ListingCardSpecDto>? cardSpecs,
    String? categoryKey,
    Object? condition = _unset,
    Object? description = _unset,
    String? district,
    Object? expiresAt = _unset,
    Object? fairPriceBand = _unset,
    PriceVerdict? fairPriceVerdict,
    bool? hasBoundary,
    String? id,
    bool? isInspected,
    ListingType? listingType,
    String? localityName,
    LocationPrecision? locationPrecision,
    Object? media = _unset,
    int? mediaCount,
    ModeKey? modeKey,
    bool? openToExchange,
    PriceDisplay? price,
    String? publicCode,
    GeoPoint? publicPoint,
    Object? publishedAt = _unset,
    Object? riskNotice = _unset,
    Object? riskSignals = _unset,
    PublicListingSellerDto? seller,
    String? state,
    ListingStatus? status,
    Object? thumbnail = _unset,
    String? title,
  }) => PublicListingDto(
    apiVersion: apiVersion ?? this.apiVersion,
    approxRadiusMeters: identical(approxRadiusMeters, _unset) ? this.approxRadiusMeters : approxRadiusMeters as int?,
    attributes: attributes ?? this.attributes,
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    canonicalWebUrl: identical(canonicalWebUrl, _unset) ? this.canonicalWebUrl : canonicalWebUrl as String?,
    cardSpecs: cardSpecs ?? this.cardSpecs,
    categoryKey: categoryKey ?? this.categoryKey,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    description: identical(description, _unset) ? this.description : description as String?,
    district: district ?? this.district,
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    fairPriceBand: identical(fairPriceBand, _unset) ? this.fairPriceBand : fairPriceBand as FairPriceBand?,
    fairPriceVerdict: fairPriceVerdict ?? this.fairPriceVerdict,
    hasBoundary: hasBoundary ?? this.hasBoundary,
    id: id ?? this.id,
    isInspected: isInspected ?? this.isInspected,
    listingType: listingType ?? this.listingType,
    localityName: localityName ?? this.localityName,
    locationPrecision: locationPrecision ?? this.locationPrecision,
    media: identical(media, _unset) ? this.media : media as List<ListingMediaDto>?,
    mediaCount: mediaCount ?? this.mediaCount,
    modeKey: modeKey ?? this.modeKey,
    openToExchange: openToExchange ?? this.openToExchange,
    price: price ?? this.price,
    publicCode: publicCode ?? this.publicCode,
    publicPoint: publicPoint ?? this.publicPoint,
    publishedAt: identical(publishedAt, _unset) ? this.publishedAt : publishedAt as String?,
    riskNotice: identical(riskNotice, _unset) ? this.riskNotice : riskNotice as PublicListingDtoRiskNotice?,
    riskSignals: identical(riskSignals, _unset) ? this.riskSignals : riskSignals as List<PublicListingRiskSignalDto>?,
    seller: seller ?? this.seller,
    state: state ?? this.state,
    status: status ?? this.status,
    thumbnail: identical(thumbnail, _unset) ? this.thumbnail : thumbnail as ListingMediaDto?,
    title: title ?? this.title,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicListingDto &&
          other.apiVersion == apiVersion &&
          other.approxRadiusMeters == approxRadiusMeters &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.boundary == boundary &&
          other.canonicalWebUrl == canonicalWebUrl &&
          _deepEquals.equals(other.cardSpecs, cardSpecs) &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          other.description == description &&
          other.district == district &&
          other.expiresAt == expiresAt &&
          other.fairPriceBand == fairPriceBand &&
          other.fairPriceVerdict == fairPriceVerdict &&
          other.hasBoundary == hasBoundary &&
          other.id == id &&
          other.isInspected == isInspected &&
          other.listingType == listingType &&
          other.localityName == localityName &&
          other.locationPrecision == locationPrecision &&
          _deepEquals.equals(other.media, media) &&
          other.mediaCount == mediaCount &&
          other.modeKey == modeKey &&
          other.openToExchange == openToExchange &&
          other.price == price &&
          other.publicCode == publicCode &&
          other.publicPoint == publicPoint &&
          other.publishedAt == publishedAt &&
          other.riskNotice == riskNotice &&
          _deepEquals.equals(other.riskSignals, riskSignals) &&
          other.seller == seller &&
          other.state == state &&
          other.status == status &&
          other.thumbnail == thumbnail &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    apiVersion,
    approxRadiusMeters,
    _deepEquals.hash(attributes),
    boundary,
    canonicalWebUrl,
    _deepEquals.hash(cardSpecs),
    categoryKey,
    condition,
    description,
    district,
    expiresAt,
    fairPriceBand,
    fairPriceVerdict,
    hasBoundary,
    id,
    isInspected,
    listingType,
    localityName,
    locationPrecision,
    _deepEquals.hash(media),
    mediaCount,
    modeKey,
    openToExchange,
    price,
    publicCode,
    publicPoint,
    publishedAt,
    riskNotice,
    _deepEquals.hash(riskSignals),
    seller,
    state,
    status,
    thumbnail,
    title,
  ]);

  @override
  String toString() => 'PublicListingDto(apiVersion: $apiVersion, approxRadiusMeters: $approxRadiusMeters, attributes: $attributes, boundary: $boundary, canonicalWebUrl: $canonicalWebUrl, cardSpecs: $cardSpecs, categoryKey: $categoryKey, condition: $condition, description: $description, district: $district, expiresAt: $expiresAt, fairPriceBand: $fairPriceBand, fairPriceVerdict: $fairPriceVerdict, hasBoundary: $hasBoundary, id: $id, isInspected: $isInspected, listingType: $listingType, localityName: $localityName, locationPrecision: $locationPrecision, media: $media, mediaCount: $mediaCount, modeKey: $modeKey, openToExchange: $openToExchange, price: $price, publicCode: $publicCode, publicPoint: $publicPoint, publishedAt: $publishedAt, riskNotice: $riskNotice, riskSignals: $riskSignals, seller: $seller, state: $state, status: $status, thumbnail: $thumbnail, title: $title)';
}

@immutable
class PublicListingDtoRiskNotice {
  const PublicListingDtoRiskNotice({
    required this.level,
    required this.reasons,
  });

  factory PublicListingDtoRiskNotice.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicListingDtoRiskNotice(
      level: RiskLevel.fromJson(data['level']),
      reasons: _asJsonList(data['reasons']).map<String>((Object? item0) => item0 as String).toList(growable: false),
    );
  }

  final RiskLevel level;
  final List<String> reasons;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'level': level.toJson(),
    'reasons': reasons,
  };

  PublicListingDtoRiskNotice copyWith({
    RiskLevel? level,
    List<String>? reasons,
  }) => PublicListingDtoRiskNotice(
    level: level ?? this.level,
    reasons: reasons ?? this.reasons,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicListingDtoRiskNotice &&
          other.level == level &&
          _deepEquals.equals(other.reasons, reasons));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    level,
    _deepEquals.hash(reasons),
  ]);

  @override
  String toString() => 'PublicListingDtoRiskNotice(level: $level, reasons: $reasons)';
}

@immutable
class PublicListingRiskSignalDto {
  const PublicListingRiskSignalDto({
    required this.riskLevel,
    required this.signalType,
  });

  factory PublicListingRiskSignalDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicListingRiskSignalDto(
      riskLevel: RiskLevel.fromJson(data['riskLevel']),
      signalType: RiskSignalType.fromJson(data['signalType']),
    );
  }

  final RiskLevel riskLevel;
  final RiskSignalType signalType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'riskLevel': riskLevel.toJson(),
    'signalType': signalType.toJson(),
  };

  PublicListingRiskSignalDto copyWith({
    RiskLevel? riskLevel,
    RiskSignalType? signalType,
  }) => PublicListingRiskSignalDto(
    riskLevel: riskLevel ?? this.riskLevel,
    signalType: signalType ?? this.signalType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicListingRiskSignalDto &&
          other.riskLevel == riskLevel &&
          other.signalType == signalType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    riskLevel,
    signalType,
  ]);

  @override
  String toString() => 'PublicListingRiskSignalDto(riskLevel: $riskLevel, signalType: $signalType)';
}

@immutable
class PublicListingSellerDto {
  const PublicListingSellerDto({
    this.avatarUrl,
    required this.displayName,
    required this.id,
    required this.isProSeller,
    required this.memberSince,
    this.ratingAvg,
    required this.ratingCount,
    required this.verifications,
  });

  factory PublicListingSellerDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicListingSellerDto(
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      isProSeller: data['isProSeller'] as bool,
      memberSince: data['memberSince'] as String,
      ratingAvg: (data['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (data['ratingCount'] as num).toInt(),
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String displayName;
  final String id;
  final bool isProSeller;
  final String memberSince;
  final double? ratingAvg;
  final int ratingCount;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'displayName': displayName,
    'id': id,
    'isProSeller': isProSeller,
    'memberSince': memberSince,
    'ratingAvg': ratingAvg,
    'ratingCount': ratingCount,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  PublicListingSellerDto copyWith({
    Object? avatarUrl = _unset,
    String? displayName,
    String? id,
    bool? isProSeller,
    String? memberSince,
    Object? ratingAvg = _unset,
    int? ratingCount,
    List<VerificationType>? verifications,
  }) => PublicListingSellerDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    isProSeller: isProSeller ?? this.isProSeller,
    memberSince: memberSince ?? this.memberSince,
    ratingAvg: identical(ratingAvg, _unset) ? this.ratingAvg : ratingAvg as double?,
    ratingCount: ratingCount ?? this.ratingCount,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicListingSellerDto &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.id == id &&
          other.isProSeller == isProSeller &&
          other.memberSince == memberSince &&
          other.ratingAvg == ratingAvg &&
          other.ratingCount == ratingCount &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    displayName,
    id,
    isProSeller,
    memberSince,
    ratingAvg,
    ratingCount,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'PublicListingSellerDto(avatarUrl: $avatarUrl, displayName: $displayName, id: $id, isProSeller: $isProSeller, memberSince: $memberSince, ratingAvg: $ratingAvg, ratingCount: $ratingCount, verifications: $verifications)';
}

@immutable
class PublicListingsResponse {
  const PublicListingsResponse({
    required this.items,
    required this.pagination,
  });

  factory PublicListingsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicListingsResponse(
      items: _asJsonList(data['items']).map<PublicListingDto>((Object? item0) => PublicListingDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      pagination: PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
    );
  }

  final List<PublicListingDto> items;
  final PaginationMeta pagination;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((PublicListingDto item0) => item0.toJson()).toList(growable: false),
    'pagination': pagination.toJson(),
  };

  PublicListingsResponse copyWith({
    List<PublicListingDto>? items,
    PaginationMeta? pagination,
  }) => PublicListingsResponse(
    items: items ?? this.items,
    pagination: pagination ?? this.pagination,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicListingsResponse &&
          _deepEquals.equals(other.items, items) &&
          other.pagination == pagination);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    pagination,
  ]);

  @override
  String toString() => 'PublicListingsResponse(items: $items, pagination: $pagination)';
}

@immutable
class PublicUserProfileDto {
  const PublicUserProfileDto({
    required this.activeListingCount,
    this.avatarUrl,
    this.bio,
    required this.displayName,
    this.district,
    required this.id,
    this.isDealer,
    required this.isProSeller,
    this.lastActiveAt,
    this.localityName,
    required this.memberSince,
    this.ratingAvg,
    required this.ratingCount,
    this.responseRatePct,
    this.responseTimeMinutes,
    required this.soldCount,
    required this.verifications,
  });

  factory PublicUserProfileDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublicUserProfileDto(
      activeListingCount: (data['activeListingCount'] as num).toInt(),
      avatarUrl: data['avatarUrl'] as String?,
      bio: data['bio'] as String?,
      displayName: data['displayName'] as String,
      district: data['district'] as String?,
      id: data['id'] as String,
      isDealer: data['isDealer'] as bool?,
      isProSeller: data['isProSeller'] as bool,
      lastActiveAt: data['lastActiveAt'] as String?,
      localityName: data['localityName'] as String?,
      memberSince: data['memberSince'] as String,
      ratingAvg: (data['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (data['ratingCount'] as num).toInt(),
      responseRatePct: (data['responseRatePct'] as num?)?.toInt(),
      responseTimeMinutes: (data['responseTimeMinutes'] as num?)?.toInt(),
      soldCount: (data['soldCount'] as num).toInt(),
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final int activeListingCount;
  final String? avatarUrl;
  final String? bio;
  final String displayName;
  final String? district;
  final String id;
  final bool? isDealer;
  final bool isProSeller;
  final String? lastActiveAt;
  final String? localityName;
  final String memberSince;
  final double? ratingAvg;
  final int ratingCount;
  final int? responseRatePct;
  final int? responseTimeMinutes;
  final int soldCount;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeListingCount': activeListingCount,
    'avatarUrl': avatarUrl,
    if (bio != null) 'bio': bio,
    'displayName': displayName,
    if (district != null) 'district': district,
    'id': id,
    if (isDealer != null) 'isDealer': isDealer,
    'isProSeller': isProSeller,
    'lastActiveAt': lastActiveAt,
    if (localityName != null) 'localityName': localityName,
    'memberSince': memberSince,
    'ratingAvg': ratingAvg,
    'ratingCount': ratingCount,
    if (responseRatePct != null) 'responseRatePct': responseRatePct,
    'responseTimeMinutes': responseTimeMinutes,
    'soldCount': soldCount,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  PublicUserProfileDto copyWith({
    int? activeListingCount,
    Object? avatarUrl = _unset,
    Object? bio = _unset,
    String? displayName,
    Object? district = _unset,
    String? id,
    Object? isDealer = _unset,
    bool? isProSeller,
    Object? lastActiveAt = _unset,
    Object? localityName = _unset,
    String? memberSince,
    Object? ratingAvg = _unset,
    int? ratingCount,
    Object? responseRatePct = _unset,
    Object? responseTimeMinutes = _unset,
    int? soldCount,
    List<VerificationType>? verifications,
  }) => PublicUserProfileDto(
    activeListingCount: activeListingCount ?? this.activeListingCount,
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    bio: identical(bio, _unset) ? this.bio : bio as String?,
    displayName: displayName ?? this.displayName,
    district: identical(district, _unset) ? this.district : district as String?,
    id: id ?? this.id,
    isDealer: identical(isDealer, _unset) ? this.isDealer : isDealer as bool?,
    isProSeller: isProSeller ?? this.isProSeller,
    lastActiveAt: identical(lastActiveAt, _unset) ? this.lastActiveAt : lastActiveAt as String?,
    localityName: identical(localityName, _unset) ? this.localityName : localityName as String?,
    memberSince: memberSince ?? this.memberSince,
    ratingAvg: identical(ratingAvg, _unset) ? this.ratingAvg : ratingAvg as double?,
    ratingCount: ratingCount ?? this.ratingCount,
    responseRatePct: identical(responseRatePct, _unset) ? this.responseRatePct : responseRatePct as int?,
    responseTimeMinutes: identical(responseTimeMinutes, _unset) ? this.responseTimeMinutes : responseTimeMinutes as int?,
    soldCount: soldCount ?? this.soldCount,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublicUserProfileDto &&
          other.activeListingCount == activeListingCount &&
          other.avatarUrl == avatarUrl &&
          other.bio == bio &&
          other.displayName == displayName &&
          other.district == district &&
          other.id == id &&
          other.isDealer == isDealer &&
          other.isProSeller == isProSeller &&
          other.lastActiveAt == lastActiveAt &&
          other.localityName == localityName &&
          other.memberSince == memberSince &&
          other.ratingAvg == ratingAvg &&
          other.ratingCount == ratingCount &&
          other.responseRatePct == responseRatePct &&
          other.responseTimeMinutes == responseTimeMinutes &&
          other.soldCount == soldCount &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeListingCount,
    avatarUrl,
    bio,
    displayName,
    district,
    id,
    isDealer,
    isProSeller,
    lastActiveAt,
    localityName,
    memberSince,
    ratingAvg,
    ratingCount,
    responseRatePct,
    responseTimeMinutes,
    soldCount,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'PublicUserProfileDto(activeListingCount: $activeListingCount, avatarUrl: $avatarUrl, bio: $bio, displayName: $displayName, district: $district, id: $id, isDealer: $isDealer, isProSeller: $isProSeller, lastActiveAt: $lastActiveAt, localityName: $localityName, memberSince: $memberSince, ratingAvg: $ratingAvg, ratingCount: $ratingCount, responseRatePct: $responseRatePct, responseTimeMinutes: $responseTimeMinutes, soldCount: $soldCount, verifications: $verifications)';
}

@immutable
class PublishListingBody {
  const PublishListingBody({
    this.acceptWarnings = false,
    this.expectedVersion,
  });

  factory PublishListingBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return PublishListingBody(
      acceptWarnings: (data['acceptWarnings'] as bool?) ?? false,
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
    );
  }

  final bool acceptWarnings;
  final int? expectedVersion;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'acceptWarnings': acceptWarnings,
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
  };

  PublishListingBody copyWith({
    bool? acceptWarnings,
    Object? expectedVersion = _unset,
  }) => PublishListingBody(
    acceptWarnings: acceptWarnings ?? this.acceptWarnings,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is PublishListingBody &&
          other.acceptWarnings == acceptWarnings &&
          other.expectedVersion == expectedVersion);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    acceptWarnings,
    expectedVersion,
  ]);

  @override
  String toString() => 'PublishListingBody(acceptWarnings: $acceptWarnings, expectedVersion: $expectedVersion)';
}

@immutable
class QuestionAuthorSummaryDto {
  const QuestionAuthorSummaryDto({
    this.avatarUrl,
    required this.displayName,
    required this.id,
    required this.verifications,
  });

  factory QuestionAuthorSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return QuestionAuthorSummaryDto(
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String displayName;
  final String id;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'displayName': displayName,
    'id': id,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  QuestionAuthorSummaryDto copyWith({
    Object? avatarUrl = _unset,
    String? displayName,
    String? id,
    List<VerificationType>? verifications,
  }) => QuestionAuthorSummaryDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is QuestionAuthorSummaryDto &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.id == id &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    displayName,
    id,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'QuestionAuthorSummaryDto(avatarUrl: $avatarUrl, displayName: $displayName, id: $id, verifications: $verifications)';
}

@immutable
class QuietHoursConfig {
  const QuietHoursConfig({
    required this.enabled,
    required this.endIst,
    required this.startIst,
  });

  factory QuietHoursConfig.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return QuietHoursConfig(
      enabled: data['enabled'] as bool,
      endIst: data['endIst'] as String,
      startIst: data['startIst'] as String,
    );
  }

  final bool enabled;
  final String endIst;
  final String startIst;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'enabled': enabled,
    'endIst': endIst,
    'startIst': startIst,
  };

  QuietHoursConfig copyWith({
    bool? enabled,
    String? endIst,
    String? startIst,
  }) => QuietHoursConfig(
    enabled: enabled ?? this.enabled,
    endIst: endIst ?? this.endIst,
    startIst: startIst ?? this.startIst,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is QuietHoursConfig &&
          other.enabled == enabled &&
          other.endIst == endIst &&
          other.startIst == startIst);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    enabled,
    endIst,
    startIst,
  ]);

  @override
  String toString() => 'QuietHoursConfig(enabled: $enabled, endIst: $endIst, startIst: $startIst)';
}

@immutable
class ReadinessCheckItemDto {
  const ReadinessCheckItemDto({
    this.error,
    this.latencyMs,
    required this.ok,
  });

  factory ReadinessCheckItemDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReadinessCheckItemDto(
      error: data['error'] as String?,
      latencyMs: (data['latencyMs'] as num?)?.toDouble(),
      ok: data['ok'] as bool,
    );
  }

  final String? error;
  final double? latencyMs;
  final bool ok;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (error != null) 'error': error,
    if (latencyMs != null) 'latencyMs': latencyMs,
    'ok': ok,
  };

  ReadinessCheckItemDto copyWith({
    Object? error = _unset,
    Object? latencyMs = _unset,
    bool? ok,
  }) => ReadinessCheckItemDto(
    error: identical(error, _unset) ? this.error : error as String?,
    latencyMs: identical(latencyMs, _unset) ? this.latencyMs : latencyMs as double?,
    ok: ok ?? this.ok,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReadinessCheckItemDto &&
          other.error == error &&
          other.latencyMs == latencyMs &&
          other.ok == ok);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    error,
    latencyMs,
    ok,
  ]);

  @override
  String toString() => 'ReadinessCheckItemDto(error: $error, latencyMs: $latencyMs, ok: $ok)';
}

@immutable
class ReadinessChecksDto {
  const ReadinessChecksDto({
    required this.postgres,
    required this.redis,
    required this.storage,
  });

  factory ReadinessChecksDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReadinessChecksDto(
      postgres: ReadinessCheckItemDto.fromJson(_asJsonMap(data['postgres'])),
      redis: ReadinessCheckItemDto.fromJson(_asJsonMap(data['redis'])),
      storage: ReadinessCheckItemDto.fromJson(_asJsonMap(data['storage'])),
    );
  }

  final ReadinessCheckItemDto postgres;
  final ReadinessCheckItemDto redis;
  final ReadinessCheckItemDto storage;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'postgres': postgres.toJson(),
    'redis': redis.toJson(),
    'storage': storage.toJson(),
  };

  ReadinessChecksDto copyWith({
    ReadinessCheckItemDto? postgres,
    ReadinessCheckItemDto? redis,
    ReadinessCheckItemDto? storage,
  }) => ReadinessChecksDto(
    postgres: postgres ?? this.postgres,
    redis: redis ?? this.redis,
    storage: storage ?? this.storage,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReadinessChecksDto &&
          other.postgres == postgres &&
          other.redis == redis &&
          other.storage == storage);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    postgres,
    redis,
    storage,
  ]);

  @override
  String toString() => 'ReadinessChecksDto(postgres: $postgres, redis: $redis, storage: $storage)';
}

@immutable
class ReadinessStatusDto {
  const ReadinessStatusDto({
    required this.checks,
    required this.status,
  });

  factory ReadinessStatusDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReadinessStatusDto(
      checks: ReadinessChecksDto.fromJson(_asJsonMap(data['checks'])),
      status: ReadinessStatusValue.fromJson(data['status']),
    );
  }

  final ReadinessChecksDto checks;
  final ReadinessStatusValue status;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'checks': checks.toJson(),
    'status': status.toJson(),
  };

  ReadinessStatusDto copyWith({
    ReadinessChecksDto? checks,
    ReadinessStatusValue? status,
  }) => ReadinessStatusDto(
    checks: checks ?? this.checks,
    status: status ?? this.status,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReadinessStatusDto &&
          other.checks == checks &&
          other.status == status);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    checks,
    status,
  ]);

  @override
  String toString() => 'ReadinessStatusDto(checks: $checks, status: $status)';
}

@immutable
class RecordListingViewResponse {
  const RecordListingViewResponse({
    required this.counted,
  });

  factory RecordListingViewResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RecordListingViewResponse(
      counted: data['counted'] as bool,
    );
  }

  final bool counted;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'counted': counted,
  };

  RecordListingViewResponse copyWith({
    bool? counted,
  }) => RecordListingViewResponse(
    counted: counted ?? this.counted,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RecordListingViewResponse &&
          other.counted == counted);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    counted,
  ]);

  @override
  String toString() => 'RecordListingViewResponse(counted: $counted)';
}

@immutable
class RefreshBody {
  const RefreshBody({
    required this.refreshToken,
  });

  factory RefreshBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RefreshBody(
      refreshToken: data['refreshToken'] as String,
    );
  }

  final String refreshToken;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'refreshToken': refreshToken,
  };

  RefreshBody copyWith({
    String? refreshToken,
  }) => RefreshBody(
    refreshToken: refreshToken ?? this.refreshToken,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RefreshBody &&
          other.refreshToken == refreshToken);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    refreshToken,
  ]);

  @override
  String toString() => 'RefreshBody(refreshToken: $refreshToken)';
}

@immutable
class RefreshResponse {
  const RefreshResponse({
    required this.accessToken,
    required this.expiresInSec,
    required this.refreshToken,
  });

  factory RefreshResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RefreshResponse(
      accessToken: data['accessToken'] as String,
      expiresInSec: (data['expiresInSec'] as num).toInt(),
      refreshToken: data['refreshToken'] as String,
    );
  }

  final String accessToken;
  final int expiresInSec;
  final String refreshToken;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'accessToken': accessToken,
    'expiresInSec': expiresInSec,
    'refreshToken': refreshToken,
  };

  RefreshResponse copyWith({
    String? accessToken,
    int? expiresInSec,
    String? refreshToken,
  }) => RefreshResponse(
    accessToken: accessToken ?? this.accessToken,
    expiresInSec: expiresInSec ?? this.expiresInSec,
    refreshToken: refreshToken ?? this.refreshToken,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RefreshResponse &&
          other.accessToken == accessToken &&
          other.expiresInSec == expiresInSec &&
          other.refreshToken == refreshToken);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    accessToken,
    expiresInSec,
    refreshToken,
  ]);

  @override
  String toString() => 'RefreshResponse(accessToken: $accessToken, expiresInSec: $expiresInSec, refreshToken: $refreshToken)';
}

@immutable
class RefundReservationRequest {
  const RefundReservationRequest({
    this.expectedVersion,
    this.notes,
    required this.reason,
  });

  factory RefundReservationRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RefundReservationRequest(
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      notes: data['notes'] as String?,
      reason: ReservationRefundReason.fromJson(data['reason']),
    );
  }

  final int? expectedVersion;
  final String? notes;
  final ReservationRefundReason reason;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (notes != null) 'notes': notes,
    'reason': reason.toJson(),
  };

  RefundReservationRequest copyWith({
    Object? expectedVersion = _unset,
    Object? notes = _unset,
    ReservationRefundReason? reason,
  }) => RefundReservationRequest(
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    reason: reason ?? this.reason,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RefundReservationRequest &&
          other.expectedVersion == expectedVersion &&
          other.notes == notes &&
          other.reason == reason);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expectedVersion,
    notes,
    reason,
  ]);

  @override
  String toString() => 'RefundReservationRequest(expectedVersion: $expectedVersion, notes: $notes, reason: $reason)';
}

@immutable
class RegisterDeviceBody {
  const RegisterDeviceBody({
    required this.appVersion,
    required this.deviceId,
    this.locale = Language.en,
    required this.platform,
    required this.pushToken,
  });

  factory RegisterDeviceBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RegisterDeviceBody(
      appVersion: data['appVersion'] as String,
      deviceId: data['deviceId'] as String,
      locale: data['locale'] == null ? Language.en : Language.fromJson(data['locale']),
      platform: DevicePlatform.fromJson(data['platform']),
      pushToken: data['pushToken'] as String,
    );
  }

  final String appVersion;
  final String deviceId;
  final Language locale;
  final DevicePlatform platform;
  final String pushToken;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'appVersion': appVersion,
    'deviceId': deviceId,
    'locale': locale.toJson(),
    'platform': platform.toJson(),
    'pushToken': pushToken,
  };

  RegisterDeviceBody copyWith({
    String? appVersion,
    String? deviceId,
    Language? locale,
    DevicePlatform? platform,
    String? pushToken,
  }) => RegisterDeviceBody(
    appVersion: appVersion ?? this.appVersion,
    deviceId: deviceId ?? this.deviceId,
    locale: locale ?? this.locale,
    platform: platform ?? this.platform,
    pushToken: pushToken ?? this.pushToken,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RegisterDeviceBody &&
          other.appVersion == appVersion &&
          other.deviceId == deviceId &&
          other.locale == locale &&
          other.platform == platform &&
          other.pushToken == pushToken);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    appVersion,
    deviceId,
    locale,
    platform,
    pushToken,
  ]);

  @override
  String toString() => 'RegisterDeviceBody(appVersion: $appVersion, deviceId: $deviceId, locale: $locale, platform: $platform, pushToken: $pushToken)';
}

@immutable
class RejectAgentActionRequest {
  const RejectAgentActionRequest({
    this.reason,
  });

  factory RejectAgentActionRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RejectAgentActionRequest(
      reason: data['reason'] as String?,
    );
  }

  final String? reason;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (reason != null) 'reason': reason,
  };

  RejectAgentActionRequest copyWith({
    Object? reason = _unset,
  }) => RejectAgentActionRequest(
    reason: identical(reason, _unset) ? this.reason : reason as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RejectAgentActionRequest &&
          other.reason == reason);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    reason,
  ]);

  @override
  String toString() => 'RejectAgentActionRequest(reason: $reason)';
}

@immutable
class ReleaseReservationRequest {
  const ReleaseReservationRequest({
    this.expectedVersion,
    required this.handoverConfirmationCode,
    this.notes,
  });

  factory ReleaseReservationRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReleaseReservationRequest(
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      handoverConfirmationCode: data['handoverConfirmationCode'] as String,
      notes: data['notes'] as String?,
    );
  }

  final int? expectedVersion;
  final String handoverConfirmationCode;
  final String? notes;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    'handoverConfirmationCode': handoverConfirmationCode,
    if (notes != null) 'notes': notes,
  };

  ReleaseReservationRequest copyWith({
    Object? expectedVersion = _unset,
    String? handoverConfirmationCode,
    Object? notes = _unset,
  }) => ReleaseReservationRequest(
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    handoverConfirmationCode: handoverConfirmationCode ?? this.handoverConfirmationCode,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReleaseReservationRequest &&
          other.expectedVersion == expectedVersion &&
          other.handoverConfirmationCode == handoverConfirmationCode &&
          other.notes == notes);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expectedVersion,
    handoverConfirmationCode,
    notes,
  ]);

  @override
  String toString() => 'ReleaseReservationRequest(expectedVersion: $expectedVersion, handoverConfirmationCode: $handoverConfirmationCode, notes: $notes)';
}

@immutable
class ReorderMediaBody {
  const ReorderMediaBody({
    required this.mediaIds,
  });

  factory ReorderMediaBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReorderMediaBody(
      mediaIds: _asJsonList(data['mediaIds']).map<String>((Object? item0) => item0 as String).toList(growable: false),
    );
  }

  final List<String> mediaIds;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'mediaIds': mediaIds,
  };

  ReorderMediaBody copyWith({
    List<String>? mediaIds,
  }) => ReorderMediaBody(
    mediaIds: mediaIds ?? this.mediaIds,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReorderMediaBody &&
          _deepEquals.equals(other.mediaIds, mediaIds));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(mediaIds),
  ]);

  @override
  String toString() => 'ReorderMediaBody(mediaIds: $mediaIds)';
}

@immutable
class ReportDto {
  const ReportDto({
    this.createdAt,
    this.reason,
    required this.reportId,
    required this.status,
    this.targetId,
    this.targetType,
  });

  factory ReportDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReportDto(
      createdAt: data['createdAt'] as String?,
      reason: data['reason'] == null ? null : ReportReason.fromJson(data['reason']),
      reportId: data['reportId'] as String,
      status: ReportStatus.fromJson(data['status']),
      targetId: data['targetId'] as String?,
      targetType: data['targetType'] == null ? null : ReportTargetType.fromJson(data['targetType']),
    );
  }

  final String? createdAt;
  final ReportReason? reason;
  final String reportId;
  final ReportStatus status;
  final String? targetId;
  final ReportTargetType? targetType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (createdAt != null) 'createdAt': createdAt,
    if (reason != null) 'reason': reason!.toJson(),
    'reportId': reportId,
    'status': status.toJson(),
    if (targetId != null) 'targetId': targetId,
    if (targetType != null) 'targetType': targetType!.toJson(),
  };

  ReportDto copyWith({
    Object? createdAt = _unset,
    Object? reason = _unset,
    String? reportId,
    ReportStatus? status,
    Object? targetId = _unset,
    Object? targetType = _unset,
  }) => ReportDto(
    createdAt: identical(createdAt, _unset) ? this.createdAt : createdAt as String?,
    reason: identical(reason, _unset) ? this.reason : reason as ReportReason?,
    reportId: reportId ?? this.reportId,
    status: status ?? this.status,
    targetId: identical(targetId, _unset) ? this.targetId : targetId as String?,
    targetType: identical(targetType, _unset) ? this.targetType : targetType as ReportTargetType?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReportDto &&
          other.createdAt == createdAt &&
          other.reason == reason &&
          other.reportId == reportId &&
          other.status == status &&
          other.targetId == targetId &&
          other.targetType == targetType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    createdAt,
    reason,
    reportId,
    status,
    targetId,
    targetType,
  ]);

  @override
  String toString() => 'ReportDto(createdAt: $createdAt, reason: $reason, reportId: $reportId, status: $status, targetId: $targetId, targetType: $targetType)';
}

@immutable
class RescheduleVisitRequest {
  const RescheduleVisitRequest({
    this.customLocation,
    this.expectedVersion,
    this.notes,
    this.safeMeetSpotId,
    required this.scheduledAt,
  });

  factory RescheduleVisitRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RescheduleVisitRequest(
      customLocation: data['customLocation'] == null ? null : VisitCustomLocationDto.fromJson(_asJsonMap(data['customLocation'])),
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      notes: data['notes'] as String?,
      safeMeetSpotId: data['safeMeetSpotId'] as String?,
      scheduledAt: data['scheduledAt'] as String,
    );
  }

  final VisitCustomLocationDto? customLocation;
  final int? expectedVersion;
  final String? notes;
  final String? safeMeetSpotId;
  final String scheduledAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (customLocation != null) 'customLocation': customLocation!.toJson(),
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (notes != null) 'notes': notes,
    if (safeMeetSpotId != null) 'safeMeetSpotId': safeMeetSpotId,
    'scheduledAt': scheduledAt,
  };

  RescheduleVisitRequest copyWith({
    Object? customLocation = _unset,
    Object? expectedVersion = _unset,
    Object? notes = _unset,
    Object? safeMeetSpotId = _unset,
    String? scheduledAt,
  }) => RescheduleVisitRequest(
    customLocation: identical(customLocation, _unset) ? this.customLocation : customLocation as VisitCustomLocationDto?,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    safeMeetSpotId: identical(safeMeetSpotId, _unset) ? this.safeMeetSpotId : safeMeetSpotId as String?,
    scheduledAt: scheduledAt ?? this.scheduledAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RescheduleVisitRequest &&
          other.customLocation == customLocation &&
          other.expectedVersion == expectedVersion &&
          other.notes == notes &&
          other.safeMeetSpotId == safeMeetSpotId &&
          other.scheduledAt == scheduledAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    customLocation,
    expectedVersion,
    notes,
    safeMeetSpotId,
    scheduledAt,
  ]);

  @override
  String toString() => 'RescheduleVisitRequest(customLocation: $customLocation, expectedVersion: $expectedVersion, notes: $notes, safeMeetSpotId: $safeMeetSpotId, scheduledAt: $scheduledAt)';
}

@immutable
class ReservationHoldDto {
  const ReservationHoldDto({
    required this.buyerId,
    this.capturedAt,
    this.checkoutUrl,
    this.complianceGateEnabled = true,
    required this.conversationId,
    required this.createdAt,
    this.currency = BoostCheckoutResponseCurrency.inr,
    required this.expiresAt,
    required this.holdAmountInr,
    required this.id,
    required this.listingId,
    required this.listingPriceInr,
    required this.provider,
    this.providerEscrowRef,
    this.providerOrderId,
    this.refundReason,
    this.refundedAt,
    this.releasedAt,
    required this.sellerId,
    required this.status,
    required this.updatedAt,
  });

  factory ReservationHoldDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReservationHoldDto(
      buyerId: data['buyerId'] as String,
      capturedAt: data['capturedAt'] as String?,
      checkoutUrl: data['checkoutUrl'] as String?,
      complianceGateEnabled: (data['complianceGateEnabled'] as bool?) ?? true,
      conversationId: data['conversationId'] as String,
      createdAt: data['createdAt'] as String,
      currency: data['currency'] == null ? BoostCheckoutResponseCurrency.inr : BoostCheckoutResponseCurrency.fromJson(data['currency']),
      expiresAt: data['expiresAt'] as String,
      holdAmountInr: (data['holdAmountInr'] as num).toInt(),
      id: data['id'] as String,
      listingId: data['listingId'] as String,
      listingPriceInr: (data['listingPriceInr'] as num).toInt(),
      provider: PaymentProvider.fromJson(data['provider']),
      providerEscrowRef: data['providerEscrowRef'] as String?,
      providerOrderId: data['providerOrderId'] as String?,
      refundReason: data['refundReason'] == null ? null : ReservationRefundReason.fromJson(data['refundReason']),
      refundedAt: data['refundedAt'] as String?,
      releasedAt: data['releasedAt'] as String?,
      sellerId: data['sellerId'] as String,
      status: ReservationHoldStatus.fromJson(data['status']),
      updatedAt: data['updatedAt'] as String,
    );
  }

  final String buyerId;
  final String? capturedAt;
  final String? checkoutUrl;
  final bool complianceGateEnabled;
  final String conversationId;
  final String createdAt;
  final BoostCheckoutResponseCurrency currency;
  final String expiresAt;
  final int holdAmountInr;
  final String id;
  final String listingId;
  final int listingPriceInr;
  final PaymentProvider provider;
  final String? providerEscrowRef;
  final String? providerOrderId;
  final ReservationRefundReason? refundReason;
  final String? refundedAt;
  final String? releasedAt;
  final String sellerId;
  final ReservationHoldStatus status;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'buyerId': buyerId,
    if (capturedAt != null) 'capturedAt': capturedAt,
    if (checkoutUrl != null) 'checkoutUrl': checkoutUrl,
    'complianceGateEnabled': complianceGateEnabled,
    'conversationId': conversationId,
    'createdAt': createdAt,
    'currency': currency.toJson(),
    'expiresAt': expiresAt,
    'holdAmountInr': holdAmountInr,
    'id': id,
    'listingId': listingId,
    'listingPriceInr': listingPriceInr,
    'provider': provider.toJson(),
    if (providerEscrowRef != null) 'providerEscrowRef': providerEscrowRef,
    if (providerOrderId != null) 'providerOrderId': providerOrderId,
    if (refundReason != null) 'refundReason': refundReason!.toJson(),
    if (refundedAt != null) 'refundedAt': refundedAt,
    if (releasedAt != null) 'releasedAt': releasedAt,
    'sellerId': sellerId,
    'status': status.toJson(),
    'updatedAt': updatedAt,
  };

  ReservationHoldDto copyWith({
    String? buyerId,
    Object? capturedAt = _unset,
    Object? checkoutUrl = _unset,
    bool? complianceGateEnabled,
    String? conversationId,
    String? createdAt,
    BoostCheckoutResponseCurrency? currency,
    String? expiresAt,
    int? holdAmountInr,
    String? id,
    String? listingId,
    int? listingPriceInr,
    PaymentProvider? provider,
    Object? providerEscrowRef = _unset,
    Object? providerOrderId = _unset,
    Object? refundReason = _unset,
    Object? refundedAt = _unset,
    Object? releasedAt = _unset,
    String? sellerId,
    ReservationHoldStatus? status,
    String? updatedAt,
  }) => ReservationHoldDto(
    buyerId: buyerId ?? this.buyerId,
    capturedAt: identical(capturedAt, _unset) ? this.capturedAt : capturedAt as String?,
    checkoutUrl: identical(checkoutUrl, _unset) ? this.checkoutUrl : checkoutUrl as String?,
    complianceGateEnabled: complianceGateEnabled ?? this.complianceGateEnabled,
    conversationId: conversationId ?? this.conversationId,
    createdAt: createdAt ?? this.createdAt,
    currency: currency ?? this.currency,
    expiresAt: expiresAt ?? this.expiresAt,
    holdAmountInr: holdAmountInr ?? this.holdAmountInr,
    id: id ?? this.id,
    listingId: listingId ?? this.listingId,
    listingPriceInr: listingPriceInr ?? this.listingPriceInr,
    provider: provider ?? this.provider,
    providerEscrowRef: identical(providerEscrowRef, _unset) ? this.providerEscrowRef : providerEscrowRef as String?,
    providerOrderId: identical(providerOrderId, _unset) ? this.providerOrderId : providerOrderId as String?,
    refundReason: identical(refundReason, _unset) ? this.refundReason : refundReason as ReservationRefundReason?,
    refundedAt: identical(refundedAt, _unset) ? this.refundedAt : refundedAt as String?,
    releasedAt: identical(releasedAt, _unset) ? this.releasedAt : releasedAt as String?,
    sellerId: sellerId ?? this.sellerId,
    status: status ?? this.status,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReservationHoldDto &&
          other.buyerId == buyerId &&
          other.capturedAt == capturedAt &&
          other.checkoutUrl == checkoutUrl &&
          other.complianceGateEnabled == complianceGateEnabled &&
          other.conversationId == conversationId &&
          other.createdAt == createdAt &&
          other.currency == currency &&
          other.expiresAt == expiresAt &&
          other.holdAmountInr == holdAmountInr &&
          other.id == id &&
          other.listingId == listingId &&
          other.listingPriceInr == listingPriceInr &&
          other.provider == provider &&
          other.providerEscrowRef == providerEscrowRef &&
          other.providerOrderId == providerOrderId &&
          other.refundReason == refundReason &&
          other.refundedAt == refundedAt &&
          other.releasedAt == releasedAt &&
          other.sellerId == sellerId &&
          other.status == status &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    buyerId,
    capturedAt,
    checkoutUrl,
    complianceGateEnabled,
    conversationId,
    createdAt,
    currency,
    expiresAt,
    holdAmountInr,
    id,
    listingId,
    listingPriceInr,
    provider,
    providerEscrowRef,
    providerOrderId,
    refundReason,
    refundedAt,
    releasedAt,
    sellerId,
    status,
    updatedAt,
  ]);

  @override
  String toString() => 'ReservationHoldDto(buyerId: $buyerId, capturedAt: $capturedAt, checkoutUrl: $checkoutUrl, complianceGateEnabled: $complianceGateEnabled, conversationId: $conversationId, createdAt: $createdAt, currency: $currency, expiresAt: $expiresAt, holdAmountInr: $holdAmountInr, id: $id, listingId: $listingId, listingPriceInr: $listingPriceInr, provider: $provider, providerEscrowRef: $providerEscrowRef, providerOrderId: $providerOrderId, refundReason: $refundReason, refundedAt: $refundedAt, releasedAt: $releasedAt, sellerId: $sellerId, status: $status, updatedAt: $updatedAt)';
}

@immutable
class ReserveListingBody {
  const ReserveListingBody({
    this.conversationId,
    this.expectedVersion,
    this.hours = 24,
  });

  factory ReserveListingBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ReserveListingBody(
      conversationId: data['conversationId'] as String?,
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      hours: (data['hours'] as num?)?.toInt() ?? 24,
    );
  }

  final String? conversationId;
  final int? expectedVersion;
  final int hours;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (conversationId != null) 'conversationId': conversationId,
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    'hours': hours,
  };

  ReserveListingBody copyWith({
    Object? conversationId = _unset,
    Object? expectedVersion = _unset,
    int? hours,
  }) => ReserveListingBody(
    conversationId: identical(conversationId, _unset) ? this.conversationId : conversationId as String?,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    hours: hours ?? this.hours,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ReserveListingBody &&
          other.conversationId == conversationId &&
          other.expectedVersion == expectedVersion &&
          other.hours == hours);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    conversationId,
    expectedVersion,
    hours,
  ]);

  @override
  String toString() => 'ReserveListingBody(conversationId: $conversationId, expectedVersion: $expectedVersion, hours: $hours)';
}

@immutable
class ResponseMeta {
  const ResponseMeta({
    this.pagination,
    required this.requestId,
  });

  factory ResponseMeta.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return ResponseMeta(
      pagination: data['pagination'] == null ? null : PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
      requestId: data['requestId'] as String,
    );
  }

  final PaginationMeta? pagination;
  final String requestId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (pagination != null) 'pagination': pagination!.toJson(),
    'requestId': requestId,
  };

  ResponseMeta copyWith({
    Object? pagination = _unset,
    String? requestId,
  }) => ResponseMeta(
    pagination: identical(pagination, _unset) ? this.pagination : pagination as PaginationMeta?,
    requestId: requestId ?? this.requestId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is ResponseMeta &&
          other.pagination == pagination &&
          other.requestId == requestId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    pagination,
    requestId,
  ]);

  @override
  String toString() => 'ResponseMeta(pagination: $pagination, requestId: $requestId)';
}

@immutable
class RevokeAllPatTokensResponse {
  const RevokeAllPatTokensResponse({
    this.revokedClientCount = 0,
    required this.revokedPatCount,
  });

  factory RevokeAllPatTokensResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RevokeAllPatTokensResponse(
      revokedClientCount: (data['revokedClientCount'] as num?)?.toInt() ?? 0,
      revokedPatCount: (data['revokedPatCount'] as num).toInt(),
    );
  }

  final int revokedClientCount;
  final int revokedPatCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'revokedClientCount': revokedClientCount,
    'revokedPatCount': revokedPatCount,
  };

  RevokeAllPatTokensResponse copyWith({
    int? revokedClientCount,
    int? revokedPatCount,
  }) => RevokeAllPatTokensResponse(
    revokedClientCount: revokedClientCount ?? this.revokedClientCount,
    revokedPatCount: revokedPatCount ?? this.revokedPatCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RevokeAllPatTokensResponse &&
          other.revokedClientCount == revokedClientCount &&
          other.revokedPatCount == revokedPatCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    revokedClientCount,
    revokedPatCount,
  ]);

  @override
  String toString() => 'RevokeAllPatTokensResponse(revokedClientCount: $revokedClientCount, revokedPatCount: $revokedPatCount)';
}

@immutable
class RevokePatTokenResponse {
  const RevokePatTokenResponse({
    required this.revoked,
  });

  factory RevokePatTokenResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RevokePatTokenResponse(
      revoked: data['revoked'] as bool,
    );
  }

  final bool revoked;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'revoked': revoked,
  };

  RevokePatTokenResponse copyWith({
    bool? revoked,
  }) => RevokePatTokenResponse(
    revoked: revoked ?? this.revoked,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RevokePatTokenResponse &&
          other.revoked == revoked);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    revoked,
  ]);

  @override
  String toString() => 'RevokePatTokenResponse(revoked: $revoked)';
}

@immutable
class RevokePublicApiKeyResponse {
  const RevokePublicApiKeyResponse({
    required this.id,
    required this.revoked,
    required this.revokedAt,
  });

  factory RevokePublicApiKeyResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return RevokePublicApiKeyResponse(
      id: data['id'] as String,
      revoked: data['revoked'] as bool,
      revokedAt: data['revokedAt'] as String,
    );
  }

  final String id;
  final bool revoked;
  final String revokedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'id': id,
    'revoked': revoked,
    'revokedAt': revokedAt,
  };

  RevokePublicApiKeyResponse copyWith({
    String? id,
    bool? revoked,
    String? revokedAt,
  }) => RevokePublicApiKeyResponse(
    id: id ?? this.id,
    revoked: revoked ?? this.revoked,
    revokedAt: revokedAt ?? this.revokedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is RevokePublicApiKeyResponse &&
          other.id == id &&
          other.revoked == revoked &&
          other.revokedAt == revokedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    id,
    revoked,
    revokedAt,
  ]);

  @override
  String toString() => 'RevokePublicApiKeyResponse(id: $id, revoked: $revoked, revokedAt: $revokedAt)';
}

@immutable
class SafeMeetSpotDto {
  const SafeMeetSpotDto({
    required this.address,
    this.distanceMeters,
    this.enabled = true,
    this.hasCctv = true,
    this.hoursNote,
    required this.id,
    this.is24Hours = false,
    this.localityId,
    required this.name,
    required this.names,
    required this.point,
    required this.spotType,
  });

  factory SafeMeetSpotDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SafeMeetSpotDto(
      address: data['address'] as String,
      distanceMeters: (data['distanceMeters'] as num?)?.toInt(),
      enabled: (data['enabled'] as bool?) ?? true,
      hasCctv: (data['hasCctv'] as bool?) ?? true,
      hoursNote: data['hoursNote'] as String?,
      id: data['id'] as String,
      is24Hours: (data['is24Hours'] as bool?) ?? false,
      localityId: data['localityId'] as String?,
      name: data['name'] as String,
      names: LocalizedText.fromJson(_asJsonMap(data['names'])),
      point: GeoPoint.fromJson(_asJsonMap(data['point'])),
      spotType: SafeMeetSpotType.fromJson(data['spotType']),
    );
  }

  final String address;
  final int? distanceMeters;
  final bool enabled;
  final bool hasCctv;
  final String? hoursNote;
  final String id;
  final bool is24Hours;
  final String? localityId;
  final String name;
  final LocalizedText names;
  final GeoPoint point;
  final SafeMeetSpotType spotType;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'address': address,
    if (distanceMeters != null) 'distanceMeters': distanceMeters,
    'enabled': enabled,
    'hasCctv': hasCctv,
    if (hoursNote != null) 'hoursNote': hoursNote,
    'id': id,
    'is24Hours': is24Hours,
    if (localityId != null) 'localityId': localityId,
    'name': name,
    'names': names.toJson(),
    'point': point.toJson(),
    'spotType': spotType.toJson(),
  };

  SafeMeetSpotDto copyWith({
    String? address,
    Object? distanceMeters = _unset,
    bool? enabled,
    bool? hasCctv,
    Object? hoursNote = _unset,
    String? id,
    bool? is24Hours,
    Object? localityId = _unset,
    String? name,
    LocalizedText? names,
    GeoPoint? point,
    SafeMeetSpotType? spotType,
  }) => SafeMeetSpotDto(
    address: address ?? this.address,
    distanceMeters: identical(distanceMeters, _unset) ? this.distanceMeters : distanceMeters as int?,
    enabled: enabled ?? this.enabled,
    hasCctv: hasCctv ?? this.hasCctv,
    hoursNote: identical(hoursNote, _unset) ? this.hoursNote : hoursNote as String?,
    id: id ?? this.id,
    is24Hours: is24Hours ?? this.is24Hours,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    name: name ?? this.name,
    names: names ?? this.names,
    point: point ?? this.point,
    spotType: spotType ?? this.spotType,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SafeMeetSpotDto &&
          other.address == address &&
          other.distanceMeters == distanceMeters &&
          other.enabled == enabled &&
          other.hasCctv == hasCctv &&
          other.hoursNote == hoursNote &&
          other.id == id &&
          other.is24Hours == is24Hours &&
          other.localityId == localityId &&
          other.name == name &&
          other.names == names &&
          other.point == point &&
          other.spotType == spotType);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    address,
    distanceMeters,
    enabled,
    hasCctv,
    hoursNote,
    id,
    is24Hours,
    localityId,
    name,
    names,
    point,
    spotType,
  ]);

  @override
  String toString() => 'SafeMeetSpotDto(address: $address, distanceMeters: $distanceMeters, enabled: $enabled, hasCctv: $hasCctv, hoursNote: $hoursNote, id: $id, is24Hours: $is24Hours, localityId: $localityId, name: $name, names: $names, point: $point, spotType: $spotType)';
}

@immutable
class SafeMeetSpotSummaryDto {
  const SafeMeetSpotSummaryDto({
    required this.address,
    required this.category,
    this.distanceMeters,
    this.hoursNote,
    required this.id,
    required this.name,
    this.names,
    required this.point,
  });

  factory SafeMeetSpotSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SafeMeetSpotSummaryDto(
      address: data['address'] as String,
      category: data['category'] as String,
      distanceMeters: (data['distanceMeters'] as num?)?.toInt(),
      hoursNote: data['hoursNote'] as String?,
      id: data['id'] as String,
      name: data['name'] as String,
      names: data['names'] == null ? null : LocalizedText.fromJson(_asJsonMap(data['names'])),
      point: GeoPoint.fromJson(_asJsonMap(data['point'])),
    );
  }

  final String address;
  final String category;
  final int? distanceMeters;
  final String? hoursNote;
  final String id;
  final String name;
  final LocalizedText? names;
  final GeoPoint point;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'address': address,
    'category': category,
    if (distanceMeters != null) 'distanceMeters': distanceMeters,
    'hoursNote': hoursNote,
    'id': id,
    'name': name,
    if (names != null) 'names': names!.toJson(),
    'point': point.toJson(),
  };

  SafeMeetSpotSummaryDto copyWith({
    String? address,
    String? category,
    Object? distanceMeters = _unset,
    Object? hoursNote = _unset,
    String? id,
    String? name,
    Object? names = _unset,
    GeoPoint? point,
  }) => SafeMeetSpotSummaryDto(
    address: address ?? this.address,
    category: category ?? this.category,
    distanceMeters: identical(distanceMeters, _unset) ? this.distanceMeters : distanceMeters as int?,
    hoursNote: identical(hoursNote, _unset) ? this.hoursNote : hoursNote as String?,
    id: id ?? this.id,
    name: name ?? this.name,
    names: identical(names, _unset) ? this.names : names as LocalizedText?,
    point: point ?? this.point,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SafeMeetSpotSummaryDto &&
          other.address == address &&
          other.category == category &&
          other.distanceMeters == distanceMeters &&
          other.hoursNote == hoursNote &&
          other.id == id &&
          other.name == name &&
          other.names == names &&
          other.point == point);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    address,
    category,
    distanceMeters,
    hoursNote,
    id,
    name,
    names,
    point,
  ]);

  @override
  String toString() => 'SafeMeetSpotSummaryDto(address: $address, category: $category, distanceMeters: $distanceMeters, hoursNote: $hoursNote, id: $id, name: $name, names: $names, point: $point)';
}

@immutable
class SafeMeetSpotsResponse {
  const SafeMeetSpotsResponse({
    required this.items,
  });

  factory SafeMeetSpotsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SafeMeetSpotsResponse(
      items: _asJsonList(data['items']).map<SafeMeetSpotDto>((Object? item0) => SafeMeetSpotDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<SafeMeetSpotDto> items;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((SafeMeetSpotDto item0) => item0.toJson()).toList(growable: false),
  };

  SafeMeetSpotsResponse copyWith({
    List<SafeMeetSpotDto>? items,
  }) => SafeMeetSpotsResponse(
    items: items ?? this.items,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SafeMeetSpotsResponse &&
          _deepEquals.equals(other.items, items));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
  ]);

  @override
  String toString() => 'SafeMeetSpotsResponse(items: $items)';
}

@immutable
class SavedSearchDto {
  const SavedSearchDto({
    required this.alertFrequency,
    this.categoryKey,
    this.center,
    required this.createdAt,
    required this.filtersJson,
    required this.id,
    this.isPaused = false,
    this.lastMatchedAt,
    required this.modeKey,
    required this.name,
    this.polygon,
    this.queryText,
    this.radiusKm,
    required this.unreadMatchesCount,
    this.updatedAt,
  });

  factory SavedSearchDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SavedSearchDto(
      alertFrequency: AlertFrequency.fromJson(data['alertFrequency']),
      categoryKey: data['categoryKey'] as String?,
      center: data['center'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['center'])),
      createdAt: data['createdAt'] as String,
      filtersJson: _asJsonMap(data['filtersJson']),
      id: data['id'] as String,
      isPaused: (data['isPaused'] as bool?) ?? false,
      lastMatchedAt: data['lastMatchedAt'] as String?,
      modeKey: ModeKey.fromJson(data['modeKey']),
      name: data['name'] as String,
      polygon: data['polygon'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['polygon'])),
      queryText: data['queryText'] as String?,
      radiusKm: (data['radiusKm'] as num?)?.toDouble(),
      unreadMatchesCount: (data['unreadMatchesCount'] as num).toInt(),
      updatedAt: data['updatedAt'] as String?,
    );
  }

  final AlertFrequency alertFrequency;
  final String? categoryKey;
  final GeoPoint? center;
  final String createdAt;
  final Map<String, dynamic> filtersJson;
  final String id;
  final bool isPaused;
  final String? lastMatchedAt;
  final ModeKey modeKey;
  final String name;
  final GeoPolygon? polygon;
  final String? queryText;
  final double? radiusKm;
  final int unreadMatchesCount;
  final String? updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'alertFrequency': alertFrequency.toJson(),
    'categoryKey': categoryKey,
    'center': center?.toJson(),
    'createdAt': createdAt,
    'filtersJson': filtersJson,
    'id': id,
    'isPaused': isPaused,
    'lastMatchedAt': lastMatchedAt,
    'modeKey': modeKey.toJson(),
    'name': name,
    'polygon': polygon?.toJson(),
    if (queryText != null) 'queryText': queryText,
    'radiusKm': radiusKm,
    'unreadMatchesCount': unreadMatchesCount,
    if (updatedAt != null) 'updatedAt': updatedAt,
  };

  SavedSearchDto copyWith({
    AlertFrequency? alertFrequency,
    Object? categoryKey = _unset,
    Object? center = _unset,
    String? createdAt,
    Map<String, dynamic>? filtersJson,
    String? id,
    bool? isPaused,
    Object? lastMatchedAt = _unset,
    ModeKey? modeKey,
    String? name,
    Object? polygon = _unset,
    Object? queryText = _unset,
    Object? radiusKm = _unset,
    int? unreadMatchesCount,
    Object? updatedAt = _unset,
  }) => SavedSearchDto(
    alertFrequency: alertFrequency ?? this.alertFrequency,
    categoryKey: identical(categoryKey, _unset) ? this.categoryKey : categoryKey as String?,
    center: identical(center, _unset) ? this.center : center as GeoPoint?,
    createdAt: createdAt ?? this.createdAt,
    filtersJson: filtersJson ?? this.filtersJson,
    id: id ?? this.id,
    isPaused: isPaused ?? this.isPaused,
    lastMatchedAt: identical(lastMatchedAt, _unset) ? this.lastMatchedAt : lastMatchedAt as String?,
    modeKey: modeKey ?? this.modeKey,
    name: name ?? this.name,
    polygon: identical(polygon, _unset) ? this.polygon : polygon as GeoPolygon?,
    queryText: identical(queryText, _unset) ? this.queryText : queryText as String?,
    radiusKm: identical(radiusKm, _unset) ? this.radiusKm : radiusKm as double?,
    unreadMatchesCount: unreadMatchesCount ?? this.unreadMatchesCount,
    updatedAt: identical(updatedAt, _unset) ? this.updatedAt : updatedAt as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SavedSearchDto &&
          other.alertFrequency == alertFrequency &&
          other.categoryKey == categoryKey &&
          other.center == center &&
          other.createdAt == createdAt &&
          _deepEquals.equals(other.filtersJson, filtersJson) &&
          other.id == id &&
          other.isPaused == isPaused &&
          other.lastMatchedAt == lastMatchedAt &&
          other.modeKey == modeKey &&
          other.name == name &&
          other.polygon == polygon &&
          other.queryText == queryText &&
          other.radiusKm == radiusKm &&
          other.unreadMatchesCount == unreadMatchesCount &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    alertFrequency,
    categoryKey,
    center,
    createdAt,
    _deepEquals.hash(filtersJson),
    id,
    isPaused,
    lastMatchedAt,
    modeKey,
    name,
    polygon,
    queryText,
    radiusKm,
    unreadMatchesCount,
    updatedAt,
  ]);

  @override
  String toString() => 'SavedSearchDto(alertFrequency: $alertFrequency, categoryKey: $categoryKey, center: $center, createdAt: $createdAt, filtersJson: $filtersJson, id: $id, isPaused: $isPaused, lastMatchedAt: $lastMatchedAt, modeKey: $modeKey, name: $name, polygon: $polygon, queryText: $queryText, radiusKm: $radiusKm, unreadMatchesCount: $unreadMatchesCount, updatedAt: $updatedAt)';
}

@immutable
class SearchListingsMetaDto {
  const SearchListingsMetaDto({
    this.cursor,
    required this.hasMore,
    this.limit,
    this.nextCursor,
    this.pagination,
    this.requestId,
    this.totalApprox,
  });

  factory SearchListingsMetaDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SearchListingsMetaDto(
      cursor: data['cursor'] as String?,
      hasMore: data['hasMore'] as bool,
      limit: (data['limit'] as num?)?.toInt(),
      nextCursor: data['nextCursor'] as String?,
      pagination: data['pagination'] == null ? null : PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
      requestId: data['requestId'] as String?,
      totalApprox: (data['totalApprox'] as num?)?.toInt(),
    );
  }

  final String? cursor;
  final bool hasMore;
  final int? limit;
  final String? nextCursor;
  final PaginationMeta? pagination;
  final String? requestId;
  final int? totalApprox;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (cursor != null) 'cursor': cursor,
    'hasMore': hasMore,
    if (limit != null) 'limit': limit,
    'nextCursor': nextCursor,
    if (pagination != null) 'pagination': pagination!.toJson(),
    if (requestId != null) 'requestId': requestId,
    if (totalApprox != null) 'totalApprox': totalApprox,
  };

  SearchListingsMetaDto copyWith({
    Object? cursor = _unset,
    bool? hasMore,
    Object? limit = _unset,
    Object? nextCursor = _unset,
    Object? pagination = _unset,
    Object? requestId = _unset,
    Object? totalApprox = _unset,
  }) => SearchListingsMetaDto(
    cursor: identical(cursor, _unset) ? this.cursor : cursor as String?,
    hasMore: hasMore ?? this.hasMore,
    limit: identical(limit, _unset) ? this.limit : limit as int?,
    nextCursor: identical(nextCursor, _unset) ? this.nextCursor : nextCursor as String?,
    pagination: identical(pagination, _unset) ? this.pagination : pagination as PaginationMeta?,
    requestId: identical(requestId, _unset) ? this.requestId : requestId as String?,
    totalApprox: identical(totalApprox, _unset) ? this.totalApprox : totalApprox as int?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SearchListingsMetaDto &&
          other.cursor == cursor &&
          other.hasMore == hasMore &&
          other.limit == limit &&
          other.nextCursor == nextCursor &&
          other.pagination == pagination &&
          other.requestId == requestId &&
          other.totalApprox == totalApprox);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    cursor,
    hasMore,
    limit,
    nextCursor,
    pagination,
    requestId,
    totalApprox,
  ]);

  @override
  String toString() => 'SearchListingsMetaDto(cursor: $cursor, hasMore: $hasMore, limit: $limit, nextCursor: $nextCursor, pagination: $pagination, requestId: $requestId, totalApprox: $totalApprox)';
}

@immutable
class SearchListingsResponse {
  const SearchListingsResponse({
    required this.data,
    required this.meta,
  });

  factory SearchListingsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SearchListingsResponse(
      data: _asJsonList(data['data']).map<ListingCardDto>((Object? item0) => ListingCardDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      meta: SearchListingsMetaDto.fromJson(_asJsonMap(data['meta'])),
    );
  }

  final List<ListingCardDto> data;
  final SearchListingsMetaDto meta;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'data': data.map<Map<String, dynamic>>((ListingCardDto item0) => item0.toJson()).toList(growable: false),
    'meta': meta.toJson(),
  };

  SearchListingsResponse copyWith({
    List<ListingCardDto>? data,
    SearchListingsMetaDto? meta,
  }) => SearchListingsResponse(
    data: data ?? this.data,
    meta: meta ?? this.meta,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SearchListingsResponse &&
          _deepEquals.equals(other.data, data) &&
          other.meta == meta);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(data),
    meta,
  ]);

  @override
  String toString() => 'SearchListingsResponse(data: $data, meta: $meta)';
}

@immutable
class SellerFunnelAnalyticsDto {
  const SellerFunnelAnalyticsDto({
    this.activeListingsLimit,
    this.activeListingsUsed,
    required this.chats,
    this.conversionRates,
    this.dailySeries = const <SellerFunnelDailyPointDto>[],
    required this.deals,
    required this.generatedAt,
    this.mode,
    required this.offers,
    required this.saves,
    required this.views,
    required this.window,
  });

  factory SellerFunnelAnalyticsDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SellerFunnelAnalyticsDto(
      activeListingsLimit: (data['activeListingsLimit'] as num?)?.toInt(),
      activeListingsUsed: (data['activeListingsUsed'] as num?)?.toInt(),
      chats: (data['chats'] as num).toInt(),
      conversionRates: data['conversionRates'] == null ? null : SellerFunnelConversionRatesDto.fromJson(_asJsonMap(data['conversionRates'])),
      dailySeries: data['dailySeries'] == null ? const <SellerFunnelDailyPointDto>[] : _asJsonList(data['dailySeries']).map<SellerFunnelDailyPointDto>((Object? item0) => SellerFunnelDailyPointDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      deals: (data['deals'] as num).toInt(),
      generatedAt: data['generatedAt'] as String,
      mode: data['mode'] == null ? null : ModeKey.fromJson(data['mode']),
      offers: (data['offers'] as num).toInt(),
      saves: (data['saves'] as num).toInt(),
      views: (data['views'] as num).toInt(),
      window: SellerAnalyticsWindow.fromJson(data['window']),
    );
  }

  final int? activeListingsLimit;
  final int? activeListingsUsed;
  final int chats;
  final SellerFunnelConversionRatesDto? conversionRates;
  final List<SellerFunnelDailyPointDto> dailySeries;
  final int deals;
  final String generatedAt;
  final ModeKey? mode;
  final int offers;
  final int saves;
  final int views;
  final SellerAnalyticsWindow window;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (activeListingsLimit != null) 'activeListingsLimit': activeListingsLimit,
    if (activeListingsUsed != null) 'activeListingsUsed': activeListingsUsed,
    'chats': chats,
    if (conversionRates != null) 'conversionRates': conversionRates!.toJson(),
    'dailySeries': dailySeries.map<Map<String, dynamic>>((SellerFunnelDailyPointDto item0) => item0.toJson()).toList(growable: false),
    'deals': deals,
    'generatedAt': generatedAt,
    if (mode != null) 'mode': mode!.toJson(),
    'offers': offers,
    'saves': saves,
    'views': views,
    'window': window.toJson(),
  };

  SellerFunnelAnalyticsDto copyWith({
    Object? activeListingsLimit = _unset,
    Object? activeListingsUsed = _unset,
    int? chats,
    Object? conversionRates = _unset,
    List<SellerFunnelDailyPointDto>? dailySeries,
    int? deals,
    String? generatedAt,
    Object? mode = _unset,
    int? offers,
    int? saves,
    int? views,
    SellerAnalyticsWindow? window,
  }) => SellerFunnelAnalyticsDto(
    activeListingsLimit: identical(activeListingsLimit, _unset) ? this.activeListingsLimit : activeListingsLimit as int?,
    activeListingsUsed: identical(activeListingsUsed, _unset) ? this.activeListingsUsed : activeListingsUsed as int?,
    chats: chats ?? this.chats,
    conversionRates: identical(conversionRates, _unset) ? this.conversionRates : conversionRates as SellerFunnelConversionRatesDto?,
    dailySeries: dailySeries ?? this.dailySeries,
    deals: deals ?? this.deals,
    generatedAt: generatedAt ?? this.generatedAt,
    mode: identical(mode, _unset) ? this.mode : mode as ModeKey?,
    offers: offers ?? this.offers,
    saves: saves ?? this.saves,
    views: views ?? this.views,
    window: window ?? this.window,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SellerFunnelAnalyticsDto &&
          other.activeListingsLimit == activeListingsLimit &&
          other.activeListingsUsed == activeListingsUsed &&
          other.chats == chats &&
          other.conversionRates == conversionRates &&
          _deepEquals.equals(other.dailySeries, dailySeries) &&
          other.deals == deals &&
          other.generatedAt == generatedAt &&
          other.mode == mode &&
          other.offers == offers &&
          other.saves == saves &&
          other.views == views &&
          other.window == window);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeListingsLimit,
    activeListingsUsed,
    chats,
    conversionRates,
    _deepEquals.hash(dailySeries),
    deals,
    generatedAt,
    mode,
    offers,
    saves,
    views,
    window,
  ]);

  @override
  String toString() => 'SellerFunnelAnalyticsDto(activeListingsLimit: $activeListingsLimit, activeListingsUsed: $activeListingsUsed, chats: $chats, conversionRates: $conversionRates, dailySeries: $dailySeries, deals: $deals, generatedAt: $generatedAt, mode: $mode, offers: $offers, saves: $saves, views: $views, window: $window)';
}

@immutable
class SellerFunnelConversionRatesDto {
  const SellerFunnelConversionRatesDto({
    required this.chatToOfferPct,
    required this.offerToDealPct,
    required this.viewToChatPct,
    required this.viewToSavePct,
  });

  factory SellerFunnelConversionRatesDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SellerFunnelConversionRatesDto(
      chatToOfferPct: (data['chatToOfferPct'] as num).toDouble(),
      offerToDealPct: (data['offerToDealPct'] as num).toDouble(),
      viewToChatPct: (data['viewToChatPct'] as num).toDouble(),
      viewToSavePct: (data['viewToSavePct'] as num).toDouble(),
    );
  }

  final double chatToOfferPct;
  final double offerToDealPct;
  final double viewToChatPct;
  final double viewToSavePct;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'chatToOfferPct': chatToOfferPct,
    'offerToDealPct': offerToDealPct,
    'viewToChatPct': viewToChatPct,
    'viewToSavePct': viewToSavePct,
  };

  SellerFunnelConversionRatesDto copyWith({
    double? chatToOfferPct,
    double? offerToDealPct,
    double? viewToChatPct,
    double? viewToSavePct,
  }) => SellerFunnelConversionRatesDto(
    chatToOfferPct: chatToOfferPct ?? this.chatToOfferPct,
    offerToDealPct: offerToDealPct ?? this.offerToDealPct,
    viewToChatPct: viewToChatPct ?? this.viewToChatPct,
    viewToSavePct: viewToSavePct ?? this.viewToSavePct,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SellerFunnelConversionRatesDto &&
          other.chatToOfferPct == chatToOfferPct &&
          other.offerToDealPct == offerToDealPct &&
          other.viewToChatPct == viewToChatPct &&
          other.viewToSavePct == viewToSavePct);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    chatToOfferPct,
    offerToDealPct,
    viewToChatPct,
    viewToSavePct,
  ]);

  @override
  String toString() => 'SellerFunnelConversionRatesDto(chatToOfferPct: $chatToOfferPct, offerToDealPct: $offerToDealPct, viewToChatPct: $viewToChatPct, viewToSavePct: $viewToSavePct)';
}

@immutable
class SellerFunnelDailyPointDto {
  const SellerFunnelDailyPointDto({
    required this.chats,
    required this.date,
    required this.deals,
    required this.offers,
    required this.saves,
    required this.views,
  });

  factory SellerFunnelDailyPointDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SellerFunnelDailyPointDto(
      chats: (data['chats'] as num).toInt(),
      date: data['date'] as String,
      deals: (data['deals'] as num).toInt(),
      offers: (data['offers'] as num).toInt(),
      saves: (data['saves'] as num).toInt(),
      views: (data['views'] as num).toInt(),
    );
  }

  final int chats;
  final String date;
  final int deals;
  final int offers;
  final int saves;
  final int views;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'chats': chats,
    'date': date,
    'deals': deals,
    'offers': offers,
    'saves': saves,
    'views': views,
  };

  SellerFunnelDailyPointDto copyWith({
    int? chats,
    String? date,
    int? deals,
    int? offers,
    int? saves,
    int? views,
  }) => SellerFunnelDailyPointDto(
    chats: chats ?? this.chats,
    date: date ?? this.date,
    deals: deals ?? this.deals,
    offers: offers ?? this.offers,
    saves: saves ?? this.saves,
    views: views ?? this.views,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SellerFunnelDailyPointDto &&
          other.chats == chats &&
          other.date == date &&
          other.deals == deals &&
          other.offers == offers &&
          other.saves == saves &&
          other.views == views);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    chats,
    date,
    deals,
    offers,
    saves,
    views,
  ]);

  @override
  String toString() => 'SellerFunnelDailyPointDto(chats: $chats, date: $date, deals: $deals, offers: $offers, saves: $saves, views: $views)';
}

@immutable
class SellerListingTelemetryDto {
  const SellerListingTelemetryDto({
    required this.chats,
    required this.pendingOffers,
    this.priceHint,
    required this.saves,
    required this.views,
  });

  factory SellerListingTelemetryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SellerListingTelemetryDto(
      chats: (data['chats'] as num).toInt(),
      pendingOffers: (data['pendingOffers'] as num).toInt(),
      priceHint: data['priceHint'] as String?,
      saves: (data['saves'] as num).toInt(),
      views: (data['views'] as num).toInt(),
    );
  }

  final int chats;
  final int pendingOffers;
  final String? priceHint;
  final int saves;
  final int views;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'chats': chats,
    'pendingOffers': pendingOffers,
    if (priceHint != null) 'priceHint': priceHint,
    'saves': saves,
    'views': views,
  };

  SellerListingTelemetryDto copyWith({
    int? chats,
    int? pendingOffers,
    Object? priceHint = _unset,
    int? saves,
    int? views,
  }) => SellerListingTelemetryDto(
    chats: chats ?? this.chats,
    pendingOffers: pendingOffers ?? this.pendingOffers,
    priceHint: identical(priceHint, _unset) ? this.priceHint : priceHint as String?,
    saves: saves ?? this.saves,
    views: views ?? this.views,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SellerListingTelemetryDto &&
          other.chats == chats &&
          other.pendingOffers == pendingOffers &&
          other.priceHint == priceHint &&
          other.saves == saves &&
          other.views == views);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    chats,
    pendingOffers,
    priceHint,
    saves,
    views,
  ]);

  @override
  String toString() => 'SellerListingTelemetryDto(chats: $chats, pendingOffers: $pendingOffers, priceHint: $priceHint, saves: $saves, views: $views)';
}

@immutable
class SellerPublicDto {
  const SellerPublicDto({
    required this.activeListingCount,
    this.avatarUrl,
    required this.displayName,
    required this.id,
    required this.isProSeller,
    this.lastActiveAt,
    required this.memberSince,
    this.ratingAvg,
    required this.ratingCount,
    this.responseTimeMinutes,
    required this.soldCount,
    required this.verifications,
  });

  factory SellerPublicDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SellerPublicDto(
      activeListingCount: (data['activeListingCount'] as num).toInt(),
      avatarUrl: data['avatarUrl'] as String?,
      displayName: data['displayName'] as String,
      id: data['id'] as String,
      isProSeller: data['isProSeller'] as bool,
      lastActiveAt: data['lastActiveAt'] as String?,
      memberSince: data['memberSince'] as String,
      ratingAvg: (data['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (data['ratingCount'] as num).toInt(),
      responseTimeMinutes: (data['responseTimeMinutes'] as num?)?.toInt(),
      soldCount: (data['soldCount'] as num).toInt(),
      verifications: _asJsonList(data['verifications']).map<VerificationType>((Object? item0) => VerificationType.fromJson(item0)).toList(growable: false),
    );
  }

  final int activeListingCount;
  final String? avatarUrl;
  final String displayName;
  final String id;
  final bool isProSeller;
  final String? lastActiveAt;
  final String memberSince;
  final double? ratingAvg;
  final int ratingCount;
  final int? responseTimeMinutes;
  final int soldCount;
  final List<VerificationType> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeListingCount': activeListingCount,
    'avatarUrl': avatarUrl,
    'displayName': displayName,
    'id': id,
    'isProSeller': isProSeller,
    'lastActiveAt': lastActiveAt,
    'memberSince': memberSince,
    'ratingAvg': ratingAvg,
    'ratingCount': ratingCount,
    'responseTimeMinutes': responseTimeMinutes,
    'soldCount': soldCount,
    'verifications': verifications.map<String>((VerificationType item0) => item0.toJson()).toList(growable: false),
  };

  SellerPublicDto copyWith({
    int? activeListingCount,
    Object? avatarUrl = _unset,
    String? displayName,
    String? id,
    bool? isProSeller,
    Object? lastActiveAt = _unset,
    String? memberSince,
    Object? ratingAvg = _unset,
    int? ratingCount,
    Object? responseTimeMinutes = _unset,
    int? soldCount,
    List<VerificationType>? verifications,
  }) => SellerPublicDto(
    activeListingCount: activeListingCount ?? this.activeListingCount,
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    displayName: displayName ?? this.displayName,
    id: id ?? this.id,
    isProSeller: isProSeller ?? this.isProSeller,
    lastActiveAt: identical(lastActiveAt, _unset) ? this.lastActiveAt : lastActiveAt as String?,
    memberSince: memberSince ?? this.memberSince,
    ratingAvg: identical(ratingAvg, _unset) ? this.ratingAvg : ratingAvg as double?,
    ratingCount: ratingCount ?? this.ratingCount,
    responseTimeMinutes: identical(responseTimeMinutes, _unset) ? this.responseTimeMinutes : responseTimeMinutes as int?,
    soldCount: soldCount ?? this.soldCount,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SellerPublicDto &&
          other.activeListingCount == activeListingCount &&
          other.avatarUrl == avatarUrl &&
          other.displayName == displayName &&
          other.id == id &&
          other.isProSeller == isProSeller &&
          other.lastActiveAt == lastActiveAt &&
          other.memberSince == memberSince &&
          other.ratingAvg == ratingAvg &&
          other.ratingCount == ratingCount &&
          other.responseTimeMinutes == responseTimeMinutes &&
          other.soldCount == soldCount &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeListingCount,
    avatarUrl,
    displayName,
    id,
    isProSeller,
    lastActiveAt,
    memberSince,
    ratingAvg,
    ratingCount,
    responseTimeMinutes,
    soldCount,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'SellerPublicDto(activeListingCount: $activeListingCount, avatarUrl: $avatarUrl, displayName: $displayName, id: $id, isProSeller: $isProSeller, lastActiveAt: $lastActiveAt, memberSince: $memberSince, ratingAvg: $ratingAvg, ratingCount: $ratingCount, responseTimeMinutes: $responseTimeMinutes, soldCount: $soldCount, verifications: $verifications)';
}

@immutable
class SellerStatsSummaryDto {
  const SellerStatsSummaryDto({
    required this.activeCount,
    this.avgResponseTimeMinutes,
    required this.draftCount,
    required this.quotaLimit,
    this.ratingAvg,
    required this.ratingCount,
    required this.soldCount,
    required this.totalChats,
    required this.totalSaves,
    required this.totalViews,
    required this.windowDays,
  });

  factory SellerStatsSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SellerStatsSummaryDto(
      activeCount: (data['activeCount'] as num).toInt(),
      avgResponseTimeMinutes: (data['avgResponseTimeMinutes'] as num?)?.toInt(),
      draftCount: (data['draftCount'] as num).toInt(),
      quotaLimit: (data['quotaLimit'] as num).toInt(),
      ratingAvg: (data['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (data['ratingCount'] as num).toInt(),
      soldCount: (data['soldCount'] as num).toInt(),
      totalChats: (data['totalChats'] as num).toInt(),
      totalSaves: (data['totalSaves'] as num).toInt(),
      totalViews: (data['totalViews'] as num).toInt(),
      windowDays: (data['windowDays'] as num).toInt(),
    );
  }

  final int activeCount;
  final int? avgResponseTimeMinutes;
  final int draftCount;
  final int quotaLimit;
  final double? ratingAvg;
  final int ratingCount;
  final int soldCount;
  final int totalChats;
  final int totalSaves;
  final int totalViews;
  final int windowDays;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeCount': activeCount,
    'avgResponseTimeMinutes': avgResponseTimeMinutes,
    'draftCount': draftCount,
    'quotaLimit': quotaLimit,
    'ratingAvg': ratingAvg,
    'ratingCount': ratingCount,
    'soldCount': soldCount,
    'totalChats': totalChats,
    'totalSaves': totalSaves,
    'totalViews': totalViews,
    'windowDays': windowDays,
  };

  SellerStatsSummaryDto copyWith({
    int? activeCount,
    Object? avgResponseTimeMinutes = _unset,
    int? draftCount,
    int? quotaLimit,
    Object? ratingAvg = _unset,
    int? ratingCount,
    int? soldCount,
    int? totalChats,
    int? totalSaves,
    int? totalViews,
    int? windowDays,
  }) => SellerStatsSummaryDto(
    activeCount: activeCount ?? this.activeCount,
    avgResponseTimeMinutes: identical(avgResponseTimeMinutes, _unset) ? this.avgResponseTimeMinutes : avgResponseTimeMinutes as int?,
    draftCount: draftCount ?? this.draftCount,
    quotaLimit: quotaLimit ?? this.quotaLimit,
    ratingAvg: identical(ratingAvg, _unset) ? this.ratingAvg : ratingAvg as double?,
    ratingCount: ratingCount ?? this.ratingCount,
    soldCount: soldCount ?? this.soldCount,
    totalChats: totalChats ?? this.totalChats,
    totalSaves: totalSaves ?? this.totalSaves,
    totalViews: totalViews ?? this.totalViews,
    windowDays: windowDays ?? this.windowDays,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SellerStatsSummaryDto &&
          other.activeCount == activeCount &&
          other.avgResponseTimeMinutes == avgResponseTimeMinutes &&
          other.draftCount == draftCount &&
          other.quotaLimit == quotaLimit &&
          other.ratingAvg == ratingAvg &&
          other.ratingCount == ratingCount &&
          other.soldCount == soldCount &&
          other.totalChats == totalChats &&
          other.totalSaves == totalSaves &&
          other.totalViews == totalViews &&
          other.windowDays == windowDays);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeCount,
    avgResponseTimeMinutes,
    draftCount,
    quotaLimit,
    ratingAvg,
    ratingCount,
    soldCount,
    totalChats,
    totalSaves,
    totalViews,
    windowDays,
  ]);

  @override
  String toString() => 'SellerStatsSummaryDto(activeCount: $activeCount, avgResponseTimeMinutes: $avgResponseTimeMinutes, draftCount: $draftCount, quotaLimit: $quotaLimit, ratingAvg: $ratingAvg, ratingCount: $ratingCount, soldCount: $soldCount, totalChats: $totalChats, totalSaves: $totalSaves, totalViews: $totalViews, windowDays: $windowDays)';
}

@immutable
class SendMessageBody {
  const SendMessageBody({
    this.body,
    this.clientTempId,
    this.mediaId,
    this.type = SendMessageKind.text,
  });

  factory SendMessageBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SendMessageBody(
      body: data['body'] as String?,
      clientTempId: data['clientTempId'] as String?,
      mediaId: data['mediaId'] as String?,
      type: data['type'] == null ? SendMessageKind.text : SendMessageKind.fromJson(data['type']),
    );
  }

  final String? body;
  final String? clientTempId;
  final String? mediaId;
  final SendMessageKind type;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (body != null) 'body': body,
    if (clientTempId != null) 'clientTempId': clientTempId,
    if (mediaId != null) 'mediaId': mediaId,
    'type': type.toJson(),
  };

  SendMessageBody copyWith({
    Object? body = _unset,
    Object? clientTempId = _unset,
    Object? mediaId = _unset,
    SendMessageKind? type,
  }) => SendMessageBody(
    body: identical(body, _unset) ? this.body : body as String?,
    clientTempId: identical(clientTempId, _unset) ? this.clientTempId : clientTempId as String?,
    mediaId: identical(mediaId, _unset) ? this.mediaId : mediaId as String?,
    type: type ?? this.type,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SendMessageBody &&
          other.body == body &&
          other.clientTempId == clientTempId &&
          other.mediaId == mediaId &&
          other.type == type);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    body,
    clientTempId,
    mediaId,
    type,
  ]);

  @override
  String toString() => 'SendMessageBody(body: $body, clientTempId: $clientTempId, mediaId: $mediaId, type: $type)';
}

@immutable
class SimilarListingsResponse {
  const SimilarListingsResponse({
    required this.cheaperNearby,
    required this.similar,
  });

  factory SimilarListingsResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SimilarListingsResponse(
      cheaperNearby: _asJsonList(data['cheaperNearby']).map<ListingCardDto>((Object? item0) => ListingCardDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      similar: _asJsonList(data['similar']).map<ListingCardDto>((Object? item0) => ListingCardDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final List<ListingCardDto> cheaperNearby;
  final List<ListingCardDto> similar;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'cheaperNearby': cheaperNearby.map<Map<String, dynamic>>((ListingCardDto item0) => item0.toJson()).toList(growable: false),
    'similar': similar.map<Map<String, dynamic>>((ListingCardDto item0) => item0.toJson()).toList(growable: false),
  };

  SimilarListingsResponse copyWith({
    List<ListingCardDto>? cheaperNearby,
    List<ListingCardDto>? similar,
  }) => SimilarListingsResponse(
    cheaperNearby: cheaperNearby ?? this.cheaperNearby,
    similar: similar ?? this.similar,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SimilarListingsResponse &&
          _deepEquals.equals(other.cheaperNearby, cheaperNearby) &&
          _deepEquals.equals(other.similar, similar));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(cheaperNearby),
    _deepEquals.hash(similar),
  ]);

  @override
  String toString() => 'SimilarListingsResponse(cheaperNearby: $cheaperNearby, similar: $similar)';
}

@immutable
class SuspendUserBody {
  const SuspendUserBody({
    required this.action,
    this.durationDays,
    required this.reason,
    this.reasonCode,
  });

  factory SuspendUserBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SuspendUserBody(
      action: UserModerationAction.fromJson(data['action']),
      durationDays: (data['durationDays'] as num?)?.toInt(),
      reason: data['reason'] as String,
      reasonCode: data['reasonCode'] as String?,
    );
  }

  final UserModerationAction action;
  final int? durationDays;
  final String reason;
  final String? reasonCode;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'action': action.toJson(),
    if (durationDays != null) 'durationDays': durationDays,
    'reason': reason,
    if (reasonCode != null) 'reasonCode': reasonCode,
  };

  SuspendUserBody copyWith({
    UserModerationAction? action,
    Object? durationDays = _unset,
    String? reason,
    Object? reasonCode = _unset,
  }) => SuspendUserBody(
    action: action ?? this.action,
    durationDays: identical(durationDays, _unset) ? this.durationDays : durationDays as int?,
    reason: reason ?? this.reason,
    reasonCode: identical(reasonCode, _unset) ? this.reasonCode : reasonCode as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SuspendUserBody &&
          other.action == action &&
          other.durationDays == durationDays &&
          other.reason == reason &&
          other.reasonCode == reasonCode);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    action,
    durationDays,
    reason,
    reasonCode,
  ]);

  @override
  String toString() => 'SuspendUserBody(action: $action, durationDays: $durationDays, reason: $reason, reasonCode: $reasonCode)';
}

@immutable
class SuspendUserResponse {
  const SuspendUserResponse({
    required this.moderationActionId,
    required this.status,
    this.suspendedUntil,
    required this.userId,
  });

  factory SuspendUserResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return SuspendUserResponse(
      moderationActionId: data['moderationActionId'] as String,
      status: UserStatus.fromJson(data['status']),
      suspendedUntil: data['suspendedUntil'] as String?,
      userId: data['userId'] as String,
    );
  }

  final String moderationActionId;
  final UserStatus status;
  final String? suspendedUntil;
  final String userId;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'moderationActionId': moderationActionId,
    'status': status.toJson(),
    if (suspendedUntil != null) 'suspendedUntil': suspendedUntil,
    'userId': userId,
  };

  SuspendUserResponse copyWith({
    String? moderationActionId,
    UserStatus? status,
    Object? suspendedUntil = _unset,
    String? userId,
  }) => SuspendUserResponse(
    moderationActionId: moderationActionId ?? this.moderationActionId,
    status: status ?? this.status,
    suspendedUntil: identical(suspendedUntil, _unset) ? this.suspendedUntil : suspendedUntil as String?,
    userId: userId ?? this.userId,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is SuspendUserResponse &&
          other.moderationActionId == moderationActionId &&
          other.status == status &&
          other.suspendedUntil == suspendedUntil &&
          other.userId == userId);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    moderationActionId,
    status,
    suspendedUntil,
    userId,
  ]);

  @override
  String toString() => 'SuspendUserResponse(moderationActionId: $moderationActionId, status: $status, suspendedUntil: $suspendedUntil, userId: $userId)';
}

@immutable
class UnreadCountDto {
  const UnreadCountDto({
    required this.pendingAgentActions,
    required this.unreadMessages,
    required this.unreadNotifications,
  });

  factory UnreadCountDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UnreadCountDto(
      pendingAgentActions: (data['pendingAgentActions'] as num).toInt(),
      unreadMessages: (data['unreadMessages'] as num).toInt(),
      unreadNotifications: (data['unreadNotifications'] as num).toInt(),
    );
  }

  final int pendingAgentActions;
  final int unreadMessages;
  final int unreadNotifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'pendingAgentActions': pendingAgentActions,
    'unreadMessages': unreadMessages,
    'unreadNotifications': unreadNotifications,
  };

  UnreadCountDto copyWith({
    int? pendingAgentActions,
    int? unreadMessages,
    int? unreadNotifications,
  }) => UnreadCountDto(
    pendingAgentActions: pendingAgentActions ?? this.pendingAgentActions,
    unreadMessages: unreadMessages ?? this.unreadMessages,
    unreadNotifications: unreadNotifications ?? this.unreadNotifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UnreadCountDto &&
          other.pendingAgentActions == pendingAgentActions &&
          other.unreadMessages == unreadMessages &&
          other.unreadNotifications == unreadNotifications);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    pendingAgentActions,
    unreadMessages,
    unreadNotifications,
  ]);

  @override
  String toString() => 'UnreadCountDto(pendingAgentActions: $pendingAgentActions, unreadMessages: $unreadMessages, unreadNotifications: $unreadNotifications)';
}

@immutable
class UpdateAdminLocalityBody {
  const UpdateAdminLocalityBody({
    this.aliases,
    this.boundary,
    this.center,
    this.defaultRadiusKm,
    this.defaultRadiusM,
    this.enabledForSelling,
    this.isServiceActive,
    this.launchPhase,
    this.names,
  });

  factory UpdateAdminLocalityBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpdateAdminLocalityBody(
      aliases: data['aliases'] == null ? null : _asJsonList(data['aliases']).map<String>((Object? item0) => item0 as String).toList(growable: false),
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      center: data['center'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['center'])),
      defaultRadiusKm: (data['defaultRadiusKm'] as num?)?.toDouble(),
      defaultRadiusM: (data['defaultRadiusM'] as num?)?.toInt(),
      enabledForSelling: data['enabledForSelling'] as bool?,
      isServiceActive: data['isServiceActive'] as bool?,
      launchPhase: (data['launchPhase'] as num?)?.toInt(),
      names: data['names'] == null ? null : LocalizedText.fromJson(_asJsonMap(data['names'])),
    );
  }

  final List<String>? aliases;
  final GeoPolygon? boundary;
  final GeoPoint? center;
  final double? defaultRadiusKm;
  final int? defaultRadiusM;
  final bool? enabledForSelling;
  final bool? isServiceActive;
  final int? launchPhase;
  final LocalizedText? names;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (aliases != null) 'aliases': aliases,
    if (boundary != null) 'boundary': boundary!.toJson(),
    if (center != null) 'center': center!.toJson(),
    if (defaultRadiusKm != null) 'defaultRadiusKm': defaultRadiusKm,
    if (defaultRadiusM != null) 'defaultRadiusM': defaultRadiusM,
    if (enabledForSelling != null) 'enabledForSelling': enabledForSelling,
    if (isServiceActive != null) 'isServiceActive': isServiceActive,
    if (launchPhase != null) 'launchPhase': launchPhase,
    if (names != null) 'names': names!.toJson(),
  };

  UpdateAdminLocalityBody copyWith({
    Object? aliases = _unset,
    Object? boundary = _unset,
    Object? center = _unset,
    Object? defaultRadiusKm = _unset,
    Object? defaultRadiusM = _unset,
    Object? enabledForSelling = _unset,
    Object? isServiceActive = _unset,
    Object? launchPhase = _unset,
    Object? names = _unset,
  }) => UpdateAdminLocalityBody(
    aliases: identical(aliases, _unset) ? this.aliases : aliases as List<String>?,
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    center: identical(center, _unset) ? this.center : center as GeoPoint?,
    defaultRadiusKm: identical(defaultRadiusKm, _unset) ? this.defaultRadiusKm : defaultRadiusKm as double?,
    defaultRadiusM: identical(defaultRadiusM, _unset) ? this.defaultRadiusM : defaultRadiusM as int?,
    enabledForSelling: identical(enabledForSelling, _unset) ? this.enabledForSelling : enabledForSelling as bool?,
    isServiceActive: identical(isServiceActive, _unset) ? this.isServiceActive : isServiceActive as bool?,
    launchPhase: identical(launchPhase, _unset) ? this.launchPhase : launchPhase as int?,
    names: identical(names, _unset) ? this.names : names as LocalizedText?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpdateAdminLocalityBody &&
          _deepEquals.equals(other.aliases, aliases) &&
          other.boundary == boundary &&
          other.center == center &&
          other.defaultRadiusKm == defaultRadiusKm &&
          other.defaultRadiusM == defaultRadiusM &&
          other.enabledForSelling == enabledForSelling &&
          other.isServiceActive == isServiceActive &&
          other.launchPhase == launchPhase &&
          other.names == names);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(aliases),
    boundary,
    center,
    defaultRadiusKm,
    defaultRadiusM,
    enabledForSelling,
    isServiceActive,
    launchPhase,
    names,
  ]);

  @override
  String toString() => 'UpdateAdminLocalityBody(aliases: $aliases, boundary: $boundary, center: $center, defaultRadiusKm: $defaultRadiusKm, defaultRadiusM: $defaultRadiusM, enabledForSelling: $enabledForSelling, isServiceActive: $isServiceActive, launchPhase: $launchPhase, names: $names)';
}

@immutable
class UpdateDealReviewRequest {
  const UpdateDealReviewRequest({
    this.comment,
    this.rating,
    this.tags,
  });

  factory UpdateDealReviewRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpdateDealReviewRequest(
      comment: data['comment'] as String?,
      rating: (data['rating'] as num?)?.toInt(),
      tags: data['tags'] == null ? null : _asJsonList(data['tags']).map<DealReviewTag>((Object? item0) => DealReviewTag.fromJson(item0)).toList(growable: false),
    );
  }

  final String? comment;
  final int? rating;
  final List<DealReviewTag>? tags;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (comment != null) 'comment': comment,
    if (rating != null) 'rating': rating,
    if (tags != null) 'tags': tags!.map<String>((DealReviewTag item0) => item0.toJson()).toList(growable: false),
  };

  UpdateDealReviewRequest copyWith({
    Object? comment = _unset,
    Object? rating = _unset,
    Object? tags = _unset,
  }) => UpdateDealReviewRequest(
    comment: identical(comment, _unset) ? this.comment : comment as String?,
    rating: identical(rating, _unset) ? this.rating : rating as int?,
    tags: identical(tags, _unset) ? this.tags : tags as List<DealReviewTag>?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpdateDealReviewRequest &&
          other.comment == comment &&
          other.rating == rating &&
          _deepEquals.equals(other.tags, tags));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    comment,
    rating,
    _deepEquals.hash(tags),
  ]);

  @override
  String toString() => 'UpdateDealReviewRequest(comment: $comment, rating: $rating, tags: $tags)';
}

@immutable
class UpdateListingBody {
  const UpdateListingBody({
    this.attributes,
    this.boundary,
    this.categoryKey,
    this.condition,
    this.description,
    this.expectedVersion,
    this.listingType,
    this.localityId,
    this.location,
    this.locationPrecision,
    this.negotiable,
    this.openToExchange,
    this.priceInr,
    this.title,
  });

  factory UpdateListingBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpdateListingBody(
      attributes: data['attributes'] == null ? null : _asJsonMap(data['attributes']),
      boundary: data['boundary'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['boundary'])),
      categoryKey: data['categoryKey'] as String?,
      condition: data['condition'] == null ? null : ItemCondition.fromJson(data['condition']),
      description: data['description'] as String?,
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      listingType: data['listingType'] == null ? null : ListingType.fromJson(data['listingType']),
      localityId: data['localityId'] as String?,
      location: data['location'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['location'])),
      locationPrecision: data['locationPrecision'] == null ? null : LocationPrecision.fromJson(data['locationPrecision']),
      negotiable: data['negotiable'] as bool?,
      openToExchange: data['openToExchange'] as bool?,
      priceInr: (data['priceInr'] as num?)?.toInt(),
      title: data['title'] as String?,
    );
  }

  final Map<String, dynamic>? attributes;
  final GeoPolygon? boundary;
  final String? categoryKey;
  final ItemCondition? condition;
  final String? description;
  final int? expectedVersion;
  final ListingType? listingType;
  final String? localityId;
  final GeoPoint? location;
  final LocationPrecision? locationPrecision;
  final bool? negotiable;
  final bool? openToExchange;
  final int? priceInr;
  final String? title;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (attributes != null) 'attributes': attributes,
    if (boundary != null) 'boundary': boundary!.toJson(),
    if (categoryKey != null) 'categoryKey': categoryKey,
    if (condition != null) 'condition': condition!.toJson(),
    if (description != null) 'description': description,
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (listingType != null) 'listingType': listingType!.toJson(),
    if (localityId != null) 'localityId': localityId,
    if (location != null) 'location': location!.toJson(),
    if (locationPrecision != null) 'locationPrecision': locationPrecision!.toJson(),
    if (negotiable != null) 'negotiable': negotiable,
    if (openToExchange != null) 'openToExchange': openToExchange,
    if (priceInr != null) 'priceInr': priceInr,
    if (title != null) 'title': title,
  };

  UpdateListingBody copyWith({
    Object? attributes = _unset,
    Object? boundary = _unset,
    Object? categoryKey = _unset,
    Object? condition = _unset,
    Object? description = _unset,
    Object? expectedVersion = _unset,
    Object? listingType = _unset,
    Object? localityId = _unset,
    Object? location = _unset,
    Object? locationPrecision = _unset,
    Object? negotiable = _unset,
    Object? openToExchange = _unset,
    Object? priceInr = _unset,
    Object? title = _unset,
  }) => UpdateListingBody(
    attributes: identical(attributes, _unset) ? this.attributes : attributes as Map<String, dynamic>?,
    boundary: identical(boundary, _unset) ? this.boundary : boundary as GeoPolygon?,
    categoryKey: identical(categoryKey, _unset) ? this.categoryKey : categoryKey as String?,
    condition: identical(condition, _unset) ? this.condition : condition as ItemCondition?,
    description: identical(description, _unset) ? this.description : description as String?,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    listingType: identical(listingType, _unset) ? this.listingType : listingType as ListingType?,
    localityId: identical(localityId, _unset) ? this.localityId : localityId as String?,
    location: identical(location, _unset) ? this.location : location as GeoPoint?,
    locationPrecision: identical(locationPrecision, _unset) ? this.locationPrecision : locationPrecision as LocationPrecision?,
    negotiable: identical(negotiable, _unset) ? this.negotiable : negotiable as bool?,
    openToExchange: identical(openToExchange, _unset) ? this.openToExchange : openToExchange as bool?,
    priceInr: identical(priceInr, _unset) ? this.priceInr : priceInr as int?,
    title: identical(title, _unset) ? this.title : title as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpdateListingBody &&
          _deepEquals.equals(other.attributes, attributes) &&
          other.boundary == boundary &&
          other.categoryKey == categoryKey &&
          other.condition == condition &&
          other.description == description &&
          other.expectedVersion == expectedVersion &&
          other.listingType == listingType &&
          other.localityId == localityId &&
          other.location == location &&
          other.locationPrecision == locationPrecision &&
          other.negotiable == negotiable &&
          other.openToExchange == openToExchange &&
          other.priceInr == priceInr &&
          other.title == title);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(attributes),
    boundary,
    categoryKey,
    condition,
    description,
    expectedVersion,
    listingType,
    localityId,
    location,
    locationPrecision,
    negotiable,
    openToExchange,
    priceInr,
    title,
  ]);

  @override
  String toString() => 'UpdateListingBody(attributes: $attributes, boundary: $boundary, categoryKey: $categoryKey, condition: $condition, description: $description, expectedVersion: $expectedVersion, listingType: $listingType, localityId: $localityId, location: $location, locationPrecision: $locationPrecision, negotiable: $negotiable, openToExchange: $openToExchange, priceInr: $priceInr, title: $title)';
}

@immutable
class UpdateMeBody {
  const UpdateMeBody({
    this.avatarMediaId,
    this.displayName,
    this.language,
    this.preferences,
  });

  factory UpdateMeBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpdateMeBody(
      avatarMediaId: data['avatarMediaId'] as String?,
      displayName: data['displayName'] as String?,
      language: data['language'] == null ? null : Language.fromJson(data['language']),
      preferences: data['preferences'] == null ? null : UpdateMePreferences.fromJson(_asJsonMap(data['preferences'])),
    );
  }

  final String? avatarMediaId;
  final String? displayName;
  final Language? language;
  final UpdateMePreferences? preferences;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (avatarMediaId != null) 'avatarMediaId': avatarMediaId,
    if (displayName != null) 'displayName': displayName,
    if (language != null) 'language': language!.toJson(),
    if (preferences != null) 'preferences': preferences!.toJson(),
  };

  UpdateMeBody copyWith({
    Object? avatarMediaId = _unset,
    Object? displayName = _unset,
    Object? language = _unset,
    Object? preferences = _unset,
  }) => UpdateMeBody(
    avatarMediaId: identical(avatarMediaId, _unset) ? this.avatarMediaId : avatarMediaId as String?,
    displayName: identical(displayName, _unset) ? this.displayName : displayName as String?,
    language: identical(language, _unset) ? this.language : language as Language?,
    preferences: identical(preferences, _unset) ? this.preferences : preferences as UpdateMePreferences?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpdateMeBody &&
          other.avatarMediaId == avatarMediaId &&
          other.displayName == displayName &&
          other.language == language &&
          other.preferences == preferences);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarMediaId,
    displayName,
    language,
    preferences,
  ]);

  @override
  String toString() => 'UpdateMeBody(avatarMediaId: $avatarMediaId, displayName: $displayName, language: $language, preferences: $preferences)';
}

@immutable
class UpdateMePreferences {
  const UpdateMePreferences({
    this.defaultLocationPrecision,
    this.defaultRadiusKm,
    this.lowDataMode,
    this.notifications,
    this.preferredMode,
    this.quietHours,
    this.showPhoneOnApproved,
  });

  factory UpdateMePreferences.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpdateMePreferences(
      defaultLocationPrecision: data['defaultLocationPrecision'] == null ? null : LocationPrecision.fromJson(data['defaultLocationPrecision']),
      defaultRadiusKm: (data['defaultRadiusKm'] as num?)?.toInt(),
      lowDataMode: data['lowDataMode'] as bool?,
      notifications: data['notifications'] == null ? null : _asJsonMap(data['notifications']).map<String, bool>((String k0, Object? v0) => MapEntry<String, bool>(k0, v0 as bool)),
      preferredMode: data['preferredMode'] == null ? null : ModeKey.fromJson(data['preferredMode']),
      quietHours: data['quietHours'] == null ? null : QuietHoursConfig.fromJson(_asJsonMap(data['quietHours'])),
      showPhoneOnApproved: data['showPhoneOnApproved'] as bool?,
    );
  }

  final LocationPrecision? defaultLocationPrecision;
  final int? defaultRadiusKm;
  final bool? lowDataMode;
  final Map<String, bool>? notifications;
  final ModeKey? preferredMode;
  final QuietHoursConfig? quietHours;
  final bool? showPhoneOnApproved;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (defaultLocationPrecision != null) 'defaultLocationPrecision': defaultLocationPrecision!.toJson(),
    if (defaultRadiusKm != null) 'defaultRadiusKm': defaultRadiusKm,
    if (lowDataMode != null) 'lowDataMode': lowDataMode,
    if (notifications != null) 'notifications': notifications,
    if (preferredMode != null) 'preferredMode': preferredMode!.toJson(),
    if (quietHours != null) 'quietHours': quietHours!.toJson(),
    if (showPhoneOnApproved != null) 'showPhoneOnApproved': showPhoneOnApproved,
  };

  UpdateMePreferences copyWith({
    Object? defaultLocationPrecision = _unset,
    Object? defaultRadiusKm = _unset,
    Object? lowDataMode = _unset,
    Object? notifications = _unset,
    Object? preferredMode = _unset,
    Object? quietHours = _unset,
    Object? showPhoneOnApproved = _unset,
  }) => UpdateMePreferences(
    defaultLocationPrecision: identical(defaultLocationPrecision, _unset) ? this.defaultLocationPrecision : defaultLocationPrecision as LocationPrecision?,
    defaultRadiusKm: identical(defaultRadiusKm, _unset) ? this.defaultRadiusKm : defaultRadiusKm as int?,
    lowDataMode: identical(lowDataMode, _unset) ? this.lowDataMode : lowDataMode as bool?,
    notifications: identical(notifications, _unset) ? this.notifications : notifications as Map<String, bool>?,
    preferredMode: identical(preferredMode, _unset) ? this.preferredMode : preferredMode as ModeKey?,
    quietHours: identical(quietHours, _unset) ? this.quietHours : quietHours as QuietHoursConfig?,
    showPhoneOnApproved: identical(showPhoneOnApproved, _unset) ? this.showPhoneOnApproved : showPhoneOnApproved as bool?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpdateMePreferences &&
          other.defaultLocationPrecision == defaultLocationPrecision &&
          other.defaultRadiusKm == defaultRadiusKm &&
          other.lowDataMode == lowDataMode &&
          _deepEquals.equals(other.notifications, notifications) &&
          other.preferredMode == preferredMode &&
          other.quietHours == quietHours &&
          other.showPhoneOnApproved == showPhoneOnApproved);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    defaultLocationPrecision,
    defaultRadiusKm,
    lowDataMode,
    _deepEquals.hash(notifications),
    preferredMode,
    quietHours,
    showPhoneOnApproved,
  ]);

  @override
  String toString() => 'UpdateMePreferences(defaultLocationPrecision: $defaultLocationPrecision, defaultRadiusKm: $defaultRadiusKm, lowDataMode: $lowDataMode, notifications: $notifications, preferredMode: $preferredMode, quietHours: $quietHours, showPhoneOnApproved: $showPhoneOnApproved)';
}

@immutable
class UpdateSavedSearchBody {
  const UpdateSavedSearchBody({
    this.alertFrequency,
    this.categoryKey,
    this.center,
    this.expectedVersion,
    this.filtersJson,
    this.isPaused,
    this.name,
    this.polygon,
    this.queryText,
    this.radiusKm,
  });

  factory UpdateSavedSearchBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpdateSavedSearchBody(
      alertFrequency: data['alertFrequency'] == null ? null : AlertFrequency.fromJson(data['alertFrequency']),
      categoryKey: data['categoryKey'] as String?,
      center: data['center'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['center'])),
      expectedVersion: (data['expectedVersion'] as num?)?.toInt(),
      filtersJson: data['filtersJson'] == null ? null : _asJsonMap(data['filtersJson']),
      isPaused: data['isPaused'] as bool?,
      name: data['name'] as String?,
      polygon: data['polygon'] == null ? null : GeoPolygon.fromJson(_asJsonMap(data['polygon'])),
      queryText: data['queryText'] as String?,
      radiusKm: (data['radiusKm'] as num?)?.toDouble(),
    );
  }

  final AlertFrequency? alertFrequency;
  final String? categoryKey;
  final GeoPoint? center;
  final int? expectedVersion;
  final Map<String, dynamic>? filtersJson;
  final bool? isPaused;
  final String? name;
  final GeoPolygon? polygon;
  final String? queryText;
  final double? radiusKm;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (alertFrequency != null) 'alertFrequency': alertFrequency!.toJson(),
    if (categoryKey != null) 'categoryKey': categoryKey,
    if (center != null) 'center': center!.toJson(),
    if (expectedVersion != null) 'expectedVersion': expectedVersion,
    if (filtersJson != null) 'filtersJson': filtersJson,
    if (isPaused != null) 'isPaused': isPaused,
    if (name != null) 'name': name,
    if (polygon != null) 'polygon': polygon!.toJson(),
    if (queryText != null) 'queryText': queryText,
    if (radiusKm != null) 'radiusKm': radiusKm,
  };

  UpdateSavedSearchBody copyWith({
    Object? alertFrequency = _unset,
    Object? categoryKey = _unset,
    Object? center = _unset,
    Object? expectedVersion = _unset,
    Object? filtersJson = _unset,
    Object? isPaused = _unset,
    Object? name = _unset,
    Object? polygon = _unset,
    Object? queryText = _unset,
    Object? radiusKm = _unset,
  }) => UpdateSavedSearchBody(
    alertFrequency: identical(alertFrequency, _unset) ? this.alertFrequency : alertFrequency as AlertFrequency?,
    categoryKey: identical(categoryKey, _unset) ? this.categoryKey : categoryKey as String?,
    center: identical(center, _unset) ? this.center : center as GeoPoint?,
    expectedVersion: identical(expectedVersion, _unset) ? this.expectedVersion : expectedVersion as int?,
    filtersJson: identical(filtersJson, _unset) ? this.filtersJson : filtersJson as Map<String, dynamic>?,
    isPaused: identical(isPaused, _unset) ? this.isPaused : isPaused as bool?,
    name: identical(name, _unset) ? this.name : name as String?,
    polygon: identical(polygon, _unset) ? this.polygon : polygon as GeoPolygon?,
    queryText: identical(queryText, _unset) ? this.queryText : queryText as String?,
    radiusKm: identical(radiusKm, _unset) ? this.radiusKm : radiusKm as double?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpdateSavedSearchBody &&
          other.alertFrequency == alertFrequency &&
          other.categoryKey == categoryKey &&
          other.center == center &&
          other.expectedVersion == expectedVersion &&
          _deepEquals.equals(other.filtersJson, filtersJson) &&
          other.isPaused == isPaused &&
          other.name == name &&
          other.polygon == polygon &&
          other.queryText == queryText &&
          other.radiusKm == radiusKm);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    alertFrequency,
    categoryKey,
    center,
    expectedVersion,
    _deepEquals.hash(filtersJson),
    isPaused,
    name,
    polygon,
    queryText,
    radiusKm,
  ]);

  @override
  String toString() => 'UpdateSavedSearchBody(alertFrequency: $alertFrequency, categoryKey: $categoryKey, center: $center, expectedVersion: $expectedVersion, filtersJson: $filtersJson, isPaused: $isPaused, name: $name, polygon: $polygon, queryText: $queryText, radiusKm: $radiusKm)';
}

@immutable
class UpsertMcpClientPolicyRequest {
  const UpsertMcpClientPolicyRequest({
    required this.defaultRule,
    this.kindOverrides,
  });

  factory UpsertMcpClientPolicyRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UpsertMcpClientPolicyRequest(
      defaultRule: McpClientApprovalRule.fromJson(data['defaultRule']),
      kindOverrides: data['kindOverrides'] == null ? null : McpClientPolicyDtoKindOverrides.fromJson(_asJsonMap(data['kindOverrides'])),
    );
  }

  final McpClientApprovalRule defaultRule;
  final McpClientPolicyDtoKindOverrides? kindOverrides;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'defaultRule': defaultRule.toJson(),
    if (kindOverrides != null) 'kindOverrides': kindOverrides!.toJson(),
  };

  UpsertMcpClientPolicyRequest copyWith({
    McpClientApprovalRule? defaultRule,
    Object? kindOverrides = _unset,
  }) => UpsertMcpClientPolicyRequest(
    defaultRule: defaultRule ?? this.defaultRule,
    kindOverrides: identical(kindOverrides, _unset) ? this.kindOverrides : kindOverrides as McpClientPolicyDtoKindOverrides?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UpsertMcpClientPolicyRequest &&
          other.defaultRule == defaultRule &&
          other.kindOverrides == kindOverrides);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    defaultRule,
    kindOverrides,
  ]);

  @override
  String toString() => 'UpsertMcpClientPolicyRequest(defaultRule: $defaultRule, kindOverrides: $kindOverrides)';
}

@immutable
class UserDeviceDto {
  const UserDeviceDto({
    this.appVersion,
    required this.deviceId,
    required this.id,
    this.locale,
    required this.platform,
    required this.registeredAt,
  });

  factory UserDeviceDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserDeviceDto(
      appVersion: data['appVersion'] as String?,
      deviceId: data['deviceId'] as String,
      id: data['id'] as String,
      locale: data['locale'] == null ? null : Language.fromJson(data['locale']),
      platform: DevicePlatform.fromJson(data['platform']),
      registeredAt: data['registeredAt'] as String,
    );
  }

  final String? appVersion;
  final String deviceId;
  final String id;
  final Language? locale;
  final DevicePlatform platform;
  final String registeredAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (appVersion != null) 'appVersion': appVersion,
    'deviceId': deviceId,
    'id': id,
    if (locale != null) 'locale': locale!.toJson(),
    'platform': platform.toJson(),
    'registeredAt': registeredAt,
  };

  UserDeviceDto copyWith({
    Object? appVersion = _unset,
    String? deviceId,
    String? id,
    Object? locale = _unset,
    DevicePlatform? platform,
    String? registeredAt,
  }) => UserDeviceDto(
    appVersion: identical(appVersion, _unset) ? this.appVersion : appVersion as String?,
    deviceId: deviceId ?? this.deviceId,
    id: id ?? this.id,
    locale: identical(locale, _unset) ? this.locale : locale as Language?,
    platform: platform ?? this.platform,
    registeredAt: registeredAt ?? this.registeredAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserDeviceDto &&
          other.appVersion == appVersion &&
          other.deviceId == deviceId &&
          other.id == id &&
          other.locale == locale &&
          other.platform == platform &&
          other.registeredAt == registeredAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    appVersion,
    deviceId,
    id,
    locale,
    platform,
    registeredAt,
  ]);

  @override
  String toString() => 'UserDeviceDto(appVersion: $appVersion, deviceId: $deviceId, id: $id, locale: $locale, platform: $platform, registeredAt: $registeredAt)';
}

@immutable
class UserMeDto {
  const UserMeDto({
    this.avatarUrl,
    required this.createdAt,
    required this.displayName,
    this.email,
    required this.id,
    required this.isProSeller,
    required this.language,
    this.phoneMasked,
    required this.preferences,
    this.quotaTier,
    required this.quotas,
    required this.role,
    required this.status,
    required this.verifications,
  });

  factory UserMeDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserMeDto(
      avatarUrl: data['avatarUrl'] as String?,
      createdAt: data['createdAt'] as String,
      displayName: data['displayName'] as String,
      email: data['email'] as String?,
      id: data['id'] as String,
      isProSeller: data['isProSeller'] as bool,
      language: Language.fromJson(data['language']),
      phoneMasked: data['phoneMasked'] as String?,
      preferences: UserPreferencesDto.fromJson(_asJsonMap(data['preferences'])),
      quotaTier: data['quotaTier'] == null ? null : QuotaTier.fromJson(data['quotaTier']),
      quotas: UserQuotasDto.fromJson(_asJsonMap(data['quotas'])),
      role: UserRole.fromJson(data['role']),
      status: UserStatus.fromJson(data['status']),
      verifications: _asJsonList(data['verifications']).map<UserVerificationRecordDto>((Object? item0) => UserVerificationRecordDto.fromJson(_asJsonMap(item0))).toList(growable: false),
    );
  }

  final String? avatarUrl;
  final String createdAt;
  final String displayName;
  final String? email;
  final String id;
  final bool isProSeller;
  final Language language;
  final String? phoneMasked;
  final UserPreferencesDto preferences;
  final QuotaTier? quotaTier;
  final UserQuotasDto quotas;
  final UserRole role;
  final UserStatus status;
  final List<UserVerificationRecordDto> verifications;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'avatarUrl': avatarUrl,
    'createdAt': createdAt,
    'displayName': displayName,
    'email': email,
    'id': id,
    'isProSeller': isProSeller,
    'language': language.toJson(),
    'phoneMasked': phoneMasked,
    'preferences': preferences.toJson(),
    if (quotaTier != null) 'quotaTier': quotaTier!.toJson(),
    'quotas': quotas.toJson(),
    'role': role.toJson(),
    'status': status.toJson(),
    'verifications': verifications.map<Map<String, dynamic>>((UserVerificationRecordDto item0) => item0.toJson()).toList(growable: false),
  };

  UserMeDto copyWith({
    Object? avatarUrl = _unset,
    String? createdAt,
    String? displayName,
    Object? email = _unset,
    String? id,
    bool? isProSeller,
    Language? language,
    Object? phoneMasked = _unset,
    UserPreferencesDto? preferences,
    Object? quotaTier = _unset,
    UserQuotasDto? quotas,
    UserRole? role,
    UserStatus? status,
    List<UserVerificationRecordDto>? verifications,
  }) => UserMeDto(
    avatarUrl: identical(avatarUrl, _unset) ? this.avatarUrl : avatarUrl as String?,
    createdAt: createdAt ?? this.createdAt,
    displayName: displayName ?? this.displayName,
    email: identical(email, _unset) ? this.email : email as String?,
    id: id ?? this.id,
    isProSeller: isProSeller ?? this.isProSeller,
    language: language ?? this.language,
    phoneMasked: identical(phoneMasked, _unset) ? this.phoneMasked : phoneMasked as String?,
    preferences: preferences ?? this.preferences,
    quotaTier: identical(quotaTier, _unset) ? this.quotaTier : quotaTier as QuotaTier?,
    quotas: quotas ?? this.quotas,
    role: role ?? this.role,
    status: status ?? this.status,
    verifications: verifications ?? this.verifications,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserMeDto &&
          other.avatarUrl == avatarUrl &&
          other.createdAt == createdAt &&
          other.displayName == displayName &&
          other.email == email &&
          other.id == id &&
          other.isProSeller == isProSeller &&
          other.language == language &&
          other.phoneMasked == phoneMasked &&
          other.preferences == preferences &&
          other.quotaTier == quotaTier &&
          other.quotas == quotas &&
          other.role == role &&
          other.status == status &&
          _deepEquals.equals(other.verifications, verifications));

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    avatarUrl,
    createdAt,
    displayName,
    email,
    id,
    isProSeller,
    language,
    phoneMasked,
    preferences,
    quotaTier,
    quotas,
    role,
    status,
    _deepEquals.hash(verifications),
  ]);

  @override
  String toString() => 'UserMeDto(avatarUrl: $avatarUrl, createdAt: $createdAt, displayName: $displayName, email: $email, id: $id, isProSeller: $isProSeller, language: $language, phoneMasked: $phoneMasked, preferences: $preferences, quotaTier: $quotaTier, quotas: $quotas, role: $role, status: $status, verifications: $verifications)';
}

@immutable
class UserPreferencesDto {
  const UserPreferencesDto({
    required this.defaultLocationPrecision,
    required this.defaultRadiusKm,
    required this.lowDataMode,
    required this.notifications,
    required this.preferredMode,
    required this.quietHours,
    required this.showPhoneOnApproved,
  });

  factory UserPreferencesDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserPreferencesDto(
      defaultLocationPrecision: LocationPrecision.fromJson(data['defaultLocationPrecision']),
      defaultRadiusKm: (data['defaultRadiusKm'] as num).toInt(),
      lowDataMode: data['lowDataMode'] as bool,
      notifications: _asJsonMap(data['notifications']).map<String, bool>((String k0, Object? v0) => MapEntry<String, bool>(k0, v0 as bool)),
      preferredMode: ModeKey.fromJson(data['preferredMode']),
      quietHours: QuietHoursConfig.fromJson(_asJsonMap(data['quietHours'])),
      showPhoneOnApproved: data['showPhoneOnApproved'] as bool,
    );
  }

  final LocationPrecision defaultLocationPrecision;
  final int defaultRadiusKm;
  final bool lowDataMode;
  final Map<String, bool> notifications;
  final ModeKey preferredMode;
  final QuietHoursConfig quietHours;
  final bool showPhoneOnApproved;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'defaultLocationPrecision': defaultLocationPrecision.toJson(),
    'defaultRadiusKm': defaultRadiusKm,
    'lowDataMode': lowDataMode,
    'notifications': notifications,
    'preferredMode': preferredMode.toJson(),
    'quietHours': quietHours.toJson(),
    'showPhoneOnApproved': showPhoneOnApproved,
  };

  UserPreferencesDto copyWith({
    LocationPrecision? defaultLocationPrecision,
    int? defaultRadiusKm,
    bool? lowDataMode,
    Map<String, bool>? notifications,
    ModeKey? preferredMode,
    QuietHoursConfig? quietHours,
    bool? showPhoneOnApproved,
  }) => UserPreferencesDto(
    defaultLocationPrecision: defaultLocationPrecision ?? this.defaultLocationPrecision,
    defaultRadiusKm: defaultRadiusKm ?? this.defaultRadiusKm,
    lowDataMode: lowDataMode ?? this.lowDataMode,
    notifications: notifications ?? this.notifications,
    preferredMode: preferredMode ?? this.preferredMode,
    quietHours: quietHours ?? this.quietHours,
    showPhoneOnApproved: showPhoneOnApproved ?? this.showPhoneOnApproved,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserPreferencesDto &&
          other.defaultLocationPrecision == defaultLocationPrecision &&
          other.defaultRadiusKm == defaultRadiusKm &&
          other.lowDataMode == lowDataMode &&
          _deepEquals.equals(other.notifications, notifications) &&
          other.preferredMode == preferredMode &&
          other.quietHours == quietHours &&
          other.showPhoneOnApproved == showPhoneOnApproved);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    defaultLocationPrecision,
    defaultRadiusKm,
    lowDataMode,
    _deepEquals.hash(notifications),
    preferredMode,
    quietHours,
    showPhoneOnApproved,
  ]);

  @override
  String toString() => 'UserPreferencesDto(defaultLocationPrecision: $defaultLocationPrecision, defaultRadiusKm: $defaultRadiusKm, lowDataMode: $lowDataMode, notifications: $notifications, preferredMode: $preferredMode, quietHours: $quietHours, showPhoneOnApproved: $showPhoneOnApproved)';
}

@immutable
class UserQuotasDto {
  const UserQuotasDto({
    required this.activeListingsLimit,
    required this.activeListingsUsed,
    this.monthlyListingsLimit,
    this.monthlyListingsUsed,
    this.referralBoostCreditsAvailable,
    this.referralBoostCreditsTotal,
    required this.savedSearchesLimit,
    required this.savedSearchesUsed,
  });

  factory UserQuotasDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserQuotasDto(
      activeListingsLimit: (data['activeListingsLimit'] as num).toInt(),
      activeListingsUsed: (data['activeListingsUsed'] as num).toInt(),
      monthlyListingsLimit: (data['monthlyListingsLimit'] as num?)?.toInt(),
      monthlyListingsUsed: (data['monthlyListingsUsed'] as num?)?.toInt(),
      referralBoostCreditsAvailable: (data['referralBoostCreditsAvailable'] as num?)?.toInt(),
      referralBoostCreditsTotal: (data['referralBoostCreditsTotal'] as num?)?.toInt(),
      savedSearchesLimit: (data['savedSearchesLimit'] as num).toInt(),
      savedSearchesUsed: (data['savedSearchesUsed'] as num).toInt(),
    );
  }

  final int activeListingsLimit;
  final int activeListingsUsed;
  final int? monthlyListingsLimit;
  final int? monthlyListingsUsed;
  final int? referralBoostCreditsAvailable;
  final int? referralBoostCreditsTotal;
  final int savedSearchesLimit;
  final int savedSearchesUsed;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeListingsLimit': activeListingsLimit,
    'activeListingsUsed': activeListingsUsed,
    if (monthlyListingsLimit != null) 'monthlyListingsLimit': monthlyListingsLimit,
    if (monthlyListingsUsed != null) 'monthlyListingsUsed': monthlyListingsUsed,
    if (referralBoostCreditsAvailable != null) 'referralBoostCreditsAvailable': referralBoostCreditsAvailable,
    if (referralBoostCreditsTotal != null) 'referralBoostCreditsTotal': referralBoostCreditsTotal,
    'savedSearchesLimit': savedSearchesLimit,
    'savedSearchesUsed': savedSearchesUsed,
  };

  UserQuotasDto copyWith({
    int? activeListingsLimit,
    int? activeListingsUsed,
    Object? monthlyListingsLimit = _unset,
    Object? monthlyListingsUsed = _unset,
    Object? referralBoostCreditsAvailable = _unset,
    Object? referralBoostCreditsTotal = _unset,
    int? savedSearchesLimit,
    int? savedSearchesUsed,
  }) => UserQuotasDto(
    activeListingsLimit: activeListingsLimit ?? this.activeListingsLimit,
    activeListingsUsed: activeListingsUsed ?? this.activeListingsUsed,
    monthlyListingsLimit: identical(monthlyListingsLimit, _unset) ? this.monthlyListingsLimit : monthlyListingsLimit as int?,
    monthlyListingsUsed: identical(monthlyListingsUsed, _unset) ? this.monthlyListingsUsed : monthlyListingsUsed as int?,
    referralBoostCreditsAvailable: identical(referralBoostCreditsAvailable, _unset) ? this.referralBoostCreditsAvailable : referralBoostCreditsAvailable as int?,
    referralBoostCreditsTotal: identical(referralBoostCreditsTotal, _unset) ? this.referralBoostCreditsTotal : referralBoostCreditsTotal as int?,
    savedSearchesLimit: savedSearchesLimit ?? this.savedSearchesLimit,
    savedSearchesUsed: savedSearchesUsed ?? this.savedSearchesUsed,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserQuotasDto &&
          other.activeListingsLimit == activeListingsLimit &&
          other.activeListingsUsed == activeListingsUsed &&
          other.monthlyListingsLimit == monthlyListingsLimit &&
          other.monthlyListingsUsed == monthlyListingsUsed &&
          other.referralBoostCreditsAvailable == referralBoostCreditsAvailable &&
          other.referralBoostCreditsTotal == referralBoostCreditsTotal &&
          other.savedSearchesLimit == savedSearchesLimit &&
          other.savedSearchesUsed == savedSearchesUsed);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeListingsLimit,
    activeListingsUsed,
    monthlyListingsLimit,
    monthlyListingsUsed,
    referralBoostCreditsAvailable,
    referralBoostCreditsTotal,
    savedSearchesLimit,
    savedSearchesUsed,
  ]);

  @override
  String toString() => 'UserQuotasDto(activeListingsLimit: $activeListingsLimit, activeListingsUsed: $activeListingsUsed, monthlyListingsLimit: $monthlyListingsLimit, monthlyListingsUsed: $monthlyListingsUsed, referralBoostCreditsAvailable: $referralBoostCreditsAvailable, referralBoostCreditsTotal: $referralBoostCreditsTotal, savedSearchesLimit: $savedSearchesLimit, savedSearchesUsed: $savedSearchesUsed)';
}

@immutable
class UserReviewsListResponse {
  const UserReviewsListResponse({
    required this.items,
    required this.pagination,
    this.ratingAvg,
    required this.ratingCount,
  });

  factory UserReviewsListResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserReviewsListResponse(
      items: _asJsonList(data['items']).map<DealReviewDto>((Object? item0) => DealReviewDto.fromJson(_asJsonMap(item0))).toList(growable: false),
      pagination: PaginationMeta.fromJson(_asJsonMap(data['pagination'])),
      ratingAvg: (data['ratingAvg'] as num?)?.toDouble(),
      ratingCount: (data['ratingCount'] as num).toInt(),
    );
  }

  final List<DealReviewDto> items;
  final PaginationMeta pagination;
  final double? ratingAvg;
  final int ratingCount;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'items': items.map<Map<String, dynamic>>((DealReviewDto item0) => item0.toJson()).toList(growable: false),
    'pagination': pagination.toJson(),
    'ratingAvg': ratingAvg,
    'ratingCount': ratingCount,
  };

  UserReviewsListResponse copyWith({
    List<DealReviewDto>? items,
    PaginationMeta? pagination,
    Object? ratingAvg = _unset,
    int? ratingCount,
  }) => UserReviewsListResponse(
    items: items ?? this.items,
    pagination: pagination ?? this.pagination,
    ratingAvg: identical(ratingAvg, _unset) ? this.ratingAvg : ratingAvg as double?,
    ratingCount: ratingCount ?? this.ratingCount,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserReviewsListResponse &&
          _deepEquals.equals(other.items, items) &&
          other.pagination == pagination &&
          other.ratingAvg == ratingAvg &&
          other.ratingCount == ratingCount);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    _deepEquals.hash(items),
    pagination,
    ratingAvg,
    ratingCount,
  ]);

  @override
  String toString() => 'UserReviewsListResponse(items: $items, pagination: $pagination, ratingAvg: $ratingAvg, ratingCount: $ratingCount)';
}

@immutable
class UserVerificationRecordDto {
  const UserVerificationRecordDto({
    required this.status,
    required this.type,
    this.verifiedAt,
  });

  factory UserVerificationRecordDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserVerificationRecordDto(
      status: VerificationStatus.fromJson(data['status']),
      type: VerificationType.fromJson(data['type']),
      verifiedAt: data['verifiedAt'] as String?,
    );
  }

  final VerificationStatus status;
  final VerificationType type;
  final String? verifiedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'status': status.toJson(),
    'type': type.toJson(),
    'verifiedAt': verifiedAt,
  };

  UserVerificationRecordDto copyWith({
    VerificationStatus? status,
    VerificationType? type,
    Object? verifiedAt = _unset,
  }) => UserVerificationRecordDto(
    status: status ?? this.status,
    type: type ?? this.type,
    verifiedAt: identical(verifiedAt, _unset) ? this.verifiedAt : verifiedAt as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserVerificationRecordDto &&
          other.status == status &&
          other.type == type &&
          other.verifiedAt == verifiedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    status,
    type,
    verifiedAt,
  ]);

  @override
  String toString() => 'UserVerificationRecordDto(status: $status, type: $type, verifiedAt: $verifiedAt)';
}

@immutable
class VerificationRecordDto {
  const VerificationRecordDto({
    this.expiresAt,
    this.id,
    this.maskedTarget,
    this.rejectedReason,
    required this.status,
    required this.type,
    this.verifiedAt,
  });

  factory VerificationRecordDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return VerificationRecordDto(
      expiresAt: data['expiresAt'] as String?,
      id: data['id'] as String?,
      maskedTarget: data['maskedTarget'] as String?,
      rejectedReason: data['rejectedReason'] as String?,
      status: VerificationStatus.fromJson(data['status']),
      type: VerificationType.fromJson(data['type']),
      verifiedAt: data['verifiedAt'] as String?,
    );
  }

  final String? expiresAt;
  final String? id;
  final String? maskedTarget;
  final String? rejectedReason;
  final VerificationStatus status;
  final VerificationType type;
  final String? verifiedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (expiresAt != null) 'expiresAt': expiresAt,
    if (id != null) 'id': id,
    if (maskedTarget != null) 'maskedTarget': maskedTarget,
    if (rejectedReason != null) 'rejectedReason': rejectedReason,
    'status': status.toJson(),
    'type': type.toJson(),
    'verifiedAt': verifiedAt,
  };

  VerificationRecordDto copyWith({
    Object? expiresAt = _unset,
    Object? id = _unset,
    Object? maskedTarget = _unset,
    Object? rejectedReason = _unset,
    VerificationStatus? status,
    VerificationType? type,
    Object? verifiedAt = _unset,
  }) => VerificationRecordDto(
    expiresAt: identical(expiresAt, _unset) ? this.expiresAt : expiresAt as String?,
    id: identical(id, _unset) ? this.id : id as String?,
    maskedTarget: identical(maskedTarget, _unset) ? this.maskedTarget : maskedTarget as String?,
    rejectedReason: identical(rejectedReason, _unset) ? this.rejectedReason : rejectedReason as String?,
    status: status ?? this.status,
    type: type ?? this.type,
    verifiedAt: identical(verifiedAt, _unset) ? this.verifiedAt : verifiedAt as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is VerificationRecordDto &&
          other.expiresAt == expiresAt &&
          other.id == id &&
          other.maskedTarget == maskedTarget &&
          other.rejectedReason == rejectedReason &&
          other.status == status &&
          other.type == type &&
          other.verifiedAt == verifiedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    expiresAt,
    id,
    maskedTarget,
    rejectedReason,
    status,
    type,
    verifiedAt,
  ]);

  @override
  String toString() => 'VerificationRecordDto(expiresAt: $expiresAt, id: $id, maskedTarget: $maskedTarget, rejectedReason: $rejectedReason, status: $status, type: $type, verifiedAt: $verifiedAt)';
}

@immutable
class VisitCustomLocationDto {
  const VisitCustomLocationDto({
    required this.label,
    required this.point,
  });

  factory VisitCustomLocationDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return VisitCustomLocationDto(
      label: data['label'] as String,
      point: GeoPoint.fromJson(_asJsonMap(data['point'])),
    );
  }

  final String label;
  final GeoPoint point;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'label': label,
    'point': point.toJson(),
  };

  VisitCustomLocationDto copyWith({
    String? label,
    GeoPoint? point,
  }) => VisitCustomLocationDto(
    label: label ?? this.label,
    point: point ?? this.point,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is VisitCustomLocationDto &&
          other.label == label &&
          other.point == point);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    label,
    point,
  ]);

  @override
  String toString() => 'VisitCustomLocationDto(label: $label, point: $point)';
}

@immutable
class VisitDto {
  const VisitDto({
    this.cancelledAt,
    this.completedAt,
    this.confirmedAt,
    required this.conversationId,
    required this.createdAt,
    this.customLocation,
    this.dealStage,
    this.exactLocationRevealed = false,
    required this.id,
    this.notes,
    required this.proposedById,
    this.revealedPoint,
    this.safeMeetSpot,
    required this.scheduledAt,
    required this.status,
    required this.updatedAt,
    this.version = 1,
  });

  factory VisitDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return VisitDto(
      cancelledAt: data['cancelledAt'] as String?,
      completedAt: data['completedAt'] as String?,
      confirmedAt: data['confirmedAt'] as String?,
      conversationId: data['conversationId'] as String,
      createdAt: data['createdAt'] as String,
      customLocation: data['customLocation'] == null ? null : VisitCustomLocationDto.fromJson(_asJsonMap(data['customLocation'])),
      dealStage: data['dealStage'] == null ? null : DealStage.fromJson(data['dealStage']),
      exactLocationRevealed: (data['exactLocationRevealed'] as bool?) ?? false,
      id: data['id'] as String,
      notes: data['notes'] as String?,
      proposedById: data['proposedById'] as String,
      revealedPoint: data['revealedPoint'] == null ? null : GeoPoint.fromJson(_asJsonMap(data['revealedPoint'])),
      safeMeetSpot: data['safeMeetSpot'] == null ? null : SafeMeetSpotSummaryDto.fromJson(_asJsonMap(data['safeMeetSpot'])),
      scheduledAt: data['scheduledAt'] as String,
      status: VisitStatus.fromJson(data['status']),
      updatedAt: data['updatedAt'] as String,
      version: (data['version'] as num?)?.toInt() ?? 1,
    );
  }

  final String? cancelledAt;
  final String? completedAt;
  final String? confirmedAt;
  final String conversationId;
  final String createdAt;
  final VisitCustomLocationDto? customLocation;
  final DealStage? dealStage;
  final bool exactLocationRevealed;
  final String id;
  final String? notes;
  final String proposedById;
  final GeoPoint? revealedPoint;
  final SafeMeetSpotSummaryDto? safeMeetSpot;
  final String scheduledAt;
  final VisitStatus status;
  final String updatedAt;
  final int version;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (cancelledAt != null) 'cancelledAt': cancelledAt,
    if (completedAt != null) 'completedAt': completedAt,
    if (confirmedAt != null) 'confirmedAt': confirmedAt,
    'conversationId': conversationId,
    'createdAt': createdAt,
    'customLocation': customLocation?.toJson(),
    if (dealStage != null) 'dealStage': dealStage!.toJson(),
    'exactLocationRevealed': exactLocationRevealed,
    'id': id,
    'notes': notes,
    'proposedById': proposedById,
    if (revealedPoint != null) 'revealedPoint': revealedPoint!.toJson(),
    'safeMeetSpot': safeMeetSpot?.toJson(),
    'scheduledAt': scheduledAt,
    'status': status.toJson(),
    'updatedAt': updatedAt,
    'version': version,
  };

  VisitDto copyWith({
    Object? cancelledAt = _unset,
    Object? completedAt = _unset,
    Object? confirmedAt = _unset,
    String? conversationId,
    String? createdAt,
    Object? customLocation = _unset,
    Object? dealStage = _unset,
    bool? exactLocationRevealed,
    String? id,
    Object? notes = _unset,
    String? proposedById,
    Object? revealedPoint = _unset,
    Object? safeMeetSpot = _unset,
    String? scheduledAt,
    VisitStatus? status,
    String? updatedAt,
    int? version,
  }) => VisitDto(
    cancelledAt: identical(cancelledAt, _unset) ? this.cancelledAt : cancelledAt as String?,
    completedAt: identical(completedAt, _unset) ? this.completedAt : completedAt as String?,
    confirmedAt: identical(confirmedAt, _unset) ? this.confirmedAt : confirmedAt as String?,
    conversationId: conversationId ?? this.conversationId,
    createdAt: createdAt ?? this.createdAt,
    customLocation: identical(customLocation, _unset) ? this.customLocation : customLocation as VisitCustomLocationDto?,
    dealStage: identical(dealStage, _unset) ? this.dealStage : dealStage as DealStage?,
    exactLocationRevealed: exactLocationRevealed ?? this.exactLocationRevealed,
    id: id ?? this.id,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    proposedById: proposedById ?? this.proposedById,
    revealedPoint: identical(revealedPoint, _unset) ? this.revealedPoint : revealedPoint as GeoPoint?,
    safeMeetSpot: identical(safeMeetSpot, _unset) ? this.safeMeetSpot : safeMeetSpot as SafeMeetSpotSummaryDto?,
    scheduledAt: scheduledAt ?? this.scheduledAt,
    status: status ?? this.status,
    updatedAt: updatedAt ?? this.updatedAt,
    version: version ?? this.version,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is VisitDto &&
          other.cancelledAt == cancelledAt &&
          other.completedAt == completedAt &&
          other.confirmedAt == confirmedAt &&
          other.conversationId == conversationId &&
          other.createdAt == createdAt &&
          other.customLocation == customLocation &&
          other.dealStage == dealStage &&
          other.exactLocationRevealed == exactLocationRevealed &&
          other.id == id &&
          other.notes == notes &&
          other.proposedById == proposedById &&
          other.revealedPoint == revealedPoint &&
          other.safeMeetSpot == safeMeetSpot &&
          other.scheduledAt == scheduledAt &&
          other.status == status &&
          other.updatedAt == updatedAt &&
          other.version == version);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    cancelledAt,
    completedAt,
    confirmedAt,
    conversationId,
    createdAt,
    customLocation,
    dealStage,
    exactLocationRevealed,
    id,
    notes,
    proposedById,
    revealedPoint,
    safeMeetSpot,
    scheduledAt,
    status,
    updatedAt,
    version,
  ]);

  @override
  String toString() => 'VisitDto(cancelledAt: $cancelledAt, completedAt: $completedAt, confirmedAt: $confirmedAt, conversationId: $conversationId, createdAt: $createdAt, customLocation: $customLocation, dealStage: $dealStage, exactLocationRevealed: $exactLocationRevealed, id: $id, notes: $notes, proposedById: $proposedById, revealedPoint: $revealedPoint, safeMeetSpot: $safeMeetSpot, scheduledAt: $scheduledAt, status: $status, updatedAt: $updatedAt, version: $version)';
}

@immutable
class VisitSummaryDto {
  const VisitSummaryDto({
    required this.conversationId,
    required this.createdAt,
    this.customLocation,
    required this.id,
    this.notes,
    required this.proposedById,
    this.safeMeetSpot,
    required this.scheduledAt,
    required this.status,
    required this.updatedAt,
  });

  factory VisitSummaryDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return VisitSummaryDto(
      conversationId: data['conversationId'] as String,
      createdAt: data['createdAt'] as String,
      customLocation: data['customLocation'] == null ? null : VisitCustomLocationDto.fromJson(_asJsonMap(data['customLocation'])),
      id: data['id'] as String,
      notes: data['notes'] as String?,
      proposedById: data['proposedById'] as String,
      safeMeetSpot: data['safeMeetSpot'] == null ? null : SafeMeetSpotSummaryDto.fromJson(_asJsonMap(data['safeMeetSpot'])),
      scheduledAt: data['scheduledAt'] as String,
      status: VisitStatus.fromJson(data['status']),
      updatedAt: data['updatedAt'] as String,
    );
  }

  final String conversationId;
  final String createdAt;
  final VisitCustomLocationDto? customLocation;
  final String id;
  final String? notes;
  final String proposedById;
  final SafeMeetSpotSummaryDto? safeMeetSpot;
  final String scheduledAt;
  final VisitStatus status;
  final String updatedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'conversationId': conversationId,
    'createdAt': createdAt,
    'customLocation': customLocation?.toJson(),
    'id': id,
    'notes': notes,
    'proposedById': proposedById,
    'safeMeetSpot': safeMeetSpot?.toJson(),
    'scheduledAt': scheduledAt,
    'status': status.toJson(),
    'updatedAt': updatedAt,
  };

  VisitSummaryDto copyWith({
    String? conversationId,
    String? createdAt,
    Object? customLocation = _unset,
    String? id,
    Object? notes = _unset,
    String? proposedById,
    Object? safeMeetSpot = _unset,
    String? scheduledAt,
    VisitStatus? status,
    String? updatedAt,
  }) => VisitSummaryDto(
    conversationId: conversationId ?? this.conversationId,
    createdAt: createdAt ?? this.createdAt,
    customLocation: identical(customLocation, _unset) ? this.customLocation : customLocation as VisitCustomLocationDto?,
    id: id ?? this.id,
    notes: identical(notes, _unset) ? this.notes : notes as String?,
    proposedById: proposedById ?? this.proposedById,
    safeMeetSpot: identical(safeMeetSpot, _unset) ? this.safeMeetSpot : safeMeetSpot as SafeMeetSpotSummaryDto?,
    scheduledAt: scheduledAt ?? this.scheduledAt,
    status: status ?? this.status,
    updatedAt: updatedAt ?? this.updatedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is VisitSummaryDto &&
          other.conversationId == conversationId &&
          other.createdAt == createdAt &&
          other.customLocation == customLocation &&
          other.id == id &&
          other.notes == notes &&
          other.proposedById == proposedById &&
          other.safeMeetSpot == safeMeetSpot &&
          other.scheduledAt == scheduledAt &&
          other.status == status &&
          other.updatedAt == updatedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    conversationId,
    createdAt,
    customLocation,
    id,
    notes,
    proposedById,
    safeMeetSpot,
    scheduledAt,
    status,
    updatedAt,
  ]);

  @override
  String toString() => 'VisitSummaryDto(conversationId: $conversationId, createdAt: $createdAt, customLocation: $customLocation, id: $id, notes: $notes, proposedById: $proposedById, safeMeetSpot: $safeMeetSpot, scheduledAt: $scheduledAt, status: $status, updatedAt: $updatedAt)';
}

@immutable
class WatchRemoveResponse {
  const WatchRemoveResponse({
    required this.removed,
  });

  factory WatchRemoveResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return WatchRemoveResponse(
      removed: data['removed'] as bool,
    );
  }

  final bool removed;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'removed': removed,
  };

  WatchRemoveResponse copyWith({
    bool? removed,
  }) => WatchRemoveResponse(
    removed: removed ?? this.removed,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is WatchRemoveResponse &&
          other.removed == removed);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    removed,
  ]);

  @override
  String toString() => 'WatchRemoveResponse(removed: $removed)';
}

@immutable
class WatchUpsertResponse {
  const WatchUpsertResponse({
    required this.listingId,
    required this.priceAtWatchInr,
    required this.watchedAt,
  });

  factory WatchUpsertResponse.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return WatchUpsertResponse(
      listingId: data['listingId'] as String,
      priceAtWatchInr: (data['priceAtWatchInr'] as num).toInt(),
      watchedAt: data['watchedAt'] as String,
    );
  }

  final String listingId;
  final int priceAtWatchInr;
  final String watchedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'listingId': listingId,
    'priceAtWatchInr': priceAtWatchInr,
    'watchedAt': watchedAt,
  };

  WatchUpsertResponse copyWith({
    String? listingId,
    int? priceAtWatchInr,
    String? watchedAt,
  }) => WatchUpsertResponse(
    listingId: listingId ?? this.listingId,
    priceAtWatchInr: priceAtWatchInr ?? this.priceAtWatchInr,
    watchedAt: watchedAt ?? this.watchedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is WatchUpsertResponse &&
          other.listingId == listingId &&
          other.priceAtWatchInr == priceAtWatchInr &&
          other.watchedAt == watchedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    listingId,
    priceAtWatchInr,
    watchedAt,
  ]);

  @override
  String toString() => 'WatchUpsertResponse(listingId: $listingId, priceAtWatchInr: $priceAtWatchInr, watchedAt: $watchedAt)';
}

@immutable
class WatchlistItemDto {
  const WatchlistItemDto({
    required this.currentPriceInr,
    required this.listing,
    required this.listingId,
    this.notifyOnPriceDrop = true,
    required this.priceAtWatchInr,
    required this.priceDropInr,
    required this.priceDropPct,
    required this.watchedAt,
  });

  factory WatchlistItemDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return WatchlistItemDto(
      currentPriceInr: (data['currentPriceInr'] as num).toInt(),
      listing: ListingCardDto.fromJson(_asJsonMap(data['listing'])),
      listingId: data['listingId'] as String,
      notifyOnPriceDrop: (data['notifyOnPriceDrop'] as bool?) ?? true,
      priceAtWatchInr: (data['priceAtWatchInr'] as num).toInt(),
      priceDropInr: (data['priceDropInr'] as num).toInt(),
      priceDropPct: (data['priceDropPct'] as num).toDouble(),
      watchedAt: data['watchedAt'] as String,
    );
  }

  final int currentPriceInr;
  final ListingCardDto listing;
  final String listingId;
  final bool notifyOnPriceDrop;
  final int priceAtWatchInr;
  final int priceDropInr;
  final double priceDropPct;
  final String watchedAt;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'currentPriceInr': currentPriceInr,
    'listing': listing.toJson(),
    'listingId': listingId,
    'notifyOnPriceDrop': notifyOnPriceDrop,
    'priceAtWatchInr': priceAtWatchInr,
    'priceDropInr': priceDropInr,
    'priceDropPct': priceDropPct,
    'watchedAt': watchedAt,
  };

  WatchlistItemDto copyWith({
    int? currentPriceInr,
    ListingCardDto? listing,
    String? listingId,
    bool? notifyOnPriceDrop,
    int? priceAtWatchInr,
    int? priceDropInr,
    double? priceDropPct,
    String? watchedAt,
  }) => WatchlistItemDto(
    currentPriceInr: currentPriceInr ?? this.currentPriceInr,
    listing: listing ?? this.listing,
    listingId: listingId ?? this.listingId,
    notifyOnPriceDrop: notifyOnPriceDrop ?? this.notifyOnPriceDrop,
    priceAtWatchInr: priceAtWatchInr ?? this.priceAtWatchInr,
    priceDropInr: priceDropInr ?? this.priceDropInr,
    priceDropPct: priceDropPct ?? this.priceDropPct,
    watchedAt: watchedAt ?? this.watchedAt,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is WatchlistItemDto &&
          other.currentPriceInr == currentPriceInr &&
          other.listing == listing &&
          other.listingId == listingId &&
          other.notifyOnPriceDrop == notifyOnPriceDrop &&
          other.priceAtWatchInr == priceAtWatchInr &&
          other.priceDropInr == priceDropInr &&
          other.priceDropPct == priceDropPct &&
          other.watchedAt == watchedAt);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    currentPriceInr,
    listing,
    listingId,
    notifyOnPriceDrop,
    priceAtWatchInr,
    priceDropInr,
    priceDropPct,
    watchedAt,
  ]);

  @override
  String toString() => 'WatchlistItemDto(currentPriceInr: $currentPriceInr, listing: $listing, listingId: $listingId, notifyOnPriceDrop: $notifyOnPriceDrop, priceAtWatchInr: $priceAtWatchInr, priceDropInr: $priceDropInr, priceDropPct: $priceDropPct, watchedAt: $watchedAt)';
}

@immutable
class WithdrawOfferRequest {
  const WithdrawOfferRequest({
    this.reason,
  });

  factory WithdrawOfferRequest.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return WithdrawOfferRequest(
      reason: data['reason'] as String?,
    );
  }

  final String? reason;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (reason != null) 'reason': reason,
  };

  WithdrawOfferRequest copyWith({
    Object? reason = _unset,
  }) => WithdrawOfferRequest(
    reason: identical(reason, _unset) ? this.reason : reason as String?,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is WithdrawOfferRequest &&
          other.reason == reason);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    reason,
  ]);

  @override
  String toString() => 'WithdrawOfferRequest(reason: $reason)';
}
