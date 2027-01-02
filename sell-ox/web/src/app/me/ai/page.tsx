'use client';

import type {
  AgentActionKind,
  ConnectedOAuthClientDto,
  ConnectedOAuthClientsResponse,
  CreatedPatTokenResponse,
  CreatedPublicApiKeyResponse,
  McpAuditEntryDto,
  McpClientApprovalRule,
  McpClientPolicyDto,
  McpStatusDto,
  PatTokenSummaryDto,
  Phase1McpReadScope,
  PublicApiKeyDto,
  PublicApiKeysListResponse,
  PublicApiScope,
  PublicApiTier,
} from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { useT } from '../../../components/LocaleProvider';
import { MobileBarActions } from '../../../components/MobileBarSlot';
import { SxIcon } from '../../../components/SxIcon';
import {
  ConsumerApiError,
  apiFetch,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';

interface McpClientPoliciesListResponse {
  readonly policies: readonly McpClientPolicyDto[];
}

const PAT_READ_SCOPES: readonly {
  readonly scope: Phase1McpReadScope;
  readonly label: string;
}[] = [
  { scope: 'listings:read', label: 'listings:read — Search & inspect hyperlocal listings' },
  { scope: 'market:read', label: 'market:read — Fair-price bands & neighbourhood trends' },
  { scope: 'account:read', label: 'account:read — Read watchlist, saved alerts & own inventory' },
];

const PUBLIC_KEY_SCOPES: readonly PublicApiScope[] = [
  'public:listings:read',
  'public:catalog:read',
  'public:partners:quotes',
  'public:partners:webhooks',
];

const APPROVAL_RULES: readonly McpClientApprovalRule[] = [
  'ALWAYS_ASK',
  'ALLOW_LOW_RISK',
  'NEVER_ALLOW',
];

const ACTION_KINDS: readonly AgentActionKind[] = [
  'PUBLISH_LISTING',
  'UPDATE_LISTING',
  'MARK_SOLD',
  'RENEW_LISTING',
  'SEND_OFFER',
  'ASK_QUESTION',
  'SEND_MESSAGE',
];

type SnippetHost =
  | 'claude_web'
  | 'chatgpt'
  | 'claude_desktop'
  | 'gemini_cli'
  | 'cursor'
  | 'vscode';

type ByoAiProviderId = 'gemini' | 'openai' | 'anthropic' | 'custom_https';

interface ByoAiConfigV1 {
  readonly provider: ByoAiProviderId;
  readonly apiKey: string;
  readonly model: string;
  readonly customBaseUrl?: string;
  readonly autoTranslateListings: boolean;
  readonly savedAt: string;
}

const BYO_AI_STORAGE_KEY = 'sellox_byo_ai_config_v1';
const DEFAULT_MCP_ENDPOINT_URL = 'https://mcp.onwaymarket.in/mcp';

const BYO_AI_PROVIDERS: readonly {
  readonly id: ByoAiProviderId;
  readonly label: string;
  readonly defaultModel: string;
  readonly keyPlaceholder: string;
  readonly keyPrefixHint: string;
}[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    keyPlaceholder: 'AIzaSy…',
    keyPrefixHint: 'Google AI Studio key (starts with AIza)',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    keyPlaceholder: 'sk-…',
    keyPrefixHint: 'OpenAI API key (starts with sk-)',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    defaultModel: 'claude-3-5-haiku-latest',
    keyPlaceholder: 'sk-ant-…',
    keyPrefixHint: 'Anthropic API key (starts with sk-ant-)',
  },
  {
    id: 'custom_https',
    label: 'Custom HTTPS (OpenAI-compatible)',
    defaultModel: 'llama-3.3-70b-versatile',
    keyPlaceholder: 'gsk_… or bearer key',
    keyPrefixHint: 'OpenAI-compatible HTTPS endpoint (Groq, Together, OpenRouter, etc.)',
  },
];

const AUDIT_QUICK_FILTERS: readonly { readonly label: string; readonly value: string }[] = [
  { label: 'All', value: '' },
  { label: 'search_listings', value: 'search_listings' },
  { label: 'ask_ai', value: 'ask_ai' },
  { label: 'estimate_price', value: 'estimate_price' },
  { label: 'ai_draft_listing', value: 'ai_draft_listing' },
  { label: 'publish_listing', value: 'publish_listing' },
];

const MCP_PUBLIC_READ_AI_TOOLS: readonly { readonly name: string; readonly summary: string }[] = [
  { name: 'get_modes', summary: 'List all 11 marketplace modes & default radii' },
  { name: 'get_category_schema', summary: 'Dynamic category attribute schemas' },
  { name: 'search_listings', summary: 'Structured pan-India listing search' },
  { name: 'nearby_listings', summary: 'Hyperlocal radius search around coordinates' },
  { name: 'get_listing', summary: 'Zero-PII listing detail & fair-price verdict' },
  { name: 'compare_listings', summary: 'Side-by-side matrix for 2–4 listings' },
  { name: 'market_stats', summary: 'Local median, IQR bands & supply stats' },
  { name: 'search_listings_nl', summary: 'Natural-language multilingual search' },
  { name: 'search_in_area', summary: 'Polygon or bbox spatial search' },
  { name: 'find_similar', summary: 'Semantic & attribute similarity search' },
  { name: 'estimate_price', summary: 'Fair-price INR estimator & confidence band' },
  { name: 'price_trend', summary: '30/90-day local price trend series' },
  { name: 'area_heatmap', summary: 'Spatial neighbourhood price heatmap' },
  { name: 'assess_listing_risk', summary: 'Buyer safety & scam-signal risk audit' },
  { name: 'rank_best_value', summary: 'Composite value-for-money ranker' },
  { name: 'ai_draft_listing', summary: 'AI photo/text-to-listing draft generator' },
  { name: 'get_ai_draft_status', summary: 'Poll async AI listing draft job' },
  { name: 'ask_ai', summary: 'Grounded AI marketplace advisor' },
  { name: 'find_safe_meet_spots', summary: 'Verified public SafeMeetSpots nearby' },
  { name: 'get_listing_price_insight', summary: 'Deep fair-price & negotiation insight' },
  { name: 'search_localities', summary: 'Pan-India localities, districts & pin codes' },
];

const MCP_AUTH_HITL_WRITE_TOOLS: readonly {
  readonly name: string;
  readonly summary: string;
  readonly hitl?: boolean;
}[] = [
  { name: 'list_my_listings', summary: 'List seller active, draft, paused & sold items' },
  { name: 'export_results', summary: 'Tabular export of search results (PAT/OAuth)' },
  { name: 'create_listing_draft', summary: 'Create a single private listing draft' },
  { name: 'create_listing_drafts', summary: 'Batch-create multiple private listing drafts' },
  { name: 'publish_listing', summary: 'Publish a draft listing', hitl: true },
  { name: 'update_listing', summary: 'Edit listing price, title, or attributes', hitl: true },
  { name: 'pause_listing', summary: 'Pause an active listing', hitl: true },
  { name: 'delete_listing', summary: 'Permanently delete a listing', hitl: true },
  { name: 'renew_listing', summary: 'Renew an expiring listing', hitl: true },
  { name: 'mark_listing_sold', summary: 'Mark an active listing as sold', hitl: true },
  { name: 'send_offer', summary: 'Send a structured INR offer to a seller', hitl: true },
  { name: 'send_message', summary: 'Send a chat message in a conversation', hitl: true },
  { name: 'ask_seller_question', summary: 'Post a public Q&A question on a listing', hitl: true },
  { name: 'save_search', summary: 'Save a recurring search alert' },
  { name: 'watch_listing', summary: 'Toggle a listing in price-drop watchlist' },
  { name: 'get_conversations', summary: 'List participant chat conversations' },
  { name: 'get_messages', summary: 'Read messages in a conversation' },
  { name: 'get_action_status', summary: 'Check HITL approval/execution status' },
];

const MCP_RESOURCES_LIST: readonly { readonly uri: string; readonly summary: string }[] = [
  { uri: 'sellox://modes', summary: 'Canonical JSON of all 11 marketplace modes' },
  { uri: 'sellox://localities', summary: 'Pan-India reference localities & hubs' },
  { uri: 'sellox://categories/{mode}', summary: 'Category catalog template per mode' },
  { uri: 'sellox://safety-guide', summary: 'Buyer & seller safety checklist (Markdown)' },
];

const MCP_PROMPTS_LIST: readonly { readonly name: string; readonly summary: string }[] = [
  { name: 'find_best_deal', summary: 'Find top-value listings for query & INR budget' },
  { name: 'compare_shortlist', summary: 'Compare shortlisted listing IDs by priorities' },
  { name: 'evaluate_listing_price', summary: 'Evaluate fairness against local medians' },
  { name: 'draft_seller_reply', summary: 'Draft a buyer/seller reply or counter-offer' },
  { name: 'check_scam_signals', summary: 'Audit listing & notes for scam signals' },
];

function getProviderMeta(id: ByoAiProviderId) {
  return BYO_AI_PROVIDERS.find((p) => p.id === id) ?? BYO_AI_PROVIDERS[0]!;
}

/** The three starter prompts of the app's hero card. */
const HERO_PROMPTS = [
  { title: 'aiConnectStarterPlotsTitle', prompt: 'aiConnectStarterPlotsPrompt' },
  { title: 'aiConnectStarterScooterTitle', prompt: 'aiConnectStarterScooterPrompt' },
  { title: 'aiConnectStarterLaptopTitle', prompt: 'aiConnectStarterLaptopPrompt' },
] as const;

const APPROVAL_RULE_COPY = {
  ALWAYS_ASK: { title: 'aiConnectRuleAlwaysAskTitle', desc: 'aiConnectRuleAlwaysAskDesc' },
  ALLOW_LOW_RISK: {
    title: 'aiConnectRuleAllowLowRiskTitle',
    desc: 'aiConnectRuleAllowLowRiskDesc',
  },
  NEVER_ALLOW: { title: 'aiConnectRuleNeverAllowTitle', desc: 'aiConnectRuleNeverAllowDesc' },
} as const;

const PAT_SCOPE_COPY: Partial<
  Record<Phase1McpReadScope, { readonly label: string; readonly desc: string }>
> = {
  'listings:read': {
    label: 'aiConnectScopeListingsReadLabel',
    desc: 'aiConnectScopeListingsReadDesc',
  },
  'market:read': { label: 'aiConnectScopeMarketReadLabel', desc: 'aiConnectScopeMarketReadDesc' },
  'account:read': {
    label: 'aiConnectScopeAccountReadLabel',
    desc: 'aiConnectScopeAccountReadDesc',
  },
};

const PAT_EXPIRY_DAYS = [30, 90, 180, 365] as const;

const STARTER_PROMPTS: readonly {
  readonly id: string;
  readonly tag: string;
  readonly title: string;
  readonly prompt: string;
}[] = [
  {
    id: 'fair-price-flats',
    tag: 'Real Estate',
    title: 'Find fair-priced 2BHK flats',
    prompt:
      'Search Sell-Ox for 2BHK apartments under ₹65L near Kakkanad, Kochi with a GOOD or FAIR price verdict and list the top 5.',
  },
  {
    id: 'compare-cars',
    tag: 'Motors',
    title: 'Compare used Swift cars nearby',
    prompt:
      'Find 2020 or newer Maruti Swift automatic listings within 25 km of Bengaluru and compare their price, odometer, and seller ratings.',
  },
  {
    id: 'watchlist-drops',
    tag: 'Watchlist',
    title: 'Check my watchlist price drops',
    prompt:
      'Inspect my Sell-Ox watchlist and summarize every listing that has dropped in price since I saved it.',
  },
  {
    id: 'seller-inventory',
    tag: 'Seller Ops',
    title: 'Audit my active listings',
    prompt:
      'Review my active Sell-Ox listings, highlight any with low views or expiring soon, and suggest price adjustments based on local medians.',
  },
];

export default function ConnectYourAiPage() {
  const t = useT();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [mcpStatus, setMcpStatus] = useState<McpStatusDto | null>(null);
  const [patTokens, setPatTokens] = useState<PatTokenSummaryDto[]>([]);
  const [oauthClients, setOauthClients] = useState<ConnectedOAuthClientDto[]>([]);
  const [clientPolicies, setClientPolicies] = useState<McpClientPolicyDto[]>([]);
  const [publicKeys, setPublicKeys] = useState<PublicApiKeyDto[]>([]);
  const [auditEntries, setAuditEntries] = useState<McpAuditEntryDto[]>([]);
  const [auditToolFilter, setAuditToolFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [mobileSheet, setMobileSheet] = useState<'pat' | 'policy' | 'publicKey' | null>(null);

  // BYO-AI Settings (stored strictly in localStorage: sellox_byo_ai_config_v1)
  const [byoProvider, setByoProvider] = useState<ByoAiProviderId>('gemini');
  const [byoApiKey, setByoApiKey] = useState('');
  const [byoShowKey, setByoShowKey] = useState(false);
  const [byoModel, setByoModel] = useState('gemini-3.5-flash-lite');
  const [byoCustomBaseUrl, setByoCustomBaseUrl] = useState('');
  const [byoAutoTranslate, setByoAutoTranslate] = useState(false);
  const [byoSavedConfig, setByoSavedConfig] = useState<ByoAiConfigV1 | null>(null);
  const [byoTesting, setByoTesting] = useState(false);
  const [byoStatusMsg, setByoStatusMsg] = useState<{
    readonly tone: 'success' | 'error' | 'info';
    readonly text: string;
  } | null>(null);
  const [byoConfirmRemove, setByoConfirmRemove] = useState(false);

  // Collapsible 39 Live MCP Tools & Resources Catalog
  const [catalogExpanded, setCatalogExpanded] = useState(false);

  // Mint PAT form + ephemeral RAM-only plaintext secret
  const [patName, setPatName] = useState('');
  const [patScopes, setPatScopes] = useState<Phase1McpReadScope[]>([
    'listings:read',
    'market:read',
    'account:read',
  ]);
  const [patExpiryDays, setPatExpiryDays] = useState<number>(90);
  const [mintingPat, setMintingPat] = useState(false);
  const [revokingAllPats, setRevokingAllPats] = useState(false);
  const [ephemeralPatPlaintext, setEphemeralPatPlaintext] = useState<string | null>(null);

  // Mint Public REST API Developer Key + ephemeral RAM-only plaintext secret
  const [pubKeyName, setPubKeyName] = useState('');
  const [pubKeyTier, setPubKeyTier] = useState<PublicApiTier>('SANDBOX');
  const [pubKeyScopes, setPubKeyScopes] = useState<PublicApiScope[]>([
    'public:listings:read',
    'public:catalog:read',
  ]);
  const [pubKeyExpiryDays, setPubKeyExpiryDays] = useState<number>(90);
  const [mintingPubKey, setMintingPubKey] = useState(false);
  const [ephemeralPubKeyPlaintext, setEphemeralPubKeyPlaintext] = useState<string | null>(null);

  // Per-client policy custom upsert
  const [policyClientIdInput, setPolicyClientIdInput] = useState('');
  const [policyDefaultRuleInput, setPolicyDefaultRuleInput] =
    useState<McpClientApprovalRule>('ALLOW_LOW_RISK');
  const [policyOverrideKind, setPolicyOverrideKind] =
    useState<AgentActionKind>('SEND_OFFER');
  const [policyOverrideRule, setPolicyOverrideRule] =
    useState<McpClientApprovalRule>('ALWAYS_ASK');
  const [includeKindOverride, setIncludeKindOverride] = useState(false);
  const [savingPolicyClientId, setSavingPolicyClientId] = useState<string | null>(null);

  // Ready-to-copy snippets
  const [activeSnippetHost, setActiveSnippetHost] = useState<SnippetHost>('claude_web');
  const [injectMintedPatInSnippets, setInjectMintedPatInSnippets] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const liveMcpEndpointUrl = mcpStatus?.mcpEndpointUrl || DEFAULT_MCP_ENDPOINT_URL;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(BYO_AI_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<ByoAiConfigV1>;
        if (
          parsed &&
          typeof parsed.provider === 'string' &&
          BYO_AI_PROVIDERS.some((p) => p.id === parsed.provider) &&
          typeof parsed.apiKey === 'string' &&
          parsed.apiKey.trim().length > 0
        ) {
          const validProvider = parsed.provider as ByoAiProviderId;
          const config: ByoAiConfigV1 = {
            provider: validProvider,
            apiKey: parsed.apiKey,
            model:
              typeof parsed.model === 'string' && parsed.model.trim()
                ? parsed.model.trim()
                : getProviderMeta(validProvider).defaultModel,
            customBaseUrl:
              typeof parsed.customBaseUrl === 'string' ? parsed.customBaseUrl : '',
            autoTranslateListings: Boolean(parsed.autoTranslateListings),
            savedAt:
              typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
          };
          setByoSavedConfig(config);
          setByoProvider(config.provider);
          setByoApiKey(config.apiKey);
          setByoModel(config.model);
          setByoCustomBaseUrl(config.customBaseUrl ?? '');
          setByoAutoTranslate(config.autoTranslateListings);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  const handleSelectByoProvider = (nextProvider: ByoAiProviderId) => {
    const prevDefault = getProviderMeta(byoProvider).defaultModel;
    const nextDefault = getProviderMeta(nextProvider).defaultModel;
    setByoProvider(nextProvider);
    if (!byoModel.trim() || byoModel.trim() === prevDefault) {
      setByoModel(nextDefault);
    }
    setByoStatusMsg(null);
  };

  const validateByoInputs = (): string | null => {
    const key = byoApiKey.trim();
    if (key.length < 12) {
      return 'Enter a valid API key (at least 12 characters).';
    }
    if (byoProvider === 'openai' && !key.startsWith('sk-')) {
      return 'OpenAI API keys typically start with "sk-".';
    }
    if (byoProvider === 'anthropic' && !key.startsWith('sk-ant-')) {
      return 'Anthropic API keys typically start with "sk-ant-".';
    }
    if (byoProvider === 'gemini' && !key.startsWith('AIza')) {
      return 'Google Gemini API keys typically start with "AIza".';
    }
    if (byoProvider === 'custom_https') {
      const url = byoCustomBaseUrl.trim();
      if (!url.startsWith('https://')) {
        return 'Custom OpenAI-compatible provider requires an HTTPS base URL (https://…).';
      }
      try {
        new URL(url);
      } catch {
        return 'Enter a valid HTTPS base URL for your custom provider.';
      }
    }
    if (!byoModel.trim()) {
      return 'Model ID is required.';
    }
    return null;
  };

  const handleTestByoConnection = async () => {
    const validationErr = validateByoInputs();
    if (validationErr) {
      setByoStatusMsg({ tone: 'error', text: validationErr });
      return;
    }

    const key = byoApiKey.trim();
    setByoTesting(true);
    setByoStatusMsg({ tone: 'info', text: `Testing ${getProviderMeta(byoProvider).label} endpoint…` });

    try {
      let res: Response;
      if (byoProvider === 'gemini') {
        res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(key)}`,
          { method: 'GET' },
        );
      } else if (byoProvider === 'openai') {
        res = await fetch('https://api.openai.com/v1/models', {
          method: 'GET',
          headers: { Authorization: `Bearer ${key}` },
        });
      } else if (byoProvider === 'anthropic') {
        res = await fetch('https://api.anthropic.com/v1/models', {
          method: 'GET',
          headers: {
            'x-api-key': key,
            'anthropic-version': '2023-06-01',
            'anthropic-dangerous-direct-browser-access': 'true',
          },
        });
      } else {
        const base = byoCustomBaseUrl.trim().replace(/\/+$/, '');
        res = await fetch(`${base}/models`, {
          method: 'GET',
          headers: { Authorization: `Bearer ${key}` },
        });
      }

      if (res.ok) {
        setByoStatusMsg({
          tone: 'success',
          text: `Connection verified (${res.status} OK) for ${getProviderMeta(byoProvider).label} · ${byoModel.trim()}.`,
        });
      } else if (res.status === 401 || res.status === 403) {
        setByoStatusMsg({
          tone: 'error',
          text: `Authentication rejected (HTTP ${res.status}). Check your ${getProviderMeta(byoProvider).label} API key.`,
        });
      } else {
        setByoStatusMsg({
          tone: 'error',
          text: `Provider responded with HTTP ${res.status}. Verify your key, model, and endpoint URL.`,
        });
      }
    } catch {
      setByoStatusMsg({
        tone: 'info',
        text: `Format validated for ${getProviderMeta(byoProvider).label} (browser CORS blocked direct probe — you can still save on this browser).`,
      });
    } finally {
      setByoTesting(false);
    }
  };

  const handleSaveByoConfig = (e: FormEvent) => {
    e.preventDefault();
    const validationErr = validateByoInputs();
    if (validationErr) {
      setByoStatusMsg({ tone: 'error', text: validationErr });
      return;
    }

    const nextConfig: ByoAiConfigV1 = {
      provider: byoProvider,
      apiKey: byoApiKey.trim(),
      model: byoModel.trim(),
      ...(byoProvider === 'custom_https'
        ? { customBaseUrl: byoCustomBaseUrl.trim().replace(/\/+$/, '') }
        : {}),
      autoTranslateListings: byoAutoTranslate,
      savedAt: new Date().toISOString(),
    };

    try {
      window.localStorage.setItem(BYO_AI_STORAGE_KEY, JSON.stringify(nextConfig));
      setByoSavedConfig(nextConfig);
      setByoConfirmRemove(false);
      setByoStatusMsg({
        tone: 'success',
        text: `Saved ${getProviderMeta(nextConfig.provider).label} (${nextConfig.model}) on this browser only.`,
      });
    } catch {
      setByoStatusMsg({
        tone: 'error',
        text: 'Could not persist BYO-AI settings to localStorage.',
      });
    }
  };

  const handleToggleByoAutoTranslate = (checked: boolean) => {
    setByoAutoTranslate(checked);
    if (byoSavedConfig) {
      const updated: ByoAiConfigV1 = {
        ...byoSavedConfig,
        autoTranslateListings: checked,
      };
      try {
        window.localStorage.setItem(BYO_AI_STORAGE_KEY, JSON.stringify(updated));
        setByoSavedConfig(updated);
      } catch {
        // Ignore storage errors
      }
    }
  };

  const handleRemoveByoKey = () => {
    try {
      window.localStorage.removeItem(BYO_AI_STORAGE_KEY);
    } catch {
      // Ignore
    }
    setByoSavedConfig(null);
    setByoApiKey('');
    setByoCustomBaseUrl('');
    setByoAutoTranslate(false);
    setByoConfirmRemove(false);
    setByoStatusMsg({
      tone: 'info',
      text: 'Removed BYO-AI key from this browser.',
    });
  };

  const copyToClipboard = async (text: string, tag: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTag(tag);
      setTimeout(() => {
        setCopiedTag((prev) => (prev === tag ? null : prev));
      }, 2200);
    } catch {
      setErrorMsg('Clipboard access failed — please select and copy manually.');
    }
  };

  const loadAllAiConnectData = useCallback(async (toolFilter?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const [statusRes, patsRes, clientsRes, policiesRes, pubKeysRes, activityRes] =
        await Promise.all([
          apiFetch<McpStatusDto>('/v1/me/mcp-status'),
          apiFetch<PatTokenSummaryDto[]>('/v1/me/api-tokens'),
          apiFetch<ConnectedOAuthClientsResponse>('/v1/me/mcp-clients').catch(() => ({
            clients: [],
          })),
          apiFetch<McpClientPoliciesListResponse>('/v1/me/mcp-client-policies').catch(() => ({
            policies: [],
          })),
          apiFetch<PublicApiKeysListResponse>('/v1/me/public-api-keys').catch(() => ({
            items: [],
          })),
          apiFetch<McpAuditEntryDto[]>('/v1/me/mcp-activity', {
            query: {
              limit: 25,
              ...(toolFilter && toolFilter.trim().length > 0
                ? { tool: toolFilter.trim() }
                : {}),
            },
          }).catch(() => []),
        ]);

      setMcpStatus(statusRes);
      setPatTokens(Array.isArray(patsRes) ? patsRes : []);
      setOauthClients(Array.isArray(clientsRes?.clients) ? [...clientsRes.clients] : []);
      setClientPolicies(Array.isArray(policiesRes?.policies) ? [...policiesRes.policies] : []);
      setPublicKeys(Array.isArray(pubKeysRes?.items) ? [...pubKeysRes.items] : []);
      setAuditEntries(Array.isArray(activityRes) ? activityRes : []);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to load MCP & Developer Key configuration.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (session) {
      void loadAllAiConnectData();
    }
  }, [session, loadAllAiConnectData]);

  const togglePatScope = (scope: Phase1McpReadScope) => {
    setPatScopes((prev) =>
      prev.includes(scope)
        ? prev.length > 1
          ? prev.filter((s) => s !== scope)
          : prev
        : [...prev, scope],
    );
  };

  const togglePubKeyScope = (scope: PublicApiScope) => {
    setPubKeyScopes((prev) =>
      prev.includes(scope)
        ? prev.length > 1
          ? prev.filter((s) => s !== scope)
          : prev
        : [...prev, scope],
    );
  };

  const handleMintPat = async (e: FormEvent) => {
    e.preventDefault();
    setMintingPat(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await apiFetch<CreatedPatTokenResponse>('/v1/me/api-tokens', {
        method: 'POST',
        body: {
          name: patName.trim() || 'My AI Assistant PAT',
          scopes: patScopes,
          expiresInDays: patExpiryDays,
        },
      });
      // Store plaintext ONLY in ephemeral React component RAM — never in storage!
      setEphemeralPatPlaintext(created.plaintextToken);
      setPatName('');
      setMobileSheet(null);
      setSuccessMsg(
        `Minted PAT "${created.name}" (${created.tokenPrefix}…). Copy the secret now — it is shown once only!`,
      );
      await loadAllAiConnectData(auditToolFilter);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not mint Personal Access Token.',
      );
    } finally {
      setMintingPat(false);
    }
  };

  const handleRevokePat = async (id: string, prefix: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/me/api-tokens/${id}`, { method: 'DELETE' });
      setPatTokens((prev) => prev.filter((t) => t.id !== id));
      setSuccessMsg(`Revoked PAT ${prefix}… and evicted Redis auth cache.`);
      await loadAllAiConnectData(auditToolFilter);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError ? err.message : 'Failed to revoke PAT.',
      );
    }
  };

  const handleEmergencyRevokeAllPats = async () => {
    if (
      typeof window !== 'undefined' &&
      !window.confirm(
        'EMERGENCY REVOKE ALL: Immediately revoke ALL Personal Access Tokens and disconnect every MCP client? Active AI agents will stop working immediately.',
      )
    ) {
      return;
    }
    setRevokingAllPats(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch('/v1/me/api-tokens/revoke-all', { method: 'POST' });
      setPatTokens([]);
      setOauthClients([]);
      setEphemeralPatPlaintext(null);
      setInjectMintedPatInSnippets(false);
      setSuccessMsg(
        'Emergency revoke complete: all Personal Access Tokens and connected MCP clients have been revoked.',
      );
      await loadAllAiConnectData(auditToolFilter);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to revoke all PATs right now.',
      );
    } finally {
      setRevokingAllPats(false);
    }
  };

  const handleDisconnectOauthClient = async (clientId: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/me/mcp-clients/${encodeURIComponent(clientId)}`, {
        method: 'DELETE',
      });
      setSuccessMsg(`Disconnected OAuth client "${clientId}" and revoked tokens.`);
      await loadAllAiConnectData(auditToolFilter);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not disconnect OAuth MCP client.',
      );
    }
  };

  const handleSaveClientPolicy = async (
    clientId: string,
    defaultRule: McpClientApprovalRule,
    kindOverrides?: Partial<Record<AgentActionKind, McpClientApprovalRule>>,
  ) => {
    setSavingPolicyClientId(clientId);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const updated = await apiFetch<McpClientPolicyDto>(
        `/v1/me/mcp-client-policies/${encodeURIComponent(clientId)}`,
        {
          method: 'PUT',
          body: {
            defaultRule,
            ...(kindOverrides ? { kindOverrides } : {}),
          },
        },
      );
      setClientPolicies((prev) => {
        const exists = prev.some((p) => p.clientId === updated.clientId);
        return exists
          ? prev.map((p) => (p.clientId === updated.clientId ? updated : p))
          : [updated, ...prev];
      });
      setSuccessMsg(
        `Saved HITL approval policy (${updated.defaultRule}) for client "${updated.clientName}".`,
      );
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Failed to update per-client MCP approval policy.',
      );
    } finally {
      setSavingPolicyClientId(null);
    }
  };

  const handleMintPublicKey = async (e: FormEvent) => {
    e.preventDefault();
    setMintingPubKey(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      const created = await apiFetch<CreatedPublicApiKeyResponse>(
        '/v1/me/public-api-keys',
        {
          method: 'POST',
          body: {
            name: pubKeyName.trim() || 'Sell-Ox Public API Integration',
            tier: pubKeyTier,
            scopes: pubKeyScopes,
            expiresInDays: pubKeyExpiryDays,
          },
        },
      );
      setEphemeralPubKeyPlaintext(created.plaintextKey);
      setPubKeyName('');
      setMobileSheet(null);
      setSuccessMsg(
        `Issued ${created.tier} Public REST API Key (${created.keyPrefix}…). Copy it now — shown once in RAM!`,
      );
      await loadAllAiConnectData(auditToolFilter);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not issue Public REST API Developer Key.',
      );
    } finally {
      setMintingPubKey(false);
    }
  };

  const handleRevokePublicKey = async (id: string, prefix: string) => {
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await apiFetch(`/v1/me/public-api-keys/${id}`, { method: 'DELETE' });
      setPublicKeys((prev) =>
        prev.map((k) => (k.id === id ? { ...k, status: 'REVOKED' } : k)),
      );
      setSuccessMsg(`Revoked Public REST API key ${prefix}…`);
      await loadAllAiConnectData(auditToolFilter);
    } catch (err) {
      setErrorMsg(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not revoke Public REST API key.',
      );
    }
  };

  const snippetTokenValue =
    injectMintedPatInSnippets && ephemeralPatPlaintext
      ? ephemeralPatPlaintext
      : 'sx_pat_REPLACE_WITH_YOUR_MINTED_TOKEN';

  const snippetsByHost = useMemo((): Record<
    SnippetHost,
    { readonly title: string; readonly fileHint: string; readonly json: string }
  > => {
    return {
      claude_web: {
        title: 'Claude.ai',
        fileHint: 'Settings → Connectors → Add Custom Connector',
        json: JSON.stringify(
          {
            name: 'Sell-Ox / OnWay Market',
            remoteMcpServerUrl: liveMcpEndpointUrl,
            auth: 'OAuth 2.1 (automatic) or Bearer PAT',
            headers: {
              Authorization: `Bearer ${snippetTokenValue}`,
            },
          },
          null,
          2,
        ),
      },
      chatgpt: {
        title: 'ChatGPT',
        fileHint: 'Settings → Connectors → Developer Mode → New MCP Connector',
        json: JSON.stringify(
          {
            name: 'Sell-Ox Marketplace',
            mcpServerUrl: liveMcpEndpointUrl,
            transport: 'streamable-http',
            headers: {
              Authorization: `Bearer ${snippetTokenValue}`,
            },
          },
          null,
          2,
        ),
      },
      claude_desktop: {
        title: 'Claude Desktop',
        fileHint: 'claude_desktop_config.json',
        json: JSON.stringify(
          {
            mcpServers: {
              sellox: {
                command: 'npx',
                args: [
                  '-y',
                  'mcp-remote',
                  liveMcpEndpointUrl,
                  '--header',
                  `Authorization: Bearer ${snippetTokenValue}`,
                ],
              },
            },
          },
          null,
          2,
        ),
      },
      gemini_cli: {
        title: 'Gemini CLI',
        fileHint: '~/.gemini/settings.json',
        json: JSON.stringify(
          {
            mcpServers: {
              sellox: {
                httpUrl: liveMcpEndpointUrl,
                headers: {
                  Authorization: `Bearer ${snippetTokenValue}`,
                },
              },
            },
          },
          null,
          2,
        ),
      },
      cursor: {
        title: 'Cursor',
        fileHint: '.cursor/mcp.json',
        json: JSON.stringify(
          {
            mcpServers: {
              sellox: {
                url: liveMcpEndpointUrl,
                headers: {
                  Authorization: `Bearer ${snippetTokenValue}`,
                },
              },
            },
          },
          null,
          2,
        ),
      },
      vscode: {
        title: 'VS Code',
        fileHint: '.vscode/mcp.json',
        json: JSON.stringify(
          {
            servers: {
              sellox: {
                type: 'http',
                url: liveMcpEndpointUrl,
                headers: {
                  Authorization: `Bearer ${snippetTokenValue}`,
                },
              },
            },
          },
          null,
          2,
        ),
      },
    };
  }, [liveMcpEndpointUrl, snippetTokenValue]);

  const policyByClientId = useMemo(() => {
    return new Map(clientPolicies.map((p) => [p.clientId, p]));
  }, [clientPolicies]);

  const quotaPct = mcpStatus
    ? Math.min(
        100,
        Math.round((mcpStatus.quota.dailyUsed / Math.max(1, mcpStatus.quota.dailyLimit)) * 100),
      )
    : 0;

  const closeSheet = () => setMobileSheet(null);
  const sheetHeader = (title: string) => (
    <div className="sx-account-only sx-account-sheet-head">
      <h3 className="sx-account-sheet-title">{title}</h3>
      <button
        type="button"
        className="sx-account-textbtn"
        aria-label={t('actionClose')}
        onClick={closeSheet}
      >
        <SxIcon name="close" size={22} />
      </button>
    </div>
  );

  // Like the app: the first connected client, or else the client chosen in the snippets.
  const policyClientId = oauthClients[0]?.clientId ?? activeSnippetHost;
  const policyClientName =
    oauthClients[0]?.clientName ?? snippetsByHost[activeSnippetHost].title;
  const policyClient = policyByClientId.get(policyClientId);
  const policyClientRule = policyClient?.defaultRule ?? 'ALLOW_LOW_RISK';

  return (
    <div
      className="sx-account-ai-page"
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      {mobileSheet ? (
        <div className="sx-account-only sx-account-scrim" aria-hidden="true" onClick={closeSheet} />
      ) : null}
      {copiedTag ? (
        <div key={copiedTag} role="status" className="sx-account-only sx-account-toast">
          {t('aiConnectCopiedToast')}
        </div>
      ) : null}
      {session ? (
        <MobileBarActions>
          <button
            type="button"
            className="sx-mobile-bar-btn"
            aria-label={t('aiConnectRefresh')}
            disabled={loading}
            onClick={() => void loadAllAiConnectData(auditToolFilter)}
          >
            <SxIcon name="refresh" size={22} />
          </button>
        </MobileBarActions>
      ) : null}

      <div className="sx-account-only sx-account-ai-hero">
        <h2>
          <SxIcon name="auto_awesome" size={24} />
          {t('aiConnectHeroHeadline')}
        </h2>
        <p>{t('aiConnectHeroSubhead')}</p>
        <h3>{t('aiConnectTryAskingTitle')}</h3>
        {HERO_PROMPTS.map((item) => (
          <button
            key={item.title}
            type="button"
            className="sx-account-ai-prompt"
            onClick={() => void copyToClipboard(t(item.prompt), `hero-${item.title}`)}
          >
            <span className="sx-account-grow">
              <strong>{t(item.title)}</strong>
              <span>{t(item.prompt)}</span>
            </span>
            <SxIcon name="copy" size={18} />
          </button>
        ))}
      </div>

      {/* Hero Banner */}
      <section
        className="sx-desktop-only"
        style={{
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: '26px 28px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '18px',
        }}
      >
        <div style={{ maxWidth: '760px' }}>
          <div style={{ fontSize: '12.5px', color: '#93C5FD', fontWeight: 700, marginBottom: '6px' }}>
            Streamable HTTP MCP · OAuth 2.1 + PKCE S256 · Public OpenAPI 3.1 Keys
          </div>
          <h1 style={{ margin: 0, fontSize: '26px', fontWeight: 800 }}>
            {t('aiConnectAppBarTitle')}
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: '14px', color: '#CBD5E1' }}>
            {t('aiConnectHeroHeadline')} — {t('aiConnectHeroSubhead')}
          </p>
          <div style={{ marginTop: '10px', fontSize: '13px', color: '#E2E8F0' }}>
            Live MCP Endpoint:{' '}
            <code
              style={{
                padding: '3px 8px',
                borderRadius: '6px',
                backgroundColor: '#1E293B',
                color: '#93C5FD',
                fontWeight: 700,
              }}
            >
              {liveMcpEndpointUrl}
            </code>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href="/inbox/agent-actions"
            style={{
              padding: '9px 14px',
              borderRadius: '9px',
              backgroundColor: '#7C2D12',
              border: '1px solid #F97316',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            {t('agentActionsAppBarTitle')}
          </Link>
          <Link
            href="/developers"
            style={{
              padding: '9px 14px',
              borderRadius: '9px',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            OpenAPI Docs →
          </Link>
        </div>
      </section>

      {/* Bring Your Own AI (BYO-AI) On-Device Settings */}
      <section
        id="byo-ai"
        className="sx-account-section sx-account-ai-byo"
        aria-labelledby="byo-ai-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h2 id="byo-ai-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              Bring Your Own AI Key (BYO-AI)
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
              Use your own Gemini, OpenAI, Anthropic, or OpenAI-compatible HTTPS key for Sell-Ox AI drafting, advisor chat, and listing translation.
            </p>
          </div>

          {byoSavedConfig && (
            <span
              style={{
                padding: '5px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 800,
                backgroundColor: 'var(--sx-fp-great-deal-soft)',
                border: '1px solid var(--sx-success)',
                color: 'var(--sx-success)',
              }}
            >
              ● Connected · {getProviderMeta(byoSavedConfig.provider).label} · ••••
              {byoSavedConfig.apiKey.slice(-4)}
            </span>
          )}
        </div>

        {/* On-device privacy notice */}
        <div
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-trust-soft)',
            border: '1px solid var(--sx-trust-border)',
            color: 'var(--sx-trust)',
            fontSize: '12.5px',
            fontWeight: 600,
          }}
        >
          🔒 On-Device Privacy: Your BYO-AI API key is saved exclusively in this browser&apos;s{' '}
          <code>localStorage</code> (<code>{BYO_AI_STORAGE_KEY}</code>) and is never persisted on Sell-Ox servers.
        </div>

        {/* Provider Selector Pills */}
        <div className="sx-account-chiprow sx-scrollbar-hidden" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {BYO_AI_PROVIDERS.map((p) => {
            const active = byoProvider === p.id;
            return (
              <button
                className="sx-account-chip"
                aria-pressed={active}
                key={p.id}
                type="button"
                onClick={() => handleSelectByoProvider(p.id)}
                style={{
                  padding: '8px 13px',
                  borderRadius: '9px',
                  border: active ? '1px solid var(--sx-brand)' : '1px solid var(--sx-border)',
                  backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface-subtle)',
                  color: active ? '#FFFFFF' : 'var(--sx-ink)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        <form
          className="sx-account-ai-form"
          onSubmit={handleSaveByoConfig}
          style={{
            backgroundColor: 'var(--sx-surface-subtle)',
            border: '1px solid var(--sx-border-subtle)',
            borderRadius: '12px',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '14px',
          }}
        >
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
              gap: '12px',
            }}
          >
            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
              API Key ({getProviderMeta(byoProvider).label})
              <div style={{ display: 'flex', gap: '6px' }}>
                <input
                  type={byoShowKey ? 'text' : 'password'}
                  value={byoApiKey}
                  onChange={(e) => setByoApiKey(e.target.value)}
                  placeholder={getProviderMeta(byoProvider).keyPlaceholder}
                  autoComplete="off"
                  spellCheck={false}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    padding: '8px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    fontSize: '13.5px',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                  }}
                />
                <button
                  className="sx-account-pill"
                  type="button"
                  onClick={() => setByoShowKey((prev) => !prev)}
                  style={{
                    padding: '8px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink-secondary)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {byoShowKey ? 'Hide' : 'Show'}
                </button>
              </div>
              <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--sx-ink-muted)' }}>
                {getProviderMeta(byoProvider).keyPrefixHint}
              </span>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
              Model ID
              <input
                type="text"
                value={byoModel}
                onChange={(e) => setByoModel(e.target.value)}
                placeholder={getProviderMeta(byoProvider).defaultModel}
                style={{
                  padding: '8px 11px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  fontSize: '13.5px',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink)',
                }}
              />
              <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--sx-ink-muted)' }}>
                Default: <code>{getProviderMeta(byoProvider).defaultModel}</code>
              </span>
            </label>

            {byoProvider === 'custom_https' && (
              <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                Custom HTTPS Base URL
                <input
                  type="url"
                  value={byoCustomBaseUrl}
                  onChange={(e) => setByoCustomBaseUrl(e.target.value)}
                  placeholder="https://api.groq.com/openai/v1"
                  style={{
                    padding: '8px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    fontSize: '13.5px',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                  }}
                />
                <span style={{ fontSize: '11.5px', fontWeight: 500, color: 'var(--sx-ink-muted)' }}>
                  Must use <code>https://</code> (OpenAI-compatible <code>/v1</code> endpoint)
                </span>
              </label>
            )}
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--sx-ink)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={byoAutoTranslate}
              onChange={(e) => handleToggleByoAutoTranslate(e.target.checked)}
            />
            Auto-translate listings into my active language using my BYO-AI key
          </label>

          {byoStatusMsg && (
            <div
              role={byoStatusMsg.tone === 'error' ? 'alert' : 'status'}
              style={{
                padding: '10px 12px',
                borderRadius: '9px',
                fontSize: '13px',
                fontWeight: 600,
                backgroundColor:
                  byoStatusMsg.tone === 'success'
                    ? 'var(--sx-fp-great-deal-soft)'
                    : byoStatusMsg.tone === 'error'
                      ? 'var(--sx-danger-soft)'
                      : 'var(--sx-brand-soft)',
                border:
                  byoStatusMsg.tone === 'success'
                    ? '1px solid var(--sx-success)'
                    : byoStatusMsg.tone === 'error'
                      ? '1px solid var(--sx-danger)'
                      : '1px solid var(--sx-brand-border)',
                color:
                  byoStatusMsg.tone === 'success'
                    ? 'var(--sx-success)'
                    : byoStatusMsg.tone === 'error'
                      ? 'var(--sx-danger)'
                      : 'var(--sx-brand)',
              }}
            >
              {byoStatusMsg.text}
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              className="sx-account-pill"
              type="button"
              disabled={byoTesting}
              onClick={() => void handleTestByoConnection()}
              style={{
                padding: '9px 15px',
                borderRadius: '9px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: byoTesting ? 'not-allowed' : 'pointer',
              }}
            >
              {byoTesting ? 'Testing Connection…' : 'Test Connection'}
            </button>

            <button
              className="sx-account-pill"
              data-kind="primary"
              type="submit"
              style={{
                padding: '9px 18px',
                borderRadius: '9px',
                border: 'none',
                backgroundColor: 'var(--sx-brand)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
              }}
            >
              Save on This Browser
            </button>

            {byoSavedConfig && !byoConfirmRemove && (
              <button
                className="sx-account-pill"
                data-kind="danger"
                type="button"
                onClick={() => setByoConfirmRemove(true)}
                style={{
                  padding: '9px 14px',
                  borderRadius: '9px',
                  border: '1px solid var(--sx-danger)',
                  backgroundColor: 'var(--sx-danger-soft)',
                  color: 'var(--sx-danger)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Remove Key
              </button>
            )}

            {byoSavedConfig && byoConfirmRemove && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-danger)' }}>
                  Confirm removing key from this browser?
                </span>
                <button
                  className="sx-account-pill"
                  data-kind="danger"
                  type="button"
                  onClick={handleRemoveByoKey}
                  style={{
                    padding: '7px 12px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: 'var(--sx-danger)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Yes, Remove
                </button>
                <button
                  className="sx-account-pill"
                  type="button"
                  onClick={() => setByoConfirmRemove(false)}
                  style={{
                    padding: '7px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t('aiConnectCancel')}
                </button>
              </div>
            )}
          </div>
        </form>
      </section>

      {/* Ready-to-Copy Client Snippets (Always visible so developers can preview immediately) */}
      <section
        className="sx-account-section sx-account-ai-snippets"
        aria-labelledby="mcp-snippets-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '14px',
          }}
        >
          <div>
            <h2 id="mcp-snippets-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              {t('aiConnectConfigSnippetsTitle')} <span className="sx-desktop-only">(6)</span>
            </h2>
            <p className="sx-desktop-only" style={{ margin: '2px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
              Configured for <code>{liveMcpEndpointUrl}</code> with strict zero-PII redaction.
            </p>
          </div>

          {ephemeralPatPlaintext && (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '12.5px',
                fontWeight: 700,
                color: 'var(--sx-success)',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={injectMintedPatInSnippets}
                onChange={(e) => setInjectMintedPatInSnippets(e.target.checked)}
              />
              Embed freshly minted PAT in snippet
            </label>
          )}
        </div>

        <div className="sx-account-chiprow sx-scrollbar-hidden" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '12px' }}>
          {(
            [
              'claude_web',
              'chatgpt',
              'claude_desktop',
              'gemini_cli',
              'cursor',
              'vscode',
            ] as const
          ).map((hostKey) => {
            const active = activeSnippetHost === hostKey;
            return (
              <button
                className="sx-account-chip"
                aria-pressed={active}
                key={hostKey}
                type="button"
                onClick={() => setActiveSnippetHost(hostKey)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: active ? '1px solid var(--sx-brand)' : '1px solid var(--sx-border)',
                  backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface-subtle)',
                  color: active ? '#FFFFFF' : 'var(--sx-ink)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {snippetsByHost[hostKey].title}
              </button>
            );
          })}
        </div>

        <div
          className="sx-account-ai-code"
          style={{
            backgroundColor: '#0F172A',
            color: '#E2E8F0',
            borderRadius: '12px',
            padding: '16px',
          }}
        >
          <div
            className="sx-account-contents"
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
              fontSize: '12.5px',
              color: '#94A3B8',
            }}
          >
            <span>
              Config: <strong style={{ color: '#F8FAFC' }}>{snippetsByHost[activeSnippetHost].fileHint}</strong>
            </span>
            <button
              className="sx-account-pill"
              type="button"
              onClick={() =>
                void copyToClipboard(
                  snippetsByHost[activeSnippetHost].json,
                  `snippet-${activeSnippetHost}`,
                )
              }
              style={{
                padding: '6px 12px',
                borderRadius: '7px',
                border: '1px solid #3B82F6',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <span className="sx-account-only">
                <SxIcon name="copy" size={18} />
              </span>
              {copiedTag === `snippet-${activeSnippetHost}` ? t('aiConnectCopiedToast') : t('aiConnectCopyConfig')}
            </button>
          </div>
          <pre
            style={{
              margin: 0,
              overflowX: 'auto',
              fontSize: '12.5px',
              lineHeight: 1.5,
              fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            }}
          >
            {snippetsByHost[activeSnippetHost].json}
          </pre>
        </div>
      </section>

      {/* Collapsible 39 Live MCP Tools & Resources Catalog */}
      <section
        className="sx-account-section sx-account-ai-catalog"
        aria-labelledby="mcp-catalog-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '20px 24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div>
            <h2 id="mcp-catalog-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              39 Live MCP Tools, 4 Resources &amp; 5 Prompts Catalog
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
              21 Public Read &amp; AI tools (5/hr anonymous) · 18 Auth &amp; HITL Write tools · 4 <code>sellox://</code> resources · 5 prompts
            </p>
          </div>
          <button
            className="sx-account-pill"
            type="button"
            aria-expanded={catalogExpanded}
            onClick={() => setCatalogExpanded((prev) => !prev)}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {catalogExpanded ? 'Hide Full Catalog ▲' : 'Explore All 39 Tools ▼'}
          </button>
        </div>

        {catalogExpanded && (
          <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: '14.5px', fontWeight: 800, color: 'var(--sx-success)' }}>
                Public Read &amp; AI Tools ({MCP_PUBLIC_READ_AI_TOOLS.length})
              </h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '8px',
                }}
              >
                {MCP_PUBLIC_READ_AI_TOOLS.map((tool) => (
                  <div
                    key={tool.name}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      border: '1px solid var(--sx-border-subtle)',
                    }}
                  >
                    <code style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                      {tool.name}
                    </code>
                    <div style={{ fontSize: '12px', color: 'var(--sx-ink-secondary)', marginTop: '3px' }}>
                      {tool.summary}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 style={{ margin: '0 0 10px', fontSize: '14.5px', fontWeight: 800, color: 'var(--sx-brand)' }}>
                Auth &amp; HITL Write Tools ({MCP_AUTH_HITL_WRITE_TOOLS.length})
              </h3>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))',
                  gap: '8px',
                }}
              >
                {MCP_AUTH_HITL_WRITE_TOOLS.map((tool) => (
                  <div
                    key={tool.name}
                    style={{
                      padding: '10px 12px',
                      borderRadius: '10px',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      border: '1px solid var(--sx-border-subtle)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
                      <code style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                        {tool.name}
                      </code>
                      {tool.hitl && (
                        <span
                          style={{
                            padding: '1px 6px',
                            borderRadius: '999px',
                            fontSize: '10.5px',
                            fontWeight: 800,
                            backgroundColor: 'var(--sx-gold-soft)',
                            color: 'var(--sx-gold)',
                          }}
                        >
                          HITL
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--sx-ink-secondary)', marginTop: '3px' }}>
                      {tool.summary}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                gap: '12px',
              }}
            >
              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border-subtle)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--sx-ink)', marginBottom: '6px' }}>
                  4 Live <code>sellox://</code> Resources
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--sx-ink-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {MCP_RESOURCES_LIST.map((r) => (
                    <li key={r.uri}>
                      <code style={{ color: 'var(--sx-ink)' }}>{r.uri}</code> — {r.summary}
                    </li>
                  ))}
                </ul>
              </div>

              <div
                style={{
                  padding: '12px 14px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border-subtle)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '13.5px', color: 'var(--sx-ink)', marginBottom: '6px' }}>
                  5 Built-in Prompt Templates
                </div>
                <ul style={{ margin: 0, paddingLeft: '18px', fontSize: '12.5px', color: 'var(--sx-ink-secondary)', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  {MCP_PROMPTS_LIST.map((p) => (
                    <li key={p.name}>
                      <code style={{ color: 'var(--sx-ink)' }}>{p.name}</code> — {p.summary}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Starter "Try asking" Prompt Cards */}
      <section
        className="sx-account-section sx-account-ai-starters"
        aria-labelledby="try-asking-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
        }}
      >
        <div style={{ marginBottom: '14px' }}>
          <h2 id="try-asking-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            {t('aiConnectTryAskingTitle')}
          </h2>
          <p style={{ margin: '3px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
            Copy any starter prompt into Claude, Gemini CLI, Cursor, or launch it directly in the Sell-Ox AI Assistant.
          </p>
        </div>

        <div
          className="sx-account-ai-starter-row sx-scrollbar-hidden"
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '12px',
          }}
        >
          {STARTER_PROMPTS.map((card) => (
            <article
              key={card.id}
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '10px',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <span
                  style={{
                    alignSelf: 'flex-start',
                    padding: '2px 8px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--sx-brand-soft)',
                    color: 'var(--sx-brand)',
                    fontSize: '11px',
                    fontWeight: 800,
                  }}
                >
                  {card.tag}
                </span>
                <strong style={{ fontSize: '14.5px', color: 'var(--sx-ink)' }}>
                  {card.title}
                </strong>
                <p style={{ margin: 0, fontSize: '12.5px', color: 'var(--sx-ink-secondary)', lineHeight: 1.45 }}>
                  &ldquo;{card.prompt}&rdquo;
                </p>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <button
                  className="sx-account-pill"
                  type="button"
                  onClick={() => void copyToClipboard(card.prompt, `prompt-${card.id}`)}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '7px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {copiedTag === `prompt-${card.id}` ? `✓ ${t('actionCopied')}` : t('actionCopy')}
                </button>
                <Link
                  className="sx-account-pill"
                  data-kind="primary"
                  href={`/assistant?prompt=${encodeURIComponent(card.prompt)}`}
                  style={{
                    padding: '6px 11px',
                    borderRadius: '7px',
                    backgroundColor: 'var(--sx-brand)',
                    color: '#FFFFFF',
                    fontSize: '12px',
                    fontWeight: 700,
                    textDecoration: 'none',
                  }}
                >
                  Try in Assistant →
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {!hydrated ? (
        <div style={{ padding: '28px', color: 'var(--sx-ink-secondary)' }}>{t('statusLoading')}</div>
      ) : !session ? (
        <section
          className="sx-account-card sx-account-ai-guest"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '21px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            Sign in to mint PATs, manage OAuth AI clients &amp; issue Public API keys
          </h2>
          <p style={{ margin: '0 0 18px', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
            Without signing in, MCP allows 5 calls an hour. Sign in for 50 a day and up to 100 records a call. Verified dealers get 200 a day and up to 1,000 records a call. These limits are only for AI apps connected through MCP. The AI inside Sell-Ox is separate.
          </p>
          <Link
            className="sx-account-pill"
            data-kind="primary"
            href="/login"
            style={{
              display: 'inline-flex',
              padding: '10px 20px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-brand)',
              color: '#FFFFFF',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            {t('actionSignIn')}
          </Link>
        </section>
      ) : (
        <>
          {errorMsg && (
            <div
              key={errorMsg}
              className="sx-account-toast"
              role="alert"
              style={{
                backgroundColor: 'var(--sx-danger-soft)',
                border: '1px solid var(--sx-danger)',
                color: 'var(--sx-danger)',
                borderRadius: '12px',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              key={successMsg}
              className="sx-account-toast"
              role="status"
              style={{
                backgroundColor: 'rgba(16, 185, 129, 0.12)',
                border: '1px solid var(--sx-success)',
                color: 'var(--sx-success)',
                borderRadius: '12px',
                padding: '12px 16px',
                fontSize: '14px',
                fontWeight: 600,
              }}
            >
              {successMsg}
            </div>
          )}

          <div className="sx-account-only sx-account-card sx-account-ai-status">
            {mcpStatus ? (
              <>
                <div
                  className="sx-account-ai-online"
                  data-online={mcpStatus.serverStatus !== 'OFFLINE'}
                >
                  {mcpStatus.serverStatus === 'ONLINE'
                    ? t('aiConnectServerOnline')
                    : mcpStatus.serverStatus === 'OFFLINE'
                      ? t('aiConnectServerOffline')
                      : mcpStatus.serverStatus}
                </div>
                <div className="sx-account-ai-url">
                  <code>{liveMcpEndpointUrl}</code>
                  <button
                    type="button"
                    className="sx-account-textbtn"
                    onClick={() => void copyToClipboard(liveMcpEndpointUrl, 'endpoint-url')}
                  >
                    <SxIcon name="copy" size={16} />
                    {t('aiConnectCopyUrl')}
                  </button>
                </div>
                <div className="sx-account-ai-calls sx-tabular">
                  {t('aiConnectDailyCalls', {
                    used: mcpStatus.quota.dailyUsed.toLocaleString('en-IN'),
                    limit: mcpStatus.quota.dailyLimit.toLocaleString('en-IN'),
                    tier: mcpStatus.quota.tier.charAt(0) + mcpStatus.quota.tier.slice(1).toLowerCase(),
                  })}
                </div>
                <div
                  className="sx-account-meter"
                  data-tone={quotaPct >= 100 ? 'danger' : quotaPct >= 80 ? 'warning' : undefined}
                >
                  <span style={{ width: `${quotaPct}%` }} />
                </div>
                <div className="sx-account-ai-resets">{t('aiConnectResetsAtIst')}</div>
              </>
            ) : (
              t('statusLoading')
            )}
          </div>

          {/* Live MCP Status & Quota Meter */}
          <section
            className="sx-desktop-only"
            aria-labelledby="mcp-status-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <h2 id="mcp-status-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800 }}>
                  Live MCP Server Status &amp; Daily Quota
                </h2>
                {mcpStatus && (
                  <span
                    style={{
                      padding: '3px 10px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 800,
                      backgroundColor:
                        mcpStatus.serverStatus === 'ONLINE'
                          ? 'var(--sx-fp-great-deal-soft)'
                          : mcpStatus.serverStatus === 'DEGRADED'
                            ? 'var(--sx-fp-slightly-high-soft)'
                            : 'var(--sx-danger-soft)',
                      color:
                        mcpStatus.serverStatus === 'ONLINE'
                          ? 'var(--sx-success)'
                          : mcpStatus.serverStatus === 'DEGRADED'
                            ? 'var(--sx-warning)'
                            : 'var(--sx-danger)',
                    }}
                  >
                    ● {mcpStatus.serverStatus === 'ONLINE' ? t('aiConnectServerOnline') : mcpStatus.serverStatus === 'OFFLINE' ? t('aiConnectServerOffline') : mcpStatus.serverStatus}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => void loadAllAiConnectData(auditToolFilter)}
                style={{
                  padding: '7px 13px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                {loading ? t('statusLoading') : t('aiConnectRefresh')}
              </button>
            </div>

            {mcpStatus ? (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '14px',
                }}
              >
                <div
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    border: '1px solid var(--sx-border-subtle)',
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', fontWeight: 600 }}>
                    {t('aiConnectDailyCalls', {
                      used: mcpStatus.quota.dailyUsed.toLocaleString('en-IN'),
                      limit: mcpStatus.quota.dailyLimit.toLocaleString('en-IN'),
                      tier: mcpStatus.quota.tier,
                    })}
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 800, margin: '4px 0 8px', color: 'var(--sx-ink)' }}>
                    {mcpStatus.quota.dailyUsed.toLocaleString('en-IN')} /{' '}
                    {mcpStatus.quota.dailyLimit.toLocaleString('en-IN')}
                  </div>
                  <div
                    style={{
                      height: '8px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${quotaPct}%`,
                        height: '100%',
                        backgroundColor: quotaPct > 85 ? 'var(--sx-danger)' : 'var(--sx-brand)',
                      }}
                    />
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    border: '1px solid var(--sx-border-subtle)',
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', fontWeight: 600 }}>
                    Daily Export Rows
                  </div>
                  <div style={{ fontSize: '20px', fontWeight: 800, margin: '4px 0', color: 'var(--sx-ink)' }}>
                    {mcpStatus.quota.exportsUsedRows.toLocaleString('en-IN')} /{' '}
                    {mcpStatus.quota.exportsDailyLimitRows.toLocaleString('en-IN')}
                  </div>
                  <div style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                    {t('aiConnectResetsAtIst')}
                  </div>
                </div>

                <div
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    border: '1px solid var(--sx-border-subtle)',
                  }}
                >
                  <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', fontWeight: 600 }}>
                    Active Credentials
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: 800, margin: '4px 0', color: 'var(--sx-ink)' }}>
                    {mcpStatus.activePatCount} / {mcpStatus.maxActivePatLimit ?? 10} PATs ·{' '}
                    {mcpStatus.connectedOauthClientsCount} OAuth Clients
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--sx-ink-secondary)' }}>
                    OAuth 2.1: <strong>{mcpStatus.oauthEnabled ? 'Enabled' : 'Disabled'}</strong> ·
                    HITL Writes: <strong>{mcpStatus.writesEnabled ? 'Enabled' : 'Read-Only'}</strong>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>Loading MCP quota summary…</div>
            )}
          </section>

          {/* Personal Access Tokens (sx_pat_*) */}
          <section
            className="sx-account-section sx-account-ai-pat"
            aria-labelledby="pat-section-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '18px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <h2 id="pat-section-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                  {t('aiConnectPatSectionTitle')}{' '}
                  <span className="sx-desktop-only">
                    (<code>sx_pat_*</code>)
                  </span>
                </h2>
                <p className="sx-desktop-only" style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
                  {t('aiConnectShowOnceBody')}
                </p>
              </div>

              <button
                className="sx-desktop-only"
                type="button"
                disabled={revokingAllPats || (patTokens.length === 0 && oauthClients.length === 0)}
                onClick={() => void handleEmergencyRevokeAllPats()}
                style={{
                  padding: '8px 14px',
                  borderRadius: '9px',
                  border: '1px solid var(--sx-danger)',
                  backgroundColor: 'var(--sx-danger-soft)',
                  color: 'var(--sx-danger)',
                  fontSize: '12.5px',
                  fontWeight: 800,
                  cursor:
                    revokingAllPats || (patTokens.length === 0 && oauthClients.length === 0)
                      ? 'not-allowed'
                      : 'pointer',
                  opacity: patTokens.length === 0 && oauthClients.length === 0 ? 0.55 : 1,
                }}
              >
                {revokingAllPats ? t('statusLoading') : t('aiConnectRevokeAllTitle')}
              </button>
              <button
                type="button"
                className="sx-account-only sx-account-pill"
                data-kind="primary"
                onClick={() => setMobileSheet('pat')}
              >
                <SxIcon name="add" size={18} />
                {t('aiConnectGeneratePat')}
              </button>
            </div>

            {ephemeralPatPlaintext && (
              <div
                className="sx-account-ai-once"
                role="alert"
                style={{
                  backgroundColor: 'var(--sx-gold-soft)',
                  border: '2px solid var(--sx-gold-border)',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ fontWeight: 800, color: 'var(--sx-gold)', fontSize: '14px' }}>
                  {t('aiConnectShowOnceTitle')}
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    flexWrap: 'wrap',
                  }}
                >
                  <code
                    style={{
                      flex: 1,
                      minWidth: '240px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: '#0F172A',
                      color: '#6EE7B7',
                      fontSize: '13px',
                      fontWeight: 700,
                      wordBreak: 'break-all',
                    }}
                  >
                    {ephemeralPatPlaintext}
                  </code>
                  <button
                    className="sx-account-pill"
                    data-kind="primary"
                    type="button"
                    onClick={() => void copyToClipboard(ephemeralPatPlaintext, 'minted-pat')}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: '#7459D9',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedTag === 'minted-pat' ? t('actionCopied') : t('aiConnectCopyToken')}
                  </button>
                  <button
                    className="sx-account-textbtn"
                    type="button"
                    onClick={() => {
                      setEphemeralPatPlaintext(null);
                      setInjectMintedPatInSnippets(false);
                    }}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {t('aiConnectDismiss')}
                  </button>
                </div>
              </div>
            )}

            {/* Mint PAT Form */}
            <form
              className="sx-account-sheet"
              data-open={mobileSheet === 'pat'}
              onSubmit={(e) => void handleMintPat(e)}
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              {sheetHeader(t('aiConnectCreatePatTitle'))}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                  gap: '12px',
                }}
              >
                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                  {t('aiConnectTokenLabel')}
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={patName}
                    onChange={(e) => setPatName(e.target.value)}
                    placeholder={t('aiConnectTokenLabelHint')}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '13.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  />
                </label>

                <label className="sx-desktop-only" style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                  {t('aiConnectExpiryLabel')}
                  <select
                    value={patExpiryDays}
                    onChange={(e) => setPatExpiryDays(Number(e.target.value))}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '13.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  >
                    <option value={30}>{t('aiConnectDaysLabel', { days: 30 })}</option>
                    <option value={90}>{t('aiConnectDaysLabel', { days: 90 })}</option>
                    <option value={180}>{t('aiConnectDaysLabel', { days: 180 })}</option>
                    <option value={365}>{t('aiConnectDaysLabel', { days: 365 })}</option>
                  </select>
                </label>
              </div>

              <fieldset
                style={{
                  border: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <legend style={{ fontSize: '13px', fontWeight: 700, marginBottom: '4px', color: 'var(--sx-ink)' }}>
                  {t('aiConnectScopesLabel')}
                </legend>
                {PAT_READ_SCOPES.map((item) => (
                  <label
                    className="sx-account-ai-check"
                    key={item.scope}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '13px',
                      color: 'var(--sx-ink-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={patScopes.includes(item.scope)}
                      onChange={() => togglePatScope(item.scope)}
                    />
                    <span className="sx-desktop-only">{item.label}</span>
                    <span className="sx-account-only sx-account-ai-scope">
                      <strong>{t(PAT_SCOPE_COPY[item.scope]?.label ?? item.label)}</strong>
                      <small>{t(PAT_SCOPE_COPY[item.scope]?.desc ?? item.scope)}</small>
                    </span>
                  </label>
                ))}
              </fieldset>

              <div className="sx-account-only" role="group" aria-label={t('aiConnectExpiryLabel')}>
                <div className="sx-account-title">{t('aiConnectExpiryLabel')}</div>
                <div className="sx-account-wrap sx-account-ai-days">
                  {PAT_EXPIRY_DAYS.map((days) => (
                    <button
                      key={days}
                      type="button"
                      className="sx-account-chip"
                      aria-pressed={patExpiryDays === days}
                      onClick={() => setPatExpiryDays(days)}
                    >
                      {t('aiConnectDaysLabel', { days })}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <button
                  type="submit"
                  disabled={mintingPat}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: 'var(--sx-brand)',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    cursor: mintingPat ? 'not-allowed' : 'pointer',
                  }}
                >
                  {mintingPat ? (
                    t('statusLoading')
                  ) : (
                    <>
                      <span className="sx-desktop-only">+ </span>
                      {t('aiConnectGeneratePat')}
                    </>
                  )}
                </button>
              </div>
            </form>

            {/* Active PAT List */}
            {patTokens.length === 0 ? (
              <div className="sx-account-card" style={{ fontSize: '13.5px', color: 'var(--sx-ink-muted)' }}>
                {t('aiConnectNoTokensYet')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {patTokens.map((token) => (
                  <div
                    className="sx-account-card sx-account-ai-item"
                    key={token.id}
                    style={{
                      border: '1px solid var(--sx-border)',
                      borderRadius: '10px',
                      padding: '13px 15px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: '14.5px', color: 'var(--sx-ink)' }}>{token.name}</strong>
                        <code
                          style={{
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--sx-surface-elevated)',
                            color: 'var(--sx-ink)',
                            fontSize: '12px',
                          }}
                        >
                          {token.tokenPrefix}…
                        </code>
                        <span style={{ fontSize: '12px', color: 'var(--sx-ink-secondary)' }}>
                          Scopes: {token.scopes.join(', ')}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', marginTop: '3px' }}>
                        Created {new Date(token.createdAt).toLocaleDateString('en-IN')}
                        {token.expiresAt &&
                          ` · Expires ${new Date(token.expiresAt).toLocaleDateString('en-IN')}`}
                        {token.lastUsedAt
                          ? ` · Last used ${new Date(token.lastUsedAt).toLocaleString('en-IN')}`
                          : ` · ${t('aiConnectNeverUsed')}`}
                      </div>
                    </div>

                    <button
                      className="sx-account-textbtn"
                      data-danger="true"
                      type="button"
                      onClick={() => void handleRevokePat(token.id, token.tokenPrefix)}
                      style={{
                        padding: '7px 13px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-danger)',
                        backgroundColor: 'var(--sx-danger-soft)',
                        color: 'var(--sx-danger)',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {t('aiConnectRevoke')}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Connected OAuth Clients & Per-Client HITL Approval Policies */}
          <section
            className="sx-account-section sx-account-ai-oauth"
            aria-labelledby="oauth-clients-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <h2 id="oauth-clients-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                {t('aiConnectConnectedOauthTitle')}
              </h2>
              <p className="sx-desktop-only" style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
                {t('aiConnectOauthWriteNotice')}
              </p>
            </div>

            {oauthClients.length === 0 && clientPolicies.length === 0 ? (
              <div
                className="sx-account-card"
                style={{
                  padding: '16px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  fontSize: '13.5px',
                  color: 'var(--sx-ink-secondary)',
                }}
              >
                {t('aiConnectOauthEmpty')}
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {oauthClients.map((client) => {
                  const policy = policyByClientId.get(client.clientId);
                  const currentRule = policy?.defaultRule ?? 'ALLOW_LOW_RISK';
                  const isSaving = savingPolicyClientId === client.clientId;
                  return (
                    <div
                      className="sx-account-card sx-account-ai-item"
                      key={client.id}
                      style={{
                        border: '1px solid var(--sx-border)',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <strong style={{ fontSize: '15px', color: 'var(--sx-ink)' }}>{client.clientName}</strong>{' '}
                        <code style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>({client.clientId})</code>
                        <div style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)', marginTop: '3px' }}>
                          Scopes: {client.scopes.join(', ')}
                          {client.lastUsedAt &&
                            ` · Last active ${new Date(client.lastUsedAt).toLocaleString('en-IN')}`}
                        </div>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <select
                          aria-label={`Approval policy for ${client.clientName}`}
                          value={currentRule}
                          disabled={isSaving}
                          onChange={(e) =>
                            void handleSaveClientPolicy(
                              client.clientId,
                              e.target.value as McpClientApprovalRule,
                              policy?.kindOverrides,
                            )
                          }
                          style={{
                            padding: '7px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                          }}
                        >
                          {APPROVAL_RULES.map((rule) => (
                            <option key={rule} value={rule}>
                              {rule}
                            </option>
                          ))}
                        </select>

                        <button
                          className="sx-account-textbtn"
                          data-danger="true"
                          type="button"
                          onClick={() => void handleDisconnectOauthClient(client.clientId)}
                          style={{
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-danger)',
                            backgroundColor: 'var(--sx-danger-soft)',
                            color: 'var(--sx-danger)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {t('aiConnectOauthDisconnect')}
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Policies configured for clients not currently in oauthClients */}
                {clientPolicies
                  .filter((p) => !oauthClients.some((c) => c.clientId === p.clientId))
                  .map((p) => (
                    <div
                      className="sx-account-card sx-account-ai-item"
                      key={p.clientId}
                      style={{
                        border: '1px solid var(--sx-border)',
                        borderRadius: '12px',
                        padding: '14px 16px',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '12px',
                      }}
                    >
                      <div>
                        <strong style={{ color: 'var(--sx-ink)' }}>{p.clientName}</strong>{' '}
                        <code style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>({p.clientId})</code>
                        <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                          Default Rule: <strong>{p.defaultRule}</strong> · Overrides:{' '}
                          {Object.keys(p.kindOverrides).length > 0
                            ? JSON.stringify(p.kindOverrides)
                            : 'None'}
                        </div>
                      </div>
                      <select
                        value={p.defaultRule}
                        disabled={savingPolicyClientId === p.clientId}
                        onChange={(e) =>
                          void handleSaveClientPolicy(
                            p.clientId,
                            e.target.value as McpClientApprovalRule,
                            p.kindOverrides,
                          )
                        }
                        style={{
                          padding: '7px 10px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                        }}
                      >
                        {APPROVAL_RULES.map((rule) => (
                          <option key={rule} value={rule}>
                            {rule}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
              </div>
            )}

            <div
              className="sx-account-only sx-account-card sx-account-ai-policy"
              role="radiogroup"
              aria-label={t('aiConnectPolicySemanticLabel', { clientName: policyClientName })}
            >
              <h3>
                <SxIcon name="shield" size={20} />
                {t('aiConnectPolicyHeader', { clientName: policyClientName })}
              </h3>
              {APPROVAL_RULES.map((rule) => (
                <button
                  key={rule}
                  type="button"
                  role="radio"
                  className="sx-account-ai-rule"
                  aria-checked={policyClientRule === rule}
                  disabled={savingPolicyClientId !== null}
                  onClick={() =>
                    void handleSaveClientPolicy(policyClientId, rule, policyClient?.kindOverrides)
                  }
                >
                  <span>
                    <strong>{t(APPROVAL_RULE_COPY[rule].title)}</strong>
                    <span>{t(APPROVAL_RULE_COPY[rule].desc)}</span>
                  </span>
                </button>
              ))}
              {policyClientRule === 'NEVER_ALLOW' ? (
                <div className="sx-account-notice">
                  {t('aiConnectPolicyNeverAllowWarning', { clientName: policyClientName })}
                </div>
              ) : null}
            </div>

            {/* Direct Policy Upsert Form */}
            <form
              className="sx-account-sheet"
              data-open={mobileSheet === 'policy'}
              onSubmit={(e) => {
                e.preventDefault();
                if (!policyClientIdInput.trim()) return;
                const overrides = includeKindOverride
                  ? { [policyOverrideKind]: policyOverrideRule }
                  : undefined;
                void handleSaveClientPolicy(
                  policyClientIdInput.trim(),
                  policyDefaultRuleInput,
                  overrides,
                );
                setMobileSheet(null);
              }}
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                borderRadius: '12px',
                padding: '14px 16px',
                display: 'flex',
                flexWrap: 'wrap',
                gap: '10px',
                alignItems: 'end',
              }}
            >
              {sheetHeader(t('aiConnectPolicyHeader', { clientName: 'OAuth Client ID' }))}
              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                OAuth Client ID
                <input
                  type="text"
                  minLength={4}
                  maxLength={128}
                  value={policyClientIdInput}
                  onChange={(e) => setPolicyClientIdInput(e.target.value)}
                  placeholder="e.g. claude-desktop"
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    fontSize: '13px',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                  }}
                />
              </label>

              <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                Default Approval Rule
                <select
                  value={policyDefaultRuleInput}
                  onChange={(e) =>
                    setPolicyDefaultRuleInput(e.target.value as McpClientApprovalRule)
                  }
                  style={{
                    padding: '7px 10px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    fontSize: '13px',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
                  }}
                >
                  {APPROVAL_RULES.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </label>

              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--sx-ink)',
                  paddingBottom: '8px',
                }}
              >
                <input
                  type="checkbox"
                  checked={includeKindOverride}
                  onChange={(e) => setIncludeKindOverride(e.target.checked)}
                />
                Add Action-Kind Override
              </label>

              {includeKindOverride && (
                <>
                  <select
                    value={policyOverrideKind}
                    onChange={(e) => setPolicyOverrideKind(e.target.value as AgentActionKind)}
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '12.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  >
                    {ACTION_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                  <select
                    value={policyOverrideRule}
                    onChange={(e) =>
                      setPolicyOverrideRule(e.target.value as McpClientApprovalRule)
                    }
                    style={{
                      padding: '7px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '12.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  >
                    {APPROVAL_RULES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </>
              )}

              <button
                type="submit"
                disabled={!policyClientIdInput.trim() || savingPolicyClientId !== null}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: 'var(--sx-brand)',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: !policyClientIdInput.trim() ? 'not-allowed' : 'pointer',
                }}
              >
                Save Policy
              </button>
            </form>
          </section>

          {/* Public REST API Developer Keys (/public/v1/*) */}
          <section
            className="sx-account-section sx-account-ai-pubkeys"
            aria-labelledby="public-api-keys-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
            }}
          >
            <div>
              <h2 id="public-api-keys-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                Public REST API Developer Keys (<code>/public/v1/*</code>)
              </h2>
              <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--sx-ink-muted)' }}>
                Issue tiered <code>sx_pub_test_*</code> (Sandbox) or <code>sx_pub_live_*</code> (Starter / Partner)
                keys for third-party REST integrations and partner webhooks.
              </p>
            </div>

            <button
              type="button"
              className="sx-account-only sx-account-pill"
              onClick={() => setMobileSheet('publicKey')}
            >
              <SxIcon name="add" size={18} />
              Issue Public REST API Key
            </button>

            {ephemeralPubKeyPlaintext && (
              <div
                className="sx-account-ai-once"
                role="alert"
                style={{
                  backgroundColor: 'var(--sx-brand-soft)',
                  border: '2px solid var(--sx-brand)',
                  borderRadius: '12px',
                  padding: '16px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                }}
              >
                <div style={{ fontWeight: 800, color: 'var(--sx-brand)', fontSize: '14px' }}>
                  Copy your Public REST API Key now — plaintext is displayed once in RAM only!
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                  <code
                    style={{
                      flex: 1,
                      minWidth: '240px',
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: '#0F172A',
                      color: '#93C5FD',
                      fontSize: '13px',
                      fontWeight: 700,
                      wordBreak: 'break-all',
                    }}
                  >
                    {ephemeralPubKeyPlaintext}
                  </code>
                  <button
                    className="sx-account-pill"
                    data-kind="primary"
                    type="button"
                    onClick={() =>
                      void copyToClipboard(ephemeralPubKeyPlaintext, 'minted-pubkey')
                    }
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor: 'var(--sx-brand)',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    {copiedTag === 'minted-pubkey' ? 'Copied!' : '1-Click Copy API Key'}
                  </button>
                  <button
                    className="sx-account-textbtn"
                    type="button"
                    onClick={() => setEphemeralPubKeyPlaintext(null)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                      fontSize: '12.5px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Clear from RAM
                  </button>
                </div>
              </div>
            )}

            <form
              className="sx-account-sheet"
              data-open={mobileSheet === 'publicKey'}
              onSubmit={(e) => void handleMintPublicKey(e)}
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {sheetHeader('Issue Public REST API Key')}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '12px',
                }}
              >
                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                  Application / Integration Name
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={pubKeyName}
                    onChange={(e) => setPubKeyName(e.target.value)}
                    placeholder="e.g. Kochi Price Tracker Bot"
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '13.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  />
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                  Quota Tier
                  <select
                    value={pubKeyTier}
                    onChange={(e) => setPubKeyTier(e.target.value as PublicApiTier)}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '13.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  >
                    <option value="SANDBOX">SANDBOX (sx_pub_test_* · 30 RPM / 1k RPD)</option>
                    <option value="STARTER">STARTER (sx_pub_live_* · 120 RPM / 10k RPD)</option>
                    <option value="PARTNER">PARTNER (sx_pub_live_* · 600 RPM / 100k RPD)</option>
                  </select>
                </label>

                <label style={{ display: 'flex', flexDirection: 'column', gap: '5px', fontSize: '13px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                  Expiry (Days)
                  <select
                    value={pubKeyExpiryDays}
                    onChange={(e) => setPubKeyExpiryDays(Number(e.target.value))}
                    style={{
                      padding: '8px 11px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      fontSize: '13.5px',
                      backgroundColor: 'var(--sx-surface)',
                      color: 'var(--sx-ink)',
                    }}
                  >
                    <option value={30}>30 days</option>
                    <option value={90}>90 days</option>
                    <option value={365}>365 days</option>
                  </select>
                </label>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                {PUBLIC_KEY_SCOPES.map((sc) => (
                  <label
                    className="sx-account-ai-check"
                    key={sc}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      fontSize: '12.5px',
                      fontWeight: 600,
                      color: 'var(--sx-ink-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={pubKeyScopes.includes(sc)}
                      onChange={() => togglePubKeyScope(sc)}
                    />
                    <code>{sc}</code>
                  </label>
                ))}
              </div>

              <div>
                <button
                  type="submit"
                  disabled={mintingPubKey}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '9px',
                    border: 'none',
                    backgroundColor: 'var(--sx-brand)',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    cursor: mintingPubKey ? 'not-allowed' : 'pointer',
                  }}
                >
                  {mintingPubKey ? 'Issuing Key…' : '+ Issue Public REST API Key'}
                </button>
              </div>
            </form>

            {publicKeys.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {publicKeys.map((k) => (
                  <div
                    className="sx-account-card sx-account-ai-item"
                    key={k.id}
                    style={{
                      border: '1px solid var(--sx-border)',
                      borderRadius: '10px',
                      padding: '13px 15px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '12px',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ color: 'var(--sx-ink)' }}>{k.name}</strong>
                        <code
                          style={{
                            padding: '2px 7px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--sx-surface-elevated)',
                            color: 'var(--sx-ink)',
                            fontSize: '12px',
                          }}
                        >
                          {k.keyPrefix}…
                        </code>
                        <span
                          style={{
                            padding: '2px 8px',
                            borderRadius: '999px',
                            fontSize: '11px',
                            fontWeight: 800,
                            backgroundColor:
                              k.status === 'ACTIVE'
                                ? 'rgba(16, 185, 129, 0.14)'
                                : 'var(--sx-surface-elevated)',
                            color:
                              k.status === 'ACTIVE'
                                ? 'var(--sx-success)'
                                : 'var(--sx-ink-muted)',
                          }}
                        >
                          {k.tier} · {k.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', marginTop: '3px' }}>
                        {k.rateLimitRpm} RPM / {k.dailyQuota.toLocaleString('en-IN')} RPD · Scopes:{' '}
                        {k.scopes.join(', ')}
                      </div>
                    </div>

                    {k.status === 'ACTIVE' && (
                      <button
                        className="sx-account-textbtn"
                        data-danger="true"
                        type="button"
                        onClick={() => void handleRevokePublicKey(k.id, k.keyPrefix)}
                        style={{
                          padding: '7px 13px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-danger)',
                          backgroundColor: 'var(--sx-danger-soft)',
                          color: 'var(--sx-danger)',
                          fontSize: '12.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Live MCP Audit Activity Table */}
          <section
            className="sx-account-section sx-account-ai-audit"
            aria-labelledby="mcp-audit-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px 24px',
            }}
          >
            <div
              className="sx-account-contents"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                marginBottom: '14px',
              }}
            >
              <h2 id="mcp-audit-heading" className="sx-account-heading" style={{ margin: 0, fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                {t('aiConnectAuditTitle')}
              </h2>

              <form
                className="sx-account-ai-filter"
                onSubmit={(e) => {
                  e.preventDefault();
                  void loadAllAiConnectData(auditToolFilter);
                }}
                style={{ display: 'flex', gap: '8px' }}
              >
                <input
                  type="text"
                  value={auditToolFilter}
                  onChange={(e) => setAuditToolFilter(e.target.value)}
                  placeholder="Filter by tool (e.g. search_listings)"
                  style={{
                    padding: '7px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '13px',
                  }}
                />
                <button
                  type="submit"
                  style={{
                    padding: '7px 13px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '13px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {t('actionFilter')}
                </button>
              </form>
            </div>

            {/* Quick Tool-Filter Chips */}
            <div className="sx-account-chiprow sx-scrollbar-hidden" style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
              {AUDIT_QUICK_FILTERS.map((chip) => {
                const active = auditToolFilter.trim() === chip.value;
                return (
                  <button
                    className="sx-account-chip"
                    aria-pressed={active}
                    key={chip.label}
                    type="button"
                    onClick={() => {
                      setAuditToolFilter(chip.value);
                      void loadAllAiConnectData(chip.value);
                    }}
                    style={{
                      padding: '5px 11px',
                      borderRadius: '999px',
                      border: active ? '1px solid var(--sx-brand)' : '1px solid var(--sx-border)',
                      backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface-subtle)',
                      color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                      fontSize: '12px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {chip.value === '' ? t('aiConnectAllTools') : chip.label}
                  </button>
                );
              })}
            </div>

            {auditEntries.length > 0 ? (
              <div className="sx-account-only sx-account-group">
                {auditEntries.map((entry) => (
                  <div key={entry.id} className="sx-account-ai-log">
                    <span className="sx-account-grow">
                      <code>{entry.tool}</code>
                      <small className="sx-tabular">
                        {[
                          entry.clientName ?? 'PAT Client',
                          `${entry.durationMs}ms`,
                          ...(entry.resultCount == null ? [] : [`${entry.resultCount} results`]),
                          new Date(entry.createdAt).toLocaleString('en-IN'),
                        ].join(' · ')}
                      </small>
                    </span>
                    <span
                      className="sx-account-badge"
                      data-tone={entry.status === 'OK' ? 'success' : 'warning'}
                    >
                      {entry.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {auditEntries.length === 0 ? (
              <div
                className="sx-account-card"
                style={{
                  padding: '24px',
                  textAlign: 'center',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  borderRadius: '12px',
                  color: 'var(--sx-ink-muted)',
                  fontSize: '13.5px',
                }}
              >
                {t('aiConnectAuditEmpty')}
              </div>
            ) : (
              <div className="sx-desktop-only" style={{ overflowX: 'auto' }}>
                <table
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    fontSize: '13px',
                    textAlign: 'left',
                    color: 'var(--sx-ink)',
                  }}
                >
                  <thead>
                    <tr style={{ borderBottom: '2px solid var(--sx-border)', color: 'var(--sx-ink-secondary)' }}>
                      <th style={{ padding: '10px 8px' }}>Time</th>
                      <th style={{ padding: '10px 8px' }}>Tool</th>
                      <th style={{ padding: '10px 8px' }}>Client / Auth</th>
                      <th style={{ padding: '10px 8px' }}>Status</th>
                      <th style={{ padding: '10px 8px' }}>Latency</th>
                      <th style={{ padding: '10px 8px' }}>Rows</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditEntries.map((entry) => (
                      <tr key={entry.id} style={{ borderBottom: '1px solid var(--sx-border-subtle)' }}>
                        <td style={{ padding: '10px 8px', color: 'var(--sx-ink-muted)', whiteSpace: 'nowrap' }}>
                          {new Date(entry.createdAt).toLocaleString('en-IN')}
                        </td>
                        <td style={{ padding: '10px 8px', fontWeight: 700 }}>
                          <code>{entry.tool}</code>
                        </td>
                        <td style={{ padding: '10px 8px' }}>
                          {entry.clientName ?? 'PAT Client'}{' '}
                          {entry.tokenKind && (
                            <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                              ({entry.tokenKind})
                            </span>
                          )}
                        </td>
                        <td style={{ padding: '10px 8px' }}>
                          <span
                            style={{
                              padding: '2px 8px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 800,
                              backgroundColor:
                                entry.status === 'OK'
                                  ? 'rgba(16, 185, 129, 0.14)'
                                  : entry.status === 'APPROVAL_REQUIRED'
                                    ? 'rgba(217, 119, 6, 0.16)'
                                    : 'var(--sx-danger-soft)',
                              color:
                                entry.status === 'OK'
                                  ? 'var(--sx-success)'
                                  : entry.status === 'APPROVAL_REQUIRED'
                                    ? 'var(--sx-warning)'
                                    : 'var(--sx-danger)',
                            }}
                          >
                            {entry.status}
                          </span>
                        </td>
                        <td style={{ padding: '10px 8px', color: 'var(--sx-ink-secondary)' }}>
                          {entry.durationMs} ms
                        </td>
                        <td style={{ padding: '10px 8px', color: 'var(--sx-ink-secondary)' }}>
                          {entry.resultCount ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="sx-account-only sx-account-card sx-account-ai-revoke">
            <h2>{t('aiConnectRevokeAllTitle')}</h2>
            <p>{t('aiConnectRevokeAllSubtitle')}</p>
            <button
              type="button"
              className="sx-account-pill"
              data-kind="danger"
              data-block="true"
              disabled={revokingAllPats || (patTokens.length === 0 && oauthClients.length === 0)}
              onClick={() => void handleEmergencyRevokeAllPats()}
            >
              <SxIcon name="block" size={18} />
              {revokingAllPats ? t('statusLoading') : t('aiConnectRevokeAllTitle')}
            </button>
          </div>
        </>
      )}

      <div className="sx-account-only sx-account-group sx-account-ai-more">
        <Link href="/inbox/agent-actions" className="sx-account-tile-row">
          <SxIcon name="fact_check" size={24} />
          <span className="sx-account-grow">{t('agentActionsAppBarTitle')}</span>
          <SxIcon name="chevron_right" size={20} />
        </Link>
        {session ? (
          <button
            type="button"
            className="sx-account-tile-row"
            onClick={() => setMobileSheet('policy')}
          >
            <SxIcon name="shield" size={24} />
            <span className="sx-account-grow">
              {t('aiConnectPolicyHeader', { clientName: 'OAuth Client ID' })}
            </span>
            <SxIcon name="chevron_right" size={20} />
          </button>
        ) : null}
        <Link href="/developers" className="sx-account-tile-row">
          <SxIcon name="code" size={24} />
          <span className="sx-account-grow">OpenAPI Docs</span>
          <SxIcon name="chevron_right" size={20} />
        </Link>
        {mcpStatus ? (
          <div className="sx-account-ai-facts">
            Daily Export Rows: {mcpStatus.quota.exportsUsedRows.toLocaleString('en-IN')} /{' '}
            {mcpStatus.quota.exportsDailyLimitRows.toLocaleString('en-IN')} ·{' '}
            {mcpStatus.activePatCount} / {mcpStatus.maxActivePatLimit ?? 10} PATs ·{' '}
            {mcpStatus.connectedOauthClientsCount} OAuth Clients · OAuth 2.1:{' '}
            {mcpStatus.oauthEnabled ? 'Enabled' : 'Disabled'} · HITL Writes:{' '}
            {mcpStatus.writesEnabled ? 'Enabled' : 'Read-Only'}
          </div>
        ) : null}
      </div>
    </div>
  );
}
