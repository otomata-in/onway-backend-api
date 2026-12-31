import 'package:flutter/foundation.dart';
import 'package:sellox/core/l10n/generated/app_localizations.dart';

/// Standard offer expiry window (`48h`, `P2-APP-05`).
const Duration kOfferExpiryDuration = Duration(hours: 48);

/// Lifecycle status for an inline structured offer inside a chat thread.
enum DealOfferStatus {
  draft('DRAFT'),
  pending('PENDING'),
  accepted('ACCEPTED'),
  declined('DECLINED'),
  countered('COUNTERED'),
  withdrawn('WITHDRAWN'),
  expired('EXPIRED');

  const DealOfferStatus(this.wireValue);
  final String wireValue;

  static DealOfferStatus fromString(Object? raw) {
    final normalized = raw?.toString().trim().toUpperCase();
    for (final value in DealOfferStatus.values) {
      if (value.wireValue == normalized) return value;
    }
    return DealOfferStatus.pending;
  }
}

/// Immutable structured offer rendered by [SxOfferCard] (`P2-APP-05`).
@immutable
class DealOffer {
  const DealOffer({
    required this.id,
    required this.conversationId,
    required this.senderId,
    required this.amountInr,
    required this.expiresAt,
    this.status = DealOfferStatus.pending,
    this.exchangeNote,
    this.counterToOfferId,
  });

  final String id;
  final String conversationId;
  final String senderId;
  final int amountInr;
  final DateTime expiresAt;
  final DealOfferStatus status;
  final String? exchangeNote;
  final String? counterToOfferId;

  bool isFromUser(String userId) => senderId == userId;

  bool isExpiredAt(DateTime now) =>
      status == DealOfferStatus.expired || !expiresAt.isAfter(now);

  Duration remainingAt(DateTime now) {
    final diff = expiresAt.difference(now);
    return diff.isNegative ? Duration.zero : diff;
  }

  /// Human-readable countdown string for the 48h offer window.
  String formattedCountdown(DateTime now, AppLocalizations l10n) {
    if (status == DealOfferStatus.accepted) {
      return l10n.dealsOfferAccepted;
    }
    if (status == DealOfferStatus.declined) {
      return l10n.dealsOfferDeclined;
    }
    if (status == DealOfferStatus.withdrawn) {
      return l10n.dealsOfferWithdrawn;
    }
    if (isExpiredAt(now)) {
      return l10n.dealsOfferExpired;
    }

    final remaining = remainingAt(now);
    final hours = remaining.inHours;
    final minutes = remaining.inMinutes.remainder(60);
    if (hours > 0) {
      return l10n.dealsOfferExpiresInHm(hours, minutes);
    }
    final safeMinutes = minutes <= 0 ? 1 : minutes;
    return l10n.dealsOfferExpiresInM(safeMinutes);
  }
}

/// Bridge state for privacy-preserving masked calls (`P2-APP-05`).
///
/// Never stores or exposes the counterparty's raw phone number.
@immutable
class MaskedCallBridgeState {
  const MaskedCallBridgeState({
    required this.bridgeNumber,
    this.chatOnly = false,
    this.isConnecting = false,
  });

  /// Platform relay/bridge number (never the user's personal mobile number).
  final String bridgeNumber;
  final bool chatOnly;
  final bool isConnecting;

  /// Safe `tel:` URI pointing exclusively to the relay bridge.
  Uri? get bridgeTelUri {
    if (chatOnly) return null;
    final sanitized = bridgeNumber.replaceAll(RegExp(r'[^0-9+]'), '');
    if (sanitized.isEmpty) return null;
    return Uri(scheme: 'tel', path: sanitized);
  }
}

/// Risk severity for `SYSTEM` anti-scam warnings in chat threads (`P2-APP-05`).
enum ChatScamRiskLevel {
  caution,
  high,
}

/// Payload for [SxChatScamBanner] rendered on `SYSTEM` risk warning messages.
@immutable
class ChatScamWarning {
  const ChatScamWarning({
    required this.id,
    required this.level,
    required this.titleEn,
    required this.titleMl,
    required this.bodyEn,
    required this.bodyMl,
    this.reasonCode,
  });

  final String id;
  final ChatScamRiskLevel level;
  final String titleEn;
  final String titleMl;
  final String bodyEn;
  final String bodyMl;
  final String? reasonCode;

  String titleFor(AppLocalizations l10n) =>
      id == advancePaymentDefault.id
          ? l10n.dealsScamBannerTitle
          : (l10n.localeName.startsWith('ml') ? titleMl : titleEn);
  String bodyFor(AppLocalizations l10n) =>
      id == advancePaymentDefault.id
          ? l10n.dealsScamBannerBody
          : (l10n.localeName.startsWith('ml') ? bodyMl : bodyEn);

  static const ChatScamWarning advancePaymentDefault = ChatScamWarning(
    id: 'sys_warn_advance',
    level: ChatScamRiskLevel.high,
    titleEn: 'Stay safe — never pay in advance',
    titleMl: 'സുരക്ഷിതരായിരിക്കുക — മുൻകൂർ പണം നൽകരുത്',
    bodyEn:
        'Never send UPI advances, scan payment QRs to receive money, or share OTP codes.',
    bodyMl:
        'മുൻകൂർ UPI പണം അയയ്ക്കുകയോ, പണം ലഭിക്കാൻ QR സ്കാൻ ചെയ്യുകയോ, OTP പങ്കിടുകയോ ചെയ്യരുത്.',
    reasonCode: 'ADVANCE_PAYMENT_RISK',
  );
}

