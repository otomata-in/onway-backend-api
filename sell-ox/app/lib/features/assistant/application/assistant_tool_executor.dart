import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';

/// Result of executing a single Sell-Ox read tool requested by Gemini.
class AssistantToolExecutionResult {
  const AssistantToolExecutionResult({
    required this.payload,
    required this.summary,
    this.cards = const <AssistantMiniListing>[],
  });

  final Map<String, Object?> payload;
  final String summary;
  final List<AssistantMiniListing> cards;
}

/// Complete catalog of read-only Sell-Ox REST tools exposed to Gemini Function
/// Calling on-device, matching `@sellox/contracts` parameter formats verbatim.
class AssistantToolExecutor {
  AssistantToolExecutor(this._dio);

  final Dio _dio;

  /// Gemini `functionDeclarations` schema list matching Sell-Ox API contracts.
  static List<Map<String, Object?>> get geminiFunctionDeclarations =>
      <Map<String, Object?>>[
        <String, Object?>{
          'name': 'search_listings',
          'description':
              'Search active Sell-Ox listings across India with exact filters '
              '(mode, category, keywords, location/radius, budget, condition, '
              'listingType, sort, and dynamic attr.* schema filters). '
              'Use get_categories / get_category_schema if unsure of category or attr keys.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'q': <String, Object?>{
                'type': 'STRING',
                'description':
                    'Optional search keywords (avoid generic words like smartphone or plot when using category).',
              },
              'mode': <String, Object?>{
                'type': 'STRING',
                'description':
                    'Marketplace mode: all, real_estate, motors, gadgets, appliances, furniture, fashion, hobbies, pets, commercial, free.',
              },
              'category': <String, Object?>{
                'type': 'STRING',
                'description':
                    'Category key e.g. gadgets.mobile, gadgets.laptop, real_estate.land, real_estate.house, motors.car, motors.two_wheeler.',
              },
              'listingType': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['SALE', 'RENT', 'WANTED', 'EXCHANGE'],
                'description': 'Filter by listing type.',
              },
              'lat': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Latitude for radius search (must pair with lng).',
              },
              'lng': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Longitude for radius search (must pair with lat).',
              },
              'radiusKm': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Search radius in km (0.5 to 500). Omit for pan-India search.',
              },
              'priceMin': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Minimum price in INR.',
              },
              'priceMax': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Maximum price in INR.',
              },
              'condition': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS'],
                'description': 'Optional item condition filter.',
              },
              'sort': <String, Object?>{
                'type': 'STRING',
                'enum': <String>[
                  'relevance',
                  'nearest',
                  'newest',
                  'price_asc',
                  'price_desc',
                  'best_value',
                  'most_saved',
                ],
                'description': 'Sort order (MUST be lowercase).',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max results to return (1 to 20, default 10).',
              },
              'attributes': <String, Object?>{
                'type': 'OBJECT',
                'description':
                    'Optional category-specific attribute filters as key/value pairs (auto-prefixed with attr.). Example: {"ram_gb": "12"} or {"bhk": "3"}.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_listing',
          'description':
              'Fetch full details of a specific Sell-Ox listing by its UUID id.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing UUID id.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_price_insight',
          'description':
              'Fetch fair-price valuation insight and comparable stats for a listing.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing UUID id.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_price_history',
          'description': 'Fetch historical price changes for a listing.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing UUID id.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_similar_listings',
          'description': 'Fetch similar active listings for a given listing id.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing UUID id.',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max results (default 6).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'compare_listings',
          'description': 'Compare 2 to 4 Sell-Ox listings side-by-side by UUID ids.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingIds'],
            'properties': <String, Object?>{
              'listingIds': <String, Object?>{
                'type': 'ARRAY',
                'items': <String, Object?>{'type': 'STRING'},
                'description': 'List of 2 to 4 listing UUIDs to compare.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_categories',
          'description':
              'List available Sell-Ox categories (optionally filtered by mode).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'mode': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional mode key (e.g. gadgets, real_estate, motors).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_category_schema',
          'description':
              'Fetch dynamic filter/attribute schema for a specific category key (e.g. real_estate.land, gadgets.mobile).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['categoryKey'],
            'properties': <String, Object?>{
              'categoryKey': <String, Object?>{
                'type': 'STRING',
                'description': 'Exact category key.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'send_enquiry',
          'description':
              'Queue a Human-in-the-Loop (HITL) enquiry message to a listing\'s seller. '
              'Does NOT send immediately — always renders an inline Approve/Cancel card for the user. '
              'Call once per matching listing when the user explicitly asks to enquire or message sellers. '
              'Never claim the message was already sent.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId', 'listingTitle', 'message'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Exact UUID id of the matching Sell-Ox listing.',
              },
              'listingTitle': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing title for the confirmation card.',
              },
              'message': <String, Object?>{
                'type': 'STRING',
                'description': 'Polite, concise enquiry message to send to the seller.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'list_deals',
          'description':
              'List the authenticated user\'s Sell-Ox conversations/deals '
              'including conversationId, listing title, price, last message preview, '
              'unreadCount, and whether each deal is pinned in Main Focus Deals (isFocused).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'role': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['all', 'buying', 'selling'],
                'description': 'Filter by role (default all).',
              },
              'status': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['OPEN', 'ARCHIVED'],
                'description': 'Conversation status (default OPEN).',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max conversations to fetch (1 to 30, default 20).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_deal_messages',
          'description':
              'Fetch recent messages inside a specific deal/conversation to read seller replies, '
              'check if a phone number was shared, or summarize negotiation status.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationId'],
            'properties': <String, Object?>{
              'conversationId': <String, Object?>{
                'type': 'STRING',
                'description': 'Conversation UUID id returned by list_deals.',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max messages to return (1 to 30, default 20).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'manage_focus_deal',
          'description':
              'Pin ("pin") or remove ("unpin") a deal conversation in Main Focus Deals. '
              'Prefer manage_deal_bucket for bulk cleanup or Out-of-Focus moves.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationId', 'action'],
            'properties': <String, Object?>{
              'conversationId': <String, Object?>{
                'type': 'STRING',
                'description': 'Conversation UUID id to pin or unpin.',
              },
              'listingTitle': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing title for clear status confirmation.',
              },
              'action': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['pin', 'unpin'],
                'description': 'Use "pin" to move to Main Focus Deals, "unpin" to remove.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'analyze_deals',
          'description':
              'Deeply analyze all open deals using exact message history: counts how many '
              'messages/pings WE sent (myMessageCount), how many replies the seller/counterparty '
              'sent (counterpartyMessageCount), exact chatAgeDays, daysSinceLastMessage, '
              'and current bucket (main_focus, normal, out_of_focus). '
              'Use this for conditional queries like: "deals not replied after >3 pings and >30 days old", '
              '"do we have any replied deals in Out-of-Focus Deals?", or stale deal cleanup.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'bucket': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['all', 'main_focus', 'normal', 'out_of_focus'],
                'description': 'Filter by deal bucket (default all).',
              },
              'hasReplied': <String, Object?>{
                'type': 'BOOLEAN',
                'description': 'Filter to replied (true) or non-replied (false) deals.',
              },
              'minMyMessages': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Only deals where WE sent at least this many pings/messages.',
              },
              'minAgeDays': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Only deals whose chat age is at least this many days.',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max deals to inspect (1 to 30, default 20).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'manage_deal_bucket',
          'description':
              'Move one or more deals in bulk between "main_focus", "normal", and "out_of_focus" '
              'buckets in the Deals tab. Always call analyze_deals or list_deals first to get exact UUIDs.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationIds', 'bucket'],
            'properties': <String, Object?>{
              'conversationIds': <String, Object?>{
                'type': 'ARRAY',
                'items': <String, Object?>{'type': 'STRING'},
                'description': 'List of conversation UUIDs to move.',
              },
              'bucket': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['main_focus', 'normal', 'out_of_focus'],
                'description': 'Target section in the Deals tab.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'send_offer',
          'description':
              'Queue a Human-in-the-Loop (HITL) price offer inside an existing deal conversation. '
              'Does NOT submit immediately — always renders an inline Approve/Cancel card. '
              'First call list_deals to obtain the conversationId.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationId', 'listingTitle', 'amountInr'],
            'properties': <String, Object?>{
              'conversationId': <String, Object?>{
                'type': 'STRING',
                'description': 'Exact conversation UUID id.',
              },
              'listingTitle': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing title for the approval card.',
              },
              'amountInr': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Proposed offer amount in INR.',
              },
              'note': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional polite message accompanying the offer.',
              },
            },
          },
        },
      ];

  /// Executes a named tool call against the live Sell-Ox REST API.
  Future<AssistantToolExecutionResult> execute(
    String toolName,
    Map<String, Object?> args,
  ) async {
    try {
      return switch (toolName) {
        'search_listings' => await _searchListings(args),
        'get_listing' => await _getListing(args),
        'get_price_insight' => await _getSimpleListingSubresource(
            args,
            endpointBuilder: Endpoints.listingPriceInsight,
            label: 'Price insight loaded',
          ),
        'get_price_history' => await _getSimpleListingSubresource(
            args,
            endpointBuilder: Endpoints.listingPriceHistory,
            label: 'Price history loaded',
          ),
        'get_similar_listings' => await _getSimilarListings(args),
        'compare_listings' => await _compareListings(args),
        'get_categories' => await _getCategories(args),
        'get_category_schema' => await _getCategorySchema(args),
        'list_deals' => await _listDeals(args),
        'get_deal_messages' => await _getDealMessages(args),
        _ => AssistantToolExecutionResult(
            payload: <String, Object?>{'error': 'Unknown tool: $toolName'},
            summary: 'Unknown tool',
          ),
      };
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      return AssistantToolExecutionResult(
        payload: <String, Object?>{
          'error': 'API request failed${status != null ? ' (HTTP $status)' : ''}',
          'detail': e.response?.data?.toString(),
        },
        summary: 'API error${status != null ? ' ($status)' : ''}',
      );
    } on Object catch (e) {
      return AssistantToolExecutionResult(
        payload: <String, Object?>{'error': e.toString()},
        summary: 'Tool error',
      );
    }
  }

  Future<AssistantToolExecutionResult> _searchListings(
    Map<String, Object?> args,
  ) async {
    final limit = ((args['limit'] as num?)?.toInt() ?? 10).clamp(1, 20);
    final rawSort = args['sort']?.toString().trim().toLowerCase();
    final hasLat = args['lat'] is num;
    final hasLng = args['lng'] is num;

    final query = <String, dynamic>{
      'mode': (args['mode']?.toString().trim().isNotEmpty ?? false)
          ? args['mode'].toString().trim()
          : 'all',
      'limit': limit,
      if (_nonEmpty(args['q']) != null) 'q': _nonEmpty(args['q']),
      if (_nonEmpty(args['category']) != null)
        'category': _nonEmpty(args['category']),
      if (_nonEmpty(args['listingType']) != null)
        'listingType': _nonEmpty(args['listingType'])!.toUpperCase(),
      if (hasLat && hasLng) 'lat': (args['lat']! as num).toDouble(),
      if (hasLat && hasLng) 'lng': (args['lng']! as num).toDouble(),
      if (hasLat && hasLng && args['radiusKm'] is num)
        'radiusKm': (args['radiusKm']! as num).toDouble().clamp(0.5, 500.0),
      if (args['priceMin'] is num) 'priceMin': (args['priceMin']! as num).round(),
      if (args['priceMax'] is num) 'priceMax': (args['priceMax']! as num).round(),
      if (_nonEmpty(args['condition']) != null)
        'condition': _nonEmpty(args['condition'])!.toUpperCase(),
      if (rawSort != null && rawSort.isNotEmpty) 'sort': rawSort,
    };

    final rawAttrs = args['attributes'];
    if (rawAttrs is Map) {
      for (final entry in rawAttrs.entries) {
        final k = entry.key.toString().trim();
        final v = entry.value?.toString().trim() ?? '';
        if (k.isEmpty || v.isEmpty) continue;
        query[k.startsWith('attr.') ? k : 'attr.$k'] = v;
      }
    }

    final response = await _dio.get<dynamic>(
      Endpoints.search,
      queryParameters: query,
    );
    final rawItems = _extractList(response.data);
    final compactItems = rawItems.map(_compactListing).toList(growable: false);
    final cards = rawItems
        .take(6)
        .map(toMiniListing)
        .where((c) => c.id.isNotEmpty)
        .toList(growable: false);

    return AssistantToolExecutionResult(
      payload: <String, Object?>{
        'count': compactItems.length,
        'query': query,
        'listings': compactItems,
      },
      summary: compactItems.isEmpty
          ? '0 matching listings'
          : '${compactItems.length} live listing(s)',
      cards: cards,
    );
  }

  Future<AssistantToolExecutionResult> _getListing(
    Map<String, Object?> args,
  ) async {
    final id = _nonEmpty(args['listingId']);
    if (id == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'listingId is required'},
        summary: 'Missing listingId',
      );
    }
    final response = await _dio.get<dynamic>(Endpoints.listing(id));
    final map = _extractMap(response.data);
    if (map == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'Listing not found'},
        summary: 'Not found',
      );
    }
    return AssistantToolExecutionResult(
      payload: _compactListing(map, includeDescription: true),
      summary: 'Loaded listing detail',
      cards: <AssistantMiniListing>[toMiniListing(map)],
    );
  }

  Future<AssistantToolExecutionResult> _getSimpleListingSubresource(
    Map<String, Object?> args, {
    required String Function(String id) endpointBuilder,
    required String label,
  }) async {
    final id = _nonEmpty(args['listingId']);
    if (id == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'listingId is required'},
        summary: 'Missing listingId',
      );
    }
    final response = await _dio.get<dynamic>(endpointBuilder(id));
    final data = response.data;
    return AssistantToolExecutionResult(
      payload: data is Map
          ? Map<String, Object?>.from(data)
          : <String, Object?>{'data': data},
      summary: label,
    );
  }

  Future<AssistantToolExecutionResult> _getSimilarListings(
    Map<String, Object?> args,
  ) async {
    final id = _nonEmpty(args['listingId']);
    if (id == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'listingId is required'},
        summary: 'Missing listingId',
      );
    }
    final limit = ((args['limit'] as num?)?.toInt() ?? 6).clamp(1, 12);
    final response = await _dio.get<dynamic>(
      Endpoints.listingSimilar(id),
      queryParameters: <String, dynamic>{'limit': limit},
    );
    final rawItems = _extractList(response.data);
    final compact = rawItems.map(_compactListing).toList(growable: false);
    final cards = rawItems
        .take(6)
        .map(toMiniListing)
        .where((c) => c.id.isNotEmpty)
        .toList(growable: false);
    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': compact.length, 'listings': compact},
      summary: '${compact.length} similar listing(s)',
      cards: cards,
    );
  }

  Future<AssistantToolExecutionResult> _compareListings(
    Map<String, Object?> args,
  ) async {
    final rawIds = args['listingIds'];
    final ids = rawIds is List
        ? rawIds
            .map((e) => e.toString().trim())
            .where((s) => s.isNotEmpty)
            .take(4)
            .toList(growable: false)
        : const <String>[];
    if (ids.length < 2) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{
          'error': 'Provide at least 2 listingIds to compare',
        },
        summary: 'Need >= 2 ids',
      );
    }
    final response = await _dio.get<dynamic>(
      Endpoints.listingsCompare,
      queryParameters: <String, dynamic>{'ids': ids.join(',')},
    );
    final map = _extractMap(response.data);
    return AssistantToolExecutionResult(
      payload: map ?? <String, Object?>{'data': response.data},
      summary: 'Compared ${ids.length} listings',
    );
  }

  Future<AssistantToolExecutionResult> _getCategories(
    Map<String, Object?> args,
  ) async {
    final mode = _nonEmpty(args['mode']);
    final response = await _dio.get<dynamic>(
      Endpoints.categories,
      queryParameters: mode != null ? <String, dynamic>{'mode': mode} : null,
    );
    final items = _extractList(response.data)
        .map(
          (c) => <String, Object?>{
            'key': c['key'],
            'modeKey': c['modeKey'],
            'name': _readText(c['name'] ?? c['label']),
          },
        )
        .toList(growable: false);
    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': items.length, 'categories': items},
      summary: '${items.length} categories',
    );
  }

  Future<AssistantToolExecutionResult> _getCategorySchema(
    Map<String, Object?> args,
  ) async {
    final key = _nonEmpty(args['categoryKey']);
    if (key == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'categoryKey is required'},
        summary: 'Missing categoryKey',
      );
    }
    final response = await _dio.get<dynamic>(Endpoints.categorySchema(key));
    final map = _extractMap(response.data);
    return AssistantToolExecutionResult(
      payload: map ?? <String, Object?>{'data': response.data},
      summary: 'Schema for $key',
    );
  }

  /// Fetches open deals AND their message histories in parallel to compute
  /// exact ping counts, reply counts, and chat ages for conditional cleanup.
  Future<List<Map<String, Object?>>> fetchDealAnalytics({
    required String? myUserId,
    int limit = 20,
  }) async {
    final listRes = await _listDeals(<String, Object?>{
      'role': 'all',
      'status': 'OPEN',
      'limit': limit.clamp(1, 30),
    });
    final rawDeals = (listRes.payload['deals'] as List<Object?>? ?? const <Object?>[])
        .whereType<Map<Object?, Object?>>()
        .map((e) => Map<String, Object?>.from(e))
        .toList(growable: false);
    if (rawDeals.isEmpty) return const <Map<String, Object?>>[];

    final now = DateTime.now().toUtc();
    return Future.wait(
      rawDeals.map((deal) async {
        final convId = (deal['conversationId'] ?? '').toString();
        var myCount = 0;
        var otherCount = 0;
        DateTime? firstAt;
        DateTime? lastAt;

        if (convId.isNotEmpty) {
          try {
            final msgRes = await _getDealMessages(<String, Object?>{
              'conversationId': convId,
              'limit': 30,
            });
            final msgs = (msgRes.payload['messages'] as List<Object?>? ?? const <Object?>[])
                .whereType<Map<Object?, Object?>>();
            for (final m in msgs) {
              final sender = (m['senderId'] ?? '').toString();
              if (myUserId != null && sender == myUserId) {
                myCount++;
              } else if (sender.isNotEmpty) {
                otherCount++;
              }
              final ts = DateTime.tryParse((m['createdAt'] ?? '').toString())?.toUtc();
              if (ts != null) {
                if (firstAt == null || ts.isBefore(firstAt)) firstAt = ts;
                if (lastAt == null || ts.isAfter(lastAt)) lastAt = ts;
              }
            }
          } on Object {
            // Leave counts at 0 if history fetch fails for one thread.
          }
        }

        final fallbackLast =
            DateTime.tryParse((deal['lastMessageAt'] ?? '').toString())?.toUtc();
        lastAt ??= fallbackLast;
        firstAt ??= lastAt;

        final ageDays = firstAt != null ? now.difference(firstAt).inDays : 0;
        final daysSinceLast = lastAt != null ? now.difference(lastAt).inDays : 0;

        return <String, Object?>{
          ...deal,
          'myMessageCount': myCount,
          'counterpartyMessageCount': otherCount,
          'hasCounterpartyReplied': otherCount > 0,
          'awaitingReply': otherCount == 0,
          'chatAgeDays': ageDays,
          'daysSinceLastMessage': daysSinceLast,
        };
      }),
    );
  }

  /// Actually sends an approved offer via `POST /v1/conversations/:id/offers`.
  Future<void> sendOfferNow({
    required String conversationId,
    required int amountInr,
    String? note,
  }) async {
    final key = 'ai_offer_${DateTime.now().microsecondsSinceEpoch}';
    await _dio.post<Object?>(
      Endpoints.conversationOffers(conversationId),
      data: <String, Object?>{
        'amountInr': amountInr,
        if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
      },
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
    );
  }

  Future<AssistantToolExecutionResult> _listDeals(
    Map<String, Object?> args,
  ) async {
    final role = _nonEmpty(args['role'])?.toLowerCase() ?? 'all';
    final status = _nonEmpty(args['status'])?.toUpperCase() ?? 'OPEN';
    final limit = ((args['limit'] as num?)?.toInt() ?? 20).clamp(1, 30);
    final response = await _dio.get<dynamic>(
      Endpoints.conversations,
      queryParameters: <String, dynamic>{
        'role': role,
        'status': status,
        'limit': limit,
      },
    );
    final items = _extractList(response.data).map((c) {
      final listing = c['listing'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(c['listing']! as Map<Object?, Object?>)
          : const <String, Object?>{};
      final priceMap = listing['price'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(listing['price']! as Map<Object?, Object?>)
          : null;
      final lastMsg = c['lastMessage'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(c['lastMessage']! as Map<Object?, Object?>)
          : null;
      return <String, Object?>{
        'conversationId': c['id'],
        'status': c['status'],
        'unreadCount': c['unreadCount'] ?? 0,
        'lastMessagePreview': lastMsg?['body'] ?? c['lastMessagePreview'],
        'lastMessageSenderId': lastMsg?['senderId'],
        'lastMessageAt': c['lastMessageAt'] ?? lastMsg?['createdAt'],
        'listingId': listing['id'],
        'listingTitle': _readText(listing['title']),
        'priceFormatted': priceMap?['formatted'] ?? listing['priceInr'],
      };
    }).toList(growable: false);

    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': items.length, 'deals': items},
      summary: '${items.length} deal(s)',
    );
  }

  Future<AssistantToolExecutionResult> _getDealMessages(
    Map<String, Object?> args,
  ) async {
    final convId = _nonEmpty(args['conversationId']);
    if (convId == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'conversationId is required'},
        summary: 'Missing conversationId',
      );
    }
    final limit = ((args['limit'] as num?)?.toInt() ?? 20).clamp(1, 30);
    final response = await _dio.get<dynamic>(
      Endpoints.conversationMessages(convId),
      queryParameters: <String, dynamic>{'limit': limit},
    );
    final messages = _extractList(response.data)
        .map(
          (m) => <String, Object?>{
            'id': m['id'],
            'senderId': m['senderId'],
            'type': m['type'],
            'body': m['body'],
            'createdAt': m['createdAt'],
          },
        )
        .toList(growable: false);
    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': messages.length, 'messages': messages},
      summary: '${messages.length} message(s)',
    );
  }

  /// Actually sends an approved enquiry message to a listing's seller
  /// via `POST /v1/conversations` + `POST /v1/conversations/:id/messages`.
  Future<String> sendEnquiryNow({
    required String listingId,
    required String message,
  }) async {
    final convResp = await _dio.post<Object?>(
      Endpoints.conversations,
      data: <String, Object?>{'listingId': listingId},
    );
    final convMap = _extractMap(convResp.data);
    final convId = (convMap?['conversationId'] ?? convMap?['id'] ?? '')
        .toString()
        .trim();
    if (convId.isEmpty) {
      throw const FormatException('Could not open chat with this seller.');
    }
    final clientTempId =
        'ai_enq_${DateTime.now().microsecondsSinceEpoch}';
    await _dio.post<Object?>(
      Endpoints.conversationMessages(convId),
      data: <String, Object?>{
        'type': 'TEXT',
        'clientTempId': clientTempId,
        'body': message.trim(),
      },
      options: Options(
        extra: <String, Object?>{'idempotencyKey': clientTempId},
      ),
    );
    return convId;
  }

  /// Converts a raw Sell-Ox listing JSON map into an [AssistantMiniListing].
  static AssistantMiniListing toMiniListing(Map<String, Object?> item) {
    final priceMap = item['price'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(item['price']! as Map<Object?, Object?>)
        : null;
    final rawPrice =
        priceMap?['amountInr'] ?? item['priceInr'] ?? item['price'] ?? 0;
    final priceInr = rawPrice is num
        ? rawPrice.toInt()
        : int.tryParse(rawPrice.toString()) ?? 0;

    String? thumbUrl;
    final thumbObj = item['thumbnail'];
    if (thumbObj is Map<Object?, Object?>) {
      final variants = thumbObj['variants'];
      if (variants is Map<Object?, Object?>) {
        thumbUrl =
            (variants['card720'] ?? variants['thumb320'] ?? variants['full1440'])
                ?.toString();
      } else {
        thumbUrl = (thumbObj['thumbnailUrl'] ?? thumbObj['url'])?.toString();
      }
    }
    thumbUrl ??= (item['thumbnailUrl'] ?? item['coverUrl'] ?? item['imageUrl'])
        ?.toString();

    final locality = _readText(item['localityName'] ?? item['locality']);
    final district = _readText(item['district']);
    final fullLocality = <String>[
      if (locality != null && locality.isNotEmpty) locality,
      if (district != null &&
          district.isNotEmpty &&
          !(locality?.toLowerCase().contains(district.toLowerCase()) ?? false))
        district,
    ].join(', ');

    final rawDistM = item['distanceMeters'] ?? item['distanceM'];
    final rawDistKm = item['distanceKm'];
    double? distanceMeters;
    if (rawDistM is num) {
      distanceMeters = rawDistM.toDouble();
    } else if (rawDistKm is num) {
      distanceMeters = rawDistKm.toDouble() * 1000.0;
    }

    final verdict =
        (item['fairPriceVerdict'] ?? item['priceVerdict'] ?? 'UNKNOWN')
            .toString()
            .toUpperCase();

    return AssistantMiniListing(
      id: (item['id']?.toString() ?? '').trim(),
      title: _readText(item['title']) ?? 'Listing',
      priceInr: priceInr,
      listingType: (item['listingType']?.toString() ?? 'SALE').toUpperCase(),
      locality: fullLocality.isEmpty ? null : fullLocality,
      priceVerdict: verdict,
      thumbnailUrl: (thumbUrl != null && thumbUrl.trim().isNotEmpty)
          ? thumbUrl.trim()
          : null,
      distanceMeters: distanceMeters,
    );
  }

  Map<String, Object?> _compactListing(
    Map<String, Object?> item, {
    bool includeDescription = false,
  }) {
    final priceMap = item['price'] is Map<Object?, Object?>
        ? Map<String, Object?>.from(item['price']! as Map<Object?, Object?>)
        : null;
    final rawPrice =
        priceMap?['amountInr'] ?? item['priceInr'] ?? item['price'] ?? 0;
    final priceInr = rawPrice is num
        ? rawPrice.toInt()
        : int.tryParse(rawPrice.toString()) ?? 0;

    final unitObj = priceMap?['pricePerUnit'] ?? item['pricePerUnit'];
    String? unitFormatted;
    if (unitObj is Map<Object?, Object?>) {
      unitFormatted = unitObj['formatted']?.toString();
    }

    final cardSpecs = item['cardSpecs'];
    final specs = <String, String>{};
    if (cardSpecs is List<Object?>) {
      for (final s in cardSpecs) {
        if (s is Map<Object?, Object?>) {
          final k = s['label']?.toString();
          final v = s['valueText']?.toString();
          if (k != null && v != null && v.isNotEmpty) specs[k] = v;
        }
      }
    }

    return <String, Object?>{
      'id': item['id'],
      'publicCode': item['publicCode'],
      'modeKey': item['modeKey'],
      'categoryKey': item['categoryKey'],
      'listingType': item['listingType'],
      'condition': item['condition'],
      'title': _readText(item['title']),
      'priceInr': priceInr,
      'priceFormatted': priceInr > 0
          ? (priceMap?['formatted']?.toString() ??
              InrFormatter.formatExact(priceInr))
          : 'Free',
      if (unitFormatted != null && unitFormatted.isNotEmpty)
        'pricePerUnit': unitFormatted,
      'negotiable': priceMap?['negotiable'] == true,
      'fairPriceVerdict': item['fairPriceVerdict'] ?? item['priceVerdict'],
      'localityName': _readText(item['localityName'] ?? item['locality']),
      'district': _readText(item['district']),
      if (item['distanceKm'] != null) 'distanceKm': item['distanceKm'],
      if (specs.isNotEmpty) 'specs': specs,
      if (includeDescription) 'description': _readText(item['description']),
    };
  }

  List<Map<String, Object?>> _extractList(dynamic body) {
    final raw = switch (body) {
      final Map<Object?, Object?> m => m['data'],
      final List<Object?> l => l,
      _ => null,
    };
    if (raw is! List<Object?>) return const <Map<String, Object?>>[];
    return raw
        .whereType<Map<Object?, Object?>>()
        .map((e) => Map<String, Object?>.from(e))
        .toList(growable: false);
  }

  Map<String, Object?>? _extractMap(dynamic body) {
    if (body is Map<Object?, Object?>) {
      final data = body['data'];
      if (data is Map<Object?, Object?>) {
        return Map<String, Object?>.from(data);
      }
      return Map<String, Object?>.from(body);
    }
    return null;
  }

  String? _nonEmpty(Object? raw) {
    final s = raw?.toString().trim();
    return (s == null || s.isEmpty) ? null : s;
  }

  static String? _readText(Object? raw) {
    return switch (raw) {
      final String s when s.trim().isNotEmpty => s.trim(),
      final Map<Object?, Object?> m =>
        (m['en'] ?? m['name'] ?? m['ml'])?.toString().trim(),
      _ => null,
    };
  }
}

/// Provider for the live Sell-Ox API tool executor.
final assistantToolExecutorProvider = Provider<AssistantToolExecutor>((ref) {
  return AssistantToolExecutor(ref.watch(apiDioProvider));
});

