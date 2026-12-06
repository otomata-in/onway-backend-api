import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';

import '../../../core/providers/location_provider.dart';
import '../../../core/services/location_service.dart';
import '../data/med_models.dart';
import '../data/med_repository.dart';
import '../data/symptom_specialty_map.dart';

String _todayDateStr() {
  final now = DateTime.now();
  final y = now.year.toString().padLeft(4, '0');
  final m = now.month.toString().padLeft(2, '0');
  final d = now.day.toString().padLeft(2, '0');
  return '$y-$m-$d';
}

LatLng _watchMapCenter(Ref ref, {LatLng? customCenter}) {
  if (customCenter != null) return customCenter;
  return ref.watch(
        mapLocationProvider.select((loc) => loc.valueOrNull?.coordinates),
      ) ??
      MapLocation.fallback.coordinates;
}

// ─── Sort & Map Filters ──────────────────────────────────────────────────

enum MedClinicSort {
  eta('eta', 'Fastest ETA'),
  nearest('distance', 'Nearest'),
  nextSlot('next_slot', 'Next Slot'),
  highestRated('rating', 'Top Rated'),
  lowestFee('fee', 'Lowest Fee');

  final String apiValue;
  final String label;

  const MedClinicSort(this.apiValue, this.label);
}

@immutable
class MedMapFilterState {
  final MedSpecialty? specialty;
  final MedFacilityType? facilityType;
  final bool openNow;
  final bool reachableOnly;
  final bool emergencyOnly;
  final bool homeCollection;
  final String dateStr;
  final MedTransportMode transport;
  final double radiusKm;
  final String searchQuery;
  final MedClinicSort sortBy;
  final LatLng? customCenter;

  const MedMapFilterState({
    this.specialty,
    this.facilityType,
    this.openNow = false,
    this.reachableOnly = false,
    this.emergencyOnly = false,
    this.homeCollection = false,
    this.dateStr = '',
    this.transport = MedTransportMode.twoWheeler,
    this.radiusKm = 15,
    this.searchQuery = '',
    this.sortBy = MedClinicSort.eta,
    this.customCenter,
  });

  String get effectiveDateStr => dateStr.isNotEmpty ? dateStr : _todayDateStr();

  bool get hasActiveFilters =>
      specialty != null ||
      facilityType != null ||
      openNow ||
      reachableOnly ||
      emergencyOnly ||
      homeCollection ||
      searchQuery.trim().isNotEmpty;

  MedMapFilterState copyWith({
    MedSpecialty? specialty,
    bool clearSpecialty = false,
    MedFacilityType? facilityType,
    bool clearFacilityType = false,
    bool? openNow,
    bool? reachableOnly,
    bool? emergencyOnly,
    bool? homeCollection,
    String? dateStr,
    MedTransportMode? transport,
    double? radiusKm,
    String? searchQuery,
    MedClinicSort? sortBy,
    LatLng? customCenter,
    bool clearCustomCenter = false,
  }) {
    return MedMapFilterState(
      specialty: clearSpecialty ? null : (specialty ?? this.specialty),
      facilityType:
          clearFacilityType ? null : (facilityType ?? this.facilityType),
      openNow: openNow ?? this.openNow,
      reachableOnly: reachableOnly ?? this.reachableOnly,
      emergencyOnly: emergencyOnly ?? this.emergencyOnly,
      homeCollection: homeCollection ?? this.homeCollection,
      dateStr: dateStr ?? this.dateStr,
      transport: transport ?? this.transport,
      radiusKm: radiusKm ?? this.radiusKm,
      searchQuery: searchQuery ?? this.searchQuery,
      sortBy: sortBy ?? this.sortBy,
      customCenter:
          clearCustomCenter ? null : (customCenter ?? this.customCenter),
    );
  }
}

class MedMapFilterNotifier extends Notifier<MedMapFilterState> {
  @override
  MedMapFilterState build() => MedMapFilterState(dateStr: _todayDateStr());

  void setSpecialty(MedSpecialty? specialty) {
    state = state.copyWith(
      specialty: specialty,
      clearSpecialty: specialty == null,
    );
  }

  void setFacilityType(MedFacilityType? type) {
    state = state.copyWith(
      facilityType: type,
      clearFacilityType: type == null,
    );
  }

  void setOpenNow(bool value) => state = state.copyWith(openNow: value);
  void toggleOpenNow() => state = state.copyWith(openNow: !state.openNow);

  void setReachableOnly(bool value) =>
      state = state.copyWith(reachableOnly: value);
  void toggleReachableOnly() =>
      state = state.copyWith(reachableOnly: !state.reachableOnly);

  void setEmergencyOnly(bool value) =>
      state = state.copyWith(emergencyOnly: value);
  void toggleEmergencyOnly() =>
      state = state.copyWith(emergencyOnly: !state.emergencyOnly);

  void setHomeCollection(bool value) =>
      state = state.copyWith(homeCollection: value);
  void toggleHomeCollection() =>
      state = state.copyWith(homeCollection: !state.homeCollection);

  void setDateStr(String dateStr) => state = state.copyWith(dateStr: dateStr);

  void setTransport(MedTransportMode transport) =>
      state = state.copyWith(transport: transport);

  void setRadiusKm(double radiusKm) =>
      state = state.copyWith(radiusKm: radiusKm.clamp(1.0, 50.0));

  void setSearchQuery(String query) =>
      state = state.copyWith(searchQuery: query);

  void setSortBy(MedClinicSort sortBy) => state = state.copyWith(sortBy: sortBy);

  void setCustomCenter(LatLng? center) {
    state = state.copyWith(
      customCenter: center,
      clearCustomCenter: center == null,
    );
  }

  void resetFilters() {
    state = MedMapFilterState(
      dateStr: _todayDateStr(),
      transport: state.transport,
    );
  }
}

final medMapFilterProvider =
    NotifierProvider<MedMapFilterNotifier, MedMapFilterState>(
  MedMapFilterNotifier.new,
);

// ─── Nearby Clinics (Map + Care Feed) ────────────────────────────────────

class NearbyMedClinicsNotifier extends AsyncNotifier<List<MedFacilityModel>> {
  @override
  Future<List<MedFacilityModel>> build() {
    final filter = ref.watch(medMapFilterProvider);
    final center = _watchMapCenter(ref, customCenter: filter.customCenter);

    return MedRepository.instance.fetchNearbyClinics(
      lat: center.latitude,
      lng: center.longitude,
      radiusKm: filter.radiusKm,
      specialty: filter.specialty,
      facilityType: filter.facilityType,
      openNow: filter.openNow,
      reachableOnly: filter.reachableOnly,
      emergencyOnly: filter.emergencyOnly,
      homeCollection: filter.homeCollection,
      dateStr: filter.effectiveDateStr,
      transport: filter.transport,
      searchQuery: filter.searchQuery,
      sortBy: filter.sortBy.apiValue,
    );
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<MedFacilityModel>>().copyWithPrevious(state);
    state = await AsyncValue.guard(() => build());
  }

  void applySavedState(String clinicId, bool isSaved) {
    final current = state.valueOrNull;
    if (current == null) return;
    state = AsyncData([
      for (final clinic in current)
        if (clinic.id == clinicId) clinic.copyWith(isSaved: isSaved) else clinic,
    ]);
  }
}

final nearbyMedClinicsProvider =
    AsyncNotifierProvider<NearbyMedClinicsNotifier, List<MedFacilityModel>>(
  NearbyMedClinicsNotifier.new,
);

// ─── Selected Clinic, Route Polyline & Clinic Detail ─────────────────────

class SelectedMedClinicIdNotifier extends Notifier<String?> {
  @override
  String? build() => null;

  void select(String? clinicId) => state = clinicId;
  void clear() => state = null;
}

final selectedMedClinicIdProvider =
    NotifierProvider<SelectedMedClinicIdNotifier, String?>(
  SelectedMedClinicIdNotifier.new,
);

final selectedMedRouteEtaProvider =
    FutureProvider.autoDispose<MedRouteEtaResult?>((ref) async {
  final clinicId = ref.watch(selectedMedClinicIdProvider);
  if (clinicId == null || clinicId.isEmpty) return null;

  final transport = ref.watch(
    medMapFilterProvider.select((f) => f.transport),
  );
  final customCenter = ref.watch(
    medMapFilterProvider.select((f) => f.customCenter),
  );
  final center = _watchMapCenter(ref, customCenter: customCenter);

  MedFacilityModel? selectedClinic;
  final clinics = ref.read(nearbyMedClinicsProvider).valueOrNull;
  if (clinics != null) {
    for (final c in clinics) {
      if (c.id == clinicId) {
        selectedClinic = c;
        break;
      }
    }
  }

  return MedRepository.instance.fetchRouteEta(
    clinicId,
    userLat: center.latitude,
    userLng: center.longitude,
    transport: transport,
    clinicLat: selectedClinic?.lat,
    clinicLng: selectedClinic?.lng,
  );
});

final clinicDetailProvider =
    FutureProvider.autoDispose.family<MedFacilityModel, String>((
  ref,
  clinicId,
) {
  final transport = ref.watch(
    medMapFilterProvider.select((f) => f.transport),
  );
  final dateStr = ref.watch(
    medMapFilterProvider.select((f) => f.effectiveDateStr),
  );
  final center = _watchMapCenter(ref);

  return MedRepository.instance.fetchClinicDetail(
    clinicId,
    lat: center.latitude,
    lng: center.longitude,
    transport: transport,
    dateStr: dateStr,
  );
});

final savedMedClinicsProvider =
    FutureProvider.autoDispose<List<MedFacilityModel>>((ref) {
  return MedRepository.instance.fetchSavedClinics();
});

// ─── Doctor Slots Matrix ─────────────────────────────────────────────────

typedef DoctorSlotsQuery = ({
  String doctorId,
  String dateStr,
  MedTransportMode transport,
});

final doctorSlotsProvider = FutureProvider.autoDispose
    .family<DoctorSlotsMatrix, DoctorSlotsQuery>((ref, query) {
  final center = _watchMapCenter(ref);
  return MedRepository.instance.fetchDoctorSlots(
    query.doctorId,
    dateStr: query.dateStr,
    lat: center.latitude,
    lng: center.longitude,
    transport: query.transport,
  );
});

// ─── My Appointments & Booking Actions ───────────────────────────────────

class MyMedAppointmentsNotifier extends AsyncNotifier<MedAppointmentsSnapshot> {
  @override
  Future<MedAppointmentsSnapshot> build() {
    return MedRepository.instance.fetchMyAppointments();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<MedAppointmentsSnapshot>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchMyAppointments(),
    );
  }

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
    final created = await MedRepository.instance.bookAppointment(
      facilityId: facilityId,
      doctorId: doctorId,
      patientMemberId: patientMemberId,
      patientName: patientName,
      patientPhone: patientPhone,
      patientAge: patientAge,
      patientGender: patientGender,
      appointmentDate: appointmentDate,
      session: session,
      slotStartTime: slotStartTime,
      slotEndTime: slotEndTime,
      bookingMode: bookingMode,
      symptomsNote: symptomsNote,
      estimatedReachMin: estimatedReachMin,
    );
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(clinicDetailProvider(facilityId));
    ref.invalidate(doctorSlotsProvider);
    ref.invalidate(myHealthLockerProvider);
    await refresh();
    return created;
  }

  Future<MedAppointmentModel> cancelAppointment(
    String appointmentId, {
    String? reason,
  }) async {
    final updated = await MedRepository.instance.cancelAppointment(
      appointmentId,
      reason: reason,
    );
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(doctorSlotsProvider);
    if (updated.facilityId.isNotEmpty) {
      ref.invalidate(clinicDetailProvider(updated.facilityId));
    }
    await refresh();
    return updated;
  }

  Future<MedAppointmentModel> rescheduleAppointment(
    String appointmentId, {
    required String appointmentDate,
    required MedSessionPeriod session,
    required String slotStartTime,
    String slotEndTime = '',
    int? estimatedReachMin,
  }) async {
    final updated = await MedRepository.instance.rescheduleAppointment(
      appointmentId,
      appointmentDate: appointmentDate,
      session: session,
      slotStartTime: slotStartTime,
      slotEndTime: slotEndTime,
      estimatedReachMin: estimatedReachMin,
    );
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(doctorSlotsProvider);
    if (updated.facilityId.isNotEmpty) {
      ref.invalidate(clinicDetailProvider(updated.facilityId));
    }
    await refresh();
    return updated;
  }

  Future<MedFacilityReviewModel> submitReview(
    String appointmentId, {
    String? facilityId,
    required int overallRating,
    int waitTimeAccuracy = 5,
    int cleanliness = 5,
    String comment = '',
  }) async {
    final review = await MedRepository.instance.submitReview(
      appointmentId,
      overallRating: overallRating,
      waitTimeAccuracy: waitTimeAccuracy,
      cleanliness: cleanliness,
      comment: comment,
    );
    ref.invalidate(nearbyMedClinicsProvider);
    final resolvedFacilityId = facilityId ?? review.facilityId;
    if (resolvedFacilityId.isNotEmpty) {
      ref.invalidate(clinicDetailProvider(resolvedFacilityId));
    }
    await refresh();
    return review;
  }

  Future<Map<String, dynamic>> joinWaitlist(
    String doctorId, {
    required String appointmentDate,
    MedSessionPeriod? preferredSession,
  }) {
    return MedRepository.instance.joinWaitlist(
      doctorId,
      appointmentDate: appointmentDate,
      preferredSession: preferredSession,
    );
  }
}

final myMedAppointmentsProvider =
    AsyncNotifierProvider<MyMedAppointmentsNotifier, MedAppointmentsSnapshot>(
  MyMedAppointmentsNotifier.new,
);

// ─── Partner Facility Profile & Desk ─────────────────────────────────────

class MyMedFacilityNotifier extends AsyncNotifier<MedFacilityModel?> {
  @override
  Future<MedFacilityModel?> build() {
    return MedRepository.instance.fetchMyFacility();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<MedFacilityModel?>().copyWithPrevious(state);
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchMyFacility(),
    );
  }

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
    final created = await MedRepository.instance.registerFacility(
      name: name,
      facilityType: facilityType,
      primarySpecialty: primarySpecialty,
      specialties: specialties,
      registrationNo: registrationNo,
      description: description,
      address: address,
      locality: locality,
      district: district,
      lat: lat,
      lng: lng,
      phone: phone,
      whatsappPhone: whatsappPhone,
      photos: photos,
      amenities: amenities,
      is24x7: is24x7,
      emergencySupported: emergencySupported,
      homeVisitSupported: homeVisitSupported,
      doctorName: doctorName,
      doctorQualification: doctorQualification,
      doctorSpecialty: doctorSpecialty,
      consultationFee: consultationFee,
      bookingMode: bookingMode,
      slotDurationMin: slotDurationMin,
      schedules: schedules,
    );
    state = AsyncData(created);
    ref.invalidate(nearbyMedClinicsProvider);
    return created;
  }

  Future<MedFacilityModel> updateFacility({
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
  }) async {
    final updated = await MedRepository.instance.updateMyFacility(
      name: name,
      facilityType: facilityType,
      primarySpecialty: primarySpecialty,
      specialties: specialties,
      registrationNo: registrationNo,
      description: description,
      address: address,
      locality: locality,
      district: district,
      lat: lat,
      lng: lng,
      phone: phone,
      whatsappPhone: whatsappPhone,
      photos: photos,
      amenities: amenities,
      is24x7: is24x7,
      emergencySupported: emergencySupported,
      homeVisitSupported: homeVisitSupported,
    );
    state = AsyncData(updated);
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(clinicDetailProvider(updated.id));
    return updated;
  }

  Future<MedFacilityModel> toggleOpen({
    bool? isOpenOverride,
    bool clearOpenOverride = false,
  }) async {
    final current = state.valueOrNull;
    final nextOverride = clearOpenOverride
        ? null
        : (isOpenOverride ?? !(current?.isOpenNow ?? false));

    final updated = await MedRepository.instance.updateMyFacility(
      isOpenOverride: nextOverride,
      clearOpenOverride: clearOpenOverride,
    );
    state = AsyncData(updated);
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(clinicDetailProvider(updated.id));
    return updated;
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
    final doctor = await MedRepository.instance.addDoctor(
      name: name,
      qualification: qualification,
      specialty: specialty,
      councilRegNo: councilRegNo,
      experienceYears: experienceYears,
      consultationFee: consultationFee,
      followUpFee: followUpFee,
      followUpValidDays: followUpValidDays,
      languages: languages,
      bookingMode: bookingMode,
      slotDurationMin: slotDurationMin,
      isAvailableToday: isAvailableToday,
      avatarUrl: avatarUrl,
    );
    await refresh();
    ref.invalidate(nearbyMedClinicsProvider);
    return doctor;
  }

  Future<List<MedScheduleRuleModel>> updateDoctorSchedules(
    String doctorId,
    List<MedScheduleRuleModel> rules,
  ) async {
    final saved = await MedRepository.instance.updateDoctorSchedules(
      doctorId,
      rules,
    );
    await refresh();
    ref.invalidate(doctorSlotsProvider);
    ref.invalidate(nearbyMedClinicsProvider);
    return saved;
  }

  Future<DoctorScheduleOverrideModel> upsertDoctorOverride(
    String doctorId, {
    required String dateStr,
    bool isClosed = false,
    String? customStartTime,
    String? customEndTime,
    String reason = '',
  }) async {
    final saved = await MedRepository.instance.upsertDoctorOverride(
      doctorId,
      dateStr: dateStr,
      isClosed: isClosed,
      customStartTime: customStartTime,
      customEndTime: customEndTime,
      reason: reason,
    );
    await refresh();
    ref.invalidate(doctorSlotsProvider);
    ref.invalidate(nearbyMedClinicsProvider);
    return saved;
  }

  Future<MedDoctorModel> advanceToken(String doctorId, {int? nextToken}) async {
    final updatedDoctor = await MedRepository.instance.advanceDoctorToken(
      doctorId,
      nextToken: nextToken,
    );
    await refresh();
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(doctorSlotsProvider);
    return updatedDoctor;
  }

  Future<MedDoctorModel> setDoctorDelay(
    String doctorId, {
    required int delayMinutes,
    bool? isAvailableToday,
  }) async {
    final updatedDoctor = await MedRepository.instance.setDoctorDelay(
      doctorId,
      delayMinutes: delayMinutes,
      isAvailableToday: isAvailableToday,
    );
    await refresh();
    ref.invalidate(nearbyMedClinicsProvider);
    ref.invalidate(doctorSlotsProvider);
    return updatedDoctor;
  }
}

final myMedFacilityProvider =
    AsyncNotifierProvider<MyMedFacilityNotifier, MedFacilityModel?>(
  MyMedFacilityNotifier.new,
);

// ─── Clinic Desk Appointments & Orders ───────────────────────────────────

class DeskAppointmentsNotifier extends AsyncNotifier<List<MedAppointmentModel>> {
  @override
  Future<List<MedAppointmentModel>> build() {
    return MedRepository.instance.fetchDeskAppointments(
      dateStr: _todayDateStr(),
    );
  }

  Future<void> loadFor({
    String? dateStr,
    String? doctorId,
    MedAppointmentStatus? status,
  }) async {
    state = const AsyncLoading<List<MedAppointmentModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchDeskAppointments(
        dateStr: dateStr,
        doctorId: doctorId,
        status: status,
      ),
    );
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
    final created = await MedRepository.instance.issueWalkIn(
      doctorId: doctorId,
      patientName: patientName,
      patientPhone: patientPhone,
      patientAge: patientAge,
      patientGender: patientGender,
      appointmentDate: appointmentDate ?? _todayDateStr(),
      session: session,
      slotStartTime: slotStartTime,
      slotEndTime: slotEndTime,
      symptomsNote: symptomsNote,
      consultationFee: consultationFee,
    );
    final current = state.valueOrNull ?? const <MedAppointmentModel>[];
    state = AsyncData([...current, created]);
    ref.invalidate(doctorSlotsProvider);
    ref.invalidate(myMedFacilityProvider);
    return created;
  }

  Future<MedAppointmentModel> updateStatus(
    String appointmentId, {
    required MedAppointmentStatus status,
    String? prescriptionUrl,
    String? diagnosisSummary,
    List<MedMedicineItem>? medicines,
    DateTime? followUpDate,
    String? cancelReason,
  }) async {
    final updated = await MedRepository.instance.updateDeskAppointmentStatus(
      appointmentId,
      status: status,
      prescriptionUrl: prescriptionUrl,
      diagnosisSummary: diagnosisSummary,
      medicines: medicines,
      followUpDate: followUpDate,
      cancelReason: cancelReason,
    );
    final current = state.valueOrNull ?? const <MedAppointmentModel>[];
    state = AsyncData([
      for (final a in current)
        if (a.id == appointmentId) updated else a,
    ]);
    ref.invalidate(myMedAppointmentsProvider);
    ref.invalidate(doctorSlotsProvider);
    return updated;
  }
}

final deskAppointmentsProvider =
    AsyncNotifierProvider<DeskAppointmentsNotifier, List<MedAppointmentModel>>(
  DeskAppointmentsNotifier.new,
);

class DeskOrdersNotifier extends AsyncNotifier<List<MedServiceOrderModel>> {
  @override
  Future<List<MedServiceOrderModel>> build() {
    return MedRepository.instance.fetchDeskOrders();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<MedServiceOrderModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(() => MedRepository.instance.fetchDeskOrders());
  }

  Future<MedServiceOrderModel> quoteOrUpdate(
    String orderId, {
    MedServiceOrderStatus? status,
    double? quotedAmount,
    int? estimatedReadyMin,
    String? resultUrl,
    String? notes,
  }) async {
    final updated = await MedRepository.instance.quoteOrUpdateOrder(
      orderId,
      status: status,
      quotedAmount: quotedAmount,
      estimatedReadyMin: estimatedReadyMin,
      resultUrl: resultUrl,
      notes: notes,
    );
    final current = state.valueOrNull ?? const <MedServiceOrderModel>[];
    state = AsyncData([
      for (final o in current)
        if (o.id == orderId) updated else o,
    ]);
    ref.invalidate(myMedOrdersProvider);
    return updated;
  }
}

final deskOrdersProvider =
    AsyncNotifierProvider<DeskOrdersNotifier, List<MedServiceOrderModel>>(
  DeskOrdersNotifier.new,
);

// ─── My Service Orders (Labs / Pharmacy / Equipment / Home Care) ──────────

class MyMedOrdersNotifier extends AsyncNotifier<List<MedServiceOrderModel>> {
  @override
  Future<List<MedServiceOrderModel>> build() {
    return MedRepository.instance.fetchMyServiceOrders();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<MedServiceOrderModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchMyServiceOrders(),
    );
  }

  Future<MedServiceOrderModel> createOrder({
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
    final created = await MedRepository.instance.createServiceOrder(
      facilityId: facilityId,
      facilityIds: facilityIds,
      orderType: orderType,
      title: title,
      notes: notes,
      items: items,
      attachments: attachments,
      scheduledDate: scheduledDate,
      scheduledWindow: scheduledWindow,
      isHomeService: isHomeService,
      lat: lat,
      lng: lng,
      address: address,
    );
    final current = state.valueOrNull ?? const <MedServiceOrderModel>[];
    state = AsyncData([created, ...current]);
    ref.invalidate(myHealthLockerProvider);
    return created;
  }
}

final myMedOrdersProvider =
    AsyncNotifierProvider<MyMedOrdersNotifier, List<MedServiceOrderModel>>(
  MyMedOrdersNotifier.new,
);

// ─── Lab Test Search ─────────────────────────────────────────────────────

@immutable
class LabTestSearchFilter {
  final String query;
  final String? category;
  final bool homeCollectionOnly;
  final double radiusKm;

  const LabTestSearchFilter({
    this.query = '',
    this.category,
    this.homeCollectionOnly = false,
    this.radiusKm = 25,
  });

  LabTestSearchFilter copyWith({
    String? query,
    String? category,
    bool clearCategory = false,
    bool? homeCollectionOnly,
    double? radiusKm,
  }) {
    return LabTestSearchFilter(
      query: query ?? this.query,
      category: clearCategory ? null : (category ?? this.category),
      homeCollectionOnly: homeCollectionOnly ?? this.homeCollectionOnly,
      radiusKm: radiusKm ?? this.radiusKm,
    );
  }
}

class LabTestSearchFilterNotifier extends Notifier<LabTestSearchFilter> {
  @override
  LabTestSearchFilter build() => const LabTestSearchFilter();

  void setQuery(String query) => state = state.copyWith(query: query);

  void setCategory(String? category) => state = state.copyWith(
        category: category,
        clearCategory: category == null || category.isEmpty,
      );

  void setHomeCollectionOnly(bool value) =>
      state = state.copyWith(homeCollectionOnly: value);

  void reset() => state = const LabTestSearchFilter();
}

final labTestSearchFilterProvider =
    NotifierProvider<LabTestSearchFilterNotifier, LabTestSearchFilter>(
  LabTestSearchFilterNotifier.new,
);

class LabTestSearchNotifier extends AsyncNotifier<List<DiagnosticTestModel>> {
  @override
  Future<List<DiagnosticTestModel>> build() {
    final filter = ref.watch(labTestSearchFilterProvider);
    final center = _watchMapCenter(ref);
    return MedRepository.instance.searchLabTests(
      query: filter.query,
      category: filter.category,
      lat: center.latitude,
      lng: center.longitude,
      radiusKm: filter.radiusKm,
      homeCollectionOnly: filter.homeCollectionOnly,
    );
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<DiagnosticTestModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(() => build());
  }
}

final labTestSearchProvider =
    AsyncNotifierProvider<LabTestSearchNotifier, List<DiagnosticTestModel>>(
  LabTestSearchNotifier.new,
);

// ─── Family Members & Health Locker ──────────────────────────────────────

class MyFamilyMembersNotifier extends AsyncNotifier<List<PatientMemberModel>> {
  @override
  Future<List<PatientMemberModel>> build() {
    return MedRepository.instance.fetchFamilyMembers();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<PatientMemberModel>>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchFamilyMembers(),
    );
  }

  Future<PatientMemberModel> upsertMember({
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
    final saved = await MedRepository.instance.upsertFamilyMember(
      id: id,
      name: name,
      relation: relation,
      age: age,
      gender: gender,
      bloodGroup: bloodGroup,
      phone: phone,
      allergies: allergies,
      chronicConditions: chronicConditions,
      isDefault: isDefault,
    );
    ref.invalidate(myHealthLockerProvider);
    await refresh();
    return saved;
  }

  Future<void> deleteMember(String memberId) async {
    await MedRepository.instance.deleteFamilyMember(memberId);
    final current = state.valueOrNull ?? const <PatientMemberModel>[];
    state = AsyncData(current.where((m) => m.id != memberId).toList());
    ref.invalidate(myHealthLockerProvider);
  }
}

final myFamilyMembersProvider =
    AsyncNotifierProvider<MyFamilyMembersNotifier, List<PatientMemberModel>>(
  MyFamilyMembersNotifier.new,
);

class MyHealthLockerNotifier extends AsyncNotifier<HealthLockerSnapshot> {
  @override
  Future<HealthLockerSnapshot> build() {
    return MedRepository.instance.fetchHealthLocker();
  }

  Future<void> refresh({String? patientMemberId}) async {
    state = const AsyncLoading<HealthLockerSnapshot>().copyWithPrevious(state);
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchHealthLocker(
        patientMemberId: patientMemberId,
      ),
    );
  }
}

final myHealthLockerProvider =
    AsyncNotifierProvider<MyHealthLockerNotifier, HealthLockerSnapshot>(
  MyHealthLockerNotifier.new,
);

// ─── Blood Donor Network & Blood SOS ─────────────────────────────────────

class MyBloodDonorNotifier extends AsyncNotifier<BloodDonorProfileModel?> {
  @override
  Future<BloodDonorProfileModel?> build() {
    return MedRepository.instance.fetchMyBloodDonor();
  }

  Future<void> refresh() async {
    state = const AsyncLoading<BloodDonorProfileModel?>().copyWithPrevious(
      state,
    );
    state = await AsyncValue.guard(
      () => MedRepository.instance.fetchMyBloodDonor(),
    );
  }

  Future<BloodDonorProfileModel> upsertDonor({
    required BloodGroup bloodGroup,
    DateTime? lastDonatedAt,
    bool isAvailable = true,
    double radiusKm = 10,
    double? lat,
    double? lng,
  }) async {
    final saved = await MedRepository.instance.upsertBloodDonor(
      bloodGroup: bloodGroup,
      lastDonatedAt: lastDonatedAt,
      isAvailable: isAvailable,
      radiusKm: radiusKm,
      lat: lat,
      lng: lng,
    );
    state = AsyncData(saved);
    return saved;
  }

  Future<BloodDonorProfileModel?> toggleAvailability(bool isAvailable) async {
    final current = state.valueOrNull;
    if (current == null) return null;
    final updated = await upsertDonor(
      bloodGroup: current.bloodGroup,
      lastDonatedAt: current.lastDonatedAt,
      isAvailable: isAvailable,
      radiusKm: current.radiusKm,
      lat: current.lat,
      lng: current.lng,
    );
    return updated;
  }
}

final myBloodDonorProvider =
    AsyncNotifierProvider<MyBloodDonorNotifier, BloodDonorProfileModel?>(
  MyBloodDonorNotifier.new,
);

class NearbyBloodSosNotifier extends AsyncNotifier<List<BloodSosModel>> {
  @override
  Future<List<BloodSosModel>> build() {
    final center = _watchMapCenter(ref);
    return MedRepository.instance.fetchNearbyBloodSos(
      lat: center.latitude,
      lng: center.longitude,
    );
  }

  Future<void> refresh() async {
    state = const AsyncLoading<List<BloodSosModel>>().copyWithPrevious(state);
    state = await AsyncValue.guard(() => build());
  }

  Future<BloodSosModel> createSos({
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
    final created = await MedRepository.instance.createBloodSos(
      bloodGroup: bloodGroup,
      unitsNeeded: unitsNeeded,
      hospitalName: hospitalName,
      locality: locality,
      lat: lat,
      lng: lng,
      contactPhone: contactPhone,
      urgency: urgency,
      expiresHours: expiresHours,
    );
    final current = state.valueOrNull ?? const <BloodSosModel>[];
    state = AsyncData([created, ...current]);
    return created;
  }
}

final nearbyBloodSosProvider =
    AsyncNotifierProvider<NearbyBloodSosNotifier, List<BloodSosModel>>(
  NearbyBloodSosNotifier.new,
);

// ─── Shared Save Clinic Helper ───────────────────────────────────────────

Future<bool> toggleSaveMedClinicAcrossProviders(
  WidgetRef ref,
  MedFacilityModel clinic,
) async {
  final isSaved = await MedRepository.instance.toggleSaveClinic(clinic.id);
  ref
      .read(nearbyMedClinicsProvider.notifier)
      .applySavedState(clinic.id, isSaved);
  ref.invalidate(clinicDetailProvider(clinic.id));
  ref.invalidate(savedMedClinicsProvider);
  ref.invalidate(myHealthLockerProvider);
  return isSaved;
}
