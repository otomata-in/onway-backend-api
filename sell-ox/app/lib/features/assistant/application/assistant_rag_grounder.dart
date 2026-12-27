import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:latlong2/latlong.dart';
import 'package:sellox/core/api/dio_providers.dart';
import 'package:sellox/core/api/endpoints.dart';
import 'package:sellox/core/auth/auth_state_provider.dart';
import 'package:sellox/core/location/indian_states.dart';
import 'package:sellox/core/location/location_service.dart';
import 'package:sellox/core/mode/active_mode_provider.dart';
import 'package:sellox/core/utils/inr_formatter.dart';
import 'package:sellox/features/assistant/domain/assistant_models.dart';
import 'package:sellox/features/explore/application/discovery_filter_provider.dart';
import 'package:sellox/features/explore/domain/discovery_filter_state.dart';

/// Dynamic user & location snapshot injected into grounded AI prompts.
class AssistantLiveContext {
  const AssistantLiveContext({
    required this.modeKey,
    required this.localeCode,
    required this.radiusKm,
    required this.geoScope,
    this.selectedState,
    this.latitude,
    this.longitude,
    this.localityLabel,
    this.userDisplayName,
    this.userVerified = false,
  });

  final String modeKey;
  final String localeCode;
  final int radiusKm;
  final GeoScope geoScope;
  final String? selectedState;
  final double? latitude;
  final double? longitude;
  final String? localityLabel;
  final String? userDisplayName;
  final bool userVerified;
}

/// Output of the on-device RAG grounding step before calling BYO-AI (e.g. Gemini).
class AssistantGroundedBundle {
  const AssistantGroundedBundle({
    required this.systemPrompt,
    required this.cards,
    required this.scopeDescription,
    required this.toolSummary,
    this.resolvedLocality,
    this.resolvedLat,
    this.resolvedLng,
  });

  final String systemPrompt;
  final List<AssistantMiniListing> cards;
  final String scopeDescription;
  final String toolSummary;
  final String? resolvedLocality;
  final double? resolvedLat;
  final double? resolvedLng;
}

/// Parsed query hints derived deterministically from a user's prompt.
class ParsedRagQuery {
  const ParsedRagQuery({
    this.keywords,
    this.modeOverride,
    this.categoryOverride,
    this.priceMax,
    this.sort,
    this.isBroadScope = false,
    this.stateHint,
  });

  final String? keywords;
  final String? modeOverride;
  final String? categoryOverride;
  final int? priceMax;
  final String? sort;
  final bool isBroadScope;
  final String? stateHint;
}

/// On-device RAG + Grounding layer that enriches BYO-AI prompts with:
/// 1. Live GPS coordinates & inferred locality (never hardcoded to one city).
/// 2. Active Sell-Ox mode, search radius/scope, language, and basic user info.
/// 3. Live retrieved Sell-Ox listings (`GET /v1/search` and `GET /v1/listings/:id`)
///    with progressive radius widening when a tight local area is empty.
class AssistantRagGrounder {
  AssistantRagGrounder(this._dio);

  final Dio _dio;

  static const Set<String> _stopWords = <String>{
    'show',
    'me',
    'find',
    'get',
    'list',
    'give',
    'the',
    'a',
    'an',
    'for',
    'near',
    'nearby',
    'around',
    'in',
    'at',
    'on',
    'my',
    'current',
    'location',
    'right',
    'now',
    'best',
    'great',
    'good',
    'deal',
    'deals',
    'bargain',
    'bargains',
    'cheap',
    'cheapest',
    'fair',
    'price',
    'prices',
    'under',
    'below',
    'less',
    'than',
    'within',
    'km',
    'listing',
    'listings',
    'item',
    'items',
    'option',
    'options',
    'compare',
    'top',
    'available',
    'sell',
    'buy',
    'please',
    'any',
    'what',
    'are',
    'is',
    'there',
    'can',
    'you',
    'tell',
    'about',
    'all',
    'across',
    'accross',
    'throughout',
    'everywhere',
    'details',
    'detail',
    'info',
    'information',
    'india',
    'kerala',
    'tamil',
    'nadu',
    'karnataka',
    'maharashtra',
    'telangana',
    'andhra',
    'pradesh',
    'gujarat',
    'rajasthan',
    'delhi',
    'goa',
    'punjab',
    'haryana',
    'uttar',
    'bengal',
    'west',
    'odisha',
    'assam',
    'bihar',
    'madhya',
    'this',
    'that',
    'smartphone',
    'smartphones',
    'mobile',
    'mobiles',
    'phone',
    'phones',
    'laptop',
    'laptops',
    'plot',
    'plots',
    'land',
    'car',
    'cars',
    'bike',
    'bikes',
    'scooter',
    'scooters',
  };

  static const Set<String> _keralaDistrictHints = <String>{
    'thiruvananthapuram',
    'trivandrum',
    'kollam',
    'pathanamthitta',
    'alappuzha',
    'alleppey',
    'kottayam',
    'idukki',
    'ernakulam',
    'kochi',
    'cochin',
    'thrissur',
    'palakkad',
    'malappuram',
    'kozhikode',
    'calicut',
    'wayanad',
    'kannur',
    'kasaragod',
  };

  /// Deterministically extracts budget ceiling, sort intent, mode hint, and
  /// search keywords from a natural-language prompt.
  static ParsedRagQuery parsePrompt(String rawPrompt) {
    final lower = rawPrompt.toLowerCase();

    // Budget parsing: e.g. "under 50k", "below 60 lakh", "under 1.2 cr", "under ₹45,000"
    int? priceMax;
    final budgetMatch = RegExp(
      r'(?:under|below|less\s+than|max|upto|up\s+to)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)\s*(cr|crore|crores|l|lac|lakh|lakhs|k|thousand)?',
      caseSensitive: false,
    ).firstMatch(lower);
    if (budgetMatch != null) {
      final rawNum = double.tryParse(
        (budgetMatch.group(1) ?? '').replaceAll(',', ''),
      );
      final unit = (budgetMatch.group(2) ?? '').toLowerCase();
      if (rawNum != null && rawNum > 0) {
        final mult = switch (unit) {
          'cr' || 'crore' || 'crores' => 10000000.0,
          'l' || 'lac' || 'lakh' || 'lakhs' => 100000.0,
          'k' || 'thousand' => 1000.0,
          _ => 1.0,
        };
        priceMax = (rawNum * mult).round();
      }
    }

    // Mode & category hint
    String? modeOverride;
    String? categoryOverride;
    if (RegExp(
      r'(?<!accident\s)(?<!hassle\s)(?<!scratch\s)\b(giveaway|giveaways|freecycle|free)\b(?!\s+(?:delivery|shipping|wifi|parking|service))',
    ).hasMatch(lower)) {
      modeOverride = 'free';
    } else if (RegExp(r'\b(plot|plots|land|cent|cents)\b').hasMatch(lower)) {
      modeOverride = 'real_estate';
      categoryOverride = 'real_estate.land';
    } else if (RegExp(
      r'\b(house|villa|flat|apartment|bhk|property|real\s*estate|commercial\s+(?:property|space|building|shop|office|land|plot))\b',
    ).hasMatch(lower)) {
      modeOverride = 'real_estate';
    } else if (RegExp(
      r'\b(commercial|machinery|industrial|generator|pos\s*machine|billing\s*machine|display\s*counter|shop\s*rack|salon\s*chair|restaurant\s*equipment|kitchen\s*equipment|office\s*equipment|photocopier|xerox)\b',
    ).hasMatch(lower)) {
      modeOverride = 'commercial';
    } else if (RegExp(
      r'\b(smartphone|smartphones|mobile|mobiles|phone|phones|iphone|samsung|pixel|oneplus|xiaomi|redmi|vivo|oppo|realme|android)\b',
    ).hasMatch(lower)) {
      modeOverride = 'gadgets';
      categoryOverride = 'gadgets.mobile';
    } else if (RegExp(r'\b(laptop|laptops|notebook|macbook|thinkpad)\b')
        .hasMatch(lower)) {
      modeOverride = 'gadgets';
      categoryOverride = 'gadgets.laptop';
    } else if (RegExp(
      r'\b(tablet|ipad|camera|dslr|smartwatch|earbuds|headphone|headphones|speaker|console|playstation|ps5|xbox|gadget|electronic|electronics)\b',
    ).hasMatch(lower)) {
      modeOverride = 'gadgets';
    } else if (RegExp(
      r'\b(car|cars|bike|bikes|scooter|scooters|activa|suv|sedan|motorcycle|vehicle|motors|royal\s*enfield)\b',
    ).hasMatch(lower)) {
      modeOverride = 'motors';
    } else if (RegExp(
      r'\b(tv|television|smart\s*tv|fridge|refrigerator|washing\s*machine|ac|air\s*conditioner|microwave|oven|geyser|mixer|grinder|dishwasher|inverter|appliance|appliances)\b',
    ).hasMatch(lower)) {
      modeOverride = 'appliances';
    } else if (RegExp(
      r'\b(sofa|sofas|couch|furniture|bed|beds|mattress|table|tables|chair|chairs|wardrobe|cupboard|almirah|dining\s*set|desk|bookshelf|recliner|cot)\b',
    ).hasMatch(lower)) {
      modeOverride = 'furniture';
    } else if (RegExp(
      r'\b(fashion|clothes|clothing|dress|dresses|saree|sarees|kurti|kurta|shirt|shirts|jeans|jacket|shoes|sneakers|footwear|watch|watches|handbag|jewellery|jewelry|lehenga|ethnic\s*wear)\b',
    ).hasMatch(lower)) {
      modeOverride = 'fashion';
    } else if (RegExp(
      r'\b(hobby|hobbies|book|books|guitar|keyboard|piano|bicycle|cycle|cricket|badminton|gym|dumbbell|treadmill|toy|toys|board\s*game|collectible|collectibles|vinyl|camping|sports)\b',
    ).hasMatch(lower)) {
      modeOverride = 'hobbies';
    } else if (RegExp(
      r'\b(pet|pets|dog|dogs|puppy|puppies|cat|cats|kitten|kittens|bird|birds|aquarium|fish\s*tank|pet\s*food|cage|leash|kennel|hamster|rabbit)\b',
    ).hasMatch(lower)) {
      modeOverride = 'pets';
    }

    // Scope hint: detect state/pan-India prompts (including typo "accross")
    final stateHint = _detectStateHint(lower);
    final isBroadScope = stateHint != null ||
        RegExp(r'\b(across|accross|all\s*india|entire|whole|state|everywhere|throughout)\b')
            .hasMatch(lower);

    // Sort intent (matches SearchListingsQuerySchema lowercase enum)
    String? sort;
    if (!isBroadScope &&
        RegExp(r'\b(near|nearby|closest|nearest)\b').hasMatch(lower)) {
      sort = 'nearest';
    } else if (RegExp(r'\b(best\s*value|great\s*deal|fair\s*deal|bargain|best)\b')
        .hasMatch(lower)) {
      sort = 'best_value';
    } else if (RegExp(r'\b(cheap|cheapest|lowest|budget)\b').hasMatch(lower)) {
      sort = 'price_asc';
    } else if (RegExp(r'\b(new|newest|latest|recent)\b').hasMatch(lower)) {
      sort = 'newest';
    }

    // Strip punctuation and stopwords to keep meaningful search keywords.
    final stripped = lower
        .replaceAll(RegExp(r'(?:under|below|less\s+than|max|upto|up\s+to)\s*(?:₹|rs\.?|inr)?\s*[\d,]+(?:\.\d+)?\s*(?:cr|crore|crores|l|lac|lakh|lakhs|k|thousand)?'), ' ')
        .replaceAll(RegExp(r'[^a-z0-9\s]'), ' ');
    final tokens = stripped
        .split(RegExp(r'\s+'))
        .where((t) => t.length >= 2 && !_stopWords.contains(t))
        .take(5)
        .toList(growable: false);

    return ParsedRagQuery(
      keywords: tokens.isEmpty ? null : tokens.join(' '),
      modeOverride: modeOverride,
      categoryOverride: categoryOverride,
      priceMax: priceMax,
      sort: sort,
      isBroadScope: isBroadScope,
      stateHint: stateHint,
    );
  }

  /// Retrieves live Sell-Ox listings (plus scoped listing detail if present)
  /// and builds a strictly grounded system prompt for the user's BYO-AI model.
  Future<AssistantGroundedBundle> ground({
    required String prompt,
    required AssistantLiveContext ctx,
    String? scopedListingId,
    String? scopedListingTitle,
  }) async {
    final parsed = parsePrompt(prompt);
    final effectiveMode = parsed.modeOverride ?? ctx.modeKey;

    Map<String, Object?>? scopedDetail;
    if (scopedListingId != null && scopedListingId.trim().isNotEmpty) {
      scopedDetail = await _fetchListingDetail(scopedListingId.trim());
    }

    final retrievedItems = <Map<String, Object?>>[];
    var scopeDescription = '';

    // Progressive RAG retrieval: respect broad/state prompts directly;
    // otherwise try active radius first, then widen within the SAME mode/category
    // so we never return unrelated items (e.g. a saree for a smartphone query).
    final attempts = <({double? radiusKm, String label, bool useKeywords})>[];
    final hasCoords = ctx.latitude != null && ctx.longitude != null;

    if (parsed.isBroadScope || ctx.geoScope == GeoScope.allIndia || !hasCoords) {
      final scopeLabel = parsed.stateHint != null
          ? 'across ${parsed.stateHint}'
          : 'All India';
      attempts.add((radiusKm: null, label: scopeLabel, useKeywords: true));
      if (parsed.keywords != null) {
        attempts.add((
          radiusKm: null,
          label: scopeLabel,
          useKeywords: false,
        ));
      }
    } else {
      final startRadius = ctx.radiusKm.toDouble().clamp(5.0, 200.0);
      attempts.add((
        radiusKm: startRadius,
        label: 'within ${startRadius.round()} km of ${ctx.localityLabel ?? 'your location'}',
        useKeywords: true,
      ));
      if (startRadius < 50) {
        attempts.add((
          radiusKm: 50,
          label: 'within 50 km of ${ctx.localityLabel ?? 'your location'}',
          useKeywords: true,
        ));
      }
      if (startRadius < 200) {
        attempts.add((
          radiusKm: 200,
          label: 'within 200 km of ${ctx.localityLabel ?? 'your location'}',
          useKeywords: true,
        ));
      }
      attempts.add((
        radiusKm: 500,
        label: 'within 500 km of ${ctx.localityLabel ?? 'your location'}',
        useKeywords: parsed.keywords == null ? false : true,
      ));
      if (parsed.categoryOverride != null || parsed.modeOverride != null) {
        attempts.add((
          radiusKm: null,
          label: 'All India (closest matches)',
          useKeywords: false,
        ));
      }
    }

    for (final attempt in attempts) {
      final rawBatch = await _searchListings(
        mode: effectiveMode,
        category: parsed.categoryOverride,
        keywords: attempt.useKeywords ? parsed.keywords : null,
        lat: attempt.radiusKm != null ? ctx.latitude : null,
        lng: attempt.radiusKm != null ? ctx.longitude : null,
        radiusKm: attempt.radiusKm,
        priceMax: parsed.priceMax,
        sort: parsed.sort ?? (attempt.radiusKm != null ? 'nearest' : 'newest'),
        limit: parsed.stateHint != null ? 20 : 8,
      );
      final batch = _filterByStateHint(rawBatch, parsed.stateHint);
      if (batch.isNotEmpty) {
        retrievedItems.addAll(batch);
        scopeDescription = attempt.label;
        break;
      }
      // If state filter excluded everything, keep raw match as wider fallback only once
      if (parsed.stateHint != null && rawBatch.isNotEmpty && attempt == attempts.last) {
        retrievedItems.addAll(rawBatch);
        scopeDescription = 'All India (none specifically in ${parsed.stateHint})';
        break;
      }
    }

    final cards = retrievedItems
        .take(6)
        .map(_toMiniListing)
        .where((c) => c.id.isNotEmpty)
        .toList(growable: false);

    final systemPrompt = _buildGroundedSystemPrompt(
      ctx: ctx,
      effectiveMode: effectiveMode,
      scopeDescription: scopeDescription,
      scopedDetail: scopedDetail,
      scopedListingTitle: scopedListingTitle,
      items: retrievedItems.take(8).toList(growable: false),
      parsed: parsed,
    );

    final toolSummary = retrievedItems.isEmpty
        ? 'No matching live listings found'
        : '${retrievedItems.length} live listing(s) · $scopeDescription';

    return AssistantGroundedBundle(
      systemPrompt: systemPrompt,
      cards: cards,
      scopeDescription: scopeDescription,
      toolSummary: toolSummary,
      resolvedLocality: ctx.localityLabel,
      resolvedLat: ctx.latitude,
      resolvedLng: ctx.longitude,
    );
  }

  static String? _detectStateHint(String lower) {
    if (RegExp(r'\b(new\s*delhi|delhi)\b').hasMatch(lower)) {
      return 'Delhi (NCT)';
    }
    if (RegExp(r'\b(jammu\s*(?:&|and)\s*kashmir|kashmir)\b').hasMatch(lower)) {
      return 'Jammu & Kashmir';
    }
    if (RegExp(r'\b(andaman(?:\s*(?:&|and)\s*nicobar)?)\b').hasMatch(lower)) {
      return 'Andaman & Nicobar';
    }
    for (final state in kIndianStates) {
      final pattern = RegExp.escape(state.name.toLowerCase())
          .replaceAll(r'\ ', r'\s+');
      if (RegExp('\\b$pattern\\b').hasMatch(lower)) {
        return state.name;
      }
    }
    return null;
  }

  List<Map<String, Object?>> _filterByStateHint(
    List<Map<String, Object?>> items,
    String? stateHint,
  ) {
    if (stateHint == null || items.isEmpty) return items;
    final stateArea = findIndianStateByName(stateHint);
    if (stateArea == null) return items;

    final targetLower = stateArea.name.toLowerCase();
    final shortTarget = targetLower.replaceAll(RegExp(r'\s*\([^)]*\)'), '').trim();

    return items.where((item) {
      final itemState =
          (_readText(item['state'] ?? item['stateName']) ?? '').toLowerCase();
      if (itemState.isNotEmpty) {
        return itemState == targetLower ||
            itemState.contains(shortTarget) ||
            targetLower.contains(itemState);
      }

      final coords = _extractCoordinates(item);
      if (coords != null) {
        return coords.lat >= stateArea.minLat &&
            coords.lat <= stateArea.maxLat &&
            coords.lng >= stateArea.minLng &&
            coords.lng <= stateArea.maxLng;
      }

      final district = (_readText(item['district']) ?? '').toLowerCase();
      final locality =
          (_readText(item['localityName'] ?? item['locality']) ?? '')
              .toLowerCase();
      if (district.contains(shortTarget) || locality.contains(shortTarget)) {
        return true;
      }
      if (stateArea.name == 'Kerala') {
        return _keralaDistrictHints.any(
          (hint) => district.contains(hint) || locality.contains(hint),
        );
      }
      return false;
    }).toList(growable: false);
  }

  ({double lat, double lng})? _extractCoordinates(Map<String, Object?> item) {
    double? lat = (item['lat'] as num?)?.toDouble() ??
        (item['latitude'] as num?)?.toDouble();
    double? lng = (item['lng'] as num?)?.toDouble() ??
        (item['longitude'] as num?)?.toDouble();
    final pt = item['point'] ?? item['location'];
    if ((lat == null || lng == null) && pt is Map<Object?, Object?>) {
      lat ??= (pt['lat'] as num?)?.toDouble() ??
          (pt['latitude'] as num?)?.toDouble();
      lng ??= (pt['lng'] as num?)?.toDouble() ??
          (pt['longitude'] as num?)?.toDouble();
    }
    if (lat == null || lng == null || !lat.isFinite || !lng.isFinite) {
      return null;
    }
    return (lat: lat, lng: lng);
  }

  Future<List<Map<String, Object?>>> _searchListings({
    required String mode,
    String? category,
    String? keywords,
    double? lat,
    double? lng,
    double? radiusKm,
    int? priceMax,
    String? sort,
    int limit = 8,
  }) async {
    final params = <String, dynamic>{
      'mode': mode.isNotEmpty ? mode : 'all',
      'limit': limit,
      if (category != null && category.isNotEmpty) 'category': category,
      if (keywords != null && keywords.isNotEmpty) 'q': keywords,
      if (lat != null && lng != null) 'lat': lat,
      if (lat != null && lng != null) 'lng': lng,
      if (lat != null && lng != null && radiusKm != null) 'radiusKm': radiusKm,
      if (priceMax != null) 'priceMax': priceMax,
      if (sort != null) 'sort': sort,
    };

    try {
      final response = await _dio.get<dynamic>(
        Endpoints.search,
        queryParameters: params,
      );
      final body = response.data;
      final rawList = switch (body) {
        final Map<Object?, Object?> m => m['data'],
        final List<Object?> l => l,
        _ => null,
      };
      if (rawList is! List<Object?>) return const <Map<String, Object?>>[];
      return rawList
          .whereType<Map<Object?, Object?>>()
          .map((e) => Map<String, Object?>.from(e))
          .toList(growable: false);
    } on Object {
      return const <Map<String, Object?>>[];
    }
  }

  Future<Map<String, Object?>?> _fetchListingDetail(String listingId) async {
    try {
      final response = await _dio.get<dynamic>(Endpoints.listing(listingId));
      final body = response.data;
      if (body is Map<Object?, Object?>) {
        final data = body['data'];
        if (data is Map<Object?, Object?>) {
          return Map<String, Object?>.from(data);
        }
        return Map<String, Object?>.from(body);
      }
      return null;
    } on Object {
      return null;
    }
  }

  String _buildGroundedSystemPrompt({
    required AssistantLiveContext ctx,
    required String effectiveMode,
    required String scopeDescription,
    required Map<String, Object?>? scopedDetail,
    required String? scopedListingTitle,
    required List<Map<String, Object?>> items,
    required ParsedRagQuery parsed,
  }) {
    final buf = StringBuffer()
      ..writeln('You are the Sell-Ox marketplace AI assistant for India.')
      ..writeln('Follow strict grounding rules:')
      ..writeln('- ONLY quote prices, titles, locations, and details from the LIVE SELL-OX DATA below.')
      ..writeln('- NEVER invent listings, prices, phone numbers, or addresses.')
      ..writeln('- You ALREADY HAVE the user\'s live location below — do NOT ask the user for their city, PIN code, or location.')
      ..writeln('- Write concise, sharp, actionable answers with exact ₹ INR prices.')
      ..writeln('- If the closest live results came from a wider area (e.g. 50 km or All India), mention that transparently in one short line.')
      ..writeln()
      ..writeln('LIVE USER CONTEXT:')
      ..writeln('- User: ${ctx.userDisplayName ?? 'Guest'}${ctx.userVerified ? ' (Verified)' : ''}')
      ..writeln('- Preferred language code: ${ctx.localeCode}')
      ..writeln('- Active mode: $effectiveMode');

    if (ctx.latitude != null && ctx.longitude != null) {
      buf.writeln(
        '- Live location: ${ctx.localityLabel ?? 'Current GPS'} '
        '(${ctx.latitude!.toStringAsFixed(4)}, ${ctx.longitude!.toStringAsFixed(4)})',
      );
    } else if (ctx.localityLabel != null && ctx.localityLabel!.isNotEmpty) {
      buf.writeln('- Locality: ${ctx.localityLabel}');
    }
    if (ctx.geoScope == GeoScope.state && ctx.selectedState != null) {
      buf.writeln('- Selected scope: State (${ctx.selectedState})');
    } else if (ctx.geoScope == GeoScope.allIndia) {
      buf.writeln('- Selected scope: All India');
    } else {
      buf.writeln('- Selected radius: ${ctx.radiusKm} km');
    }
    if (parsed.priceMax != null) {
      buf.writeln(
        '- Extracted budget ceiling: ${InrFormatter.formatCompact(parsed.priceMax!)}',
      );
    }

    if (scopedDetail != null) {
      buf
        ..writeln()
        ..writeln('SCOPED LISTING DETAIL:')
        ..writeln(_formatListingLine(scopedDetail, includeDescription: true));
    } else if (scopedListingTitle != null && scopedListingTitle.isNotEmpty) {
      buf
        ..writeln()
        ..writeln('SCOPED LISTING: $scopedListingTitle');
    }

    buf
      ..writeln()
      ..writeln('LIVE SELL-OX DATA (RAG RETRIEVAL — ${scopeDescription.isEmpty ? 'no results' : scopeDescription}):');

    if (items.isEmpty) {
      buf.writeln('No live listings matched this query right now. Suggest widening filters or checking Browse.');
    } else {
      for (var i = 0; i < items.length; i++) {
        buf.writeln('${i + 1}. ${_formatListingLine(items[i])}');
      }
    }

    return buf.toString();
  }

  AssistantMiniListing _toMiniListing(Map<String, Object?> item) {
    final priceObj = item['price'];
    final priceMap = priceObj is Map<Object?, Object?>
        ? Map<String, Object?>.from(priceObj)
        : null;
    final rawPrice = priceMap?['amountInr'] ?? item['priceInr'] ?? item['price'] ?? 0;
    final priceInr = rawPrice is num
        ? rawPrice.toInt()
        : int.tryParse(rawPrice.toString()) ?? 0;

    final thumbObj = item['thumbnail'];
    String? thumbUrl;
    if (thumbObj is Map<Object?, Object?>) {
      final variants = thumbObj['variants'];
      if (variants is Map<Object?, Object?>) {
        thumbUrl = (variants['card720'] ?? variants['thumb320'] ?? variants['full1440'])
            ?.toString();
      } else {
        thumbUrl = (thumbObj['thumbnailUrl'] ?? thumbObj['url'])?.toString();
      }
    }
    thumbUrl ??= (item['thumbnailUrl'] ?? item['coverUrl'] ?? item['imageUrl'])
        ?.toString();

    final locality = _readText(item['localityName'] ?? item['locality']);
    final district = _readText(item['district']);
    final fullLocality = [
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

  String _formatListingLine(
    Map<String, Object?> item, {
    bool includeDescription = false,
  }) {
    final title = _readText(item['title']) ?? 'Listing';
    final priceObj = item['price'];
    final priceMap = priceObj is Map<Object?, Object?>
        ? Map<String, Object?>.from(priceObj)
        : null;
    final rawPrice = priceMap?['amountInr'] ?? item['priceInr'] ?? item['price'] ?? 0;
    final priceInr = rawPrice is num
        ? rawPrice.toInt()
        : int.tryParse(rawPrice.toString()) ?? 0;
    final priceText = priceInr > 0
        ? (priceMap?['formatted']?.toString() ?? InrFormatter.formatExact(priceInr))
        : 'Free';
    final locality = _readText(item['localityName'] ?? item['locality']) ?? '';
    final district = _readText(item['district']) ?? '';
    final areaText = [
      if (locality.isNotEmpty) locality,
      if (district.isNotEmpty &&
          !locality.toLowerCase().contains(district.toLowerCase()))
        district,
    ].join(', ');
    final verdict =
        (item['fairPriceVerdict'] ?? item['priceVerdict'] ?? '')
            .toString()
            .toUpperCase();
    final distanceMeters = item['distanceMeters'] is num
        ? (item['distanceMeters']! as num).toDouble()
        : (item['distanceKm'] is num
            ? (item['distanceKm']! as num).toDouble() * 1000.0
            : double.tryParse(item['distanceMeters']?.toString() ?? ''));
    final distText = distanceMeters != null
        ? '${(distanceMeters / 1000).toStringAsFixed(1)} km away'
        : '';
    final listingType = (item['listingType'] ?? 'SALE').toString().toUpperCase();
    final unitObj = priceMap?['pricePerUnit'] ?? item['pricePerUnit'];
    final unitLabel = item['unitLabel'];
    String unitText = '';
    if (unitObj is Map<Object?, Object?>) {
      final formattedUnit = unitObj['formatted']?.toString();
      if (formattedUnit != null && formattedUnit.isNotEmpty) {
        unitText = ' ($formattedUnit)';
      }
    } else if (unitObj is num && unitObj > 0 && unitLabel != null) {
      unitText = ' (${InrFormatter.formatExact(unitObj.round())}/$unitLabel)';
    }

    final publicCode = _readText(item['publicCode']);
    final cardSpecs = item['cardSpecs'];
    final specsList = <String>[];
    if (cardSpecs is List<Object?>) {
      for (final spec in cardSpecs.take(3)) {
        if (spec is Map<Object?, Object?>) {
          final k = spec['label']?.toString();
          final v = spec['valueText']?.toString();
          if (k != null && v != null && v.isNotEmpty) {
            specsList.add('$k: $v');
          }
        }
      }
    }

    final parts = <String>[
      '"$title"',
      if (publicCode != null && publicCode.isNotEmpty) 'ref:$publicCode',
      '$priceText$unitText',
      listingType,
      if (areaText.isNotEmpty) areaText,
      if (distText.isNotEmpty) distText,
      if (verdict.isNotEmpty && verdict != 'UNKNOWN') 'verdict: $verdict',
      if (specsList.isNotEmpty) specsList.join(', '),
    ];
    final line = parts.join(' | ');
    if (includeDescription) {
      final desc = _readText(item['description']);
      if (desc != null && desc.isNotEmpty) {
        final shortDesc = desc.length > 300 ? '${desc.substring(0, 300)}...' : desc;
        return '$line\n   Description: $shortDesc';
      }
    }
    return line;
  }

  String? _readText(Object? raw) {
    return switch (raw) {
      final String s when s.trim().isNotEmpty => s.trim(),
      final Map<Object?, Object?> m =>
        (m['en'] ?? m['name'] ?? m['ml'])?.toString().trim(),
      _ => null,
    };
  }
}

/// Provider for the on-device RAG grounder.
final assistantRagGrounderProvider = Provider<AssistantRagGrounder>((ref) {
  return AssistantRagGrounder(ref.watch(apiDioProvider));
});

/// Resolves live GPS, active filter scope, active mode, and basic user info.
Future<AssistantLiveContext> resolveAssistantLiveContext(
  Ref ref, {
  required String fallbackModeKey,
  required String localeCode,
  double? stateLat,
  double? stateLng,
  String? stateLocality,
}) async {
  final filter = ref.read(discoveryFilterProvider);
  final activeMode = ref.read(activeModeProvider);
  final locService = ref.read(locationServiceProvider);
  final authUser = ref.read(authStateProvider).userOrNull;

  double? lat = stateLat;
  double? lng = stateLng;
  String? locality = stateLocality;

  if (lat == null || lng == null) {
    final existingFix = locService.lastGpsResolution ?? locService.lastResolution;
    if (existingFix != null) {
      lat = existingFix.position.latitude;
      lng = existingFix.position.longitude;
      locality ??= existingFix.localityLabel;
    } else {
      try {
        final freshFix = await locService
            .acquireCurrentFix()
            .timeout(const Duration(seconds: 4));
        lat = freshFix.position.latitude;
        lng = freshFix.position.longitude;
        locality ??= freshFix.localityLabel;
      } on Object {
        // Fallback to active discovery filter center
        lat = filter.center.latitude;
        lng = filter.center.longitude;
        locality ??= filter.localityName ??
            inferLocalityForPosition(LatLng(lat, lng)).localityLabel;
      }
    }
  } else if (locality == null || locality.isEmpty) {
    locality = inferLocalityForPosition(LatLng(lat, lng)).localityLabel;
  }

  final effectiveMode = (fallbackModeKey.isNotEmpty && fallbackModeKey != 'all')
      ? fallbackModeKey
      : activeMode.wireKey;

  final rawName = authUser?.displayName.trim();
  final userName = (rawName != null && rawName.isNotEmpty) ? rawName : null;

  return AssistantLiveContext(
    modeKey: effectiveMode,
    localeCode: localeCode,
    radiusKm: filter.radiusKm,
    geoScope: filter.geoScope,
    selectedState: filter.selectedState,
    latitude: lat,
    longitude: lng,
    localityLabel: locality,
    userDisplayName: userName,
    userVerified: authUser?.phoneVerified ?? false,
  );
}
