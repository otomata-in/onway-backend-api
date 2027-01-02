import 'package:flutter/foundation.dart';
import 'package:sellox/core/api/generated/enums.dart';

/// Role filter chips on `/deals` (`09 §2.3`).
enum DealsRoleFilter {
  all('all'),
  buyer('buyer'),
  seller('seller');

  const DealsRoleFilter(this.wireValue);
  final String wireValue;

  static DealsRoleFilter fromQuery(String? raw) {
    switch (raw?.trim().toLowerCase()) {
      case 'buyer':
      case 'buying':
        return DealsRoleFilter.buyer;
      case 'seller':
      case 'selling':
        return DealsRoleFilter.seller;
      default:
        return DealsRoleFilter.all;
    }
  }
}

/// Open / Archived inbox filter (`09 §2.3`).
enum DealsInboxStatusFilter {
  open('OPEN'),
  archived('ARCHIVED');

  const DealsInboxStatusFilter(this.wireValue);
  final String wireValue;
}

/// Delivery state for outbound optimistic messages (`09 §3.4`).
enum MessageDeliveryStatus {
  sending,
  sent,
  read,
  failed,
}

/// Counterparty summary inside a conversation (zero phone/email PII).
@immutable
class DealCounterparty {
  const DealCounterparty({
    required this.id,
    required this.displayName,
    this.avatarUrl,
    this.phoneVerified = false,
    this.govtIdVerified = false,
    this.isDealerVerified = false,
    this.lastActiveAt,
  });

  final String id;
  final String displayName;
  final String? avatarUrl;
  final bool phoneVerified;
  final bool govtIdVerified;
  final bool isDealerVerified;
  final DateTime? lastActiveAt;

  factory DealCounterparty.fromJson(Map<String, Object?> json) {
    final activeRaw = json['lastActiveAt']?.toString();
    final rawVerifs = json['verifications'];
    final verifications = <String>[
      if (rawVerifs is List<Object?>)
        for (final v in rawVerifs)
          if (v != null && v.toString().trim().isNotEmpty)
            v.toString().trim().toUpperCase(),
    ];
    return DealCounterparty(
      id: (json['id'] ?? '').toString(),
      displayName: (json['displayName'] ?? 'Sell-Ox User').toString(),
      avatarUrl: json['avatarUrl']?.toString(),
      phoneVerified:
          json['phoneVerified'] == true || verifications.contains('PHONE'),
      govtIdVerified:
          json['govtIdVerified'] == true || verifications.contains('GOVT_ID'),
      isDealerVerified: json['isDealerVerified'] == true ||
          verifications.contains('DEALER_GST'),
      lastActiveAt:
          activeRaw != null ? DateTime.tryParse(activeRaw)?.toUtc() : null,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'id': id,
        'displayName': displayName,
        if (avatarUrl != null) 'avatarUrl': avatarUrl,
        'phoneVerified': phoneVerified,
        'govtIdVerified': govtIdVerified,
        'isDealerVerified': isDealerVerified,
        if (lastActiveAt != null)
          'lastActiveAt': lastActiveAt!.toUtc().toIso8601String(),
      };
}

/// First available URL among [preferred] in an API media object's `variants`.
String? _mediaVariantUrl(Object? media, List<String> preferred) {
  final variants = media is Map<Object?, Object?> ? media['variants'] : null;
  if (variants is! Map<Object?, Object?>) return null;
  for (final key in preferred) {
    final url = variants[key]?.toString().trim() ?? '';
    if (url.isNotEmpty) return url;
  }
  return null;
}

/// Embedded listing context shown inside inbox tiles and chat header.
@immutable
class DealListingSummary {
  const DealListingSummary({
    required this.id,
    required this.title,
    required this.priceInr,
    this.publicCode,
    this.listingType = ListingType.sale,
    this.status = ListingStatus.active,
    this.modeKey = 'all',
    this.thumbUrl,
    this.locality,
  });

  final String id;
  final String? publicCode;
  final String title;
  final int priceInr;
  final ListingType listingType;
  final ListingStatus status;
  final String modeKey;
  final String? thumbUrl;
  final String? locality;

  DealListingSummary copyWith({ListingStatus? status}) {
    return DealListingSummary(
      id: id,
      publicCode: publicCode,
      title: title,
      priceInr: priceInr,
      listingType: listingType,
      status: status ?? this.status,
      modeKey: modeKey,
      thumbUrl: thumbUrl,
      locality: locality,
    );
  }

  /// Reads the API shape (nested `price` and `thumbnail`) and the flat shape
  /// written by [toJson].
  factory DealListingSummary.fromJson(Map<String, Object?> json) {
    final rawPrice = json['price'];
    final price =
        rawPrice is Map<Object?, Object?> ? rawPrice : const <Object?, Object?>{};
    final lt = ListingType.fromJson(price['listingType'] ?? json['listingType']);
    final st = ListingStatus.fromJson(json['status']);
    return DealListingSummary(
      id: (json['id'] ?? '').toString(),
      publicCode: json['publicCode']?.toString(),
      title: (json['title'] ?? '').toString(),
      priceInr: ((price['amountInr'] ?? json['priceInr']) as num?)?.toInt() ?? 0,
      listingType: lt.isUnknown ? ListingType.sale : lt,
      status: st.isUnknown ? ListingStatus.active : st,
      modeKey: (json['modeKey'] ?? 'all').toString(),
      thumbUrl: _mediaVariantUrl(
            json['thumbnail'],
            const <String>['thumb320', 'card720', 'full1440'],
          ) ??
          (json['thumbUrl'] ?? json['coverUrl'])?.toString(),
      locality: json['locality']?.toString(),
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'id': id,
        if (publicCode != null) 'publicCode': publicCode,
        'title': title,
        'priceInr': priceInr,
        'listingType': listingType.wireValue,
        'status': status.wireValue,
        'modeKey': modeKey,
        if (thumbUrl != null) 'thumbUrl': thumbUrl,
        if (locality != null) 'locality': locality,
      };
}

/// One message bubble inside `/deals/:conversationId`.
@immutable
class ChatMessage {
  const ChatMessage({
    required this.id,
    required this.conversationId,
    required this.senderId,
    required this.type,
    required this.createdAt,
    this.body,
    this.mediaId,
    this.mediaUrl,
    this.clientTempId,
    this.idempotencyKey,
    this.deliveryStatus = MessageDeliveryStatus.sent,
    this.readAt,
    this.riskWarnings = const <String>[],
  });

  final String id;
  final String conversationId;
  final String senderId;
  final MessageType type;
  final String? body;
  final String? mediaId;
  final String? mediaUrl;
  final String? clientTempId;
  final String? idempotencyKey;
  final MessageDeliveryStatus deliveryStatus;
  final DateTime createdAt;
  final DateTime? readAt;
  final List<String> riskWarnings;

  bool get isOptimistic => deliveryStatus == MessageDeliveryStatus.sending;
  bool get isFailed => deliveryStatus == MessageDeliveryStatus.failed;
  bool get isRead =>
      deliveryStatus == MessageDeliveryStatus.read || readAt != null;

  ChatMessage copyWith({
    String? id,
    String? mediaId,
    String? mediaUrl,
    MessageDeliveryStatus? deliveryStatus,
    DateTime? readAt,
    List<String>? riskWarnings,
  }) {
    return ChatMessage(
      id: id ?? this.id,
      conversationId: conversationId,
      senderId: senderId,
      type: type,
      body: body,
      mediaId: mediaId ?? this.mediaId,
      mediaUrl: mediaUrl ?? this.mediaUrl,
      clientTempId: clientTempId,
      idempotencyKey: idempotencyKey,
      deliveryStatus: deliveryStatus ?? this.deliveryStatus,
      createdAt: createdAt,
      readAt: readAt ?? this.readAt,
      riskWarnings: riskWarnings ?? this.riskWarnings,
    );
  }

  factory ChatMessage.fromJson(Map<String, Object?> json) {
    final typeParsed = MessageType.fromJson(json['type']);
    final createdRaw = json['createdAt']?.toString();
    final readRaw = json['readAt']?.toString();
    final rawWarnings = json['riskWarnings'];
    final warnings = rawWarnings is List<Object?>
        ? rawWarnings
            .map(
              (e) => (e is Map<Object?, Object?> ? e['signal'] : e)
                      ?.toString()
                      .trim() ??
                  '',
            )
            .where((signal) => signal.isNotEmpty)
            .toList(growable: false)
        : const <String>[];

    return ChatMessage(
      id: (json['id'] ?? json['clientTempId'] ?? '').toString(),
      conversationId: (json['conversationId'] ?? '').toString(),
      senderId: (json['senderId'] ?? '').toString(),
      type: typeParsed.isUnknown ? MessageType.text : typeParsed,
      body: json['body']?.toString(),
      mediaId: json['mediaId']?.toString(),
      mediaUrl: _mediaVariantUrl(
            json['media'],
            const <String>['card720', 'full1440', 'thumb320'],
          ) ??
          (json['mediaUrl'] ?? json['imageUrl'])?.toString(),
      clientTempId: json['clientTempId']?.toString(),
      deliveryStatus:
          readRaw != null ? MessageDeliveryStatus.read : MessageDeliveryStatus.sent,
      createdAt: (createdRaw != null ? DateTime.tryParse(createdRaw) : null)
              ?.toUtc() ??
          DateTime.now().toUtc(),
      readAt: readRaw != null ? DateTime.tryParse(readRaw)?.toUtc() : null,
      riskWarnings: warnings,
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'id': id,
        'conversationId': conversationId,
        'senderId': senderId,
        'type': type.wireValue,
        if (body != null) 'body': body,
        if (mediaId != null) 'mediaId': mediaId,
        if (mediaUrl != null) 'mediaUrl': mediaUrl,
        if (clientTempId != null) 'clientTempId': clientTempId,
        'createdAt': createdAt.toUtc().toIso8601String(),
        if (readAt != null) 'readAt': readAt!.toUtc().toIso8601String(),
        if (riskWarnings.isNotEmpty) 'riskWarnings': riskWarnings,
      };
}

/// Summary row shown in `/deals` inbox (`09 §2.3`).
@immutable
class ConversationSummary {
  const ConversationSummary({
    required this.id,
    required this.listing,
    required this.counterparty,
    required this.buyerId,
    required this.sellerId,
    this.status = ConversationStatus.open,
    this.dealStage = DealStage.enquiry,
    this.lastMessagePreview,
    this.lastMessageAt,
    this.unreadCount = 0,
    this.isBlockedByMe = false,
    this.activeOfferAmountInr,
  });

  final String id;
  final DealListingSummary listing;
  final DealCounterparty counterparty;
  final String buyerId;
  final String sellerId;
  final ConversationStatus status;
  final DealStage dealStage;
  final String? lastMessagePreview;
  final DateTime? lastMessageAt;
  final int unreadCount;
  final bool isBlockedByMe;
  final int? activeOfferAmountInr;

  ConversationSummary copyWith({
    DealListingSummary? listing,
    ConversationStatus? status,
    DealStage? dealStage,
    String? lastMessagePreview,
    DateTime? lastMessageAt,
    int? unreadCount,
    bool? isBlockedByMe,
    int? activeOfferAmountInr,
  }) {
    return ConversationSummary(
      id: id,
      listing: listing ?? this.listing,
      counterparty: counterparty,
      buyerId: buyerId,
      sellerId: sellerId,
      status: status ?? this.status,
      dealStage: dealStage ?? this.dealStage,
      lastMessagePreview: lastMessagePreview ?? this.lastMessagePreview,
      lastMessageAt: lastMessageAt ?? this.lastMessageAt,
      unreadCount: unreadCount ?? this.unreadCount,
      isBlockedByMe: isBlockedByMe ?? this.isBlockedByMe,
      activeOfferAmountInr: activeOfferAmountInr ?? this.activeOfferAmountInr,
    );
  }

  factory ConversationSummary.fromJson(Map<String, Object?> json) {
    final rawListing = json['listing'];
    // The API sends `counterpart`; [toJson] writes `counterparty`.
    final rawCounterparty =
        json['counterpart'] ?? json['counterparty'] ?? json['otherUser'];
    final rawOffer = json['activeOffer'];
    final lastAtRaw = (json['lastMessageAt'] ?? json['updatedAt'])?.toString();
    final st = ConversationStatus.fromJson(json['status']);
    final stage = DealStage.fromJson(json['dealStage']);
    final rawLastMsg = json['lastMessage'];
    String? preview = json['lastMessagePreview']?.toString();
    if (preview == null && rawLastMsg is Map<Object?, Object?>) {
      final type = rawLastMsg['type']?.toString();
      preview = rawLastMsg['body']?.toString() ??
          (type == 'IMAGE' ? 'Photo' : null);
    }

    return ConversationSummary(
      id: (json['id'] ?? '').toString(),
      listing: rawListing is Map<Object?, Object?>
          ? DealListingSummary.fromJson(Map<String, Object?>.from(rawListing))
          : const DealListingSummary(id: '', title: 'Listing', priceInr: 0),
      counterparty: rawCounterparty is Map<Object?, Object?>
          ? DealCounterparty.fromJson(Map<String, Object?>.from(rawCounterparty))
          : const DealCounterparty(id: '', displayName: 'User'),
      buyerId: (json['buyerId'] ?? '').toString(),
      sellerId: (json['sellerId'] ?? '').toString(),
      status: st.isUnknown ? ConversationStatus.open : st,
      dealStage: stage.isUnknown ? DealStage.enquiry : stage,
      lastMessagePreview: preview,
      lastMessageAt:
          lastAtRaw != null ? DateTime.tryParse(lastAtRaw)?.toUtc() : null,
      unreadCount: (json['unreadCount'] as num?)?.toInt() ?? 0,
      isBlockedByMe: json['isBlockedByMe'] == true,
      activeOfferAmountInr: ((rawOffer is Map<Object?, Object?>
              ? rawOffer['amountInr']
              : json['activeOfferAmountInr']) as num?)
          ?.toInt(),
    );
  }

  Map<String, Object?> toJson() => <String, Object?>{
        'id': id,
        'listing': listing.toJson(),
        'counterparty': counterparty.toJson(),
        'buyerId': buyerId,
        'sellerId': sellerId,
        'status': status.wireValue,
        'dealStage': dealStage.wireValue,
        if (lastMessagePreview != null) 'lastMessagePreview': lastMessagePreview,
        if (lastMessageAt != null)
          'lastMessageAt': lastMessageAt!.toUtc().toIso8601String(),
        'unreadCount': unreadCount,
        'isBlockedByMe': isBlockedByMe,
        if (activeOfferAmountInr != null)
          'activeOfferAmountInr': activeOfferAmountInr,
      };
}

/// Cursor-paginated page of conversations.
@immutable
class ConversationsPage {
  const ConversationsPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<ConversationSummary> items;
  final String? nextCursor;
  final bool hasMore;
}

/// Cursor-paginated page of chat messages.
@immutable
class MessagesPage {
  const MessagesPage({
    required this.items,
    this.nextCursor,
    this.hasMore = false,
  });

  final List<ChatMessage> items;
  final String? nextCursor;
  final bool hasMore;
}

/// Unread & pending counters synced with `/v1/notifications/unread-count`.
@immutable
class DealsUnreadSummary {
  const DealsUnreadSummary({
    this.unreadMessages = 0,
    this.pendingAgentActions = 0,
    this.unreadNotifications = 0,
  });

  final int unreadMessages;
  final int pendingAgentActions;
  final int unreadNotifications;

  DealsUnreadSummary copyWith({
    int? unreadMessages,
    int? pendingAgentActions,
    int? unreadNotifications,
  }) {
    return DealsUnreadSummary(
      unreadMessages: unreadMessages ?? this.unreadMessages,
      pendingAgentActions: pendingAgentActions ?? this.pendingAgentActions,
      unreadNotifications: unreadNotifications ?? this.unreadNotifications,
    );
  }

  factory DealsUnreadSummary.fromJson(Map<String, Object?> json) {
    final data = json['data'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(json['data']! as Map<Object?, Object?>)
        : json;
    return DealsUnreadSummary(
      unreadMessages: (data['unreadMessages'] as num?)?.toInt() ?? 0,
      pendingAgentActions: (data['pendingAgentActions'] as num?)?.toInt() ?? 0,
      unreadNotifications: (data['unreadNotifications'] as num?)?.toInt() ??
          (data['unreadCount'] as num?)?.toInt() ??
          0,
    );
  }
}

