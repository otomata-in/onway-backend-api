import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:latlong2/latlong.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:teritory/core/models/notification_models.dart';
import 'package:teritory/core/models/user_models.dart';
import 'package:teritory/core/providers/app_mode_provider.dart';
import 'package:teritory/core/providers/auth_provider.dart';
import 'package:teritory/core/providers/data_providers.dart';
import 'package:teritory/core/providers/location_provider.dart';
import 'package:teritory/core/services/location_service.dart';
import 'package:teritory/features/med/application/med_provider.dart';
import 'package:teritory/features/med/data/med_models.dart';
import 'package:teritory/features/med/data/symptom_specialty_map.dart';
import 'package:teritory/features/med/presentation/appointments_hub_screen.dart';
import 'package:teritory/features/med/presentation/care_services_screen.dart';
import 'package:teritory/features/med/presentation/med_map_screen.dart';
import 'package:teritory/features/med/presentation/sheets/quick_book_sheet.dart';
import 'package:teritory/features/med/presentation/specialties_directory_screen.dart';

// ─── Fake Notifiers for Hermetic Teritory Med Tests ──────────────────────────

class _FakeAppModeNotifier extends AppModeNotifier {
  _FakeAppModeNotifier(this.initialMode);
  final TeritoryMode initialMode;

  @override
  TeritoryMode build() => initialMode;
}

class _FakeNotificationsNotifier extends NotificationsNotifier {
  @override
  Future<List<NotificationItem>> build() async => const [];
}

class _FakeNearbyMedClinicsNotifier extends NearbyMedClinicsNotifier {
  _FakeNearbyMedClinicsNotifier(this.items);
  final List<MedFacilityModel> items;

  @override
  Future<List<MedFacilityModel>> build() async => items;
}

class _FakeMyMedFacilityNotifier extends MyMedFacilityNotifier {
  _FakeMyMedFacilityNotifier([this.facility]);
  final MedFacilityModel? facility;

  @override
  Future<MedFacilityModel?> build() async => facility;
}

class _FakeMyMedAppointmentsNotifier extends MyMedAppointmentsNotifier {
  _FakeMyMedAppointmentsNotifier(this.snapshot);
  final MedAppointmentsSnapshot snapshot;

  @override
  Future<MedAppointmentsSnapshot> build() async => snapshot;
}

class _FakeMyMedOrdersNotifier extends MyMedOrdersNotifier {
  _FakeMyMedOrdersNotifier(this.items);
  final List<MedServiceOrderModel> items;

  @override
  Future<List<MedServiceOrderModel>> build() async => items;
}

class _FakeLabTestSearchNotifier extends LabTestSearchNotifier {
  _FakeLabTestSearchNotifier(this.items);
  final List<DiagnosticTestModel> items;

  @override
  Future<List<DiagnosticTestModel>> build() async => items;
}

class _FakeNearbyBloodSosNotifier extends NearbyBloodSosNotifier {
  _FakeNearbyBloodSosNotifier(this.items);
  final List<BloodSosModel> items;

  @override
  Future<List<BloodSosModel>> build() async => items;
}

class _FakeMyFamilyMembersNotifier extends MyFamilyMembersNotifier {
  _FakeMyFamilyMembersNotifier(this.items);
  final List<PatientMemberModel> items;

  @override
  Future<List<PatientMemberModel>> build() async => items;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  final sampleNearbyClinicJson = <String, dynamic>{
    'id': 'clinic-1',
    'ownerId': 'owner-1',
    'name': 'Kazhakkoottam ENT Clinic',
    'facilityType': 'CLINIC',
    'primarySpecialty': 'ENT',
    'specialties': ['ENT', 'AUDIOLOGY'],
    'description': 'Specialist ENT & vertigo care near Technopark',
    'address': 'NH 66 Bypass, Kazhakkoottam',
    'locality': 'Kazhakkoottam',
    'district': 'Thiruvananthapuram',
    'lat': 8.5620,
    'lng': 76.8890,
    'phone': '+919447001122',
    'photos': <String>[],
    'amenities': ['Parking', 'Pharmacy'],
    'is24x7': false,
    'emergencySupported': false,
    'homeVisitSupported': false,
    'isVerified': true,
    'rating': 4.8,
    'reviewCount': 34,
    'appointmentsCount': 120,
    'distanceKm': 2.1,
    'etaMinutes': 7,
    'etaBreakdown': {
      'twoWheeler': 7,
      'car': 11,
      'walk': 26,
      'distanceKm': 2.1,
      'source': 'osrm',
    },
    'consultingStatus': 'OPEN_NOW',
    'todayHoursLabel': '09:30 AM - 01:00 PM',
    'totalFreeSlotsToday': 3,
    'reachableSlotsCount': 3,
    'startingFee': 350,
    'nextAvailableSlot': {
      'doctorId': 'doc-1',
      'doctorName': 'Dr. Anitha Nair',
      'session': 'MORNING',
      'startTime': '10:45',
      'endTime': '11:00',
      'displayLabel': '10:45 AM',
      'dateStr': '2026-12-10',
      'isAvailable': true,
      'isReachable': true,
      'status': 'AVAILABLE',
      'bookingMode': 'BOTH',
      'consultationFee': 350,
    },
    'previewSlots': [
      {
        'doctorId': 'doc-1',
        'doctorName': 'Dr. Anitha Nair',
        'session': 'MORNING',
        'startTime': '10:45',
        'endTime': '11:00',
        'displayLabel': '10:45 AM',
        'dateStr': '2026-12-10',
        'isAvailable': true,
        'isReachable': true,
        'status': 'AVAILABLE',
        'bookingMode': 'BOTH',
        'consultationFee': 350,
      },
      {
        'doctorId': 'doc-1',
        'doctorName': 'Dr. Anitha Nair',
        'session': 'MORNING',
        'startTime': '11:00',
        'endTime': '11:15',
        'displayLabel': '11:00 AM',
        'dateStr': '2026-12-10',
        'isAvailable': true,
        'isReachable': true,
        'status': 'AVAILABLE',
        'bookingMode': 'BOTH',
        'consultationFee': 350,
      },
    ],
    'tokenSummary': {
      'currentServingToken': 3,
      'nextTokenNumber': 4,
      'totalIssued': 7,
      'maxTokens': 25,
      'waitingCount': 4,
      'estimatedWaitMin': 12,
      'delayMinutes': 0,
      'bookingMode': 'BOTH',
      'session': 'MORNING',
      'statusLabel': 'Consulting',
    },
    'doctors': [
      {
        'id': 'doc-1',
        'facilityId': 'clinic-1',
        'name': 'Dr. Anitha Nair',
        'qualification': 'MBBS, MS (ENT)',
        'specialty': 'ENT',
        'experienceYears': 11,
        'consultationFee': 350,
        'languages': ['Malayalam', 'English'],
        'bookingMode': 'BOTH',
        'slotDurationMin': 15,
        'currentServingToken': 3,
        'delayMinutes': 0,
        'isAvailableToday': true,
        'freeSlotsToday': 3,
        'reachableSlotsCount': 3,
        'todayHoursLabel': '09:30 AM - 01:00 PM',
        'isConsultingNow': true,
        'tokenSummary': {
          'currentServingToken': 3,
          'nextTokenNumber': 4,
          'totalIssued': 7,
          'maxTokens': 25,
          'waitingCount': 4,
          'estimatedWaitMin': 12,
          'delayMinutes': 0,
          'bookingMode': 'BOTH',
          'session': 'MORNING',
          'statusLabel': 'Consulting',
        },
      },
    ],
    'createdAt': '2026-12-01T08:00:00.000Z',
    'updatedAt': '2026-12-06T08:00:00.000Z',
  };

  final sampleEmergencyClinicJson = <String, dynamic>{
    'id': 'clinic-er-1',
    'ownerId': 'owner-er',
    'name': 'Technopark 24x7 Casualty Center',
    'facilityType': 'EMERGENCY_CENTER',
    'primarySpecialty': 'EMERGENCY_CARE',
    'specialties': ['EMERGENCY_CARE', 'GENERAL_PHYSICIAN'],
    'address': 'Technopark Phase III Gate',
    'locality': 'Kazhakkoottam',
    'district': 'Thiruvananthapuram',
    'lat': 8.5550,
    'lng': 76.8790,
    'phone': '+919447111008',
    'photos': <String>[],
    'is24x7': true,
    'emergencySupported': true,
    'isVerified': true,
    'rating': 4.7,
    'reviewCount': 19,
    'distanceKm': 1.4,
    'etaMinutes': 5,
    'etaBreakdown': {
      'twoWheeler': 5,
      'car': 8,
      'walk': 18,
      'distanceKm': 1.4,
    },
    'consultingStatus': 'OPEN_NOW',
    'todayHoursLabel': 'Open 24 Hours',
    'createdAt': '2026-12-01T08:00:00.000Z',
    'updatedAt': '2026-12-06T08:00:00.000Z',
  };

  void configureTestViewport(WidgetTester tester) {
    SharedPreferences.setMockInitialValues({
      'teritory_app_mode': TeritoryMode.med.name,
    });
    tester.view.physicalSize = const Size(1200, 2400);
    tester.view.devicePixelRatio = 1.5;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });
  }

  // ─── Group 1: Unit Tests ──────────────────────────────────────────────────

  group('Group 1 — MedSpecialty Catalog & MedFacilityModel Parsing', () {
    test('MedSpecialty has 26 bilingual entries and matches symptom queries', () {
      expect(MedSpecialty.values.length, 26);
      expect(
        MedSpecialty.values.map((s) => s.apiValue).toSet().length,
        26,
      );

      for (final spec in MedSpecialty.values) {
        expect(spec.apiValue, isNotEmpty);
        expect(spec.englishName, isNotEmpty);
        expect(spec.malayalamName, isNotEmpty);
        expect(spec.shortLabel, isNotEmpty);
        expect(spec.bilingualLabel, contains(spec.englishName));
        expect(spec.bilingualLabel, contains(spec.malayalamName));
      }

      expect(suggestSpecialtiesForQuery(''), isEmpty);
      expect(
        suggestSpecialtiesForQuery('ear pain'),
        contains(MedSpecialty.ent),
      );
      expect(
        suggestSpecialtiesForQuery('toothache'),
        contains(MedSpecialty.dental),
      );
      expect(
        suggestSpecialtiesForQuery('fever'),
        contains(MedSpecialty.generalPhysician),
      );
      expect(
        suggestSpecialtiesForQuery('blood test'),
        contains(MedSpecialty.diagnosticLab),
      );
      expect(
        suggestSpecialtiesForQuery('ചെവി'),
        contains(MedSpecialty.ent),
      );
      expect(
        suggestSpecialtiesForQuery('പനി'),
        contains(MedSpecialty.generalPhysician),
      );
      expect(MedSpecialty.fromApi('ENT'), MedSpecialty.ent);
      expect(MedSpecialty.fromApi('unknown_spec'), MedSpecialty.generalPhysician);
      expect(MedSpecialty.tryParse('DENTAL'), MedSpecialty.dental);
      expect(MedSpecialty.tryParse('INVALID'), isNull);
    });

    test('MedFacilityModel.fromJson parses rich /nearby clinic payload', () {
      final facility = MedFacilityModel.fromJson(sampleNearbyClinicJson);

      expect(facility.id, 'clinic-1');
      expect(facility.name, 'Kazhakkoottam ENT Clinic');
      expect(facility.facilityType, MedFacilityType.clinic);
      expect(facility.primarySpecialty, MedSpecialty.ent);
      expect(facility.specialties, containsAll([MedSpecialty.ent, MedSpecialty.audiology]));
      expect(facility.isVerified, isTrue);

      expect(facility.selectedEtaMin, 7);
      expect(facility.etaMinutes, isNotNull);
      expect(facility.etaMinutes!.twoWheelerMin, 7);
      expect(facility.etaMinutes!.carMin, 11);
      expect(facility.etaMinutes!.walkMin, 26);
      expect(facility.etaFor(MedTransportMode.twoWheeler), 7);
      expect(facility.etaFor(MedTransportMode.car), 11);
      expect(facility.etaFor(MedTransportMode.walk), 26);
      expect(facility.distanceKm, 2.1);
      expect(facility.distanceLabel, '2.1 km');

      expect(facility.consultingStatus, 'OPEN_NOW');
      expect(facility.isOpenNow, isTrue);
      expect(facility.todayHoursLabel, '09:30 AM - 01:00 PM');

      expect(facility.startingFee, 350.0);
      expect(facility.startingFeeLabel, '₹350');

      expect(facility.previewSlots.length, 2);
      expect(facility.previewSlots.first.label, '10:45 AM');
      expect(facility.previewSlots.first.isAvailable, isTrue);
      expect(facility.previewSlots.first.isReachable, isTrue);
      expect(facility.nextAvailableSlot?.label, '10:45 AM');

      expect(facility.tokenSummary, isNotNull);
      expect(facility.tokenSummary!.currentServingToken, 3);
      expect(facility.tokenSummary!.nextTokenNumber, 4);
      expect(facility.tokenSummary!.estimatedWaitMin, 12);
      expect(facility.tokenSummary!.bookingMode, MedBookingMode.both);

      expect(facility.doctors.length, 1);
      expect(facility.doctors.first.name, 'Dr. Anitha Nair');
      expect(facility.doctors.first.specialty, MedSpecialty.ent);
    });

    test('MedAppointmentsSnapshot partitions upcoming and past visits', () {
      final snap = MedAppointmentsSnapshot.fromDynamic([
        {
          'id': 'appt-up',
          'bookingCode': 'MED-4821',
          'facilityId': 'clinic-1',
          'doctorId': 'doc-1',
          'patientName': 'Akhil V',
          'appointmentDate': '2026-12-10',
          'slotStartTime': '10:45 AM',
          'status': 'CONFIRMED',
          'createdAt': '2026-12-06T09:00:00.000Z',
          'updatedAt': '2026-12-06T09:00:00.000Z',
        },
        {
          'id': 'appt-past',
          'bookingCode': 'MED-3900',
          'facilityId': 'clinic-1',
          'doctorId': 'doc-1',
          'patientName': 'Akhil V',
          'appointmentDate': '2026-12-01',
          'slotStartTime': '09:30 AM',
          'status': 'COMPLETED',
          'diagnosisSummary': 'Mild sinusitis',
          'medicines': [
            {'name': 'Steam inhalation', 'duration': '5 days'},
          ],
          'createdAt': '2026-12-01T09:00:00.000Z',
          'updatedAt': '2026-12-01T10:00:00.000Z',
        },
      ]);

      expect(snap.upcoming.length, 1);
      expect(snap.upcoming.single.bookingCode, 'MED-4821');
      expect(snap.past.length, 1);
      expect(snap.past.single.hasPrescription, isTrue);
    });
  });

  // ─── Group 2: MedMapScreen Single-Map-View Widget Test ───────────────────

  group('Group 2 — MedMapScreen Single-Map-View', () {
    testWidgets(
      'renders TERITORY MED, clinic card, ETA, consulting hours, live slot chip, and switches transport to Car',
      (tester) async {
        configureTestViewport(tester);
        final entClinic = MedFacilityModel.fromJson(sampleNearbyClinicJson);

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              appModeProvider.overrideWith(
                () => _FakeAppModeNotifier(TeritoryMode.med),
              ),
              mapLocationProvider.overrideWith(
                (_) => Stream.value(MapLocation.fallback),
              ),
              notificationsNotifierProvider.overrideWith(
                _FakeNotificationsNotifier.new,
              ),
              myMedFacilityProvider.overrideWith(
                () => _FakeMyMedFacilityNotifier(null),
              ),
              nearbyMedClinicsProvider.overrideWith(
                () => _FakeNearbyMedClinicsNotifier([entClinic]),
              ),
              selectedMedRouteEtaProvider.overrideWith((ref) async {
                final transport = ref.watch(
                  medMapFilterProvider.select((f) => f.transport),
                );
                final duration = switch (transport) {
                  MedTransportMode.twoWheeler => 7,
                  MedTransportMode.car => 11,
                  MedTransportMode.walk => 26,
                };
                return MedRouteEtaResult(
                  roadDistanceKm: 2.1,
                  durationMin: duration,
                  transport: transport,
                  polylineCoords: const [
                    LatLng(8.5581, 76.8816),
                    LatLng(8.5620, 76.8890),
                  ],
                );
              }),
            ],
            child: const MaterialApp(home: MedMapScreen()),
          ),
        );

        await tester.pump();
        await tester.pump(const Duration(milliseconds: 100));
        expect(tester.takeException(), isNull);

        expect(find.text('TERITORY MED'), findsOneWidget);
        expect(find.text('Kazhakkoottam ENT Clinic'), findsOneWidget);
        expect(find.textContaining('7 min'), findsOneWidget);
        expect(find.textContaining('2.1 km'), findsOneWidget);
        expect(find.textContaining('09:30 AM - 01:00 PM'), findsOneWidget);
        expect(find.text('10:45 AM'), findsOneWidget);

        final container = ProviderScope.containerOf(
          tester.element(find.byType(MedMapScreen)),
          listen: false,
        );
        expect(
          container.read(medMapFilterProvider).transport,
          MedTransportMode.twoWheeler,
        );

        await tester.tap(find.text('Car'));
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 100));
        expect(tester.takeException(), isNull);

        expect(
          container.read(medMapFilterProvider).transport,
          MedTransportMode.car,
        );
        expect(find.textContaining('11 min'), findsOneWidget);
      },
    );
  });

  // ─── Group 3: Secondary Screens & QuickBookSheet Widget Tests ────────────

  group('Group 3 — Directory, Appointments Hub, Care Services & QuickBookSheet', () {
    testWidgets(
      'SpecialtiesDirectoryScreen renders 26 specialty chips and symptom search box',
      (tester) async {
        configureTestViewport(tester);
        final entClinic = MedFacilityModel.fromJson(sampleNearbyClinicJson);

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              appModeProvider.overrideWith(
                () => _FakeAppModeNotifier(TeritoryMode.med),
              ),
              mapLocationProvider.overrideWith(
                (_) => Stream.value(MapLocation.fallback),
              ),
              myMedFacilityProvider.overrideWith(
                () => _FakeMyMedFacilityNotifier(null),
              ),
              nearbyMedClinicsProvider.overrideWith(
                () => _FakeNearbyMedClinicsNotifier([entClinic]),
              ),
            ],
            child: const MaterialApp(home: SpecialtiesDirectoryScreen()),
          ),
        );

        await tester.pump();
        await tester.pump(const Duration(milliseconds: 80));
        expect(tester.takeException(), isNull);

        expect(find.text('Medical Specialties'), findsOneWidget);
        expect(find.text('26 specialties · Kerala Care Directory'), findsOneWidget);
        expect(find.byType(TextField), findsOneWidget);
        expect(find.text('All · എല്ലാം'), findsOneWidget);

        final specialtyStripScrollable = find
            .byWidgetPredicate(
              (w) => w is Scrollable && w.axisDirection == AxisDirection.right,
            )
            .first;

        final renderedSpecialties = <MedSpecialty>{};
        for (final spec in MedSpecialty.values) {
          final chipLabel = '${spec.englishName} · ${spec.malayalamName}';
          await tester.scrollUntilVisible(
            find.text(chipLabel),
            200,
            scrollable: specialtyStripScrollable,
          );
          expect(find.text(chipLabel), findsOneWidget);
          renderedSpecialties.add(spec);
        }
        expect(renderedSpecialties.length, 26);

        await tester.enterText(find.byType(TextField), 'ear pain');
        await tester.pump();
        expect(find.textContaining('Suggested: ENT'), findsOneWidget);
        expect(find.text('Kazhakkoottam ENT Clinic'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'AppointmentsHubScreen renders upcoming booking code MED-4821 and live OP token hero card',
      (tester) async {
        configureTestViewport(tester);
        final entClinic = MedFacilityModel.fromJson(sampleNearbyClinicJson);
        final doctor = entClinic.doctors.first;

        final upcomingAppt = MedAppointmentModel(
          id: 'appt-4821',
          bookingCode: 'MED-4821',
          facilityId: entClinic.id,
          doctorId: doctor.id,
          patientName: 'Akhil V',
          appointmentDate: '2026-12-10',
          session: MedSessionPeriod.morning,
          slotStartTime: '10:45 AM',
          slotEndTime: '11:00 AM',
          bookingMode: MedBookingMode.both,
          tokenNumber: 5,
          consultationFee: 350,
          estimatedReachMin: 7,
          status: MedAppointmentStatus.confirmed,
          createdAt: DateTime(2026, 12, 6, 9, 0),
          updatedAt: DateTime(2026, 12, 6, 9, 0),
          facility: entClinic,
          doctor: doctor,
          queueAheadCount: 1,
          estimatedWaitMin: 12,
        );

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              appModeProvider.overrideWith(
                () => _FakeAppModeNotifier(TeritoryMode.med),
              ),
              myMedFacilityProvider.overrideWith(
                () => _FakeMyMedFacilityNotifier(null),
              ),
              myMedAppointmentsProvider.overrideWith(
                () => _FakeMyMedAppointmentsNotifier(
                  MedAppointmentsSnapshot(upcoming: [upcomingAppt]),
                ),
              ),
              myMedOrdersProvider.overrideWith(
                () => _FakeMyMedOrdersNotifier(const []),
              ),
            ],
            child: const MaterialApp(home: AppointmentsHubScreen()),
          ),
        );

        await tester.pump();
        await tester.pump(const Duration(milliseconds: 80));
        expect(tester.takeException(), isNull);

        expect(find.text('Appointments & Care'), findsOneWidget);
        expect(find.text('LIVE QUEUE · NEXT VISIT'), findsOneWidget);
        expect(find.text('MED-4821'), findsOneWidget);
        expect(find.text('Kazhakkoottam ENT Clinic'), findsOneWidget);
        expect(find.text('YOUR OP TOKEN'), findsOneWidget);
        expect(find.text('#5'), findsOneWidget);
        expect(find.text('NOW SERVING'), findsOneWidget);
        expect(find.text('#3'), findsOneWidget);
        expect(find.text('Check-In Pass'), findsOneWidget);

        await tester.tap(find.text('Past & Rx'));
        await tester.pumpAndSettle();
        expect(find.text('No past visits yet'), findsOneWidget);
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'CareServicesScreen renders Lab comparison test CBC ₹280 and 108/112 emergency tab',
      (tester) async {
        configureTestViewport(tester);
        final entClinic = MedFacilityModel.fromJson(sampleNearbyClinicJson);
        final erClinic = MedFacilityModel.fromJson(sampleEmergencyClinicJson);

        final cbcTest = DiagnosticTestModel(
          id: 'test-cbc',
          facilityId: 'lab-1',
          testName: 'CBC',
          category: 'BLOOD',
          price: 280,
          fastingRequired: false,
          reportTurnaroundHours: 4,
          homeCollectionAvailable: true,
          homeCollectionFee: 0,
          createdAt: DateTime(2026, 12, 1),
          facilityName: 'DDRC SRL Diagnostics',
          facilityLocality: 'Kazhakkoottam',
          distanceKm: 1.8,
          etaMinutes: const MedEtaBreakdown(
            twoWheelerMin: 6,
            carMin: 9,
            walkMin: 22,
            distanceKm: 1.8,
          ),
        );

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              appModeProvider.overrideWith(
                () => _FakeAppModeNotifier(TeritoryMode.med),
              ),
              mapLocationProvider.overrideWith(
                (_) => Stream.value(MapLocation.fallback),
              ),
              labTestSearchProvider.overrideWith(
                () => _FakeLabTestSearchNotifier([cbcTest]),
              ),
              nearbyMedClinicsProvider.overrideWith(
                () => _FakeNearbyMedClinicsNotifier([entClinic, erClinic]),
              ),
              nearbyBloodSosProvider.overrideWith(
                () => _FakeNearbyBloodSosNotifier(const []),
              ),
            ],
            child: const MaterialApp(home: CareServicesScreen()),
          ),
        );

        await tester.pump();
        await tester.pump(const Duration(milliseconds: 80));
        expect(tester.takeException(), isNull);

        expect(find.text('Labs, Meds & Emergency'), findsOneWidget);
        expect(find.text('🧪 Labs'), findsOneWidget);
        expect(find.text('💊 Pharmacies'), findsOneWidget);
        expect(find.text('🚑 Emergency & Care'), findsOneWidget);
        expect(find.text('🩸 Blood SOS'), findsOneWidget);

        expect(find.text('CBC'), findsOneWidget);
        expect(find.text('₹280'), findsOneWidget);
        expect(find.textContaining('DDRC SRL Diagnostics'), findsOneWidget);

        await tester.tap(find.text('🚑 Emergency & Care'));
        await tester.pumpAndSettle();
        expect(tester.takeException(), isNull);

        expect(find.text('24x7 Emergency & Ambulance'), findsOneWidget);
        expect(find.text('Call 108 (Ambulance)'), findsOneWidget);
        expect(find.text('Call 112 (Emergency)'), findsOneWidget);
        expect(find.text('Technopark 24x7 Casualty Center'), findsOneWidget);
      },
    );

    testWidgets(
      'QuickBookSheet renders doctor, preselected slot, and Self/Family member chips',
      (tester) async {
        configureTestViewport(tester);
        final entClinic = MedFacilityModel.fromJson(sampleNearbyClinicJson);
        final doctor = entClinic.doctors.first;
        final preselectedSlot = entClinic.previewSlots.first;

        final currentUser = User(
          id: 'user-1',
          email: 'akhil@example.com',
          phone: '+919876543210',
          displayName: 'Akhil V',
          handle: 'akhilva',
          avatarUrl: '',
          createdAt: DateTime(2026, 1, 1),
        );

        final familyMembers = [
          PatientMemberModel(
            id: 'member-parent',
            userId: 'user-1',
            name: 'Lakshmi Nair',
            relation: 'Parent',
            age: 62,
            gender: 'Female',
            createdAt: DateTime(2026, 1, 1),
            updatedAt: DateTime(2026, 1, 1),
          ),
        ];

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              currentUserProvider.overrideWithValue(currentUser),
              myFamilyMembersProvider.overrideWith(
                () => _FakeMyFamilyMembersNotifier(familyMembers),
              ),
            ],
            child: MaterialApp(
              home: Scaffold(
                body: Align(
                  alignment: Alignment.bottomCenter,
                  child: QuickBookSheet(
                    facility: entClinic,
                    doctor: doctor,
                    preselectedSlot: preselectedSlot,
                    dateStr: '2026-12-10',
                    transport: MedTransportMode.twoWheeler,
                  ),
                ),
              ),
            ),
          ),
        );

        await tester.pump();
        await tester.pump(const Duration(milliseconds: 80));
        expect(tester.takeException(), isNull);

        expect(find.text('Quick Book Consultation'), findsOneWidget);
        expect(find.text('Kazhakkoottam ENT Clinic'), findsOneWidget);
        expect(find.text('Dr. Anitha Nair'), findsOneWidget);
        expect(find.text('MBBS, MS (ENT)'), findsOneWidget);
        expect(find.textContaining('10:45 AM'), findsOneWidget);
        expect(find.text('Morning'), findsOneWidget);
        expect(find.text('Who is visiting?'), findsOneWidget);

        // Self + Family member chips
        expect(find.text('Akhil V'), findsOneWidget);
        expect(find.text('Self'), findsOneWidget);
        expect(find.text('Lakshmi Nair'), findsOneWidget);
        expect(find.text('Parent · 62y'), findsOneWidget);
        expect(find.text('+ New Member'), findsWidgets);
        expect(find.text('Confirm Booking · ₹350'), findsOneWidget);

        await tester.tap(find.text('Lakshmi Nair'));
        await tester.pump();
        expect(tester.takeException(), isNull);
      },
    );

    testWidgets(
      'QuickBookSheet renders live OP token card when no slot is preselected',
      (tester) async {
        configureTestViewport(tester);
        final entClinic = MedFacilityModel.fromJson(sampleNearbyClinicJson);
        final doctor = entClinic.doctors.first;

        await tester.pumpWidget(
          ProviderScope(
            overrides: [
              currentUserProvider.overrideWithValue(
                User(
                  id: 'user-1',
                  email: 'akhil@example.com',
                  phone: '+919876543210',
                  displayName: 'Akhil V',
                  handle: 'akhilva',
                  avatarUrl: '',
                  createdAt: DateTime(2026, 1, 1),
                ),
              ),
              myFamilyMembersProvider.overrideWith(
                () => _FakeMyFamilyMembersNotifier(const []),
              ),
            ],
            child: MaterialApp(
              home: Scaffold(
                body: Align(
                  alignment: Alignment.bottomCenter,
                  child: QuickBookSheet(
                    facility: entClinic,
                    doctor: doctor,
                    preselectedSlot: null,
                    dateStr: '2026-12-10',
                    transport: MedTransportMode.twoWheeler,
                  ),
                ),
              ),
            ),
          ),
        );

        await tester.pump();
        await tester.pump(const Duration(milliseconds: 80));
        expect(tester.takeException(), isNull);

        expect(find.text('Take Live OP Token'), findsOneWidget);
        expect(find.text('LIVE OP TOKEN'), findsOneWidget);
        expect(find.textContaining('Token #4'), findsOneWidget);
        expect(find.text('Confirm Live OP Token · ₹350'), findsOneWidget);
      },
    );
  });
}
