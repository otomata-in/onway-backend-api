import 'package:flutter_test/flutter_test.dart';
import 'package:sellox/features/listing/domain/partner_inspection.dart';

// Shape returned by GET /v1/listings/:id/inspection.
Map<String, Object?> _status() => <String, Object?>{
      'listingId': 'l1',
      'isInspected': true,
      'badgeLabel': 'Inspected',
      'partnerName': 'AutoCheck Kerala',
      'partnerType': 'VEHICLE_INSPECTION',
      'status': 'COMPLETED',
      'inspectionReport': <String, Object?>{
        'reportId': 'R-77',
        'checkpointsTotal': 140,
        'checkpointsPassed': 131,
      },
      'inspectedAt': '2026-12-20T06:30:00.000Z',
    };

void main() {
  test('reads the partner, date and score of a real inspection', () {
    final inspection = PartnerInspectionSummary.fromStatusJson(_status())!;
    expect(inspection.partnerName, 'AutoCheck Kerala');
    expect(inspection.inspectedAt, DateTime.utc(2026, 12, 20, 6, 30));
    expect(inspection.reportId, 'R-77');
    expect(inspection.checkpointsPassed, 131);
    expect(inspection.totalCheckpoints, 140);
  });

  test('does not invent a score when there is no report', () {
    final inspection = PartnerInspectionSummary.fromStatusJson(
      _status()..['inspectionReport'] = null,
    )!;
    expect(inspection.checkpointsPassed, isNull);
    expect(inspection.totalCheckpoints, isNull);
  });

  test('is null without an issued badge, partner name or date', () {
    for (final change in <MapEntry<String, Object?>>[
      const MapEntry('isInspected', false),
      const MapEntry('partnerName', null),
      const MapEntry('inspectedAt', null),
    ]) {
      expect(
        PartnerInspectionSummary.fromStatusJson(
          _status()..addEntries(<MapEntry<String, Object?>>[change]),
        ),
        isNull,
        reason: change.key,
      );
    }
  });
}
