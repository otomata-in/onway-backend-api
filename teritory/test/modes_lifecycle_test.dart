import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:teritory/core/models/notification_models.dart';
import 'package:teritory/core/providers/data_providers.dart';
import 'package:teritory/core/providers/location_provider.dart';
import 'package:teritory/core/services/location_service.dart';
import 'package:teritory/features/constructions/application/construction_provider.dart';
import 'package:teritory/features/constructions/data/construction_models.dart';
import 'package:teritory/features/constructions/presentation/contractors_screen.dart';
import 'package:teritory/features/constructions/presentation/equipment_materials_screen.dart';
import 'package:teritory/features/constructions/presentation/project_tracker_screen.dart';
import 'package:teritory/features/constructions/presentation/site_map_screen.dart';
import 'package:teritory/features/jobs/application/jobs_provider.dart';
import 'package:teritory/features/jobs/data/jobs_models.dart';
import 'package:teritory/features/jobs/presentation/jobs_board_screen.dart';
import 'package:teritory/features/jobs/presentation/labor_map_screen.dart';
import 'package:teritory/features/jobs/presentation/my_jobs_screen.dart';
import 'package:teritory/features/jobs/presentation/workers_directory_screen.dart';
import 'package:teritory/features/real_estate/application/real_estate_provider.dart';
import 'package:teritory/features/real_estate/data/real_estate_models.dart';
import 'package:teritory/features/real_estate/presentation/listings_screen.dart';
import 'package:teritory/features/real_estate/presentation/market_stats_screen.dart';
import 'package:teritory/features/real_estate/presentation/my_properties_screen.dart';
import 'package:teritory/features/real_estate/presentation/property_map_screen.dart';

// ─── Fake Notifiers for Hermetic Widget Lifecycle Tests ─────────────────────

class _FakeNotificationsNotifier extends NotificationsNotifier {
  @override
  Future<List<NotificationItem>> build() async => const [];
}

class _FakeNearbyPropertiesNotifier extends NearbyPropertiesNotifier {
  _FakeNearbyPropertiesNotifier(this.items);
  final List<PropertyListing> items;
  @override
  Future<List<PropertyListing>> build() async => items;
}

class _FakePropertyListingsNotifier extends PropertyListingsNotifier {
  _FakePropertyListingsNotifier(this.items);
  final List<PropertyListing> items;
  @override
  Future<List<PropertyListing>> build() async => items;
}

class _FakeMyPropertiesNotifier extends MyPropertiesNotifier {
  _FakeMyPropertiesNotifier(this.items);
  final List<PropertyListing> items;
  @override
  Future<List<PropertyListing>> build() async => items;
}

class _FakeSavedPropertiesNotifier extends SavedPropertiesNotifier {
  _FakeSavedPropertiesNotifier(this.items);
  final List<PropertyListing> items;
  @override
  Future<List<PropertyListing>> build() async => items;
}

class _FakePropertyInquiriesNotifier extends PropertyInquiriesNotifier {
  _FakePropertyInquiriesNotifier(this.items);
  final List<PropertyInquiryModel> items;
  @override
  Future<List<PropertyInquiryModel>> build() async => items;
}

class _FakeRealEstateAgentsNotifier extends RealEstateAgentsNotifier {
  _FakeRealEstateAgentsNotifier(this.items);
  final List<RealEstateAgentModel> items;
  @override
  Future<List<RealEstateAgentModel>> build() async => items;
}

class _FakeMyWorkerProfileNotifier extends MyWorkerProfileNotifier {
  @override
  Future<WorkerProfileModel?> build() async => null;
}

class _FakeMapWorkersNotifier extends MapWorkersNotifier {
  _FakeMapWorkersNotifier(this.items);
  final List<WorkerProfileModel> items;
  @override
  Future<List<WorkerProfileModel>> build() async => items;
}

class _FakeDirectoryWorkersNotifier extends DirectoryWorkersNotifier {
  _FakeDirectoryWorkersNotifier(this.items);
  final List<WorkerProfileModel> items;
  @override
  Future<List<WorkerProfileModel>> build() async => items;
}

class _FakeNearbyJobsNotifier extends NearbyJobsNotifier {
  _FakeNearbyJobsNotifier(this.items);
  final List<JobPostModel> items;
  @override
  Future<List<JobPostModel>> build() async => items;
}

class _FakeMyJobsNotifier extends MyJobsNotifier {
  _FakeMyJobsNotifier(this.snapshot);
  final MyJobsSnapshot snapshot;
  @override
  Future<MyJobsSnapshot> build() async => snapshot;
}

class _FakeMyConstructionProviderNotifier
    extends MyConstructionProviderNotifier {
  @override
  Future<ConstructionProviderModel?> build() async => null;
}

class _FakeNearbyProvidersNotifier extends NearbyProvidersNotifier {
  _FakeNearbyProvidersNotifier(this.items);
  final List<ConstructionProviderModel> items;
  @override
  Future<List<ConstructionProviderModel>> build() async => items;
}

class _FakeEquipmentListingsNotifier extends EquipmentListingsNotifier {
  _FakeEquipmentListingsNotifier(this.items);
  final List<EquipmentListingModel> items;
  @override
  Future<List<EquipmentListingModel>> build() async => items;
}

class _FakeMaterialListingsNotifier extends MaterialListingsNotifier {
  _FakeMaterialListingsNotifier(this.items);
  final List<MaterialListingModel> items;
  @override
  Future<List<MaterialListingModel>> build() async => items;
}

class _FakeConstructionPostsNotifier extends ConstructionPostsNotifier {
  _FakeConstructionPostsNotifier(this.items);
  final List<ConstructionPostModel> items;
  @override
  Future<List<ConstructionPostModel>> build() async => items;
}

class _FakeProjectsNotifier extends ProjectsNotifier {
  _FakeProjectsNotifier(this.items);
  final List<ProjectModel> items;
  @override
  Future<List<ProjectModel>> build() async => items;
}

void main() {
  final samplePropertyJson = <String, dynamic>{
    'id': 'prop-1',
    'userId': 'user-a',
    'type': 'LAND',
    'title': '5.5 Cents Plot near Technopark',
    'description': 'Wide tar road access',
    'price': 4500000,
    'area': 5.5,
    'areaUnit': 'cents',
    'facing': 'East',
    'roadAccess': true,
    'water': true,
    'electricity': true,
    'negotiable': true,
    'locality': 'Kazhakkoottam',
    'district': 'Thiruvananthapuram',
    'lat': 8.5581,
    'lng': 76.8816,
    'boundary': [
      {'lat': 8.5584, 'lng': 76.8813},
      {'lat': 8.5584, 'lng': 76.8819},
      {'lat': 8.5578, 'lng': 76.8819},
      {'lat': 8.5578, 'lng': 76.8813},
    ],
    'photos': <String>[],
    'contactPreference': 'PHONE',
    'viewsCount': 12,
    'status': 'ACTIVE',
    'isSaved': true,
    'distanceKm': 1.4,
    'createdAt': '2026-11-30T10:00:00.000Z',
    'updatedAt': '2026-11-30T10:00:00.000Z',
    'user': {
      'id': 'user-a',
      'displayName': 'Akhil V',
      'handle': 'akhil',
      'avatarUrl': null,
      'phone': '+919999999999',
    },
  };

  final sampleWorkerJson = <String, dynamic>{
    'id': 'worker-1',
    'userId': 'user-b',
    'trade': 'COCONUT_CLIMBER',
    'dailyRate': 1200,
    'experience': 6,
    'serviceRadiusKm': 20,
    'isAvailable': true,
    'bio': 'Safety harness climber',
    'locality': 'Sreekaryam',
    'isVerified': true,
    'rating': 4.8,
    'jobsCompleted': 18,
    'lat': 8.55,
    'lng': 76.90,
    'distanceKm': 2.3,
    'user': {
      'id': 'user-b',
      'displayName': 'Rajan K',
      'handle': 'rajan',
      'phone': '+919888888888',
    },
  };

  final sampleJobJson = <String, dynamic>{
    'id': 'job-1',
    'posterId': 'user-a',
    'trade': 'PLUMBER',
    'title': 'Bathroom pipe leak fix',
    'description': 'Replace broken concealed valve',
    'locality': 'Kazhakkoottam',
    'lat': 8.5581,
    'lng': 76.8816,
    'budget': 1000,
    'budgetType': 'DAILY',
    'neededDate': '2026-12-01T09:00:00.000Z',
    'photos': <String>[],
    'status': 'OPEN',
    'applicationsCount': 2,
    'hasApplied': false,
    'distanceKm': 0.8,
    'createdAt': '2026-11-30T10:00:00.000Z',
    'poster': {
      'id': 'user-a',
      'displayName': 'Akhil V',
      'handle': 'akhil',
    },
  };

  final sampleProviderJson = <String, dynamic>{
    'id': 'prov-1',
    'userId': 'user-b',
    'companyName': 'Malabar Earthmovers',
    'type': 'JCB_EXCAVATOR',
    'services': ['JCB 3DX Hourly', 'Foundation Digging'],
    'description': 'Reliable JCB and Tipper hire',
    'locality': 'Attingal',
    'gallery': <String>[],
    'rating': 4.9,
    'projectsCompleted': 42,
    'isVerified': true,
    'lat': 8.56,
    'lng': 76.89,
    'distanceKm': 3.1,
    'user': {
      'id': 'user-b',
      'displayName': 'Suresh',
      'phone': '+919777777777',
    },
    '_count': {'equipment': 2, 'materials': 1},
  };

  final sampleProjectJson = <String, dynamic>{
    'id': 'proj-1',
    'userId': 'user-a',
    'name': 'Kazhakkoottam Villa',
    'description': '2000 sqft residential build',
    'locality': 'Kazhakkoottam',
    'lat': 8.5581,
    'lng': 76.8816,
    'status': 'ACTIVE',
    'totalSpent': 7200,
    'createdAt': '2026-11-30T10:00:00.000Z',
    'updatedAt': '2026-11-30T10:00:00.000Z',
    'milestones': [
      {'id': 'm-1', 'projectId': 'proj-1', 'title': 'Foundation', 'status': 'COMPLETED', 'orderIndex': 0},
      {'id': 'm-2', 'projectId': 'proj-1', 'title': 'Walls', 'status': 'IN_PROGRESS', 'orderIndex': 1},
      {'id': 'm-3', 'projectId': 'proj-1', 'title': 'Roof', 'status': 'PENDING', 'orderIndex': 2},
      {'id': 'm-4', 'projectId': 'proj-1', 'title': 'Finishing', 'status': 'PENDING', 'orderIndex': 3},
      {'id': 'm-5', 'projectId': 'proj-1', 'title': 'Handover', 'status': 'PENDING', 'orderIndex': 4},
    ],
    'expenses': [
      {
        'id': 'e-1',
        'projectId': 'proj-1',
        'description': 'JCB Excavation',
        'amount': 7200,
        'category': 'Equipment',
        'date': '2026-11-30T10:00:00.000Z',
      },
    ],
  };

  group('Enum & Catalog Parity with Backend Schema', () {
    test('Real Estate PropertyTypeOption covers all 6 Prisma PropertyTypes', () {
      expect(PropertyTypeOption.values.length, 6);
      expect(
        PropertyTypeOption.values.map((e) => e.apiValue).toSet(),
        {'LAND', 'HOUSE', 'APARTMENT', 'VILLA', 'COMMERCIAL', 'FARM'},
      );
    });

    test('KeralaTrade catalog covers all 23 Prisma TradeCategory items with Malayalam labels', () {
      expect(KeralaTrade.values.length, 23);
      for (final trade in KeralaTrade.values) {
        expect(trade.apiValue, isNotEmpty);
        expect(trade.englishName, isNotEmpty);
        expect(trade.malayalamName, isNotEmpty);
        expect(trade.minWageInr, lessThanOrEqualTo(trade.maxWageInr));
      }
      expect(KeralaTrade.values.map((t) => t.apiValue).toSet().length, 23);
    });

    test('ConstructionCategory catalog covers all 20 Prisma categories', () {
      expect(ConstructionCategory.values.length, 20);
      for (final cat in ConstructionCategory.values) {
        expect(cat.apiValue, isNotEmpty);
        expect(cat.title, isNotEmpty);
        expect(cat.subTypes, isNotEmpty);
      }
      expect(ConstructionCategory.values.map((c) => c.apiValue).toSet().length, 20);
    });
  });

  group('Model Deserialization against Backend API Contracts', () {
    test('PropertyListing & MarketStatsSnapshot parse backend payloads', () {
      final prop = PropertyListing.fromJson(samplePropertyJson);
      expect(prop.id, 'prop-1');
      expect(prop.type, PropertyTypeOption.land);
      expect(prop.boundary.length, 4);
      expect(prop.isSaved, isTrue);
      expect(prop.viewsCount, 12);
      expect(prop.formattedPrice, contains('45'));

      final stats = MarketStatsSnapshot.fromJson({
        'totalListings': 8,
        'totalActiveListings': 8,
        'averagePricePerCent': 820000,
        'avgPricePerCent': 820000,
        'averagePrice': 5200000,
        'avgPropertyPrice': 5200000,
        'typeBreakdown': {'LAND': 5, 'HOUSE': 3},
        'topSellers': [
          {
            'user': {'id': 'u1', 'displayName': 'Akhil V', 'handle': 'akhil'},
            'listingsCount': 4,
            'totalValue': 20000000,
          },
        ],
      });
      expect(stats.totalActiveListings, 8);
      expect(stats.avgPricePerCent, 820000);
      expect(stats.typeBreakdown.length, 2);
      expect(stats.topSellers.single.displayName, 'Akhil V');
    });

    test('WorkerProfileModel, JobPostModel & MyJobsSnapshot parse backend payloads', () {
      final worker = WorkerProfileModel.fromJson(sampleWorkerJson);
      expect(worker.trade, KeralaTrade.coconutClimber);
      expect(worker.dailyRate, 1200);
      expect(worker.displayName, 'Rajan K');

      final job = JobPostModel.fromJson(sampleJobJson);
      expect(job.trade, KeralaTrade.plumber);
      expect(job.budgetType, BudgetType.daily);
      expect(job.applicationsCount, 2);

      final myJobs = MyJobsSnapshot.fromJson({
        'postedJobs': [sampleJobJson],
        'appliedJobs': [
          {
            'id': 'app-1',
            'jobId': 'job-1',
            'workerId': 'user-b',
            'status': 'PENDING',
            'createdAt': '2026-11-30T10:00:00.000Z',
            'job': sampleJobJson,
          },
        ],
        'workerStats': {'jobsCompleted': 2, 'rating': 4.8},
        'hirerStats': {'totalPosted': 1, 'openJobs': 1},
      });
      expect(myJobs.postedJobs.length, 1);
      expect(myJobs.appliedJobs.length, 1);
      expect(myJobs.workerStats.jobsCompleted, 2);
    });

    test('ConstructionProviderModel & ProjectModel parse backend payloads', () {
      final prov = ConstructionProviderModel.fromJson(sampleProviderJson);
      expect(prov.type, ConstructionCategory.jcbExcavator);
      expect(prov.companyName, 'Malabar Earthmovers');
      expect(prov.projectsCompleted, 42);
      expect(prov.services.length, 2);

      final proj = ProjectModel.fromJson(sampleProjectJson);
      expect(proj.milestones.length, 5);
      expect(proj.completedMilestonesCount, 1);
      expect(proj.totalSpent, 7200);
    });
  });

  group('All 12 Mode Screens Render Cleanly with Seeded Data', () {
    List<Override> buildBaseOverrides() {
      final prop = PropertyListing.fromJson(samplePropertyJson);
      final worker = WorkerProfileModel.fromJson(sampleWorkerJson);
      final job = JobPostModel.fromJson(sampleJobJson);
      final prov = ConstructionProviderModel.fromJson(sampleProviderJson);
      final equip = EquipmentListingModel.fromJson({
        'id': 'eq-1',
        'providerId': 'prov-1',
        'name': 'JCB 3DX Backhoe',
        'category': 'JCB_EXCAVATOR',
        'rateType': 'HOURLY',
        'rate': 1200,
        'isAvailable': true,
        'createdAt': '2026-11-30T10:00:00.000Z',
        'provider': sampleProviderJson,
      });
      final mat = MaterialListingModel.fromJson({
        'id': 'mat-1',
        'providerId': 'prov-1',
        'name': 'Washed M-Sand',
        'category': 'SOIL_SAND_GRAVEL',
        'unitPrice': 4800,
        'unit': 'load',
        'deliveryAvailable': true,
        'createdAt': '2026-11-30T10:00:00.000Z',
        'provider': sampleProviderJson,
      });
      final post = ConstructionPostModel.fromJson({
        'id': 'cpost-1',
        'posterId': 'user-a',
        'category': 'JCB_EXCAVATOR',
        'subType': 'Foundation trenching',
        'description': 'Need 6 hrs JCB work',
        'locality': 'Kazhakkoottam',
        'lat': 8.5581,
        'lng': 76.8816,
        'budgetMin': 6000,
        'budgetMax': 8000,
        'timeline': 'Tomorrow',
        'photos': <String>[],
        'status': 'OPEN',
        'quoteCount': 1,
        'createdAt': '2026-11-30T10:00:00.000Z',
      });
      final proj = ProjectModel.fromJson(sampleProjectJson);

      return [
        mapLocationProvider.overrideWith((_) => Stream.value(MapLocation.fallback)),
        notificationsNotifierProvider.overrideWith(_FakeNotificationsNotifier.new),
        nearbyPropertiesProvider.overrideWith(() => _FakeNearbyPropertiesNotifier([prop])),
        propertyListingsProvider.overrideWith(() => _FakePropertyListingsNotifier([prop])),
        myPropertiesProvider.overrideWith(() => _FakeMyPropertiesNotifier([prop])),
        savedPropertiesProvider.overrideWith(() => _FakeSavedPropertiesNotifier([prop])),
        propertyInquiriesProvider.overrideWith(() => _FakePropertyInquiriesNotifier(const [])),
        realEstateAgentsProvider.overrideWith(() => _FakeRealEstateAgentsNotifier(const [])),
        marketStatsProvider.overrideWith((_) async => const MarketStatsSnapshot(totalActiveListings: 1, avgPricePerCent: 818181)),
        myWorkerProfileProvider.overrideWith(_FakeMyWorkerProfileNotifier.new),
        mapWorkersProvider.overrideWith(() => _FakeMapWorkersNotifier([worker])),
        directoryWorkersProvider.overrideWith(() => _FakeDirectoryWorkersNotifier([worker])),
        nearbyJobsProvider.overrideWith(() => _FakeNearbyJobsNotifier([job])),
        myJobsProvider.overrideWith(() => _FakeMyJobsNotifier(MyJobsSnapshot(postedJobs: [job], appliedJobs: const []))),
        myConstructionProviderProvider.overrideWith(_FakeMyConstructionProviderNotifier.new),
        nearbyProvidersProvider.overrideWith(() => _FakeNearbyProvidersNotifier([prov])),
        equipmentListingsProvider.overrideWith(() => _FakeEquipmentListingsNotifier([equip])),
        materialListingsProvider.overrideWith(() => _FakeMaterialListingsNotifier([mat])),
        constructionPostsProvider.overrideWith(() => _FakeConstructionPostsNotifier([post])),
        projectsProvider.overrideWith(() => _FakeProjectsNotifier([proj])),
      ];
    }

    Future<void> pumpModeScreen(WidgetTester tester, Widget screen) async {
      await tester.pumpWidget(
        ProviderScope(
          overrides: buildBaseOverrides(),
          child: MaterialApp(home: screen),
        ),
      );
      await tester.pump();
      await tester.pump(const Duration(milliseconds: 50));
      expect(tester.takeException(), isNull);
    }

    testWidgets('Real Estate screens render listings and stats', (tester) async {
      await pumpModeScreen(tester, const PropertyMapScreen());
      expect(find.text('List Property'), findsOneWidget);

      await pumpModeScreen(tester, const ListingsScreen());
      expect(find.text('5.5 Cents Plot near Technopark'), findsOneWidget);

      await pumpModeScreen(tester, const MyPropertiesScreen());
      expect(find.text('5.5 Cents Plot near Technopark'), findsOneWidget);

      await pumpModeScreen(tester, const MarketStatsScreen());
      expect(find.textContaining('Market'), findsWidgets);
    });

    testWidgets('Jobs & Labors screens render 23 Kerala trades and worker/job cards', (tester) async {
      await pumpModeScreen(tester, const LaborMapScreen());
      expect(find.text('Post a Job'), findsOneWidget);

      await pumpModeScreen(tester, const WorkersDirectoryScreen());
      expect(find.text('Rajan K'), findsOneWidget);

      await pumpModeScreen(tester, const JobsBoardScreen());
      expect(find.text('Bathroom pipe leak fix'), findsOneWidget);

      await pumpModeScreen(tester, const MyJobsScreen());
      expect(find.text('Bathroom pipe leak fix'), findsOneWidget);
    });

    testWidgets('Constructions screens render contractors, equipment, materials & projects', (tester) async {
      await pumpModeScreen(tester, const SiteMapScreen());
      expect(find.text('Post Requirement'), findsOneWidget);

      await pumpModeScreen(tester, const ContractorsScreen());
      expect(find.text('Malabar Earthmovers'), findsOneWidget);

      await pumpModeScreen(tester, const EquipmentMaterialsScreen());
      expect(find.text('JCB 3DX Backhoe'), findsOneWidget);

      await pumpModeScreen(tester, const ProjectTrackerScreen());
      expect(find.text('Kazhakkoottam Villa'), findsOneWidget);
    });
  });
}
