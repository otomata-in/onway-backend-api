import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/router/route_paths.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/assistant/domain/assistant_context_window.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/deals/application/ai_safe_meet_service.dart';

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
  AssistantToolExecutor(
    this._dio, {
    AiSafeMeetService? aiSafeMeetService,
  }) : _aiSafeMeetService = aiSafeMeetService;

  final Dio _dio;
  final AiSafeMeetService? _aiSafeMeetService;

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
                    'Category key e.g. gadgets.mobile, gadgets.laptop, real_estate.land, real_estate.house, motors.car, motors.bike.',
              },
              'listingType': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['SALE', 'RENT', 'WANTED', 'EXCHANGE', 'GIVEAWAY'],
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
        // ---- Wave 1: Buyer Watchlist, Saved Searches & Follow-Up ----
        <String, Object?>{
          'name': 'manage_watchlist',
          'description':
              'List saved/watched listings ("list"), watch a listing ("add"), or unwatch ("remove").',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['action'],
            'properties': <String, Object?>{
              'action': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['list', 'add', 'remove'],
                'description': 'Action to perform on the watchlist.',
              },
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing UUID id (required for add/remove).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'manage_saved_search',
          'description':
              'List saved search alerts ("list"), create a new alert ("create"), or delete one ("delete").',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['action'],
            'properties': <String, Object?>{
              'action': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['list', 'create', 'delete'],
              },
              'savedSearchId': <String, Object?>{
                'type': 'STRING',
                'description': 'Saved search UUID (required for delete).',
              },
              'name': <String, Object?>{
                'type': 'STRING',
                'description': 'Short name for the alert (required for create).',
              },
              'modeKey': <String, Object?>{
                'type': 'STRING',
                'description': 'Mode key (all, real_estate, motors, gadgets, appliances, etc.).',
              },
              'categoryKey': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional category key (e.g. real_estate.land, gadgets.mobile).',
              },
              'queryText': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional search text query.',
              },
              'priceMax': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Optional max price in INR saved in filtersJson.',
              },
              'lat': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Optional center latitude (must pair with lng and radiusKm).',
              },
              'lng': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Optional center longitude.',
              },
              'radiusKm': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Optional alert radius in km (1 to 100).',
              },
              'alertFrequency': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['INSTANT', 'DAILY'],
                'description': 'Notification frequency (default INSTANT).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'follow_up_stale_deals',
          'description':
              'Queue polite HITL follow-up enquiry cards for one or more existing non-replied conversations. '
              'Always call analyze_deals first to find matching conversationIds and listingIds.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['targets'],
            'properties': <String, Object?>{
              'targets': <String, Object?>{
                'type': 'ARRAY',
                'items': <String, Object?>{
                  'type': 'OBJECT',
                  'required': <String>['listingId', 'listingTitle', 'message'],
                  'properties': <String, Object?>{
                    'listingId': <String, Object?>{'type': 'STRING'},
                    'listingTitle': <String, Object?>{'type': 'STRING'},
                    'message': <String, Object?>{'type': 'STRING'},
                  },
                },
                'description': 'List of follow-ups to queue for user approval.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'archive_deals',
          'description':
              'Queue a Human-in-the-Loop (HITL) approval card to archive or unarchive one or more deal conversations.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationIds'],
            'properties': <String, Object?>{
              'conversationIds': <String, Object?>{
                'type': 'ARRAY',
                'items': <String, Object?>{'type': 'STRING'},
                'description': 'Conversation UUIDs to archive/unarchive.',
              },
              'archived': <String, Object?>{
                'type': 'BOOLEAN',
                'description': 'True to archive (default), false to unarchive.',
              },
              'summary': <String, Object?>{
                'type': 'STRING',
                'description': 'Short human-readable summary for the approval card.',
              },
            },
          },
        },
        // ---- Wave 1: Seller Lifecycle & Growth ----
        <String, Object?>{
          'name': 'list_my_listings',
          'description':
              'List the authenticated user\'s own Sell-Ox listings filtered by optional status '
              '(ACTIVE, DRAFT, PAUSED, RESERVED, SOLD, EXPIRED, PENDING_REVIEW).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'status': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional status filter.',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max listings to return (1 to 30, default 20).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_my_listing_analytics',
          'description':
              'Fetch seller funnel analytics (GET /v1/me/analytics) or analytics for one specific owned listingId.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional listing UUID to inspect a single ad.',
              },
              'window': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['7d', '30d', '90d'],
                'description': 'Time window for account analytics (default 30d).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_referral_status',
          'description':
              'Fetch the user\'s referral code, qualified referrals count, monthly ad quota, '
              'and available free 5-day ad boost credits.',
          'parameters': <String, Object?>{'type': 'OBJECT'},
        },
        <String, Object?>{
          'name': 'redeem_free_boost',
          'description':
              'Queue a HITL approval card to redeem 1 free 5-day referral boost credit on an owned ACTIVE listing. '
              'Call list_my_listings and get_referral_status first.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId', 'listingTitle'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{
                'type': 'STRING',
                'description': 'Owned ACTIVE listing UUID.',
              },
              'listingTitle': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing title for the approval card.',
              },
            },
          },
        },
        // ---- Wave 1: Contacts & Real-World Closing ----
        <String, Object?>{
          'name': 'extract_seller_contacts',
          'description':
              'Scan all open deal message histories and extract any phone numbers or WhatsApp links '
              'shared by sellers/counterparties.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'properties': <String, Object?>{
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Max conversations to scan (1 to 30, default 20).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'find_safe_meet_spots',
          'description':
              'Find curated public SafeMeetSpots (police aid posts, metro stations, malls, techparks) '
              'near a lat/lng coordinate.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['lat', 'lng'],
            'properties': <String, Object?>{
              'lat': <String, Object?>{'type': 'NUMBER'},
              'lng': <String, Object?>{'type': 'NUMBER'},
              'radiusKm': <String, Object?>{
                'type': 'NUMBER',
                'description': 'Optional search radius in km (default 10).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'schedule_visit',
          'description':
              'Queue a HITL approval card to propose an in-person visit in an existing deal conversation. '
              'Requires scheduledAt (ISO-8601 UTC datetime) and either safeMeetSpotId or customLocationLabel.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationId', 'listingTitle', 'scheduledAt'],
            'properties': <String, Object?>{
              'conversationId': <String, Object?>{'type': 'STRING'},
              'listingTitle': <String, Object?>{'type': 'STRING'},
              'scheduledAt': <String, Object?>{
                'type': 'STRING',
                'description': 'ISO-8601 UTC timestamp e.g. 2026-12-26T11:30:00.000Z.',
              },
              'safeMeetSpotId': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional SafeMeetSpot UUID from find_safe_meet_spots.',
              },
              'safeMeetSpotName': <String, Object?>{
                'type': 'STRING',
                'description': 'Display name of the safe-meet spot for the approval card.',
              },
              'customLocationLabel': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional custom landmark label if no safeMeetSpotId is used.',
              },
              'notes': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional note for the seller.',
              },
            },
          },
        },
        // ---- Wave 2: Seller Lifecycle Mutations & Drafts ----
        <String, Object?>{
          'name': 'manage_my_listing',
          'description':
              'Queue a HITL approval card to manage one of the user\'s own listings: '
              'pause, renew, duplicate, mark_sold, or release_reservation. '
              'Always call list_my_listings first to get exact listingId and title.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId', 'listingTitle', 'action'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{'type': 'STRING'},
              'listingTitle': <String, Object?>{'type': 'STRING'},
              'action': <String, Object?>{
                'type': 'STRING',
                'enum': <String>[
                  'pause',
                  'renew',
                  'duplicate',
                  'mark_sold',
                  'release_reservation',
                ],
                'description': 'Lifecycle action to perform on the owned listing.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'draft_listing',
          'description':
              'Queue a HITL approval card to create a new Sell-Ox DRAFT listing '
              '(POST /v1/listings). Does NOT publish immediately — always creates a draft '
              'so the user can add photos and review before publishing.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['categoryKey', 'title', 'lat', 'lng'],
            'properties': <String, Object?>{
              'categoryKey': <String, Object?>{
                'type': 'STRING',
                'description': 'Exact category key e.g. gadgets.mobile, real_estate.land, motors.car.',
              },
              'listingType': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['SALE', 'RENT', 'WANTED', 'EXCHANGE', 'GIVEAWAY'],
                'description': 'Listing type (default SALE).',
              },
              'title': <String, Object?>{
                'type': 'STRING',
                'description': 'Listing title (5 to 120 chars, English).',
              },
              'description': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional description in English.',
              },
              'priceInr': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Price in INR (0 for GIVEAWAY).',
              },
              'negotiable': <String, Object?>{'type': 'BOOLEAN'},
              'condition': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['NEW', 'LIKE_NEW', 'GOOD', 'FAIR', 'FOR_PARTS'],
                'description': 'Item condition (omit for real_estate.* categories).',
              },
              'lat': <String, Object?>{'type': 'NUMBER'},
              'lng': <String, Object?>{'type': 'NUMBER'},
            },
          },
        },
        // ---- Wave 2: Offers & Read State ----
        <String, Object?>{
          'name': 'list_offers',
          'description':
              'List price offers inside a specific deal conversation (GET /v1/conversations/:id/offers). '
              'First call list_deals to get conversationId.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationId'],
            'properties': <String, Object?>{
              'conversationId': <String, Object?>{'type': 'STRING'},
            },
          },
        },
        <String, Object?>{
          'name': 'respond_offer',
          'description':
              'Queue a HITL approval card to accept, decline, or counter an existing offer '
              '(/v1/offers/:id/accept|decline|counter). Call list_offers first to obtain offerId.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['offerId', 'listingTitle', 'action'],
            'properties': <String, Object?>{
              'offerId': <String, Object?>{'type': 'STRING'},
              'listingTitle': <String, Object?>{'type': 'STRING'},
              'action': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['accept', 'decline', 'counter'],
              },
              'amountInr': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Counter-offer amount in INR (required when action="counter").',
              },
              'note': <String, Object?>{
                'type': 'STRING',
                'description': 'Optional polite note to send with the response.',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'mark_deal_read',
          'description':
              'Mark one or more deal conversations as read (POST /v1/conversations/:id/read).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationIds'],
            'properties': <String, Object?>{
              'conversationIds': <String, Object?>{
                'type': 'ARRAY',
                'items': <String, Object?>{'type': 'STRING'},
                'description': 'List of conversation UUIDs to mark as read.',
              },
            },
          },
        },
        // ---- Wave 2: Market Intelligence & Seller Trust ----
        <String, Object?>{
          'name': 'get_market_heatmap',
          'description':
              'Fetch aggregated local price/density heatmap cells (GET /v1/map/heatmap) for a bounding box.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['bbox'],
            'properties': <String, Object?>{
              'bbox': <String, Object?>{
                'type': 'STRING',
                'description': 'Bounding box as "minLng,minLat,maxLng,maxLat" (e.g. "76.1,9.8,76.5,10.2").',
              },
              'modeKey': <String, Object?>{'type': 'STRING'},
              'categoryKey': <String, Object?>{'type': 'STRING'},
              'listingType': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['SALE', 'RENT', 'WANTED', 'EXCHANGE', 'GIVEAWAY'],
              },
              'metric': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['MEDIAN_PRICE', 'PRICE_PER_UNIT', 'LISTING_COUNT'],
                'description': 'Heatmap metric (default MEDIAN_PRICE).',
              },
              'resolution': <String, Object?>{
                'type': 'INTEGER',
                'description': 'H3 resolution 5..10 (default 7).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'get_seller_profile',
          'description':
              'Fetch public seller trust profile, verifications, and reviews by user UUID.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['userId'],
            'properties': <String, Object?>{
              'userId': <String, Object?>{'type': 'STRING'},
            },
          },
        },
        // ---- Wave 2: Private Local Deal Notes ----
        <String, Object?>{
          'name': 'manage_deal_notes',
          'description':
              'Save, read, list, or delete private on-device notes attached to deal conversations '
              '(stored locally in SharedPreferences).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['action'],
            'properties': <String, Object?>{
              'action': <String, Object?>{
                'type': 'STRING',
                'enum': <String>['list', 'get', 'set', 'delete'],
              },
              'conversationId': <String, Object?>{
                'type': 'STRING',
                'description': 'Conversation UUID (required for get/set/delete).',
              },
              'note': <String, Object?>{
                'type': 'STRING',
                'description': 'Private note text to save (required for set).',
              },
            },
          },
        },
        // ---- Wave 2: Public Listing Q&A & On-Device Translation ----
        <String, Object?>{
          'name': 'ask_public_question',
          'description':
              'Queue a HITL approval card to post a public question on a listing '
              '(POST /v1/listings/:id/questions). Question body must be 5 to 500 characters.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['listingId', 'listingTitle', 'body'],
            'properties': <String, Object?>{
              'listingId': <String, Object?>{'type': 'STRING'},
              'listingTitle': <String, Object?>{'type': 'STRING'},
              'body': <String, Object?>{
                'type': 'STRING',
                'description': 'Public question text (5 to 500 chars).',
              },
              'isAnonymous': <String, Object?>{
                'type': 'BOOLEAN',
                'description': 'Post anonymously (default false).',
              },
            },
          },
        },
        <String, Object?>{
          'name': 'translate_messages',
          'description':
              'Fetch and translate the latest messages of a deal conversation into a target language '
              'using the user\'s on-device BYO-AI key.',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['conversationId', 'targetLanguage'],
            'properties': <String, Object?>{
              'conversationId': <String, Object?>{'type': 'STRING'},
              'targetLanguage': <String, Object?>{
                'type': 'STRING',
                'description': 'Target language e.g. English, Malayalam, Hindi, Tamil.',
              },
              'limit': <String, Object?>{
                'type': 'INTEGER',
                'description': 'Number of recent messages to translate (1 to 15, default 8).',
              },
            },
          },
        },
        // ---- Wave 2: Instant GoRouter Deep-Link Navigation ----
        <String, Object?>{
          'name': 'open_app_screen',
          'description':
              'Navigate the user directly to a specific Sell-Ox screen inside the app '
              '(e.g. Explore map, Browse feed, Deals inbox, My Listings, Saved Watchlist, '
              'Alerts, Referrals, AI Connect, Settings, Search, Listing detail, Deal thread, or Seller profile).',
          'parameters': <String, Object?>{
            'type': 'OBJECT',
            'required': <String>['screen'],
            'properties': <String, Object?>{
              'screen': <String, Object?>{
                'type': 'STRING',
                'enum': <String>[
                  'explore',
                  'browse',
                  'sell',
                  'deals',
                  'me',
                  'search',
                  'search_image',
                  'compare',
                  'notifications',
                  'my_listings',
                  'referrals',
                  'saved',
                  'alerts',
                  'ai_connect',
                  'verification',
                  'settings',
                  'agent_actions',
                  'listing_detail',
                  'deal_thread',
                  'seller_profile',
                  'sell_draft',
                ],
                'description': 'Canonical destination screen key.',
              },
              'id': <String, Object?>{
                'type': 'STRING',
                'description':
                    'Optional UUID required for listing_detail, deal_thread, seller_profile, or sell_draft.',
              },
              'query': <String, Object?>{
                'type': 'STRING',
                'description':
                    'Optional search keyword query (used with screen="search").',
              },
            },
          },
        },
      ];

  /// Resolves a semantic `open_app_screen` tool call to a validated canonical
  /// `GoRouter` path, or `null` if unknown / missing required `id`.
  static String? resolveAppScreenRoute({
    required String screen,
    String? id,
    String? query,
  }) {
    final trimmedId = id?.trim() ?? '';
    final trimmedQuery = query?.trim() ?? '';
    return switch (screen.trim().toLowerCase()) {
      'explore' => RoutePaths.explore,
      'browse' => RoutePaths.browse,
      'sell' => RoutePaths.sell,
      'deals' => RoutePaths.deals,
      'me' => RoutePaths.me,
      'search' => trimmedQuery.isNotEmpty
          ? '${RoutePaths.search}?q=${Uri.encodeQueryComponent(trimmedQuery)}'
          : RoutePaths.search,
      'search_image' => RoutePaths.searchImage,
      'compare' => trimmedId.isNotEmpty
          ? RoutePaths.compareWithIds(trimmedId.split(','))
          : RoutePaths.compare,
      'notifications' => RoutePaths.notifications,
      'my_listings' => RoutePaths.meListings,
      'referrals' => RoutePaths.meReferrals,
      'saved' => RoutePaths.meSaved,
      'alerts' => RoutePaths.meAlerts,
      'ai_connect' => RoutePaths.meAi,
      'verification' => RoutePaths.meVerification,
      'settings' => RoutePaths.meSettings,
      'agent_actions' => RoutePaths.agentActionsInbox,
      'listing_detail' =>
        trimmedId.isNotEmpty ? RoutePaths.listingDetail(trimmedId) : null,
      'deal_thread' =>
        trimmedId.isNotEmpty ? RoutePaths.dealThread(trimmedId) : null,
      'seller_profile' =>
        trimmedId.isNotEmpty ? RoutePaths.sellerProfile(trimmedId) : null,
      'sell_draft' =>
        trimmedId.isNotEmpty ? RoutePaths.sellDraft(trimmedId) : null,
      _ => null,
    };
  }

  /// Executes a named tool call against the live Sell-Ox REST API.
  Future<AssistantToolExecutionResult> execute(
    String toolName,
    Map<String, Object?> args,
  ) async {
    try {
      final rawResult = switch (toolName) {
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
        'manage_watchlist' => await _manageWatchlist(args),
        'manage_saved_search' => await _manageSavedSearch(args),
        'list_my_listings' => await _listMyListings(args),
        'get_my_listing_analytics' => await _getMyListingAnalytics(args),
        'get_referral_status' => await _getReferralStatus(),
        'find_safe_meet_spots' => await _findSafeMeetSpots(args),
        'list_offers' => await _listOffers(args),
        'mark_deal_read' => await _markDealRead(args),
        'get_market_heatmap' => await _getMarketHeatmap(args),
        'get_seller_profile' => await _getSellerProfile(args),
        _ => AssistantToolExecutionResult(
            payload: <String, Object?>{'error': 'Unknown tool: $toolName'},
            summary: 'Unknown tool',
          ),
      };
      return _withBoundedPayload(rawResult);
    } on DioException catch (e) {
      final status = e.response?.statusCode;
      return _withBoundedPayload(
        AssistantToolExecutionResult(
          payload: <String, Object?>{
            'error': 'API request failed${status != null ? ' (HTTP $status)' : ''}',
            'detail': e.response?.data?.toString(),
          },
          summary: 'API error${status != null ? ' ($status)' : ''}',
        ),
      );
    } on Object catch (e) {
      return _withBoundedPayload(
        AssistantToolExecutionResult(
          payload: <String, Object?>{'error': e.toString()},
          summary: 'Tool error',
        ),
      );
    }
  }

  static AssistantToolExecutionResult _withBoundedPayload(
    AssistantToolExecutionResult result,
  ) {
    final truncated = AssistantContextWindowManager.truncateToolPayload(
      result.payload,
      maxChars: 3500,
    );
    if (identical(truncated, result.payload)) {
      return result;
    }
    final boundedMap = truncated is Map<String, Object?>
        ? truncated
        : truncated is Map
            ? Map<String, Object?>.from(truncated)
            : <String, Object?>{
                'data': truncated,
                '_truncated': true,
              };
    return AssistantToolExecutionResult(
      payload: boundedMap,
      summary: result.summary,
      cards: result.cards,
    );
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

  /// Executes an approved `archive_deals` action on one or more conversations.
  Future<void> archiveDealsNow({
    required List<String> conversationIds,
    bool archived = true,
  }) async {
    for (final id in conversationIds) {
      final key = 'ai_arch_${id}_${DateTime.now().microsecondsSinceEpoch}';
      await _dio.post<Object?>(
        Endpoints.conversationArchive(id),
        data: <String, Object?>{'archived': archived},
        options: Options(
          extra: <String, Object?>{'idempotencyKey': key},
        ),
      );
    }
  }

  /// Executes an approved `redeem_free_boost` action via `POST /v1/boosts/redeem-referral`.
  Future<void> redeemFreeBoostNow({required String listingId}) async {
    final key = 'ai_boost_${listingId}_${DateTime.now().microsecondsSinceEpoch}';
    await _dio.post<Object?>(
      Endpoints.boostsRedeemReferral,
      data: <String, Object?>{'listingId': listingId},
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
    );
  }

  /// Executes an approved `schedule_visit` action via `POST /v1/conversations/:id/visits`.
  Future<void> scheduleVisitNow({
    required String conversationId,
    required String scheduledAt,
    String? safeMeetSpotId,
    String? customLocationLabel,
    String? notes,
  }) async {
    final key = 'ai_visit_${DateTime.now().microsecondsSinceEpoch}';
    final body = <String, Object?>{
      'scheduledAt': scheduledAt,
      if (safeMeetSpotId != null && safeMeetSpotId.isNotEmpty)
        'safeMeetSpotId': safeMeetSpotId
      else if (customLocationLabel != null && customLocationLabel.isNotEmpty)
        'customLocation': <String, Object?>{
          'label': customLocationLabel,
        },
      if (notes != null && notes.trim().isNotEmpty) 'notes': notes.trim(),
    };
    await _dio.post<Object?>(
      Endpoints.conversationVisits(conversationId),
      data: body,
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
    );
  }

  /// Scans open deal conversations for phone numbers & WhatsApp links shared
  /// by counterparties (excluding the current user's own messages).
  Future<AssistantToolExecutionResult> extractSellerContacts({
    required String? myUserId,
    int limit = 20,
  }) async {
    final listRes = await _listDeals(<String, Object?>{
      'role': 'all',
      'status': 'OPEN',
      'limit': limit.clamp(1, 30),
    });
    final deals = (listRes.payload['deals'] as List<Object?>? ?? const <Object?>[])
        .whereType<Map<Object?, Object?>>()
        .map((e) => Map<String, Object?>.from(e))
        .toList(growable: false);

    final phonePattern = RegExp(
      r'(?:\+91[\s\-]?)?[6-9]\d{4}[\s\-]?\d{5}|wa\.me/\d{10,13}',
      caseSensitive: false,
    );
    final findings = <Map<String, Object?>>[];

    await Future.wait(
      deals.map((deal) async {
        final convId = (deal['conversationId'] ?? '').toString();
        if (convId.isEmpty) return;
        try {
          final msgRes = await _getDealMessages(<String, Object?>{
            'conversationId': convId,
            'limit': 30,
          });
          final msgs = (msgRes.payload['messages'] as List<Object?>? ?? const <Object?>[])
              .whereType<Map<Object?, Object?>>();
          final matches = <String>{};
          for (final m in msgs) {
            final sender = (m['senderId'] ?? '').toString();
            if (myUserId != null && sender == myUserId) continue;
            final body = (m['body'] ?? '').toString();
            for (final match in phonePattern.allMatches(body)) {
              final value = match.group(0)?.trim();
              if (value != null && value.isNotEmpty) matches.add(value);
            }
          }
          if (matches.isNotEmpty) {
            findings.add(<String, Object?>{
              'conversationId': convId,
              'listingTitle': deal['listingTitle'],
              'priceFormatted': deal['priceFormatted'],
              'contacts': matches.toList(growable: false),
            });
          }
        } on Object {
          // Ignore individual message fetch errors so other chats still scan.
        }
      }),
    );

    return _withBoundedPayload(
      AssistantToolExecutionResult(
        payload: <String, Object?>{
          'scannedDeals': deals.length,
          'count': findings.length,
          'contactsFound': findings,
        },
        summary: findings.isEmpty
            ? 'No phone numbers shared yet'
            : '${findings.length} contact(s) found',
      ),
    );
  }

  Future<AssistantToolExecutionResult> _manageWatchlist(
    Map<String, Object?> args,
  ) async {
    final action = _nonEmpty(args['action'])?.toLowerCase() ?? 'list';
    if (action == 'add') {
      final id = _nonEmpty(args['listingId']);
      if (id == null) {
        return const AssistantToolExecutionResult(
          payload: <String, Object?>{'error': 'listingId is required'},
          summary: 'Missing listingId',
        );
      }
      await _dio.post<Object?>(Endpoints.watchlistItem(id));
      return AssistantToolExecutionResult(
        payload: <String, Object?>{'status': 'WATCHED', 'listingId': id},
        summary: 'Added to watchlist',
      );
    }
    if (action == 'remove') {
      final id = _nonEmpty(args['listingId']);
      if (id == null) {
        return const AssistantToolExecutionResult(
          payload: <String, Object?>{'error': 'listingId is required'},
          summary: 'Missing listingId',
        );
      }
      await _dio.delete<Object?>(Endpoints.watchlistItem(id));
      return AssistantToolExecutionResult(
        payload: <String, Object?>{'status': 'REMOVED', 'listingId': id},
        summary: 'Removed from watchlist',
      );
    }
    final response = await _dio.get<dynamic>(Endpoints.watchlist);
    final rawItems = _extractList(response.data);
    final items = rawItems.map((w) {
      final listing = w['listing'] is Map<Object?, Object?>
          ? Map<String, Object?>.from(w['listing']! as Map<Object?, Object?>)
          : w;
      return _compactListing(listing);
    }).toList(growable: false);
    final cards = rawItems
        .take(6)
        .map((w) {
          final listing = w['listing'] is Map<Object?, Object?>
              ? Map<String, Object?>.from(w['listing']! as Map<Object?, Object?>)
              : w;
          return toMiniListing(listing);
        })
        .where((c) => c.id.isNotEmpty)
        .toList(growable: false);

    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': items.length, 'items': items},
      summary: '${items.length} watched item(s)',
      cards: cards,
    );
  }

  Future<AssistantToolExecutionResult> _manageSavedSearch(
    Map<String, Object?> args,
  ) async {
    final action = _nonEmpty(args['action'])?.toLowerCase() ?? 'list';
    if (action == 'delete') {
      final id = _nonEmpty(args['savedSearchId']);
      if (id == null) {
        return const AssistantToolExecutionResult(
          payload: <String, Object?>{'error': 'savedSearchId is required'},
          summary: 'Missing savedSearchId',
        );
      }
      await _dio.delete<Object?>(Endpoints.savedSearch(id));
      return AssistantToolExecutionResult(
        payload: <String, Object?>{'status': 'DELETED', 'id': id},
        summary: 'Alert deleted',
      );
    }
    if (action == 'create') {
      final name = _nonEmpty(args['name']);
      if (name == null) {
        return const AssistantToolExecutionResult(
          payload: <String, Object?>{'error': 'name is required'},
          summary: 'Missing alert name',
        );
      }
      final hasCenter = args['lat'] is num && args['lng'] is num;
      final radiusKm = args['radiusKm'] is num
          ? (args['radiusKm']! as num).toDouble().clamp(1.0, 100.0)
          : null;
      final body = <String, Object?>{
        'name': name.length > 80 ? name.substring(0, 80) : name,
        'modeKey': _nonEmpty(args['modeKey']) ?? 'all',
        if (_nonEmpty(args['categoryKey']) != null)
          'categoryKey': _nonEmpty(args['categoryKey']),
        if (_nonEmpty(args['queryText']) != null)
          'queryText': _nonEmpty(args['queryText']),
        'filtersJson': <String, Object?>{
          if (args['priceMax'] is num)
            'priceMax': (args['priceMax']! as num).round(),
        },
        if (hasCenter && radiusKm != null)
          'center': <String, Object?>{
            'lat': (args['lat']! as num).toDouble(),
            'lng': (args['lng']! as num).toDouble(),
          },
        if (hasCenter && radiusKm != null) 'radiusKm': radiusKm,
        'alertFrequency': _nonEmpty(args['alertFrequency'])?.toUpperCase() ==
                'DAILY'
            ? 'DAILY'
            : 'INSTANT',
      };
      final resp = await _dio.post<dynamic>(
        Endpoints.savedSearches,
        data: body,
      );
      final map = _extractMap(resp.data);
      return AssistantToolExecutionResult(
        payload: map ?? <String, Object?>{'status': 'CREATED', 'name': name},
        summary: 'Alert created',
      );
    }
    final response = await _dio.get<dynamic>(Endpoints.savedSearches);
    final items = _extractList(response.data);
    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': items.length, 'savedSearches': items},
      summary: '${items.length} saved alert(s)',
    );
  }

  Future<AssistantToolExecutionResult> _listMyListings(
    Map<String, Object?> args,
  ) async {
    final status = _nonEmpty(args['status'])?.toUpperCase();
    final limit = ((args['limit'] as num?)?.toInt() ?? 20).clamp(1, 30);
    final response = await _dio.get<dynamic>(
      Endpoints.meListings,
      queryParameters: <String, dynamic>{
        'limit': limit,
        if (status != null) 'status': status,
      },
    );
    final rawItems = _extractList(response.data);
    final items = rawItems.map((item) {
      final compact = _compactListing(item);
      return <String, Object?>{
        ...compact,
        'status': item['status'],
        'isPromoted': item['isPromoted'] == true,
        'viewsCount': item['viewsCount'],
        'savesCount': item['savesCount'],
      };
    }).toList(growable: false);
    final cards = rawItems
        .take(6)
        .map(toMiniListing)
        .where((c) => c.id.isNotEmpty)
        .toList(growable: false);
    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': items.length, 'listings': items},
      summary: '${items.length} of your listing(s)',
      cards: cards,
    );
  }

  Future<AssistantToolExecutionResult> _getMyListingAnalytics(
    Map<String, Object?> args,
  ) async {
    final listingId = _nonEmpty(args['listingId']);
    if (listingId != null) {
      final resp = await _dio.get<dynamic>(Endpoints.listingAnalytics(listingId));
      final map = _extractMap(resp.data);
      return AssistantToolExecutionResult(
        payload: map ?? <String, Object?>{'data': resp.data},
        summary: 'Listing analytics loaded',
      );
    }
    final window = _nonEmpty(args['window'])?.toLowerCase() ?? '30d';
    final resp = await _dio.get<dynamic>(
      Endpoints.meAnalytics,
      queryParameters: <String, dynamic>{'window': window},
    );
    final map = _extractMap(resp.data);
    return AssistantToolExecutionResult(
      payload: map ?? <String, Object?>{'data': resp.data},
      summary: 'Analytics ($window)',
    );
  }

  Future<AssistantToolExecutionResult> _getReferralStatus() async {
    final resp = await _dio.get<dynamic>(Endpoints.meReferrals);
    final map = _extractMap(resp.data);
    return AssistantToolExecutionResult(
      payload: map ?? <String, Object?>{'data': resp.data},
      summary: 'Referral status loaded',
    );
  }

  Future<AssistantToolExecutionResult> _findSafeMeetSpots(
    Map<String, Object?> args,
  ) async {
    final lat = args['lat'] is num ? (args['lat']! as num).toDouble() : null;
    final lng = args['lng'] is num ? (args['lng']! as num).toDouble() : null;
    if (lat == null || lng == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'lat and lng are required'},
        summary: 'Missing coordinates',
      );
    }
    final radiusKm = args['radiusKm'] is num
        ? (args['radiusKm']! as num).toDouble().clamp(1.0, 50.0)
        : 10.0;
    final resp = await _dio.get<dynamic>(
      Endpoints.safeMeetSpots,
      queryParameters: <String, dynamic>{
        'lat': lat,
        'lng': lng,
        'radiusKm': radiusKm,
      },
    );
    final items = _extractList(resp.data);
    if (items.isEmpty && _aiSafeMeetService != null) {
      final aiSpots = await _aiSafeMeetService.fetchSpots(
        center: LatLng(lat, lng),
        radiusKm: radiusKm.round(),
      );
      if (aiSpots.isNotEmpty) {
        final serialized = aiSpots
            .map(
              (s) => <String, Object?>{
                'id': s.id,
                'nameEn': s.nameEn,
                'nameMl': s.nameMl,
                'spotType': s.spotType.wireValue,
                'address': s.address,
                'lat': s.lat,
                'lng': s.lng,
                if (s.distanceMeters != null)
                  'distanceMeters': s.distanceMeters,
                'hasCctv': s.hasCctv,
                'is24Hours': s.is24Hours,
                if (s.hoursNote != null && s.hoursNote!.isNotEmpty)
                  'hoursNote': s.hoursNote,
                'source': 'ai_suggested',
              },
            )
            .toList(growable: false);
        return AssistantToolExecutionResult(
          payload: <String, Object?>{
            'count': serialized.length,
            'source': 'ai_suggested',
            'spots': serialized,
          },
          summary: '${serialized.length} AI-suggested safe-meet spot(s)',
        );
      }
    }
    return AssistantToolExecutionResult(
      payload: <String, Object?>{'count': items.length, 'spots': items},
      summary: '${items.length} safe-meet spot(s)',
    );
  }

  Future<AssistantToolExecutionResult> _listOffers(
    Map<String, Object?> args,
  ) async {
    final convId = _nonEmpty(args['conversationId']);
    if (convId == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'conversationId is required'},
        summary: 'Missing conversationId',
      );
    }
    final resp = await _dio.get<dynamic>(Endpoints.conversationOffers(convId));
    final items = _extractList(resp.data);
    return AssistantToolExecutionResult(
      payload: <String, Object?>{
        'conversationId': convId,
        'count': items.length,
        'offers': items,
      },
      summary: '${items.length} offer(s)',
    );
  }

  Future<AssistantToolExecutionResult> _markDealRead(
    Map<String, Object?> args,
  ) async {
    final rawIds = args['conversationIds'];
    final ids = rawIds is List<Object?>
        ? rawIds
            .map((e) => e.toString().trim())
            .where((s) => s.isNotEmpty)
            .toList(growable: false)
        : const <String>[];
    if (ids.isEmpty) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'conversationIds is required'},
        summary: 'Missing conversationIds',
      );
    }
    var okCount = 0;
    for (final id in ids) {
      await _dio.post<Object?>(Endpoints.conversationRead(id));
      okCount++;
    }
    return AssistantToolExecutionResult(
      payload: <String, Object?>{
        'status': 'OK',
        'markedReadCount': okCount,
        'conversationIds': ids,
      },
      summary: 'Marked $okCount deal(s) read',
    );
  }

  Future<AssistantToolExecutionResult> _getMarketHeatmap(
    Map<String, Object?> args,
  ) async {
    final bbox = _nonEmpty(args['bbox']);
    if (bbox == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'bbox is required'},
        summary: 'Missing bbox',
      );
    }
    final resolution = ((args['resolution'] as num?)?.toInt() ?? 7).clamp(5, 10);
    final resp = await _dio.get<dynamic>(
      Endpoints.mapHeatmap,
      queryParameters: <String, dynamic>{
        'bbox': bbox,
        'listingType': _nonEmpty(args['listingType'])?.toUpperCase() ?? 'SALE',
        'metric': _nonEmpty(args['metric'])?.toUpperCase() ?? 'MEDIAN_PRICE',
        'resolution': resolution,
        if (_nonEmpty(args['modeKey']) != null)
          'modeKey': _nonEmpty(args['modeKey']),
        if (_nonEmpty(args['categoryKey']) != null)
          'categoryKey': _nonEmpty(args['categoryKey']),
      },
    );
    final map = _extractMap(resp.data);
    final cells = _extractList(resp.data);
    return AssistantToolExecutionResult(
      payload: map ?? <String, Object?>{'count': cells.length, 'cells': cells},
      summary: cells.isNotEmpty
          ? '${cells.length} heatmap cell(s)'
          : 'Heatmap loaded',
    );
  }

  Future<AssistantToolExecutionResult> _getSellerProfile(
    Map<String, Object?> args,
  ) async {
    final userId = _nonEmpty(args['userId']);
    if (userId == null) {
      return const AssistantToolExecutionResult(
        payload: <String, Object?>{'error': 'userId is required'},
        summary: 'Missing userId',
      );
    }
    final profileResp = await _dio.get<dynamic>(Endpoints.user(userId));
    Map<String, Object?>? reviewsPayload;
    try {
      final reviewsResp = await _dio.get<dynamic>(Endpoints.userReviews(userId));
      reviewsPayload = _extractMap(reviewsResp.data) ??
          <String, Object?>{'reviews': _extractList(reviewsResp.data)};
    } on Object {
      reviewsPayload = null;
    }
    final profile = _extractMap(profileResp.data) ??
        <String, Object?>{'data': profileResp.data};
    return AssistantToolExecutionResult(
      payload: <String, Object?>{
        'profile': profile,
        if (reviewsPayload != null) 'reviews': reviewsPayload,
      },
      summary: 'Seller profile loaded',
    );
  }

  /// Executes an approved `manage_my_listing` action on an owned listing.
  Future<void> manageMyListingNow({
    required String listingId,
    required String action,
  }) async {
    final key = 'ai_lst_${action}_${DateTime.now().microsecondsSinceEpoch}';
    final endpoint = switch (action.toLowerCase()) {
      'pause' => Endpoints.listingPause(listingId),
      'renew' => Endpoints.listingRenew(listingId),
      'duplicate' => Endpoints.listingDuplicate(listingId),
      'mark_sold' => Endpoints.listingMarkSold(listingId),
      'release_reservation' => Endpoints.listingReleaseReservation(listingId),
      _ => throw ArgumentError('Unsupported listing action: $action'),
    };
    await _dio.post<Object?>(
      endpoint,
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
    );
  }

  /// Executes an approved `draft_listing` action via `POST /v1/listings`.
  Future<String?> draftListingNow({
    required Map<String, Object?> draftPayload,
  }) async {
    final key = 'ai_draft_${DateTime.now().microsecondsSinceEpoch}';
    final resp = await _dio.post<Object?>(
      Endpoints.listings,
      data: draftPayload,
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
    );
    final map = _extractMap(resp.data);
    return map?['id']?.toString();
  }

  /// Executes an approved `respond_offer` action (`accept` / `decline` / `counter`).
  Future<void> respondOfferNow({
    required String offerId,
    required String action,
    int? amountInr,
    String? note,
  }) async {
    final key = 'ai_offer_resp_${action}_${DateTime.now().microsecondsSinceEpoch}';
    final normalized = action.toLowerCase();
    final endpoint = switch (normalized) {
      'accept' => Endpoints.offerAccept(offerId),
      'decline' => Endpoints.offerDecline(offerId),
      'counter' => Endpoints.offerCounter(offerId),
      _ => throw ArgumentError('Unsupported offer action: $action'),
    };
    final body = switch (normalized) {
      'counter' => <String, Object?>{
          'amountInr': amountInr ?? 0,
          if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
        },
      _ => <String, Object?>{
          if (note != null && note.trim().isNotEmpty) 'note': note.trim(),
        },
    };
    await _dio.post<Object?>(
      endpoint,
      data: body,
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
    );
  }

  /// Executes an approved `ask_public_question` action via `POST /v1/listings/:id/questions`.
  Future<void> askPublicQuestionNow({
    required String listingId,
    required String body,
    bool isAnonymous = false,
  }) async {
    final key = 'ai_q_${DateTime.now().microsecondsSinceEpoch}';
    await _dio.post<Object?>(
      Endpoints.listingQuestions(listingId),
      data: <String, Object?>{
        'body': body.trim(),
        'isAnonymous': isAnonymous,
      },
      options: Options(
        extra: <String, Object?>{'idempotencyKey': key},
      ),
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
  return AssistantToolExecutor(
    ref.watch(apiDioProvider),
    aiSafeMeetService: ref.watch(aiSafeMeetServiceProvider),
  );
});

