import { z } from 'zod';
import { LanguageSchema, ModeKeySchema } from './enums.js';

// ============================================================================
// Canonical Analytics Event Taxonomy (01 §10.1–§10.12, DEC-001 PCC-16-Analytics)
// ============================================================================

export const ANALYTICS_EVENTS = {
  // 10.2 Auth & Onboarding (7)
  ONBOARDING_STARTED: 'onboarding_started',
  ONBOARDING_LOCATION_DECIDED: 'onboarding_location_decided',
  ONBOARDING_COMPLETED: 'onboarding_completed',
  AUTH_OTP_REQUESTED: 'auth_otp_requested',
  AUTH_LOGIN_SUCCEEDED: 'auth_login_succeeded',
  AUTH_LOGIN_FAILED: 'auth_login_failed',
  AUTH_LOGGED_OUT: 'auth_logged_out',

  // 10.3 Mode System (2)
  MODE_SELECTOR_OPENED: 'mode_selector_opened',
  MODE_SWITCHED: 'mode_switched',

  // 10.4 Explore / Map (8)
  EXPLORE_MAP_LOADED: 'explore_map_loaded',
  EXPLORE_AREA_SEARCHED: 'explore_area_searched',
  EXPLORE_RADIUS_CHANGED: 'explore_radius_changed',
  EXPLORE_TRAVEL_MODE_CHANGED: 'explore_travel_mode_changed',
  EXPLORE_PIN_SELECTED: 'explore_pin_selected',
  EXPLORE_CAROUSEL_SWIPED: 'explore_carousel_swiped',
  EXPLORE_LASSO_DRAWN: 'explore_lasso_drawn',
  EXPLORE_LAYER_TOGGLED: 'explore_layer_toggled',

  // 10.5 Search, Browse & Compare (6)
  SEARCH_SUBMITTED: 'search_submitted',
  SEARCH_ZERO_RESULTS: 'search_zero_results',
  BROWSE_FACETS_APPLIED: 'browse_facets_applied',
  BROWSE_LAYOUT_TOGGLED: 'browse_layout_toggled',
  COMPARE_ITEM_ADDED: 'compare_item_added',
  COMPARE_VIEWED: 'compare_viewed',

  // 10.6 Listing Detail & Q&A (6)
  LISTING_VIEWED: 'listing_viewed',
  LISTING_GALLERY_OPENED: 'listing_gallery_opened',
  LISTING_PRICE_WHY_OPENED: 'listing_price_why_opened',
  LISTING_SHARED: 'listing_shared',
  LISTING_QUESTION_ASKED: 'listing_question_asked',
  LISTING_QUESTION_ANSWERED: 'listing_question_answered',

  // 10.7 Sell Wizard & Media (7)
  SELL_STARTED: 'sell_started',
  SELL_MEDIA_UPLOADED: 'sell_media_uploaded',
  SELL_AI_DRAFT_REQUESTED: 'sell_ai_draft_requested',
  SELL_AI_DRAFT_APPLIED: 'sell_ai_draft_applied',
  SELL_STEP_COMPLETED: 'sell_step_completed',
  LISTING_PUBLISHED: 'listing_published',
  LISTING_STATUS_UPDATED: 'listing_status_updated',

  // 10.8 Chat, Offers, Calls & Visits (8)
  CHAT_STARTED: 'chat_started',
  CHAT_MESSAGE_SENT: 'chat_message_sent',
  OFFER_CREATED: 'offer_created',
  OFFER_RESPONDED: 'offer_responded',
  MASKED_CALL_INITIATED: 'masked_call_initiated',
  VISIT_SCHEDULED: 'visit_scheduled',
  VISIT_UPDATED: 'visit_updated',
  DEAL_REVIEW_SUBMITTED: 'deal_review_submitted',

  // 10.9 Watchlist, Saved Searches & Notifications (3)
  LISTING_WATCHED: 'listing_watched',
  SAVED_SEARCH_CREATED: 'saved_search_created',
  NOTIFICATION_OPENED: 'notification_opened',

  // 10.10 MCP, Connect-your-AI, Assistant & Agent Actions (6)
  MCP_TOKEN_CREATED: 'mcp_token_created',
  MCP_OAUTH_AUTHORIZED: 'mcp_oauth_authorized',
  MCP_TOOL_CALLED: 'mcp_tool_called',
  ASSISTANT_MESSAGE_SENT: 'assistant_message_sent',
  AGENT_ACTION_CREATED: 'agent_action_created',
  AGENT_ACTION_RESOLVED: 'agent_action_resolved',

  // 10.11 Boost & Monetisation (3)
  BOOST_CHECKOUT_STARTED: 'boost_checkout_started',
  BOOST_ACTIVATED: 'boost_activated',
  PROMOTED_LISTING_IMPRESSED: 'promoted_listing_impressed',

  // 10.12 Trust, Safety & Moderation (5)
  REPORT_SUBMITTED: 'report_submitted',
  USER_BLOCKED: 'user_blocked',
  RISK_SIGNAL_TRIGGERED: 'risk_signal_triggered',
  CHAT_WARNING_SHOWN: 'chat_warning_shown',
  MODERATION_ACTION_TAKEN: 'moderation_action_taken',
} as const;

export const ANALYTICS_EVENT_NAMES = [
  ANALYTICS_EVENTS.ONBOARDING_STARTED,
  ANALYTICS_EVENTS.ONBOARDING_LOCATION_DECIDED,
  ANALYTICS_EVENTS.ONBOARDING_COMPLETED,
  ANALYTICS_EVENTS.AUTH_OTP_REQUESTED,
  ANALYTICS_EVENTS.AUTH_LOGIN_SUCCEEDED,
  ANALYTICS_EVENTS.AUTH_LOGIN_FAILED,
  ANALYTICS_EVENTS.AUTH_LOGGED_OUT,
  ANALYTICS_EVENTS.MODE_SELECTOR_OPENED,
  ANALYTICS_EVENTS.MODE_SWITCHED,
  ANALYTICS_EVENTS.EXPLORE_MAP_LOADED,
  ANALYTICS_EVENTS.EXPLORE_AREA_SEARCHED,
  ANALYTICS_EVENTS.EXPLORE_RADIUS_CHANGED,
  ANALYTICS_EVENTS.EXPLORE_TRAVEL_MODE_CHANGED,
  ANALYTICS_EVENTS.EXPLORE_PIN_SELECTED,
  ANALYTICS_EVENTS.EXPLORE_CAROUSEL_SWIPED,
  ANALYTICS_EVENTS.EXPLORE_LASSO_DRAWN,
  ANALYTICS_EVENTS.EXPLORE_LAYER_TOGGLED,
  ANALYTICS_EVENTS.SEARCH_SUBMITTED,
  ANALYTICS_EVENTS.SEARCH_ZERO_RESULTS,
  ANALYTICS_EVENTS.BROWSE_FACETS_APPLIED,
  ANALYTICS_EVENTS.BROWSE_LAYOUT_TOGGLED,
  ANALYTICS_EVENTS.COMPARE_ITEM_ADDED,
  ANALYTICS_EVENTS.COMPARE_VIEWED,
  ANALYTICS_EVENTS.LISTING_VIEWED,
  ANALYTICS_EVENTS.LISTING_GALLERY_OPENED,
  ANALYTICS_EVENTS.LISTING_PRICE_WHY_OPENED,
  ANALYTICS_EVENTS.LISTING_SHARED,
  ANALYTICS_EVENTS.LISTING_QUESTION_ASKED,
  ANALYTICS_EVENTS.LISTING_QUESTION_ANSWERED,
  ANALYTICS_EVENTS.SELL_STARTED,
  ANALYTICS_EVENTS.SELL_MEDIA_UPLOADED,
  ANALYTICS_EVENTS.SELL_AI_DRAFT_REQUESTED,
  ANALYTICS_EVENTS.SELL_AI_DRAFT_APPLIED,
  ANALYTICS_EVENTS.SELL_STEP_COMPLETED,
  ANALYTICS_EVENTS.LISTING_PUBLISHED,
  ANALYTICS_EVENTS.LISTING_STATUS_UPDATED,
  ANALYTICS_EVENTS.CHAT_STARTED,
  ANALYTICS_EVENTS.CHAT_MESSAGE_SENT,
  ANALYTICS_EVENTS.OFFER_CREATED,
  ANALYTICS_EVENTS.OFFER_RESPONDED,
  ANALYTICS_EVENTS.MASKED_CALL_INITIATED,
  ANALYTICS_EVENTS.VISIT_SCHEDULED,
  ANALYTICS_EVENTS.VISIT_UPDATED,
  ANALYTICS_EVENTS.DEAL_REVIEW_SUBMITTED,
  ANALYTICS_EVENTS.LISTING_WATCHED,
  ANALYTICS_EVENTS.SAVED_SEARCH_CREATED,
  ANALYTICS_EVENTS.NOTIFICATION_OPENED,
  ANALYTICS_EVENTS.MCP_TOKEN_CREATED,
  ANALYTICS_EVENTS.MCP_OAUTH_AUTHORIZED,
  ANALYTICS_EVENTS.MCP_TOOL_CALLED,
  ANALYTICS_EVENTS.ASSISTANT_MESSAGE_SENT,
  ANALYTICS_EVENTS.AGENT_ACTION_CREATED,
  ANALYTICS_EVENTS.AGENT_ACTION_RESOLVED,
  ANALYTICS_EVENTS.BOOST_CHECKOUT_STARTED,
  ANALYTICS_EVENTS.BOOST_ACTIVATED,
  ANALYTICS_EVENTS.PROMOTED_LISTING_IMPRESSED,
  ANALYTICS_EVENTS.REPORT_SUBMITTED,
  ANALYTICS_EVENTS.USER_BLOCKED,
  ANALYTICS_EVENTS.RISK_SIGNAL_TRIGGERED,
  ANALYTICS_EVENTS.CHAT_WARNING_SHOWN,
  ANALYTICS_EVENTS.MODERATION_ACTION_TAKEN,
] as const;

export const AnalyticsEventNameSchema = z.enum(ANALYTICS_EVENT_NAMES);
export type AnalyticsEventName = z.infer<typeof AnalyticsEventNameSchema>;

export const AnalyticsPlatformSchema = z.enum([
  'android',
  'ios',
  'mcp',
  'admin_web',
]);
export type AnalyticsPlatform = z.infer<typeof AnalyticsPlatformSchema>;
export const AnalyticsPlatform = AnalyticsPlatformSchema.enum;

export const AnalyticsDistrictSchema = z.enum([
  'Thiruvananthapuram',
  'Ernakulam',
  'other',
]);
export type AnalyticsDistrict = z.infer<typeof AnalyticsDistrictSchema>;
export const AnalyticsDistrict = AnalyticsDistrictSchema.enum;

// ============================================================================
// Zero-PII Analytics Envelope (01 §10.1: NEVER send phone, email, exact
// coordinates, OTP codes, secrets, or raw chat message body text!)
// ============================================================================

export const FORBIDDEN_ANALYTICS_PII_KEYS = [
  'phone',
  'phonee164',
  'phone_e164',
  'phonenumber',
  'phone_number',
  'mobile',
  'email',
  'emailaddress',
  'email_address',
  'otp',
  'otpcode',
  'otp_code',
  'password',
  'secret',
  'token',
  'rawtoken',
  'raw_token',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'location',
  'exactlocation',
  'exact_location',
  'privatelocation',
  'private_location',
  'lat',
  'lng',
  'latitude',
  'longitude',
  'coordinates',
  'messagebody',
  'message_body',
  'chatbody',
  'chat_body',
  'bodytext',
  'body_text',
  'aadhaar',
  'pan',
  'govtid',
  'govt_id',
] as const;

const FORBIDDEN_PII_KEY_SET = new Set<string>(FORBIDDEN_ANALYTICS_PII_KEYS);
const EMAIL_VALUE_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const RAW_PHONE_VALUE_REGEX = /^(?:\+?[1-9]\d{9,14}|[6-9]\d{9})$/;

function normalizeAnalyticsKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '');
}

function detectPiiViolations(
  value: unknown,
  currentPath: (string | number)[],
  ctx: z.RefinementCtx,
  depth = 0,
): void {
  if (depth > 8 || value === null || value === undefined) {
    return;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (EMAIL_VALUE_REGEX.test(trimmed)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: currentPath,
        message: 'Analytics payload must never contain email addresses (PII)',
      });
    } else if (RAW_PHONE_VALUE_REGEX.test(trimmed.replace(/[\s()-]/g, ''))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: currentPath,
        message: 'Analytics payload must never contain raw phone numbers (PII)',
      });
    }
    return;
  }

  if (Array.isArray(value)) {
    for (let idx = 0; idx < value.length; idx += 1) {
      detectPiiViolations(value[idx], [...currentPath, idx], ctx, depth + 1);
    }
    return;
  }

  if (typeof value === 'object') {
    for (const [key, childVal] of Object.entries(
      value as Record<string, unknown>,
    )) {
      const normalized = normalizeAnalyticsKey(key);
      const compact = normalized.replace(/_/g, '');
      if (
        FORBIDDEN_PII_KEY_SET.has(normalized) ||
        FORBIDDEN_PII_KEY_SET.has(compact)
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: [...currentPath, key],
          message: `Forbidden PII/private field '${key}' is not permitted in analytics events (01 §10.1)`,
        });
      }
      detectPiiViolations(childVal, [...currentPath, key], ctx, depth + 1);
    }
  }
}

export const AnalyticsEnvelopeSchema = z
  .object({
    event_name: AnalyticsEventNameSchema,
    event_version: z.literal(1).default(1),
    timestamp_utc: z.string().datetime(),
    session_id: z.string().uuid(),
    actor_id: z.string().min(1).max(128),
    platform: AnalyticsPlatformSchema,
    app_version: z.string().min(1).max(64),
    language: LanguageSchema,
    active_mode: ModeKeySchema,
    district: AnalyticsDistrictSchema,
    properties: z.record(z.string(), z.unknown()).default({}),
  })
  .strict()
  .superRefine((envelope, ctx) => {
    detectPiiViolations(envelope.actor_id, ['actor_id'], ctx);
    detectPiiViolations(envelope.properties, ['properties'], ctx);
  });

export type AnalyticsEnvelope = z.infer<typeof AnalyticsEnvelopeSchema>;
