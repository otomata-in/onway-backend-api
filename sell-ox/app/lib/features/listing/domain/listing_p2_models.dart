import 'package:flutter/foundation.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Kind of event shown in the collapsible price/relist history timeline (`P2-APP-03`).
enum PriceHistoryEventKind {
  listed,
  priceDrop,
  priceIncrease,
  relisted,
  statusChange,
}

/// Immutable timeline entry for a listing's price or relist history.
@immutable
class PriceHistoryEvent {
  const PriceHistoryEvent({
    required this.id,
    required this.kind,
    required this.priceInr,
    required this.occurredAt,
    this.previousPriceInr,
    this.note,
  });

  final String id;
  final PriceHistoryEventKind kind;
  final int priceInr;
  final DateTime occurredAt;
  final int? previousPriceInr;
  final String? note;

  int? get deltaInr =>
      previousPriceInr != null ? priceInr - previousPriceInr! : null;
}

/// Severity of a non-dismissible listing `RiskSignal` safety banner (`P2-APP-03`).
enum RiskSignalSeverity {
  info,
  warning,
  critical,
}

/// Risk signal displayed above listing actions to protect buyers.
@immutable
class ListingRiskSignal {
  const ListingRiskSignal({
    required this.code,
    required this.severity,
    required this.titleEn,
    required this.titleMl,
    required this.bodyEn,
    required this.bodyMl,
  });

  final String code;
  final RiskSignalSeverity severity;
  final String titleEn;
  final String titleMl;
  final String bodyEn;
  final String bodyMl;

  String titleFor(AppLocalizations l) =>
      l.localeName.startsWith('ml') ? titleMl : titleEn;
  String bodyFor(AppLocalizations l) =>
      l.localeName.startsWith('ml') ? bodyMl : bodyEn;
}

/// Single question/answer item in a listing's public Q&A thread (`P2-APP-03`).
@immutable
class ListingQaItem {
  const ListingQaItem({
    required this.id,
    required this.question,
    required this.askerName,
    required this.askedAt,
    this.answer,
    this.answeredByOwner = false,
    this.answeredAt,
  });

  final String id;
  final String question;
  final String askerName;
  final DateTime askedAt;
  final String? answer;
  final bool answeredByOwner;
  final DateTime? answeredAt;

  bool get isAnswered => answer != null && answer!.trim().isNotEmpty;
}
