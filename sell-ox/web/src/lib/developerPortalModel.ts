import { createHmac, timingSafeEqual } from 'node:crypto';
import {
  FORBIDDEN_PUBLIC_API_LISTING_FIELDS,
  MAX_RESERVATION_HOLD_INR,
  MAX_RESERVATION_HOLD_PCT,
  PUBLIC_API_BASE_PATH,
  PUBLIC_API_KEY_PREFIX_LIVE,
  PUBLIC_API_KEY_PREFIX_SANDBOX,
  PUBLIC_API_SCOPES,
  PUBLIC_API_TIER_LIMITS,
  PUBLIC_OPENAPI_SPEC_VERSION,
  PartnerWebhookEventTypeSchema,
  RESERVATION_COMPLIANCE_ENV_FLAG,
  buildPublicOpenApiDocument,
  computeMaxReservationHoldInr,
  type PartnerWebhookEventType,
  type PublicApiScope,
  type PublicApiTier,
  type PublicApiTierQuotaConfig,
} from '@sellox/contracts';

// ============================================================================
// Public Developer Portal & Partner Integration Model (`P4-DOCS-01`)
//
// Consumes `@sellox/contracts` (`buildPublicOpenApiDocument`, `PUBLIC_API_TIER_LIMITS`,
// `FORBIDDEN_PUBLIC_API_LISTING_FIELDS`, partner & reservation contracts) to render
// the interactive OpenAPI 3.1 explorer, `sx_pub_test_*` sandbox walkthrough,
// MCP parity quickstart, and HMAC-SHA256 webhook signature verification guide.
// ============================================================================

export const PARTNER_WEBHOOK_SIGNATURE_HEADER =
  'X-SellOx-Partner-Signature' as const;
export const PUBLIC_API_KEY_HEADER = 'X-SellOx-Api-Key' as const;

export interface DeveloperOpenApiEndpointSummary {
  readonly id: string;
  readonly method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly path: string;
  readonly operationId: string;
  readonly tag: string;
  readonly summary: string;
  readonly authHeader:
    | typeof PUBLIC_API_KEY_HEADER
    | typeof PARTNER_WEBHOOK_SIGNATURE_HEADER;
  readonly requiredScope: PublicApiScope;
  readonly curlExample: string;
}

export interface DeveloperPortalOpenApiCatalog {
  readonly title: string;
  readonly specVersion: string;
  readonly openApiVersion: string;
  readonly basePath: string;
  readonly servers: readonly {
    readonly url: string;
    readonly description: string;
  }[];
  readonly tags: readonly string[];
  readonly tiers: readonly PublicApiTierQuotaConfig[];
  readonly scopes: readonly PublicApiScope[];
  readonly redactedFields: readonly string[];
  readonly endpoints: readonly DeveloperOpenApiEndpointSummary[];
}

function inferScopeForOperation(
  path: string,
  method: string,
): PublicApiScope {
  if (path.includes('/partners/webhooks')) {
    return 'public:partners:webhooks';
  }
  if (path.includes('/partners/quotes')) {
    return 'public:partners:quotes';
  }
  if (path.includes('/modes') || path.includes('/localities')) {
    return 'public:catalog:read';
  }
  if (method === 'GET' && path.includes('/listings')) {
    return 'public:listings:read';
  }
  return 'public:listings:read';
}

function buildCurlExample(path: string, method: string): string {
  const baseUrl = 'https://api.onwaymarket.in';
  if (path === '/public/v1/listings' && method === 'GET') {
    return [
      `curl -sS "${baseUrl}/public/v1/listings?mode=motors&district=Bengaluru%20Urban&limit=10" \\`,
      `  -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}demo01_replace_with_sandbox_key"`,
    ].join('\n');
  }
  if (path === '/public/v1/listings/{id}' && method === 'GET') {
    return [
      `curl -sS "${baseUrl}/public/v1/listings/SX-TVM2026A" \\`,
      `  -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}demo01_replace_with_sandbox_key"`,
    ].join('\n');
  }
  if (path === '/public/v1/modes' && method === 'GET') {
    return [
      `curl -sS "${baseUrl}/public/v1/modes" \\`,
      `  -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}demo01_replace_with_sandbox_key"`,
    ].join('\n');
  }
  if (path === '/public/v1/localities' && method === 'GET') {
    return [
      `curl -sS "${baseUrl}/public/v1/localities?q=Kozhikode&limit=5" \\`,
      `  -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}demo01_replace_with_sandbox_key"`,
    ].join('\n');
  }
  if (path === '/public/v1/partners/quotes' && method === 'POST') {
    return [
      `curl -sS -X POST "${baseUrl}/public/v1/partners/quotes" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}demo01_replace_with_sandbox_key" \\`,
      `  -d '{"partnerType":"VEHICLE_INSPECTION","listingId":"22222222-2222-4222-8222-222222222201","preferredDate":"2026-12-26T10:00:00.000Z"}'`,
    ].join('\n');
  }
  if (path === '/public/v1/partners/webhooks' && method === 'POST') {
    return [
      `curl -sS -X POST "${baseUrl}/public/v1/partners/webhooks" \\`,
      `  -H "Content-Type: application/json" \\`,
      `  -H "${PARTNER_WEBHOOK_SIGNATURE_HEADER}: <hmac_sha256_hex_digest>" \\`,
      `  -d '{"eventId":"evt_insp_01","eventType":"partner.inspection.report_ready",...}'`,
    ].join('\n');
  }
  return `curl -sS -X ${method} "${baseUrl}${path}" -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}demo01"`;
}

/**
 * Extracts a structured, deterministic catalog directly from the canonical
 * `@sellox/contracts` `buildPublicOpenApiDocument()` OpenAPI 3.1 specification.
 */
export function getDeveloperPortalOpenApiCatalog(): DeveloperPortalOpenApiCatalog {
  const doc = buildPublicOpenApiDocument() as unknown as {
    readonly openapi: string;
    readonly info: { readonly title: string; readonly version: string };
    readonly servers?: readonly {
      readonly url: string;
      readonly description?: string;
    }[];
    readonly tags?: readonly { readonly name: string }[];
    readonly paths: Readonly<
      Record<
        string,
        Readonly<
          Record<
            string,
            {
              readonly operationId?: string;
              readonly summary?: string;
              readonly tags?: readonly string[];
              readonly security?: readonly Record<string, unknown>[];
            }
          >
        >
      >
    >;
  };

  const endpoints: DeveloperOpenApiEndpointSummary[] = [];
  const methodsOrder = ['get', 'post', 'put', 'patch', 'delete'] as const;

  for (const [path, operations] of Object.entries(doc.paths)) {
    for (const methodLower of methodsOrder) {
      const op = operations[methodLower];
      if (!op) {
        continue;
      }
      const methodUpper = methodLower.toUpperCase() as DeveloperOpenApiEndpointSummary['method'];
      const usesWebhookSig =
        op.security?.some((sec) => 'partnerWebhookSignature' in sec) ?? false;
      const operationId = op.operationId ?? `${methodLower}_${path}`;
      const tag = op.tags?.[0] ?? 'Public API';

      endpoints.push({
        id: operationId,
        method: methodUpper,
        path,
        operationId,
        tag,
        summary: op.summary ?? `${methodUpper} ${path}`,
        authHeader: usesWebhookSig
          ? PARTNER_WEBHOOK_SIGNATURE_HEADER
          : PUBLIC_API_KEY_HEADER,
        requiredScope: inferScopeForOperation(path, methodUpper),
        curlExample: buildCurlExample(path, methodUpper),
      });
    }
  }

  const tierOrder: readonly PublicApiTier[] = ['SANDBOX', 'STARTER', 'PARTNER'];

  return {
    title: doc.info.title,
    specVersion: PUBLIC_OPENAPI_SPEC_VERSION,
    openApiVersion: doc.openapi,
    basePath: PUBLIC_API_BASE_PATH,
    servers: (doc.servers ?? []).map((srv) => ({
      url: srv.url,
      description: srv.description ?? srv.url,
    })),
    tags: (doc.tags ?? []).map((t) => t.name),
    tiers: tierOrder.map((t) => PUBLIC_API_TIER_LIMITS[t]),
    scopes: [...PUBLIC_API_SCOPES],
    redactedFields: [...FORBIDDEN_PUBLIC_API_LISTING_FIELDS],
    endpoints,
  };
}

export interface SandboxWalkthroughStep {
  readonly stepNumber: number;
  readonly title: string;
  readonly summary: string;
  readonly codeSnippet: string;
}

export function getSandboxWalkthroughSteps(): readonly SandboxWalkthroughStep[] {
  return [
    {
      stepNumber: 1,
      title: `Issue a SANDBOX key (${PUBLIC_API_KEY_PREFIX_SANDBOX}*)`,
      summary:
        'Create a scoped sandbox credential (30 RPM / 1,000 RPD) from /me/ai or via POST /v1/me/public-api-keys. The full plaintext key is returned once on creation; subsequent reads expose only keyPrefix.',
      codeSnippet: [
        'POST /v1/me/public-api-keys',
        '{',
        '  "name": "India Auto Price Tracker (Sandbox)",',
        '  "tier": "SANDBOX",',
        '  "scopes": ["public:listings:read", "public:catalog:read"]',
        '}',
        `// -> Returns keyPrefix "${PUBLIC_API_KEY_PREFIX_SANDBOX}india01" + one-time plaintextKey`,
      ].join('\n'),
    },
    {
      stepNumber: 2,
      title: 'Query Redacted Public Listings & Pan-India Gazetteer',
      summary:
        'Pass X-SellOx-Api-Key on /public/v1/* calls. Responses enforce strict zero-PII & 250–600m fuzzed publicPoint parity with MCP.',
      codeSnippet: [
        'curl -sS "https://api.onwaymarket.in/public/v1/listings?mode=motors&district=Bengaluru%20Urban&limit=5" \\',
        `  -H "${PUBLIC_API_KEY_HEADER}: ${PUBLIC_API_KEY_PREFIX_SANDBOX}india01_sandbox_example"`,
      ].join('\n'),
    },
    {
      stepNumber: 3,
      title: `Promote to STARTER or PARTNER (${PUBLIC_API_KEY_PREFIX_LIVE}*)`,
      summary:
        'Graduate to STARTER (120 RPM / 10,000 RPD) or verified Movers/Inspection PARTNER (600 RPM / 100,000 RPD + HMAC webhooks).',
      codeSnippet: [
        `// Production live key prefix: ${PUBLIC_API_KEY_PREFIX_LIVE}*`,
        `// Partner webhook header: ${PARTNER_WEBHOOK_SIGNATURE_HEADER}`,
      ].join('\n'),
    },
  ];
}

export interface McpQuickstartConfig {
  readonly streamableHttpEndpoint: string;
  readonly localDevEndpoint: string;
  readonly authModes: readonly string[];
  readonly claudeDesktopJson: string;
  readonly redactionGuarantee: string;
}

export function getMcpQuickstartConfig(): McpQuickstartConfig {
  const claudeConfig = {
    mcpServers: {
      sellox: {
        command: 'npx',
        args: ['-y', '@sellox/mcp-stdio'],
        env: {
          SELLOX_MCP_URL: 'https://mcp.onwaymarket.in/mcp',
          SELLOX_PAT: '<YOUR_SELLOX_MCP_PAT>',
        },
      },
    },
  };

  return {
    streamableHttpEndpoint: 'https://mcp.onwaymarket.in/mcp',
    localDevEndpoint: 'http://localhost:4200/mcp',
    authModes: [
      'OAuth 2.1 Authorization Code + PKCE (Claude, ChatGPT, Cursor)',
      'Personal Access Token via Settings -> Connect Your AI (<YOUR_SELLOX_MCP_PAT>)',
    ],
    claudeDesktopJson: JSON.stringify(claudeConfig, null, 2),
    redactionGuarantee:
      '100% redaction parity between MCP tools and /public/v1/*: zero phoneE164, zero email, zero exactLocation, boundary=null when locationPrecision !== EXACT, and write actions gated by AgentAction human-in-the-loop approval.',
  };
}

/**
 * Computes the hex-encoded HMAC-SHA256 signature over the raw UTF-8 JSON body
 * for `X-SellOx-Partner-Signature`.
 */
export function computePartnerWebhookHmac(
  rawBodyUtf8: string,
  webhookSecret: string,
): string {
  if (!webhookSecret || webhookSecret.length < 16) {
    throw new Error('Partner webhook secret must be at least 16 characters');
  }
  return createHmac('sha256', webhookSecret)
    .update(rawBodyUtf8, 'utf8')
    .digest('hex');
}

/**
 * Verifies an inbound `X-SellOx-Partner-Signature` header using constant-time
 * `timingSafeEqual` over UTF-8 hex digests.
 */
export function verifyPartnerWebhookHmac(params: {
  readonly rawBodyUtf8: string;
  readonly signatureHeader: string | null | undefined;
  readonly webhookSecret: string;
}): boolean {
  const candidate = params.signatureHeader?.trim().toLowerCase() ?? '';
  if (!/^[0-9a-f]{64}$/.test(candidate)) {
    return false;
  }
  const expected = computePartnerWebhookHmac(
    params.rawBodyUtf8,
    params.webhookSecret,
  );
  const expectedBuf = Buffer.from(expected, 'hex');
  const candidateBuf = Buffer.from(candidate, 'hex');
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return timingSafeEqual(expectedBuf, candidateBuf);
}

export function getSupportedPartnerWebhookEvents(): readonly PartnerWebhookEventType[] {
  return [...PartnerWebhookEventTypeSchema.options];
}

export function getPartnerWebhookVerifierSnippet(): string {
  return [
    "import { createHmac, timingSafeEqual } from 'node:crypto';",
    '',
    'export function verifySellOxPartnerWebhook(',
    '  rawBodyUtf8: string,',
    '  signatureHeader: string | undefined,',
    '  webhookSecret: string,',
    '): boolean {',
    "  const normalized = (signatureHeader ?? '').trim().toLowerCase();",
    '  if (!/^[0-9a-f]{64}$/.test(normalized)) return false;',
    "  const expectedHex = createHmac('sha256', webhookSecret)",
    "    .update(rawBodyUtf8, 'utf8')",
    "    .digest('hex');",
    "  return timingSafeEqual(Buffer.from(expectedHex, 'hex'), Buffer.from(normalized, 'hex'));",
    '}',
  ].join('\n');
}

export interface ComplianceReservationPolicySummary {
  readonly envFlag: typeof RESERVATION_COMPLIANCE_ENV_FLAG;
  readonly maxHoldPct: number;
  readonly maxHoldInr: number;
  readonly sampleCaps: readonly {
    readonly listingPriceInr: number;
    readonly maxPermittedHoldInr: number;
  }[];
}

export function getComplianceReservationPolicySummary(): ComplianceReservationPolicySummary {
  const samplePrices = [20_000, 140_000, 500_000, 1_425_000];
  return {
    envFlag: RESERVATION_COMPLIANCE_ENV_FLAG,
    maxHoldPct: MAX_RESERVATION_HOLD_PCT * 100,
    maxHoldInr: MAX_RESERVATION_HOLD_INR,
    sampleCaps: samplePrices.map((listingPriceInr) => ({
      listingPriceInr,
      maxPermittedHoldInr: computeMaxReservationHoldInr(listingPriceInr),
    })),
  };
}

export interface McpToolReferenceItem {
  readonly name: string;
  readonly category: 'PUBLIC_READ_AI' | 'AUTH_HITL_WRITE';
  readonly access: 'Public (30/hr anon)' | 'Auth Read' | 'Auth Write' | 'HITL Gated';
  readonly scope: string;
  readonly description: string;
}

export const LIVE_MCP_TOOLS: readonly McpToolReferenceItem[] = [
  // 21 Public Read & AI Tools
  { name: 'get_modes', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'List all 11 marketplace modes with localized labels and default search radii.' },
  { name: 'get_category_schema', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Fetch structured attribute schemas and validation rules for any category.' },
  { name: 'search_listings', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Filter and sort zero-PII pan-India listings by mode, city, price, and attributes.' },
  { name: 'nearby_listings', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Hyperlocal radius search around coordinates or an Indian locality.' },
  { name: 'get_listing', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Retrieve full redacted listing details, specs, fair-price verdict, and seller trust.' },
  { name: 'compare_listings', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Side-by-side specification and price-value comparison for 2–4 listings.' },
  { name: 'market_stats', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'market:read', description: 'Local median price, IQR fair-price bands, and active inventory counts.' },
  { name: 'search_listings_nl', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Natural-language search across English and Indian languages.' },
  { name: 'search_in_area', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Spatial bounding-box or GeoJSON polygon search for listings.' },
  { name: 'find_similar', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Find semantically and attribute-similar listings to a reference item.' },
  { name: 'estimate_price', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'market:read', description: 'Fair-price INR estimate with P25/median/P75 confidence band.' },
  { name: 'price_trend', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'market:read', description: 'Historical local price trend series across 30/90-day windows.' },
  { name: 'area_heatmap', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'market:read', description: 'Spatial neighbourhood price heatmap across localities and districts.' },
  { name: 'assess_listing_risk', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Buyer safety and scam-signal risk assessment for a listing.' },
  { name: 'rank_best_value', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Composite value-for-money ranker across shortlisted listings.' },
  { name: 'ai_draft_listing', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'AI photo/text-to-listing draft generator with category auto-detection.' },
  { name: 'get_ai_draft_status', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Poll status and structured output of an async AI listing draft job.' },
  { name: 'ask_ai', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Ask the Sell-Ox AI marketplace advisor with grounded listing citations.' },
  { name: 'find_safe_meet_spots', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Discover verified public SafeMeetSpots near a listing or locality.' },
  { name: 'get_listing_price_insight', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'market:read', description: 'Deep fair-price breakdown and negotiation guidance for a listing.' },
  { name: 'search_localities', category: 'PUBLIC_READ_AI', access: 'Public (30/hr anon)', scope: 'listings:read', description: 'Search pan-India localities, cities, districts, and pin codes.' },
  // 18 Authenticated & HITL Write Tools
  { name: 'list_my_listings', category: 'AUTH_HITL_WRITE', access: 'Auth Read', scope: 'account:read', description: 'List authenticated seller active, draft, paused, and sold inventory.' },
  { name: 'export_results', category: 'AUTH_HITL_WRITE', access: 'Auth Read', scope: 'listings:read', description: 'Export structured search results as tabular rows (PAT/OAuth only).' },
  { name: 'create_listing_draft', category: 'AUTH_HITL_WRITE', access: 'Auth Write', scope: 'listings:write', description: 'Create a single private listing draft in the seller account.' },
  { name: 'create_listing_drafts', category: 'AUTH_HITL_WRITE', access: 'Auth Write', scope: 'listings:write', description: 'Batch-create multiple private listing drafts in one call.' },
  { name: 'publish_listing', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'listings:write', description: 'Propose publishing a draft listing (requires HITL approval).' },
  { name: 'update_listing', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'listings:write', description: 'Propose editing price, title, or attributes of a listing (HITL gated).' },
  { name: 'pause_listing', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'listings:write', description: 'Propose pausing an active listing (HITL gated).' },
  { name: 'delete_listing', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'listings:write', description: 'Propose permanently deleting a listing (HITL gated).' },
  { name: 'renew_listing', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'listings:write', description: 'Propose renewing an expiring listing (HITL gated).' },
  { name: 'mark_listing_sold', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'listings:write', description: 'Propose marking an active listing as sold (HITL gated).' },
  { name: 'send_offer', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'offers:write', description: 'Propose sending a structured INR offer to a seller (HITL gated).' },
  { name: 'send_message', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'chats:write', description: 'Propose sending a chat message in an existing conversation (HITL gated).' },
  { name: 'ask_seller_question', category: 'AUTH_HITL_WRITE', access: 'HITL Gated', scope: 'chats:write', description: 'Propose posting a public Q&A question on a listing (HITL gated).' },
  { name: 'save_search', category: 'AUTH_HITL_WRITE', access: 'Auth Write', scope: 'alerts:write', description: 'Save a recurring search alert for new matching listings.' },
  { name: 'watch_listing', category: 'AUTH_HITL_WRITE', access: 'Auth Write', scope: 'alerts:write', description: 'Add or remove a listing from your price-drop watchlist.' },
  { name: 'get_conversations', category: 'AUTH_HITL_WRITE', access: 'Auth Read', scope: 'chats:read', description: 'List buyer/seller chat threads for the authenticated user.' },
  { name: 'get_messages', category: 'AUTH_HITL_WRITE', access: 'Auth Read', scope: 'chats:read', description: 'Fetch message history inside a specific conversation.' },
  { name: 'get_action_status', category: 'AUTH_HITL_WRITE', access: 'Auth Read', scope: 'account:read', description: 'Poll approval and execution state of a queued HITL AgentAction.' },
];

export const LIVE_MCP_RESOURCES: readonly {
  readonly uri: string;
  readonly mimeType: string;
  readonly description: string;
}[] = [
  {
    uri: 'sellox://modes',
    mimeType: 'application/json',
    description: 'Canonical list of all 11 Sell-Ox marketplace modes, localized labels, theme colors, and default radii.',
  },
  {
    uri: 'sellox://localities',
    mimeType: 'application/json',
    description: 'Pan-India reference localities and hubs supported for hyperlocal discovery.',
  },
  {
    uri: 'sellox://categories/{mode}',
    mimeType: 'application/json',
    description: 'Dynamic URI template returning the category catalog for any marketplace mode.',
  },
  {
    uri: 'sellox://safety-guide',
    mimeType: 'text/markdown',
    description: 'Buyer & seller safety guide covering offline inspection, UPI scam avoidance, and SafeMeetSpots.',
  },
];

export const LIVE_MCP_PROMPTS: readonly {
  readonly name: string;
  readonly description: string;
}[] = [
  { name: 'find_best_deal', description: 'Find the best-value listings for a query, locality, and INR budget.' },
  { name: 'compare_shortlist', description: 'Compare shortlisted listing IDs against buyer priorities.' },
  { name: 'evaluate_listing_price', description: 'Evaluate whether a listing is priced fairly against local medians.' },
  { name: 'draft_seller_reply', description: 'Draft a polite buyer/seller reply for availability, counter-offer, or meetup.' },
  { name: 'check_scam_signals', description: 'Audit a listing and conversation notes for common marketplace scam signals.' },
];

export interface McpClientSnippetItem {
  readonly id: 'claude_web' | 'chatgpt' | 'claude_desktop' | 'gemini_cli' | 'cursor' | 'vscode';
  readonly title: string;
  readonly hint: string;
  readonly snippet: string;
}

export function getMcpClientSnippets(
  endpointUrl = 'https://mcp.onwaymarket.in/mcp',
  tokenPlaceholder = 'sx_pat_REPLACE_WITH_YOUR_MINTED_TOKEN',
): readonly McpClientSnippetItem[] {
  return [
    {
      id: 'claude_web',
      title: 'Claude.ai',
      hint: 'Settings → Connectors → Add Custom Connector',
      snippet: JSON.stringify(
        {
          name: 'Sell-Ox / OnWay Market',
          remoteMcpServerUrl: endpointUrl,
          auth: 'OAuth 2.1 (automatic discovery) or Bearer PAT header',
          headers: {
            Authorization: `Bearer ${tokenPlaceholder}`,
          },
        },
        null,
        2,
      ),
    },
    {
      id: 'chatgpt',
      title: 'ChatGPT',
      hint: 'Settings → Connectors → Developer Mode → New MCP Connector',
      snippet: JSON.stringify(
        {
          name: 'Sell-Ox Marketplace',
          mcpServerUrl: endpointUrl,
          transport: 'streamable-http',
          authentication: 'OAuth 2.1 + PKCE (or Bearer PAT)',
          headers: {
            Authorization: `Bearer ${tokenPlaceholder}`,
          },
        },
        null,
        2,
      ),
    },
    {
      id: 'claude_desktop',
      title: 'Claude Desktop',
      hint: 'claude_desktop_config.json',
      snippet: JSON.stringify(
        {
          mcpServers: {
            sellox: {
              command: 'npx',
              args: [
                '-y',
                'mcp-remote',
                endpointUrl,
                '--header',
                `Authorization: Bearer ${tokenPlaceholder}`,
              ],
            },
          },
        },
        null,
        2,
      ),
    },
    {
      id: 'gemini_cli',
      title: 'Gemini CLI',
      hint: '~/.gemini/settings.json',
      snippet: JSON.stringify(
        {
          mcpServers: {
            sellox: {
              httpUrl: endpointUrl,
              headers: {
                Authorization: `Bearer ${tokenPlaceholder}`,
              },
            },
          },
        },
        null,
        2,
      ),
    },
    {
      id: 'cursor',
      title: 'Cursor',
      hint: '.cursor/mcp.json',
      snippet: JSON.stringify(
        {
          mcpServers: {
            sellox: {
              url: endpointUrl,
              headers: {
                Authorization: `Bearer ${tokenPlaceholder}`,
              },
            },
          },
        },
        null,
        2,
      ),
    },
    {
      id: 'vscode',
      title: 'VS Code',
      hint: '.vscode/mcp.json',
      snippet: JSON.stringify(
        {
          servers: {
            sellox: {
              type: 'http',
              url: endpointUrl,
              headers: {
                Authorization: `Bearer ${tokenPlaceholder}`,
              },
            },
          },
        },
        null,
        2,
      ),
    },
  ];
}

