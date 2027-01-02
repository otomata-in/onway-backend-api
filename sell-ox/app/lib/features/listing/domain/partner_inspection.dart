import 'package:flutter/foundation.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Partner inspection metadata for listing detail trust attribution (`P3-APP-03`).
@immutable
class PartnerInspectionSummary {
  const PartnerInspectionSummary({
    required this.partnerName,
    required this.inspectedAt,
    this.reportId,
    this.checkpointsPassed,
    this.totalCheckpoints,
    this.summaryNoteEn,
    this.summaryNoteMl,
  });

  final String partnerName;
  final DateTime inspectedAt;
  final String? reportId;
  final int? checkpointsPassed;
  final int? totalCheckpoints;
  final String? summaryNoteEn;
  final String? summaryNoteMl;

  /// Reads `GET /v1/listings/:id/inspection`.
  ///
  /// Returns null unless a partner issued the badge and the response says who
  /// inspected it and when. Missing details are never filled in, and seller
  /// identity checks do not count as an inspection.
  static PartnerInspectionSummary? fromStatusJson(Map<String, Object?> json) {
    final partnerName = json['partnerName']?.toString().trim() ?? '';
    final inspectedAt =
        DateTime.tryParse(json['inspectedAt']?.toString() ?? '')?.toUtc();
    if (json['isInspected'] != true ||
        partnerName.isEmpty ||
        inspectedAt == null) {
      return null;
    }
    final rawReport = json['inspectionReport'];
    final report =
        rawReport is Map<Object?, Object?> ? rawReport : const <Object?, Object?>{};
    return PartnerInspectionSummary(
      partnerName: partnerName,
      inspectedAt: inspectedAt,
      reportId: report['reportId']?.toString(),
      checkpointsPassed: (report['checkpointsPassed'] as num?)?.toInt(),
      totalCheckpoints: (report['checkpointsTotal'] as num?)?.toInt(),
    );
  }

  String? localizedNote(AppLocalizations l) =>
      l.localeName.startsWith('ml') &&
              summaryNoteMl != null &&
              summaryNoteMl!.trim().isNotEmpty
          ? summaryNoteMl
          : summaryNoteEn;
}
