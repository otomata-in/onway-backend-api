/// Canonical REST API path constants and builders (`00 §7`, `DEC-001`, `04 §2`).
///
/// All domain routes include the `/v1` prefix while infrastructure probes
/// (`/health`, `/healthz`, `/readyz`) live at the origin root. Use
/// [Endpoints.normalizeBaseUrl] when configuring `Dio.options.baseUrl` from
/// `AppEnv.apiBaseUrl` so trailing `/v1` segments are not duplicated.
abstract final class Endpoints {
  /// Strips a trailing `/` and trailing `/v1` suffix from [rawBaseUrl] so root
  /// probes (`/health`, `/readyz`) and `/v1/*` paths resolve cleanly on the
  /// same `Dio` instance.
  static String normalizeBaseUrl(String rawBaseUrl) {
    var trimmed = rawBaseUrl.trim();
    while (trimmed.endsWith('/')) {
      trimmed = trimmed.substring(0, trimmed.length - 1);
    }
    if (trimmed.endsWith('/v1')) {
      trimmed = trimmed.substring(0, trimmed.length - 3);
    }
    return trimmed;
  }

  static String _seg(String value) => Uri.encodeComponent(value);

  // ---------------------------------------------------------------------------
  // Health & Bootstrap Meta (00 §7, DEC-001 PCC-07-Routes)
  // ---------------------------------------------------------------------------
  static const String health = '/health';
  static const String healthz = '/healthz';
  static const String readyz = '/readyz';
  static const String metaVersion = '/v1/meta/version';

  // ---------------------------------------------------------------------------
  // Auth (00 §7)
  // ---------------------------------------------------------------------------
  static const String authOtpRequest = '/v1/auth/otp/request';
  static const String authOtpVerify = '/v1/auth/otp/verify';
  static const String authGoogle = '/v1/auth/google';
  static const String authRefresh = '/v1/auth/refresh';
  static const String authLogout = '/v1/auth/logout';

  // ---------------------------------------------------------------------------
  // Me & Profile (00 §7, DEC-001 REC-03 / PCC-07-Routes)
  // ---------------------------------------------------------------------------
  static const String me = '/v1/me';
  static const String meDevices = '/v1/me/devices';
  static String meDevice(String id) => '/v1/me/devices/${_seg(id)}';
  static const String meListings = '/v1/me/listings';
  static const String meStats = '/v1/me/stats';
  static const String meAnalytics = '/v1/me/analytics';
  static const String meVerifications = '/v1/me/verifications';
  static const String meBlocks = '/v1/me/blocks';
  static const String meBoosts = '/v1/me/boosts';
  static const String meReferrals = '/v1/me/referrals';
  static const String meReferralsClaim = '/v1/me/referrals/claim';
  static const String meExport = '/v1/me/export';
  static String meExportJob(String jobId) => '/v1/me/export/${_seg(jobId)}';
  static const String meAppeals = '/v1/me/appeals';

  // ---------------------------------------------------------------------------
  // Referrals & Free Boosts
  // ---------------------------------------------------------------------------
  static String referralCodeLookup(String code) =>
      '/v1/referrals/code/${_seg(code)}';

  // ---------------------------------------------------------------------------
  // Verification (DEC-001 REC-03, 04 §2.9)
  // ---------------------------------------------------------------------------
  static const String verificationPhoneRequest = '/v1/verification/phone/request';
  static const String verificationPhoneVerify = '/v1/verification/phone/verify';
  static const String verificationEmailRequest = '/v1/verification/email/request';
  static const String verificationEmailVerify = '/v1/verification/email/verify';
  static const String verificationGovtId = '/v1/verification/govt-id/init';
  static const String verificationGovtIdStatus = '/v1/verification/govt-id/status';
  static const String verificationDealerSubmit = '/v1/verification/dealer/submit';
  static const String verificationDealerStatus = '/v1/verification/dealer/status';

  // ---------------------------------------------------------------------------
  // Config, Modes, Categories & Localities (00 §7)
  // ---------------------------------------------------------------------------
  static const String modes = '/v1/modes';
  static const String categories = '/v1/categories';
  static String categorySchema(String key) => '/v1/categories/${_seg(key)}/schema';
  static const String localitiesSearch = '/v1/localities/search';

  // ---------------------------------------------------------------------------
  // Feed, Listings & Q&A (00 §7, DEC-001 REC-05 / PCC-07-Routes)
  // ---------------------------------------------------------------------------
  static const String feed = '/v1/feed';
  static const String listings = '/v1/listings';
  static const String listingsBatchDrafts = '/v1/listings/batch-draft';
  static const String listingsCompare = '/v1/listings/compare';
  static String listing(String id) => '/v1/listings/${_seg(id)}';
  static String listingPublish(String id) => '/v1/listings/${_seg(id)}/publish';
  static String listingPause(String id) => '/v1/listings/${_seg(id)}/pause';
  static String listingMarkSold(String id) => '/v1/listings/${_seg(id)}/mark-sold';
  static String listingReserve(String id) => '/v1/listings/${_seg(id)}/reserve';
  static String listingDuplicate(String id) => '/v1/listings/${_seg(id)}/duplicate';
  static String listingReleaseReservation(String id) =>
      '/v1/listings/${_seg(id)}/release-reservation';
  static String listingRenew(String id) => '/v1/listings/${_seg(id)}/renew';
  static String listingSimilar(String id) => '/v1/listings/${_seg(id)}/similar';
  static String listingInspection(String id) =>
      '/v1/listings/${_seg(id)}/inspection';
  static String listingPriceHistory(String id) =>
      '/v1/listings/${_seg(id)}/price-history';
  static String listingPriceInsight(String id) =>
      '/v1/listings/${_seg(id)}/price-insight';
  static String listingAnalytics(String id) => '/v1/listings/${_seg(id)}/analytics';
  static String listingView(String id) => '/v1/listings/${_seg(id)}/view';
  static String listingBoost(String id) => '/v1/listings/${_seg(id)}/boost';
  static String listingMediaOrder(String id) =>
      '/v1/listings/${_seg(id)}/media/order';
  static String listingQuestions(String id) => '/v1/listings/${_seg(id)}/questions';
  static String questionAnswer(String questionId) =>
      '/v1/questions/${_seg(questionId)}/answer';

  // ---------------------------------------------------------------------------
  // Media (00 §7)
  // ---------------------------------------------------------------------------
  static const String mediaUploadUrl = '/v1/media/upload-url';
  static String mediaComplete(String id) => '/v1/media/${_seg(id)}/complete';
  static String media(String id) => '/v1/media/${_seg(id)}';

  // ---------------------------------------------------------------------------
  // Search & Map (00 §7)
  // ---------------------------------------------------------------------------
  static const String search = '/v1/search';
  static const String searchParse = '/v1/search/parse';
  static const String searchImage = '/v1/search/image';
  static const String mapListings = '/v1/map/listings';
  static const String mapHeatmap = '/v1/map/heatmap';

  // ---------------------------------------------------------------------------
  // Watchlist & Saved Searches (00 §7)
  // ---------------------------------------------------------------------------
  static const String watchlist = '/v1/watchlist';
  static String watchlistItem(String listingId) =>
      '/v1/watchlist/${_seg(listingId)}';
  static const String savedSearches = '/v1/saved-searches';
  static String savedSearch(String id) => '/v1/saved-searches/${_seg(id)}';

  // ---------------------------------------------------------------------------
  // Conversations, Offers, Visits & Reviews (00 §7)
  // ---------------------------------------------------------------------------
  static const String conversations = '/v1/conversations';
  static String conversation(String id) => '/v1/conversations/${_seg(id)}';
  static String conversationMessages(String id) =>
      '/v1/conversations/${_seg(id)}/messages';
  static String conversationRead(String id) => '/v1/conversations/${_seg(id)}/read';
  static String conversationArchive(String id) =>
      '/v1/conversations/${_seg(id)}/archive';
  static String conversationCall(String id) => '/v1/conversations/${_seg(id)}/call';
  static String conversationOffers(String id) =>
      '/v1/conversations/${_seg(id)}/offers';
  static String conversationVisits(String id) =>
      '/v1/conversations/${_seg(id)}/visits';
  static String conversationReview(String id) =>
      '/v1/conversations/${_seg(id)}/review';

  static String offerAccept(String id) => '/v1/offers/${_seg(id)}/accept';
  static String offerDecline(String id) => '/v1/offers/${_seg(id)}/decline';
  static String offerCounter(String id) => '/v1/offers/${_seg(id)}/counter';
  static String offerWithdraw(String id) => '/v1/offers/${_seg(id)}/withdraw';

  static String visitConfirm(String id) => '/v1/visits/${_seg(id)}/confirm';
  static String visitReschedule(String id) => '/v1/visits/${_seg(id)}/reschedule';
  static String visitCancel(String id) => '/v1/visits/${_seg(id)}/cancel';
  static String visitComplete(String id) => '/v1/visits/${_seg(id)}/complete';
  static const String safeMeetSpots = '/v1/safe-meet-spots';

  // ---------------------------------------------------------------------------
  // Public Users, Blocks, Reports & Grievances (00 §7, DEC-001 PCC-07-Routes)
  // ---------------------------------------------------------------------------
  static String user(String id) => '/v1/users/${_seg(id)}';
  static String userListings(String id) => '/v1/users/${_seg(id)}/listings';
  static String userReviews(String id) => '/v1/users/${_seg(id)}/reviews';
  static String userBlock(String id) => '/v1/users/${_seg(id)}/block';
  static const String reports = '/v1/reports';
  static const String grievances = '/v1/grievances';
  static const String appFeedback = '/v1/app-feedback';

  // ---------------------------------------------------------------------------
  // Notifications (00 §7)
  // ---------------------------------------------------------------------------
  static const String notifications = '/v1/notifications';
  static const String notificationsRead = '/v1/notifications/read';
  static const String notificationsUnreadCount = '/v1/notifications/unread-count';

  // ---------------------------------------------------------------------------
  // Intelligence & AI (00 §7, DEC-001 PCC-07-Routes)
  // ---------------------------------------------------------------------------
  static const String intelPriceEstimate = '/v1/intel/price-estimate';
  static const String intelMarketStats = '/v1/intel/market-stats';
  static const String intelPriceTrend = '/v1/intel/price-trend';
  static const String aiListingDraft = '/v1/ai/listing-draft';
  static String aiJob(String id) => '/v1/ai/jobs/${_seg(id)}';
  static const String aiChat = '/v1/ai/chat';

  // ---------------------------------------------------------------------------
  // Agent Actions & AI Connect (00 §7, DEC-001 PCC-07-Routes)
  // ---------------------------------------------------------------------------
  static const String agentActions = '/v1/agent-actions';
  static String agentAction(String id) => '/v1/agent-actions/${_seg(id)}';
  static String agentActionApprove(String id) =>
      '/v1/agent-actions/${_seg(id)}/approve';
  static String agentActionReject(String id) =>
      '/v1/agent-actions/${_seg(id)}/reject';

  static const String meApiTokens = '/v1/me/api-tokens';
  static String meApiToken(String id) => '/v1/me/api-tokens/${_seg(id)}';
  static const String meApiTokensRevokeAll = '/v1/me/api-tokens/revoke-all';
  static const String meMcpActivity = '/v1/me/mcp-activity';
  static const String meMcpClients = '/v1/me/mcp-clients';
  static String meMcpClient(String id) => '/v1/me/mcp-clients/${_seg(id)}';
  static String meMcpClientPolicy(String id) =>
      '/v1/me/mcp-client-policies/${_seg(id)}';
  static const String meMcpStatus = '/v1/me/mcp-status';

  // ---------------------------------------------------------------------------
  // Boosts & Payments (00 §7 — Phase 2)
  // ---------------------------------------------------------------------------
  static const String boostPlans = '/v1/boosts/plans';
  static const String boostsCheckout = '/v1/boosts/checkout';
  static const String boostsRedeemReferral = '/v1/boosts/redeem-referral';
  static const String paymentsWebhook = '/v1/payments/webhook';
}

