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
  });

  factory GoogleAuthBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return GoogleAuthBody(
      deviceName: data['deviceName'] as String?,
      idToken: data['idToken'] as String,
    );
  }

  final String? deviceName;
  final String idToken;

  Map<String, dynamic> toJson() => <String, dynamic>{
    if (deviceName != null) 'deviceName': deviceName,
    'idToken': idToken,
  };

  GoogleAuthBody copyWith({
    Object? deviceName = _unset,
    String? idToken,
  }) => GoogleAuthBody(
    deviceName: identical(deviceName, _unset) ? this.deviceName : deviceName as String?,
    idToken: idToken ?? this.idToken,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is GoogleAuthBody &&
          other.deviceName == deviceName &&
          other.idToken == idToken);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    deviceName,
    idToken,
  ]);

  @override
  String toString() => 'GoogleAuthBody(deviceName: $deviceName, idToken: $idToken)';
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
  final bool structuredOffers;
  final bool videoUploads;
  final bool visits;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'aiListingDraft': aiListingDraft,
    'boosts': boosts,
    'fairPriceBands': fairPriceBands,
    'maskedCalls': maskedCalls,
    'mcpWrites': mcpWrites,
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
    bool? structuredOffers,
    bool? videoUploads,
    bool? visits,
  }) => MetaFeatureFlagsDto(
    aiListingDraft: aiListingDraft ?? this.aiListingDraft,
    boosts: boosts ?? this.boosts,
    fairPriceBands: fairPriceBands ?? this.fairPriceBands,
    maskedCalls: maskedCalls ?? this.maskedCalls,
    mcpWrites: mcpWrites ?? this.mcpWrites,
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
    structuredOffers,
    videoUploads,
    visits,
  ]);

  @override
  String toString() => 'MetaFeatureFlagsDto(aiListingDraft: $aiListingDraft, boosts: $boosts, fairPriceBands: $fairPriceBands, maskedCalls: $maskedCalls, mcpWrites: $mcpWrites, structuredOffers: $structuredOffers, videoUploads: $videoUploads, visits: $visits)';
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
  });

  factory OtpVerifyBody.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return OtpVerifyBody(
      challengeId: data['challengeId'] as String,
      deviceName: data['deviceName'] as String?,
      otp: data['otp'] as String,
    );
  }

  final String challengeId;
  final String? deviceName;
  final String otp;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'challengeId': challengeId,
    if (deviceName != null) 'deviceName': deviceName,
    'otp': otp,
  };

  OtpVerifyBody copyWith({
    String? challengeId,
    Object? deviceName = _unset,
    String? otp,
  }) => OtpVerifyBody(
    challengeId: challengeId ?? this.challengeId,
    deviceName: identical(deviceName, _unset) ? this.deviceName : deviceName as String?,
    otp: otp ?? this.otp,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is OtpVerifyBody &&
          other.challengeId == challengeId &&
          other.deviceName == deviceName &&
          other.otp == otp);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    challengeId,
    deviceName,
    otp,
  ]);

  @override
  String toString() => 'OtpVerifyBody(challengeId: $challengeId, deviceName: $deviceName, otp: $otp)';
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
    required this.savedSearchesLimit,
    required this.savedSearchesUsed,
  });

  factory UserQuotasDto.fromJson(Map<String, dynamic> json) {
    final Map<String, Object?> data = json;
    return UserQuotasDto(
      activeListingsLimit: (data['activeListingsLimit'] as num).toInt(),
      activeListingsUsed: (data['activeListingsUsed'] as num).toInt(),
      savedSearchesLimit: (data['savedSearchesLimit'] as num).toInt(),
      savedSearchesUsed: (data['savedSearchesUsed'] as num).toInt(),
    );
  }

  final int activeListingsLimit;
  final int activeListingsUsed;
  final int savedSearchesLimit;
  final int savedSearchesUsed;

  Map<String, dynamic> toJson() => <String, dynamic>{
    'activeListingsLimit': activeListingsLimit,
    'activeListingsUsed': activeListingsUsed,
    'savedSearchesLimit': savedSearchesLimit,
    'savedSearchesUsed': savedSearchesUsed,
  };

  UserQuotasDto copyWith({
    int? activeListingsLimit,
    int? activeListingsUsed,
    int? savedSearchesLimit,
    int? savedSearchesUsed,
  }) => UserQuotasDto(
    activeListingsLimit: activeListingsLimit ?? this.activeListingsLimit,
    activeListingsUsed: activeListingsUsed ?? this.activeListingsUsed,
    savedSearchesLimit: savedSearchesLimit ?? this.savedSearchesLimit,
    savedSearchesUsed: savedSearchesUsed ?? this.savedSearchesUsed,
  );

  @override
  bool operator ==(Object other) =>
      identical(this, other) ||
      (other is UserQuotasDto &&
          other.activeListingsLimit == activeListingsLimit &&
          other.activeListingsUsed == activeListingsUsed &&
          other.savedSearchesLimit == savedSearchesLimit &&
          other.savedSearchesUsed == savedSearchesUsed);

  @override
  int get hashCode => Object.hashAll(<Object?>[
    runtimeType,
    activeListingsLimit,
    activeListingsUsed,
    savedSearchesLimit,
    savedSearchesUsed,
  ]);

  @override
  String toString() => 'UserQuotasDto(activeListingsLimit: $activeListingsLimit, activeListingsUsed: $activeListingsUsed, savedSearchesLimit: $savedSearchesLimit, savedSearchesUsed: $savedSearchesUsed)';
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
