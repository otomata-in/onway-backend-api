/// Pure Dart domain models for **Settings** (`/me/settings`, `09 §11`).
///
/// Strictly free of `flutter/material.dart`, `Dio`, and `data/` imports (`07 §2.1`).
library;

enum AppThemePreference {
  system('system'),
  light('light'),
  dark('dark');

  const AppThemePreference(this.wireValue);
  final String wireValue;
}

enum NightMapPreference {
  autoIst('auto_ist'),
  alwaysDark('always_dark'),
  matchApp('match_app');

  const NightMapPreference(this.wireValue);
  final String wireValue;
}

enum DefaultLocationPrecision {
  approximate('APPROXIMATE'),
  exact('EXACT');

  const DefaultLocationPrecision(this.wireValue);
  final String wireValue;

  static DefaultLocationPrecision fromWire(String? raw) {
    if (raw != null && raw.trim().toUpperCase() == 'EXACT') {
      return DefaultLocationPrecision.exact;
    }
    return DefaultLocationPrecision.approximate;
  }
}

class NotificationCategoryPrefs {
  const NotificationCategoryPrefs({
    this.newMatch = true,
    this.priceDrop = true,
    this.messages = true,
    this.offers = true,
    this.marketing = false,
  });

  final bool newMatch;
  final bool priceDrop;
  final bool messages;
  final bool offers;
  final bool marketing;

  NotificationCategoryPrefs copyWith({
    bool? newMatch,
    bool? priceDrop,
    bool? messages,
    bool? offers,
    bool? marketing,
  }) {
    return NotificationCategoryPrefs(
      newMatch: newMatch ?? this.newMatch,
      priceDrop: priceDrop ?? this.priceDrop,
      messages: messages ?? this.messages,
      offers: offers ?? this.offers,
      marketing: marketing ?? this.marketing,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'newMatch': newMatch,
        'priceDrop': priceDrop,
        'messages': messages,
        'offers': offers,
        'marketing': marketing,
      };
}

class BlockedUserDto {
  const BlockedUserDto({
    required this.userId,
    required this.displayName,
    this.blockedAt,
  });

  factory BlockedUserDto.fromJson(Map<String, Object?> json) {
    final blockedRaw = json['blockedAt'] ?? json['createdAt'];
    return BlockedUserDto(
      userId: (json['blockedUserId'] ?? json['userId'] ?? json['id'] ?? '')
          .toString()
          .trim(),
      displayName: (json['displayName'] ?? json['name'] ?? 'Sell-Ox User')
          .toString()
          .trim(),
      blockedAt: blockedRaw is String
          ? DateTime.tryParse(blockedRaw)?.toUtc()
          : null,
    );
  }

  final String userId;
  final String displayName;
  final DateTime? blockedAt;
}

class DataExportResult {
  const DataExportResult({
    required this.status,
    this.jobId,
    this.downloadUrl,
  });

  factory DataExportResult.fromJson(Map<String, Object?> rawJson) {
    final json = rawJson['data'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawJson['data']! as Map<Object?, Object?>)
        : rawJson;
    return DataExportResult(
      status: (json['status']?.toString() ?? 'QUEUED').toUpperCase(),
      jobId: json['jobId']?.toString(),
      downloadUrl: json['downloadUrl']?.toString(),
    );
  }

  final String status;
  final String? jobId;
  final String? downloadUrl;
}

/// Grievance Officer & Legal copy from `GET /v1/meta/legal` (`09 §11.4`, IT Rules 2021).
class LegalInfoDto {
  const LegalInfoDto({
    required this.grievanceOfficerName,
    required this.grievanceEmail,
    required this.ackSlaEn,
    required this.ackSlaMl,
    required this.resolutionSlaEn,
    required this.resolutionSlaMl,
    required this.prohibitedSummaryEn,
    required this.prohibitedSummaryMl,
    this.privacyUrl = 'https://onwaymarket.in/legal/privacy',
    this.termsUrl = 'https://onwaymarket.in/legal/terms',
  });

  static const LegalInfoDto defaults = LegalInfoDto(
    grievanceOfficerName: 'Grievance Officer, Sell-Ox India',
    grievanceEmail: 'grievance@onwaymarket.in',
    ackSlaEn: 'Acknowledgement within 24 hours',
    ackSlaMl: '24 മണിക്കൂറിനുള്ളിൽ മറുപടി',
    resolutionSlaEn: 'Resolution within 15 days (IT Rules 2021)',
    resolutionSlaMl: '15 ദിവസത്തിനുള്ളിൽ പരിഹാരം (IT Rules 2021)',
    prohibitedSummaryEn:
        'Prohibited: weapons, illegal drugs, counterfeit goods, stolen property, adult content, endangered wildlife, and financial scams.',
    prohibitedSummaryMl:
        'നിരോധിച്ചവ: ആയുധങ്ങൾ, ലഹരിമരുന്നുകൾ, വ്യാജ ഉൽപ്പന്നങ്ങൾ, മോഷണവസ്തുക്കൾ, അശ്ലീല ഉള്ളടക്കം, തട്ടിപ്പുകൾ എന്നിവ.',
  );

  factory LegalInfoDto.fromJson(Map<String, Object?> rawJson) {
    final json = rawJson['data'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawJson['data']! as Map<Object?, Object?>)
        : rawJson;
    final officer = json['grievanceOfficer'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(
            json['grievanceOfficer']! as Map<Object?, Object?>,
          )
        : const <String, Object?>{};

    return LegalInfoDto(
      grievanceOfficerName: (officer['name'] ??
              json['grievanceOfficerName'] ??
              defaults.grievanceOfficerName)
          .toString(),
      grievanceEmail: (officer['email'] ??
              json['grievanceEmail'] ??
              defaults.grievanceEmail)
          .toString(),
      ackSlaEn: (officer['ackSlaEn'] ?? defaults.ackSlaEn).toString(),
      ackSlaMl: (officer['ackSlaMl'] ?? defaults.ackSlaMl).toString(),
      resolutionSlaEn:
          (officer['resolutionSlaEn'] ?? defaults.resolutionSlaEn).toString(),
      resolutionSlaMl:
          (officer['resolutionSlaMl'] ?? defaults.resolutionSlaMl).toString(),
      prohibitedSummaryEn:
          (json['prohibitedSummaryEn'] ?? defaults.prohibitedSummaryEn)
              .toString(),
      prohibitedSummaryMl:
          (json['prohibitedSummaryMl'] ?? defaults.prohibitedSummaryMl)
              .toString(),
      privacyUrl: (json['privacyUrl'] ?? defaults.privacyUrl).toString(),
      termsUrl: (json['termsUrl'] ?? defaults.termsUrl).toString(),
    );
  }

  final String grievanceOfficerName;
  final String grievanceEmail;
  final String ackSlaEn;
  final String ackSlaMl;
  final String resolutionSlaEn;
  final String resolutionSlaMl;
  final String prohibitedSummaryEn;
  final String prohibitedSummaryMl;
  final String privacyUrl;
  final String termsUrl;
}

class SettingsState {
  const SettingsState({
    this.isBusy = false,
    this.isLoadingBlocks = false,
    this.defaultLocationPrecision = DefaultLocationPrecision.approximate,
    this.showPhoneOnApproved = false,
    this.notifications = const NotificationCategoryPrefs(),
    this.blockedUsers = const <BlockedUserDto>[],
    this.exportResult,
    this.legalInfo = LegalInfoDto.defaults,
    this.activeDealConflictMessage,
    this.errorMessage,
    this.statusMessage,
  });

  final bool isBusy;
  final bool isLoadingBlocks;
  final DefaultLocationPrecision defaultLocationPrecision;
  final bool showPhoneOnApproved;
  final NotificationCategoryPrefs notifications;
  final List<BlockedUserDto> blockedUsers;
  final DataExportResult? exportResult;
  final LegalInfoDto legalInfo;
  final String? activeDealConflictMessage;
  final String? errorMessage;
  final String? statusMessage;

  SettingsState copyWith({
    bool? isBusy,
    bool? isLoadingBlocks,
    DefaultLocationPrecision? defaultLocationPrecision,
    bool? showPhoneOnApproved,
    NotificationCategoryPrefs? notifications,
    List<BlockedUserDto>? blockedUsers,
    Object? exportResult = _sentinel,
    LegalInfoDto? legalInfo,
    Object? activeDealConflictMessage = _sentinel,
    Object? errorMessage = _sentinel,
    Object? statusMessage = _sentinel,
  }) {
    return SettingsState(
      isBusy: isBusy ?? this.isBusy,
      isLoadingBlocks: isLoadingBlocks ?? this.isLoadingBlocks,
      defaultLocationPrecision:
          defaultLocationPrecision ?? this.defaultLocationPrecision,
      showPhoneOnApproved: showPhoneOnApproved ?? this.showPhoneOnApproved,
      notifications: notifications ?? this.notifications,
      blockedUsers: blockedUsers ?? this.blockedUsers,
      exportResult: identical(exportResult, _sentinel)
          ? this.exportResult
          : exportResult as DataExportResult?,
      legalInfo: legalInfo ?? this.legalInfo,
      activeDealConflictMessage: identical(activeDealConflictMessage, _sentinel)
          ? this.activeDealConflictMessage
          : activeDealConflictMessage as String?,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
      statusMessage: identical(statusMessage, _sentinel)
          ? this.statusMessage
          : statusMessage as String?,
    );
  }
}

const Object _sentinel = Object();
