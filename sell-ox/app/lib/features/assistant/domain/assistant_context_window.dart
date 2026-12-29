/// Pure Dart 3-tier context window manager, deterministic compactor, and tool
/// payload truncator for the on-device Sell-Ox AI Assistant.
///
/// Strictly free of Flutter UI (`material.dart` / `widgets.dart`) and network
/// imports.
library;

import 'dart:convert';

import 'package:sellox/core/ai/byo_ai_models.dart';

/// Estimates token count for [text].
///
/// Counts ASCII characters at ~4 chars/token and non-ASCII characters
/// (Malayalam/Indic/Unicode) at ~2 chars/token.
int estimateTokens(String text) {
  if (text.isEmpty) return 0;
  var asciiChars = 0;
  var nonAsciiChars = 0;
  for (final unit in text.codeUnits) {
    if (unit <= 0x7F) {
      asciiChars++;
    } else {
      nonAsciiChars++;
    }
  }
  return (asciiChars / 4).ceil() + (nonAsciiChars / 2).ceil();
}

/// Returns the input token budget reserved for conversation context per
/// BYO-AI provider.
int inputTokenBudgetForProvider(ByoAiProvider provider) {
  return switch (provider) {
    ByoAiProvider.gemini => 20000,
    ByoAiProvider.openai => 12000,
    ByoAiProvider.anthropic => 12000,
    ByoAiProvider.openaiCompatible => 6000,
  };
}

/// A single conversation turn tracked by [AssistantContextWindowManager].
class ContextWindowTurn {
  const ContextWindowTurn({
    required this.id,
    required this.role,
    required this.content,
  });

  final String id;
  final String role;
  final String content;
}

/// Output of [AssistantContextWindowManager.buildWindow].
class BuiltContextWindow {
  const BuiltContextWindow({
    required this.systemAddon,
    required this.recentTurns,
    required this.needsCompaction,
    required this.turnsToCompact,
    required this.newSummarizedUpToId,
    required this.estimatedTokens,
  });

  final String systemAddon;
  final List<ContextWindowTurn> recentTurns;
  final bool needsCompaction;
  final List<ContextWindowTurn> turnsToCompact;
  final String? newSummarizedUpToId;
  final int estimatedTokens;
}

/// Manages a 3-tier prompt context window:
/// - Tier 1: Compact Entity Ledger + recent action outcomes.
/// - Tier 2: Rolling summary of older evicted turns.
/// - Tier 3: Verbatim recent turns packed newest-first within provider budget.
class AssistantContextWindowManager {
  const AssistantContextWindowManager._();

  static const int _maxEntityLedgerItems = 15;
  static const int _maxActionOutcomes = 10;
  static const int _maxDeterministicSummaryChars = 1200;
  static const int _turnOverheadTokens = 6;

  /// Builds the 3-tier context window and reports whether compaction should
  /// run on the oldest uncompacted turns.
  static BuiltContextWindow buildWindow({
    required ByoAiProvider provider,
    required List<ContextWindowTurn> allTurns,
    String? rollingSummary,
    String? summarizedUpToId,
    List<Map<String, String>> referencedListings = const <Map<String, String>>[],
    List<String> actionOutcomes = const <String>[],
    int minRecentTurns = 6,
    int compactionTriggerTurns = 8,
  }) {
    final safeMinRecent = minRecentTurns < 1 ? 1 : minRecentTurns;
    final sections = <String>[];

    // Tier 1a: Entity Ledger
    if (referencedListings.isNotEmpty) {
      final boundedListings = referencedListings.length > _maxEntityLedgerItems
          ? referencedListings
              .sublist(referencedListings.length - _maxEntityLedgerItems)
          : referencedListings;
      final ledgerBuffer = StringBuffer('Referenced listings in this chat:');
      for (var i = 0; i < boundedListings.length; i++) {
        final formatted = _formatListingLedgerEntry(boundedListings[i]);
        if (formatted.isNotEmpty) {
          ledgerBuffer.write('\n[${i + 1}] $formatted');
        }
      }
      final ledgerText = ledgerBuffer.toString();
      if (ledgerText.contains('\n')) {
        sections.add(ledgerText);
      }
    }

    // Tier 1b: Recent action outcomes
    final cleanedOutcomes = actionOutcomes
        .map((o) => o.trim())
        .where((o) => o.isNotEmpty)
        .toList(growable: false);
    if (cleanedOutcomes.isNotEmpty) {
      final boundedOutcomes = cleanedOutcomes.length > _maxActionOutcomes
          ? cleanedOutcomes.sublist(cleanedOutcomes.length - _maxActionOutcomes)
          : cleanedOutcomes;
      final outcomesBuffer = StringBuffer('Recent actions in this chat:');
      for (final outcome in boundedOutcomes) {
        outcomesBuffer.write('\n- $outcome');
      }
      sections.add(outcomesBuffer.toString());
    }

    // Tier 2: Rolling summary
    final trimmedSummary = rollingSummary?.trim() ?? '';
    if (trimmedSummary.isNotEmpty) {
      sections.add('Earlier conversation summary:\n$trimmedSummary');
    }

    final systemAddon = sections.join('\n\n');

    // Tier 3: Uncompacted turns after summarizedUpToId
    var startIndex = 0;
    final targetId = summarizedUpToId?.trim() ?? '';
    if (targetId.isNotEmpty) {
      for (var i = 0; i < allTurns.length; i++) {
        if (allTurns[i].id == targetId) {
          startIndex = i + 1;
          break;
        }
      }
    }
    final uncompactedTurns = startIndex < allTurns.length
        ? allTurns.sublist(startIndex)
        : const <ContextWindowTurn>[];

    final budget = inputTokenBudgetForProvider(provider);
    final addonTokens = estimateTokens(systemAddon);
    final remainingBudget =
        budget > addonTokens ? budget - addonTokens : 0;

    final packedReversed = <ContextWindowTurn>[];
    var turnsTokens = 0;
    for (var i = uncompactedTurns.length - 1; i >= 0; i--) {
      final turn = uncompactedTurns[i];
      final turnTokens = estimateTokens(turn.content) + _turnOverheadTokens;
      final withinMinimum = packedReversed.length < safeMinRecent;
      if (withinMinimum || turnsTokens + turnTokens <= remainingBudget) {
        packedReversed.add(turn);
        turnsTokens += turnTokens;
      } else {
        break;
      }
    }

    final recentTurns = packedReversed.reversed.toList(growable: false);
    final estimatedTokens = addonTokens + turnsTokens;

    final compactableCount = uncompactedTurns.length - safeMinRecent;
    final exceedsTurnTrigger = uncompactedTurns.length > compactionTriggerTurns;
    final exceedsTokenTrigger = estimatedTokens > (budget * 0.6).round();
    final needsCompaction =
        compactableCount >= 2 && (exceedsTurnTrigger || exceedsTokenTrigger);

    final turnsToCompact = needsCompaction
        ? uncompactedTurns.sublist(0, compactableCount)
        : const <ContextWindowTurn>[];
    final newSummarizedUpToId =
        needsCompaction && turnsToCompact.isNotEmpty
            ? turnsToCompact.last.id
            : null;

    return BuiltContextWindow(
      systemAddon: systemAddon,
      recentTurns: recentTurns,
      needsCompaction: needsCompaction,
      turnsToCompact: turnsToCompact,
      newSummarizedUpToId: newSummarizedUpToId,
      estimatedTokens: estimatedTokens,
    );
  }

  /// Fast offline summary preserving prior summary, key user requests/constraints,
  /// and referenced listings. Always capped at <= 1200 characters.
  static String buildDeterministicSummary({
    String? previousSummary,
    required List<ContextWindowTurn> evictedTurns,
    List<Map<String, String>> referencedListings = const <Map<String, String>>[],
  }) {
    final parts = <String>[];

    final prev = _collapseWhitespace(previousSummary ?? '');
    if (prev.isNotEmpty) {
      parts.add('Prior: ${_clipText(prev, 420)}');
    }

    final userSnippets = <String>[];
    final assistantSnippets = <String>[];
    for (final turn in evictedTurns) {
      final cleaned = _collapseWhitespace(turn.content);
      if (cleaned.isEmpty) continue;
      if (turn.role.toLowerCase() == 'user') {
        userSnippets.add(_clipText(cleaned, 140));
      } else {
        assistantSnippets.add(_clipText(cleaned, 100));
      }
    }

    if (userSnippets.isNotEmpty) {
      final recentUsers = userSnippets.length > 5
          ? userSnippets.sublist(userSnippets.length - 5)
          : userSnippets;
      parts.add('User requests: ${recentUsers.join(' | ')}');
    }

    if (assistantSnippets.isNotEmpty) {
      final lastAssistant = assistantSnippets.last;
      parts.add('Assistant noted: $lastAssistant');
    }

    if (referencedListings.isNotEmpty) {
      final listingSummaries = <String>[];
      final tail = referencedListings.length > 5
          ? referencedListings.sublist(referencedListings.length - 5)
          : referencedListings;
      for (final listing in tail) {
        final formatted = _formatListingLedgerEntry(listing);
        if (formatted.isNotEmpty) {
          listingSummaries.add(_clipText(formatted, 80));
        }
      }
      if (listingSummaries.isNotEmpty) {
        parts.add('Listings: ${listingSummaries.join('; ')}');
      }
    }

    final combined = parts.join('\n').trim();
    if (combined.length <= _maxDeterministicSummaryChars) {
      return combined;
    }
    return _clipText(combined, _maxDeterministicSummaryChars);
  }

  /// Bounds any JSON-serializable tool payload to at most [maxChars] encoded
  /// characters while preserving key summary fields and adding
  /// `'_truncated': true` whenever truncation occurs.
  static Object? truncateToolPayload(
    Object? payload, {
    int maxChars = 3500,
  }) {
    if (payload == null) return null;
    final effectiveMax = maxChars < 128 ? 128 : maxChars;

    final encoded = _safeJsonEncode(payload);
    if (encoded.length <= effectiveMax) {
      return payload;
    }

    if (payload is String) {
      const suffix = '... [truncated]';
      final keep = effectiveMax - suffix.length;
      if (keep <= 0) return suffix;
      return '${payload.substring(0, keep)}$suffix';
    }

    if (payload is Map) {
      return _truncateMapPayload(
        Map<String, Object?>.from(payload),
        maxChars: effectiveMax,
        originalChars: encoded.length,
      );
    }

    if (payload is List) {
      return _truncateListPayload(
        payload,
        maxChars: effectiveMax,
        originalChars: encoded.length,
      );
    }

    return _clipText(encoded, effectiveMax);
  }

  static Map<String, Object?> _truncateMapPayload(
    Map<String, Object?> source, {
    required int maxChars,
    required int originalChars,
  }) {
    const priorityScalarKeys = <String>[
      'id',
      'listingId',
      'conversationId',
      'status',
      'error',
      'count',
      'totalCount',
      'scannedDeals',
      'markedReadCount',
      'source',
      'title',
      'priceInr',
      'priceFormatted',
      'fairPriceVerdict',
      'localityName',
      'district',
      'categoryKey',
      'modeKey',
      'summary',
    ];

    final result = <String, Object?>{
      '_truncated': true,
      '_originalChars': originalChars,
    };

    // 1. Preserve priority scalar fields first.
    for (final key in priorityScalarKeys) {
      if (!source.containsKey(key)) continue;
      final value = source[key];
      if (value is num || value is bool || value == null) {
        result[key] = value;
      } else if (value is String) {
        result[key] = _clipText(value, 240);
      }
    }

    // 2. Preserve remaining short scalar fields (including clipped description).
    for (final entry in source.entries) {
      final key = entry.key;
      if (result.containsKey(key)) continue;
      final value = entry.value;
      if (value is num || value is bool) {
        result[key] = value;
      } else if (value is String) {
        final limit = key == 'description' ? 500 : 200;
        final candidate = _clipText(value, limit);
        result[key] = candidate;
        if (_safeJsonEncode(result).length > maxChars) {
          result.remove(key);
        }
      }
    }

    // 3. Pack list/map entries incrementally until approaching maxChars.
    for (final entry in source.entries) {
      final key = entry.key;
      if (result.containsKey(key)) continue;
      final value = entry.value;

      if (value is List) {
        final kept = <Object?>[];
        for (final item in value) {
          final compactItem = item is String
              ? _clipText(item, 200)
              : item is Map
                  ? _clipNestedMap(Map<String, Object?>.from(item))
                  : item;
          kept.add(compactItem);
          result[key] = kept;
          if (_safeJsonEncode(result).length > maxChars) {
            kept.removeLast();
            break;
          }
        }
        result[key] = kept;
        result['_${key}TotalCount'] = value.length;
        if (_safeJsonEncode(result).length > maxChars) {
          result.remove('_${key}TotalCount');
        }
      } else if (value is Map) {
        final compactMap = _clipNestedMap(Map<String, Object?>.from(value));
        result[key] = compactMap;
        if (_safeJsonEncode(result).length > maxChars) {
          result.remove(key);
        }
      }
    }

    // Final hard bound check.
    if (_safeJsonEncode(result).length <= maxChars) {
      return result;
    }

    final fallback = <String, Object?>{
      '_truncated': true,
      '_originalChars': originalChars,
    };
    for (final key in priorityScalarKeys) {
      if (!source.containsKey(key)) continue;
      final value = source[key];
      if (value is num || value is bool) {
        fallback[key] = value;
      } else if (value is String) {
        fallback[key] = _clipText(value, 120);
      }
      if (_safeJsonEncode(fallback).length > maxChars) {
        fallback.remove(key);
        break;
      }
    }
    return fallback;
  }

  static Map<String, Object?> _truncateListPayload(
    List<Object?> source, {
    required int maxChars,
    required int originalChars,
  }) {
    final kept = <Object?>[];
    final result = <String, Object?>{
      'totalCount': source.length,
      'items': kept,
      '_truncated': true,
      '_originalChars': originalChars,
    };
    for (final item in source) {
      final compactItem = item is String
          ? _clipText(item, 200)
          : item is Map
              ? _clipNestedMap(Map<String, Object?>.from(item))
              : item;
      kept.add(compactItem);
      if (_safeJsonEncode(result).length > maxChars) {
        kept.removeLast();
        break;
      }
    }
    return result;
  }

  static Map<String, Object?> _clipNestedMap(Map<String, Object?> map) {
    final out = <String, Object?>{};
    for (final entry in map.entries) {
      final v = entry.value;
      if (v is String) {
        out[entry.key] = _clipText(v, 220);
      } else if (v is num || v is bool || v == null) {
        out[entry.key] = v;
      } else if (v is List) {
        out[entry.key] = v.take(6).toList(growable: false);
      } else if (v is Map) {
        final sub = <String, Object?>{};
        for (final subEntry in v.entries.take(8)) {
          final sv = subEntry.value;
          sub[subEntry.key.toString()] =
              sv is String ? _clipText(sv, 120) : sv;
        }
        out[entry.key] = sub;
      }
    }
    return out;
  }

  static String _formatListingLedgerEntry(Map<String, String> listing) {
    final parts = <String>[];
    final title = listing['title']?.trim() ?? '';
    final id = listing['id']?.trim() ?? '';
    final price = (listing['price'] ??
            listing['priceFormatted'] ??
            listing['priceInr'] ??
            '')
        .trim();
    final locality =
        (listing['locality'] ?? listing['localityName'] ?? listing['location'] ?? '')
            .trim();

    if (title.isNotEmpty) parts.add(_clipText(title, 70));
    if (price.isNotEmpty) parts.add(price);
    if (locality.isNotEmpty) parts.add(_clipText(locality, 40));
    if (id.isNotEmpty) parts.add('id=$id');

    const consumed = <String>{
      'title',
      'id',
      'price',
      'priceFormatted',
      'priceInr',
      'locality',
      'localityName',
      'location',
    };
    for (final entry in listing.entries) {
      if (consumed.contains(entry.key)) continue;
      final v = entry.value.trim();
      if (v.isEmpty) continue;
      parts.add('${entry.key}=${_clipText(v, 40)}');
    }
    return parts.join(' | ');
  }

  static String _collapseWhitespace(String input) {
    return input.replaceAll(RegExp(r'\s+'), ' ').trim();
  }

  static String _clipText(String input, int maxChars) {
    if (input.length <= maxChars) return input;
    if (maxChars <= 3) return input.substring(0, maxChars);
    return '${input.substring(0, maxChars - 3)}...';
  }

  static String _safeJsonEncode(Object? value) {
    try {
      return jsonEncode(value);
    } on Object {
      return value.toString();
    }
  }
}
