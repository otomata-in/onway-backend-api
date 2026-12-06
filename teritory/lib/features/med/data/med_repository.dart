import 'package:latlong2/latlong.dart';

import '../../../core/services/api_service.dart';
import '../../../core/services/teritory_repository.dart';
import 'med_models.dart';
import 'symptom_specialty_map.dart';

/// Repository wrapping all Teritory Med endpoints under `/v1/med/*`.
class MedRepository {
  MedRepository._();
  static final MedRepository instance = MedRepository._();

  final TeritoryApiService _api = TeritoryApiService.instance;

  List<Map<String, dynamic>> _extractList(dynamic res, {String? fallbackKey}) {
    if (res is List) {
      return res
          .whereType<Map>()
          .map((e) => Map<String, dynamic>.from(e))
          .toList();
    }
    if (res is Map<String, dynamic>) {
      final candidate = (fallbackKey != null ? res[fallbackKey] : null) ??
          res['items'] ??
          res['data'] ??
          res['results'];
      if (candidate is List) {
        return candidate
            .whereType<Map>()
            .map((e) => Map<String, dynamic>.from(e))
            .toList();
      }
    }
    return const [];
  }

  Map<String, dynamic> _extractMap(
    dynamic res, {
    String? nestedKey,
    String errorMessage = 'Unexpected response from Teritory Med API',
  }) {
    if (res is Map<String, dynamic>) {
      if (nestedKey != null && res[nestedKey] is Map) {
        return Map<String, dynamic>.from(res[nestedKey] as Map);
      }
      return res;
    }
    if (res is Map) {
      return Map<String, dynamic>.from(res);
    }
    throw ApiException(errorMessage);
  }

  // ─── CLINICS & DISCOVERY ─────────────────────────────────────────────

  Future<List<MedFacilityModel>> fetchNearbyClinics({
    required double lat,
    required double lng,
    double radiusKm = 15,
    MedSpecialty? specialty,
    MedFacilityType? facilityType,
    bool openNow = false,
    bool reachableOnly = false,
    bool emergencyOnly = false,
    bool homeCollection = false,
    String? dateStr,
    MedTransportMode transport = MedTransportMode.twoWheeler,
    String? searchQuery,
    String sortBy = 'eta',
  }) async {
    final res = await _api.get(
      '/med/clinics/nearby',
      queryParams: {
        'lat': lat,
        'lng': lng,
        'radiusKm': radiusKm,
        if (specialty != null) 'specialty': specialty.apiValue,
        if (facilityType != null) 'facilityType': facilityType.apiValue,
        if (openNow) 'openNow': 'true',
        if (reachableOnly) 'reachableOnly': 'true',
        if (emergencyOnly) 'emergencyOnly': 'true',
        if (homeCollection) 'homeCollection': 'true',
        if (dateStr != null && dateStr.trim().isNotEmpty)
          'dateStr': dateStr.trim(),
        'transport': transport.apiValue,
        if (searchQuery != null && searchQuery.trim().isNotEmpty)
          'q': searchQuery.trim(),
        if (sortBy.trim().isNotEmpty) 'sort': sortBy.trim(),
      },
    );
    return _extractList(res, fallbackKey: 'clinics')
        .map(MedFacilityModel.fromJson)
        .toList();
  }

  Future<MedRouteEtaResult> fetchRouteEta(
    String clinicId, {
    required double userLat,
    required double userLng,
    MedTransportMode transport = MedTransportMode.twoWheeler,
    double? clinicLat,
    double? clinicLng,
  }) async {
    try {
      final res = await _api.get(
        '/med/clinics/$clinicId/route-eta',
        queryParams: {
          'lat': userLat,
          'lng': userLng,
          'transport': transport.apiValue,
        },
      );
      final parsed = MedRouteEtaResult.fromJson(
        _extractMap(res, errorMessage: 'Unexpected route ETA response'),
      );
      if (parsed.polylineCoords.isNotEmpty ||
          clinicLat == null ||
          clinicLng == null) {
        return parsed;
      }
      final fallback = await _fetchOsrmProxyFallback(
        userLat: userLat,
        userLng: userLng,
        clinicLat: clinicLat,
        clinicLng: clinicLng,
        transport: transport,
        baseResult: parsed,
      );
      return fallback;
    } on ApiException catch (e) {
      if (e.statusCode == 404 && clinicLat != null && clinicLng != null) {
        return _fetchOsrmProxyFallback(
          userLat: userLat,
          userLng: userLng,
          clinicLat: clinicLat,
          clinicLng: clinicLng,
          transport: transport,
        );
      }
      rethrow;
    }
  }

  Future<MedRouteEtaResult> _fetchOsrmProxyFallback({
    required double userLat,
    required double userLng,
    required double clinicLat,
    required double clinicLng,
    required MedTransportMode transport,
    MedRouteEtaResult? baseResult,
  }) async {
    try {
      final dirs = await TeritoryRepository.instance.fetchDirections([
        [userLat, userLng],
        [clinicLat, clinicLng],
      ]);
      final roadKm = dirs.distanceM > 0
          ? dirs.distanceM / 1000.0
          : (baseResult?.roadDistanceKm ?? 0.0);
      final durationMin = dirs.durationS > 0
          ? _scaleDurationForTransport(dirs.durationS, transport)
          : (baseResult?.durationMin ?? 0);
      return MedRouteEtaResult(
        roadDistanceKm: roadKm,
        durationMin: durationMin,
        polylineCoords: dirs.coordinates
            .where((c) => c.length >= 2)
            .map((c) => LatLng(c[0], c[1]))
            .toList(),
        source: dirs.fallback ? (baseResult?.source ?? 'haversine') : 'osrm_proxy',
        transport: transport,
        etaBreakdown: baseResult?.etaBreakdown,
      );
    } catch (_) {
      return baseResult ??
          MedRouteEtaResult(
            roadDistanceKm: 0,
            durationMin: 0,
            source: 'fallback',
            transport: transport,
          );
    }
  }

  int _scaleDurationForTransport(int drivingSeconds, MedTransportMode mode) {
    final carMin = (drivingSeconds / 60.0).ceil();
    return switch (mode) {
      MedTransportMode.twoWheeler => (carMin * 0.85).ceil().clamp(1, 999),
      MedTransportMode.car => carMin.clamp(1, 999),
      MedTransportMode.walk => (carMin * 3.5).ceil().clamp(1, 999),
    };
  }

  Future<MedFacilityModel> fetchClinicDetail(
    String clinicId, {
    double? lat,
    double? lng,
    MedTransportMode transport = MedTransportMode.twoWheeler,
    String? dateStr,
  }) async {
    final res = await _api.get(
      '/med/clinics/$clinicId',
      queryParams: {
        'lat': ?lat,
        'lng': ?lng,
        'transport': transport.apiValue,
        if (dateStr != null && dateStr.trim().isNotEmpty)
          'dateStr': dateStr.trim(),
      },
    );
    return MedFacilityModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'clinic',
        errorMessage: 'Unexpected response while loading clinic details',
      ),
    );
  }

  Future<DoctorSlotsMatrix> fetchDoctorSlots(
    String doctorId, {
    String? dateStr,
    double? lat,
    double? lng,
    MedTransportMode transport = MedTransportMode.twoWheeler,
  }) async {
    final res = await _api.get(
      '/med/doctors/$doctorId/slots',
      queryParams: {
        if (dateStr != null && dateStr.trim().isNotEmpty)
          'dateStr': dateStr.trim(),
        'lat': ?lat,
        'lng': ?lng,
        'transport': transport.apiValue,
      },
    );
    return DoctorSlotsMatrix.fromJson(
      _extractMap(
        res,
        errorMessage: 'Unexpected response while loading doctor slots',
      ),
    );
  }

  Future<bool> toggleSaveClinic(String clinicId) async {
    final res = await _api.post('/med/clinics/$clinicId/save');
    if (res is Map<String, dynamic>) {
      final saved = res['isSaved'] ?? res['saved'];
      if (saved is bool) return saved;
    }
    throw ApiException('Unexpected response while saving clinic');
  }

  Future<List<MedFacilityModel>> fetchSavedClinics() async {
    final res = await _api.get('/med/clinics/saved');
    return _extractList(res, fallbackKey: 'clinics')
        .map(MedFacilityModel.fromJson)
        .toList();
  }

  // ─── APPOINTMENTS, WAITLIST & REVIEWS ────────────────────────────────

  Future<MedAppointmentModel> bookAppointment({
    required String facilityId,
    required String doctorId,
    String? patientMemberId,
    required String patientName,
    String patientPhone = '',
    int? patientAge,
    String? patientGender,
    required String appointmentDate,
    MedSessionPeriod session = MedSessionPeriod.morning,
    required String slotStartTime,
    String slotEndTime = '',
    MedBookingMode bookingMode = MedBookingMode.timeSlot,
    String symptomsNote = '',
    int? estimatedReachMin,
  }) async {
    final res = await _api.post(
      '/med/appointments',
      body: {
        'facilityId': facilityId,
        'doctorId': doctorId,
        if (patientMemberId != null && patientMemberId.isNotEmpty)
          'patientMemberId': patientMemberId,
        'patientName': patientName.trim(),
        'patientPhone': patientPhone.trim(),
        'patientAge': ?patientAge,
        if (patientGender != null && patientGender.isNotEmpty)
          'patientGender': patientGender,
        'appointmentDate': appointmentDate,
        'session': session.apiValue,
        'slotStartTime': slotStartTime,
        if (slotEndTime.isNotEmpty) 'slotEndTime': slotEndTime,
        'bookingMode': bookingMode.apiValue,
        'symptomsNote': symptomsNote.trim(),
        'estimatedReachMin': ?estimatedReachMin,
      },
    );
    return MedAppointmentModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'appointment',
        errorMessage: 'Unexpected response while booking appointment',
      ),
    );
  }

  Future<MedAppointmentsSnapshot> fetchMyAppointments() async {
    final res = await _api.get('/med/appointments/my');
    return MedAppointmentsSnapshot.fromDynamic(res);
  }

  Future<MedAppointmentModel> cancelAppointment(
    String appointmentId, {
    String? reason,
  }) async {
    final res = await _api.patch(
      '/med/appointments/$appointmentId/cancel',
      body: {
        if (reason != null && reason.trim().isNotEmpty) 'reason': reason.trim(),
      },
    );
    return MedAppointmentModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'appointment',
        errorMessage: 'Unexpected response while cancelling appointment',
      ),
    );
  }

  Future<MedAppointmentModel> rescheduleAppointment(
    String appointmentId, {
    required String appointmentDate,
    required MedSessionPeriod session,
    required String slotStartTime,
    String slotEndTime = '',
    int? estimatedReachMin,
  }) async {
    final res = await _api.patch(
      '/med/appointments/$appointmentId/reschedule',
      body: {
        'appointmentDate': appointmentDate,
        'session': session.apiValue,
        'slotStartTime': slotStartTime,
        if (slotEndTime.isNotEmpty) 'slotEndTime': slotEndTime,
        'estimatedReachMin': ?estimatedReachMin,
      },
    );
    return MedAppointmentModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'appointment',
        errorMessage: 'Unexpected response while rescheduling appointment',
      ),
    );
  }

  Future<Map<String, dynamic>> joinWaitlist(
    String doctorId, {
    required String appointmentDate,
    MedSessionPeriod? preferredSession,
  }) async {
    final res = await _api.post(
      '/med/doctors/$doctorId/waitlist',
      body: {
        'appointmentDate': appointmentDate,
        if (preferredSession != null)
          'preferredSession': preferredSession.apiValue,
      },
    );
    if (res is Map<String, dynamic>) return res;
    if (res is Map) return Map<String, dynamic>.from(res);
    return const {'joined': true};
  }

  Future<MedFacilityReviewModel> submitReview(
    String appointmentId, {
    required int overallRating,
    int waitTimeAccuracy = 5,
    int cleanliness = 5,
    String comment = '',
  }) async {
    final res = await _api.post(
      '/med/appointments/$appointmentId/review',
      body: {
        'overallRating': overallRating,
        'waitTimeAccuracy': waitTimeAccuracy,
        'cleanliness': cleanliness,
        'comment': comment.trim(),
      },
    );
    return MedFacilityReviewModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'review',
        errorMessage: 'Unexpected response while submitting clinic review',
      ),
    );
  }

  // ─── PARTNER FACILITY, DOCTORS & SCHEDULES ───────────────────────────

  Future<MedFacilityModel> registerFacility({
    required String name,
    required MedFacilityType facilityType,
    required MedSpecialty primarySpecialty,
    List<MedSpecialty> specialties = const [],
    String? registrationNo,
    String description = '',
    String address = '',
    String locality = '',
    String district = '',
    required double lat,
    required double lng,
    String? phone,
    String? whatsappPhone,
    List<String> photos = const [],
    List<String> amenities = const [],
    bool is24x7 = false,
    bool emergencySupported = false,
    bool homeVisitSupported = false,
    String? doctorName,
    String? doctorQualification,
    MedSpecialty? doctorSpecialty,
    double? consultationFee,
    MedBookingMode? bookingMode,
    int? slotDurationMin,
    List<MedScheduleRuleModel>? schedules,
  }) async {
    final specValues = <String>{
      primarySpecialty.apiValue,
      ...specialties.map((s) => s.apiValue),
    }.toList();

    final res = await _api.post(
      '/med/facilities/register',
      body: {
        'name': name.trim(),
        'facilityType': facilityType.apiValue,
        'primarySpecialty': primarySpecialty.apiValue,
        'specialties': specValues,
        if (registrationNo != null && registrationNo.trim().isNotEmpty)
          'registrationNo': registrationNo.trim(),
        'description': description.trim(),
        'address': address.trim(),
        'locality': locality.trim(),
        'district': district.trim(),
        'lat': lat,
        'lng': lng,
        if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
        if (whatsappPhone != null && whatsappPhone.trim().isNotEmpty)
          'whatsappPhone': whatsappPhone.trim(),
        'photos': photos,
        'amenities': amenities,
        'is24x7': is24x7,
        'emergencySupported': emergencySupported,
        'homeVisitSupported': homeVisitSupported,
        if (doctorName != null && doctorName.trim().isNotEmpty)
          'doctorName': doctorName.trim(),
        if (doctorQualification != null && doctorQualification.trim().isNotEmpty)
          'qualification': doctorQualification.trim(),
        if (doctorSpecialty != null) 'doctorSpecialty': doctorSpecialty.apiValue,
        'consultationFee': ?consultationFee,
        if (bookingMode != null) 'bookingMode': bookingMode.apiValue,
        'slotDurationMin': ?slotDurationMin,
        if (schedules != null && schedules.isNotEmpty)
          'schedules': schedules.map((s) => s.toJson()).toList(),
      },
    );
    return MedFacilityModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'facility',
        errorMessage: 'Unexpected response while registering facility',
      ),
    );
  }

  Future<MedFacilityModel?> fetchMyFacility() async {
    try {
      final res = await _api.get('/med/facilities/me');
      if (res == null) return null;
      final map = _extractMap(
        res,
        nestedKey: 'facility',
        errorMessage: 'Unexpected response while loading your clinic',
      );
      if ((map['id']?.toString() ?? '').isEmpty) return null;
      return MedFacilityModel.fromJson(map);
    } on ApiException catch (e) {
      if (e.statusCode == 404) return null;
      rethrow;
    }
  }

  Future<MedFacilityModel> updateMyFacility({
    String? name,
    MedFacilityType? facilityType,
    MedSpecialty? primarySpecialty,
    List<MedSpecialty>? specialties,
    String? registrationNo,
    String? description,
    String? address,
    String? locality,
    String? district,
    double? lat,
    double? lng,
    String? phone,
    String? whatsappPhone,
    List<String>? photos,
    List<String>? amenities,
    bool? is24x7,
    bool? emergencySupported,
    bool? homeVisitSupported,
    bool? isOpenOverride,
    bool clearOpenOverride = false,
  }) async {
    final res = await _api.patch(
      '/med/facilities/me',
      body: {
        if (name != null) 'name': name.trim(),
        if (facilityType != null) 'facilityType': facilityType.apiValue,
        if (primarySpecialty != null)
          'primarySpecialty': primarySpecialty.apiValue,
        if (specialties != null)
          'specialties': specialties.map((s) => s.apiValue).toList(),
        if (registrationNo != null) 'registrationNo': registrationNo.trim(),
        if (description != null) 'description': description.trim(),
        if (address != null) 'address': address.trim(),
        if (locality != null) 'locality': locality.trim(),
        if (district != null) 'district': district.trim(),
        'lat': ?lat,
        'lng': ?lng,
        if (phone != null) 'phone': phone.trim(),
        if (whatsappPhone != null) 'whatsappPhone': whatsappPhone.trim(),
        'photos': ?photos,
        'amenities': ?amenities,
        'is24x7': ?is24x7,
        'emergencySupported': ?emergencySupported,
        'homeVisitSupported': ?homeVisitSupported,
        if (clearOpenOverride)
          'isOpenOverride': null
        else
          'isOpenOverride': ?isOpenOverride,
      },
    );
    return MedFacilityModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'facility',
        errorMessage: 'Unexpected response while updating facility',
      ),
    );
  }

  Future<MedDoctorModel> addDoctor({
    required String name,
    String qualification = '',
    required MedSpecialty specialty,
    String? councilRegNo,
    int experienceYears = 1,
    double consultationFee = 300,
    double? followUpFee,
    int followUpValidDays = 7,
    List<String> languages = const ['Malayalam', 'English'],
    MedBookingMode bookingMode = MedBookingMode.timeSlot,
    int slotDurationMin = 15,
    bool isAvailableToday = true,
    String? avatarUrl,
  }) async {
    final res = await _api.post(
      '/med/facilities/me/doctors',
      body: {
        'name': name.trim(),
        'qualification': qualification.trim(),
        'specialty': specialty.apiValue,
        if (councilRegNo != null && councilRegNo.trim().isNotEmpty)
          'councilRegNo': councilRegNo.trim(),
        'experienceYears': experienceYears,
        'consultationFee': consultationFee,
        'followUpFee': ?followUpFee,
        'followUpValidDays': followUpValidDays,
        'languages': languages,
        'bookingMode': bookingMode.apiValue,
        'slotDurationMin': slotDurationMin,
        'isAvailableToday': isAvailableToday,
        if (avatarUrl != null && avatarUrl.trim().isNotEmpty)
          'avatarUrl': avatarUrl.trim(),
      },
    );
    return MedDoctorModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'doctor',
        errorMessage: 'Unexpected response while adding doctor',
      ),
    );
  }

  Future<List<MedScheduleRuleModel>> updateDoctorSchedules(
    String doctorId,
    List<MedScheduleRuleModel> rules,
  ) async {
    final res = await _api.post(
      '/med/doctors/$doctorId/schedules',
      body: {
        'rules': rules.map((r) => r.toJson()).toList(),
      },
    );
    return _extractList(res, fallbackKey: 'schedules')
        .map(MedScheduleRuleModel.fromJson)
        .toList();
  }

  Future<DoctorScheduleOverrideModel> upsertDoctorOverride(
    String doctorId, {
    required String dateStr,
    bool isClosed = false,
    String? customStartTime,
    String? customEndTime,
    String reason = '',
  }) async {
    final res = await _api.post(
      '/med/doctors/$doctorId/overrides',
      body: {
        'dateStr': dateStr,
        'isClosed': isClosed,
        if (customStartTime != null && customStartTime.trim().isNotEmpty)
          'customStartTime': customStartTime.trim(),
        if (customEndTime != null && customEndTime.trim().isNotEmpty)
          'customEndTime': customEndTime.trim(),
        'reason': reason.trim(),
      },
    );
    return DoctorScheduleOverrideModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'override',
        errorMessage: 'Unexpected response while saving schedule override',
      ),
    );
  }

  // ─── CLINIC PARTNER DESK & LIVE QUEUE ────────────────────────────────

  Future<List<MedAppointmentModel>> fetchDeskAppointments({
    String? dateStr,
    String? doctorId,
    MedAppointmentStatus? status,
  }) async {
    final res = await _api.get(
      '/med/desk/appointments',
      queryParams: {
        if (dateStr != null && dateStr.trim().isNotEmpty)
          'dateStr': dateStr.trim(),
        if (doctorId != null && doctorId.trim().isNotEmpty)
          'doctorId': doctorId.trim(),
        if (status != null) 'status': status.apiValue,
      },
    );
    return _extractList(res, fallbackKey: 'appointments')
        .map(MedAppointmentModel.fromJson)
        .toList();
  }

  Future<MedAppointmentModel> issueWalkIn({
    required String doctorId,
    required String patientName,
    String patientPhone = '',
    int? patientAge,
    String? patientGender,
    String? appointmentDate,
    MedSessionPeriod session = MedSessionPeriod.morning,
    String? slotStartTime,
    String? slotEndTime,
    String symptomsNote = '',
    double? consultationFee,
  }) async {
    final res = await _api.post(
      '/med/desk/walk-ins',
      body: {
        'doctorId': doctorId,
        'patientName': patientName.trim(),
        'patientPhone': patientPhone.trim(),
        'patientAge': ?patientAge,
        if (patientGender != null && patientGender.isNotEmpty)
          'patientGender': patientGender,
        if (appointmentDate != null && appointmentDate.isNotEmpty)
          'appointmentDate': appointmentDate,
        'session': session.apiValue,
        if (slotStartTime != null && slotStartTime.isNotEmpty)
          'slotStartTime': slotStartTime,
        if (slotEndTime != null && slotEndTime.isNotEmpty)
          'slotEndTime': slotEndTime,
        'symptomsNote': symptomsNote.trim(),
        'consultationFee': ?consultationFee,
      },
    );
    return MedAppointmentModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'appointment',
        errorMessage: 'Unexpected response while issuing walk-in token',
      ),
    );
  }

  Future<MedAppointmentModel> updateDeskAppointmentStatus(
    String appointmentId, {
    required MedAppointmentStatus status,
    String? prescriptionUrl,
    String? diagnosisSummary,
    List<MedMedicineItem>? medicines,
    DateTime? followUpDate,
    String? cancelReason,
  }) async {
    final res = await _api.patch(
      '/med/desk/appointments/$appointmentId/status',
      body: {
        'status': status.apiValue,
        if (prescriptionUrl != null && prescriptionUrl.trim().isNotEmpty)
          'prescriptionUrl': prescriptionUrl.trim(),
        if (diagnosisSummary != null)
          'diagnosisSummary': diagnosisSummary.trim(),
        if (medicines != null)
          'medicinesJson': medicines.map((m) => m.toJson()).toList(),
        if (followUpDate != null)
          'followUpDate': followUpDate.toUtc().toIso8601String(),
        if (cancelReason != null && cancelReason.trim().isNotEmpty)
          'cancelReason': cancelReason.trim(),
      },
    );
    return MedAppointmentModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'appointment',
        errorMessage: 'Unexpected response while updating appointment status',
      ),
    );
  }

  Future<MedDoctorModel> advanceDoctorToken(
    String doctorId, {
    int? nextToken,
  }) async {
    final res = await _api.post(
      '/med/desk/doctors/$doctorId/advance-token',
      body: {
        'nextToken': ?nextToken,
      },
    );
    return MedDoctorModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'doctor',
        errorMessage: 'Unexpected response while advancing token',
      ),
    );
  }

  Future<MedDoctorModel> setDoctorDelay(
    String doctorId, {
    required int delayMinutes,
    bool? isAvailableToday,
  }) async {
    final res = await _api.patch(
      '/med/desk/doctors/$doctorId/delay',
      body: {
        'delayMinutes': delayMinutes,
        'isAvailableToday': ?isAvailableToday,
      },
    );
    return MedDoctorModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'doctor',
        errorMessage: 'Unexpected response while updating doctor delay',
      ),
    );
  }

  // ─── DIAGNOSTICS LABS & SERVICE ORDERS ───────────────────────────────

  Future<List<DiagnosticTestModel>> searchLabTests({
    String? query,
    String? category,
    double? lat,
    double? lng,
    double radiusKm = 25,
    bool homeCollectionOnly = false,
  }) async {
    final res = await _api.get(
      '/med/labs/tests',
      queryParams: {
        if (query != null && query.trim().isNotEmpty) 'q': query.trim(),
        if (category != null && category.trim().isNotEmpty)
          'category': category.trim(),
        'lat': ?lat,
        'lng': ?lng,
        'radiusKm': radiusKm,
        if (homeCollectionOnly) 'homeCollection': 'true',
      },
    );
    return _extractList(res, fallbackKey: 'tests')
        .map(DiagnosticTestModel.fromJson)
        .toList();
  }

  Future<MedServiceOrderModel> createServiceOrder({
    required String facilityId,
    List<String>? facilityIds,
    required MedServiceOrderType orderType,
    required String title,
    String notes = '',
    List<Map<String, dynamic>> items = const [],
    List<String> attachments = const [],
    String? scheduledDate,
    String? scheduledWindow,
    bool isHomeService = false,
    double? lat,
    double? lng,
    String address = '',
  }) async {
    final res = await _api.post(
      '/med/orders',
      body: {
        'facilityId': facilityId,
        if (facilityIds != null && facilityIds.isNotEmpty)
          'facilityIds': facilityIds,
        'orderType': orderType.apiValue,
        'title': title.trim(),
        'notes': notes.trim(),
        'itemsJson': items,
        'attachments': attachments,
        if (scheduledDate != null && scheduledDate.isNotEmpty)
          'scheduledDate': scheduledDate,
        if (scheduledWindow != null && scheduledWindow.isNotEmpty)
          'scheduledWindow': scheduledWindow,
        'isHomeService': isHomeService,
        'lat': ?lat,
        'lng': ?lng,
        'address': address.trim(),
      },
    );
    return MedServiceOrderModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'order',
        errorMessage: 'Unexpected response while creating service order',
      ),
    );
  }

  Future<List<MedServiceOrderModel>> fetchMyServiceOrders({
    MedServiceOrderType? orderType,
  }) async {
    final res = await _api.get(
      '/med/orders/my',
      queryParams: {
        if (orderType != null) 'orderType': orderType.apiValue,
      },
    );
    return _extractList(res, fallbackKey: 'orders')
        .map(MedServiceOrderModel.fromJson)
        .toList();
  }

  Future<List<MedServiceOrderModel>> fetchDeskOrders({
    MedServiceOrderStatus? status,
    MedServiceOrderType? orderType,
  }) async {
    final res = await _api.get(
      '/med/desk/orders',
      queryParams: {
        if (status != null) 'status': status.apiValue,
        if (orderType != null) 'orderType': orderType.apiValue,
      },
    );
    return _extractList(res, fallbackKey: 'orders')
        .map(MedServiceOrderModel.fromJson)
        .toList();
  }

  Future<MedServiceOrderModel> quoteOrUpdateOrder(
    String orderId, {
    MedServiceOrderStatus? status,
    double? quotedAmount,
    int? estimatedReadyMin,
    String? resultUrl,
    String? notes,
  }) async {
    final res = await _api.patch(
      '/med/desk/orders/$orderId',
      body: {
        if (status != null) 'status': status.apiValue,
        'quotedAmount': ?quotedAmount,
        'estimatedReadyMin': ?estimatedReadyMin,
        if (resultUrl != null && resultUrl.trim().isNotEmpty)
          'resultUrl': resultUrl.trim(),
        if (notes != null) 'notes': notes.trim(),
      },
    );
    return MedServiceOrderModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'order',
        errorMessage: 'Unexpected response while updating service order',
      ),
    );
  }

  // ─── FAMILY MEMBERS & HEALTH LOCKER ──────────────────────────────────

  Future<List<PatientMemberModel>> fetchFamilyMembers() async {
    final res = await _api.get('/med/family-members');
    return _extractList(res, fallbackKey: 'members')
        .map(PatientMemberModel.fromJson)
        .toList();
  }

  Future<PatientMemberModel> upsertFamilyMember({
    String? id,
    required String name,
    String relation = 'Self',
    int? age,
    String? gender,
    BloodGroup? bloodGroup,
    String? phone,
    String allergies = '',
    String chronicConditions = '',
    bool isDefault = false,
  }) async {
    final payload = {
      'name': name.trim(),
      'relation': relation.trim(),
      'age': ?age,
      if (gender != null && gender.trim().isNotEmpty) 'gender': gender.trim(),
      if (bloodGroup != null) 'bloodGroup': bloodGroup.apiValue,
      if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
      'allergies': allergies.trim(),
      'chronicConditions': chronicConditions.trim(),
      'isDefault': isDefault,
    };

    final res = (id != null && id.trim().isNotEmpty)
        ? await _api.patch('/med/family-members/${id.trim()}', body: payload)
        : await _api.post('/med/family-members', body: payload);

    return PatientMemberModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'member',
        errorMessage: 'Unexpected response while saving family member',
      ),
    );
  }

  Future<void> deleteFamilyMember(String memberId) async {
    await _api.delete('/med/family-members/$memberId');
  }

  Future<HealthLockerSnapshot> fetchHealthLocker({
    String? patientMemberId,
  }) async {
    final res = await _api.get(
      '/med/health-locker',
      queryParams: {
        if (patientMemberId != null && patientMemberId.trim().isNotEmpty)
          'patientMemberId': patientMemberId.trim(),
      },
    );
    return HealthLockerSnapshot.fromJson(
      _extractMap(
        res,
        errorMessage: 'Unexpected response while loading Health Locker',
      ),
    );
  }

  // ─── BLOOD DONOR NETWORK & BLOOD SOS ─────────────────────────────────

  Future<BloodDonorProfileModel?> fetchMyBloodDonor() async {
    try {
      final res = await _api.get('/med/blood/donor/me');
      if (res == null) return null;
      final map = _extractMap(
        res,
        nestedKey: 'donor',
        errorMessage: 'Unexpected response while loading blood donor profile',
      );
      if ((map['id']?.toString() ?? '').isEmpty) return null;
      return BloodDonorProfileModel.fromJson(map);
    } on ApiException catch (e) {
      if (e.statusCode == 404) return null;
      rethrow;
    }
  }

  Future<BloodDonorProfileModel> upsertBloodDonor({
    required BloodGroup bloodGroup,
    DateTime? lastDonatedAt,
    bool isAvailable = true,
    double radiusKm = 10,
    double? lat,
    double? lng,
  }) async {
    final res = await _api.post(
      '/med/blood/donor',
      body: {
        'bloodGroup': bloodGroup.apiValue,
        if (lastDonatedAt != null)
          'lastDonatedAt': lastDonatedAt.toUtc().toIso8601String(),
        'isAvailable': isAvailable,
        'radiusKm': radiusKm,
        'lat': ?lat,
        'lng': ?lng,
      },
    );
    return BloodDonorProfileModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'donor',
        errorMessage: 'Unexpected response while saving blood donor profile',
      ),
    );
  }

  Future<List<BloodSosModel>> fetchNearbyBloodSos({
    required double lat,
    required double lng,
    double radiusKm = 35,
    BloodGroup? bloodGroup,
  }) async {
    final res = await _api.get(
      '/med/blood/sos/nearby',
      queryParams: {
        'lat': lat,
        'lng': lng,
        'radiusKm': radiusKm,
        if (bloodGroup != null) 'bloodGroup': bloodGroup.apiValue,
      },
    );
    return _extractList(res, fallbackKey: 'requests')
        .map(BloodSosModel.fromJson)
        .toList();
  }

  Future<BloodSosModel> createBloodSos({
    required BloodGroup bloodGroup,
    int unitsNeeded = 1,
    required String hospitalName,
    String locality = '',
    required double lat,
    required double lng,
    required String contactPhone,
    String urgency = 'URGENT',
    int expiresHours = 12,
  }) async {
    final res = await _api.post(
      '/med/blood/sos',
      body: {
        'bloodGroup': bloodGroup.apiValue,
        'unitsNeeded': unitsNeeded,
        'hospitalName': hospitalName.trim(),
        'locality': locality.trim(),
        'lat': lat,
        'lng': lng,
        'contactPhone': contactPhone.trim(),
        'urgency': urgency,
        'expiresHours': expiresHours,
      },
    );
    return BloodSosModel.fromJson(
      _extractMap(
        res,
        nestedKey: 'sos',
        errorMessage: 'Unexpected response while creating blood SOS',
      ),
    );
  }

  // ─── MEDIA UPLOAD ────────────────────────────────────────────────────

  Future<String> uploadMedFile(String filePath) {
    return TeritoryRepository.instance.uploadImage(filePath);
  }
}
