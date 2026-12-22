import 'package:flutter/material.dart';
import 'package:sellox/core/api/generated/enums.dart';

/// Minimum lead time in minutes when proposing a visit (`packages/contracts/src/dto/visits.ts`).
const int kMinVisitLeadMinutes = 15;

/// Curated safe public meet-up spot types (`packages/contracts/src/dto/visits.ts`).
enum SafeMeetSpotType {
  policeAid('POLICE_AID'),
  metro('METRO'),
  mall('MALL'),
  techparkGate('TECHPARK_GATE'),
  fuelStation('FUEL_STATION'),
  publicLandmark('PUBLIC_LANDMARK');

  const SafeMeetSpotType(this.wireValue);

  final String wireValue;

  /// Canonical 4 primary filter/picker spot categories highlighted in `P3-APP-01`.
  static const List<SafeMeetSpotType> primaryPickerTypes = <SafeMeetSpotType>[
    SafeMeetSpotType.policeAid,
    SafeMeetSpotType.metro,
    SafeMeetSpotType.mall,
    SafeMeetSpotType.techparkGate,
  ];

  static SafeMeetSpotType fromWire(Object? raw) {
    final normalized = raw?.toString().trim().toUpperCase();
    for (final value in SafeMeetSpotType.values) {
      if (value.wireValue == normalized) {
        return value;
      }
    }
    return SafeMeetSpotType.publicLandmark;
  }

  IconData get icon => switch (this) {
        SafeMeetSpotType.policeAid => Icons.local_police_outlined,
        SafeMeetSpotType.metro => Icons.directions_subway_rounded,
        SafeMeetSpotType.mall => Icons.storefront_rounded,
        SafeMeetSpotType.techparkGate => Icons.apartment_rounded,
        SafeMeetSpotType.fuelStation => Icons.local_gas_station_rounded,
        SafeMeetSpotType.publicLandmark => Icons.place_outlined,
      };

  String labelFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      SafeMeetSpotType.policeAid => isMl ? 'പോലീസ് എയ്ഡ്' : 'Police Aid Post',
      SafeMeetSpotType.metro => isMl ? 'മെട്രോ സ്റ്റേഷൻ' : 'Metro Station',
      SafeMeetSpotType.mall => isMl ? 'ഷോപ്പിംഗ് മാൾ' : 'Shopping Mall',
      SafeMeetSpotType.techparkGate =>
        isMl ? 'ടെക്പാർക്ക് ഗേറ്റ്' : 'Techpark Gate',
      SafeMeetSpotType.fuelStation => isMl ? 'ഫ്യുവൽ സ്റ്റേഷൻ' : 'Fuel Station',
      SafeMeetSpotType.publicLandmark =>
        isMl ? 'പൊതു സ്ഥലം' : 'Public Landmark',
    };
  }
}

/// Curated SafeMeetSpot model aligned to `SafeMeetSpotDto` (`P3-APP-01`).
@immutable
class SafeMeetSpotDto {
  const SafeMeetSpotDto({
    required this.id,
    required this.nameEn,
    required this.nameMl,
    required this.spotType,
    required this.address,
    required this.lat,
    required this.lng,
    this.distanceMeters,
    this.hasCctv = true,
    this.is24Hours = false,
    this.hoursNote,
  });

  final String id;
  final String nameEn;
  final String nameMl;
  final SafeMeetSpotType spotType;
  final String address;
  final double lat;
  final double lng;
  final int? distanceMeters;
  final bool hasCctv;
  final bool is24Hours;
  final String? hoursNote;

  String localizedName(Locale locale) =>
      locale.languageCode == 'ml' && nameMl.trim().isNotEmpty ? nameMl : nameEn;

  String? formattedDistance({Locale locale = const Locale('en')}) {
    final meters = distanceMeters;
    if (meters == null || meters < 0) return null;
    final isMl = locale.languageCode == 'ml';
    if (meters < 1000) {
      return isMl ? '$meters മീ' : '$meters m';
    }
    final km = (meters / 1000).toStringAsFixed(1);
    return isMl ? '$km കി.മീ' : '$km km';
  }
}

/// Visit scheduling state with strict `CONFIRMED`-only exact-location privacy guard
/// (`10 §8.3`, `10 §19.3`, `P3-APP-01`).
@immutable
class VisitScheduleState {
  const VisitScheduleState({
    required this.id,
    required this.conversationId,
    required this.listingTitle,
    required this.proposerId,
    required this.counterpartyName,
    required this.scheduledAt,
    required this.approximateLocalityLabel,
    this.listingId,
    this.status = VisitStatus.proposed,
    this.safeMeetSpot,
    String? privateExactAddress,
    double? privateExactLat,
    double? privateExactLng,
    bool exactLocationRevealed = false,
    this.notes,
    this.cancelReason,
    this.version = 1,
  })  : _privateExactAddress = privateExactAddress,
        _privateExactLat = privateExactLat,
        _privateExactLng = privateExactLng,
        _requestedExactLocationReveal = exactLocationRevealed;

  final String id;
  final String conversationId;
  final String? listingId;
  final String listingTitle;
  final String proposerId;
  final String counterpartyName;
  final DateTime scheduledAt;
  final VisitStatus status;
  final SafeMeetSpotDto? safeMeetSpot;
  final String approximateLocalityLabel;
  final String? _privateExactAddress;
  final double? _privateExactLat;
  final double? _privateExactLng;
  final bool _requestedExactLocationReveal;
  final String? notes;
  final String? cancelReason;
  final int version;

  /// SECURITY & PRIVACY INVARIANT (`10 §8.3`):
  /// `exactLocationRevealed` is strictly `false` unless `status == VisitStatus.confirmed`.
  bool get exactLocationRevealed =>
      status == VisitStatus.confirmed && _requestedExactLocationReveal;

  /// Returns exact address ONLY when [exactLocationRevealed] is `true` (i.e. `CONFIRMED`).
  String? get revealedExactAddress =>
      exactLocationRevealed ? _privateExactAddress : null;

  /// Returns exact coordinates ONLY when [exactLocationRevealed] is `true` (i.e. `CONFIRMED`).
  ({double lat, double lng})? get revealedPoint {
    if (!exactLocationRevealed ||
        _privateExactLat == null ||
        _privateExactLng == null) {
      return null;
    }
    return (lat: _privateExactLat, lng: _privateExactLng);
  }

  /// Safe display location string that never leaks exact private addresses before `CONFIRMED`.
  String displayLocation({Locale locale = const Locale('en')}) {
    if (safeMeetSpot != null) {
      return '${safeMeetSpot!.localizedName(locale)} — ${safeMeetSpot!.address}';
    }
    if (exactLocationRevealed &&
        _privateExactAddress != null &&
        _privateExactAddress.trim().isNotEmpty) {
      return _privateExactAddress.trim();
    }
    return approximateLocalityLabel;
  }

  bool get isTerminal =>
      status == VisitStatus.cancelled ||
      status == VisitStatus.completed ||
      status == VisitStatus.noShow;

  bool canConfirmBy(String currentUserId) =>
      (status == VisitStatus.proposed || status == VisitStatus.rescheduled) &&
      currentUserId != proposerId;

  bool get canRescheduleOrCancel =>
      status == VisitStatus.proposed ||
      status == VisitStatus.rescheduled ||
      status == VisitStatus.confirmed;

  VisitScheduleState copyWith({
    DateTime? scheduledAt,
    VisitStatus? status,
    String? proposerId,
    SafeMeetSpotDto? safeMeetSpot,
    bool clearSafeMeetSpot = false,
    String? approximateLocalityLabel,
    String? privateExactAddress,
    double? privateExactLat,
    double? privateExactLng,
    bool? exactLocationRevealed,
    String? notes,
    String? cancelReason,
    int? version,
  }) {
    final nextStatus = status ?? this.status;
    final nextReveal = nextStatus == VisitStatus.confirmed
        ? (exactLocationRevealed ?? _requestedExactLocationReveal)
        : false;
    return VisitScheduleState(
      id: id,
      conversationId: conversationId,
      listingId: listingId,
      listingTitle: listingTitle,
      proposerId: proposerId ?? this.proposerId,
      counterpartyName: counterpartyName,
      scheduledAt: scheduledAt ?? this.scheduledAt,
      status: nextStatus,
      safeMeetSpot:
          clearSafeMeetSpot ? null : (safeMeetSpot ?? this.safeMeetSpot),
      approximateLocalityLabel:
          approximateLocalityLabel ?? this.approximateLocalityLabel,
      privateExactAddress: privateExactAddress ?? _privateExactAddress,
      privateExactLat: privateExactLat ?? _privateExactLat,
      privateExactLng: privateExactLng ?? _privateExactLng,
      exactLocationRevealed: nextReveal,
      notes: notes ?? this.notes,
      cancelReason: cancelReason ?? this.cancelReason,
      version: version ?? this.version,
    );
  }
}

/// Pure turn-taking lifecycle transition helper for visit scheduling (`P3-APP-01`).
abstract final class VisitScheduleStateHelper {
  static VisitScheduleState propose({
    required String id,
    required String conversationId,
    required String listingTitle,
    required String proposerId,
    required String counterpartyName,
    required DateTime scheduledAt,
    required String approximateLocalityLabel,
    String? listingId,
    SafeMeetSpotDto? safeMeetSpot,
    String? privateExactAddress,
    double? privateExactLat,
    double? privateExactLng,
    String? notes,
  }) {
    return VisitScheduleState(
      id: id,
      conversationId: conversationId,
      listingId: listingId,
      listingTitle: listingTitle,
      proposerId: proposerId,
      counterpartyName: counterpartyName,
      scheduledAt: scheduledAt,
      status: VisitStatus.proposed,
      safeMeetSpot: safeMeetSpot,
      approximateLocalityLabel: approximateLocalityLabel,
      privateExactAddress: privateExactAddress,
      privateExactLat: privateExactLat,
      privateExactLng: privateExactLng,
      exactLocationRevealed: false,
      notes: notes,
      version: 1,
    );
  }

  static VisitScheduleState confirm(
    VisitScheduleState current, {
    required String actorUserId,
    bool revealExactLocation = false,
    String? note,
  }) {
    if (!current.canConfirmBy(actorUserId)) {
      throw StateError(
        'Only the counterparty may confirm a PROPOSED or RESCHEDULED visit.',
      );
    }
    return current.copyWith(
      status: VisitStatus.confirmed,
      exactLocationRevealed: revealExactLocation,
      notes: note ?? current.notes,
      version: current.version + 1,
    );
  }

  static VisitScheduleState reschedule(
    VisitScheduleState current, {
    required String actorUserId,
    required DateTime scheduledAt,
    SafeMeetSpotDto? safeMeetSpot,
    bool clearSafeMeetSpot = false,
    String? notes,
  }) {
    if (!current.canRescheduleOrCancel) {
      throw StateError('Cannot reschedule a terminal visit.');
    }
    return current.copyWith(
      proposerId: actorUserId,
      scheduledAt: scheduledAt,
      status: VisitStatus.rescheduled,
      safeMeetSpot: safeMeetSpot,
      clearSafeMeetSpot: clearSafeMeetSpot,
      exactLocationRevealed: false,
      notes: notes ?? current.notes,
      version: current.version + 1,
    );
  }

  static VisitScheduleState cancel(
    VisitScheduleState current, {
    String? reason,
  }) {
    if (!current.canRescheduleOrCancel) {
      throw StateError('Cannot cancel a terminal visit.');
    }
    return current.copyWith(
      status: VisitStatus.cancelled,
      exactLocationRevealed: false,
      cancelReason: reason,
      version: current.version + 1,
    );
  }

  static VisitScheduleState complete(
    VisitScheduleState current, {
    bool noShow = false,
  }) {
    if (current.status != VisitStatus.confirmed) {
      throw StateError('Only a CONFIRMED visit can be marked completed.');
    }
    return current.copyWith(
      status: noShow ? VisitStatus.noShow : VisitStatus.completed,
      exactLocationRevealed: false,
      version: current.version + 1,
    );
  }
}

/// RFC 5545 `.ics` calendar exporter & shareable safety trip summary formatter
/// (`P3-APP-01`).
abstract final class VisitIcsExporter {
  static String _formatUtcTimestamp(DateTime dt) {
    final u = dt.toUtc();
    String two(int n) => n.toString().padLeft(2, '0');
    return '${u.year.toString().padLeft(4, '0')}'
        '${two(u.month)}'
        '${two(u.day)}'
        'T'
        '${two(u.hour)}'
        '${two(u.minute)}'
        '${two(u.second)}'
        'Z';
  }

  static String _escapeIcsText(String input) {
    return input
        .replaceAll(r'\', r'\\')
        .replaceAll(';', r'\;')
        .replaceAll(',', r'\,')
        .replaceAll('\r\n', r'\n')
        .replaceAll('\n', r'\n');
  }

  /// Generates an RFC 5545 compliant `VCALENDAR` string (`CRLF` line endings).
  ///
  /// Strictly enforces the `exactLocationRevealed` privacy guard so unconfirmed
  /// visits never leak private addresses or coordinates into exported `.ics` files.
  static String generateIcs(
    VisitScheduleState visit, {
    Duration duration = const Duration(minutes: 45),
    DateTime? dtStampUtc,
    Locale locale = const Locale('en'),
  }) {
    final stamp = _formatUtcTimestamp(dtStampUtc ?? visit.scheduledAt);
    final start = _formatUtcTimestamp(visit.scheduledAt);
    final end = _formatUtcTimestamp(visit.scheduledAt.add(duration));
    final icsStatus = switch (visit.status) {
      VisitStatus.confirmed || VisitStatus.completed => 'CONFIRMED',
      VisitStatus.cancelled => 'CANCELLED',
      _ => 'TENTATIVE',
    };
    final safeLocation = _escapeIcsText(visit.displayLocation(locale: locale));
    final summary = _escapeIcsText(
      'Sell-Ox Meet: ${visit.listingTitle} (${visit.counterpartyName})',
    );
    const safetyNote =
        'Safety tip: Meet in a well-lit CCTV spot. Never send UPI advances or share OTPs.';
    final descriptionParts = <String>[
      'Listing: ${visit.listingTitle}',
      'With: ${visit.counterpartyName}',
      if (visit.notes != null && visit.notes!.trim().isNotEmpty)
        'Notes: ${visit.notes!.trim()}',
      safetyNote,
    ];
    final description = _escapeIcsText(descriptionParts.join('\n'));

    final lines = <String>[
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Sell-Ox//Visit Scheduler//EN',
      'CALSCALE:GREGORIAN',
      'METHOD:PUBLISH',
      'BEGIN:VEVENT',
      'UID:visit-${visit.id}@sellox.in',
      'DTSTAMP:$stamp',
      'DTSTART:$start',
      'DTEND:$end',
      'SUMMARY:$summary',
      'LOCATION:$safeLocation',
      'DESCRIPTION:$description',
      'STATUS:$icsStatus',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    return '${lines.join('\r\n')}\r\n';
  }

  /// Formats a human-readable safety trip summary to share with trusted family/friends.
  ///
  /// Strictly omits private exact addresses unless `visit.exactLocationRevealed` is `true`.
  static String formatSafetyTripSummary(
    VisitScheduleState visit, {
    Locale locale = const Locale('en'),
  }) {
    final isMl = locale.languageCode == 'ml';
    final ist = visit.scheduledAt.toUtc().add(const Duration(hours: 5, minutes: 30));
    String two(int n) => n.toString().padLeft(2, '0');
    final formattedIst =
        '${ist.year}-${two(ist.month)}-${two(ist.day)} ${two(ist.hour)}:${two(ist.minute)} IST';
    final location = visit.displayLocation(locale: locale);
    final spotTag = visit.safeMeetSpot != null
        ? ' (${visit.safeMeetSpot!.spotType.wireValue}${visit.safeMeetSpot!.hasCctv ? ', CCTV' : ''})'
        : '';

    if (isMl) {
      return 'Sell-Ox സുരക്ഷാ യാത്രാ വിവരങ്ങൾ\n'
          '• ഇനം: ${visit.listingTitle}\n'
          '• വ്യക്തി: ${visit.counterpartyName}\n'
          '• സമയം: $formattedIst\n'
          '• സ്ഥലം: $location$spotTag\n'
          '• നില: ${visit.status.wireValue}\n'
          'സുരക്ഷാ ഓർമ്മപ്പെടുത്തൽ: മുൻകൂർ UPI പണം നൽകരുത്, OTP പങ്കിടരുത്.';
    }

    return 'Sell-Ox Safety Trip Summary\n'
        '• Item: ${visit.listingTitle}\n'
        '• Meeting with: ${visit.counterpartyName}\n'
        '• Time: $formattedIst\n'
        '• Location: $location$spotTag\n'
        '• Status: ${visit.status.wireValue}\n'
        'Safety reminder: Meet in public/CCTV areas. Never pay UPI advances or share OTPs.';
  }
}

/// Canonical 5-stage visual progression for a deal (`P3-APP-01`):
/// `INQUIRY -> NEGOTIATING -> VISIT_SCHEDULED -> AGREED -> COMPLETED`.
enum DealTimelineStep {
  inquiry('INQUIRY'),
  negotiating('NEGOTIATING'),
  visitScheduled('VISIT_SCHEDULED'),
  agreed('AGREED'),
  completed('COMPLETED');

  const DealTimelineStep(this.wireCode);

  final String wireCode;

  IconData get icon => switch (this) {
        DealTimelineStep.inquiry => Icons.chat_bubble_outline_rounded,
        DealTimelineStep.negotiating => Icons.handshake_outlined,
        DealTimelineStep.visitScheduled => Icons.event_available_rounded,
        DealTimelineStep.agreed => Icons.verified_outlined,
        DealTimelineStep.completed => Icons.task_alt_rounded,
      };

  String labelFor(Locale locale) {
    final isMl = locale.languageCode == 'ml';
    return switch (this) {
      DealTimelineStep.inquiry => isMl ? 'അന്വേഷണം' : 'Inquiry',
      DealTimelineStep.negotiating => isMl ? 'വിലപേശൽ' : 'Negotiating',
      DealTimelineStep.visitScheduled => isMl ? 'സന്ദർശനം' : 'Visit Scheduled',
      DealTimelineStep.agreed => isMl ? 'ധാരണയായി' : 'Agreed',
      DealTimelineStep.completed => isMl ? 'പൂർത്തിയായി' : 'Completed',
    };
  }

  /// Resolves [DealStage] (where wire `ENQUIRY` maps to `INQUIRY`) to its 0-based
  /// step index in the 5-stage visual timeline (`INQUIRY -> NEGOTIATING -> VISIT_SCHEDULED -> AGREED -> COMPLETED`).
  static int activeIndexForStage(DealStage stage) => switch (stage) {
        DealStage.enquiry => 0,
        DealStage.negotiating => 1,
        DealStage.visitScheduled => 2,
        DealStage.agreed => 3,
        DealStage.completed => 4,
        DealStage.cancelled => -1,
        DealStage.unknown => 0,
      };
}
