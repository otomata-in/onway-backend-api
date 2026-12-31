import 'package:sellox/core/l10n/generated/app_localizations.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/features/me/domain/me_models.dart';
import 'package:sellox/features/me/me_routes.dart';
import 'package:sellox/features/me/presentation/me_strings.dart';

void main() {
  group('MeStats.fromJson', () {
    test('parses wrapped { data: ... } payload', () {
      final stats = MeStats.fromJson(<String, Object?>{
        'data': <String, Object?>{
          'activeCount': 4,
          'draftCount': 2,
          'soldCount': 7,
          'totalViews': 1250,
          'totalSaves': 45,
          'totalChats': 19,
          'avgResponseTimeMinutes': 12,
          'ratingAvg': 4.8,
          'reviewsCount': 6,
        },
      });
      expect(stats.activeCount, 4);
      expect(stats.draftCount, 2);
      expect(stats.soldCount, 7);
      expect(stats.totalViews, 1250);
      expect(stats.totalSaves, 45);
      expect(stats.totalChats, 19);
      expect(stats.avgResponseTimeMinutes, 12);
      expect(stats.ratingAvg, 4.8);
      expect(stats.reviewsCount, 6);
    });

    test('round-trips JSON cleanly', () {
      const original = MeStats(
        activeCount: 3,
        soldCount: 5,
        totalViews: 400,
        totalChats: 10,
      );
      final parsed = MeStats.fromJson(original.toJson());
      expect(parsed.activeCount, 3);
      expect(parsed.soldCount, 5);
      expect(parsed.totalViews, 400);
      expect(parsed.totalChats, 10);
    });
  });

  group('MeMcpStatus.fromJson', () {
    test('detects connected state and quota usage', () {
      final status = MeMcpStatus.fromJson(<String, Object?>{
        'activePatCount': 2,
        'connectedOauthClientsCount': 1,
        'quota': <String, Object?>{
          'dailyUsed': 48,
          'dailyLimit': 600,
        },
        'pendingAgentActions': 1,
      });
      expect(status.isConnected, isTrue);
      expect(status.activePatCount, 2);
      expect(status.dailyUsed, 48);
      expect(status.dailyLimit, 600);
      expect(status.pendingAgentActions, 1);
    });

    test('defaults to disconnected when counts are zero', () {
      final status = MeMcpStatus.fromJson(const <String, Object?>{});
      expect(status.isConnected, isFalse);
      expect(status.dailyLimit, 600);
    });
  });

  group('SellerListingItem lifecycle guards', () {
    final now = DateTime.utc(2026, 12, 22);

    SellerListingItem makeItem(ListingStatus status, {DateTime? expiresAt}) {
      return SellerListingItem(
        id: 'lst-1',
        publicCode: 'SX-ABC123',
        modeKey: 'motors',
        categoryKey: 'motors.bike',
        title: 'Honda Activa 6G',
        priceInr: 52000,
        status: status,
        expiresAt: expiresAt,
      );
    }

    test('ACTIVE item supports Edit, Pause, Reserve, Mark Sold, Delete', () {
      final item = makeItem(
        ListingStatus.active,
        expiresAt: now.add(const Duration(days: 2)),
      );
      expect(item.canEdit, isTrue);
      expect(item.canPublish, isFalse);
      expect(item.canPause, isTrue);
      expect(item.canResume, isFalse);
      expect(item.canReserve, isTrue);
      expect(item.canMarkSold, isTrue);
      expect(item.canRenew(now: now), isTrue);
      expect(item.isExpiringSoon(now: now), isTrue);
      expect(item.canDelete, isTrue);
    });

    test('DRAFT item supports Edit, Publish, Delete', () {
      final item = makeItem(ListingStatus.draft);
      expect(item.canEdit, isTrue);
      expect(item.canPublish, isTrue);
      expect(item.canPause, isFalse);
      expect(item.canMarkSold, isFalse);
      expect(item.canDelete, isTrue);
    });

    test('PAUSED item supports Resume and Edit', () {
      final item = makeItem(ListingStatus.paused);
      expect(item.canResume, isTrue);
      expect(item.canPause, isFalse);
      expect(item.canEdit, isTrue);
    });

    test('SOLD item hides Edit, Pause, Renew, Mark Sold, and Delete', () {
      final item = makeItem(ListingStatus.sold);
      expect(item.canEdit, isFalse);
      expect(item.canPause, isFalse);
      expect(item.canMarkSold, isFalse);
      expect(item.canRenew(now: now), isFalse);
      expect(item.canDelete, isFalse);
    });

    test('EXPIRED item allows Renew', () {
      final item = makeItem(ListingStatus.expired);
      expect(item.canRenew(now: now), isTrue);
      expect(item.canMarkSold, isFalse);
    });

    test('parses nested price, thumbnail, and stats fields', () {
      final item = SellerListingItem.fromJson(<String, Object?>{
        'id': 'lst-99',
        'publicCode': 'SX-999999',
        'modeKey': 'gadgets',
        'title': 'MacBook Air M2',
        'status': 'ACTIVE',
        'price': <String, Object?>{
          'amountInr': 72000,
          'listingType': 'SALE',
          'negotiable': true,
        },
        'thumbnail': <String, Object?>{
          'blurHash': 'LEHV6nWB2yk8',
          'variants': <String, Object?>{
            'thumb320': 'https://cdn.onwaymarket.in/t320.webp',
          },
        },
        'stats': <String, Object?>{
          'viewsCount': 88,
          'savesCount': 12,
          'chatsCount': 4,
        },
      });
      expect(item.priceInr, 72000);
      expect(item.thumbnailUrl, 'https://cdn.onwaymarket.in/t320.webp');
      expect(item.viewsCount, 88);
      expect(item.savesCount, 12);
      expect(item.chatsCount, 4);
    });
  });

  group('meRoutes and MeStrings', () {
    test('exports /me, /me/listings, and /me/referrals routes', () {
      final paths = meRoutes.map((r) => r.path).toList();
      expect(
        paths,
        containsAll(<String>['/me', '/me/listings', '/me/referrals']),
      );
    });

    test('provides bilingual en and ml labels for all inventory tabs', () {
      final en = MeStrings.of(lookupAppLocalizations(const Locale('en')));
      final ml = MeStrings.of(lookupAppLocalizations(const Locale('ml')));
      for (final tab in sellerInventoryTabs) {
        expect(en.statusLabel(tab), isNotEmpty);
        expect(ml.statusLabel(tab), isNotEmpty);
      }
      expect(en.quotaLabel(3, 20), contains('3 of 20'));
      expect(ml.quotaLabel(3, 20), contains('3'));
    });
  });
}
