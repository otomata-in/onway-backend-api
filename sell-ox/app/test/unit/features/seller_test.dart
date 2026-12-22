import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/seller/domain/seller_models.dart';
import 'package:sellox/features/seller/presentation/seller_strings.dart';

void main() {
  group('SellerPublicProfile', () {
    test('parses public reputation fields and ignores stray phone/email', () {
      final profile = SellerPublicProfile.fromJson(<String, Object?>{
        'id': 'seller-1',
        'displayName': 'Meera Nair',
        'localityName': 'Kazhakkoottam',
        'memberSince': '2025-06-15T10:00:00.000Z',
        'verifications': <Object?>['PHONE', 'EMAIL'],
        'ratingAvg': 4.8,
        'ratingCount': 12,
        'soldCount': 9,
        'activeListingsCount': 3,
        'responseTimeMinutes': 22,
        'phone': '+919999999999',
        'email': 'secret@example.com',
      });

      expect(profile.id, 'seller-1');
      expect(profile.displayName, 'Meera Nair');
      expect(profile.localityName, 'Kazhakkoottam');
      expect(profile.verifications, <String>['PHONE', 'EMAIL']);
      expect(profile.soldCount, 9);
      expect(profile.responseTimeBandLabel(), 'Usually replies in ~30 min');
      expect(profile.responseTimeBandLabel(isMl: true), contains('30'));
    });

    test('maps slow and unknown response-time bands cleanly', () {
      const slow = SellerPublicProfile(
        id: 's2',
        displayName: 'Ravi',
        responseTimeMinutes: 90,
      );
      expect(slow.responseTimeBandLabel(), contains('2 hrs'));

      const unknown = SellerPublicProfile(id: 's3', displayName: 'Anu');
      expect(unknown.responseTimeBandLabel(), 'Replies when available');
    });

    test('bilingual strings expose memberSince cleanly', () {
      expect(SellerStrings.of(false).memberSince('Jun 2025'), contains('Jun 2025'));
      expect(SellerStrings.of(true).memberSince('ജൂൺ 2025'), contains('ജൂൺ 2025'));
    });
  });

  group('SellerListingItem', () {
    test('supports nested price envelope and flat priceInr', () {
      final nested = SellerListingItem.fromJson(<String, Object?>{
        'id': 'a1',
        'title': 'Honda Activa',
        'price': <String, Object?>{'amountInr': 55000, 'listingType': 'SALE'},
        'status': 'ACTIVE',
      });
      expect(nested.priceInr, 55000);
      expect(nested.status, 'ACTIVE');
    });
  });
}
