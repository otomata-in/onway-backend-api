import 'dart:math' as math;

import 'package:flutter_test/flutter_test.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/location/geo_math.dart';
import 'package:sellox/core/location/pin_collision_filter.dart';
import 'package:sellox/core/router/deep_link_normalizer.dart';
import 'package:sellox/core/router/route_paths.dart';

void main() {
  group('P0-APP-04: RoutePaths & DeepLinkNormalizer', () {
    test('normalizes custom sellox:// host+path URIs and https://onwaymarket.in App Links', () {
      expect(
        DeepLinkNormalizer.toRouterPath(Uri.parse('sellox://listing/SX-7K3P9Q')),
        '/listing/SX-7K3P9Q',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(
          Uri.parse('sellox://listing/SX-7K3P9Q/gallery?index=2'),
        ),
        '/listing/SX-7K3P9Q/gallery?index=2',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(
          Uri.parse('sellox://explore?mode=motors&radiusKm=15'),
        ),
        '/explore?mode=motors&radiusKm=15',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(
          Uri.parse('sellox://inbox/agent-actions'),
        ),
        '/inbox/agent-actions',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(
          Uri.parse('sellox://sell/draft/d9f8-1234'),
        ),
        '/sell/draft/d9f8-1234',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(
          Uri.parse('https://onwaymarket.in/deals/conv-001'),
        ),
        '/deals/conv-001',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(
          Uri.parse('https://www.onwaymarket.in/compare?ids=a1,b2'),
        ),
        '/compare?ids=a1%2Cb2',
      );
      expect(
        DeepLinkNormalizer.toRouterPath(Uri.parse('https://onwaymarket.in/')),
        RoutePaths.explore,
      );
    });

    test('canonicalizes all 5 redirect aliases across sellox:// and https://onwaymarket.in', () {
      expect(
        DeepLinkNormalizer.normalize('sellox://auth/login'),
        RoutePaths.login,
      );
      expect(
        DeepLinkNormalizer.normalize('https://onwaymarket.in/auth/otp?challengeId=c1'),
        '/login/otp?challengeId=c1',
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://deals/agent-actions'),
        RoutePaths.agentActionsInbox,
      );
      expect(
        DeepLinkNormalizer.normalize('https://www.onwaymarket.in/me/connect-ai'),
        RoutePaths.meAi,
      );
      expect(
        DeepLinkNormalizer.normalize('sellox://me/notifications'),
        RoutePaths.notifications,
      );
    });

    test('blocks open redirects in sanitizeInternalRedirect and ?from= query params', () {
      const maliciousTargets = <String>[
        '//evil.com',
        '///evil.com/explore',
        r'/\evil.com',
        '/%2f/evil.com',
        '/%5cevil.com',
        'http://evil.com/explore',
        'https://evil.com/listing/SX-1',
        'https://onwaymarket.in/explore',
        'javascript:alert(1)',
        'JAVASCRIPT:prompt(document.cookie)',
        'data:text/html,<script>alert(1)</script>',
        'sellox://explore',
        '/explore\r\nSet-Cookie: hacked=1',
        '/login',
        '/login/otp',
        '/splash',
        '/unknown-phishing-route',
      ];

      for (final payload in maliciousTargets) {
        expect(
          DeepLinkNormalizer.sanitizeInternalRedirect(payload),
          isNull,
          reason: 'Expected open-redirect target "$payload" to be rejected',
        );
      }

      // Valid internal ?from= routes pass and canonicalize aliases.
      expect(
        DeepLinkNormalizer.sanitizeInternalRedirect('/sell?mode=real_estate'),
        '/sell?mode=real_estate',
      );
      expect(
        DeepLinkNormalizer.sanitizeInternalRedirect('/me/connect-ai'),
        '/me/ai',
      );
      expect(
        DeepLinkNormalizer.sanitizeInternalRedirect('/deals/conv-99'),
        '/deals/conv-99',
      );

      // Unsafe ?from= inside a login deep link is stripped while safe ?from= is preserved.
      expect(
        DeepLinkNormalizer.normalize('https://onwaymarket.in/login?from=//evil.com'),
        '/login',
      );
      expect(
        DeepLinkNormalizer.normalize('https://onwaymarket.in/login?from=%2Fsell'),
        '/login?from=%2Fsell',
      );

      // Untrusted external host falls back safely to /explore.
      expect(
        DeepLinkNormalizer.normalize('https://evil.com/listing/SX-7K3P9Q'),
        RoutePaths.explore,
      );
    });

    test('RoutePaths exposes all canonical routes and auth guard predicates', () {
      expect(RoutePaths.isProtected(RoutePaths.explore), isFalse);
      expect(RoutePaths.isProtected(RoutePaths.browse), isFalse);
      expect(RoutePaths.isProtected(RoutePaths.listingDetail('SX-7K3P9Q')), isFalse);
      expect(RoutePaths.isProtected(RoutePaths.me), isFalse);
      expect(RoutePaths.isProtected(RoutePaths.meSettings), isFalse);

      expect(RoutePaths.isProtected(RoutePaths.sell), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.sellDraft('draft-1')), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.deals), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.dealThread('conv-1')), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.agentActionsInbox), isTrue);
      expect(RoutePaths.isProtected('/deals/agent-actions'), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.meListings), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.meSaved), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.meAlerts), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.meAi), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.meVerification), isTrue);
      expect(RoutePaths.isProtected(RoutePaths.notifications), isTrue);
    });
  });

  group('P0-APP-04: GeoMath (WGS84 Area, Haversine, CCW, RDP, Self-Intersection)', () {
    test(
      'computes 10-cent Kazhakkoottam plot spherical area within 10.0 ± 0.05 cents (SP-02)',
      () {
        // Kazhakkoottam origin: 8.5681° N, 76.8731° E
        // Exact 10-cent parcel: 20.00000 m East × 20.234282112 m North = 404.68564224 m²
        const lat0 = 8.5681;
        const lng0 = 76.8731;
        const latRad = lat0 * (math.pi / 180.0);
        final sinLat = math.sin(latRad);

        // WGS84 meridional (M) and prime-vertical (N) radii of curvature at Kazhakkoottam.
        const a = 6378137.0;
        const f = 1.0 / 298.257223563;
        const e2 = f * (2.0 - f);
        final mRadius = a * (1.0 - e2) / math.pow(1.0 - e2 * sinLat * sinLat, 1.5);
        final nRadius = a / math.sqrt(1.0 - e2 * sinLat * sinLat);

        final dLatDeg = (20.234282112 / mRadius) * (180.0 / math.pi);
        final dLngDeg = (20.0 / (nRadius * math.cos(latRad))) * (180.0 / math.pi);

        final plotVertices = <LatLng>[
          const LatLng(lat0, lng0),
          LatLng(lat0, lng0 + dLngDeg),
          LatLng(lat0 + dLatDeg, lng0 + dLngDeg),
          LatLng(lat0 + dLatDeg, lng0),
        ];

        final areaSqM = polygonAreaSqMeters(plotVertices);
        final cents = sqMetersToCents(areaSqM);
        final sqFt = sqMetersToSqFt(areaSqM);

        expect(cents, closeTo(10.0, 0.05));
        expect(sqFt, closeTo(4356.0, 15.0));

        // Reversed (clockwise) closed ring yields identical positive area.
        final cwClosed = <LatLng>[...plotVertices.reversed, plotVertices.last];
        expect(sqMetersToCents(polygonAreaSqMeters(cwClosed)), closeTo(10.0, 0.05));
      },
    );

    test('computes Haversine distance Technopark -> Kazhakkoottam (~1,452 m, SP-03)', () {
      const technopark = LatLng(8.5581, 76.8816);
      const kazhakkoottam = LatLng(8.5681, 76.8731);
      final distM = haversineMeters(technopark, kazhakkoottam);
      expect(distM, closeTo(1452.5, 5.0));
      expect(haversineMeters(technopark, technopark), 0.0);
    });

    test('ensureClosedCounterClockwiseRing enforces CCW orientation and closes ring', () {
      // Clockwise square around Technopark
      const cwSquare = <LatLng>[
        LatLng(8.550, 76.880),
        LatLng(8.560, 76.880),
        LatLng(8.560, 76.890),
        LatLng(8.550, 76.890),
      ];
      expect(signedRingArea(cwSquare), lessThan(0));

      final normalized = ensureClosedCounterClockwiseRing(cwSquare);
      expect(normalized, hasLength(5));
      expect(normalized.first, equals(normalized.last));
      expect(signedRingArea(normalized), greaterThan(0));

      expect(
        () => ensureClosedCounterClockwiseRing(const <LatLng>[
          LatLng(8.55, 76.88),
          LatLng(8.56, 76.89),
        ]),
        throwsArgumentError,
      );
    });

    test('ramerDouglasPeucker collapses collinear noise and caps dense lassos to <= 64 vertices', () {
      // 1. Square with 40 redundant jitter points along edges collapses to 5 closed points.
      final noisySquare = <LatLng>[];
      for (var i = 0; i <= 10; i++) {
        noisySquare.add(LatLng(8.550 + (i * 0.001), 76.880));
      }
      for (var i = 1; i <= 10; i++) {
        noisySquare.add(LatLng(8.560, 76.880 + (i * 0.001)));
      }
      for (var i = 1; i <= 10; i++) {
        noisySquare.add(LatLng(8.560 - (i * 0.001), 76.890));
      }
      for (var i = 1; i <= 10; i++) {
        noisySquare.add(LatLng(8.550, 76.890 - (i * 0.001)));
      }

      final simplifiedSquare = ramerDouglasPeucker(
        noisySquare,
        epsilonDegrees: 0.00002,
      );
      expect(simplifiedSquare.length, 5);
      expect(simplifiedSquare.first, equals(simplifiedSquare.last));

      // 2. Dense 240-vertex circular lasso around Kazhakkoottam simplifies to <= 64 vertices.
      final denseCircle = <LatLng>[];
      for (var i = 0; i < 240; i++) {
        final theta = (2 * math.pi * i) / 240;
        denseCircle.add(
          LatLng(
            8.5681 + (0.012 * math.sin(theta)),
            76.8731 + (0.012 * math.cos(theta)),
          ),
        );
      }
      denseCircle.add(denseCircle.first);

      final simplifiedLasso = ramerDouglasPeucker(denseCircle, maxVertices: 64);
      expect(simplifiedLasso.length, lessThanOrEqualTo(64));
      expect(simplifiedLasso.length, greaterThanOrEqualTo(8));
      expect(simplifiedLasso.first, equals(simplifiedLasso.last));
      expect(hasSelfIntersection(simplifiedLasso), isFalse);
    });

    test('hasSelfIntersection detects bow-tie figure-8 loops and accepts simple convex/concave rings', () {
      // Bow-tie crossing diagonals
      const bowTie = <LatLng>[
        LatLng(8.560, 76.870),
        LatLng(8.570, 76.880),
        LatLng(8.570, 76.870),
        LatLng(8.560, 76.880),
      ];
      expect(hasSelfIntersection(bowTie), isTrue);

      // Valid convex rectangle
      const validRect = <LatLng>[
        LatLng(8.560, 76.870),
        LatLng(8.560, 76.880),
        LatLng(8.570, 76.880),
        LatLng(8.570, 76.870),
      ];
      expect(hasSelfIntersection(validRect), isFalse);

      // Valid concave L-shaped parcel
      const validLShape = <LatLng>[
        LatLng(8.560, 76.870),
        LatLng(8.560, 76.880),
        LatLng(8.565, 76.880),
        LatLng(8.565, 76.875),
        LatLng(8.570, 76.875),
        LatLng(8.570, 76.870),
      ];
      expect(hasSelfIntersection(validLShape), isFalse);
    });
  });

  group('P0-APP-04: PinCollisionFilter', () {
    test(
      'prioritizes selected > promoted > GOOD verdict > newest on colliding pins and enforces <= 200 budget',
      () {
        const towerCoord = LatLng(8.5581, 76.8816);

        // 1. Co-located pins in the same apartment building: promoted beats regular,
        //    and selected beats promoted.
        final coLocated = <MapPinCandidate<String>>[
          const MapPinCandidate<String>(
            id: 'regular_new',
            position: towerCoord,
            verdictRank: PinVerdictRank.good,
            updatedAtEpochMs: 9000,
          ),
          const MapPinCandidate<String>(
            id: 'promoted_pin',
            position: towerCoord,
            isPromoted: true,
            verdictRank: PinVerdictRank.fair,
            updatedAtEpochMs: 5000,
          ),
          const MapPinCandidate<String>(
            id: 'selected_pin',
            position: towerCoord,
            isSelected: true,
            verdictRank: PinVerdictRank.high,
            updatedAtEpochMs: 1000,
          ),
        ];

        final selectedWins = PinCollisionFilter.filter<String>(
          candidates: coLocated,
          zoom: 15,
        );
        expect(selectedWins.visiblePills.map((p) => p.id), <String>['selected_pin']);
        expect(selectedWins.collapsedDots, hasLength(2));
        expect(selectedWins.collapsedCountByAnchorId['selected_pin'], 2);

        // Without a selected pin, promoted beats regular GOOD verdict pin.
        final promotedWins = PinCollisionFilter.filter<String>(
          candidates: coLocated.sublist(0, 2),
          zoom: 15,
        );
        expect(promotedWins.visiblePills.map((p) => p.id), <String>['promoted_pin']);
        expect(promotedWins.collapsedCountByAnchorId['promoted_pin'], 1);

        // 2. 260 non-overlapping pins spaced widely apart enforce <= 200 visible pin budget.
        final wideGrid = <MapPinCandidate<int>>[];
        for (var i = 0; i < 260; i++) {
          final row = i ~/ 20;
          final col = i % 20;
          wideGrid.add(
            MapPinCandidate<int>(
              id: 'pin_$i',
              position: LatLng(8.40 + (row * 0.02), 76.70 + (col * 0.02)),
              isPromoted: i >= 220, // 40 promoted pins -> capped to 30 promoted boosts
              updatedAtEpochMs: i,
              payload: i,
            ),
          );
        }

        final budgeted = PinCollisionFilter.filter<int>(
          candidates: wideGrid,
          zoom: 14,
          maxPinBudget: 200,
        );
        expect(budgeted.visiblePills.length, 200);
        expect(budgeted.droppedBeyondBudgetCount, 60);
      },
    );
  });
}
