import 'dart:convert';

import 'package:flutter/material.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/config/app_config.dart';
import 'symptom_specialty_map.dart';

// ─── Defensive Parsing Helpers ───────────────────────────────────────────

Map<String, dynamic>? _asMap(dynamic raw) {
  if (raw is Map<String, dynamic>) return raw;
  if (raw is Map) return Map<String, dynamic>.from(raw);
  if (raw is String && raw.trim().isNotEmpty) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is Map) return Map<String, dynamic>.from(decoded);
    } catch (_) {}
  }
  return null;
}

List<dynamic> _asList(dynamic raw) {
  if (raw is List) return raw;
  if (raw is String && raw.trim().isNotEmpty) {
    try {
      final decoded = jsonDecode(raw);
      if (decoded is List) return decoded;
    } catch (_) {}
  }
  return const [];
}

List<String> _asStringList(dynamic raw) {
  return _asList(raw)
      .map((e) => e?.toString().trim() ?? '')
      .where((e) => e.isNotEmpty)
      .toList();
}

List<String> _asMediaList(dynamic raw) {
  return _asStringList(raw)
      .map(AppConfig.resolveMediaUrl)
      .where((u) => u.isNotEmpty)
      .toList();
}

double? _asDouble(dynamic raw) {
  if (raw is num) return raw.toDouble();
  if (raw is String) return double.tryParse(raw.trim());
  return null;
}

int? _asInt(dynamic raw) {
  if (raw is int) return raw;
  if (raw is num) return raw.round();
  if (raw is String) return int.tryParse(raw.trim()) ?? double.tryParse(raw.trim())?.round();
  return null;
}

bool _asBool(dynamic raw, [bool fallback = false]) {
  if (raw is bool) return raw;
  if (raw is num) return raw != 0;
  if (raw is String) {
    final lower = raw.trim().toLowerCase();
    if (lower == 'true' || lower == '1' || lower == 'yes') return true;
    if (lower == 'false' || lower == '0' || lower == 'no') return false;
  }
  return fallback;
}

DateTime _parseDate(dynamic raw) {
  if (raw is DateTime) return raw.toLocal();
  if (raw is String && raw.trim().isNotEmpty) {
    return DateTime.tryParse(raw.trim())?.toLocal() ?? DateTime.now();
  }
  return DateTime.now();
}

DateTime? _parseNullableDate(dynamic raw) {
  if (raw == null) return null;
  if (raw is DateTime) return raw.toLocal();
  if (raw is String && raw.trim().isNotEmpty) {
    return DateTime.tryParse(raw.trim())?.toLocal();
  }
  return null;
}

String formatMedFee(double? amount, {String fallback = 'Fee on visit'}) {
  if (amount == null || amount <= 0) return fallback;
  return '₹${amount.round()}';
}

// ─── Enums ───────────────────────────────────────────────────────────────

/// Facility types matching Prisma `MedFacilityType`.
enum MedFacilityType {
  clinic(
    apiValue: 'CLINIC',
    label: 'Clinic',
    shortLabel: 'Clinic',
    icon: Icons.local_hospital_rounded,
  ),
  polyclinic(
    apiValue: 'POLYCLINIC',
    label: 'Polyclinic',
    shortLabel: 'Polyclinic',
    icon: Icons.medical_services_rounded,
  ),
  dentalClinic(
    apiValue: 'DENTAL_CLINIC',
    label: 'Dental Clinic',
    shortLabel: 'Dental',
    icon: Icons.sentiment_satisfied_alt_rounded,
  ),
  eyeCare(
    apiValue: 'EYE_CARE',
    label: 'Eye Care Center',
    shortLabel: 'Eye Care',
    icon: Icons.visibility_rounded,
  ),
  ayushCenter(
    apiValue: 'AYUSH_CENTER',
    label: 'Ayurveda & AYUSH',
    shortLabel: 'AYUSH',
    icon: Icons.spa_rounded,
  ),
  diagnosticLab(
    apiValue: 'DIAGNOSTIC_LAB',
    label: 'Diagnostic Lab',
    shortLabel: 'Lab',
    icon: Icons.biotech_rounded,
  ),
  scanCenter(
    apiValue: 'SCAN_CENTER',
    label: 'Scan & Imaging',
    shortLabel: 'Scan',
    icon: Icons.document_scanner_rounded,
  ),
  pharmacy(
    apiValue: 'PHARMACY',
    label: 'Pharmacy',
    shortLabel: 'Pharmacy',
    icon: Icons.local_pharmacy_rounded,
  ),
  emergencyCenter(
    apiValue: 'EMERGENCY_CENTER',
    label: 'Emergency Care',
    shortLabel: 'Emergency',
    icon: Icons.emergency_rounded,
  ),
  veterinaryClinic(
    apiValue: 'VETERINARY_CLINIC',
    label: 'Veterinary Clinic',
    shortLabel: 'Vet',
    icon: Icons.pets_rounded,
  ),
  homeCareAgency(
    apiValue: 'HOME_CARE_AGENCY',
    label: 'Home Care Agency',
    shortLabel: 'Home Care',
    icon: Icons.elderly_rounded,
  ),
  medicalEquipment(
    apiValue: 'MEDICAL_EQUIPMENT',
    label: 'Medical Equipment',
    shortLabel: 'Equipment',
    icon: Icons.wheelchair_pickup_rounded,
  );

  final String apiValue;
  final String label;
  final String shortLabel;
  final IconData icon;

  const MedFacilityType({
    required this.apiValue,
    required this.label,
    required this.shortLabel,
    required this.icon,
  });

  bool get isLabOrScan =>
      this == MedFacilityType.diagnosticLab ||
      this == MedFacilityType.scanCenter;

  bool get isPharmacy => this == MedFacilityType.pharmacy;

  bool get isServiceOnly =>
      this == MedFacilityType.diagnosticLab ||
      this == MedFacilityType.scanCenter ||
      this == MedFacilityType.pharmacy ||
      this == MedFacilityType.medicalEquipment ||
      this == MedFacilityType.homeCareAgency;

  static MedFacilityType fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final type in MedFacilityType.values) {
      if (type.apiValue == normalized) return type;
    }
    return MedFacilityType.clinic;
  }

  static MedFacilityType? tryParse(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final type in MedFacilityType.values) {
      if (type.apiValue == normalized) return type;
    }
    return null;
  }
}

/// Commute modes for road-based ETA & reachable slot calculation.
enum MedTransportMode {
  twoWheeler(
    apiValue: '2W',
    label: 'Two-Wheeler',
    shortLabel: '2W',
    icon: Icons.two_wheeler_rounded,
  ),
  car(
    apiValue: 'CAR',
    label: 'Car / Auto',
    shortLabel: 'Car',
    icon: Icons.directions_car_rounded,
  ),
  walk(
    apiValue: 'WALK',
    label: 'Walk',
    shortLabel: 'Walk',
    icon: Icons.directions_walk_rounded,
  );

  final String apiValue;
  final String label;
  final String shortLabel;
  final IconData icon;

  const MedTransportMode({
    required this.apiValue,
    required this.label,
    required this.shortLabel,
    required this.icon,
  });

  static MedTransportMode fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final mode in MedTransportMode.values) {
      if (mode.apiValue == normalized || mode.name.toUpperCase() == normalized) {
        return mode;
      }
    }
    return MedTransportMode.twoWheeler;
  }
}

enum MedBookingMode {
  timeSlot('TIME_SLOT', 'Time Slot'),
  tokenQueue('TOKEN_QUEUE', 'Live Token'),
  both('BOTH', 'Slot + Token');

  final String apiValue;
  final String label;

  const MedBookingMode(this.apiValue, this.label);

  static MedBookingMode fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final mode in MedBookingMode.values) {
      if (mode.apiValue == normalized) return mode;
    }
    return MedBookingMode.timeSlot;
  }
}

enum MedSessionPeriod {
  morning('MORNING', 'Morning'),
  afternoon('AFTERNOON', 'Afternoon'),
  evening('EVENING', 'Evening'),
  night('NIGHT', 'Night');

  final String apiValue;
  final String label;

  const MedSessionPeriod(this.apiValue, this.label);

  static MedSessionPeriod fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final session in MedSessionPeriod.values) {
      if (session.apiValue == normalized) return session;
    }
    return MedSessionPeriod.morning;
  }
}

enum MedAppointmentStatus {
  pending('PENDING', 'Pending'),
  confirmed('CONFIRMED', 'Confirmed'),
  checkedIn('CHECKED_IN', 'Checked In'),
  inConsultation('IN_CONSULTATION', 'In Consultation'),
  completed('COMPLETED', 'Completed'),
  cancelled('CANCELLED', 'Cancelled'),
  noShow('NO_SHOW', 'No Show'),
  rescheduled('RESCHEDULED', 'Rescheduled');

  final String apiValue;
  final String label;

  const MedAppointmentStatus(this.apiValue, this.label);

  bool get isUpcoming =>
      this == MedAppointmentStatus.pending ||
      this == MedAppointmentStatus.confirmed ||
      this == MedAppointmentStatus.checkedIn ||
      this == MedAppointmentStatus.inConsultation;

  bool get canCancel =>
      this == MedAppointmentStatus.pending ||
      this == MedAppointmentStatus.confirmed;

  static MedAppointmentStatus fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final status in MedAppointmentStatus.values) {
      if (status.apiValue == normalized) return status;
    }
    return MedAppointmentStatus.confirmed;
  }
}

enum MedServiceOrderType {
  labTest('LAB_TEST', 'Lab Test', Icons.biotech_rounded),
  pharmacyRx('PHARMACY_RX', 'Pharmacy Rx', Icons.local_pharmacy_rounded),
  equipmentRental(
    'EQUIPMENT_RENTAL',
    'Equipment Rental',
    Icons.wheelchair_pickup_rounded,
  ),
  homeCare('HOME_CARE', 'Home Care', Icons.elderly_rounded);

  final String apiValue;
  final String label;
  final IconData icon;

  const MedServiceOrderType(this.apiValue, this.label, this.icon);

  static MedServiceOrderType fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final type in MedServiceOrderType.values) {
      if (type.apiValue == normalized) return type;
    }
    return MedServiceOrderType.labTest;
  }
}

enum MedServiceOrderStatus {
  requested('REQUESTED', 'Requested'),
  quoted('QUOTED', 'Quoted'),
  confirmed('CONFIRMED', 'Confirmed'),
  inProgress('IN_PROGRESS', 'In Progress'),
  readyOrCompleted('READY_OR_COMPLETED', 'Ready / Completed'),
  cancelled('CANCELLED', 'Cancelled');

  final String apiValue;
  final String label;

  const MedServiceOrderStatus(this.apiValue, this.label);

  static MedServiceOrderStatus fromApi(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final status in MedServiceOrderStatus.values) {
      if (status.apiValue == normalized) return status;
    }
    return MedServiceOrderStatus.requested;
  }
}

enum BloodGroup {
  aPos('A_POS', 'A+'),
  aNeg('A_NEG', 'A-'),
  bPos('B_POS', 'B+'),
  bNeg('B_NEG', 'B-'),
  abPos('AB_POS', 'AB+'),
  abNeg('AB_NEG', 'AB-'),
  oPos('O_POS', 'O+'),
  oNeg('O_NEG', 'O-');

  final String apiValue;
  final String label;

  const BloodGroup(this.apiValue, this.label);

  static BloodGroup fromApi(String? raw) {
    return tryParse(raw) ?? BloodGroup.oPos;
  }

  static BloodGroup? tryParse(String? raw) {
    final normalized = (raw ?? '').trim().toUpperCase();
    for (final group in BloodGroup.values) {
      if (group.apiValue == normalized || group.label == normalized) {
        return group;
      }
    }
    return null;
  }
}

// ─── Shared User Summary ─────────────────────────────────────────────────

class MedUserSummary {
  final String id;
  final String displayName;
  final String handle;
  final String avatarUrl;
  final String phone;

  const MedUserSummary({
    required this.id,
    required this.displayName,
    this.handle = '',
    this.avatarUrl = '',
    this.phone = '',
  });

  factory MedUserSummary.fromJson(Map<String, dynamic> json) {
    return MedUserSummary(
      id: json['id']?.toString() ?? '',
      displayName: json['displayName']?.toString() ?? 'Member',
      handle: json['handle']?.toString() ?? '',
      avatarUrl: AppConfig.resolveMediaUrl(json['avatarUrl']?.toString() ?? ''),
      phone: json['phone']?.toString() ?? '',
    );
  }
}

// ─── ETA, Slots & Token Models ───────────────────────────────────────────

class MedEtaBreakdown {
  final int? twoWheelerMin;
  final int? carMin;
  final int? walkMin;
  final double? distanceKm;
  final String source;

  const MedEtaBreakdown({
    this.twoWheelerMin,
    this.carMin,
    this.walkMin,
    this.distanceKm,
    this.source = 'estimate',
  });

  int? minutesFor(MedTransportMode mode) => switch (mode) {
        MedTransportMode.twoWheeler => twoWheelerMin ?? carMin,
        MedTransportMode.car => carMin ?? twoWheelerMin,
        MedTransportMode.walk => walkMin,
      };

  String labelFor(MedTransportMode mode) {
    final min = minutesFor(mode);
    if (min == null) return '--';
    return '$min min';
  }

  factory MedEtaBreakdown.fromJson(Map<String, dynamic> json) {
    return MedEtaBreakdown(
      twoWheelerMin: _asInt(
        json['2W'] ??
            json['twoWheeler'] ??
            json['twoWheelerMin'] ??
            json['bikeMin'] ??
            json['bike'],
      ),
      carMin: _asInt(json['CAR'] ?? json['car'] ?? json['carMin']),
      walkMin: _asInt(json['WALK'] ?? json['walk'] ?? json['walkMin']),
      distanceKm: _asDouble(json['distanceKm'] ?? json['roadDistanceKm']),
      source: json['source']?.toString() ?? 'estimate',
    );
  }
}

class MedSlotPreview {
  final String? doctorId;
  final String? doctorName;
  final MedSessionPeriod session;
  final String startTime;
  final String endTime;
  final String displayLabel;
  final String? dateStr;
  final bool isAvailable;
  final bool isReachable;
  final String status;
  final int? tokenNumber;
  final MedBookingMode bookingMode;
  final double? consultationFee;

  const MedSlotPreview({
    this.doctorId,
    this.doctorName,
    this.session = MedSessionPeriod.morning,
    required this.startTime,
    this.endTime = '',
    this.displayLabel = '',
    this.dateStr,
    this.isAvailable = true,
    this.isReachable = true,
    this.status = 'AVAILABLE',
    this.tokenNumber,
    this.bookingMode = MedBookingMode.timeSlot,
    this.consultationFee,
  });

  String get label =>
      displayLabel.trim().isNotEmpty ? displayLabel.trim() : startTime;

  factory MedSlotPreview.fromJson(Map<String, dynamic> json) {
    final start =
        (json['startTime'] ?? json['slotStartTime'] ?? json['time'] ?? '')
            .toString();
    final end = (json['endTime'] ?? json['slotEndTime'] ?? '').toString();
    final rawLabel =
        (json['displayLabel'] ?? json['label'] ?? json['formattedTime'] ?? '')
            .toString();
    final rawStatus = (json['status'] ?? 'AVAILABLE').toString().toUpperCase();
    final available = json['isAvailable'] != null || json['available'] != null
        ? _asBool(json['isAvailable'] ?? json['available'], true)
        : rawStatus == 'AVAILABLE';
    final reachable = json['isReachable'] != null || json['reachable'] != null
        ? _asBool(json['isReachable'] ?? json['reachable'], true)
        : rawStatus != 'UNREACHABLE';

    return MedSlotPreview(
      doctorId: json['doctorId']?.toString(),
      doctorName: json['doctorName']?.toString(),
      session: MedSessionPeriod.fromApi(json['session']?.toString()),
      startTime: start,
      endTime: end,
      displayLabel: rawLabel.isNotEmpty ? rawLabel : start,
      dateStr: json['dateStr']?.toString() ?? json['appointmentDate']?.toString(),
      isAvailable: available,
      isReachable: reachable,
      status: rawStatus,
      tokenNumber: _asInt(json['tokenNumber']),
      bookingMode: MedBookingMode.fromApi(json['bookingMode']?.toString()),
      consultationFee: _asDouble(json['consultationFee']),
    );
  }
}

class MedTokenSummary {
  final int currentServingToken;
  final int? nextTokenNumber;
  final int totalIssued;
  final int maxTokens;
  final int waitingCount;
  final int estimatedWaitMin;
  final int delayMinutes;
  final MedBookingMode bookingMode;
  final MedSessionPeriod? session;
  final String statusLabel;

  const MedTokenSummary({
    this.currentServingToken = 0,
    this.nextTokenNumber,
    this.totalIssued = 0,
    this.maxTokens = 0,
    this.waitingCount = 0,
    this.estimatedWaitMin = 0,
    this.delayMinutes = 0,
    this.bookingMode = MedBookingMode.tokenQueue,
    this.session,
    this.statusLabel = '',
  });

  factory MedTokenSummary.fromJson(Map<String, dynamic> json) {
    return MedTokenSummary(
      currentServingToken: _asInt(
            json['currentServingToken'] ??
                json['currentToken'] ??
                json['nowServing'],
          ) ??
          0,
      nextTokenNumber: _asInt(
        json['nextTokenNumber'] ?? json['nextToken'] ?? json['nextAvailableToken'],
      ),
      totalIssued:
          _asInt(json['totalIssued'] ?? json['totalTokensIssued'] ?? json['issuedCount']) ??
              0,
      maxTokens: _asInt(json['maxTokens']) ?? 0,
      waitingCount: _asInt(json['waitingCount'] ?? json['queueLength']) ?? 0,
      estimatedWaitMin:
          _asInt(json['estimatedWaitMin'] ?? json['approxWaitMinutes']) ?? 0,
      delayMinutes: _asInt(json['delayMinutes']) ?? 0,
      bookingMode: MedBookingMode.fromApi(json['bookingMode']?.toString()),
      session: json['session'] != null
          ? MedSessionPeriod.fromApi(json['session']?.toString())
          : null,
      statusLabel: json['statusLabel']?.toString() ?? '',
    );
  }
}

class MedScheduleRuleModel {
  final String id;
  final String doctorId;
  final int dayOfWeek;
  final MedSessionPeriod session;
  final String startTime;
  final String endTime;
  final int slotDurationMin;
  final int maxTokens;
  final bool isActive;

  const MedScheduleRuleModel({
    this.id = '',
    this.doctorId = '',
    required this.dayOfWeek,
    this.session = MedSessionPeriod.morning,
    required this.startTime,
    required this.endTime,
    this.slotDurationMin = 15,
    this.maxTokens = 25,
    this.isActive = true,
  });

  Map<String, dynamic> toJson() => {
        if (id.isNotEmpty) 'id': id,
        'dayOfWeek': dayOfWeek,
        'session': session.apiValue,
        'startTime': startTime,
        'endTime': endTime,
        'slotDurationMin': slotDurationMin,
        'maxTokens': maxTokens,
        'isActive': isActive,
      };

  factory MedScheduleRuleModel.fromJson(Map<String, dynamic> json) {
    return MedScheduleRuleModel(
      id: json['id']?.toString() ?? '',
      doctorId: json['doctorId']?.toString() ?? '',
      dayOfWeek: _asInt(json['dayOfWeek']) ?? 1,
      session: MedSessionPeriod.fromApi(json['session']?.toString()),
      startTime: json['startTime']?.toString() ?? '09:00',
      endTime: json['endTime']?.toString() ?? '13:00',
      slotDurationMin: _asInt(json['slotDurationMin']) ?? 15,
      maxTokens: _asInt(json['maxTokens']) ?? 25,
      isActive: _asBool(json['isActive'], true),
    );
  }
}

class DoctorScheduleOverrideModel {
  final String id;
  final String doctorId;
  final String dateStr;
  final bool isClosed;
  final String? customStartTime;
  final String? customEndTime;
  final String reason;

  const DoctorScheduleOverrideModel({
    this.id = '',
    required this.doctorId,
    required this.dateStr,
    this.isClosed = false,
    this.customStartTime,
    this.customEndTime,
    this.reason = '',
  });

  factory DoctorScheduleOverrideModel.fromJson(Map<String, dynamic> json) {
    return DoctorScheduleOverrideModel(
      id: json['id']?.toString() ?? '',
      doctorId: json['doctorId']?.toString() ?? '',
      dateStr: json['dateStr']?.toString() ?? json['date']?.toString() ?? '',
      isClosed: _asBool(json['isClosed'], false),
      customStartTime: json['customStartTime']?.toString(),
      customEndTime: json['customEndTime']?.toString(),
      reason: json['reason']?.toString() ?? '',
    );
  }
}

class MedDoctorModel {
  final String id;
  final String facilityId;
  final String? userId;
  final String name;
  final String qualification;
  final MedSpecialty specialty;
  final String? councilRegNo;
  final int experienceYears;
  final double consultationFee;
  final double? followUpFee;
  final int followUpValidDays;
  final List<String> languages;
  final MedBookingMode bookingMode;
  final int slotDurationMin;
  final int currentServingToken;
  final int delayMinutes;
  final DateTime? delayUpdatedAt;
  final bool isAvailableToday;
  final String avatarUrl;
  final List<MedScheduleRuleModel> schedules;
  final List<DoctorScheduleOverrideModel> overrides;
  final int freeSlotsToday;
  final int reachableSlotsCount;
  final MedSlotPreview? nextAvailableSlot;
  final MedTokenSummary? tokenSummary;
  final String todayHoursLabel;
  final bool isConsultingNow;

  const MedDoctorModel({
    required this.id,
    required this.facilityId,
    this.userId,
    required this.name,
    this.qualification = '',
    required this.specialty,
    this.councilRegNo,
    this.experienceYears = 1,
    this.consultationFee = 300,
    this.followUpFee,
    this.followUpValidDays = 7,
    this.languages = const ['Malayalam', 'English'],
    this.bookingMode = MedBookingMode.timeSlot,
    this.slotDurationMin = 15,
    this.currentServingToken = 0,
    this.delayMinutes = 0,
    this.delayUpdatedAt,
    this.isAvailableToday = true,
    this.avatarUrl = '',
    this.schedules = const [],
    this.overrides = const [],
    this.freeSlotsToday = 0,
    this.reachableSlotsCount = 0,
    this.nextAvailableSlot,
    this.tokenSummary,
    this.todayHoursLabel = '',
    this.isConsultingNow = false,
  });

  String get feeLabel => formatMedFee(consultationFee);
  String get languagesLabel => languages.join(', ');

  factory MedDoctorModel.fromJson(Map<String, dynamic> json) {
    final parsedLangs = _asStringList(json['languages']);
    final tokenMap = _asMap(json['tokenSummary']);
    final nextSlotMap = _asMap(json['nextAvailableSlot']);

    return MedDoctorModel(
      id: json['id']?.toString() ?? '',
      facilityId: json['facilityId']?.toString() ?? '',
      userId: json['userId']?.toString(),
      name: json['name']?.toString() ?? 'Doctor',
      qualification: json['qualification']?.toString() ?? '',
      specialty: MedSpecialty.fromApi(json['specialty']?.toString()),
      councilRegNo: json['councilRegNo']?.toString(),
      experienceYears: _asInt(json['experienceYears']) ?? 1,
      consultationFee: _asDouble(json['consultationFee']) ?? 300.0,
      followUpFee: _asDouble(json['followUpFee']),
      followUpValidDays: _asInt(json['followUpValidDays']) ?? 7,
      languages: parsedLangs.isNotEmpty
          ? parsedLangs
          : const ['Malayalam', 'English'],
      bookingMode: MedBookingMode.fromApi(json['bookingMode']?.toString()),
      slotDurationMin: _asInt(json['slotDurationMin']) ?? 15,
      currentServingToken: _asInt(json['currentServingToken']) ?? 0,
      delayMinutes: _asInt(json['delayMinutes']) ?? 0,
      delayUpdatedAt: _parseNullableDate(json['delayUpdatedAt']),
      isAvailableToday: _asBool(json['isAvailableToday'], true),
      avatarUrl: AppConfig.resolveMediaUrl(json['avatarUrl']?.toString() ?? ''),
      schedules: _asList(json['schedules'])
          .map(_asMap)
          .whereType<Map<String, dynamic>>()
          .map(MedScheduleRuleModel.fromJson)
          .toList(),
      overrides: _asList(json['overrides'])
          .map(_asMap)
          .whereType<Map<String, dynamic>>()
          .map(DoctorScheduleOverrideModel.fromJson)
          .toList(),
      freeSlotsToday:
          _asInt(json['freeSlotsToday'] ?? json['totalFreeSlotsToday']) ?? 0,
      reachableSlotsCount: _asInt(json['reachableSlotsCount']) ?? 0,
      nextAvailableSlot:
          nextSlotMap != null ? MedSlotPreview.fromJson(nextSlotMap) : null,
      tokenSummary:
          tokenMap != null ? MedTokenSummary.fromJson(tokenMap) : null,
      todayHoursLabel: json['todayHoursLabel']?.toString() ?? '',
      isConsultingNow: _asBool(json['isConsultingNow'], false),
    );
  }
}

class MedFacilityReviewModel {
  final String id;
  final String facilityId;
  final String appointmentId;
  final String userId;
  final int overallRating;
  final int waitTimeAccuracy;
  final int cleanliness;
  final String comment;
  final DateTime createdAt;
  final MedUserSummary? user;

  const MedFacilityReviewModel({
    required this.id,
    required this.facilityId,
    required this.appointmentId,
    required this.userId,
    required this.overallRating,
    this.waitTimeAccuracy = 5,
    this.cleanliness = 5,
    this.comment = '',
    required this.createdAt,
    this.user,
  });

  factory MedFacilityReviewModel.fromJson(Map<String, dynamic> json) {
    final userMap = _asMap(json['user']);
    return MedFacilityReviewModel(
      id: json['id']?.toString() ?? '',
      facilityId: json['facilityId']?.toString() ?? '',
      appointmentId: json['appointmentId']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      overallRating: _asInt(json['overallRating']) ?? 5,
      waitTimeAccuracy: _asInt(json['waitTimeAccuracy']) ?? 5,
      cleanliness: _asInt(json['cleanliness']) ?? 5,
      comment: json['comment']?.toString() ?? '',
      createdAt: _parseDate(json['createdAt']),
      user: userMap != null ? MedUserSummary.fromJson(userMap) : null,
    );
  }
}

class DiagnosticTestModel {
  final String id;
  final String facilityId;
  final String testName;
  final String category;
  final double price;
  final bool fastingRequired;
  final int reportTurnaroundHours;
  final bool homeCollectionAvailable;
  final double homeCollectionFee;
  final DateTime createdAt;
  final String? facilityName;
  final String? facilityLocality;
  final String? facilityAddress;
  final String? facilityPhone;
  final double? facilityLat;
  final double? facilityLng;
  final double? distanceKm;
  final MedEtaBreakdown? etaMinutes;
  final MedFacilityModel? facility;

  const DiagnosticTestModel({
    required this.id,
    required this.facilityId,
    required this.testName,
    this.category = 'BLOOD',
    required this.price,
    this.fastingRequired = false,
    this.reportTurnaroundHours = 6,
    this.homeCollectionAvailable = true,
    this.homeCollectionFee = 0,
    required this.createdAt,
    this.facilityName,
    this.facilityLocality,
    this.facilityAddress,
    this.facilityPhone,
    this.facilityLat,
    this.facilityLng,
    this.distanceKm,
    this.etaMinutes,
    this.facility,
  });

  String get priceLabel => formatMedFee(price, fallback: 'Price on inquiry');

  factory DiagnosticTestModel.fromJson(Map<String, dynamic> json) {
    final facilityMap = _asMap(json['facility']);
    final etaMap = _asMap(json['etaMinutes'] ?? json['etaBreakdown']);
    return DiagnosticTestModel(
      id: json['id']?.toString() ?? '',
      facilityId: json['facilityId']?.toString() ?? facilityMap?['id']?.toString() ?? '',
      testName: json['testName']?.toString() ?? '',
      category: json['category']?.toString() ?? 'BLOOD',
      price: _asDouble(json['price']) ?? 0.0,
      fastingRequired: _asBool(json['fastingRequired'], false),
      reportTurnaroundHours: _asInt(json['reportTurnaroundHours']) ?? 6,
      homeCollectionAvailable: _asBool(json['homeCollectionAvailable'], true),
      homeCollectionFee: _asDouble(json['homeCollectionFee']) ?? 0.0,
      createdAt: _parseDate(json['createdAt']),
      facilityName:
          json['facilityName']?.toString() ?? facilityMap?['name']?.toString(),
      facilityLocality: json['facilityLocality']?.toString() ??
          facilityMap?['locality']?.toString(),
      facilityAddress: json['facilityAddress']?.toString() ??
          facilityMap?['address']?.toString(),
      facilityPhone:
          json['facilityPhone']?.toString() ?? facilityMap?['phone']?.toString(),
      facilityLat: _asDouble(json['facilityLat'] ?? facilityMap?['lat']),
      facilityLng: _asDouble(json['facilityLng'] ?? facilityMap?['lng']),
      distanceKm: _asDouble(json['distanceKm'] ?? facilityMap?['distanceKm']),
      etaMinutes: etaMap != null ? MedEtaBreakdown.fromJson(etaMap) : null,
      facility:
          facilityMap != null ? MedFacilityModel.fromJson(facilityMap) : null,
    );
  }
}

// ─── Facility Model ──────────────────────────────────────────────────────

class MedFacilityModel {
  final String id;
  final String ownerId;
  final String name;
  final MedFacilityType facilityType;
  final MedSpecialty primarySpecialty;
  final List<MedSpecialty> specialties;
  final String? registrationNo;
  final String description;
  final String address;
  final String locality;
  final String district;
  final String timezone;
  final double lat;
  final double lng;
  final String? phone;
  final String? whatsappPhone;
  final List<String> photos;
  final List<String> amenities;
  final bool is24x7;
  final bool emergencySupported;
  final bool homeVisitSupported;
  final bool? isOpenOverride;
  final bool isVerified;
  final double rating;
  final int reviewCount;
  final int appointmentsCount;
  final DateTime createdAt;
  final DateTime updatedAt;
  final double? distanceKm;
  final MedEtaBreakdown? etaMinutes;
  final int? selectedEtaMin;
  final String consultingStatus;
  final bool isOpenNow;
  final bool isSaved;
  final String todayHoursLabel;
  final String? nextOpensAt;
  final int totalFreeSlotsToday;
  final int reachableSlotsCount;
  final double? startingFee;
  final MedSlotPreview? nextAvailableSlot;
  final List<MedSlotPreview> previewSlots;
  final MedTokenSummary? tokenSummary;
  final List<MedDoctorModel> doctors;
  final List<MedFacilityReviewModel> reviews;
  final List<DiagnosticTestModel> labCatalog;
  final MedUserSummary? owner;

  const MedFacilityModel({
    required this.id,
    required this.ownerId,
    required this.name,
    this.facilityType = MedFacilityType.clinic,
    this.primarySpecialty = MedSpecialty.generalPhysician,
    this.specialties = const [],
    this.registrationNo,
    this.description = '',
    this.address = '',
    this.locality = '',
    this.district = '',
    this.timezone = 'Asia/Kolkata',
    required this.lat,
    required this.lng,
    this.phone,
    this.whatsappPhone,
    this.photos = const [],
    this.amenities = const [],
    this.is24x7 = false,
    this.emergencySupported = false,
    this.homeVisitSupported = false,
    this.isOpenOverride,
    this.isVerified = false,
    this.rating = 5.0,
    this.reviewCount = 0,
    this.appointmentsCount = 0,
    required this.createdAt,
    required this.updatedAt,
    this.distanceKm,
    this.etaMinutes,
    this.selectedEtaMin,
    this.consultingStatus = 'CLOSED',
    this.isOpenNow = false,
    this.isSaved = false,
    this.todayHoursLabel = '',
    this.nextOpensAt,
    this.totalFreeSlotsToday = 0,
    this.reachableSlotsCount = 0,
    this.startingFee,
    this.nextAvailableSlot,
    this.previewSlots = const [],
    this.tokenSummary,
    this.doctors = const [],
    this.reviews = const [],
    this.labCatalog = const [],
    this.owner,
  });

  LatLng get coordinates => LatLng(lat, lng);

  int? etaFor(MedTransportMode mode) =>
      etaMinutes?.minutesFor(mode) ?? selectedEtaMin;

  String get startingFeeLabel => formatMedFee(
        startingFee ?? (doctors.isNotEmpty ? doctors.first.consultationFee : null),
        fallback: 'Walk-in / Inquiry',
      );

  String get distanceLabel {
    final km = distanceKm;
    if (km == null) return '';
    if (km < 1) return '${(km * 1000).round()} m';
    return '${km.toStringAsFixed(1)} km';
  }

  MedFacilityModel copyWith({
    bool? isSaved,
    bool? isOpenOverride,
    bool clearOpenOverride = false,
    bool? isOpenNow,
    String? consultingStatus,
    int? selectedEtaMin,
    MedEtaBreakdown? etaMinutes,
    List<MedDoctorModel>? doctors,
    List<MedFacilityReviewModel>? reviews,
    List<DiagnosticTestModel>? labCatalog,
  }) {
    return MedFacilityModel(
      id: id,
      ownerId: ownerId,
      name: name,
      facilityType: facilityType,
      primarySpecialty: primarySpecialty,
      specialties: specialties,
      registrationNo: registrationNo,
      description: description,
      address: address,
      locality: locality,
      district: district,
      timezone: timezone,
      lat: lat,
      lng: lng,
      phone: phone,
      whatsappPhone: whatsappPhone,
      photos: photos,
      amenities: amenities,
      is24x7: is24x7,
      emergencySupported: emergencySupported,
      homeVisitSupported: homeVisitSupported,
      isOpenOverride:
          clearOpenOverride ? null : (isOpenOverride ?? this.isOpenOverride),
      isVerified: isVerified,
      rating: rating,
      reviewCount: reviewCount,
      appointmentsCount: appointmentsCount,
      createdAt: createdAt,
      updatedAt: updatedAt,
      distanceKm: distanceKm,
      etaMinutes: etaMinutes ?? this.etaMinutes,
      selectedEtaMin: selectedEtaMin ?? this.selectedEtaMin,
      consultingStatus: consultingStatus ?? this.consultingStatus,
      isOpenNow: isOpenNow ?? this.isOpenNow,
      isSaved: isSaved ?? this.isSaved,
      todayHoursLabel: todayHoursLabel,
      nextOpensAt: nextOpensAt,
      totalFreeSlotsToday: totalFreeSlotsToday,
      reachableSlotsCount: reachableSlotsCount,
      startingFee: startingFee,
      nextAvailableSlot: nextAvailableSlot,
      previewSlots: previewSlots,
      tokenSummary: tokenSummary,
      doctors: doctors ?? this.doctors,
      reviews: reviews ?? this.reviews,
      labCatalog: labCatalog ?? this.labCatalog,
      owner: owner,
    );
  }

  factory MedFacilityModel.fromJson(Map<String, dynamic> json) {
    final primarySpec = MedSpecialty.fromApi(
      json['primarySpecialty']?.toString(),
    );
    final rawSpecialties = _asStringList(json['specialties'])
        .map(MedSpecialty.tryParse)
        .whereType<MedSpecialty>()
        .toList();
    if (!rawSpecialties.contains(primarySpec)) {
      rawSpecialties.insert(0, primarySpec);
    }

    final etaRaw = json['etaBreakdown'] ??
        json['eta'] ??
        (json['etaMinutes'] is Map ? json['etaMinutes'] : null);
    MedEtaBreakdown? parsedEta;
    int? parsedSelectedEta = _asInt(
      json['selectedEtaMin'] ??
          (json['etaMinutes'] is num ? json['etaMinutes'] : null),
    );
    final etaMap = _asMap(etaRaw);
    if (etaMap != null) {
      parsedEta = MedEtaBreakdown.fromJson(etaMap);
    } else if (parsedSelectedEta != null) {
      parsedEta = MedEtaBreakdown(
        twoWheelerMin: parsedSelectedEta,
        carMin: parsedSelectedEta,
        walkMin: parsedSelectedEta * 3,
      );
    }

    final nextSlotMap = _asMap(json['nextAvailableSlot']);
    final tokenMap = _asMap(json['tokenSummary']);
    final ownerMap = _asMap(json['owner']);

    final rawStatus = (json['consultingStatus'] ?? '').toString().trim();
    final is24x7 = _asBool(json['is24x7'], false);
    final isOpenOverride =
        json['isOpenOverride'] == null ? null : _asBool(json['isOpenOverride']);
    final inferredOpen = json['isOpenNow'] != null
        ? _asBool(json['isOpenNow'])
        : (isOpenOverride ??
            (is24x7 ||
                rawStatus.toUpperCase().contains('OPEN') ||
                rawStatus.toUpperCase().contains('CONSULT')));

    final parsedDoctors = _asList(json['doctors'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedDoctorModel.fromJson)
        .toList();

    final parsedReviews = _asList(json['reviews'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedFacilityReviewModel.fromJson)
        .toList();

    final parsedLabCatalog = _asList(json['labCatalog'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(DiagnosticTestModel.fromJson)
        .toList();

    final parsedPreviewSlots = _asList(json['previewSlots'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedSlotPreview.fromJson)
        .toList();

    return MedFacilityModel(
      id: json['id']?.toString() ?? '',
      ownerId: json['ownerId']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Medical Center',
      facilityType: MedFacilityType.fromApi(json['facilityType']?.toString()),
      primarySpecialty: primarySpec,
      specialties: rawSpecialties,
      registrationNo: json['registrationNo']?.toString(),
      description: json['description']?.toString() ?? '',
      address: json['address']?.toString() ?? '',
      locality: json['locality']?.toString() ?? '',
      district: json['district']?.toString() ?? '',
      timezone: json['timezone']?.toString() ?? 'Asia/Kolkata',
      lat: _asDouble(json['lat']) ?? 0.0,
      lng: _asDouble(json['lng']) ?? 0.0,
      phone: json['phone']?.toString(),
      whatsappPhone: json['whatsappPhone']?.toString(),
      photos: _asMediaList(json['photos']),
      amenities: _asStringList(json['amenities']),
      is24x7: is24x7,
      emergencySupported: _asBool(json['emergencySupported'], false),
      homeVisitSupported: _asBool(json['homeVisitSupported'], false),
      isOpenOverride: isOpenOverride,
      isVerified: _asBool(json['isVerified'], false),
      rating: _asDouble(json['rating']) ?? 5.0,
      reviewCount: _asInt(json['reviewCount']) ?? parsedReviews.length,
      appointmentsCount: _asInt(json['appointmentsCount']) ?? 0,
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      distanceKm: _asDouble(json['distanceKm']),
      etaMinutes: parsedEta,
      selectedEtaMin: parsedSelectedEta,
      consultingStatus: rawStatus.isNotEmpty
          ? rawStatus
          : (inferredOpen ? 'OPEN' : 'CLOSED'),
      isOpenNow: inferredOpen,
      isSaved: _asBool(json['isSaved'], false),
      todayHoursLabel: json['todayHoursLabel']?.toString() ?? '',
      nextOpensAt: json['nextOpensAt']?.toString(),
      totalFreeSlotsToday: _asInt(json['totalFreeSlotsToday']) ?? 0,
      reachableSlotsCount: _asInt(json['reachableSlotsCount']) ?? 0,
      startingFee: _asDouble(json['startingFee'] ?? json['minConsultationFee']),
      nextAvailableSlot:
          nextSlotMap != null ? MedSlotPreview.fromJson(nextSlotMap) : null,
      previewSlots: parsedPreviewSlots,
      tokenSummary:
          tokenMap != null ? MedTokenSummary.fromJson(tokenMap) : null,
      doctors: parsedDoctors,
      reviews: parsedReviews,
      labCatalog: parsedLabCatalog,
      owner: ownerMap != null ? MedUserSummary.fromJson(ownerMap) : null,
    );
  }
}

// ─── Route Polyline & ETA Result ─────────────────────────────────────────

class MedRouteEtaResult {
  final double roadDistanceKm;
  final int durationMin;
  final List<LatLng> polylineCoords;
  final String source;
  final MedTransportMode? transport;
  final MedEtaBreakdown? etaBreakdown;

  const MedRouteEtaResult({
    required this.roadDistanceKm,
    required this.durationMin,
    this.polylineCoords = const [],
    this.source = 'osrm',
    this.transport,
    this.etaBreakdown,
  });

  factory MedRouteEtaResult.fromJson(Map<String, dynamic> json) {
    final distanceMeters = _asDouble(json['distance_m'] ?? json['distanceMeters']);
    final parsedKm = _asDouble(
          json['roadDistanceKm'] ?? json['distanceKm'],
        ) ??
        (distanceMeters != null ? (distanceMeters / 1000.0) : 0.0);

    final durationSec = _asDouble(json['duration_s'] ?? json['durationSeconds']);
    final parsedMin = _asInt(
          json['durationMin'] ?? json['etaMin'] ?? json['durationMinutes'],
        ) ??
        (durationSec != null ? (durationSec / 60.0).ceil() : 0);

    final rawPolyline = json['polylineCoords'] ?? json['points'] ?? json['polyline'];
    final rawGeoJsonCoords =
        json['coordinates'] ?? _asMap(json['geometry'])?['coordinates'];
    final isGeoJsonOrder =
        rawPolyline == null && rawGeoJsonCoords != null && json['coordinateOrder'] != 'lat_lng';

    final coordsSource = _asList(rawPolyline ?? rawGeoJsonCoords);
    final coords = <LatLng>[];
    for (final pt in coordsSource) {
      if (pt is Map) {
        final lat = _asDouble(pt['lat'] ?? pt['latitude']);
        final lng = _asDouble(pt['lng'] ?? pt['lon'] ?? pt['longitude']);
        if (lat != null && lng != null) {
          coords.add(LatLng(lat, lng));
        }
      } else if (pt is List && pt.length >= 2) {
        final a = _asDouble(pt[0]);
        final b = _asDouble(pt[1]);
        if (a != null && b != null) {
          if (isGeoJsonOrder) {
            if (b.abs() > 90 && a.abs() <= 90) {
              coords.add(LatLng(a, b));
            } else {
              coords.add(LatLng(b, a));
            }
          } else {
            if (a.abs() > 90 && b.abs() <= 90) {
              coords.add(LatLng(b, a));
            } else {
              coords.add(LatLng(a, b));
            }
          }
        }
      }
    }

    final breakdownMap = _asMap(json['etaBreakdown'] ?? json['etaMinutes']);

    return MedRouteEtaResult(
      roadDistanceKm: parsedKm,
      durationMin: parsedMin,
      polylineCoords: coords,
      source: json['source']?.toString() ?? 'osrm',
      transport: json['transport'] != null
          ? MedTransportMode.fromApi(json['transport']?.toString())
          : null,
      etaBreakdown:
          breakdownMap != null ? MedEtaBreakdown.fromJson(breakdownMap) : null,
    );
  }
}

// ─── Full Doctor Slot Matrix ──────────────────────────────────────────────

class MedSlotEntry {
  final String slotKey;
  final String dateStr;
  final MedSessionPeriod session;
  final String startTime;
  final String endTime;
  final String displayLabel;
  final String status;
  final bool isAvailable;
  final bool isBooked;
  final bool isPast;
  final bool isReachable;
  final int? tokenNumber;
  final String? estimatedTurnTime;
  final String? reachabilityNote;

  const MedSlotEntry({
    this.slotKey = '',
    this.dateStr = '',
    this.session = MedSessionPeriod.morning,
    required this.startTime,
    this.endTime = '',
    this.displayLabel = '',
    this.status = 'AVAILABLE',
    this.isAvailable = true,
    this.isBooked = false,
    this.isPast = false,
    this.isReachable = true,
    this.tokenNumber,
    this.estimatedTurnTime,
    this.reachabilityNote,
  });

  String get label =>
      displayLabel.trim().isNotEmpty ? displayLabel.trim() : startTime;

  factory MedSlotEntry.fromJson(Map<String, dynamic> json) {
    final start =
        (json['startTime'] ?? json['slotStartTime'] ?? json['time'] ?? '')
            .toString();
    final end = (json['endTime'] ?? json['slotEndTime'] ?? '').toString();
    final rawLabel =
        (json['displayLabel'] ?? json['label'] ?? json['formattedTime'] ?? '')
            .toString();
    final rawStatus = (json['status'] ?? 'AVAILABLE').toString().toUpperCase();
    final booked = json['isBooked'] != null
        ? _asBool(json['isBooked'])
        : rawStatus == 'BOOKED';
    final past = json['isPast'] != null
        ? _asBool(json['isPast'])
        : rawStatus == 'PAST';
    final available = json['isAvailable'] != null
        ? _asBool(json['isAvailable'])
        : (rawStatus == 'AVAILABLE' && !booked && !past);
    final reachable = json['isReachable'] != null || json['reachable'] != null
        ? _asBool(json['isReachable'] ?? json['reachable'], true)
        : rawStatus != 'UNREACHABLE';

    return MedSlotEntry(
      slotKey: json['slotKey']?.toString() ?? '${json['dateStr'] ?? ''}_$start',
      dateStr: json['dateStr']?.toString() ?? json['date']?.toString() ?? '',
      session: MedSessionPeriod.fromApi(json['session']?.toString()),
      startTime: start,
      endTime: end,
      displayLabel: rawLabel.isNotEmpty ? rawLabel : start,
      status: rawStatus,
      isAvailable: available,
      isBooked: booked,
      isPast: past,
      isReachable: reachable,
      tokenNumber: _asInt(json['tokenNumber']),
      estimatedTurnTime: json['estimatedTurnTime']?.toString(),
      reachabilityNote: json['reachabilityNote']?.toString(),
    );
  }
}

class DoctorSlotsMatrix {
  final String facilityId;
  final String doctorId;
  final String dateStr;
  final MedTransportMode transport;
  final int? travelEtaMin;
  final MedBookingMode bookingMode;
  final bool isClosed;
  final String? closedReason;
  final int delayMinutes;
  final int currentServingToken;
  final MedDoctorModel? doctor;
  final MedTokenSummary? tokenSummary;
  final List<MedSlotEntry> slots;

  const DoctorSlotsMatrix({
    this.facilityId = '',
    required this.doctorId,
    required this.dateStr,
    this.transport = MedTransportMode.twoWheeler,
    this.travelEtaMin,
    this.bookingMode = MedBookingMode.timeSlot,
    this.isClosed = false,
    this.closedReason,
    this.delayMinutes = 0,
    this.currentServingToken = 0,
    this.doctor,
    this.tokenSummary,
    this.slots = const [],
  });

  Map<MedSessionPeriod, List<MedSlotEntry>> get sessions {
    final grouped = <MedSessionPeriod, List<MedSlotEntry>>{};
    for (final slot in slots) {
      grouped.putIfAbsent(slot.session, () => []).add(slot);
    }
    return grouped;
  }

  int get availableCount => slots.where((s) => s.isAvailable).length;

  int get reachableCount =>
      slots.where((s) => s.isAvailable && s.isReachable).length;

  MedSlotEntry? get nextAvailableSlot {
    for (final slot in slots) {
      if (slot.isAvailable && slot.isReachable) return slot;
    }
    for (final slot in slots) {
      if (slot.isAvailable) return slot;
    }
    return null;
  }

  factory DoctorSlotsMatrix.fromJson(Map<String, dynamic> json) {
    final docMap = _asMap(json['doctor']);
    final tokenMap = _asMap(json['tokenSummary']);
    final rawSlots = _asList(json['slots'] ?? json['items'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedSlotEntry.fromJson)
        .toList();

    return DoctorSlotsMatrix(
      facilityId: json['facilityId']?.toString() ??
          docMap?['facilityId']?.toString() ??
          '',
      doctorId: json['doctorId']?.toString() ??
          docMap?['id']?.toString() ??
          '',
      dateStr: json['dateStr']?.toString() ?? json['date']?.toString() ?? '',
      transport: MedTransportMode.fromApi(json['transport']?.toString()),
      travelEtaMin: _asInt(json['travelEtaMin'] ?? json['etaMin']),
      bookingMode: MedBookingMode.fromApi(
        json['bookingMode']?.toString() ?? docMap?['bookingMode']?.toString(),
      ),
      isClosed: _asBool(json['isClosed'], false),
      closedReason: json['closedReason']?.toString(),
      delayMinutes: _asInt(json['delayMinutes'] ?? docMap?['delayMinutes']) ?? 0,
      currentServingToken: _asInt(
            json['currentServingToken'] ?? docMap?['currentServingToken'],
          ) ??
          0,
      doctor: docMap != null ? MedDoctorModel.fromJson(docMap) : null,
      tokenSummary:
          tokenMap != null ? MedTokenSummary.fromJson(tokenMap) : null,
      slots: rawSlots,
    );
  }
}

// ─── Family Members, Appointments & Prescriptions ────────────────────────

class PatientMemberModel {
  final String id;
  final String userId;
  final String name;
  final String relation;
  final int? age;
  final String? gender;
  final BloodGroup? bloodGroup;
  final String? phone;
  final String allergies;
  final String chronicConditions;
  final bool isDefault;
  final DateTime createdAt;
  final DateTime updatedAt;

  const PatientMemberModel({
    required this.id,
    this.userId = '',
    required this.name,
    this.relation = 'Self',
    this.age,
    this.gender,
    this.bloodGroup,
    this.phone,
    this.allergies = '',
    this.chronicConditions = '',
    this.isDefault = false,
    required this.createdAt,
    required this.updatedAt,
  });

  factory PatientMemberModel.fromJson(Map<String, dynamic> json) {
    return PatientMemberModel(
      id: json['id']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      name: json['name']?.toString() ?? 'Family Member',
      relation: json['relation']?.toString() ?? 'Self',
      age: _asInt(json['age']),
      gender: json['gender']?.toString(),
      bloodGroup: BloodGroup.tryParse(json['bloodGroup']?.toString()),
      phone: json['phone']?.toString(),
      allergies: json['allergies']?.toString() ?? '',
      chronicConditions: json['chronicConditions']?.toString() ?? '',
      isDefault: _asBool(json['isDefault'], false),
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
    );
  }
}

class MedMedicineItem {
  final String name;
  final String dosage;
  final String frequency;
  final String duration;
  final String instructions;

  const MedMedicineItem({
    required this.name,
    this.dosage = '',
    this.frequency = '',
    this.duration = '',
    this.instructions = '',
  });

  Map<String, dynamic> toJson() => {
        'name': name,
        if (dosage.isNotEmpty) 'dosage': dosage,
        if (frequency.isNotEmpty) 'frequency': frequency,
        if (duration.isNotEmpty) 'duration': duration,
        if (instructions.isNotEmpty) 'instructions': instructions,
      };

  factory MedMedicineItem.fromDynamic(dynamic raw) {
    final map = _asMap(raw);
    if (map != null) {
      return MedMedicineItem(
        name: map['name']?.toString() ?? map['medicine']?.toString() ?? '',
        dosage: map['dosage']?.toString() ?? map['dose']?.toString() ?? '',
        frequency: map['frequency']?.toString() ?? '',
        duration: map['duration']?.toString() ?? '',
        instructions: map['instructions']?.toString() ?? '',
      );
    }
    return MedMedicineItem(name: raw?.toString() ?? '');
  }
}

class MedAppointmentModel {
  final String id;
  final String bookingCode;
  final String facilityId;
  final String doctorId;
  final String? userId;
  final String? patientMemberId;
  final bool isWalkIn;
  final String patientName;
  final String patientPhone;
  final int? patientAge;
  final String? patientGender;
  final String appointmentDate;
  final MedSessionPeriod session;
  final String slotStartTime;
  final String slotEndTime;
  final MedBookingMode bookingMode;
  final int? tokenNumber;
  final String symptomsNote;
  final double consultationFee;
  final int? estimatedReachMin;
  final MedAppointmentStatus status;
  final String? prescriptionUrl;
  final String diagnosisSummary;
  final List<MedMedicineItem> medicines;
  final DateTime? followUpDate;
  final String? cancelReason;
  final DateTime? checkedInAt;
  final DateTime? completedAt;
  final DateTime createdAt;
  final DateTime updatedAt;
  final MedFacilityModel? facility;
  final MedDoctorModel? doctor;
  final PatientMemberModel? patientMember;
  final MedFacilityReviewModel? review;
  final int? queueAheadCount;
  final int? estimatedWaitMin;

  const MedAppointmentModel({
    required this.id,
    this.bookingCode = '',
    required this.facilityId,
    required this.doctorId,
    this.userId,
    this.patientMemberId,
    this.isWalkIn = false,
    required this.patientName,
    this.patientPhone = '',
    this.patientAge,
    this.patientGender,
    required this.appointmentDate,
    this.session = MedSessionPeriod.morning,
    required this.slotStartTime,
    this.slotEndTime = '',
    this.bookingMode = MedBookingMode.timeSlot,
    this.tokenNumber,
    this.symptomsNote = '',
    this.consultationFee = 300,
    this.estimatedReachMin,
    this.status = MedAppointmentStatus.confirmed,
    this.prescriptionUrl,
    this.diagnosisSummary = '',
    this.medicines = const [],
    this.followUpDate,
    this.cancelReason,
    this.checkedInAt,
    this.completedAt,
    required this.createdAt,
    required this.updatedAt,
    this.facility,
    this.doctor,
    this.patientMember,
    this.review,
    this.queueAheadCount,
    this.estimatedWaitMin,
  });

  bool get hasPrescription =>
      (prescriptionUrl != null && prescriptionUrl!.isNotEmpty) ||
      diagnosisSummary.trim().isNotEmpty ||
      medicines.isNotEmpty;

  factory MedAppointmentModel.fromJson(Map<String, dynamic> json) {
    final facilityMap = _asMap(json['facility']);
    final doctorMap = _asMap(json['doctor']);
    final memberMap = _asMap(json['patientMember']);
    final reviewMap = _asMap(json['review']);
    final rawRx = json['prescriptionUrl']?.toString() ?? '';
    final resolvedRx = rawRx.isNotEmpty ? AppConfig.resolveMediaUrl(rawRx) : null;

    return MedAppointmentModel(
      id: json['id']?.toString() ?? '',
      bookingCode: json['bookingCode']?.toString() ?? '',
      facilityId: json['facilityId']?.toString() ?? '',
      doctorId: json['doctorId']?.toString() ?? '',
      userId: json['userId']?.toString(),
      patientMemberId: json['patientMemberId']?.toString(),
      isWalkIn: _asBool(json['isWalkIn'], false),
      patientName: json['patientName']?.toString() ?? 'Patient',
      patientPhone: json['patientPhone']?.toString() ?? '',
      patientAge: _asInt(json['patientAge']),
      patientGender: json['patientGender']?.toString(),
      appointmentDate: json['appointmentDate']?.toString() ?? '',
      session: MedSessionPeriod.fromApi(json['session']?.toString()),
      slotStartTime: json['slotStartTime']?.toString() ?? '',
      slotEndTime: json['slotEndTime']?.toString() ?? '',
      bookingMode: MedBookingMode.fromApi(json['bookingMode']?.toString()),
      tokenNumber: _asInt(json['tokenNumber']),
      symptomsNote: json['symptomsNote']?.toString() ?? '',
      consultationFee: _asDouble(json['consultationFee']) ?? 300.0,
      estimatedReachMin: _asInt(json['estimatedReachMin']),
      status: MedAppointmentStatus.fromApi(json['status']?.toString()),
      prescriptionUrl: resolvedRx,
      diagnosisSummary: json['diagnosisSummary']?.toString() ?? '',
      medicines: _asList(json['medicinesJson'] ?? json['medicines'])
          .map(MedMedicineItem.fromDynamic)
          .where((m) => m.name.trim().isNotEmpty)
          .toList(),
      followUpDate: _parseNullableDate(json['followUpDate']),
      cancelReason: json['cancelReason']?.toString(),
      checkedInAt: _parseNullableDate(json['checkedInAt']),
      completedAt: _parseNullableDate(json['completedAt']),
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      facility:
          facilityMap != null ? MedFacilityModel.fromJson(facilityMap) : null,
      doctor: doctorMap != null ? MedDoctorModel.fromJson(doctorMap) : null,
      patientMember:
          memberMap != null ? PatientMemberModel.fromJson(memberMap) : null,
      review:
          reviewMap != null ? MedFacilityReviewModel.fromJson(reviewMap) : null,
      queueAheadCount: _asInt(json['queueAheadCount']),
      estimatedWaitMin: _asInt(json['estimatedWaitMin']),
    );
  }
}

class MedAppointmentsSnapshot {
  final List<MedAppointmentModel> upcoming;
  final List<MedAppointmentModel> past;

  const MedAppointmentsSnapshot({
    this.upcoming = const [],
    this.past = const [],
  });

  List<MedAppointmentModel> get all => [...upcoming, ...past];

  factory MedAppointmentsSnapshot.fromDynamic(dynamic raw) {
    if (raw is List) {
      return _partition(
        raw
            .map(_asMap)
            .whereType<Map<String, dynamic>>()
            .map(MedAppointmentModel.fromJson)
            .toList(),
      );
    }

    final map = _asMap(raw);
    if (map == null) return const MedAppointmentsSnapshot();

    if (map.containsKey('upcoming') || map.containsKey('past')) {
      final up = _asList(map['upcoming'])
          .map(_asMap)
          .whereType<Map<String, dynamic>>()
          .map(MedAppointmentModel.fromJson)
          .toList();
      final pa = _asList(map['past'])
          .map(_asMap)
          .whereType<Map<String, dynamic>>()
          .map(MedAppointmentModel.fromJson)
          .toList();
      return MedAppointmentsSnapshot(upcoming: up, past: pa);
    }

    final items = _asList(map['appointments'] ?? map['items'] ?? map['data'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedAppointmentModel.fromJson)
        .toList();
    return _partition(items);
  }

  static MedAppointmentsSnapshot _partition(List<MedAppointmentModel> items) {
    final up = <MedAppointmentModel>[];
    final pa = <MedAppointmentModel>[];
    for (final item in items) {
      if (item.status.isUpcoming) {
        up.add(item);
      } else {
        pa.add(item);
      }
    }
    return MedAppointmentsSnapshot(upcoming: up, past: pa);
  }
}

// ─── Diagnostic, Pharmacy, Equipment & Home Care Service Orders ──────────

class MedServiceOrderModel {
  final String id;
  final String userId;
  final String facilityId;
  final MedServiceOrderType orderType;
  final String title;
  final String notes;
  final List<Map<String, dynamic>> items;
  final List<String> attachments;
  final String? scheduledDate;
  final String? scheduledWindow;
  final bool isHomeService;
  final double? lat;
  final double? lng;
  final String address;
  final double? quotedAmount;
  final int? estimatedReadyMin;
  final String? resultUrl;
  final MedServiceOrderStatus status;
  final DateTime createdAt;
  final DateTime updatedAt;
  final MedFacilityModel? facility;
  final MedUserSummary? user;

  const MedServiceOrderModel({
    required this.id,
    this.userId = '',
    required this.facilityId,
    required this.orderType,
    required this.title,
    this.notes = '',
    this.items = const [],
    this.attachments = const [],
    this.scheduledDate,
    this.scheduledWindow,
    this.isHomeService = false,
    this.lat,
    this.lng,
    this.address = '',
    this.quotedAmount,
    this.estimatedReadyMin,
    this.resultUrl,
    this.status = MedServiceOrderStatus.requested,
    required this.createdAt,
    required this.updatedAt,
    this.facility,
    this.user,
  });

  factory MedServiceOrderModel.fromJson(Map<String, dynamic> json) {
    final facilityMap = _asMap(json['facility']);
    final userMap = _asMap(json['user']);
    final rawResult = json['resultUrl']?.toString() ?? '';

    return MedServiceOrderModel(
      id: json['id']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      facilityId: json['facilityId']?.toString() ?? '',
      orderType: MedServiceOrderType.fromApi(json['orderType']?.toString()),
      title: json['title']?.toString() ?? 'Service Order',
      notes: json['notes']?.toString() ?? '',
      items: _asList(json['itemsJson'] ?? json['items'])
          .map(_asMap)
          .whereType<Map<String, dynamic>>()
          .toList(),
      attachments: _asMediaList(json['attachments']),
      scheduledDate: json['scheduledDate']?.toString(),
      scheduledWindow: json['scheduledWindow']?.toString(),
      isHomeService: _asBool(json['isHomeService'], false),
      lat: _asDouble(json['lat']),
      lng: _asDouble(json['lng']),
      address: json['address']?.toString() ?? '',
      quotedAmount: _asDouble(json['quotedAmount']),
      estimatedReadyMin: _asInt(json['estimatedReadyMin']),
      resultUrl:
          rawResult.isNotEmpty ? AppConfig.resolveMediaUrl(rawResult) : null,
      status: MedServiceOrderStatus.fromApi(json['status']?.toString()),
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      facility:
          facilityMap != null ? MedFacilityModel.fromJson(facilityMap) : null,
      user: userMap != null ? MedUserSummary.fromJson(userMap) : null,
    );
  }
}

// ─── Blood Donor & SOS ───────────────────────────────────────────────────

class BloodDonorProfileModel {
  final String id;
  final String userId;
  final BloodGroup bloodGroup;
  final DateTime? lastDonatedAt;
  final bool isAvailable;
  final double radiusKm;
  final double? lat;
  final double? lng;
  final DateTime createdAt;
  final DateTime updatedAt;
  final MedUserSummary? user;

  const BloodDonorProfileModel({
    required this.id,
    this.userId = '',
    required this.bloodGroup,
    this.lastDonatedAt,
    this.isAvailable = true,
    this.radiusKm = 10,
    this.lat,
    this.lng,
    required this.createdAt,
    required this.updatedAt,
    this.user,
  });

  factory BloodDonorProfileModel.fromJson(Map<String, dynamic> json) {
    final userMap = _asMap(json['user']);
    return BloodDonorProfileModel(
      id: json['id']?.toString() ?? '',
      userId: json['userId']?.toString() ?? '',
      bloodGroup: BloodGroup.fromApi(json['bloodGroup']?.toString()),
      lastDonatedAt: _parseNullableDate(json['lastDonatedAt']),
      isAvailable: _asBool(json['isAvailable'], true),
      radiusKm: _asDouble(json['radiusKm']) ?? 10.0,
      lat: _asDouble(json['lat']),
      lng: _asDouble(json['lng']),
      createdAt: _parseDate(json['createdAt']),
      updatedAt: _parseDate(json['updatedAt']),
      user: userMap != null ? MedUserSummary.fromJson(userMap) : null,
    );
  }
}

class BloodSosModel {
  final String id;
  final String requesterId;
  final BloodGroup bloodGroup;
  final int unitsNeeded;
  final String hospitalName;
  final String locality;
  final double lat;
  final double lng;
  final String contactPhone;
  final String urgency;
  final bool isActive;
  final DateTime expiresAt;
  final DateTime createdAt;
  final double? distanceKm;
  final MedUserSummary? requester;

  const BloodSosModel({
    required this.id,
    this.requesterId = '',
    required this.bloodGroup,
    this.unitsNeeded = 1,
    required this.hospitalName,
    this.locality = '',
    required this.lat,
    required this.lng,
    required this.contactPhone,
    this.urgency = 'URGENT',
    this.isActive = true,
    required this.expiresAt,
    required this.createdAt,
    this.distanceKm,
    this.requester,
  });

  factory BloodSosModel.fromJson(Map<String, dynamic> json) {
    final reqMap = _asMap(json['requester']);
    return BloodSosModel(
      id: json['id']?.toString() ?? '',
      requesterId: json['requesterId']?.toString() ?? '',
      bloodGroup: BloodGroup.fromApi(json['bloodGroup']?.toString()),
      unitsNeeded: _asInt(json['unitsNeeded']) ?? 1,
      hospitalName: json['hospitalName']?.toString() ?? 'Hospital',
      locality: json['locality']?.toString() ?? '',
      lat: _asDouble(json['lat']) ?? 0.0,
      lng: _asDouble(json['lng']) ?? 0.0,
      contactPhone: json['contactPhone']?.toString() ?? '',
      urgency: json['urgency']?.toString() ?? 'URGENT',
      isActive: _asBool(json['isActive'], true),
      expiresAt: _parseDate(json['expiresAt']),
      createdAt: _parseDate(json['createdAt']),
      distanceKm: _asDouble(json['distanceKm']),
      requester: reqMap != null ? MedUserSummary.fromJson(reqMap) : null,
    );
  }
}

// ─── Health Locker Snapshot ──────────────────────────────────────────────

class HealthLockerSnapshot {
  final List<PatientMemberModel> members;
  final List<MedAppointmentModel> prescriptions;
  final List<MedServiceOrderModel> labReports;
  final List<MedAppointmentModel> recentVisits;
  final List<MedFacilityModel> savedFacilities;

  const HealthLockerSnapshot({
    this.members = const [],
    this.prescriptions = const [],
    this.labReports = const [],
    this.recentVisits = const [],
    this.savedFacilities = const [],
  });

  int get totalRecordsCount => prescriptions.length + labReports.length;

  factory HealthLockerSnapshot.fromJson(Map<String, dynamic> json) {
    final members = _asList(json['members'] ?? json['familyMembers'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(PatientMemberModel.fromJson)
        .toList();

    final prescriptions = _asList(json['prescriptions'] ?? json['rxVisits'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedAppointmentModel.fromJson)
        .toList();

    final labReports = _asList(json['labReports'] ?? json['reports'] ?? json['orders'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedServiceOrderModel.fromJson)
        .toList();

    final recentVisits = _asList(json['recentVisits'] ?? json['visits'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedAppointmentModel.fromJson)
        .toList();

    final savedFacilities = _asList(json['savedFacilities'] ?? json['savedClinics'])
        .map(_asMap)
        .whereType<Map<String, dynamic>>()
        .map(MedFacilityModel.fromJson)
        .toList();

    return HealthLockerSnapshot(
      members: members,
      prescriptions: prescriptions,
      labReports: labReports,
      recentVisits: recentVisits,
      savedFacilities: savedFacilities,
    );
  }
}
