/// Canonical `GoRouter` route constants, builders, redirect aliases, and guard
/// predicates (`00 §12`, `DEC-001 PCC-12-Flutter`, `07 §4.2–4.3`).
abstract final class RoutePaths {
  // ---------------------------------------------------------------------------
  // Bootstrap & System Gates (07 §4.2–4.3)
  // ---------------------------------------------------------------------------
  static const String splash = '/splash';
  static const String onboarding = '/onboarding';
  static const String forceUpdate = '/force-update';
  static const String suspended = '/suspended';

  // ---------------------------------------------------------------------------
  // Auth (00 §12, DEC-001 PCC-12-Flutter)
  // ---------------------------------------------------------------------------
  static const String login = '/login';
  static const String loginOtp = '/login/otp';

  // ---------------------------------------------------------------------------
  // 5 Persistent Bottom-Nav Shell Branches (00 §12)
  // ---------------------------------------------------------------------------
  static const String explore = '/explore';
  static const String browse = '/browse';
  static const String sell = '/sell';
  static const String deals = '/deals';
  static const String me = '/me';

  static const List<String> bottomTabBranches = <String>[
    'explore',
    'browse',
    'sell',
    'deals',
    'me',
  ];

  // ---------------------------------------------------------------------------
  // Discovery, Search, Listing, Compare & Seller (00 §12, DEC-001 PCC-12-Flutter)
  // ---------------------------------------------------------------------------
  static const String search = '/search';
  static const String searchImage = '/search/image';
  static const String listingDetailPattern = '/listing/:id';
  static const String listingGalleryPattern = '/listing/:id/gallery';
  static const String compare = '/compare';
  static const String sellerProfilePattern = '/seller/:id';
  static const String assistant = '/assistant';

  // ---------------------------------------------------------------------------
  // Sell, Deals & HITL Agent Actions (00 §12)
  // ---------------------------------------------------------------------------
  static const String sellDraftPattern = '/sell/draft/:id';
  static const String dealThreadPattern = '/deals/:conversationId';
  static const String agentActionsInbox = '/inbox/agent-actions';

  // ---------------------------------------------------------------------------
  // Account, Saved, Alerts, AI Connect, Verification, Settings & Notifications (00 §12)
  // ---------------------------------------------------------------------------
  static const String meListings = '/me/listings';
  static const String meReferrals = '/me/referrals';
  static const String meSaved = '/me/saved';
  static const String meAlerts = '/me/alerts';
  static const String meAi = '/me/ai';
  static const String meVerification = '/me/verification';
  static const String meSettings = '/me/settings';
  static const String settingsHelp = '/settings/help';
  static const String notifications = '/notifications';

  // ---------------------------------------------------------------------------
  // Canonical Redirect Alias Map (07 §4.2, DEC-001 PCC-12-Flutter)
  // ---------------------------------------------------------------------------
  static const Map<String, String> redirectAliases = <String, String>{
    '/auth/login': login,
    '/auth/otp': loginOtp,
    '/deals/agent-actions': agentActionsInbox,
    '/agent-actions': agentActionsInbox,
    '/actions': agentActionsInbox,
    '/me/connect-ai': meAi,
    '/me/notifications': notifications,
  };

  // ---------------------------------------------------------------------------
  // Exact Static Route Set
  // ---------------------------------------------------------------------------
  static const Set<String> staticRoutes = <String>{
    splash,
    onboarding,
    forceUpdate,
    suspended,
    login,
    loginOtp,
    explore,
    browse,
    search,
    searchImage,
    compare,
    sell,
    deals,
    agentActionsInbox,
    me,
    meListings,
    meReferrals,
    meSaved,
    meAlerts,
    meAi,
    meVerification,
    meSettings,
    settingsHelp,
    notifications,
    assistant,
  };

  // ---------------------------------------------------------------------------
  // Typed Route Builders
  // ---------------------------------------------------------------------------
  static String listingDetail(String id) =>
      '/listing/${Uri.encodeComponent(id)}';

  static String listingGallery(String id, {int? index}) {
    final base = '/listing/${Uri.encodeComponent(id)}/gallery';
    return index != null ? '$base?index=$index' : base;
  }

  static String compareWithIds(Iterable<String> ids) {
    final joined = ids.map((id) => id.trim()).where((id) => id.isNotEmpty).join(',');
    if (joined.isEmpty) {
      return compare;
    }
    return '$compare?ids=${Uri.encodeQueryComponent(joined)}';
  }

  static String sellerProfile(String id) =>
      '/seller/${Uri.encodeComponent(id)}';

  static String sellDraft(String id) =>
      '/sell/draft/${Uri.encodeComponent(id)}';

  static String dealThread(String conversationId) =>
      '/deals/${Uri.encodeComponent(conversationId)}';

  static String loginWithFrom(String? fromRoute) {
    if (fromRoute == null || fromRoute.trim().isEmpty) {
      return login;
    }
    return '$login?from=${Uri.encodeQueryComponent(fromRoute)}';
  }

  /// Resolves a redirect alias path (e.g. `/me/connect-ai` -> `/me/ai`,
  /// `/conversations/:id` -> `/deals/:id`, `/listings/:id` -> `/listing/:id`,
  /// `/actions/:id` -> `/inbox/agent-actions`) if one matches [cleanPath],
  /// otherwise returns [cleanPath] unchanged.
  static String resolveAlias(String cleanPath) {
    final direct = redirectAliases[cleanPath];
    if (direct != null) {
      return direct;
    }

    final segments = cleanPath
        .split('/')
        .where((s) => s.isNotEmpty)
        .toList(growable: false);

    if (segments.length == 2) {
      final head = segments[0].toLowerCase();
      final id = segments[1];
      if (head == 'conversations' || head == 'chat' || head == 'chats') {
        return '/deals/$id';
      }
      if (head == 'listings') {
        return '/listing/$id';
      }
      if (head == 'actions' || head == 'agent-actions') {
        return agentActionsInbox;
      }
    }

    if (segments.length == 3 &&
        segments[0].toLowerCase() == 'post' &&
        segments[1].toLowerCase() == 'draft') {
      return '/sell/draft/${segments[2]}';
    }

    return cleanPath;
  }

  /// Returns `true` if [cleanPath] (without query string, already alias-resolved)
  /// matches a known canonical Sell-Ox route pattern.
  static bool isKnownCanonicalPath(String cleanPath) {
    if (staticRoutes.contains(cleanPath)) {
      return true;
    }

    final segments = cleanPath
        .split('/')
        .where((s) => s.isNotEmpty)
        .toList(growable: false);

    // /listing/:id
    if (segments.length == 2 && segments[0] == 'listing') {
      return true;
    }
    // /listing/:id/gallery
    if (segments.length == 3 &&
        segments[0] == 'listing' &&
        segments[2] == 'gallery') {
      return true;
    }
    // /seller/:id
    if (segments.length == 2 && segments[0] == 'seller') {
      return true;
    }
    // /sell/draft/:id
    if (segments.length == 3 &&
        segments[0] == 'sell' &&
        segments[1] == 'draft') {
      return true;
    }
    // /deals/:conversationId
    if (segments.length == 2 && segments[0] == 'deals') {
      return true;
    }

    return false;
  }

  /// Returns `true` when [matchedLocation] requires an authenticated user
  /// (`07 §4.2–4.3`, `08 §0 #6`).
  ///
  /// Note: `/me` renders a guest teaser card when unauthenticated (`07 §4.2`),
  /// while sub-routes `/me/listings`, `/me/saved`, `/me/alerts`, `/me/ai`, and
  /// `/me/verification` require authentication.
  static bool isProtected(String matchedLocation) {
    final rawPath = Uri.tryParse(matchedLocation)?.path ?? matchedLocation;
    final path = resolveAlias(rawPath);

    if (path == sell ||
        path.startsWith('/sell/draft/') ||
        path == deals ||
        path.startsWith('/deals/') ||
        path == agentActionsInbox ||
        path == meListings ||
        path == meReferrals ||
        path == meSaved ||
        path == meAlerts ||
        path == meAi ||
        path == meVerification ||
        path == notifications) {
      return true;
    }
    return false;
  }
}

