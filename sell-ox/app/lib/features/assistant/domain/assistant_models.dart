/// Pure Dart domain models and SSE event reducer for the **In-App AI Assistant**
/// (`/assistant`, `P2-APP-06`, `packages/contracts/src/dto/ai.ts`).
///
/// Strictly free of `flutter/material.dart`, `Dio`, and `data/` imports.
library;

import 'dart:convert';

/// Role of a chat turn in the assistant transcript.
enum AssistantMessageRole { user, assistant }

/// Tool call lifecycle state emitted by SSE `tool_call` events.
enum AssistantToolCallStatus {
  started('STARTED'),
  succeeded('SUCCEEDED'),
  failed('FAILED');

  const AssistantToolCallStatus(this.wireValue);
  final String wireValue;

  static AssistantToolCallStatus fromWire(String? raw) {
    return switch (raw?.trim().toUpperCase()) {
      'SUCCEEDED' || 'OK' || 'DONE' => AssistantToolCallStatus.succeeded,
      'FAILED' || 'ERROR' => AssistantToolCallStatus.failed,
      _ => AssistantToolCallStatus.started,
    };
  }
}

/// Resolution status for an inline HITL confirmation card.
enum AssistantHitlCardStatus { pending, approved, rejected, failed }

/// Lightweight listing card rendered inside the assistant transcript.
class AssistantMiniListing {
  const AssistantMiniListing({
    required this.id,
    required this.title,
    required this.priceInr,
    this.listingType = 'SALE',
    this.locality,
    this.priceVerdict = 'UNKNOWN',
    this.deltaPct,
    this.thumbnailUrl,
    this.distanceMeters,
  });

  factory AssistantMiniListing.fromJson(Map<String, Object?> json) {
    final rawTitle = json['title'];
    final title = switch (rawTitle) {
      final String s => s,
      final Map<Object?, Object?> m =>
        (m['en'] ?? m['ml'] ?? 'Listing').toString(),
      _ => 'Listing',
    };

    final rawLocality = json['localityName'] ?? json['locality'];
    final locality = switch (rawLocality) {
      final String s when s.trim().isNotEmpty => s.trim(),
      final Map<Object?, Object?> m => (m['name'] ?? m['en'])?.toString(),
      _ => null,
    };

    final rawPrice = json['priceInr'] ?? json['price'] ?? 0;
    final priceInr = rawPrice is num
        ? rawPrice.toInt()
        : int.tryParse(rawPrice.toString()) ?? 0;

    final rawDelta = json['priceDeltaPct'] ?? json['deltaPct'];
    final deltaPct = rawDelta is num
        ? rawDelta.toDouble()
        : double.tryParse(rawDelta?.toString() ?? '');

    final rawDistance = json['distanceMeters'] ?? json['distanceM'];
    final distanceMeters = rawDistance is num
        ? rawDistance.toDouble()
        : double.tryParse(rawDistance?.toString() ?? '');

    final rawThumb = json['thumbnailUrl'] ?? json['coverUrl'] ?? json['imageUrl'];
    final media = json['media'];
    String? thumb = rawThumb?.toString();
    if ((thumb == null || thumb.isEmpty) && media is List<Object?> && media.isNotEmpty) {
      final first = media.first;
      if (first is Map<Object?, Object?>) {
        thumb = (first['thumbnailUrl'] ?? first['url'])?.toString();
      }
    }

    return AssistantMiniListing(
      id: (json['id']?.toString() ?? '').trim(),
      title: title,
      priceInr: priceInr,
      listingType: (json['listingType']?.toString() ?? 'SALE').toUpperCase(),
      locality: locality,
      priceVerdict: (json['priceVerdict']?.toString() ?? 'UNKNOWN').toUpperCase(),
      deltaPct: deltaPct,
      thumbnailUrl: (thumb != null && thumb.trim().isNotEmpty) ? thumb.trim() : null,
      distanceMeters: distanceMeters,
    );
  }

  final String id;
  final String title;
  final int priceInr;
  final String listingType;
  final String? locality;
  final String priceVerdict;
  final double? deltaPct;
  final String? thumbnailUrl;
  final double? distanceMeters;
}

/// Tool call badge tracked inside an assistant message bubble.
class AssistantToolCall {
  const AssistantToolCall({
    required this.callId,
    required this.tool,
    required this.status,
    this.summary,
  });

  final String callId;
  final String tool;
  final AssistantToolCallStatus status;
  final String? summary;

  AssistantToolCall copyWith({
    AssistantToolCallStatus? status,
    String? summary,
  }) {
    return AssistantToolCall(
      callId: callId,
      tool: tool,
      status: status ?? this.status,
      summary: summary ?? this.summary,
    );
  }
}

/// Inline HITL confirmation card emitted by `hitl_confirm` SSE events.
///
/// Commonly used for `send_offer` and `ask_seller_question`.
class AssistantHitlConfirm {
  const AssistantHitlConfirm({
    required this.agentActionId,
    required this.kind,
    required this.summary,
    required this.payloadDigest,
    required this.expiresAt,
    this.status = AssistantHitlCardStatus.pending,
    this.errorMessage,
  });

  factory AssistantHitlConfirm.fromJson(Map<String, Object?> json) {
    final expiresRaw = json['expiresAt']?.toString();
    final expiresAt = (expiresRaw != null && expiresRaw.isNotEmpty)
        ? DateTime.tryParse(expiresRaw)?.toUtc() ??
            DateTime.now().toUtc().add(const Duration(hours: 24))
        : DateTime.now().toUtc().add(const Duration(hours: 24));

    return AssistantHitlConfirm(
      agentActionId: (json['agentActionId'] ?? json['id'] ?? '').toString().trim(),
      kind: (json['kind']?.toString() ?? 'send_offer').trim(),
      summary: (json['summary']?.toString() ?? '').trim(),
      payloadDigest: (json['payloadDigest']?.toString() ?? '').trim(),
      expiresAt: expiresAt,
    );
  }

  final String agentActionId;
  final String kind;
  final String summary;
  final String payloadDigest;
  final DateTime expiresAt;
  final AssistantHitlCardStatus status;
  final String? errorMessage;

  String get shortDigest => payloadDigest.length <= 12
      ? payloadDigest
      : '${payloadDigest.substring(0, 8)}...${payloadDigest.substring(payloadDigest.length - 4)}';

  AssistantHitlConfirm copyWith({
    AssistantHitlCardStatus? status,
    Object? errorMessage = _sentinel,
  }) {
    return AssistantHitlConfirm(
      agentActionId: agentActionId,
      kind: kind,
      summary: summary,
      payloadDigest: payloadDigest,
      expiresAt: expiresAt,
      status: status ?? this.status,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
    );
  }
}

/// Discriminated union of canonical `POST /v1/ai/chat` SSE events
/// (`packages/contracts/src/dto/ai.ts`).
sealed class AssistantSseEvent {
  const AssistantSseEvent();

  /// Parses an SSE event payload using either an explicit [eventName] or an
  /// embedded `event` discriminator field inside [rawJson].
  static AssistantSseEvent? tryParse({
    String? eventName,
    required Map<String, Object?> rawJson,
  }) {
    final name = (eventName ?? rawJson['event'])?.toString().trim();
    if (name == null || name.isEmpty) return null;

    final data = rawJson['data'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(rawJson['data']! as Map<Object?, Object?>)
        : rawJson;

    switch (name) {
      case 'text_delta':
        final delta = data['delta']?.toString() ?? '';
        final seqRaw = data['sequence'];
        final seq = seqRaw is num ? seqRaw.toInt() : null;
        return AssistantTextDeltaEvent(delta: delta, sequence: seq);

      case 'tool_call':
        final callId = (data['callId'] ?? data['id'] ?? '').toString().trim();
        final tool = (data['tool'] ?? 'tool').toString().trim();
        final status = AssistantToolCallStatus.fromWire(data['status']?.toString());
        final summary = data['summary']?.toString();
        return AssistantToolCallEvent(
          callId: callId.isEmpty ? tool : callId,
          tool: tool,
          status: status,
          summary: summary,
        );

      case 'listing_cards':
        final rawListings = data['listings'];
        final listings = rawListings is List<Object?>
            ? rawListings
                .whereType<Map<Object?, Object?>>()
                .map((m) => AssistantMiniListing.fromJson(Map<String, Object?>.from(m)))
                .toList(growable: false)
            : const <AssistantMiniListing>[];
        return AssistantListingCardsEvent(
          listings: listings,
          querySummary: data['querySummary']?.toString(),
        );

      case 'hitl_confirm':
        return AssistantHitlConfirmEvent(
          confirm: AssistantHitlConfirm.fromJson(data),
        );

      case 'done':
        return AssistantDoneEvent(
          sessionId: data['sessionId']?.toString() ?? '',
          requestId: data['requestId']?.toString() ?? '',
          finishReason: data['finishReason']?.toString() ?? 'stop',
        );

      case 'error':
        return AssistantErrorEvent(
          code: data['code']?.toString() ?? 'INTERNAL_ERROR',
          message: data['message']?.toString() ?? 'Assistant request failed.',
          retryable: data['retryable'] == true,
        );

      default:
        return null;
    }
  }

  /// Parses a single raw SSE frame (`event: ...\ndata: {...}`) into an event.
  static AssistantSseEvent? parseFrame(String rawFrame) {
    String? eventName;
    final dataLines = <String>[];

    for (final rawLine in rawFrame.split('\n')) {
      final line = rawLine.trim();
      if (line.isEmpty || line.startsWith(':')) continue;
      if (line.startsWith('event:')) {
        eventName = line.substring(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.add(line.substring(5).trim());
      }
    }

    if (dataLines.isEmpty) return null;
    final payload = dataLines.join('\n');
    if (payload == '[DONE]') {
      return const AssistantDoneEvent(
        sessionId: '',
        requestId: '',
        finishReason: 'stop',
      );
    }

    try {
      final decoded = jsonDecode(payload);
      if (decoded is Map<Object?, Object?>) {
        return tryParse(
          eventName: eventName,
          rawJson: Map<String, Object?>.from(decoded),
        );
      }
    } on FormatException {
      return null;
    }
    return null;
  }
}

final class AssistantTextDeltaEvent extends AssistantSseEvent {
  const AssistantTextDeltaEvent({required this.delta, this.sequence});
  final String delta;
  final int? sequence;
}

final class AssistantToolCallEvent extends AssistantSseEvent {
  const AssistantToolCallEvent({
    required this.callId,
    required this.tool,
    required this.status,
    this.summary,
  });
  final String callId;
  final String tool;
  final AssistantToolCallStatus status;
  final String? summary;
}

final class AssistantListingCardsEvent extends AssistantSseEvent {
  const AssistantListingCardsEvent({
    required this.listings,
    this.querySummary,
  });
  final List<AssistantMiniListing> listings;
  final String? querySummary;
}

final class AssistantHitlConfirmEvent extends AssistantSseEvent {
  const AssistantHitlConfirmEvent({required this.confirm});
  final AssistantHitlConfirm confirm;
}

final class AssistantDoneEvent extends AssistantSseEvent {
  const AssistantDoneEvent({
    required this.sessionId,
    required this.requestId,
    required this.finishReason,
  });
  final String sessionId;
  final String requestId;
  final String finishReason;
}

final class AssistantErrorEvent extends AssistantSseEvent {
  const AssistantErrorEvent({
    required this.code,
    required this.message,
    this.retryable = false,
  });
  final String code;
  final String message;
  final bool retryable;
}

/// A single turn in the chat transcript.
class AssistantMessage {
  const AssistantMessage({
    required this.id,
    required this.role,
    required this.text,
    required this.createdAt,
    this.toolCalls = const <AssistantToolCall>[],
    this.listings = const <AssistantMiniListing>[],
    this.hitlConfirms = const <AssistantHitlConfirm>[],
    this.isStreaming = false,
    this.errorMessage,
  });

  final String id;
  final AssistantMessageRole role;
  final String text;
  final DateTime createdAt;
  final List<AssistantToolCall> toolCalls;
  final List<AssistantMiniListing> listings;
  final List<AssistantHitlConfirm> hitlConfirms;
  final bool isStreaming;
  final String? errorMessage;

  AssistantMessage copyWith({
    String? text,
    List<AssistantToolCall>? toolCalls,
    List<AssistantMiniListing>? listings,
    List<AssistantHitlConfirm>? hitlConfirms,
    bool? isStreaming,
    Object? errorMessage = _sentinel,
  }) {
    return AssistantMessage(
      id: id,
      role: role,
      text: text ?? this.text,
      createdAt: createdAt,
      toolCalls: toolCalls ?? this.toolCalls,
      listings: listings ?? this.listings,
      hitlConfirms: hitlConfirms ?? this.hitlConfirms,
      isStreaming: isStreaming ?? this.isStreaming,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
    );
  }
}

/// Serializable history entry sent in `POST /v1/ai/chat`.
class AssistantHistoryEntry {
  const AssistantHistoryEntry({required this.role, required this.content});

  final String role;
  final String content;

  Map<String, Object?> toJson() => <String, Object?>{
        'role': role,
        'content': content,
      };
}

/// Immutable state for the In-App AI Assistant screen.
class AssistantState {
  const AssistantState({
    this.sessionId,
    this.modeKey = 'all',
    this.localeCode = 'en',
    this.localityLabel,
    this.latitude,
    this.longitude,
    this.scopedListingId,
    this.scopedListingTitle,
    this.messages = const <AssistantMessage>[],
    this.isStreaming = false,
    this.errorMessage,
    this.errorRetryable = false,
    this.pendingNavigationRoute,
  });

  final String? sessionId;
  final String modeKey;
  final String localeCode;
  final String? localityLabel;
  final double? latitude;
  final double? longitude;
  final String? scopedListingId;
  final String? scopedListingTitle;
  final List<AssistantMessage> messages;
  final bool isStreaming;
  final String? errorMessage;
  final bool errorRetryable;
  final String? pendingNavigationRoute;

  bool get hasListingScope =>
      scopedListingId != null && scopedListingId!.trim().isNotEmpty;

  AssistantState copyWith({
    Object? sessionId = _sentinel,
    String? modeKey,
    String? localeCode,
    Object? localityLabel = _sentinel,
    Object? latitude = _sentinel,
    Object? longitude = _sentinel,
    Object? scopedListingId = _sentinel,
    Object? scopedListingTitle = _sentinel,
    List<AssistantMessage>? messages,
    bool? isStreaming,
    Object? errorMessage = _sentinel,
    bool? errorRetryable,
    Object? pendingNavigationRoute = _sentinel,
  }) {
    return AssistantState(
      sessionId: identical(sessionId, _sentinel)
          ? this.sessionId
          : sessionId as String?,
      modeKey: modeKey ?? this.modeKey,
      localeCode: localeCode ?? this.localeCode,
      localityLabel: identical(localityLabel, _sentinel)
          ? this.localityLabel
          : localityLabel as String?,
      latitude: identical(latitude, _sentinel)
          ? this.latitude
          : latitude as double?,
      longitude: identical(longitude, _sentinel)
          ? this.longitude
          : longitude as double?,
      scopedListingId: identical(scopedListingId, _sentinel)
          ? this.scopedListingId
          : scopedListingId as String?,
      scopedListingTitle: identical(scopedListingTitle, _sentinel)
          ? this.scopedListingTitle
          : scopedListingTitle as String?,
      messages: messages ?? this.messages,
      isStreaming: isStreaming ?? this.isStreaming,
      errorMessage: identical(errorMessage, _sentinel)
          ? this.errorMessage
          : errorMessage as String?,
      errorRetryable: errorRetryable ?? this.errorRetryable,
      pendingNavigationRoute: identical(pendingNavigationRoute, _sentinel)
          ? this.pendingNavigationRoute
          : pendingNavigationRoute as String?,
    );
  }
}

/// Pure reducer applying parsed [AssistantSseEvent]s to [AssistantState].
abstract final class AssistantStateReducer {
  static AssistantState applyEvent(
    AssistantState state,
    AssistantSseEvent event, {
    DateTime? now,
  }) {
    final timestamp = (now ?? DateTime.now()).toUtc();

    switch (event) {
      case AssistantTextDeltaEvent(:final delta):
        return _updateActiveAssistantMessage(
          state,
          timestamp,
          (msg) => msg.copyWith(
            text: '${msg.text}$delta',
            isStreaming: true,
          ),
        );

      case AssistantToolCallEvent(
          :final callId,
          :final tool,
          :final status,
          :final summary,
        ):
        return _updateActiveAssistantMessage(
          state,
          timestamp,
          (msg) {
            final updatedCalls = List<AssistantToolCall>.from(msg.toolCalls);
            final existingIdx =
                updatedCalls.indexWhere((c) => c.callId == callId);
            final next = AssistantToolCall(
              callId: callId,
              tool: tool,
              status: status,
              summary: summary,
            );
            if (existingIdx >= 0) {
              updatedCalls[existingIdx] = next;
            } else {
              updatedCalls.add(next);
            }
            return msg.copyWith(toolCalls: updatedCalls, isStreaming: true);
          },
        );

      case AssistantListingCardsEvent(:final listings):
        return _updateActiveAssistantMessage(
          state,
          timestamp,
          (msg) => msg.copyWith(
            listings: <AssistantMiniListing>[...msg.listings, ...listings],
            isStreaming: true,
          ),
        );

      case AssistantHitlConfirmEvent(:final confirm):
        return _updateActiveAssistantMessage(
          state,
          timestamp,
          (msg) => msg.copyWith(
            hitlConfirms: <AssistantHitlConfirm>[...msg.hitlConfirms, confirm],
            isStreaming: true,
          ),
        );

      case AssistantDoneEvent(:final sessionId):
        final nextState = _updateActiveAssistantMessage(
          state,
          timestamp,
          (msg) => msg.copyWith(isStreaming: false),
        );
        return nextState.copyWith(
          sessionId: sessionId.trim().isNotEmpty ? sessionId.trim() : state.sessionId,
          isStreaming: false,
        );

      case AssistantErrorEvent(:final message, :final retryable):
        final nextState = _updateActiveAssistantMessage(
          state,
          timestamp,
          (msg) => msg.copyWith(isStreaming: false, errorMessage: message),
        );
        return nextState.copyWith(
          isStreaming: false,
          errorMessage: message,
          errorRetryable: retryable,
        );
    }
  }

  static AssistantState updateHitlStatus(
    AssistantState state, {
    required String agentActionId,
    required AssistantHitlCardStatus status,
    String? errorMessage,
  }) {
    final updatedMessages = state.messages.map((msg) {
      if (msg.hitlConfirms.isEmpty) return msg;
      var changed = false;
      final nextConfirms = msg.hitlConfirms.map((c) {
        if (c.agentActionId != agentActionId) return c;
        changed = true;
        return c.copyWith(status: status, errorMessage: errorMessage);
      }).toList(growable: false);
      return changed ? msg.copyWith(hitlConfirms: nextConfirms) : msg;
    }).toList(growable: false);

    return state.copyWith(messages: updatedMessages);
  }

  static AssistantState _updateActiveAssistantMessage(
    AssistantState state,
    DateTime timestamp,
    AssistantMessage Function(AssistantMessage current) updater,
  ) {
    final nextMessages = List<AssistantMessage>.from(state.messages);
    if (nextMessages.isEmpty ||
        nextMessages.last.role != AssistantMessageRole.assistant) {
      final created = AssistantMessage(
        id: 'assistant_${timestamp.microsecondsSinceEpoch}',
        role: AssistantMessageRole.assistant,
        text: '',
        createdAt: timestamp,
        isStreaming: true,
      );
      nextMessages.add(updater(created));
    } else {
      nextMessages[nextMessages.length - 1] = updater(nextMessages.last);
    }
    return state.copyWith(messages: nextMessages, isStreaming: true);
  }
}

/// Starter and listing-scoped `"Ask AI"` prompt chip definitions.
class AssistantPromptChip {
  const AssistantPromptChip({
    required this.labelEn,
    required this.labelMl,
    required this.promptEn,
    required this.promptMl,
  });

  final String labelEn;
  final String labelMl;
  final String promptEn;
  final String promptMl;

  String label(bool isMl) => isMl ? labelMl : labelEn;
  String prompt(bool isMl) => isMl ? promptMl : promptEn;

  static const List<AssistantPromptChip> generalDefaults =
      <AssistantPromptChip>[
    AssistantPromptChip(
      labelEn: 'Fair deals nearby',
      labelMl: 'അടുത്തുള്ള മികച്ച ഡീലുകൾ',
      promptEn: 'Show me great-deal listings near me right now.',
      promptMl: 'എന്റെ അടുത്തുള്ള മികച്ച വിലയുള്ള ലിസ്റ്റിംഗുകൾ കാണിക്കുക.',
    ),
    AssistantPromptChip(
      labelEn: 'Compare top options',
      labelMl: 'മികച്ചവ താരതമ്യം ചെയ്യുക',
      promptEn: 'Compare the top 3 listings in this mode by price and value.',
      promptMl: 'ഈ വിഭാഗത്തിലെ മികച്ച 3 ലിസ്റ്റിംഗുകൾ വിലയും മൂല്യവും നോക്കി താരതമ്യം ചെയ്യുക.',
    ),
    AssistantPromptChip(
      labelEn: 'Draft an offer',
      labelMl: 'ഓഫർ തയ്യാറാക്കുക',
      promptEn: 'Help me prepare a fair offer for a listing I like.',
      promptMl: 'എനിക്ക് ഇഷ്ടപ്പെട്ട ലിസ്റ്റിംഗിന് ന്യായമായ ഓഫർ തയ്യാറാക്കാൻ സഹായിക്കുക.',
    ),
  ];

  static List<AssistantPromptChip> forListing(
    String? listingTitle, {
    String? modeKey,
  }) {
    final title = (listingTitle != null && listingTitle.trim().isNotEmpty)
        ? listingTitle.trim()
        : 'this listing';
    final mode = (modeKey ?? '').trim().toLowerCase();

    if (mode == 'real_estate') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn:
              'Is the price and per-cent rate fair for "$title" compared to nearby properties?',
          promptMl:
              '"$title" എന്നതിന്റെ വിലയും സെന്റ് നിരക്കും അടുത്തുള്ള വസ്തുക്കളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Legal & plot checklist',
          labelMl: 'രേഖകളും പ്ലോട്ടും പരിശോധിക്കൂ',
          promptEn:
              'Give me a practical buyer checklist (documents, road access, boundaries, utilities) before buying "$title".',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് പരിശോധിക്കേണ്ട രേഖകളും കാര്യങ്ങളും ലിസ്റ്റ് ചെയ്യുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Compare nearby',
          labelMl: 'അടുത്തുള്ളവ താരതമ്യം',
          promptEn: 'Find similar nearby real estate listings to compare with "$title".',
          promptMl: '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന പരസ്യങ്ങൾ കണ്ടെത്തുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'gadgets') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn: 'Is the price fair for "$title" compared to similar listings nearby?',
          promptMl: '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന പരസ്യങ്ങളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Device check list',
          labelMl: 'പരിശോധിക്കേണ്ട കാര്യങ്ങൾ',
          promptEn:
              'What physical, battery, warranty, and originality checks should I do before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് പരിശോധിക്കേണ്ട പ്രധാന കാര്യങ്ങൾ എന്തെല്ലാമാണ്?',
        ),
        AssistantPromptChip(
          labelEn: 'Compare similar',
          labelMl: 'സമാനമായവ താരതമ്യം',
          promptEn: 'Find similar nearby listings to compare with "$title".',
          promptMl: '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന പരസ്യങ്ങൾ കാണിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'motors') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn: 'Is the price fair for "$title" compared to nearby vehicles?',
          promptMl: '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന വാഹനങ്ങളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'RC & inspection list',
          labelMl: 'RC & പരിശോധന ലിസ്റ്റ്',
          promptEn:
              'What RC, insurance, service history, and test-drive checks should I do before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് RC, ഇൻഷുറൻസ്, വാഹന പരിശോധന എന്നിവയിൽ എന്തെല്ലാം ശ്രദ്ധിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Compare similar',
          labelMl: 'സമാനമായവ താരതമ്യം',
          promptEn: 'Find similar nearby vehicles to compare with "$title".',
          promptMl: '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന വാഹനങ്ങൾ കാണിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'appliances') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn:
              'Is the price fair for "$title" compared to nearby appliances?',
          promptMl:
              '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന ഉപകരണങ്ങളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Appliance check list',
          labelMl: 'പരിശോധിക്കേണ്ട കാര്യങ്ങൾ',
          promptEn:
              'What working demo, power/cooling, bill, and warranty checks should I do before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് പ്രവർത്തനം, ബിൽ, വാറന്റി എന്നിവയിൽ എന്തെല്ലാം പരിശോധിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Compare similar',
          labelMl: 'സമാനമായവ താരതമ്യം',
          promptEn:
              'Find similar nearby appliance listings to compare with "$title".',
          promptMl:
              '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന ഉപകരണങ്ങൾ കാണിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'furniture') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn:
              'Is the price fair for "$title" compared to nearby furniture?',
          promptMl:
              '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന ഫർണിച്ചറുകളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Wood & build check',
          labelMl: 'ഗുണമേന്മ പരിശോധന',
          promptEn:
              'What material, joint sturdiness, wear, and dimension/transport checks should I do before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് തടി/ബിൽഡ് ഗുണമേന്മ, അളവുകൾ, കൊണ്ടുപോകൽ എന്നിവയിൽ എന്തെല്ലാം ശ്രദ്ധിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Compare similar',
          labelMl: 'സമാനമായവ താരതമ്യം',
          promptEn:
              'Find similar nearby furniture listings to compare with "$title".',
          promptMl:
              '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന ഫർണിച്ചറുകൾ കാണിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'fashion') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn:
              'Is the price fair for "$title" compared to similar fashion items nearby?',
          promptMl:
              '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന ഫാഷൻ ഉൽപ്പന്നങ്ങളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Size & authenticity',
          labelMl: 'സൈസും ഗുണമേന്മയും',
          promptEn:
              'What size, fabric condition, originality/tags, and wear checks should I confirm before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് സൈസ്, തുണിയുടെ അവസ്ഥ, ഒറിജിനാലിറ്റി എന്നിവയിൽ എന്തെല്ലാം പരിശോധിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Ask seller',
          labelMl: 'വിൽപ്പനക്കാരനോട് ചോദിക്കുക',
          promptEn:
              'Draft a polite question to ask the seller about fit, condition, and usage of "$title".',
          promptMl:
              '"$title" എന്നതിന്റെ സൈസ്, അവസ്ഥ എന്നിവയെക്കുറിച്ച് വിൽപ്പനക്കാരനോട് ചോദിക്കാൻ മാന്യമായ ഒരു ചോദ്യം തയ്യാറാക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'hobbies') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn:
              'Is the price fair for "$title" compared to similar hobby listings nearby?',
          promptMl:
              '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന പരസ്യങ്ങളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Condition & parts',
          labelMl: 'അവസ്ഥയും ഭാഗങ്ങളും',
          promptEn:
              'What condition, completeness, accessories, and wear checks should I do before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് അവസ്ഥ, ഭാഗങ്ങൾ, ആക്‌സസറികൾ എന്നിവയിൽ എന്തെല്ലാം പരിശോധിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Compare similar',
          labelMl: 'സമാനമായവ താരതമ്യം',
          promptEn:
              'Find similar nearby hobby listings to compare with "$title".',
          promptMl:
              '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന പരസ്യങ്ങൾ കാണിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'pets') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Vaccination & health',
          labelMl: 'വാക്സിനേഷനും ആരോഗ്യവും',
          promptEn:
              'What vaccination records, age, diet, and vet history questions should I ask about "$title"?',
          promptMl:
              '"$title" എന്നതിനെക്കുറിച്ച് വാക്സിനേഷൻ, പ്രായം, ഭക്ഷണം, ആരോഗ്യ വിവരങ്ങൾ എന്നിവയിൽ എന്തെല്ലാം ചോദിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Care checklist',
          labelMl: 'പരിപാലന ലിസ്റ്റ്',
          promptEn:
              'Give me a practical care and readiness checklist before bringing home "$title".',
          promptMl:
              '"$title" വീട്ടിലേക്ക് കൊണ്ടുവരുന്നതിന് മുമ്പ് തയ്യാറാക്കേണ്ട കാര്യങ്ങൾ എന്തെല്ലാമാണ്?',
        ),
        AssistantPromptChip(
          labelEn: 'Ask owner',
          labelMl: 'ഉടമയോട് ചോദിക്കുക',
          promptEn:
              'Draft a polite message to ask the owner about temperament, care routine, and meeting "$title".',
          promptMl:
              '"$title" എന്നതിന്റെ സ്വഭാവം, പരിപാലനം എന്നിവയെക്കുറിച്ച് ഉടമയോട് ചോദിക്കാൻ മാന്യമായ ഒരു സന്ദേശം തയ്യാറാക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Plan a safe meet',
          labelMl: 'സുരക്ഷിത കൂടിക്കാഴ്ച',
          promptEn:
              'Help me plan a safe in-person meet to see "$title" and verify all details.',
          promptMl:
              '"$title" നേരിട്ട് കണ്ട് വിവരങ്ങൾ ഉറപ്പുവരുത്താൻ സുരക്ഷിതമായ ഒരു കൂടിക്കാഴ്ച പ്ലാൻ ചെയ്യാൻ സഹായിക്കുക.',
        ),
      ];
    }

    if (mode == 'commercial') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Fair price?',
          labelMl: 'ന്യായമായ വിലയാണോ?',
          promptEn:
              'Is the price fair for "$title" compared to similar commercial equipment nearby?',
          promptMl:
              '"$title" എന്നതിന്റെ വില അടുത്തുള്ള സമാന കൊമേഴ്‌സ്യൽ ഉപകരണങ്ങളെ അപേക്ഷിച്ച് ന്യായമാണോ?',
        ),
        AssistantPromptChip(
          labelEn: 'Specs & bill check',
          labelMl: 'സ്പെക്സ് & ബിൽ പരിശോധന',
          promptEn:
              'What GST invoice, usage hours, power requirement, and maintenance checks should I do before buying "$title"?',
          promptMl:
              '"$title" വാങ്ങുന്നതിന് മുമ്പ് ജിഎസ്ടി ബിൽ, ഉപയോഗ സമയം, മെയിന്റനൻസ് എന്നിവയിൽ എന്തെല്ലാം പരിശോധിക്കണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Compare similar',
          labelMl: 'സമാനമായവ താരതമ്യം',
          promptEn:
              'Find similar nearby commercial equipment listings to compare with "$title".',
          promptMl:
              '"$title" എന്നതുമായി താരതമ്യം ചെയ്യാൻ അടുത്തുള്ള സമാന കൊമേഴ്‌സ്യൽ ഉപകരണങ്ങൾ കാണിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Suggest an offer',
          labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
          promptEn:
              'Suggest a reasonable offer price and prepare send_offer for "$title".',
          promptMl:
              '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
        ),
      ];
    }

    if (mode == 'free') {
      return <AssistantPromptChip>[
        AssistantPromptChip(
          labelEn: 'Still available?',
          labelMl: 'ഇപ്പോഴും ലഭ്യമാണോ?',
          promptEn:
              'Draft a polite message to ask if "$title" is still available for free pickup.',
          promptMl:
              '"$title" സൗജന്യ പിക്കപ്പിനായി ഇപ്പോഴും ലഭ്യമാണോ എന്ന് ചോദിക്കാൻ മാന്യമായ ഒരു സന്ദേശം തയ്യാറാക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Pickup timing',
          labelMl: 'പിക്കപ്പ് സമയം',
          promptEn:
              'Help me ask the giver about convenient pickup timings and transport needed for "$title".',
          promptMl:
              '"$title" എടുക്കാൻ സൗകര്യപ്രദമായ സമയവും കൊണ്ടുപോകാനുള്ള കാര്യങ്ങളും ചോദിക്കാൻ സഹായിക്കുക.',
        ),
        AssistantPromptChip(
          labelEn: 'Condition check',
          labelMl: 'അവസ്ഥ പരിശോധന',
          promptEn:
              'What quick condition or usability details should I confirm before picking up "$title"?',
          promptMl:
              '"$title" പിക്കപ്പ് ചെയ്യുന്നതിന് മുമ്പ് അതിന്റെ അവസ്ഥയെക്കുറിച്ച് എന്തെല്ലാം ചോദിച്ചറിയണം?',
        ),
        AssistantPromptChip(
          labelEn: 'Exact area',
          labelMl: 'കൃത്യമായ സ്ഥലം',
          promptEn:
              'Draft a short message asking for the pickup landmark or a safe public meeting spot for "$title".',
          promptMl:
              '"$title" വാങ്ങാനുള്ള ലാൻഡ്മാർക്ക് അല്ലെങ്കിൽ സുരക്ഷിതമായ പൊതു സ്ഥലം ചോദിക്കാൻ ഒരു സന്ദേശം തയ്യാറാക്കുക.',
        ),
      ];
    }

    return <AssistantPromptChip>[
      AssistantPromptChip(
        labelEn: 'Fair price?',
        labelMl: 'ന്യായമായ വിലയാണോ?',
        promptEn: 'Is the price fair for "$title" compared to nearby peers?',
        promptMl: '"$title" എന്ന ലിസ്റ്റിംഗിന്റെ വില അടുത്തുള്ള സമാന വിപണി നിരക്കിനെ അപേക്ഷിച്ച് ന്യായമാണോ?',
      ),
      AssistantPromptChip(
        labelEn: 'What to check?',
        labelMl: 'എന്തൊക്കെ ശ്രദ്ധിക്കണം?',
        promptEn: 'What key things should I inspect before buying "$title"?',
        promptMl: '"$title" വാങ്ങുന്നതിന് മുമ്പ് എന്തെല്ലാം പരിശോധിക്കണം?',
      ),
      AssistantPromptChip(
        labelEn: 'Ask seller',
        labelMl: 'വിൽപ്പനക്കാരനോട് ചോദിക്കുക',
        promptEn: 'Draft a polite question to ask the seller about "$title".',
        promptMl: '"$title" കുറിച്ച് വിൽപ്പനക്കാരനോട് ചോദിക്കാൻ മാന്യമായ ഒരു ചോദ്യം തയ്യാറാക്കുക.',
      ),
      AssistantPromptChip(
        labelEn: 'Suggest an offer',
        labelMl: 'ഓഫർ നിർദ്ദേശിക്കുക',
        promptEn: 'Suggest a reasonable offer price and prepare send_offer for "$title".',
        promptMl: '"$title" എന്നതിന് ന്യായമായ ഒരു ഓഫർ തുക നിർദ്ദേശിച്ച് send_offer തയ്യാറാക്കുക.',
      ),
    ];
  }
}

const Object _sentinel = Object();
