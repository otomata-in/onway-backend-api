import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:mocktail/mocktail.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/features/assistant/application/assistant_rag_grounder.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';

class _MockDio extends Mock implements Dio {}

void main() {
  late _MockDio mockDio;
  late AssistantRagGrounder grounder;

  setUp(() {
    mockDio = _MockDio();
    grounder = AssistantRagGrounder(mockDio);
  });

  group('AssistantRagGrounder.parsePrompt', () {
    test('extracts budget in lakhs, mode hint, sort intent, and keywords', () {
      final parsed = AssistantRagGrounder.parsePrompt(
        'Find cheap residential plot under 45 lakh near Guruvayur',
      );
      expect(parsed.modeOverride, 'real_estate');
      expect(parsed.categoryOverride, 'real_estate.land');
      expect(parsed.priceMax, 4500000);
      expect(parsed.sort, 'nearest');
      expect(parsed.keywords, contains('guruvayur'));
    });

    test('maps smartphone across Kerala to gadgets.mobile broad scope', () {
      final parsed = AssistantRagGrounder.parsePrompt(
        'list all the best smartphone details accross Kerala',
      );
      expect(parsed.modeOverride, 'gadgets');
      expect(parsed.categoryOverride, 'gadgets.mobile');
      expect(parsed.isBroadScope, isTrue);
      expect(parsed.stateHint, 'Kerala');
      expect(parsed.keywords, isNull);
    });

    test('extracts budget in thousands and gadgets mode', () {
      final parsed = AssistantRagGrounder.parsePrompt(
        'Show iPhone 15 below 65k',
      );
      expect(parsed.modeOverride, 'gadgets');
      expect(parsed.priceMax, 65000);
      expect(parsed.keywords, contains('iphone'));
    });

    test('routes sofa and furniture to furniture mode (not appliances)', () {
      final sofa = AssistantRagGrounder.parsePrompt(
        'Find L-shaped sofa under 25k near Kochi',
      );
      expect(sofa.modeOverride, 'furniture');

      final furniture = AssistantRagGrounder.parsePrompt(
        'Show wooden furniture and wardrobe deals',
      );
      expect(furniture.modeOverride, 'furniture');
    });

    test('routes tv to appliances mode (not gadgets)', () {
      final tv = AssistantRagGrounder.parsePrompt(
        'Find 55 inch smart TV under 40k',
      );
      expect(tv.modeOverride, 'appliances');
    });

    test('routes all 5 Phase 3 modes cleanly', () {
      expect(
        AssistantRagGrounder.parsePrompt('Show silk saree and sneakers under 3k')
            .modeOverride,
        'fashion',
      );
      expect(
        AssistantRagGrounder.parsePrompt('Find acoustic guitar or fiction books')
            .modeOverride,
        'hobbies',
      );
      expect(
        AssistantRagGrounder.parsePrompt('Golden retriever puppy or aquarium near me')
            .modeOverride,
        'pets',
      );
      expect(
        AssistantRagGrounder.parsePrompt('Commercial kitchen equipment and POS machine')
            .modeOverride,
        'commercial',
      );
      expect(
        AssistantRagGrounder.parsePrompt('Show me free giveaway items near me')
            .modeOverride,
        'free',
      );
    });

    test('detects any Indian state from kIndianStates', () {
      final mh = AssistantRagGrounder.parsePrompt(
        'Find used laptops across Maharashtra',
      );
      expect(mh.stateHint, 'Maharashtra');
      expect(mh.isBroadScope, isTrue);

      final dl = AssistantRagGrounder.parsePrompt(
        'Show cars in Delhi under 5 lakh',
      );
      expect(dl.stateHint, 'Delhi (NCT)');
      expect(dl.isBroadScope, isTrue);
    });
  });

  group('AssistantRagGrounder.ground', () {
    test('widens radius when tight local search is empty and grounds prompt',
        () async {
      when(
        () => mockDio.get<dynamic>(
          Endpoints.search,
          queryParameters: any(named: 'queryParameters'),
        ),
      ).thenAnswer((invocation) async {
        final params = invocation.namedArguments[#queryParameters]
            as Map<String, dynamic>;
        final radius = params['radiusKm'] as double?;
        if (radius == 5) {
          return Response<dynamic>(
            requestOptions: RequestOptions(path: Endpoints.search),
            statusCode: 200,
            data: <String, Object?>{'data': <Object?>[]},
          );
        }
        return Response<dynamic>(
          requestOptions: RequestOptions(path: Endpoints.search),
          statusCode: 200,
          data: <String, Object?>{
            'data': <Map<String, Object?>>[
              <String, Object?>{
                'id': 'lst_plot_1',
                'publicCode': 'SX-PLOT01',
                'title': '6 Cent Residential Plot Near Guruvayur',
                'price': <String, Object?>{
                  'amountInr': 3600000,
                  'formatted': '₹36,00,000',
                  'pricePerUnit': <String, Object?>{
                    'formatted': '₹6 L/cent',
                  },
                },
                'listingType': 'SALE',
                'localityName': 'Guruvayur',
                'district': 'Thrissur',
                'distanceKm': 12.4,
                'fairPriceVerdict': 'GREAT_DEAL',
                'thumbnail': <String, Object?>{
                  'variants': <String, Object?>{
                    'card720': 'https://example.com/plot.jpg',
                  },
                },
              },
            ],
          },
        );
      });

      final bundle = await grounder.ground(
        prompt: 'Show me great-deal plots near me',
        ctx: const AssistantLiveContext(
          modeKey: 'all',
          localeCode: 'en',
          radiusKm: 5,
          geoScope: GeoScope.radius,
          latitude: 10.5946,
          longitude: 76.0411,
          localityLabel: 'Guruvayur, Thrissur',
          userDisplayName: 'Akhil',
          userVerified: true,
        ),
      );

      expect(bundle.cards, hasLength(1));
      expect(bundle.cards.first.id, 'lst_plot_1');
      expect(bundle.scopeDescription, contains('50 km'));
      expect(bundle.systemPrompt, contains('Guruvayur, Thrissur'));
      expect(bundle.systemPrompt, contains('Akhil (Verified)'));
      expect(bundle.systemPrompt, contains('6 Cent Residential Plot'));
      expect(bundle.systemPrompt, contains('GREAT_DEAL'));
      expect(bundle.systemPrompt, contains('do NOT ask the user for their city'));
    });

    test('filters results by non-Kerala Indian state coordinates/state hint',
        () async {
      when(
        () => mockDio.get<dynamic>(
          Endpoints.search,
          queryParameters: any(named: 'queryParameters'),
        ),
      ).thenAnswer((_) async {
        return Response<dynamic>(
          requestOptions: RequestOptions(path: Endpoints.search),
          statusCode: 200,
          data: <String, Object?>{
            'data': <Map<String, Object?>>[
              <String, Object?>{
                'id': 'lst_mh_1',
                'title': 'Teak 3-Seater Sofa in Pune',
                'priceInr': 18000,
                'listingType': 'SALE',
                'localityName': 'Kothrud',
                'district': 'Pune',
                'lat': 18.5074,
                'lng': 73.8077,
              },
              <String, Object?>{
                'id': 'lst_ka_1',
                'title': 'Fabric Sofa in Bengaluru',
                'priceInr': 15000,
                'listingType': 'SALE',
                'localityName': 'Indiranagar',
                'district': 'Bengaluru',
                'lat': 12.9784,
                'lng': 77.6408,
              },
            ],
          },
        );
      });

      final bundle = await grounder.ground(
        prompt: 'Show sofa listings across Maharashtra',
        ctx: const AssistantLiveContext(
          modeKey: 'all',
          localeCode: 'en',
          radiusKm: 25,
          geoScope: GeoScope.allIndia,
        ),
      );

      expect(bundle.cards, hasLength(1));
      expect(bundle.cards.first.id, 'lst_mh_1');
      expect(bundle.scopeDescription, 'across Maharashtra');
    });
  });
}

