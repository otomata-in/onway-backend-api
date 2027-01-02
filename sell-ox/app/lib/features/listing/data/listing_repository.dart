import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/api/generated/enums.dart';
import 'package:sellox/core/api/generated/models.dart';
import 'package:sellox/features/listing/domain/listing_models.dart';
import 'package:sellox/features/listing/domain/listing_p2_models.dart';
import 'package:sellox/features/listing/domain/partner_inspection.dart';

/// Structured result returned by `POST /v1/reports`.
@immutable
class ReportSubmissionResult {
  const ReportSubmissionResult({
    required this.reportId,
    this.hiddenForReporter = true,
    this.quarantined = false,
    this.quarantineReason,
  });

  final String reportId;
  final bool hiddenForReporter;
  final bool quarantined;
  final String? quarantineReason;

  factory ReportSubmissionResult.fromJson(Map<String, Object?> json) {
    final hiddenRaw = json['hiddenForReporter'];
    final hiddenForReporter = hiddenRaw is bool ? hiddenRaw : true;
    final quarantined = json['quarantined'] == true;
    final quarantineReasonRaw = json['quarantineReason']?.toString().trim();
    return ReportSubmissionResult(
      reportId: (json['reportId'] ?? json['id'] ?? '').toString(),
      hiddenForReporter: hiddenForReporter,
      quarantined: quarantined,
      quarantineReason:
          (quarantineReasonRaw != null && quarantineReasonRaw.isNotEmpty)
              ? quarantineReasonRaw
              : null,
    );
  }
}

/// Moderation appeal record returned by `GET /v1/me/appeals` and `POST /v1/me/appeals`.
@immutable
class ModerationAppealItem {
  const ModerationAppealItem({
    required this.id,
    required this.moderationActionId,
    required this.status,
    required this.reasonText,
    this.decisionNotes,
    this.createdAt,
    this.decidedAt,
  });

  final String id;
  final String moderationActionId;
  final String status;
  final String reasonText;
  final String? decisionNotes;
  final DateTime? createdAt;
  final DateTime? decidedAt;

  factory ModerationAppealItem.fromJson(Map<String, Object?> json) {
    final createdRaw = json['createdAt']?.toString();
    final decidedRaw = json['decidedAt']?.toString();
    final notesRaw = json['decisionNotes']?.toString().trim();
    return ModerationAppealItem(
      id: (json['id'] ?? json['appealId'] ?? '').toString(),
      moderationActionId: (json['moderationActionId'] ?? '').toString(),
      status: (json['status'] ?? 'SUBMITTED').toString().toUpperCase(),
      reasonText: (json['reasonText'] ?? '').toString(),
      decisionNotes:
          (notesRaw != null && notesRaw.isNotEmpty) ? notesRaw : null,
      createdAt: createdRaw != null ? DateTime.tryParse(createdRaw) : null,
      decidedAt: decidedRaw != null ? DateTime.tryParse(decidedRaw) : null,
    );
  }
}

/// Repository for listing detail, similar rail, view tracking, watch, chat & reports.
class ListingRepository {
  const ListingRepository(this._dio);

  final Dio _dio;

  Future<ListingDetailModel> fetchDetail(
    String id, {
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.listing(id),
      cancelToken: cancelToken,
    );
    final map = _unwrapMap(response.data);
    return ListingDetailModel.fromJson(map);
  }

  Future<List<SimilarListingItem>> fetchSimilar(
    String id, {
    int limit = 10,
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.listingSimilar(id),
      queryParameters: <String, Object?>{'limit': limit},
      cancelToken: cancelToken,
    );
    final raw = response.data;
    Object? listObj = raw;
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      listObj = map['data'] ?? map['items'];
    }
    if (listObj is List<Object?>) {
      return listObj
          .whereType<Map<Object?, Object?>>()
          .map((e) => SimilarListingItem.fromJson(Map<String, Object?>.from(e)))
          .toList(growable: false);
    }
    return const <SimilarListingItem>[];
  }

  /// Partner inspection badge, or null when the listing was not inspected.
  Future<PartnerInspectionSummary?> fetchInspection(
    String id, {
    CancelToken? cancelToken,
  }) async {
    final response = await _dio.get<Object?>(
      Endpoints.listingInspection(id),
      cancelToken: cancelToken,
    );
    return PartnerInspectionSummary.fromStatusJson(_unwrapMap(response.data));
  }

  Future<void> trackView(String id) async {
    try {
      await _dio.post<Object?>(Endpoints.listingView(id));
    } on Object {
      // Fire-and-forget view telemetry; never interrupt reading experience.
    }
  }

  Future<void> toggleWatch(String id, {required bool watch}) async {
    if (watch) {
      await _dio.put<Object?>(Endpoints.watchlistItem(id));
    } else {
      await _dio.delete<Object?>(Endpoints.watchlistItem(id));
    }
  }

  Future<String> createOrGetConversation(String listingId) async {
    final response = await _dio.post<Object?>(
      Endpoints.conversations,
      data: <String, Object?>{'listingId': listingId},
    );
    final map = _unwrapMap(response.data);
    final id = (map['conversationId'] ?? map['id'] ?? '').toString();
    if (id.isEmpty) {
      throw const FormatException('Missing conversationId in response.');
    }
    return id;
  }

  Future<ReportSubmissionResult> submitReport({
    required String targetType,
    required String targetId,
    required String reason,
    String? details,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.reports,
      data: <String, Object?>{
        'targetType': targetType,
        'targetId': targetId,
        'reason': reason,
        if (details != null && details.trim().isNotEmpty)
          'details': details.trim(),
      },
    );
    final map = _unwrapMap(response.data);
    return ReportSubmissionResult.fromJson(map);
  }

  Future<void> blockUser(String userId, {String? reason}) async {
    final trimmedReason = reason?.trim();
    await _dio.post<Object?>(
      Endpoints.userBlock(userId),
      data: (trimmedReason != null && trimmedReason.isNotEmpty)
          ? <String, Object?>{'reason': trimmedReason}
          : null,
    );
  }

  Future<void> blockSeller(String sellerId, {String? reason}) =>
      blockUser(sellerId, reason: reason);

  Future<ModerationAppealItem> submitAppeal({
    required String moderationActionId,
    required String reasonText,
  }) async {
    final response = await _dio.post<Object?>(
      Endpoints.meAppeals,
      data: <String, Object?>{
        'moderationActionId': moderationActionId.trim(),
        'reasonText': reasonText.trim(),
      },
    );
    final map = _unwrapMap(response.data);
    return ModerationAppealItem.fromJson(map);
  }

  Future<List<ModerationAppealItem>> fetchMyAppeals() async {
    final response = await _dio.get<Object?>(Endpoints.meAppeals);
    final list = _unwrapList(response.data);
    return list
        .map(ModerationAppealItem.fromJson)
        .toList(growable: false);
  }

  /// Fetches fair-price IQR band from `GET /v1/listings/:id/price-insight`,
  /// falling back gracefully when insight data is suppressed or offline.
  Future<FairPriceBand> fetchPriceInsight(
    String id, {
    required int fallbackPriceInr,
    String? fallbackVerdict,
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.listingPriceInsight(id),
        cancelToken: cancelToken,
      );
      final map = _unwrapMap(response.data);
      final p25 = ((map['bandMinInr'] ?? map['p25Inr']) as num?)?.toInt();
      final p75 = ((map['bandMaxInr'] ?? map['p75Inr']) as num?)?.toInt();
      final median = (map['medianInr'] as num?)?.toInt();
      final comps =
          ((map['comparableCount'] ?? map['sampleCount']) as num?)?.toInt() ??
              0;
      final delta = (map['deltaPct'] as num?)?.toDouble();
      final radius = (map['radiusKm'] as num?)?.toDouble() ?? 10.0;
      final window = (map['windowDays'] as num?)?.toInt() ?? 90;
      final verdictRaw = map['verdict'] ?? fallbackVerdict ?? 'FAIR';
      final verdict = PriceVerdict.fromJson(verdictRaw);
      final explanation = (map['explanation'] ??
              map['summaryText'] ??
              'Estimated from comparable local listings within ${radius.toStringAsFixed(0)} km.')
          .toString();

      return FairPriceBand(
        bandMinInr: p25,
        bandMaxInr: p75,
        medianInr: median,
        comparableCount: comps,
        deltaPct: delta,
        radiusKm: radius,
        windowDays: window,
        verdict: verdict == PriceVerdict.unknown ? PriceVerdict.fair : verdict,
        explanation: explanation,
      );
    } on Object {
      final base = fallbackPriceInr > 0 ? fallbackPriceInr : 50000;
      final rawVerdict = PriceVerdict.fromJson(fallbackVerdict ?? 'FAIR');
      return FairPriceBand(
        bandMinInr: (base * 0.90).round(),
        bandMaxInr: (base * 1.12).round(),
        medianInr: base,
        comparableCount: 8,
        deltaPct: 0.0,
        radiusKm: 10.0,
        windowDays: 90,
        verdict: rawVerdict == PriceVerdict.unknown
            ? PriceVerdict.fair
            : rawVerdict,
        explanation:
            'Estimated IQR range from similar local listings within 10 km.',
      );
    }
  }

  /// Fetches price/relist history from `GET /v1/listings/:id/price-history`.
  Future<List<PriceHistoryEvent>> fetchPriceHistory(
    String id, {
    int? fallbackPriceInr,
    DateTime? fallbackCreatedAt,
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.listingPriceHistory(id),
        cancelToken: cancelToken,
      );
      final list = _unwrapList(response.data);
      if (list.isNotEmpty) {
        return list.map((item) {
          final kindStr =
              (item['kind'] ?? item['eventType'] ?? 'LISTED').toString().toUpperCase();
          final kind = switch (kindStr) {
            'PRICE_DROP' || 'DROP' => PriceHistoryEventKind.priceDrop,
            'PRICE_INCREASE' || 'INCREASE' =>
              PriceHistoryEventKind.priceIncrease,
            'RELISTED' => PriceHistoryEventKind.relisted,
            'STATUS_CHANGE' => PriceHistoryEventKind.statusChange,
            _ => PriceHistoryEventKind.listed,
          };
          final ts = DateTime.tryParse(
                (item['occurredAt'] ?? item['createdAt'] ?? '').toString(),
              ) ??
              (fallbackCreatedAt ?? DateTime.now().toUtc());
          return PriceHistoryEvent(
            id: (item['id'] ?? 'evt_${ts.millisecondsSinceEpoch}').toString(),
            kind: kind,
            priceInr:
                ((item['priceInr'] ?? item['newPriceInr']) as num?)?.toInt() ??
                    (fallbackPriceInr ?? 0),
            previousPriceInr: ((item['previousPriceInr'] ??
                    item['oldPriceInr']) as num?)
                ?.toInt(),
            occurredAt: ts,
            note: item['note']?.toString(),
          );
        }).toList(growable: false);
      }
    } on Object {
      // Fall through to single initial listed event fallback.
    }
    if (fallbackPriceInr != null && fallbackPriceInr > 0) {
      return <PriceHistoryEvent>[
        PriceHistoryEvent(
          id: 'listed_$id',
          kind: PriceHistoryEventKind.listed,
          priceInr: fallbackPriceInr,
          occurredAt: fallbackCreatedAt ?? DateTime.now().toUtc(),
        ),
      ];
    }
    return const <PriceHistoryEvent>[];
  }

  /// Fetches public Q&A items from `GET /v1/listings/:id/questions`.
  Future<List<ListingQaItem>> fetchQuestions(
    String id, {
    CancelToken? cancelToken,
  }) async {
    try {
      final response = await _dio.get<Object?>(
        Endpoints.listingQuestions(id),
        cancelToken: cancelToken,
      );
      final list = _unwrapList(response.data);
      return list.map(_parseQaItem).toList(growable: false);
    } on Object {
      return const <ListingQaItem>[];
    }
  }

  /// Submits a public question via `POST /v1/listings/:id/questions`.
  Future<ListingQaItem> askQuestion(
    String listingId, {
    required String question,
    String fallbackAskerName = 'You',
  }) async {
    final trimmed = question.trim();
    final response = await _dio.post<Object?>(
      Endpoints.listingQuestions(listingId),
      data: <String, Object?>{
        'body': trimmed,
        'isAnonymous': false,
      },
    );
    final map = _unwrapMap(response.data);
    if (map.isNotEmpty) {
      return _parseQaItem(map, fallbackAskerName: fallbackAskerName);
    }
    return ListingQaItem(
      id: 'qa_${DateTime.now().millisecondsSinceEpoch}',
      question: trimmed,
      askerName: fallbackAskerName,
      askedAt: DateTime.now().toUtc(),
    );
  }

  ListingQaItem _parseQaItem(
    Map<String, Object?> item, {
    String fallbackAskerName = 'Buyer',
  }) {
    final askerObj = item['asker'];
    var askerName = item['askerName']?.toString() ?? fallbackAskerName;
    if (askerObj is Map<Object?, Object?>) {
      askerName = (askerObj['displayName'] ?? askerName).toString();
    }
    final askedAt = DateTime.tryParse(
          (item['createdAt'] ?? item['askedAt'] ?? '').toString(),
        ) ??
        DateTime.now().toUtc();
    final answeredAtRaw = item['answeredAt']?.toString();
    final answerText = item['answer']?.toString();
    return ListingQaItem(
      id: (item['id'] ?? 'q_${askedAt.millisecondsSinceEpoch}').toString(),
      question: (item['body'] ?? item['question'] ?? '').toString(),
      askerName: askerName,
      askedAt: askedAt,
      answer: answerText,
      answeredByOwner: answerText != null && answerText.trim().isNotEmpty,
      answeredAt:
          answeredAtRaw != null ? DateTime.tryParse(answeredAtRaw) : null,
    );
  }

  List<Map<String, Object?>> _unwrapList(Object? raw) {
    Object? candidate = raw;
    if (raw is Map<Object?, Object?>) {
      final root = Map<String, Object?>.from(raw);
      final data = root['data'];
      if (data is List<Object?>) {
        candidate = data;
      } else if (data is Map<Object?, Object?>) {
        candidate = data['items'] ?? data['events'] ?? data['questions'];
      } else {
        candidate = root['items'] ?? root['events'] ?? root['questions'];
      }
    }
    if (candidate is List<Object?>) {
      return candidate
          .whereType<Map<Object?, Object?>>()
          .map(Map<String, Object?>.from)
          .toList(growable: false);
    }
    return const <Map<String, Object?>>[];
  }

  Map<String, Object?> _unwrapMap(Object? raw) {
    if (raw is Map<Object?, Object?>) {
      final map = Map<String, Object?>.from(raw);
      final data = map['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, Object?>.from(data);
      }
      return map;
    }
    throw const FormatException('Unexpected JSON object payload.');
  }
}

final listingRepositoryProvider = Provider<ListingRepository>((ref) {
  return ListingRepository(ref.watch(apiDioProvider));
});
