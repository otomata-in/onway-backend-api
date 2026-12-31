import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'dart:typed_data';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/upload/presigned_upload_manager.dart';
import 'package:sellox/core/storage/disk_json_cache.dart';
import 'package:sellox/features/sell/application/sell_draft_controller.dart';
import 'package:sellox/features/sell/data/sell_repository.dart';
import 'package:sellox/features/sell/domain/sell_models.dart';
import 'package:sellox/features/sell/presentation/sell_strings.dart';
import 'package:sellox/features/sell/sell_routes.dart';

class _MockSellRepository extends Mock implements SellRepository {}

/// Upload manager that succeeds immediately and records what it was asked to upload.
class _FakeUploadManager extends Mock implements PresignedUploadManager {
  final List<UploadTaskRequest> requests = <UploadTaskRequest>[];

  @override
  Stream<Map<String, MediaUploadState>> get states =>
      const Stream<Map<String, MediaUploadState>>.empty();

  @override
  Future<MediaUploadState> enqueue(UploadTaskRequest request) async {
    requests.add(request);
    return MediaUploadState(
      localAssetId: request.localAssetId,
      stage: MediaUploadStage.processing,
      mediaId: 'media_${requests.length}',
    );
  }

  @override
  void cancel(String localAssetId) {}
}

void main() {
  late _MockSellRepository repo;
  late DiskJsonCache cache;

  setUp(() {
    repo = _MockSellRepository();
    cache = DiskJsonCache.inMemory(namespace: 'drafts_test');
  });

  group('SellDraftState & domain invariants', () {
    test('exports canonical sellRoutes (/sell and /sell/draft/:id)', () {
      final paths = sellRoutes.map((r) => r.path).toList();
      expect(paths, containsAll(<String>['/sell', '/sell/draft/:id']));
    });

    test('supports pan-India publishing across all states and rejects out-of-India coordinates', () {
      const tvm = SellLocationPoint(lat: 8.5581, lng: 76.8816);
      const kochi = SellLocationPoint(lat: 9.9312, lng: 76.2673);
      const guruvayur = SellLocationPoint(lat: 10.5934, lng: 76.0801);
      const delhi = SellLocationPoint(lat: 28.6139, lng: 77.2090);
      const mumbai = SellLocationPoint(lat: 19.0760, lng: 72.8777);
      const kolkata = SellLocationPoint(lat: 22.5726, lng: 88.3639);
      const london = SellLocationPoint(lat: 51.5074, lng: -0.1278);

      expect(tvm.isInsideIndia, isTrue);
      expect(kochi.isInsideIndia, isTrue);
      expect(guruvayur.isInsideIndia, isTrue);
      expect(delhi.isInsideIndia, isTrue);
      expect(mumbai.isInsideIndia, isTrue);
      expect(kolkata.isInsideIndia, isTrue);
      expect(london.isInsideIndia, isFalse);

      expect(
        const SellDraftState(localDraftId: 'd_delhi', location: delhi).isInServiceArea,
        isTrue,
      );
    });

    test('parses GeoJSON polygon boundary vertices stripping duplicate closing point', () {
      final vertices = SellDraftState.parseBoundaryGeoJsonVertices(<String, Object?>{
        'type': 'Polygon',
        'coordinates': <Object?>[
          <Object?>[
            <Object?>[76.0800, 10.5930],
            <Object?>[76.0803, 10.5930],
            <Object?>[76.0803, 10.5933],
            <Object?>[76.0800, 10.5933],
            <Object?>[76.0800, 10.5930],
          ],
        ],
      });
      expect(vertices, hasLength(4));
      expect(vertices.first.latitude, closeTo(10.5930, 1e-6));
      expect(vertices.first.longitude, closeTo(76.0800, 1e-6));
    });

    test('detects missing-zero warning when price < 30% of comparable median', () {
      const low = SellDraftState(
        localDraftId: 'd1',
        priceInr: 45000,
        comparableMedianInr: 450000,
      );
      const fair = SellDraftState(
        localDraftId: 'd2',
        priceInr: 420000,
        comparableMedianInr: 450000,
      );
      expect(low.showsMissingZeroWarning, isTrue);
      expect(fair.showsMissingZeroWarning, isFalse);
    });

    test('computes spherical cents/sqft area and blocks self-intersecting bow-tie', () {
      // Valid ~5 cent square near Kazhakkoottam (side ~14.2m -> ~202 m² ~= 5 cents)
      final validPlot = <LatLng>[
        const LatLng(8.55800, 76.88100),
        const LatLng(8.55800, 76.88113),
        const LatLng(8.55813, 76.88113),
        const LatLng(8.55813, 76.88100),
      ];
      final summary = BoundaryAreaSummary.fromVertices(validPlot);
      expect(summary.isValid, isTrue);
      expect(summary.hasIntersection, isFalse);
      expect(summary.cents, greaterThan(4.5));
      expect(summary.cents, lessThan(6.0));
      expect((summary.sqFt / summary.cents - 435.6).abs(), lessThan(2.0));

      // Self-intersecting bow-tie
      final bowTie = <LatLng>[
        const LatLng(8.55800, 76.88100),
        const LatLng(8.55813, 76.88113),
        const LatLng(8.55800, 76.88113),
        const LatLng(8.55813, 76.88100),
      ];
      final bad = BoundaryAreaSummary.fromVertices(bowTie);
      expect(bad.isValid, isFalse);
      expect(bad.hasIntersection, isTrue);
      expect(bad.sqMeters, 0.0);
    });

    test('bilingual SellStrings expose en and ml labels', () {
      expect(SellStrings.of(lookupAppLocalizations(const Locale('en'))).publish, 'Publish Listing');
      expect(SellStrings.of(lookupAppLocalizations(const Locale('ml'))).publish, 'പ്രസിദ്ധീകരിക്കുക');
    });
  });

  group('SellDraftController', () {
    test('requires concrete mode when initialized from all', () {
      final ctrl = SellDraftController(
        draftId: 'd_all',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'all',
      );
      expect(ctrl.state.needsConcreteMode, isTrue);
      ctrl.selectMode('motors');
      expect(ctrl.state.needsConcreteMode, isFalse);
      expect(ctrl.state.modeKey, 'motors');
      ctrl.dispose();
    });

    test('clears condition for real_estate and locks price=0 for GIVEAWAY', () {
      final ctrl = SellDraftController(
        draftId: 'd_re',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'motors',
      );
      ctrl.setCondition(ItemCondition.good);
      expect(ctrl.state.condition, ItemCondition.good);

      ctrl.selectMode('real_estate');
      expect(ctrl.state.condition, isNull);
      ctrl.setCondition(ItemCondition.likeNew);
      expect(ctrl.state.condition, isNull);

      ctrl.setPriceInr(50000);
      ctrl.setListingType(ListingType.giveaway);
      expect(ctrl.state.priceInr, 0);
      ctrl.dispose();
    });

    test('400ms local offline auto-save writes draft to DiskJsonCache and restores', () async {
      final ctrl = SellDraftController(
        draftId: 'd_offline',
        repository: repo,
        draftCache: cache,
        localSaveDebounce: const Duration(milliseconds: 50),
      );
      ctrl.setOffline(true);
      ctrl.selectMode('gadgets');
      ctrl.selectCategory('gadgets.laptop');
      ctrl.setTitle('MacBook Pro 14 M3');
      ctrl.setPriceInr(125000);

      await Future<void>.delayed(const Duration(milliseconds: 120));
      final entry = await cache.read(SellDraftController.cacheKeyFor('d_offline'));
      expect(entry, isNotNull);

      final restored = SellDraftState.fromJson(
        Map<String, Object?>.from(entry!.data! as Map<Object?, Object?>),
      );
      expect(restored.modeKey, 'gadgets');
      expect(restored.categoryKey, 'gadgets.laptop');
      expect(restored.title, 'MacBook Pro 14 M3');
      expect(restored.priceInr, 125000);
      expect(restored.hasPendingSync, isTrue);
      ctrl.dispose();
    });

    test('flushPendingSync creates server draft on reconnect', () async {
      when(
        () => repo.createDraft(
          payload: any(named: 'payload'),
          idempotencyKey: any(named: 'idempotencyKey'),
        ),
      ).thenAnswer(
        (_) async => <String, Object?>{
          'id': 'lst_1',
          'publicCode': 'SX-AB12CD',
          'version': 1,
        },
      );

      final ctrl = SellDraftController(
        draftId: 'd_sync',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'motors',
        initialCategoryKey: 'motors.bike',
      );
      ctrl.setOffline(true);
      ctrl.setTitle('Honda Activa 6G');
      ctrl.setPriceInr(52000);

      ctrl.setOffline(false);
      await Future<void>.delayed(const Duration(milliseconds: 50));

      expect(ctrl.state.serverListingId, 'lst_1');
      expect(ctrl.state.publicCode, 'SX-AB12CD');
      expect(ctrl.state.hasPendingSync, isFalse);
      ctrl.dispose();
    });

    test('boundary drawer blocks self-intersection and applies valid cents area', () {
      final ctrl = SellDraftController(
        draftId: 'd_land',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'real_estate',
        initialCategoryKey: 'real_estate.land',
      );
      expect(ctrl.addBoundaryVertex(const LatLng(8.55800, 76.88100)), isTrue);
      expect(ctrl.addBoundaryVertex(const LatLng(8.55813, 76.88113)), isTrue);
      expect(ctrl.addBoundaryVertex(const LatLng(8.55800, 76.88113)), isTrue);
      // Closing crossing edge should fail guard
      expect(ctrl.addBoundaryVertex(const LatLng(8.55813, 76.88100)), isFalse);
      expect(ctrl.state.boundaryError, isNotNull);

      ctrl.undoBoundaryVertex();
      expect(ctrl.state.boundaryError, isNull);
      ctrl.applyBoundaryAreaToAttributes();
      expect(ctrl.state.attributes['area_unit'], 'cents');
      expect((ctrl.state.attributes['area_value'] as double), greaterThan(0));
      ctrl.dispose();
    });

    test('prevents deleting final usable photo on ACTIVE listing', () async {
      final ctrl = SellDraftController(
        draftId: 'd_active',
        repository: repo,
        draftCache: cache,
      );
      ctrl.state = ctrl.state.copyWith(
        status: ListingStatus.active,
        mediaItems: const <SellMediaItem>[
          SellMediaItem(
            localAssetId: 'a1',
            mediaId: 'm1',
            sortOrder: 0,
            status: SellMediaItemStatus.ready,
          ),
        ],
      );
      final removed = await ctrl.removeMedia('a1');
      expect(removed, isFalse);
      expect(ctrl.state.mediaItems.length, 1);
      ctrl.dispose();
    });

    test('reorderMedia updates sortOrder cleanly', () async {
      final ctrl = SellDraftController(
        draftId: 'd_reorder',
        repository: repo,
        draftCache: cache,
      );
      ctrl.state = ctrl.state.copyWith(
        mediaItems: const <SellMediaItem>[
          SellMediaItem(localAssetId: 'a1', sortOrder: 0, status: SellMediaItemStatus.ready),
          SellMediaItem(localAssetId: 'a2', sortOrder: 1, status: SellMediaItemStatus.ready),
        ],
      );
      await ctrl.reorderMedia(0, 2);
      expect(ctrl.state.mediaItems.map((m) => m.localAssetId).toList(), <String>['a2', 'a1']);
      expect(ctrl.state.mediaItems[0].sortOrder, 0);
      expect(ctrl.state.mediaItems[1].sortOrder, 1);
      ctrl.dispose();
    });

    test('addAndUploadMedia marks failed gracefully when uploadManager is null', () async {
      final ctrl = SellDraftController(
        draftId: 'd_media',
        repository: repo,
        draftCache: cache,
      );
      await ctrl.addAndUploadMedia(
        bytes: Uint8List.fromList(<int>[1, 2, 3]),
        fileName: 'cam.jpg',
        mimeType: 'image/jpeg',
        takenInApp: true,
      );
      expect(ctrl.state.mediaItems.single.takenInApp, isTrue);
      expect(ctrl.state.mediaItems.single.status, SellMediaItemStatus.failed);
      ctrl.dispose();
    });

    group('posting a listing', () {
      late _FakeUploadManager uploads;
      late SellDraftController ctrl;
      final photo = Uint8List.fromList(<int>[1, 2, 3]);

      void stubCreate() => when(
            () => repo.createDraft(
              payload: any(named: 'payload'),
              idempotencyKey: any(named: 'idempotencyKey'),
            ),
          ).thenAnswer((_) async => <String, Object?>{'id': 'lst_1', 'version': 1});

      Future<void> settle() =>
          Future<void>.delayed(const Duration(milliseconds: 60));

      Future<void> addPhoto() => ctrl.addAndUploadMedia(
            bytes: photo,
            fileName: 'a.jpg',
            mimeType: 'image/jpeg',
            takenInApp: false,
          );

      setUp(() {
        uploads = _FakeUploadManager();
        ctrl = SellDraftController(
          draftId: 'd_post',
          repository: repo,
          draftCache: cache,
          uploadManager: uploads,
          mediaPollInterval: const Duration(milliseconds: 10),
        );
      });
      tearDown(() => ctrl.dispose());

      test('photos wait for a category, then upload into one shared draft', () async {
        stubCreate();
        when(() => repo.fetchListing('lst_1')).thenAnswer(
          (_) async => <String, Object?>{
            'media': <Object?>[
              <String, Object?>{'id': 'media_1', 'status': 'READY'},
              <String, Object?>{'id': 'media_2', 'status': 'REJECTED'},
            ],
          },
        );

        await addPhoto();
        await addPhoto();
        expect(uploads.requests, isEmpty);
        expect(
          ctrl.state.mediaItems.map((m) => m.status),
          everyElement(SellMediaItemStatus.queued),
        );

        ctrl
          ..selectMode('gadgets')
          ..selectCategory('gadgets.phone');
        await settle();

        expect(uploads.requests.map((r) => r.listingId), <String>['lst_1', 'lst_1']);
        final payload = verify(
          () => repo.createDraft(
            payload: captureAny(named: 'payload'),
            idempotencyKey: any(named: 'idempotencyKey'),
          ),
        ).captured.single as Map<String, Object?>;
        expect(payload['categoryKey'], 'gadgets.phone');
        expect(payload.containsKey('title'), isFalse);

        // Only what the server reports as READY counts towards publishing.
        expect(ctrl.state.mediaItems[0].status, SellMediaItemStatus.ready);
        expect(ctrl.state.mediaItems[1].status, SellMediaItemStatus.failed);
        expect(ctrl.state.usableMediaCount, 1);
      });

      test('later saves send only edited fields and clear removed attributes', () async {
        stubCreate();
        when(
          () => repo.updateDraft(
            listingId: any(named: 'listingId'),
            patch: any(named: 'patch'),
          ),
        ).thenAnswer((_) async => <String, Object?>{'id': 'lst_1', 'version': 2});
        ctrl
          ..selectMode('gadgets')
          ..selectCategory('gadgets.phone')
          ..setAttribute('brand', 'Apple');
        await ctrl.flushPendingSync();

        ctrl
          ..setAttribute('brand', null)
          ..setTitle('iPhone 15');
        expect(await ctrl.flushPendingSync(), isTrue);
        final patch = verify(
          () => repo.updateDraft(
            listingId: 'lst_1',
            patch: captureAny(named: 'patch'),
          ),
        ).captured.single;
        expect(patch, <String, Object?>{
          'attributes': <String, Object?>{'brand': null},
          'title': 'iPhone 15',
        });
        expect(ctrl.state.hasPendingSync, isFalse);
      });

      test('retries an unanswered create with the same key and body', () async {
        final calls = <(String, Object?)>[];
        when(
          () => repo.createDraft(
            payload: any(named: 'payload'),
            idempotencyKey: any(named: 'idempotencyKey'),
          ),
        ).thenAnswer((inv) async {
          calls.add((
            inv.namedArguments[#idempotencyKey] as String,
            (inv.namedArguments[#payload] as Map<String, Object?>)['title'],
          ));
          if (calls.length == 1) {
            throw DioException.connectionError(
              requestOptions: RequestOptions(path: '/v1/listings'),
              reason: 'offline',
            );
          }
          return <String, Object?>{'id': 'lst_1', 'version': 1};
        });
        ctrl
          ..selectMode('gadgets')
          ..selectCategory('gadgets.phone')
          ..setTitle('First title');
        expect(await ctrl.flushPendingSync(), isFalse);
        ctrl.setTitle('Second title');
        expect(await ctrl.flushPendingSync(), isTrue);

        expect(calls[1], calls[0]);
        expect(ctrl.state.dirtyFields, <String>{'title'});
        expect(ctrl.state.hasPendingSync, isTrue);
      });

      test('resuming a draft does not send the public point back as the pin', () async {
        when(() => repo.fetchListing('lst_1')).thenAnswer(
          (_) async => <String, Object?>{
            'id': 'lst_1',
            'modeKey': 'gadgets',
            'categoryKey': 'gadgets.phone',
            'status': 'DRAFT',
            'listingType': 'SALE',
            'title': kDraftTitlePlaceholder,
            'price': <String, Object?>{'amountInr': 0, 'negotiable': false},
            'publicPoint': <String, Object?>{'lat': 8.7, 'lng': 76.8},
            'localityName': 'Attingal',
            'media': <Object?>[
              <String, Object?>{
                'id': 'media_9',
                'status': 'READY',
                'variants': <String, Object?>{'card720': 'https://cdn/x.webp'},
              },
            ],
          },
        );
        when(
          () => repo.updateDraft(
            listingId: any(named: 'listingId'),
            patch: any(named: 'patch'),
          ),
        ).thenAnswer((_) async => <String, Object?>{'id': 'lst_1', 'version': 2});

        await ctrl.hydrate(serverListingId: 'lst_1');
        expect(ctrl.state.title, isEmpty);
        expect(ctrl.state.priceInr, isNull);
        expect(ctrl.state.negotiable, isFalse);
        expect(ctrl.state.location.localityLabel, 'Attingal');
        expect(ctrl.state.mediaItems.single.remoteUrl, 'https://cdn/x.webp');

        ctrl.setPriceInr(500);
        await ctrl.flushPendingSync();
        verify(
          () => repo.updateDraft(
            listingId: 'lst_1',
            patch: <String, Object?>{'priceInr': 500},
          ),
        ).called(1);
      });

      test('hydrates saved plot boundary vertices and centers pin on boundary centroid when editing', () async {
        when(() => repo.fetchListing('lst_plot')).thenAnswer(
          (_) async => <String, Object?>{
            'id': 'lst_plot',
            'publicCode': 'SX-MGJSCD',
            'modeKey': 'real_estate',
            'categoryKey': 'real_estate.land',
            'status': 'DRAFT',
            'listingType': 'SALE',
            'locationPrecision': 'APPROXIMATE',
            'title': '10 Cent Residential Plot',
            'price': <String, Object?>{'amountInr': 4500000, 'negotiable': true},
            'publicPoint': <String, Object?>{'lat': 10.5975, 'lng': 76.0842},
            'localityName': 'Guruvayur',
            'district': 'Thrissur',
            'boundary': <String, Object?>{
              'type': 'Polygon',
              'coordinates': <Object?>[
                <Object?>[
                  <Object?>[76.0800, 10.5930],
                  <Object?>[76.0804, 10.5930],
                  <Object?>[76.0804, 10.5934],
                  <Object?>[76.0800, 10.5934],
                  <Object?>[76.0800, 10.5930],
                ],
              ],
            },
            'media': const <Object?>[],
          },
        );

        await ctrl.hydrate(serverListingId: 'lst_plot');
        expect(ctrl.state.boundaryVertices, hasLength(4));
        expect(ctrl.state.boundarySummary.isValid, isTrue);
        expect(ctrl.state.location.lat, closeTo(10.5932, 1e-4));
        expect(ctrl.state.location.lng, closeTo(76.0802, 1e-4));
        expect(ctrl.state.location.localityLabel, 'Guruvayur');
        expect(ctrl.state.isInServiceArea, isTrue);
      });

      test('discarding removes the server draft this session created', () async {
        stubCreate();
        when(() => repo.deleteListing('lst_1')).thenAnswer((_) async {});
        ctrl
          ..selectMode('gadgets')
          ..selectCategory('gadgets.phone');
        await ctrl.flushPendingSync();
        await ctrl.discardDraft();
        verify(() => repo.deleteListing('lst_1')).called(1);
      });
    });

    test('publish returns false when Dio returns 429 QUOTA_EXCEEDED', () async {
      when(
        () => repo.createDraft(
          payload: any(named: 'payload'),
          idempotencyKey: any(named: 'idempotencyKey'),
        ),
      ).thenAnswer(
        (_) async => <String, Object?>{'id': 'lst_q', 'publicCode': 'SX-Q1', 'version': 1},
      );
      when(
        () => repo.publishListing(
          listingId: 'lst_q',
          idempotencyKey: any(named: 'idempotencyKey'),
        ),
      ).thenThrow(
        DioException(
          requestOptions: RequestOptions(path: '/v1/listings/lst_q/publish'),
          response: Response<Object?>(
            requestOptions: RequestOptions(path: '/v1/listings/lst_q/publish'),
            statusCode: 429,
            data: <String, Object?>{
              'error': <String, Object?>{
                'code': 'QUOTA_EXCEEDED',
                'message': 'Daily new-account limit reached.',
              },
            },
          ),
          type: DioExceptionType.badResponse,
        ),
      );

      final ctrl = SellDraftController(
        draftId: 'd_quota',
        repository: repo,
        draftCache: cache,
        initialModeKey: 'motors',
        initialCategoryKey: 'motors.bike',
      );
      ctrl.setTitle('Honda Dio 2021');
      ctrl.setPriceInr(48000);
      ctrl.state = ctrl.state.copyWith(
        mediaItems: const <SellMediaItem>[
          SellMediaItem(
            localAssetId: 'a1',
            mediaId: 'm1',
            sortOrder: 0,
            status: SellMediaItemStatus.ready,
          ),
        ],
      );

      ctrl.setCondition(ItemCondition.good);
      final ok = await ctrl.publish();
      expect(ok, isFalse);
      expect(ctrl.state.errorMessage, isNotNull);
      ctrl.dispose();
    });
  });
}

