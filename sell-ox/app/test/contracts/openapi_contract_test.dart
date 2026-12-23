import 'dart:convert';
import 'dart:io';

import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/core/api/generated/enums.dart' as gen;
import 'package:sellox/core/api/generated/models.dart' as models;

/// P0-QA-02 — OpenAPI-to-Dart enum contract parity test
/// Spec ref: docs/12_TESTING_QA_STRATEGY.md §4 #4
///
/// Parses `packages/contracts/openapi.json` directly and compares every enum
/// schema value against the generated Dart enums in `app/lib/core/api/generated/enums.dart`,
/// asserting exact wire-value parity AND `unknown` fallback on `"FUTURE_P4_VALUE"`.
void main() {
  final openApiFile = File('../packages/contracts/openapi.json');
  final dartEnumsFile = File('lib/core/api/generated/enums.dart');

  late Map<String, List<String>> openApiEnums;
  late Map<String, List<String>> dartEnumWireValues;
  late Set<String> dartEnumsWithUnknownFallback;

  setUpAll(() {
    expect(
      openApiFile.existsSync(),
      isTrue,
      reason: 'Expected packages/contracts/openapi.json at ${openApiFile.path}',
    );
    expect(
      dartEnumsFile.existsSync(),
      isTrue,
      reason: 'Expected generated Dart enums at ${dartEnumsFile.path}',
    );

    final spec = jsonDecode(openApiFile.readAsStringSync()) as Map<String, dynamic>;
    final components = spec['components'] as Map<String, dynamic>;
    final schemas = components['schemas'] as Map<String, dynamic>;

    openApiEnums = <String, List<String>>{};
    for (final entry in schemas.entries) {
      final value = entry.value;
      if (value is Map<String, dynamic> && value['enum'] is List) {
        final values = (value['enum'] as List<dynamic>)
            .map((e) => e.toString())
            .toList(growable: false);
        openApiEnums[entry.key] = values;
      }
    }

    final dartSource = dartEnumsFile.readAsStringSync();
    dartEnumWireValues = <String, List<String>>{};
    dartEnumsWithUnknownFallback = <String>{};

    final enumBlockRegex = RegExp(
      r'^enum\s+(\w+)\s*\{([\s\S]*?)^\}',
      multiLine: true,
    );
    final jsonValueRegex = RegExp(r"@JsonValue\('([^']*)'\)");

    for (final match in enumBlockRegex.allMatches(dartSource)) {
      final enumName = match.group(1)!;
      final body = match.group(2)!;
      final values = <String>[];
      var hasUnknown = false;

      for (final jMatch in jsonValueRegex.allMatches(body)) {
        final wire = jMatch.group(1)!;
        if (wire == '__UNKNOWN__') {
          hasUnknown = true;
        } else {
          values.add(wire);
          if (wire == 'UNKNOWN') {
            hasUnknown = true;
          }
        }
      }

      dartEnumWireValues[enumName] = values;
      if (hasUnknown && body.contains('unknown(') && body.contains('=> $enumName.unknown')) {
        dartEnumsWithUnknownFallback.add(enumName);
      }
    }
  });

  test('every OpenAPI enum schema exists in generated Dart enums with exact wire values', () {
    expect(openApiEnums.length, greaterThanOrEqualTo(70));

    final missingInDart = <String>[];
    final mismatched = <String>[];

    for (final entry in openApiEnums.entries) {
      final enumName = entry.key;
      final expected = entry.value;
      final actual = dartEnumWireValues[enumName];

      if (actual == null) {
        missingInDart.add(enumName);
        continue;
      }

      final expectedSet = expected.toSet();
      final actualSet = actual.toSet();
      if (expectedSet.length != actualSet.length || !expectedSet.containsAll(actualSet)) {
        mismatched.add(
          '$enumName: openApi=${expected.toList()} vs dart=${actual.toList()}',
        );
      }
    }

    expect(missingInDart, isEmpty, reason: 'OpenAPI enums missing from enums.dart: $missingInDart');
    expect(mismatched, isEmpty, reason: 'Enum wire value mismatches:\n${mismatched.join('\n')}');
  });

  test('every generated Dart enum declares an __UNKNOWN__ fallback', () {
    final missingUnknown = dartEnumWireValues.keys
        .where((name) => !dartEnumsWithUnknownFallback.contains(name))
        .toList();

    expect(
      missingUnknown,
      isEmpty,
      reason: 'Generated enums missing __UNKNOWN__ fallback: $missingUnknown',
    );
  });

  test('runtime unknown fallback & round-trip checks on key generated enums', () {
    // Representative canonical enums from 00 §5 verified via direct Dart execution
    expect(gen.ListingStatus.fromJson('FUTURE_P4_VALUE'), gen.ListingStatus.unknown);
    expect(gen.ListingStatus.fromJson('FUTURE_P4_VALUE').isUnknown, isTrue);
    expect(gen.ListingStatus.fromJson('ACTIVE').toJson(), 'ACTIVE');

    expect(gen.OfferStatus.fromJson('FUTURE_P4_VALUE'), gen.OfferStatus.unknown);
    expect(gen.OfferStatus.fromJson('PENDING').toJson(), 'PENDING');

    expect(gen.AgentActionStatus.fromJson('FUTURE_P4_VALUE'), gen.AgentActionStatus.unknown);
    expect(gen.AgentActionStatus.fromJson('APPROVED').toJson(), 'APPROVED');

    expect(gen.AgentActionKind.fromJson('FUTURE_P4_VALUE'), gen.AgentActionKind.unknown);
    expect(gen.AgentActionKind.fromJson('SEND_OFFER').toJson(), 'SEND_OFFER');

    expect(gen.LocationPrecision.fromJson('FUTURE_P4_VALUE'), gen.LocationPrecision.unknown);
    expect(gen.LocationPrecision.fromJson('APPROXIMATE').toJson(), 'APPROXIMATE');

    expect(gen.PriceVerdict.fromJson('FUTURE_P4_VALUE'), gen.PriceVerdict.unknown);
    expect(gen.PriceVerdict.fromJson('GOOD').toJson(), 'GOOD');

    expect(gen.ErrorCode.fromJson('FUTURE_P4_VALUE'), gen.ErrorCode.unknown);
    expect(gen.ErrorCode.fromJson('INVALID_STATE_TRANSITION').toJson(), 'INVALID_STATE_TRANSITION');

    expect(gen.Language.fromJson('FUTURE_P4_VALUE'), gen.Language.unknown);
    expect(gen.Language.fromJson('ml').toJson(), 'ml');
    expect(gen.Language.fromJson('en').toJson(), 'en');

    // Phase 2–4 generated enums parity & unknown fallback
    expect(gen.MaskedCallStatus.fromJson('INITIATED'), gen.MaskedCallStatus.initiated);
    expect(gen.MaskedCallStatus.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.HeatmapMetric.fromJson('PRICE_PER_CENT'), gen.HeatmapMetric.pricePerCent);
    expect(gen.HeatmapMetric.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.SafeMeetSpotType.fromJson('TECHPARK_GATE'), gen.SafeMeetSpotType.techparkGate);
    expect(gen.SafeMeetSpotType.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.DealReviewTag.fromJson('ITEM_AS_DESCRIBED'), gen.DealReviewTag.itemAsDescribed);
    expect(gen.DealReviewTag.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.McpClientApprovalRule.fromJson('ALLOW_LOW_RISK'), gen.McpClientApprovalRule.allowLowRisk);
    expect(gen.McpClientApprovalRule.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.SellerAnalyticsWindow.fromJson('30d').toJson(), '30d');
    expect(gen.SellerAnalyticsWindow.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.GovtIdDocumentType.fromJson('DIGILOCKER'), gen.GovtIdDocumentType.digilocker);
    expect(gen.GovtIdDocumentType.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.PublicApiTier.fromJson('PARTNER'), gen.PublicApiTier.partner);
    expect(gen.PublicApiTier.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.PartnerType.fromJson('VEHICLE_INSPECTION'), gen.PartnerType.vehicleInspection);
    expect(gen.PartnerType.fromJson('FUTURE_VALUE').isUnknown, isTrue);

    expect(gen.ReservationHoldStatus.fromJson('HELD'), gen.ReservationHoldStatus.held);
    expect(gen.ReservationHoldStatus.fromJson('FUTURE_VALUE').isUnknown, isTrue);
  });

  test('Phase 2–4 generated Dart 3 DTO models round-trip cleanly via fromJson/toJson', () {
    const now = '2026-12-23T00:00:00.000Z';
    const uuid1 = '3f2b8c1e-5a4d-4b6e-9c7a-1d2e3f4a5b6c';
    const uuid2 = '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d';

    final offerReq = models.CreateOfferRequest.fromJson(<String, dynamic>{
      'amountInr': 45000,
      'note': 'Cash pickup today',
    });
    expect(offerReq.amountInr, 45000);
    expect(offerReq.expiresInHours, 48);
    expect(models.CreateOfferRequest.fromJson(offerReq.toJson()), offerReq);

    final maskedCall = models.MaskedCallResponse.fromJson(<String, dynamic>{
      'callId': uuid1,
      'maskedNumber': '+918040123456',
      'status': 'INITIATED',
      'expiresAt': now,
    });
    expect(maskedCall.status, gen.MaskedCallStatus.initiated);
    expect(models.MaskedCallResponse.fromJson(maskedCall.toJson()), maskedCall);

    final visit = models.VisitDto.fromJson(<String, dynamic>{
      'id': uuid1,
      'conversationId': uuid2,
      'proposedById': uuid1,
      'status': 'CONFIRMED',
      'scheduledAt': now,
      'safeMeetSpot': null,
      'customLocation': null,
      'notes': 'Gate 1',
      'exactLocationRevealed': true,
      'revealedPoint': <String, dynamic>{'lat': 8.5581, 'lng': 76.8816},
      'createdAt': now,
      'updatedAt': now,
    });
    expect(visit.status, gen.VisitStatus.confirmed);
    expect(visit.exactLocationRevealed, isTrue);
    expect(models.VisitDto.fromJson(visit.toJson()), visit);

    final policy = models.McpClientPolicyDto.fromJson(<String, dynamic>{
      'clientId': 'sx_client_claude',
      'clientName': 'Claude Desktop',
      'defaultRule': 'ALLOW_LOW_RISK',
      'kindOverrides': <String, dynamic>{'SEND_OFFER': 'ALWAYS_ASK'},
      'grantedScopes': <String>['listings:read', 'offers:write'],
      'updatedAt': now,
    });
    expect(policy.defaultRule, gen.McpClientApprovalRule.allowLowRisk);
    expect(policy.kindOverrides?.sendOffer, gen.McpClientApprovalRule.alwaysAsk);
    expect(models.McpClientPolicyDto.fromJson(policy.toJson()), policy);

    final govtId = models.GovtIdVerificationStatusDto.fromJson(<String, dynamic>{
      'verificationId': uuid1,
      'type': 'GOVT_ID',
      'documentType': 'DIGILOCKER',
      'status': 'VERIFIED',
      'providerRef': 'kyc_digilocker_abc123',
      'maskedTarget': 'XXXX-XXXX-4210',
      'verifiedAt': now,
    });
    expect(govtId.documentType, gen.GovtIdDocumentType.digilocker);
    expect(models.GovtIdVerificationStatusDto.fromJson(govtId.toJson()), govtId);

    final apiKey = models.PublicApiKeyDto.fromJson(<String, dynamic>{
      'id': uuid1,
      'name': 'Sandbox App',
      'tier': 'SANDBOX',
      'keyPrefix': 'sx_pub_test_9a8b7c6d',
      'scopes': <String>['public:listings:read'],
      'status': 'ACTIVE',
      'rateLimitRpm': 30,
      'dailyQuota': 1000,
      'lastUsedAt': null,
      'expiresAt': now,
      'createdAt': now,
    });
    expect(apiKey.tier, gen.PublicApiTier.sandbox);
    expect(models.PublicApiKeyDto.fromJson(apiKey.toJson()), apiKey);

    final inspection = models.ListingInspectionStatusDto.fromJson(<String, dynamic>{
      'listingId': uuid1,
      'isInspected': true,
      'badgeLabel': 'Inspected',
      'bookingId': uuid2,
      'partnerId': 'sellox-auto-inspect',
      'partnerName': 'Sell-Ox Certified Vehicle Inspection',
      'partnerType': 'VEHICLE_INSPECTION',
      'status': 'COMPLETED',
      'inspectionReport': null,
      'inspectedAt': now,
    });
    expect(inspection.isInspected, isTrue);
    expect(models.ListingInspectionStatusDto.fromJson(inspection.toJson()), inspection);

    final hold = models.ReservationHoldDto.fromJson(<String, dynamic>{
      'id': uuid1,
      'listingId': uuid2,
      'conversationId': uuid1,
      'buyerId': uuid1,
      'sellerId': uuid2,
      'listingPriceInr': 100000,
      'holdAmountInr': 5000,
      'currency': 'INR',
      'status': 'HELD',
      'provider': 'RAZORPAY',
      'complianceGateEnabled': true,
      'expiresAt': now,
      'createdAt': now,
      'updatedAt': now,
    });
    expect(hold.status, gen.ReservationHoldStatus.held);
    expect(hold.holdAmountInr, 5000);
    expect(models.ReservationHoldDto.fromJson(hold.toJson()), hold);
  });
}
