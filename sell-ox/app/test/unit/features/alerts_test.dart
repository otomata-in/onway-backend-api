import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/alerts/alerts_routes.dart';
import 'package:sellox/features/alerts/domain/alerts_models.dart';
import 'package:sellox/features/alerts/presentation/alerts_strings.dart';

void main() {
  group('AlertQuota.fromMeJson', () {
    test('parses dynamic Free (25) and Pro (100) quotas from /v1/me', () {
      final freeQuota = AlertQuota.fromMeJson(<String, Object?>{
        'data': <String, Object?>{
          'quotas': <String, Object?>{
            'savedSearchesUsed': 4,
            'savedSearchesLimit': 25,
          },
        },
      });
      expect(freeQuota.used, 4);
      expect(freeQuota.limit, 25);
      expect(freeQuota.isReached, isFalse);

      final proQuota = AlertQuota.fromMeJson(<String, Object?>{
        'quotas': <String, Object?>{
          'savedSearchesUsed': 100,
          'savedSearchesLimit': 100,
        },
      });
      expect(proQuota.used, 100);
      expect(proQuota.limit, 100);
      expect(proQuota.isReached, isTrue);
    });
  });

  group('SavedSearchAlert', () {
    final alert = SavedSearchAlert(
      id: 'ss-1',
      name: 'Kazhakkoottam Scooters',
      modeKey: 'motors',
      categoryKey: 'motors.scooter',
      queryText: 'Activa',
      filtersJson: const <String, Object?>{
        'priceMin': 30000,
        'priceMax': 60000,
        'listingType': 'SALE',
        'condition': <String>['GOOD', 'LIKE_NEW'],
      },
      centerLat: 8.568,
      centerLng: 76.873,
      radiusKm: 10.0,
      alertFrequency: AlertFrequency.instant,
      unreadMatchesCount: 3,
      createdAt: DateTime.utc(2026, 12, 20),
    );

    test('builds readable filter chips from filtersJson and queryText', () {
      final chips = alert.buildFilterChipLabels(locale: const Locale('en'));
      expect(chips, contains('"Activa"'));
      expect(chips, contains('₹30,000–₹60,000'));
      expect(chips, contains('SALE'));
      expect(chips, contains('GOOD, LIKE_NEW'));
    });

    test('builds /browse and /explore deep-link URIs', () {
      final browseUri = alert.buildBrowseUri();
      expect(browseUri.path, '/browse');
      expect(browseUri.queryParameters['mode'], 'motors');
      expect(browseUri.queryParameters['category'], 'motors.scooter');
      expect(browseUri.queryParameters['q'], 'Activa');
      expect(browseUri.queryParameters['radiusKm'], '10.0');
      expect(browseUri.queryParameters['priceMax'], '60000');

      final exploreUri = alert.buildExploreUri();
      expect(exploreUri.path, '/explore');
      expect(exploreUri.queryParameters['lat'], '8.56800');
      expect(exploreUri.queryParameters['lng'], '76.87300');
    });

    test('copyWith updates name, frequency, and pause state immutably', () {
      final updated = alert.copyWith(
        name: 'TVM Bikes',
        alertFrequency: AlertFrequency.daily,
        isPaused: true,
      );
      expect(updated.name, 'TVM Bikes');
      expect(updated.alertFrequency, AlertFrequency.daily);
      expect(updated.isPaused, isTrue);
      expect(alert.name, 'Kazhakkoottam Scooters');
    });
  });

  group('alertsRoutes and AlertsStrings', () {
    test('exports /me/alerts route', () {
      expect(alertsRoutes.map((r) => r.path), contains('/me/alerts'));
    });

    test('provides phase 1 frequencies and bilingual labels', () {
      expect(
        phase1AlertFrequencies,
        const <AlertFrequency>[
          AlertFrequency.instant,
          AlertFrequency.daily,
          AlertFrequency.off,
        ],
      );
      final en = AlertsStrings.of(lookupAppLocalizations(const Locale('en')));
      final ml = AlertsStrings.of(lookupAppLocalizations(const Locale('ml')));
      expect(en.radiusBadge(10), '10 km radius');
      expect(ml.radiusBadge(10), '10 കി.മീ പരിധി');
      expect(en.quotaLabel(4, 25), '4 of 25 alerts used');
      expect(ml.quotaLabel(4, 25), contains('25'));
    });
  });
}
