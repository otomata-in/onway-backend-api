import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:teritory/core/models/api_flag.dart';
import 'package:teritory/core/models/api_user.dart';
import 'package:teritory/core/models/leaderboard_models.dart';
import 'package:teritory/core/models/notification_models.dart';
import 'package:teritory/core/models/user_models.dart';
import 'package:teritory/core/providers/app_mode_provider.dart';
import 'package:teritory/core/providers/auth_provider.dart';
import 'package:teritory/core/providers/data_providers.dart';
import 'package:teritory/core/providers/location_provider.dart';
import 'package:teritory/core/services/location_service.dart';
import 'package:teritory/features/constructions/application/construction_provider.dart';
import 'package:teritory/features/constructions/data/construction_models.dart';
import 'package:teritory/features/jobs/application/jobs_provider.dart';
import 'package:teritory/features/jobs/data/jobs_models.dart';
import 'package:teritory/features/med/application/med_provider.dart';
import 'package:teritory/features/med/data/med_models.dart';
import 'package:teritory/features/profile/application/profile_providers.dart';
import 'package:teritory/features/profile/presentation/edit_profile_sheet.dart';
import 'package:teritory/features/profile/presentation/profile_screen.dart';
import 'package:teritory/features/profile/presentation/settings_screen.dart';
import 'package:teritory/features/rankings/application/rankings_provider.dart';
import 'package:teritory/features/real_estate/application/real_estate_provider.dart';
import 'package:teritory/features/real_estate/data/real_estate_models.dart';

// ─── Fake Notifiers for Hermetic Profile Mode Tests ──────────────────────────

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

class _FakeMyAgentProfileNotifier extends MyAgentProfileNotifier {
  @override
  Future<RealEstateAgentModel?> build() async => null;
}

class _FakeMyPropertiesNotifier extends MyPropertiesNotifier {
  @override
  Future<List<PropertyListing>> build() async => const [];
}

class _FakeSavedPropertiesNotifier extends SavedPropertiesNotifier {
  @override
  Future<List<PropertyListing>> build() async => const [];
}

class _FakePropertyInquiriesNotifier extends PropertyInquiriesNotifier {
  @override
  Future<List<PropertyInquiryModel>> build() async => const [];
}

class _FakeMyWorkerProfileNotifier extends MyWorkerProfileNotifier {
  @override
  Future<WorkerProfileModel?> build() async => null;
}

class _FakeMyJobsNotifier extends MyJobsNotifier {
  @override
  Future<MyJobsSnapshot> build() async => const MyJobsSnapshot();
}

class _FakeMyConstructionProviderNotifier
    extends MyConstructionProviderNotifier {
  @override
  Future<ConstructionProviderModel?> build() async => null;
}

class _FakeProjectsNotifier extends ProjectsNotifier {
  @override
  Future<List<ProjectModel>> build() async => const [];
}

class _FakeMyMedFacilityNotifier extends MyMedFacilityNotifier {
  @override
  Future<MedFacilityModel?> build() async => null;
}

class _FakeMyMedAppointmentsNotifier extends MyMedAppointmentsNotifier {
  @override
  Future<MedAppointmentsSnapshot> build() async => const MedAppointmentsSnapshot();
}

class _FakeMyFamilyMembersNotifier extends MyFamilyMembersNotifier {
  @override
  Future<List<PatientMemberModel>> build() async => const [];
}

class _FakeMyHealthLockerNotifier extends MyHealthLockerNotifier {
  @override
  Future<HealthLockerSnapshot> build() async => const HealthLockerSnapshot();
}

class _FakeMyBloodDonorNotifier extends MyBloodDonorNotifier {
  @override
  Future<BloodDonorProfileModel?> build() async => null;
}

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  GoogleFonts.config.allowRuntimeFetching = false;

  const profileId = 'u_akhil';

  const sampleProfile = ApiUser(
    id: profileId,
    displayName: 'Akhil V',
    handle: 'akhilva',
    avatarUrl: '',
    bio: 'Exploring Kerala & building things',
    country: 'India',
    state: 'Kerala',
    district: 'Thiruvananthapuram',
    totalFlags: 18,
    majorFlags: 4,
    countriesVisited: 5,
    continentsVisited: 2,
    completedTripsCount: 3,
    legendaryRalliesCount: 1,
  );

  final sampleCurrentUser = User(
    id: profileId,
    displayName: 'Akhil V',
    handle: 'akhilva',
    avatarUrl: '',
    email: 'akhil@example.com',
    phone: '+919876543210',
    createdAt: DateTime(2026, 1, 1),
  );

  final sampleFlags = <ApiFlag>[
    ApiFlag(
      id: 'flag-1',
      userId: profileId,
      placeName: 'Varkala Cliff',
      city: 'Varkala',
      country: 'India',
      countryCode: 'IN',
      continent: 'Asia',
      latitude: 8.7379,
      longitude: 76.7163,
      category: 'Beach',
      isMajorFlag: true,
      notes: 'Red laterite cliffs',
      photoUrl: '',
      kudos: 9,
      distanceKm: 0,
      authorName: 'Akhil V',
      authorHandle: 'akhilva',
      authorAvatar: '',
      createdAt: DateTime(2026, 11, 1),
    ),
  ];

  Future<void> pumpProfileForMode(
    WidgetTester tester,
    TeritoryMode mode,
  ) async {
    SharedPreferences.setMockInitialValues({'teritory_app_mode': mode.name});
    tester.view.physicalSize = const Size(1200, 2400);
    tester.view.devicePixelRatio = 1.5;
    addTearDown(() {
      tester.view.resetPhysicalSize();
      tester.view.resetDevicePixelRatio();
    });

    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          appModeProvider.overrideWith(() => _FakeAppModeNotifier(mode)),
          currentUserProvider.overrideWithValue(sampleCurrentUser),
          myProfileProvider.overrideWith((ref) async => sampleProfile),
          userFlagsProvider(profileId)
              .overrideWith((ref) async => sampleFlags),
          myRankProvider.overrideWith(
            (ref) async => const MyRank(
              score: 1450,
              globalRank: 12,
              totalUsers: 500,
            ),
          ),
          myClanCountProvider.overrideWith((ref) async => 2),
          myAgentProfileProvider.overrideWith(_FakeMyAgentProfileNotifier.new),
          myPropertiesProvider.overrideWith(_FakeMyPropertiesNotifier.new),
          savedPropertiesProvider
              .overrideWith(_FakeSavedPropertiesNotifier.new),
          propertyInquiriesProvider
              .overrideWith(_FakePropertyInquiriesNotifier.new),
          myWorkerProfileProvider
              .overrideWith(_FakeMyWorkerProfileNotifier.new),
          myJobsProvider.overrideWith(_FakeMyJobsNotifier.new),
          myConstructionProviderProvider
              .overrideWith(_FakeMyConstructionProviderNotifier.new),
          projectsProvider.overrideWith(_FakeProjectsNotifier.new),
          myConstructionRequirementsProvider.overrideWith(
            (ref) async => (
              posted: <ConstructionPostModel>[],
              submittedQuotes: <ConstructionQuoteModel>[],
            ),
          ),
          myMedFacilityProvider.overrideWith(_FakeMyMedFacilityNotifier.new),
          myMedAppointmentsProvider
              .overrideWith(_FakeMyMedAppointmentsNotifier.new),
          myFamilyMembersProvider
              .overrideWith(_FakeMyFamilyMembersNotifier.new),
          myHealthLockerProvider.overrideWith(_FakeMyHealthLockerNotifier.new),
          myBloodDonorProvider.overrideWith(_FakeMyBloodDonorNotifier.new),
          savedMedClinicsProvider.overrideWith((ref) async => const []),
          notificationsNotifierProvider
              .overrideWith(_FakeNotificationsNotifier.new),
          mapLocationProvider.overrideWith(
            (_) => Stream.value(MapLocation.fallback),
          ),
        ],
        child: const MaterialApp(
          home: ProfileScreen(),
        ),
      ),
    );

    await tester.pump();
    await tester.pump(const Duration(milliseconds: 100));
  }

  group('ProfileScreen per-mode dispatching', () {
    testWidgets('Explorer mode renders Traveler Footprint, MAJOR FLAGS & Worldwide Flag Map',
        (tester) async {
      await pumpProfileForMode(tester, TeritoryMode.explorer);

      expect(find.text('Traveler Footprint'), findsOneWidget);
      expect(find.text('MAJOR FLAGS'), findsOneWidget);

      await tester.scrollUntilVisible(
        find.text('Worldwide Flag Map'),
        200,
        scrollable: find.byType(Scrollable).first,
      );
      expect(find.text('Worldwide Flag Map'), findsOneWidget);
    });

    testWidgets('Real Estate mode renders Property Profile, Active Listings & Register as Agent',
        (tester) async {
      await pumpProfileForMode(tester, TeritoryMode.realEstate);

      expect(find.text('Property Profile'), findsOneWidget);
      expect(find.text('Register as Agent'), findsOneWidget);
      expect(find.text('Active Listings'), findsOneWidget);

      expect(find.text('MAJOR FLAGS'), findsNothing);
      expect(find.text('Worldwide Flag Map'), findsNothing);
    });

    testWidgets('Jobs & Labors mode renders Work & Labor Profile & Register Your Skilled Trade',
        (tester) async {
      await pumpProfileForMode(tester, TeritoryMode.jobsLabors);

      expect(find.text('Work & Labor Profile'), findsOneWidget);
      expect(find.text('Register Your Skilled Trade'), findsOneWidget);

      expect(find.text('MAJOR FLAGS'), findsNothing);
      expect(find.text('Worldwide Flag Map'), findsNothing);
    });

    testWidgets('Constructions mode renders Builder & Site Profile & Register as Contractor or Supplier',
        (tester) async {
      await pumpProfileForMode(tester, TeritoryMode.constructions);

      expect(find.text('Builder & Site Profile'), findsOneWidget);
      expect(find.text('Register as Contractor or Supplier'), findsOneWidget);

      expect(find.text('MAJOR FLAGS'), findsNothing);
      expect(find.text('Worldwide Flag Map'), findsNothing);
    });

    testWidgets('Med mode renders Medical & Care Profile & Register Your Clinic, Lab or Pharmacy',
        (tester) async {
      await pumpProfileForMode(tester, TeritoryMode.med);

      expect(find.text('Medical & Care Profile'), findsOneWidget);
      expect(find.text('Register Your Clinic, Lab or Pharmacy'), findsOneWidget);

      expect(find.text('MAJOR FLAGS'), findsNothing);
      expect(find.text('Worldwide Flag Map'), findsNothing);
    });
  });

  group('EditProfileSheet & SettingsScreen mode adaptation', () {
    testWidgets('EditProfileSheet shows On a trip only in Explorer mode',
        (tester) async {
      SharedPreferences.setMockInitialValues({});
      tester.view.physicalSize = const Size(1200, 2400);
      tester.view.devicePixelRatio = 1.5;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      await tester.pumpWidget(
        ProviderScope(
          key: const ValueKey(TeritoryMode.explorer),
          overrides: [
            appModeProvider.overrideWith(
              () => _FakeAppModeNotifier(TeritoryMode.explorer),
            ),
          ],
          child: const MaterialApp(
            home: Scaffold(body: EditProfileSheet(profile: sampleProfile)),
          ),
        ),
      );
      await tester.pump();
      expect(find.text('On a trip'), findsOneWidget);

      await tester.pumpWidget(
        ProviderScope(
          key: const ValueKey(TeritoryMode.realEstate),
          overrides: [
            appModeProvider.overrideWith(
              () => _FakeAppModeNotifier(TeritoryMode.realEstate),
            ),
          ],
          child: const MaterialApp(
            home: Scaffold(body: EditProfileSheet(profile: sampleProfile)),
          ),
        ),
      );
      await tester.pump();
      expect(find.text('On a trip'), findsNothing);
      expect(
        find.text('Hide your profile details from non-connections.'),
        findsOneWidget,
      );
    });

    testWidgets('SettingsScreen adapts Preferences tiles by active mode',
        (tester) async {
      SharedPreferences.setMockInitialValues({});
      tester.view.physicalSize = const Size(1200, 2400);
      tester.view.devicePixelRatio = 1.5;
      addTearDown(() {
        tester.view.resetPhysicalSize();
        tester.view.resetDevicePixelRatio();
      });

      Future<void> pumpSettings(TeritoryMode mode) async {
        await tester.pumpWidget(
          ProviderScope(
            key: ValueKey(mode),
            overrides: [
              appModeProvider.overrideWith(() => _FakeAppModeNotifier(mode)),
              myProfileProvider.overrideWith((ref) async => sampleProfile),
            ],
            child: const MaterialApp(home: SettingsScreen()),
          ),
        );
        await tester.pump();
        await tester.pump(const Duration(milliseconds: 50));
      }

      await pumpSettings(TeritoryMode.explorer);
      expect(find.text('Current Mode'), findsOneWidget);
      expect(find.text('Wishlist & Saved Expeditions'), findsOneWidget);
      expect(find.text('Map Theme Default'), findsOneWidget);

      await pumpSettings(TeritoryMode.realEstate);
      expect(find.text('Current Mode'), findsOneWidget);
      expect(find.text('Saved Properties & Watchlist'), findsOneWidget);
      expect(find.text('Wishlist & Saved Expeditions'), findsNothing);

      await pumpSettings(TeritoryMode.jobsLabors);
      expect(find.text('Current Mode'), findsOneWidget);
      expect(find.text('My Jobs & Worker Status'), findsOneWidget);
      expect(find.text('Wishlist & Saved Expeditions'), findsNothing);

      await pumpSettings(TeritoryMode.constructions);
      expect(find.text('Current Mode'), findsOneWidget);
      expect(find.text('Construction Projects & Quotes'), findsOneWidget);
      expect(find.text('Wishlist & Saved Expeditions'), findsNothing);

      await pumpSettings(TeritoryMode.med);
      expect(find.text('Current Mode'), findsOneWidget);
      expect(find.text('Appointments & Health Locker'), findsOneWidget);
      expect(find.text('Wishlist & Saved Expeditions'), findsNothing);
    });
  });
}
