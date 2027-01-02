'use client';

import type {
  AgentActionDecisionResponse,
  AgentActionKind,
  AiChatHistoryMessage,
  Language,
  ListingCardDto,
  ModeKey,
} from '@sellox/contracts';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  type FormEvent,
  type ReactNode,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useT } from '../../components/LocaleProvider';
import { MobileBarActions } from '../../components/MobileBarSlot';
import { SxIcon } from '../../components/SxIcon';
import { useChatViewport } from '../../components/useChatViewport';
import {
  ASSISTANT_TOOLS,
  buildAssistantSystemPrompt,
  executeAssistantTool,
} from '../../lib/assistantTools';
import {
  type ByoAiConfigV1,
  generateByoAiToolReply,
  getByoAiProviderMeta,
  readByoAiConfig,
  useByoAiConfig,
} from '../../lib/byoAi';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  isBrowser,
  readWebSession,
  resolveConsumerApiBaseUrl,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';

interface CityContextOption {
  readonly key: string;
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
}

interface GpsAnchor {
  readonly lat: number;
  readonly lng: number;
  readonly label: string;
}

const CITY_CONTEXTS: readonly CityContextOption[] = [
  { key: 'all', label: 'All India', lat: 20.5937, lng: 78.9629 },
  { key: 'tvm', label: 'Thiruvananthapuram (Kazhakkoottam)', lat: 8.5581, lng: 76.8816 },
  { key: 'kochi', label: 'Kochi / Ernakulam (Kakkanad)', lat: 10.0099, lng: 76.3616 },
  { key: 'kozhikode', label: 'Kozhikode (Cyberpark)', lat: 11.2588, lng: 75.7865 },
  { key: 'thrissur', label: 'Thrissur (Swaraj Round / Guruvayur)', lat: 10.5276, lng: 76.2144 },
  { key: 'coimbatore', label: 'Coimbatore (RS Puram)', lat: 11.0168, lng: 76.9558 },
  { key: 'bengaluru', label: 'Bengaluru (Indiranagar)', lat: 12.9784, lng: 77.6408 },
  { key: 'chennai', label: 'Chennai (Adyar / OMR)', lat: 13.0827, lng: 80.2707 },
  { key: 'hyderabad', label: 'Hyderabad (HITEC City)', lat: 17.385, lng: 78.4867 },
  { key: 'mumbai', label: 'Mumbai (Bandra)', lat: 19.076, lng: 72.8777 },
  { key: 'delhi', label: 'Delhi NCR', lat: 28.6139, lng: 77.209 },
  { key: 'pune', label: 'Pune (Hinjewadi / Kothrud)', lat: 18.5204, lng: 73.8567 },
  { key: 'kolkata', label: 'Kolkata (Salt Lake)', lat: 22.5726, lng: 88.3639 },
  { key: 'ahmedabad', label: 'Ahmedabad (SG Highway)', lat: 23.0225, lng: 72.5714 },
  { key: 'jaipur', label: 'Jaipur (Malviya Nagar)', lat: 26.9124, lng: 75.7873 },
];

const MODE_KEYS: readonly ModeKey[] = [
  'all',
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
];

const PROMPT_CHIPS: readonly {
  readonly label: string;
  readonly modeKey: ModeKey;
  readonly cityKey: string;
}[] = [
  {
    label: '5 cent plot under 45L in Kochi',
    modeKey: 'real_estate',
    cityKey: 'kochi',
  },
  {
    label: 'Compare best-value cars in Bengaluru',
    modeKey: 'motors',
    cityKey: 'bengaluru',
  },
  {
    label: 'Check fair price for iPhone 15 in Mumbai',
    modeKey: 'gadgets',
    cityKey: 'mumbai',
  },
  {
    label: '2BHK flat under 80L in Pune',
    modeKey: 'real_estate',
    cityKey: 'pune',
  },
];

/** The app's three default suggestions, shown on phones. */
const APP_PROMPT_CHIPS: readonly { readonly labelKey: string; readonly promptKey: string }[] = [
  {
    labelKey: 'assistantDefaultFairDealsLabel',
    promptKey: 'assistantDefaultFairDealsPrompt',
  },
  { labelKey: 'assistantDefaultCompareLabel', promptKey: 'assistantDefaultComparePrompt' },
  {
    labelKey: 'assistantDefaultDraftOfferLabel',
    promptKey: 'assistantDefaultDraftOfferPrompt',
  },
];

const MODE_LISTING_PROMPT_CHIPS: Readonly<Partial<Record<ModeKey, readonly string[]>>> = {
  real_estate: [
    'Is this price fair per cent / sq ft for the area?',
    'What title deed, RERA & encumbrance documents should I verify?',
    'Draft a polite counter-offer message',
    'Compare nearby plots & homes in this locality',
  ],
  motors: [
    'Is this price fair for the model year & odometer?',
    'What RC, insurance & service history checks should I do?',
    'Draft a polite counter-offer message',
    'Compare similar vehicles nearby',
  ],
  gadgets: [
    'Is this price fair for this condition & storage?',
    'What IMEI, battery health & bill checks should I verify?',
    'Draft a polite counter-offer message',
    'Compare similar gadgets nearby',
  ],
  free: [
    'Draft a polite pickup request message',
    'What condition questions should I ask before pickup?',
    'Find similar free giveaways nearby',
  ],
};

const DEFAULT_LISTING_PROMPT_CHIPS: readonly string[] = [
  'Is this price fair for the area?',
  'Draft a polite counter-offer message',
  'What red flags or documents should I verify?',
];

function getListingPromptChips(modeKey: ModeKey): readonly string[] {
  return MODE_LISTING_PROMPT_CHIPS[modeKey] ?? DEFAULT_LISTING_PROMPT_CHIPS;
}

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_STORED_SESSIONS = 50;
const COMPACTION_TRIGGER_TURNS = 10;
const VERBATIM_RECENT_TURNS = 6;
const MAX_ROLLING_SUMMARY_CHARS = 1400;
const MAX_ENTITY_LEDGER_ITEMS = 12;
const MAX_TIER3_HISTORY_CHARS = 6000;
const MAX_HISTORY_MESSAGES = 16;
const MAX_TURN_LISTING_CARDS = 12;

interface ToolCallBadge {
  readonly callId: string;
  readonly tool: string;
  readonly status: 'STARTED' | 'SUCCEEDED' | 'FAILED';
  readonly summary?: string;
}

interface HitlConfirmProposal {
  readonly agentActionId: string;
  readonly kind: AgentActionKind;
  readonly summary: string;
  readonly payloadDigest: string;
  readonly expiresAt: string;
  readonly decisionStatus?: 'PENDING' | 'EXECUTED' | 'REJECTED' | 'ERROR';
  readonly decisionNote?: string;
}

interface ChatTurnBubble {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
  readonly streaming?: boolean;
  readonly toolCalls: readonly ToolCallBadge[];
  readonly listings: readonly ListingCardDto[];
  readonly querySummary?: string;
  readonly hitlProposals: readonly HitlConfirmProposal[];
  readonly errorText?: string;
}

type SessionScopeKind = 'general' | 'listing';

interface ReferencedListingEntry {
  readonly id: string;
  readonly title: string;
  readonly priceFormatted: string;
  readonly localityName: string;
  readonly district: string;
  readonly modeKey: ModeKey;
  readonly fairPriceVerdict?: ListingCardDto['fairPriceVerdict'];
}

interface StoredChatSession {
  readonly id: string;
  readonly title: string;
  readonly scopeKind: SessionScopeKind;
  readonly scopedListingId?: string;
  readonly scopedListingTitle?: string;
  readonly serverSessionId?: string;
  readonly modeKey: ModeKey;
  readonly cityKey: string;
  readonly locale: Language;
  readonly turns: readonly ChatTurnBubble[];
  readonly rollingSummary: string;
  readonly summarizedUpToIdx: number;
  readonly referencedListings: readonly ReferencedListingEntry[];
  readonly pinned: boolean;
  readonly updatedAt: string;
}

interface StoredSessionIndexEntry {
  readonly id: string;
  readonly title: string;
  readonly scopeKind: SessionScopeKind;
  readonly scopedListingId?: string;
  readonly scopedListingTitle?: string;
  readonly lastMessagePreview?: string;
  readonly pinned: boolean;
  readonly updatedAt: string;
  readonly turnCount: number;
  readonly hasMemory: boolean;
}

// ============================================================================
// Zero-Dependency Safe Markdown Renderer (No dangerouslySetInnerHTML)
// ============================================================================

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  const tokenRegex = /(`[^`\n]+`|\*\*[^*\n]+?\*\*|\*[^*\n]+?\*)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let tokenIdx = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `${keyPrefix}-${tokenIdx++}`;

    if (token.startsWith('`') && token.endsWith('`')) {
      nodes.push(
        <code
          key={key}
          style={{
            padding: '1px 5px',
            borderRadius: '5px',
            backgroundColor: 'var(--sx-surface-elevated)',
            border: '1px solid var(--sx-border)',
            color: 'var(--sx-ink)',
            fontFamily:
              'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '0.88em',
          }}
        >
          {token.slice(1, -1)}
        </code>,
      );
    } else if (token.startsWith('**') && token.endsWith('**')) {
      nodes.push(
        <strong key={key} style={{ fontWeight: 800 }}>
          {token.slice(2, -2)}
        </strong>,
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      nodes.push(<em key={key}>{token.slice(1, -1)}</em>);
    } else {
      nodes.push(token);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function FormattedAssistantText({ text }: { readonly text: string }) {
  const lines = text.replace(/\r\n/g, '\n').split('\n');
  const blocks: ReactNode[] = [];
  let i = 0;
  let blockIdx = 0;

  while (i < lines.length) {
    const rawLine = lines[i] ?? '';
    const trimmed = rawLine.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings (# / ## / ### / ####)
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1]!.length;
      const content = headingMatch[2]!.trim();
      const fontSize =
        level === 1 ? '17px' : level === 2 ? '15.5px' : level === 3 ? '14.5px' : '14px';
      blocks.push(
        <div
          key={`h-${blockIdx++}`}
          style={{
            fontSize,
            fontWeight: 800,
            color: 'var(--sx-ink)',
            lineHeight: 1.35,
            marginTop: blocks.length === 0 ? 0 : '6px',
          }}
        >
          {renderInlineMarkdown(content, `h-${blockIdx}`)}
        </div>,
      );
      i++;
      continue;
    }

    // Unordered bullet list (- or * or •)
    if (/^[-*•]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*•]\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^[-*•]\s+/, ''));
        i++;
      }
      const listKey = `ul-${blockIdx++}`;
      blocks.push(
        <ul
          key={listKey}
          style={{
            margin: 0,
            paddingLeft: '20px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`} style={{ lineHeight: 1.5 }}>
              {renderInlineMarkdown(item, `${listKey}-${idx}`)}
            </li>
          ))}
        </ul>,
      );
      continue;
    }

    // Ordered numbered list (1. 2. ...)
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push((lines[i] ?? '').trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      const listKey = `ol-${blockIdx++}`;
      blocks.push(
        <ol
          key={listKey}
          style={{
            margin: 0,
            paddingLeft: '22px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px',
          }}
        >
          {items.map((item, idx) => (
            <li key={`${listKey}-${idx}`} style={{ lineHeight: 1.5 }}>
              {renderInlineMarkdown(item, `${listKey}-${idx}`)}
            </li>
          ))}
        </ol>,
      );
      continue;
    }

    // Regular paragraph (group contiguous non-list, non-heading lines)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = (lines[i] ?? '').trim();
      if (
        !cur ||
        /^#{1,4}\s+/.test(cur) ||
        /^[-*•]\s+/.test(cur) ||
        /^\d+\.\s+/.test(cur)
      ) {
        break;
      }
      paraLines.push(cur);
      i++;
    }
    const pKey = `p-${blockIdx++}`;
    blocks.push(
      <p key={pKey} style={{ margin: 0, lineHeight: 1.55 }}>
        {paraLines.map((pl, idx) => (
          <span key={`${pKey}-${idx}`}>
            {idx > 0 && <br />}
            {renderInlineMarkdown(pl, `${pKey}-${idx}`)}
          </span>
        ))}
      </p>,
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
      {blocks}
    </div>
  );
}

// ============================================================================
// Inline Listing Card (Thumbnail with graceful fallback + Fair-Price Delta %)
// ============================================================================

function extractListingDeltaPct(card: ListingCardDto): number | null {
  const extended = card as ListingCardDto & {
    readonly fairPriceDeltaPct?: number | null;
    readonly deltaPct?: number | null;
    readonly fairPriceBand?: { readonly deltaPct?: number | null } | null;
  };
  const candidate =
    extended.fairPriceDeltaPct ??
    extended.fairPriceBand?.deltaPct ??
    extended.deltaPct;
  return typeof candidate === 'number' && Number.isFinite(candidate)
    ? candidate
    : null;
}

function formatDeltaPctLabel(deltaPct: number): string {
  const rounded = Math.round(deltaPct);
  if (rounded < 0) {
    return `${rounded}% below market`;
  }
  if (rounded > 0) {
    return `+${rounded}% above market`;
  }
  return 'At market median';
}

function InlineListingCard({ card }: { readonly card: ListingCardDto }) {
  const [imgFailed, setImgFailed] = useState(false);
  const theme = MODE_THEMES[card.modeKey] ?? MODE_THEMES.all;
  const thumbUrl =
    card.thumbnail?.variants?.thumb320 ??
    card.thumbnail?.variants?.card720 ??
    card.thumbnail?.variants?.full1440 ??
    card.thumbnail?.variants?.poster720 ??
    null;
  const deltaPct = extractListingDeltaPct(card);

  return (
    <Link
      href={`/listing/${card.id}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '12px',
        border: '1px solid var(--sx-border)',
        backgroundColor: 'var(--sx-surface)',
        textDecoration: 'none',
        color: 'var(--sx-ink)',
        overflow: 'hidden',
        boxShadow: 'var(--sx-shadow-sm)',
      }}
    >
      {/* Thumbnail with graceful onError fallback */}
      <div
        style={{
          width: '100%',
          height: '116px',
          backgroundColor: 'var(--sx-surface-elevated)',
          borderBottom: '1px solid var(--sx-border-subtle)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden',
          position: 'relative',
        }}
      >
        {thumbUrl && !imgFailed ? (
          <img
            src={thumbUrl}
            alt={card.title}
            loading="lazy"
            onError={() => setImgFailed(true)}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '4px',
              color: 'var(--sx-ink-muted)',
              fontSize: '12px',
              fontWeight: 700,
              padding: '8px',
              textAlign: 'center',
            }}
          >
            <span style={{ fontSize: '18px' }}>🏷️</span>
            <span>{theme.label}</span>
          </div>
        )}
      </div>

      {/* Card Body */}
      <div
        style={{
          padding: '11px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <span
            style={{
              padding: '2px 7px',
              borderRadius: '999px',
              fontSize: '10.5px',
              fontWeight: 700,
              backgroundColor: 'var(--sx-brand-soft)',
              color: 'var(--sx-ink)',
              border: '1px solid var(--sx-brand-border)',
            }}
          >
            {theme.label}
          </span>
          {card.fairPriceVerdict !== 'UNKNOWN' && (
            <span
              style={{
                fontSize: '10.5px',
                fontWeight: 800,
                color:
                  card.fairPriceVerdict === 'GOOD'
                    ? 'var(--sx-success)'
                    : card.fairPriceVerdict === 'HIGH'
                      ? 'var(--sx-warning)'
                      : 'var(--sx-brand)',
              }}
            >
              {card.fairPriceVerdict} PRICE
            </span>
          )}
        </div>

        <strong style={{ fontSize: '13.5px', lineHeight: 1.35, color: 'var(--sx-ink)' }}>
          {card.title}
        </strong>

        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          <div
            style={{
              fontSize: '15px',
              fontWeight: 800,
              color: 'var(--sx-brand)',
            }}
          >
            {card.price.formatted}
          </div>
          {deltaPct !== null && (
            <span
              style={{
                padding: '2px 7px',
                borderRadius: '999px',
                fontSize: '10.5px',
                fontWeight: 800,
                backgroundColor:
                  deltaPct <= 0
                    ? 'rgba(5, 150, 105, 0.14)'
                    : 'rgba(217, 119, 6, 0.14)',
                color: deltaPct <= 0 ? 'var(--sx-success)' : 'var(--sx-warning)',
              }}
            >
              {formatDeltaPctLabel(deltaPct)}
            </span>
          )}
        </div>

        <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
          {card.localityName}, {card.district}
        </div>
      </div>
    </Link>
  );
}

// ============================================================================
// Persistent Per-User LocalStorage Session Vault
// ============================================================================

function sessionIndexStorageKey(userId: string): string {
  return `sellox_ai_sessions_index_v1:${userId}`;
}

function sessionRecordStorageKey(userId: string, sessionId: string): string {
  return `sellox_ai_session_v1:${userId}:${sessionId}`;
}

function createLocalSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `chat-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function extractLastMessagePreview(turns: readonly ChatTurnBubble[]): string {
  for (let i = turns.length - 1; i >= 0; i--) {
    const t = turns[i];
    if (!t) continue;
    const raw = (t.text || t.errorText || '').replace(/\s+/g, ' ').trim();
    if (raw.length > 0) {
      return raw.slice(0, 96);
    }
  }
  return '';
}

function sortIndexEntries(
  entries: readonly StoredSessionIndexEntry[],
): StoredSessionIndexEntry[] {
  return [...entries].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

function readSessionIndex(userId: string): StoredSessionIndexEntry[] {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(sessionIndexStorageKey(userId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortIndexEntries(
      parsed.filter(
        (item): item is StoredSessionIndexEntry =>
          Boolean(item) &&
          typeof item === 'object' &&
          typeof (item as StoredSessionIndexEntry).id === 'string' &&
          typeof (item as StoredSessionIndexEntry).title === 'string',
      ),
    );
  } catch {
    return [];
  }
}

function writeSessionIndex(
  userId: string,
  entries: readonly StoredSessionIndexEntry[],
): StoredSessionIndexEntry[] {
  const sorted = sortIndexEntries(entries);
  if (sorted.length > MAX_STORED_SESSIONS) {
    // Evict oldest unpinned sessions first
    const keep: StoredSessionIndexEntry[] = [];
    const evicted: StoredSessionIndexEntry[] = [];
    const pinnedEntries = sorted.filter((e) => e.pinned);
    const unpinnedEntries = sorted.filter((e) => !e.pinned);
    for (const e of pinnedEntries) {
      if (keep.length < MAX_STORED_SESSIONS) {
        keep.push(e);
      } else {
        evicted.push(e);
      }
    }
    for (const e of unpinnedEntries) {
      if (keep.length < MAX_STORED_SESSIONS) {
        keep.push(e);
      } else {
        evicted.push(e);
      }
    }
    if (isBrowser()) {
      for (const item of evicted) {
        try {
          window.localStorage.removeItem(sessionRecordStorageKey(userId, item.id));
        } catch {
          // Ignore storage errors
        }
      }
    }
    const finalEntries = sortIndexEntries(keep);
    if (isBrowser()) {
      try {
        window.localStorage.setItem(
          sessionIndexStorageKey(userId),
          JSON.stringify(finalEntries),
        );
      } catch {
        // Ignore quota errors
      }
    }
    return finalEntries;
  }

  if (isBrowser()) {
    try {
      window.localStorage.setItem(
        sessionIndexStorageKey(userId),
        JSON.stringify(sorted),
      );
    } catch {
      // Ignore quota errors
    }
  }
  return sorted;
}

function readStoredSession(userId: string, sessionId: string): StoredChatSession | null {
  if (!isBrowser()) return null;
  try {
    const raw = window.localStorage.getItem(sessionRecordStorageKey(userId, sessionId));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredChatSession>;
    if (!parsed || typeof parsed.id !== 'string' || !Array.isArray(parsed.turns)) {
      return null;
    }
    return {
      id: parsed.id,
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : 'New Chat',
      scopeKind: parsed.scopeKind === 'listing' ? 'listing' : 'general',
      ...(typeof parsed.scopedListingId === 'string' && parsed.scopedListingId.trim()
        ? { scopedListingId: parsed.scopedListingId.trim() }
        : {}),
      ...(typeof parsed.scopedListingTitle === 'string' && parsed.scopedListingTitle.trim()
        ? { scopedListingTitle: parsed.scopedListingTitle.trim() }
        : {}),
      ...(typeof parsed.serverSessionId === 'string' && parsed.serverSessionId.trim()
        ? { serverSessionId: parsed.serverSessionId.trim() }
        : {}),
      modeKey: parsed.modeKey ?? 'all',
      cityKey: typeof parsed.cityKey === 'string' ? parsed.cityKey : 'bengaluru',
      locale: parsed.locale === 'ml' ? 'ml' : 'en',
      turns: parsed.turns.map((t) => ({
        ...t,
        streaming: false,
        toolCalls: Array.isArray(t.toolCalls) ? t.toolCalls : [],
        listings: Array.isArray(t.listings) ? t.listings : [],
        hitlProposals: Array.isArray(t.hitlProposals) ? t.hitlProposals : [],
      })),
      rollingSummary: typeof parsed.rollingSummary === 'string' ? parsed.rollingSummary : '',
      summarizedUpToIdx:
        typeof parsed.summarizedUpToIdx === 'number' && parsed.summarizedUpToIdx >= 0
          ? parsed.summarizedUpToIdx
          : 0,
      referencedListings: Array.isArray(parsed.referencedListings)
        ? parsed.referencedListings
        : [],
      pinned: Boolean(parsed.pinned),
      updatedAt:
        typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

function saveStoredSession(
  userId: string,
  record: StoredChatSession,
): StoredSessionIndexEntry[] {
  if (isBrowser()) {
    try {
      const cleanRecord: StoredChatSession = {
        ...record,
        turns: record.turns.map((t) => ({ ...t, streaming: false })),
      };
      window.localStorage.setItem(
        sessionRecordStorageKey(userId, record.id),
        JSON.stringify(cleanRecord),
      );
    } catch {
      // Ignore quota errors
    }
  }

  const lastMessagePreview = extractLastMessagePreview(record.turns);

  const indexEntry: StoredSessionIndexEntry = {
    id: record.id,
    title: record.title,
    scopeKind: record.scopeKind,
    ...(record.scopedListingId ? { scopedListingId: record.scopedListingId } : {}),
    ...(record.scopedListingTitle ? { scopedListingTitle: record.scopedListingTitle } : {}),
    ...(lastMessagePreview ? { lastMessagePreview } : {}),
    pinned: record.pinned,
    updatedAt: record.updatedAt,
    turnCount: record.turns.length,
    hasMemory: record.rollingSummary.trim().length > 0,
  };

  const prev = readSessionIndex(userId).filter((e) => e.id !== record.id);
  return writeSessionIndex(userId, [indexEntry, ...prev]);
}

function deleteStoredSession(userId: string, sessionId: string): StoredSessionIndexEntry[] {
  if (isBrowser()) {
    try {
      window.localStorage.removeItem(sessionRecordStorageKey(userId, sessionId));
    } catch {
      // Ignore storage errors
    }
  }
  const next = readSessionIndex(userId).filter((e) => e.id !== sessionId);
  return writeSessionIndex(userId, next);
}

function clearAllStoredSessions(userId: string): void {
  if (!isBrowser()) return;
  const entries = readSessionIndex(userId);
  for (const e of entries) {
    try {
      window.localStorage.removeItem(sessionRecordStorageKey(userId, e.id));
    } catch {
      // Ignore
    }
  }
  try {
    window.localStorage.removeItem(sessionIndexStorageKey(userId));
  } catch {
    // Ignore
  }
}

function createFreshSession(params: {
  readonly scopeKind: SessionScopeKind;
  readonly scopedListingId?: string;
  readonly scopedListingTitle?: string;
  readonly modeKey?: ModeKey;
  readonly cityKey?: string;
  readonly locale?: Language;
}): StoredChatSession {
  const title =
    params.scopeKind === 'listing'
      ? params.scopedListingTitle
        ? `Listing: ${params.scopedListingTitle.slice(0, 44)}`
        : 'Listing Chat'
      : 'New Chat';

  return {
    id: createLocalSessionId(),
    title,
    scopeKind: params.scopeKind,
    ...(params.scopedListingId ? { scopedListingId: params.scopedListingId } : {}),
    ...(params.scopedListingTitle ? { scopedListingTitle: params.scopedListingTitle } : {}),
    modeKey: params.modeKey ?? 'all',
    cityKey: params.cityKey ?? 'bengaluru',
    locale: params.locale ?? 'en',
    turns: [],
    rollingSummary: '',
    summarizedUpToIdx: 0,
    referencedListings: [],
    pinned: false,
    updatedAt: new Date().toISOString(),
  };
}

// ============================================================================
// 3-Tier Context Window Helpers
// ============================================================================

function mergeReferencedListings(
  existing: readonly ReferencedListingEntry[],
  cards: readonly ListingCardDto[],
): ReferencedListingEntry[] {
  if (cards.length === 0) return [...existing];
  const byId = new Map<string, ReferencedListingEntry>();
  for (const item of existing) {
    byId.set(item.id, item);
  }
  for (const card of cards) {
    byId.set(card.id, {
      id: card.id,
      title: card.title,
      priceFormatted: card.price.formatted,
      localityName: card.localityName,
      district: card.district,
      modeKey: card.modeKey,
      fairPriceVerdict: card.fairPriceVerdict,
    });
  }
  return Array.from(byId.values()).slice(-MAX_ENTITY_LEDGER_ITEMS);
}

/**
 * Tier 1: Compact Entity Ledger of referenced listing cards shown in the session (`[1] ...`).
 */
function buildEntityLedgerText(
  referencedListings: readonly ReferencedListingEntry[],
  scopedListingId?: string,
  scopedListingTitle?: string,
): string {
  const lines: string[] = [];
  if (scopedListingId) {
    lines.push(
      `[Scoped Listing] ${scopedListingTitle ?? 'Active Listing'} (id:${scopedListingId})`,
    );
  }
  referencedListings.slice(-MAX_ENTITY_LEDGER_ITEMS).forEach((item, idx) => {
    const verdict =
      item.fairPriceVerdict && item.fairPriceVerdict !== 'UNKNOWN'
        ? ` · ${item.fairPriceVerdict} PRICE`
        : '';
    lines.push(
      `[${idx + 1}] ${item.title} — ${item.priceFormatted} (${item.localityName}, ${item.district}${verdict}) [id:${item.id}]`,
    );
  });
  return lines.join('\n').slice(0, 900);
}

/**
 * Tier 2: Automatic deterministic rolling compaction into `rollingSummary`
 * whenever turns exceed `10` (keeping the latest `6` turns verbatim).
 */
function compactSessionMemory(
  turns: readonly ChatTurnBubble[],
  currentSummary: string,
  currentSummarizedUpToIdx: number,
): { readonly rollingSummary: string; readonly summarizedUpToIdx: number } {
  const completedCount = turns.filter((t) => !t.streaming).length;
  if (completedCount <= COMPACTION_TRIGGER_TURNS) {
    return {
      rollingSummary: currentSummary,
      summarizedUpToIdx: currentSummarizedUpToIdx,
    };
  }

  const targetCutoff = Math.max(0, turns.length - VERBATIM_RECENT_TURNS);
  if (targetCutoff <= currentSummarizedUpToIdx) {
    return {
      rollingSummary: currentSummary,
      summarizedUpToIdx: currentSummarizedUpToIdx,
    };
  }

  const sliceToCompact = turns.slice(currentSummarizedUpToIdx, targetCutoff);
  const newLines: string[] = [];

  for (const turn of sliceToCompact) {
    if (turn.errorText || !turn.text.trim()) continue;
    const compactText = turn.text.replace(/\s+/g, ' ').trim();
    if (turn.role === 'user') {
      newLines.push(`- User asked: ${compactText.slice(0, 140)}`);
    } else {
      const firstSentenceMatch = compactText.match(/^[^.!?\n]+[.!?]?/);
      const snippet = (firstSentenceMatch?.[0] ?? compactText).slice(0, 150);
      const cardsNote =
        turn.listings.length > 0
          ? ` (shown: ${turn.listings
              .slice(0, 3)
              .map((l) => `${l.title.slice(0, 32)} ${l.price.formatted}`)
              .join('; ')})`
          : '';
      newLines.push(`- Assistant: ${snippet}${cardsNote}`);
    }
  }

  if (newLines.length === 0) {
    return {
      rollingSummary: currentSummary,
      summarizedUpToIdx: targetCutoff,
    };
  }

  const combinedLines = [
    ...(currentSummary ? currentSummary.split('\n').filter(Boolean) : []),
    ...newLines,
  ];

  // Trim oldest summary lines to stay cleanly within budget
  while (
    combinedLines.length > 1 &&
    combinedLines.join('\n').length > MAX_ROLLING_SUMMARY_CHARS
  ) {
    combinedLines.shift();
  }

  return {
    rollingSummary: combinedLines.join('\n').slice(0, MAX_ROLLING_SUMMARY_CHARS),
    summarizedUpToIdx: targetCutoff,
  };
}

/** Tier 1 Entity Ledger + Tier 2 Rolling Summary. */
function buildMemoryBlock(session: StoredChatSession): string {
  const ledger = buildEntityLedgerText(
    session.referencedListings,
    session.scopedListingId,
    session.scopedListingTitle,
  );
  const summary = session.rollingSummary.trim();

  const memoryParts: string[] = [];
  if (summary.length > 0) {
    memoryParts.push(`[Session Memory — Earlier Turns]\n${summary}`);
  }
  if (ledger.length > 0) {
    memoryParts.push(`[Referenced Listings Entity Ledger]\n${ledger}`);
  }

  return memoryParts.join('\n\n').slice(0, 1950);
}

/** Tier 3: Token-budgeted recent turns that fit next to the memory block. */
function buildRecentHistory(
  session: StoredChatSession,
  memoryBlock: string,
): AiChatHistoryMessage[] {
  const remainingBudgetChars = Math.max(
    1200,
    MAX_TIER3_HISTORY_CHARS - memoryBlock.length,
  );
  const maxRecentMsgs = MAX_HISTORY_MESSAGES - (memoryBlock.length > 0 ? 1 : 0);

  const recentCandidates = session.turns
    .slice(session.summarizedUpToIdx)
    .filter((t) => !t.streaming && !t.errorText && t.text.trim().length > 0);

  const selectedRecent: AiChatHistoryMessage[] = [];
  let usedChars = 0;

  for (let i = recentCandidates.length - 1; i >= 0; i--) {
    if (selectedRecent.length >= maxRecentMsgs) break;
    const turn = recentCandidates[i]!;
    const content = turn.text.trim().slice(0, 1600);
    if (usedChars + content.length > remainingBudgetChars && selectedRecent.length > 0) {
      break;
    }
    selectedRecent.unshift({
      role: turn.role,
      content,
    });
    usedChars += content.length;
  }

  return selectedRecent;
}

function buildThreeTierHistory(session: StoredChatSession): AiChatHistoryMessage[] {
  const memoryBlock = buildMemoryBlock(session);
  return [
    ...(memoryBlock.length > 0 ? [{ role: 'assistant' as const, content: memoryBlock }] : []),
    ...buildRecentHistory(session, memoryBlock),
  ];
}

/** Settles as soon as the user presses Stop, even while `work` is still running. */
function untilAborted<T>(work: Promise<T>, signal: AbortSignal): Promise<T> {
  return new Promise((resolve, reject) => {
    const abort = () => reject(new DOMException('Aborted', 'AbortError'));
    if (signal.aborted) abort();
    signal.addEventListener('abort', abort, { once: true });
    work.then(resolve, reject);
  });
}

function isSameCalendarDay(iso: string, refDate: Date): boolean {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === refDate.getFullYear() &&
    d.getMonth() === refDate.getMonth() &&
    d.getDate() === refDate.getDate()
  );
}

function isProposalExpired(expiresAt: string): boolean {
  const ts = Date.parse(expiresAt);
  return Number.isFinite(ts) && ts <= Date.now();
}

function formatRelativeTime(
  iso: string,
  t: (key: string, params?: Readonly<Record<string, string | number | boolean | null | undefined>>) => string,
): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return t('timeJustNow');
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return t('timeMinutesAgo', { minutes: mins });
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return t('timeHoursAgo', { hours: hrs });
  const days = Math.floor(hrs / 24);
  if (days < 7) return t('timeDaysAgo', { days });
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// ============================================================================
// Inner Assistant Component (uses useSearchParams safely inside Suspense)
// ============================================================================

function InAppAssistantContent() {
  const t = useT();
  const searchParams = useSearchParams();
  const urlListingId = searchParams.get('listingId')?.trim() || undefined;
  const urlListingTitle = searchParams.get('listingTitle')?.trim() || undefined;
  const urlQuery = searchParams.get('q')?.trim() || undefined;

  const [authSession, setAuthSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const userId = authSession?.user.id ?? 'guest';

  const [sessionIndex, setSessionIndex] = useState<StoredSessionIndexEntry[]>([]);
  const [activeSession, setActiveSession] = useState<StoredChatSession>(() =>
    createFreshSession({ scopeKind: 'general' }),
  );
  const [sessionReady, setSessionReady] = useState(false);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  // The phone history sheet is separate: it starts closed while the sidebar starts open.
  const [historyOpen, setHistoryOpen] = useState(false);
  const [isPhone, setIsPhone] = useState(false);
  const byoAiConfig = useByoAiConfig();
  const byoAiKeyLabel = !byoAiConfig
    ? null
    : byoAiConfig.provider === 'custom_https'
      ? 'own AI key'
      : `${getByoAiProviderMeta(byoAiConfig.provider).label} key`;
  const [searchFilter, setSearchFilter] = useState('');
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [showMemoryDetails, setShowMemoryDetails] = useState(false);

  const [gpsAnchor, setGpsAnchor] = useState<GpsAnchor | null>(null);
  const [gpsLocating, setGpsLocating] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);

  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [decidingActionId, setDecidingActionId] = useState<string | null>(null);

  const activeSessionRef = useRef<StoredChatSession>(activeSession);
  activeSessionRef.current = activeSession;

  const gpsAnchorRef = useRef<GpsAnchor | null>(gpsAnchor);
  gpsAnchorRef.current = gpsAnchor;

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const autoFiredQueryKeyRef = useRef<string | null>(null);

  useEffect(() => {
    setAuthSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setAuthSession(readWebSession());
    });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)');
    const update = () => setIsPhone(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useChatViewport();

  // Hydrate or auto-resume per-user sessions whenever userId or URL listing scope changes
  useEffect(() => {
    if (!hydrated) return;

    const existingIndex = readSessionIndex(userId);
    setSessionIndex(existingIndex);

    if (urlListingId) {
      const matchingEntry = existingIndex.find(
        (e) => e.scopeKind === 'listing' && e.scopedListingId === urlListingId,
      );
      if (matchingEntry) {
        const loaded = readStoredSession(userId, matchingEntry.id);
        if (loaded) {
          const updatedLoaded: StoredChatSession =
            urlListingTitle && !loaded.scopedListingTitle
              ? {
                  ...loaded,
                  scopedListingTitle: urlListingTitle,
                  title:
                    loaded.title === 'Listing Chat'
                      ? `Listing: ${urlListingTitle.slice(0, 44)}`
                      : loaded.title,
                }
              : loaded;
          setActiveSession(updatedLoaded);
          setSessionReady(true);
          return;
        }
      }

      const freshListingSession = createFreshSession({
        scopeKind: 'listing',
        scopedListingId: urlListingId,
        ...(urlListingTitle ? { scopedListingTitle: urlListingTitle } : {}),
      });
      const nextIdx = saveStoredSession(userId, freshListingSession);
      setSessionIndex(nextIdx);
      setActiveSession(freshListingSession);
      setSessionReady(true);
      return;
    }

    // No listingId in URL: resume latest general session (or latest overall) without wiping other threads
    const latestGeneral =
      existingIndex.find((e) => e.scopeKind === 'general') ?? existingIndex[0];
    if (latestGeneral) {
      const loaded = readStoredSession(userId, latestGeneral.id);
      if (loaded) {
        setActiveSession(loaded);
        setSessionReady(true);
        return;
      }
    }

    const freshGeneral = createFreshSession({ scopeKind: 'general' });
    setActiveSession(freshGeneral);
    setSessionReady(true);
  }, [hydrated, userId, urlListingId, urlListingTitle]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession.turns]);

  const persistSession = useCallback(
    (next: StoredChatSession) => {
      activeSessionRef.current = next;
      setActiveSession(next);
      const updatedIdx = saveStoredSession(userId, next);
      setSessionIndex(updatedIdx);
    },
    [userId],
  );

  const handleUseMyGps = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setGpsError('Browser geolocation is not supported on this device.');
      return;
    }
    setGpsLocating(true);
    setGpsError(null);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(6));
        const lng = Number(position.coords.longitude.toFixed(6));
        setGpsAnchor({
          lat,
          lng,
          label: `GPS (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        });
        setGpsLocating(false);
        setGpsError(null);
      },
      (err) => {
        setGpsLocating(false);
        setGpsError(
          err.code === err.PERMISSION_DENIED
            ? 'Location permission denied. Using selected city.'
            : 'Could not determine GPS position. Using selected city.',
        );
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 120_000 },
    );
  };

  const handleSelectSession = (sessionId: string) => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    const loaded = readStoredSession(userId, sessionId);
    if (loaded) {
      setActiveSession(loaded);
      setShowMemoryDetails(false);
      setHistoryOpen(false);
    }
  };

  const handleCreateNewChat = (scopeOverride?: {
    readonly scopeKind: SessionScopeKind;
    readonly scopedListingId?: string;
    readonly scopedListingTitle?: string;
  }) => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    const fresh = createFreshSession({
      scopeKind: scopeOverride?.scopeKind ?? 'general',
      ...(scopeOverride?.scopedListingId
        ? { scopedListingId: scopeOverride.scopedListingId }
        : {}),
      ...(scopeOverride?.scopedListingTitle
        ? { scopedListingTitle: scopeOverride.scopedListingTitle }
        : {}),
      modeKey: activeSession.modeKey,
      cityKey: activeSession.cityKey,
      locale: activeSession.locale,
    });
    persistSession(fresh);
    setShowMemoryDetails(false);
    setHistoryOpen(false);
  };

  const handleTogglePin = (targetId: string) => {
    const loaded =
      targetId === activeSession.id
        ? activeSession
        : readStoredSession(userId, targetId);
    if (!loaded) return;
    const updated: StoredChatSession = {
      ...loaded,
      pinned: !loaded.pinned,
    };
    const nextIdx = saveStoredSession(userId, updated);
    setSessionIndex(nextIdx);
    if (targetId === activeSession.id) {
      setActiveSession(updated);
    }
  };

  const handleStartRename = (entry: StoredSessionIndexEntry) => {
    setRenamingSessionId(entry.id);
    setRenameDraft(entry.title);
  };

  const handleCommitRename = (targetId: string) => {
    const trimmed = renameDraft.trim();
    setRenamingSessionId(null);
    if (!trimmed) return;
    const loaded =
      targetId === activeSession.id
        ? activeSession
        : readStoredSession(userId, targetId);
    if (!loaded) return;
    const updated: StoredChatSession = {
      ...loaded,
      title: trimmed.slice(0, 80),
      updatedAt: new Date().toISOString(),
    };
    const nextIdx = saveStoredSession(userId, updated);
    setSessionIndex(nextIdx);
    if (targetId === activeSession.id) {
      setActiveSession(updated);
    }
  };

  const handleDeleteSession = (targetId: string) => {
    if (targetId === activeSession.id && isStreaming) {
      abortRef.current?.abort();
    }
    const nextIdx = deleteStoredSession(userId, targetId);
    setSessionIndex(nextIdx);
    if (targetId === activeSession.id) {
      const fallback = nextIdx[0] ? readStoredSession(userId, nextIdx[0].id) : null;
      setActiveSession(fallback ?? createFreshSession({ scopeKind: 'general' }));
    }
  };

  const handleClearAllSessions = () => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    clearAllStoredSessions(userId);
    setSessionIndex([]);
    setActiveSession(createFreshSession({ scopeKind: 'general' }));
    setConfirmClearAll(false);
  };

  const sendChatMessage = useCallback(
    async (
      rawMessage: string,
      overrideMode?: ModeKey,
      overrideCity?: string,
    ) => {
      const trimmed = rawMessage.trim();
      if (!trimmed || isStreaming) return;

      const currentAuth = readWebSession();
      if (!currentAuth?.accessToken) {
        return;
      }

      const baseSession = activeSessionRef.current;
      const activeMode = overrideMode ?? baseSession.modeKey;
      const activeCityKey = overrideCity ?? baseSession.cityKey;
      const activeLocale = baseSession.locale;

      const city =
        CITY_CONTEXTS.find((c) => c.key === activeCityKey) ?? CITY_CONTEXTS[0]!;
      const activeGps = !overrideCity ? gpsAnchorRef.current : null;
      const resolvedPoint = activeGps
        ? { lat: activeGps.lat, lng: activeGps.lng }
        : { lat: city.lat, lng: city.lng };

      // Apply Tier 2 rolling compaction before constructing Tier 3 history
      const compactedBeforeSend = compactSessionMemory(
        baseSession.turns,
        baseSession.rollingSummary,
        baseSession.summarizedUpToIdx,
      );

      const sessionForContext: StoredChatSession = {
        ...baseSession,
        modeKey: activeMode,
        cityKey: activeCityKey,
        rollingSummary: compactedBeforeSend.rollingSummary,
        summarizedUpToIdx: compactedBeforeSend.summarizedUpToIdx,
      };

      const userTurnId = `user-${Date.now()}`;
      const assistantTurnId = `assistant-${Date.now() + 1}`;

      const autoTitle =
        baseSession.turns.length === 0 &&
        (baseSession.title === 'New Chat' || baseSession.title === 'Listing Chat')
          ? trimmed.slice(0, 52)
          : baseSession.title;

      const nextSessionWithTurns: StoredChatSession = {
        ...sessionForContext,
        title: autoTitle,
        turns: [
          ...sessionForContext.turns,
          {
            id: userTurnId,
            role: 'user',
            text: trimmed,
            toolCalls: [],
            listings: [],
            hitlProposals: [],
          },
          {
            id: assistantTurnId,
            role: 'assistant',
            text: '',
            streaming: true,
            toolCalls: [],
            listings: [],
            hitlProposals: [],
          },
        ],
        updatedAt: new Date().toISOString(),
      };

      persistSession(nextSessionWithTurns);
      setInputText('');
      setIsStreaming(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const updateAssistantTurn = (
        updater: (prev: ChatTurnBubble) => ChatTurnBubble,
        extraSessionFields?: (prev: StoredChatSession) => Partial<StoredChatSession>,
        shouldPersist = false,
      ) => {
        setActiveSession((prevSession) => {
          const nextTurns = prevSession.turns.map((t) =>
            t.id === assistantTurnId ? updater(t) : t,
          );
          const extras = extraSessionFields ? extraSessionFields(prevSession) : {};
          let updated: StoredChatSession = {
            ...prevSession,
            ...extras,
            turns: nextTurns,
            updatedAt: new Date().toISOString(),
          };
          if (shouldPersist) {
            const compacted = compactSessionMemory(
              updated.turns,
              updated.rollingSummary,
              updated.summarizedUpToIdx,
            );
            updated = {
              ...updated,
              rollingSummary: compacted.rollingSummary,
              summarizedUpToIdx: compacted.summarizedUpToIdx,
            };
            activeSessionRef.current = updated;
            const nextIdx = saveStoredSession(userId, updated);
            setSessionIndex(nextIdx);
          } else {
            activeSessionRef.current = updated;
          }
          return updated;
        });
      };

      const showToolBadge = (badge: ToolCallBadge) => {
        updateAssistantTurn((prev) => {
          const exists = prev.toolCalls.some((c) => c.callId === badge.callId);
          return {
            ...prev,
            toolCalls: exists
              ? prev.toolCalls.map((c) => (c.callId === badge.callId ? badge : c))
              : [...prev.toolCalls, badge],
          };
        });
      };

      const validListingId =
        baseSession.scopedListingId && UUID_REGEX.test(baseSession.scopedListingId)
          ? baseSession.scopedListingId
          : undefined;

      /** Answers in the browser with the user's own key instead of the server's assistant. */
      const answerWithOwnKey = async (config: ByoAiConfigV1) => {
        const memory = buildMemoryBlock(sessionForContext);
        let callCount = 0;

        const reply = await generateByoAiToolReply({
          config,
          system: buildAssistantSystemPrompt({
            locale: activeLocale,
            modeKey: activeMode,
            location: activeGps ?? (city.key === 'all' ? null : city),
            ...(validListingId
              ? {
                  scopedListing: {
                    id: validListingId,
                    ...(baseSession.scopedListingTitle
                      ? { title: baseSession.scopedListingTitle }
                      : {}),
                  },
                }
              : {}),
            memory,
          }),
          message: trimmed,
          history: buildRecentHistory(sessionForContext, memory),
          tools: ASSISTANT_TOOLS,
          signal: controller.signal,
          onToolCall: async (tool, args) => {
            callCount += 1;
            const callId = `${assistantTurnId}-${callCount}`;
            showToolBadge({ callId, tool, status: 'STARTED' });
            try {
              const outcome = await untilAborted(
                executeAssistantTool(tool, args),
                controller.signal,
              );
              showToolBadge({
                callId,
                tool,
                status: outcome.ok ? 'SUCCEEDED' : 'FAILED',
                summary: outcome.summary,
              });
              if (outcome.listings.length > 0) {
                const newIds = new Set(outcome.listings.map((card) => card.id));
                updateAssistantTurn(
                  (prev) => ({
                    ...prev,
                    listings: [
                      ...prev.listings.filter((card) => !newIds.has(card.id)),
                      ...outcome.listings,
                    ].slice(-MAX_TURN_LISTING_CARDS),
                  }),
                  (prevSession) => ({
                    referencedListings: mergeReferencedListings(
                      prevSession.referencedListings,
                      outcome.listings,
                    ),
                  }),
                  true,
                );
              }
              return outcome.result;
            } catch (err) {
              showToolBadge({ callId, tool, status: 'FAILED', summary: 'Cancelled' });
              throw err;
            }
          },
        });

        updateAssistantTurn(
          (prev) => ({ ...prev, text: reply, streaming: false }),
          undefined,
          true,
        );
      };

      try {
        const ownKeyConfig = readByoAiConfig();
        if (ownKeyConfig) {
          await answerWithOwnKey(ownKeyConfig);
          return;
        }

        const base = resolveConsumerApiBaseUrl();
        const res = await fetch(`${base}/v1/ai/chat`, {
          method: 'POST',
          headers: {
            Accept: 'text/event-stream',
            'Content-Type': 'application/json',
            Authorization: `Bearer ${currentAuth.accessToken}`,
          },
          signal: controller.signal,
          body: JSON.stringify({
            ...(baseSession.serverSessionId
              ? { sessionId: baseSession.serverSessionId }
              : {}),
            message: trimmed,
            history: buildThreeTierHistory(sessionForContext),
            locale: activeLocale,
            modeKey: activeMode,
            point: resolvedPoint,
            ...(validListingId ? { listingId: validListingId } : {}),
          }),
        });

        if (!res.ok || !res.body) {
          let errMessage = `Assistant request failed (HTTP ${res.status})`;
          try {
            const errJson = (await res.json()) as { error?: { message?: string } };
            if (errJson.error?.message) {
              errMessage = errJson.error.message;
            }
          } catch {
            // Ignore non-JSON error body
          }
          updateAssistantTurn(
            (prev) => ({
              ...prev,
              streaming: false,
              errorText: errMessage,
            }),
            undefined,
            true,
          );
          return;
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';

        const processFrame = (rawFrame: string) => {
          const lines = rawFrame.split(/\r?\n/);
          let eventType = '';
          const dataLines: string[] = [];

          for (const line of lines) {
            if (line.startsWith('event:')) {
              eventType = line.slice('event:'.length).trim();
            } else if (line.startsWith('data:')) {
              dataLines.push(line.slice('data:'.length).trim());
            }
          }

          if (!eventType || dataLines.length === 0) {
            return;
          }

          let payload: Record<string, unknown>;
          try {
            payload = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
          } catch {
            return;
          }

          switch (eventType) {
            case 'text_delta': {
              const delta = typeof payload.delta === 'string' ? payload.delta : '';
              if (delta.length > 0) {
                updateAssistantTurn((prev) => ({
                  ...prev,
                  text: prev.text + delta,
                }));
              }
              break;
            }

            case 'tool_call': {
              const badge: ToolCallBadge = {
                callId: String(payload.callId ?? `call-${Date.now()}`),
                tool: String(payload.tool ?? 'mcp_tool'),
                status:
                  payload.status === 'SUCCEEDED' || payload.status === 'FAILED'
                    ? payload.status
                    : 'STARTED',
                ...(typeof payload.summary === 'string'
                  ? { summary: payload.summary }
                  : {}),
              };
              showToolBadge(badge);
              break;
            }

            case 'listing_cards': {
              const cards = Array.isArray(payload.listings)
                ? (payload.listings as ListingCardDto[])
                : [];
              const querySummary =
                typeof payload.querySummary === 'string'
                  ? payload.querySummary
                  : undefined;
              updateAssistantTurn(
                (prev) => ({
                  ...prev,
                  listings: cards,
                  ...(querySummary !== undefined ? { querySummary } : {}),
                }),
                (prevSession) => ({
                  referencedListings: mergeReferencedListings(
                    prevSession.referencedListings,
                    cards,
                  ),
                }),
                true,
              );
              break;
            }

            case 'hitl_confirm': {
              if (
                typeof payload.agentActionId === 'string' &&
                typeof payload.kind === 'string' &&
                typeof payload.summary === 'string' &&
                typeof payload.payloadDigest === 'string' &&
                typeof payload.expiresAt === 'string'
              ) {
                const proposal: HitlConfirmProposal = {
                  agentActionId: payload.agentActionId,
                  kind: payload.kind as AgentActionKind,
                  summary: payload.summary,
                  payloadDigest: payload.payloadDigest,
                  expiresAt: payload.expiresAt,
                  decisionStatus: 'PENDING',
                };
                updateAssistantTurn(
                  (prev) => ({
                    ...prev,
                    hitlProposals: [...prev.hitlProposals, proposal],
                  }),
                  undefined,
                  true,
                );
              }
              break;
            }

            case 'done': {
              const serverSid =
                typeof payload.sessionId === 'string' ? payload.sessionId : undefined;
              updateAssistantTurn(
                (prev) => ({
                  ...prev,
                  streaming: false,
                }),
                () => (serverSid ? { serverSessionId: serverSid } : {}),
                true,
              );
              break;
            }

            case 'error': {
              const errMessage =
                typeof payload.message === 'string'
                  ? payload.message
                  : t('assistantError');
              updateAssistantTurn(
                (prev) => ({
                  ...prev,
                  streaming: false,
                  errorText: errMessage,
                }),
                undefined,
                true,
              );
              break;
            }

            default:
              break;
          }
        };

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });

          let sepIdx = buffer.indexOf('\n\n');
          while (sepIdx !== -1) {
            const frame = buffer.slice(0, sepIdx);
            buffer = buffer.slice(sepIdx + 2);
            if (frame.trim().length > 0) {
              processFrame(frame);
            }
            sepIdx = buffer.indexOf('\n\n');
          }
        }

        if (buffer.trim().length > 0) {
          processFrame(buffer);
        }

        updateAssistantTurn((prev) => ({ ...prev, streaming: false }), undefined, true);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') {
          updateAssistantTurn(
            (prev) => ({
              ...prev,
              streaming: false,
              text: prev.text || '(Cancelled)',
            }),
            undefined,
            true,
          );
        } else {
          updateAssistantTurn(
            (prev) => ({
              ...prev,
              streaming: false,
              errorText:
                err instanceof Error ? err.message : 'Network error while streaming.',
            }),
            undefined,
            true,
          );
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [isStreaming, persistSession, userId],
  );

  // Auto-fire `?q=` once when hydrated, signed in, and session ready
  useEffect(() => {
    if (!hydrated || !sessionReady || !authSession || !urlQuery) return;
    const fireKey = `${userId}:${urlListingId ?? 'general'}:${urlQuery}`;
    if (autoFiredQueryKeyRef.current === fireKey) return;
    autoFiredQueryKeyRef.current = fireKey;
    void sendChatMessage(urlQuery);
  }, [hydrated, sessionReady, authSession, userId, urlListingId, urlQuery, sendChatMessage]);

  const handleHitlDecision = async (
    turnId: string,
    proposal: HitlConfirmProposal,
    decision: 'approve' | 'reject',
  ) => {
    if (isProposalExpired(proposal.expiresAt)) return;
    setDecidingActionId(proposal.agentActionId);
    try {
      const res = await apiFetch<AgentActionDecisionResponse>(
        `/v1/agent-actions/${proposal.agentActionId}/${decision}`,
        {
          method: 'POST',
          body:
            decision === 'approve'
              ? { payloadDigest: proposal.payloadDigest }
              : { reason: 'Rejected from in-app assistant chat' },
        },
      );

      const updated: StoredChatSession = {
        ...activeSessionRef.current,
        turns: activeSessionRef.current.turns.map((turn) =>
          turn.id !== turnId
            ? turn
            : {
                ...turn,
                hitlProposals: turn.hitlProposals.map((p) =>
                  p.agentActionId === proposal.agentActionId
                    ? {
                        ...p,
                        decisionStatus:
                          res.action.status === 'REJECTED' ? 'REJECTED' : 'EXECUTED',
                        decisionNote: `Action ${res.action.status.toLowerCase()}.`,
                      }
                    : p,
                ),
              },
        ),
        updatedAt: new Date().toISOString(),
      };
      persistSession(updated);
    } catch (err) {
      const msg =
        err instanceof ConsumerApiError && err.status === 409
          ? '409 Stale digest: proposal changed. Review in HITL Inbox.'
          : err instanceof ConsumerApiError
            ? err.message
            : 'Could not submit decision.';
      const updated: StoredChatSession = {
        ...activeSessionRef.current,
        turns: activeSessionRef.current.turns.map((turn) =>
          turn.id !== turnId
            ? turn
            : {
                ...turn,
                hitlProposals: turn.hitlProposals.map((p) =>
                  p.agentActionId === proposal.agentActionId
                    ? {
                        ...p,
                        decisionStatus: 'ERROR',
                        decisionNote: msg,
                      }
                    : p,
                ),
              },
        ),
        updatedAt: new Date().toISOString(),
      };
      persistSession(updated);
    } finally {
      setDecidingActionId(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendChatMessage(inputText);
  };

  const filteredSessions = useMemo(() => {
    const q = searchFilter.trim().toLowerCase();
    if (!q) return sessionIndex;
    return sessionIndex.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.lastMessagePreview?.toLowerCase().includes(q) ?? false) ||
        (s.scopedListingTitle?.toLowerCase().includes(q) ?? false) ||
        s.scopeKind.includes(q),
    );
  }, [sessionIndex, searchFilter]);

  const { pinnedSessions, todaySessions, earlierSessions } = useMemo(() => {
    const now = new Date();
    const pinned: StoredSessionIndexEntry[] = [];
    const today: StoredSessionIndexEntry[] = [];
    const earlier: StoredSessionIndexEntry[] = [];
    for (const s of filteredSessions) {
      if (s.pinned) {
        pinned.push(s);
      } else if (isSameCalendarDay(s.updatedAt, now)) {
        today.push(s);
      } else {
        earlier.push(s);
      }
    }
    return {
      pinnedSessions: pinned,
      todaySessions: today,
      earlierSessions: earlier,
    };
  }, [filteredSessions]);

  const memoryActive = activeSession.rollingSummary.trim().length > 0;
  const entityLedgerCount = activeSession.referencedListings.length;
  const listingPromptChips = useMemo(
    () => getListingPromptChips(activeSession.modeKey),
    [activeSession.modeKey],
  );

  const renderSessionRow = (entry: StoredSessionIndexEntry) => {
    const isActive = entry.id === activeSession.id;
    const isRenaming = renamingSessionId === entry.id;
    const isListingScope = entry.scopeKind === 'listing';

    return (
      <div
        key={entry.id}
        style={{
          padding: '10px 11px',
          borderRadius: '10px',
          border: isActive
            ? '1.5px solid var(--sx-brand)'
            : '1px solid var(--sx-border-subtle)',
          backgroundColor: isActive ? 'var(--sx-brand-soft)' : 'var(--sx-surface)',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
        }}
      >
        {isRenaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleCommitRename(entry.id);
            }}
            style={{ display: 'flex', gap: '4px' }}
          >
            <input
              type="text"
              autoFocus
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              onBlur={() => handleCommitRename(entry.id)}
              maxLength={80}
              style={{
                flex: 1,
                padding: '4px 7px',
                borderRadius: '6px',
                border: '1px solid var(--sx-brand)',
                backgroundColor: 'var(--sx-surface-elevated)',
                color: 'var(--sx-ink)',
                fontSize: '12.5px',
              }}
            />
          </form>
        ) : (
          <button
            type="button"
            onClick={() => handleSelectSession(entry.id)}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 0,
              textAlign: 'left',
              cursor: 'pointer',
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              minWidth: 0,
            }}
          >
            <div
              style={{
                fontSize: '13px',
                fontWeight: isActive ? 800 : 700,
                color: 'var(--sx-ink)',
                lineHeight: 1.3,
                wordBreak: 'break-word',
              }}
            >
              {entry.title}
            </div>
            {entry.lastMessagePreview && (
              <div
                style={{
                  fontSize: '11.5px',
                  color: 'var(--sx-ink-muted)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  maxWidth: '100%',
                }}
              >
                {entry.lastMessagePreview}
              </div>
            )}
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: '999px',
                  fontSize: '10px',
                  fontWeight: 800,
                  backgroundColor: isListingScope
                    ? 'rgba(5, 150, 105, 0.14)'
                    : 'var(--sx-surface-elevated)',
                  color: isListingScope ? 'var(--sx-success)' : 'var(--sx-ink-secondary)',
                  border: `1px solid ${isListingScope ? 'rgba(5, 150, 105, 0.35)' : 'var(--sx-border)'}`,
                }}
              >
                {isListingScope ? 'Listing' : 'General'}
              </span>
              <span
                style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  color: 'var(--sx-ink-muted)',
                }}
              >
                {entry.turnCount} {entry.turnCount === 1 ? 'msg' : 'msgs'}
              </span>
              {entry.hasMemory && (
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: 'var(--sx-brand)',
                  }}
                >
                  ● Memory
                </span>
              )}
              <span style={{ fontSize: '10.5px', color: 'var(--sx-ink-muted)', marginLeft: 'auto' }}>
                {formatRelativeTime(entry.updatedAt, t)}
              </span>
            </div>
          </button>
        )}

        {/* Row Actions */}
        <div
          className="sx-chat-history-actions"
          style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}
        >
          <button
            type="button"
            title={entry.pinned ? 'Unpin session' : 'Pin session'}
            onClick={() => handleTogglePin(entry.id)}
            style={{
              padding: '2px 7px',
              borderRadius: '6px',
              border: '1px solid var(--sx-border)',
              backgroundColor: entry.pinned
                ? 'rgba(217, 119, 6, 0.16)'
                : 'var(--sx-surface-subtle)',
              color: entry.pinned ? 'var(--sx-warning)' : 'var(--sx-ink-secondary)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {entry.pinned ? 'Unpin' : 'Pin'}
          </button>
          <button
            type="button"
            title="Rename session"
            onClick={() => handleStartRename(entry)}
            style={{
              padding: '2px 7px',
              borderRadius: '6px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink-secondary)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Rename
          </button>
          <button
            type="button"
            title={t('actionDelete')}
            onClick={() => handleDeleteSession(entry.id)}
            style={{
              padding: '2px 7px',
              borderRadius: '6px',
              border: '1px solid rgba(220, 38, 38, 0.35)',
              backgroundColor: 'var(--sx-danger-soft)',
              color: 'var(--sx-danger)',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t('actionDelete')}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="sx-chat-assistant"
      style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
    >
      {authSession && (
        <MobileBarActions>
          <button
            type="button"
            className="sx-mobile-bar-btn"
            aria-label="Chat history"
            onClick={() => setHistoryOpen(true)}
          >
            <SxIcon name="history" size={22} />
          </button>
          <button
            type="button"
            className="sx-mobile-bar-btn"
            aria-label="New chat"
            onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
          >
            <SxIcon name="add_comment" size={22} />
          </button>
        </MobileBarActions>
      )}

      {/* Phone context strip: each pill is also the selector for its value */}
      <div className="sx-chat-mobile sx-chat-context">
        <label className="sx-chat-pill">
          <SxIcon name="layers" size={14} />
          <span>{activeSession.modeKey.replaceAll('_', ' ').toUpperCase()}</span>
          <select
            aria-label="Mode Context"
            value={activeSession.modeKey}
            onChange={(e) => {
              const modeKey = e.target.value as ModeKey;
              setActiveSession((prev) => ({ ...prev, modeKey }));
            }}
          >
            {MODE_KEYS.map((k) => (
              <option key={k} value={k}>
                {MODE_THEMES[k].label}
              </option>
            ))}
          </select>
        </label>
        <label className="sx-chat-pill">
          <SxIcon name="translate" size={14} />
          <span>{activeSession.locale.toUpperCase()}</span>
          <select
            aria-label="Response Language"
            value={activeSession.locale}
            onChange={(e) => {
              const nextLocale = e.target.value as Language;
              setActiveSession((prev) => ({ ...prev, locale: nextLocale }));
            }}
          >
            <option value="en">{t('languageEnglish')}</option>
            <option value="ml">{t('languageMalayalam')}</option>
          </select>
        </label>
        <label className="sx-chat-pill">
          <SxIcon name="location_on" size={14} />
          <span>
            {
              (
                gpsAnchor?.label ??
                CITY_CONTEXTS.find((c) => c.key === activeSession.cityKey)?.label ??
                activeSession.cityKey
              ).split(' (')[0]
            }
          </span>
          <select
            aria-label="City / Corridor Anchor"
            value={activeSession.cityKey}
            onChange={(e) => {
              const cityKey = e.target.value;
              setGpsAnchor(null);
              setGpsError(null);
              setActiveSession((prev) => ({ ...prev, cityKey }));
            }}
          >
            {CITY_CONTEXTS.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          className="sx-chat-pill"
          data-on={Boolean(gpsAnchor)}
          aria-pressed={Boolean(gpsAnchor)}
          aria-label={t('sellUseGps')}
          disabled={gpsLocating}
          onClick={() => (gpsAnchor ? setGpsAnchor(null) : handleUseMyGps())}
        >
          <SxIcon name={gpsLocating ? 'hourglass' : 'my_location'} size={16} />
        </button>
        {byoAiKeyLabel && (
          <Link
            href="/me/ai"
            className="sx-chat-pill"
            aria-label={`Using your ${byoAiKeyLabel}`}
            style={{ textDecoration: 'none' }}
          >
            <SxIcon name="key" size={14} />
            <span>Your {byoAiKeyLabel}</span>
          </Link>
        )}
        {memoryActive && (
          <button
            type="button"
            className="sx-chat-pill"
            data-on="true"
            aria-expanded={showMemoryDetails}
            onClick={() => setShowMemoryDetails((prev) => !prev)}
          >
            <SxIcon name="auto_awesome" size={14} />
            <span>Memory active</span>
          </button>
        )}
        {activeSession.scopeKind === 'listing' && activeSession.scopedListingId && (
          <span className="sx-chat-pill sx-chat-scope">
            <SxIcon name="sell" size={16} color="var(--sx-mode-primary)" />
            <Link href={`/listing/${activeSession.scopedListingId}`}>
              {t('assistantListingContextPrefix')}{' '}
              {activeSession.scopedListingTitle ?? activeSession.scopedListingId.slice(0, 8)}
            </Link>
            <button
              type="button"
              aria-label={t('assistantClearScope')}
              onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
            >
              <SxIcon name="close" size={16} />
            </button>
          </span>
        )}
        {gpsError && <span className="sx-chat-context-error">{gpsError}</span>}
        {showMemoryDetails && memoryActive && (
          <div className="sx-chat-memory">{activeSession.rollingSummary}</div>
        )}
      </div>

      {/* Header & Context Bar */}
      <section
        className="sx-desktop-only"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '18px 22px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <h1 style={{ margin: 0, fontSize: '23px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                {t('assistantAppBarTitle')}
              </h1>
              {memoryActive && (
                <button
                  type="button"
                  onClick={() => setShowMemoryDetails((prev) => !prev)}
                  title={`Tier-2 rolling compaction active (${activeSession.summarizedUpToIdx} earlier turns summarized, ${entityLedgerCount} listings tracked)`}
                  style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    border: '1px solid var(--sx-brand-border)',
                    backgroundColor: 'var(--sx-brand-soft)',
                    color: 'var(--sx-ink)',
                    fontSize: '11.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ✦ Memory active
                </button>
              )}
              {entityLedgerCount > 0 && (
                <span
                  style={{
                    padding: '3px 9px',
                    borderRadius: '999px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-elevated)',
                    color: 'var(--sx-ink-secondary)',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {entityLedgerCount} listing{entityLedgerCount === 1 ? '' : 's'} in ledger
                </span>
              )}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
              {t('assistantSubtitle')}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: sidebarOpen
                  ? '1px solid var(--sx-brand-border)'
                  : '1px solid var(--sx-border)',
                backgroundColor: sidebarOpen ? 'var(--sx-brand-soft)' : 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {sidebarOpen ? 'Hide Sessions' : `Sessions (${sessionIndex.length})`}
            </button>
            <Link
              href="/me/ai"
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              {t('aiConnectAppBarTitle')}
            </Link>
            <Link
              href="/inbox/agent-actions"
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: '1px solid rgba(217, 119, 6, 0.45)',
                backgroundColor: 'rgba(217, 119, 6, 0.12)',
                color: 'var(--sx-warning)',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              {t('agentActionsAppBarTitle')}
            </Link>
          </div>
        </div>

        {/* Crisp Listing Scope Chip when scoped to a listing */}
        {activeSession.scopeKind === 'listing' && activeSession.scopedListingId && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '10px',
              padding: '10px 14px',
              borderRadius: '12px',
              backgroundColor: 'rgba(5, 150, 105, 0.12)',
              border: '1px solid rgba(5, 150, 105, 0.4)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: 'var(--sx-success)',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 800,
                }}
              >
                LISTING SCOPE
              </span>
              <strong style={{ fontSize: '13.5px', color: 'var(--sx-ink)' }}>
                {activeSession.scopedListingTitle ?? `Listing ${activeSession.scopedListingId.slice(0, 8)}…`}
              </strong>
              <Link
                href={`/listing/${activeSession.scopedListingId}`}
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: 'var(--sx-success)',
                  textDecoration: 'underline',
                }}
              >
                {t('notifActionViewListing')} →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid rgba(5, 150, 105, 0.4)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink)',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {t('assistantClearScope')}
            </button>
          </div>
        )}

        {/* Optional expandable Tier-1 & Tier-2 Memory Inspector */}
        {showMemoryDetails && memoryActive && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-brand-soft)',
              border: '1px solid var(--sx-brand-border)',
              fontSize: '12.5px',
              color: 'var(--sx-ink)',
              display: 'flex',
              flexDirection: 'column',
              gap: '6px',
            }}
          >
            <div style={{ fontWeight: 800 }}>
              3-Tier Context Window Active — {activeSession.summarizedUpToIdx} earlier turns compacted ·{' '}
              {entityLedgerCount} entity ledger item{entityLedgerCount === 1 ? '' : 's'}
            </div>
            <pre
              style={{
                margin: 0,
                whiteSpace: 'pre-wrap',
                fontFamily: 'inherit',
                fontSize: '12px',
                color: 'var(--sx-ink-secondary)',
              }}
            >
              {activeSession.rollingSummary}
            </pre>
          </div>
        )}

        {/* Mode, City + GPS Anchor & Language Context Selectors */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '12px',
            backgroundColor: 'var(--sx-surface-subtle)',
            padding: '12px 14px',
            borderRadius: '12px',
            border: '1px solid var(--sx-border-subtle)',
          }}
        >
          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--sx-ink-secondary)',
            }}
          >
            Mode Context
            <select
              value={activeSession.modeKey}
              onChange={(e) =>
                setActiveSession((prev) => ({
                  ...prev,
                  modeKey: e.target.value as ModeKey,
                }))
              }
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink)',
                fontSize: '13.5px',
              }}
            >
              {MODE_KEYS.map((k) => (
                <option key={k} value={k}>
                  {MODE_THEMES[k].label}
                </option>
              ))}
            </select>
          </label>

          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--sx-ink-secondary)',
            }}
          >
            <span>City / Corridor Anchor</span>
            <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
              <select
                aria-label="City / Corridor Anchor"
                value={activeSession.cityKey}
                onChange={(e) => {
                  setGpsAnchor(null);
                  setGpsError(null);
                  setActiveSession((prev) => ({
                    ...prev,
                    cityKey: e.target.value,
                  }));
                }}
                style={{
                  flex: 1,
                  minWidth: 0,
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink)',
                  fontSize: '13.5px',
                }}
              >
                {CITY_CONTEXTS.map((c) => (
                  <option key={c.key} value={c.key}>
                    {c.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={handleUseMyGps}
                disabled={gpsLocating}
                title="Use browser GPS coordinates for hyperlocal AI search"
                style={{
                  padding: '8px 11px',
                  borderRadius: '8px',
                  border: gpsAnchor
                    ? '1px solid var(--sx-success)'
                    : '1px solid var(--sx-brand-border)',
                  backgroundColor: gpsAnchor
                    ? 'rgba(5, 150, 105, 0.14)'
                    : 'var(--sx-brand-soft)',
                  color: gpsAnchor ? 'var(--sx-success)' : 'var(--sx-ink)',
                  fontSize: '12px',
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  cursor: gpsLocating ? 'wait' : 'pointer',
                }}
              >
                {gpsLocating ? t('statusLoading') : gpsAnchor ? '📍 GPS Active' : `📍 ${t('sellUseGps')}`}
              </button>
              {gpsAnchor && (
                <button
                  type="button"
                  onClick={() => setGpsAnchor(null)}
                  title="Clear GPS anchor and use selected city"
                  aria-label="Clear GPS anchor"
                  style={{
                    padding: '8px 9px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink-muted)',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  ×
                </button>
              )}
            </div>
            {gpsAnchor && (
              <span style={{ fontSize: '11px', color: 'var(--sx-success)', fontWeight: 700 }}>
                Anchored to {gpsAnchor.label}
              </span>
            )}
            {gpsError && (
              <span style={{ fontSize: '11px', color: 'var(--sx-danger)', fontWeight: 700 }}>
                {gpsError}
              </span>
            )}
          </div>

          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '12.5px',
              fontWeight: 700,
              color: 'var(--sx-ink-secondary)',
            }}
          >
            Response Language
            <select
              value={activeSession.locale}
              onChange={(e) =>
                setActiveSession((prev) => ({
                  ...prev,
                  locale: e.target.value as Language,
                }))
              }
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid var(--sx-border)',
                backgroundColor: 'var(--sx-surface)',
                color: 'var(--sx-ink)',
                fontSize: '13.5px',
              }}
            >
              <option value="en">{t('languageEnglish')} (en)</option>
              <option value="ml">{t('languageMalayalam')} (ml)</option>
            </select>
          </label>
        </div>

        {/* Prompt Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink-muted)' }}>
            Try a prompt:
          </span>
          {activeSession.scopeKind === 'listing'
            ? listingPromptChips.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isStreaming || !authSession}
                  onClick={() => void sendChatMessage(prompt)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '999px',
                    border: '1px solid rgba(5, 150, 105, 0.4)',
                    backgroundColor: 'rgba(5, 150, 105, 0.12)',
                    color: 'var(--sx-success)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: isStreaming || !authSession ? 'not-allowed' : 'pointer',
                  }}
                >
                  “{prompt}”
                </button>
              ))
            : PROMPT_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  disabled={isStreaming || !authSession}
                  onClick={() => void sendChatMessage(chip.label, chip.modeKey, chip.cityKey)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '999px',
                    border: '1px solid var(--sx-brand-border)',
                    backgroundColor: 'var(--sx-brand-soft)',
                    color: 'var(--sx-ink)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: isStreaming || !authSession ? 'not-allowed' : 'pointer',
                  }}
                >
                  “{chip.label}”
                </button>
              ))}
        </div>
      </section>

      {!hydrated ? (
        <div
          className="sx-chat-empty"
          style={{ padding: '28px', color: 'var(--sx-ink-secondary)' }}
        >
          {t('statusLoading')}
        </div>
      ) : !authSession ? (
        <section
          className="sx-chat-guest"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '21px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            {t('assistantAppBarTitle')}
          </h2>
          <p style={{ margin: '0 0 18px', color: 'var(--sx-ink-secondary)', fontSize: '14px' }}>
            {t('assistantSubtitle')}
          </p>
          <Link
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
        <div
          className="sx-chat-assistant-main"
          style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'stretch',
            flexWrap: 'wrap',
          }}
        >
          {historyOpen && (
            <div
              className="sx-chat-mobile sx-chat-sheet-backdrop"
              onClick={() => setHistoryOpen(false)}
            />
          )}
          {/* Persistent Sessions History Sidebar / Drawer */}
          {(sidebarOpen || historyOpen) && (
            <aside
              aria-label="Chat Sessions History"
              className="sx-chat-history"
              data-sidebar={sidebarOpen}
              data-sheet={historyOpen}
              style={{
                width: '290px',
                flex: '0 0 290px',
                backgroundColor: 'var(--sx-surface)',
                border: '1px solid var(--sx-border)',
                borderRadius: '16px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '680px',
              }}
            >
              <div className="sx-chat-mobile sx-chat-history-head">
                <h2>Chat history</h2>
                <button
                  type="button"
                  className="sx-chat-btn sx-chat-btn-primary"
                  onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
                >
                  <SxIcon name="add_comment" size={18} />
                  New chat
                </button>
                <button
                  type="button"
                  className="sx-chat-sheet-close"
                  aria-label={t('actionClose')}
                  onClick={() => setHistoryOpen(false)}
                >
                  <SxIcon name="close" size={22} />
                </button>
              </div>
              <div
                className="sx-desktop-only"
                style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
              >
                <button
                  type="button"
                  onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: 'var(--sx-brand)',
                    color: '#FFFFFF',
                    fontSize: '13px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  + New Chat
                </button>
              </div>

              <input
                type="search"
                value={searchFilter}
                onChange={(e) => setSearchFilter(e.target.value)}
                placeholder="Search titles & messages…"
                aria-label="Search chat sessions"
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid var(--sx-border)',
                  fontSize: '13px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                }}
              />

              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  paddingRight: '2px',
                }}
              >
                {pinnedSessions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--sx-ink-muted)',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Pinned ({pinnedSessions.length})
                    </div>
                    {pinnedSessions.map(renderSessionRow)}
                  </div>
                )}

                {todaySessions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--sx-ink-muted)',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Today ({todaySessions.length})
                    </div>
                    {todaySessions.map(renderSessionRow)}
                  </div>
                )}

                {earlierSessions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: 'var(--sx-ink-muted)',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Earlier ({earlierSessions.length})
                    </div>
                    {earlierSessions.map(renderSessionRow)}
                  </div>
                )}

                {pinnedSessions.length === 0 &&
                  todaySessions.length === 0 &&
                  earlierSessions.length === 0 && (
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--sx-ink-muted)',
                        padding: '16px 8px',
                        textAlign: 'center',
                      }}
                    >
                      {searchFilter.trim()
                        ? 'No matching sessions.'
                        : 'Your conversations will appear here.'}
                    </div>
                  )}
              </div>

              {/* Footer: Session Count + Clear All */}
              {sessionIndex.length > 0 && (
                <div
                  className="sx-chat-history-actions"
                  style={{
                    borderTop: '1px solid var(--sx-border-subtle)',
                    paddingTop: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)', fontWeight: 600 }}>
                    {sessionIndex.length} / {MAX_STORED_SESSIONS} saved
                  </span>
                  {confirmClearAll ? (
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={handleClearAllSessions}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: 'none',
                          backgroundColor: 'var(--sx-danger)',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        {t('actionConfirm')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {t('actionCancel')}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '6px',
                        border: '1px solid rgba(220, 38, 38, 0.35)',
                        backgroundColor: 'var(--sx-danger-soft)',
                        color: 'var(--sx-danger)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {t('searchClearAll')}
                    </button>
                  )}
                </div>
              )}
            </aside>
          )}

          {/* Main Conversation Stream */}
          <section
            aria-label="Assistant Conversation Stream"
            className="sx-chat-thread"
            style={{
              flex: '1 1 480px',
              minWidth: '300px',
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: '520px',
              overflow: 'hidden',
            }}
          >
            {/* Active Session Sub-header */}
            <div
              className="sx-desktop-only"
              style={{
                padding: '11px 18px',
                borderBottom: '1px solid var(--sx-border-subtle)',
                backgroundColor: 'var(--sx-surface-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '14px', color: 'var(--sx-ink)' }}>
                  {activeSession.title}
                </strong>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '10.5px',
                    fontWeight: 800,
                    backgroundColor:
                      activeSession.scopeKind === 'listing'
                        ? 'rgba(5, 150, 105, 0.14)'
                        : 'var(--sx-brand-soft)',
                    color:
                      activeSession.scopeKind === 'listing'
                        ? 'var(--sx-success)'
                        : 'var(--sx-ink)',
                  }}
                >
                  {activeSession.scopeKind === 'listing' ? 'Listing' : 'General'}
                </span>
                {gpsAnchor && (
                  <span
                    style={{
                      padding: '2px 8px',
                      borderRadius: '999px',
                      fontSize: '10.5px',
                      fontWeight: 700,
                      backgroundColor: 'rgba(5, 150, 105, 0.12)',
                      color: 'var(--sx-success)',
                    }}
                  >
                    📍 {gpsAnchor.label}
                  </span>
                )}
              </div>
              <div style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)', fontWeight: 600 }}>
                {activeSession.turns.length} turn{activeSession.turns.length === 1 ? '' : 's'}
                {memoryActive ? ' · Rolling memory active' : ''}
                {byoAiKeyLabel ? ` · Using your ${byoAiKeyLabel}` : ''}
              </div>
            </div>

            {/* Messages Stream */}
            <div
              className="sx-chat-messages sx-chat-ai-messages"
              style={{
                flex: 1,
                padding: '22px',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                maxHeight: '560px',
                overflowY: 'auto',
              }}
            >
              {activeSession.turns.length === 0 && (
                <div className="sx-chat-mobile sx-chat-ai-start">
                  {byoAiConfig === null && (
                    <div className="sx-chat-connect">
                      <strong>
                        <SxIcon name="key" size={18} />
                        Connect AI or MCP to chat
                      </strong>
                      <p>
                        Add your Gemini/OpenAI/Anthropic key on-device or link an MCP client to use
                        your own AI.
                      </p>
                      <Link href="/me/ai" className="sx-chat-btn sx-chat-btn-primary">
                        <SxIcon name="key" size={16} />
                        Connect your AI
                      </Link>
                      <Link href="/me/ai" className="sx-chat-btn">
                        <SxIcon name="hub" size={16} />
                        Connect MCP
                      </Link>
                    </div>
                  )}
                  <div className="sx-chat-ask">
                    <strong>
                      <SxIcon name="auto_awesome" size={24} color="var(--sx-mode-primary)" />
                      {t('assistantAskAiTitle')}
                    </strong>
                    <p>{t('assistantAskAiSubtitle')}</p>
                  </div>
                  <div className="sx-chat-choices">
                    {activeSession.scopeKind === 'listing'
                      ? listingPromptChips.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            className="sx-chat-chip"
                            disabled={isStreaming}
                            onClick={() => void sendChatMessage(prompt)}
                          >
                            <SxIcon name="chat_bubble" size={16} color="var(--sx-mode-primary)" />
                            {prompt}
                          </button>
                        ))
                      : APP_PROMPT_CHIPS.map((chip) => (
                          <button
                            key={chip.labelKey}
                            type="button"
                            className="sx-chat-chip"
                            disabled={isStreaming}
                            onClick={() => void sendChatMessage(t(chip.promptKey))}
                          >
                            <SxIcon name="chat_bubble" size={16} color="var(--sx-mode-primary)" />
                            {t(chip.labelKey)}
                          </button>
                        ))}
                  </div>
                </div>
              )}
              {activeSession.turns.length === 0 ? (
                <div
                  className="sx-desktop-only"
                  style={{
                    margin: 'auto',
                    textAlign: 'center',
                    maxWidth: '520px',
                    color: 'var(--sx-ink-secondary)',
                    padding: '28px 12px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '17px',
                      fontWeight: 800,
                      color: 'var(--sx-ink)',
                      marginBottom: '6px',
                    }}
                  >
                    {activeSession.scopeKind === 'listing'
                      ? `${t('assistantListingContextPrefix')} ${activeSession.scopedListingTitle ?? ''}`
                      : t('assistantAskAiTitle')}
                  </div>
                  <p style={{ margin: 0, fontSize: '13.5px' }}>
                    {activeSession.scopeKind === 'listing'
                      ? t('assistantAskAiSubtitle')
                      : t('assistantWelcome')}
                  </p>
                </div>
              ) : (
                activeSession.turns.map((turn) => {
                  const isUser = turn.role === 'user';
                  return (
                    <div
                      key={turn.id}
                      className="sx-chat-turn"
                      data-user={isUser}
                      style={{
                        alignSelf: isUser ? 'flex-end' : 'flex-start',
                        maxWidth: isUser ? '76%' : '92%',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div
                        className="sx-chat-turn-bubble"
                        style={{
                          padding: '13px 16px',
                          borderRadius: '14px',
                          backgroundColor: isUser
                            ? 'var(--sx-brand)'
                            : 'var(--sx-surface-subtle)',
                          color: isUser ? '#FFFFFF' : 'var(--sx-ink)',
                          border: isUser ? 'none' : '1px solid var(--sx-border-subtle)',
                          fontSize: '14.5px',
                          whiteSpace: isUser ? 'pre-wrap' : 'normal',
                        }}
                      >
                        {isUser ? (
                          turn.text
                        ) : turn.text ? (
                          <FormattedAssistantText text={turn.text} />
                        ) : turn.streaming ? (
                          <span style={{ color: 'var(--sx-ink-muted)' }}>{t('assistantThinking')}</span>
                        ) : turn.errorText ? null : (
                          <span style={{ color: 'var(--sx-ink-muted)' }}>(No text reply)</span>
                        )}
                        {turn.streaming && (
                          <span
                            aria-hidden="true"
                            style={{
                              display: 'inline-block',
                              marginLeft: '6px',
                              color: 'var(--sx-brand)',
                              fontWeight: 800,
                            }}
                          >
                            ▋
                          </span>
                        )}
                        {turn.errorText && (
                          <div
                            role="alert"
                            style={{
                              color: 'var(--sx-danger)',
                              fontWeight: 700,
                              fontSize: '13.5px',
                              marginTop: turn.text ? '8px' : 0,
                            }}
                          >
                            {turn.errorText}
                          </div>
                        )}
                      </div>

                      {/* Tool Call Pills */}
                      {turn.toolCalls.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                          {turn.toolCalls.map((tc) => (
                            <span
                              key={tc.callId}
                              style={{
                                padding: '4px 10px',
                                borderRadius: '999px',
                                fontSize: '11.5px',
                                fontWeight: 700,
                                backgroundColor:
                                  tc.status === 'SUCCEEDED'
                                    ? 'rgba(5, 150, 105, 0.14)'
                                    : tc.status === 'FAILED'
                                      ? 'var(--sx-danger-soft)'
                                      : 'var(--sx-brand-soft)',
                                color:
                                  tc.status === 'SUCCEEDED'
                                    ? 'var(--sx-success)'
                                    : tc.status === 'FAILED'
                                      ? 'var(--sx-danger)'
                                      : 'var(--sx-ink)',
                                border: '1px solid var(--sx-border)',
                              }}
                            >
                              ⚙ {tc.tool} ({tc.status})
                              {tc.summary ? ` · ${tc.summary}` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Inline Clickable Listing Cards with Thumbnails & Fair-Price Delta % */}
                      {turn.listings.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {turn.querySummary && (
                            <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--sx-ink-muted)' }}>
                              Matched listings for “{turn.querySummary}”:
                            </div>
                          )}
                          <div
                            className="sx-chat-ai-cards sx-scrollbar-hidden"
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                              gap: '10px',
                            }}
                          >
                            {turn.listings.map((card) => (
                              <InlineListingCard key={card.id} card={card} />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Inline HITL Confirm Cards with Expired Badge */}
                      {turn.hitlProposals.map((proposal) => {
                        const isDeciding = decidingActionId === proposal.agentActionId;
                        const isExpired =
                          proposal.decisionStatus === 'PENDING' &&
                          isProposalExpired(proposal.expiresAt);
                        return (
                          <div
                            key={proposal.agentActionId}
                            style={{
                              border: isExpired
                                ? '2px solid var(--sx-border)'
                                : '2px solid var(--sx-warning)',
                              backgroundColor: isExpired
                                ? 'var(--sx-surface-elevated)'
                                : 'rgba(217, 119, 6, 0.1)',
                              borderRadius: '12px',
                              padding: '14px 16px',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '10px',
                            }}
                          >
                            <div
                              style={{
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                flexWrap: 'wrap',
                                gap: '8px',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span
                                  style={{
                                    padding: '2px 9px',
                                    borderRadius: '999px',
                                    backgroundColor: 'rgba(217, 119, 6, 0.2)',
                                    color: 'var(--sx-warning)',
                                    fontSize: '11.5px',
                                    fontWeight: 800,
                                  }}
                                >
                                  {t('assistantApprovalRequired')} · {proposal.kind}
                                </span>
                                {isExpired && (
                                  <span
                                    style={{
                                      padding: '2px 9px',
                                      borderRadius: '999px',
                                      backgroundColor: 'var(--sx-danger-soft)',
                                      color: 'var(--sx-danger)',
                                      border: '1px solid rgba(220, 38, 38, 0.35)',
                                      fontSize: '11.5px',
                                      fontWeight: 800,
                                    }}
                                  >
                                    {t('statusExpired')}
                                  </span>
                                )}
                              </div>
                              <span style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                                {isExpired ? 'Expired ' : 'Expires '}
                                {new Date(proposal.expiresAt).toLocaleString('en-IN')}
                              </span>
                            </div>

                            <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                              {proposal.summary}
                            </div>

                            <div style={{ fontSize: '11.5px', color: 'var(--sx-ink-muted)' }}>
                              SHA-256 Digest:{' '}
                              <code>{proposal.payloadDigest.slice(0, 20)}…</code>
                            </div>

                            {proposal.decisionStatus === 'PENDING' ? (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {isExpired && (
                                  <div
                                    style={{
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      color: 'var(--sx-danger)',
                                    }}
                                  >
                                    This proposal has expired. Ask the assistant to generate a fresh proposal.
                                  </div>
                                )}
                                <div
                                  className="sx-chat-hitl-actions"
                                  style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}
                                >
                                  <button
                                    type="button"
                                    disabled={isDeciding || isExpired}
                                    onClick={() =>
                                      void handleHitlDecision(turn.id, proposal, 'approve')
                                    }
                                    style={{
                                      padding: '8px 14px',
                                      borderRadius: '8px',
                                      border: 'none',
                                      backgroundColor: isExpired
                                        ? 'var(--sx-border)'
                                        : 'var(--sx-success)',
                                      color: '#FFFFFF',
                                      fontSize: '13px',
                                      fontWeight: 800,
                                      opacity: isExpired ? 0.6 : 1,
                                      cursor: isDeciding || isExpired ? 'not-allowed' : 'pointer',
                                    }}
                                  >
                                    {isDeciding ? t('statusLoading') : t('assistantApprove')}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isDeciding || isExpired}
                                    onClick={() =>
                                      void handleHitlDecision(turn.id, proposal, 'reject')
                                    }
                                    style={{
                                      padding: '8px 14px',
                                      borderRadius: '8px',
                                      border: '1px solid rgba(220, 38, 38, 0.35)',
                                      backgroundColor: 'var(--sx-danger-soft)',
                                      color: 'var(--sx-danger)',
                                      fontSize: '13px',
                                      fontWeight: 700,
                                      opacity: isExpired ? 0.6 : 1,
                                      cursor: isDeciding || isExpired ? 'not-allowed' : 'pointer',
                                    }}
                                  >
                                    {t('assistantReject')}
                                  </button>
                                  <Link
                                    href="/inbox/agent-actions"
                                    style={{
                                      padding: '8px 12px',
                                      borderRadius: '8px',
                                      border: '1px solid var(--sx-border)',
                                      backgroundColor: 'var(--sx-surface)',
                                      color: 'var(--sx-ink)',
                                      fontSize: '12.5px',
                                      fontWeight: 700,
                                      textDecoration: 'none',
                                    }}
                                  >
                                    Edit Price / Override in Inbox →
                                  </Link>
                                </div>
                              </div>
                            ) : (
                              <div
                                style={{
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  color:
                                    proposal.decisionStatus === 'EXECUTED'
                                      ? 'var(--sx-success)'
                                      : 'var(--sx-danger)',
                                }}
                              >
                                {proposal.decisionNote ?? proposal.decisionStatus}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  );
                })
              )}
              <div ref={bottomRef} />
            </div>

            {/* Pinned Follow-Up Prompt Strip (always accessible above composer) */}
            <div
              aria-label="Quick follow-up prompts"
              className="sx-chat-replies sx-chat-followups sx-scrollbar-hidden"
              data-phone={activeSession.scopeKind === 'listing' && activeSession.turns.length > 0}
              style={{
                borderTop: '1px solid var(--sx-border-subtle)',
                backgroundColor: 'var(--sx-surface-subtle)',
                padding: '8px 18px 0',
                display: 'flex',
                gap: '6px',
                overflowX: 'auto',
                flexWrap: 'nowrap',
                alignItems: 'center',
              }}
            >
              {activeSession.scopeKind === 'listing'
                ? listingPromptChips.map((prompt) => (
                    <button
                      key={`pinned-${prompt}`}
                      type="button"
                      disabled={isStreaming}
                      onClick={() => void sendChatMessage(prompt)}
                      style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        border: '1px solid rgba(5, 150, 105, 0.35)',
                        backgroundColor: 'rgba(5, 150, 105, 0.1)',
                        color: 'var(--sx-success)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: isStreaming ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {prompt}
                    </button>
                  ))
                : PROMPT_CHIPS.map((chip) => (
                    <button
                      key={`pinned-${chip.label}`}
                      type="button"
                      disabled={isStreaming}
                      onClick={() =>
                        void sendChatMessage(chip.label, chip.modeKey, chip.cityKey)
                      }
                      style={{
                        padding: '5px 11px',
                        borderRadius: '999px',
                        border: '1px solid var(--sx-brand-border)',
                        backgroundColor: 'var(--sx-brand-soft)',
                        color: 'var(--sx-ink)',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        cursor: isStreaming ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {chip.label}
                    </button>
                  ))}
            </div>

            {/* Chat Composer */}
            <form
              onSubmit={handleSubmit}
              className="sx-chat-composer"
              data-divider="true"
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                padding: '10px 18px 14px',
                display: 'flex',
                gap: '10px',
                alignItems: 'center',
              }}
            >
              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={
                  isPhone || activeSession.scopeKind === 'listing'
                    ? t('assistantComposerHint')
                    : t('assistantInputHint')
                }
                maxLength={2000}
                disabled={isStreaming}
                style={{
                  flex: 1,
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface)',
                  color: 'var(--sx-ink)',
                  fontSize: '14.5px',
                }}
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="sx-chat-send"
                  aria-label={t('assistantStop')}
                  style={{
                    padding: '11px 16px',
                    borderRadius: '10px',
                    border: '1px solid rgba(220, 38, 38, 0.35)',
                    backgroundColor: 'var(--sx-danger-soft)',
                    color: 'var(--sx-danger)',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  {isPhone ? <SxIcon name="stop" size={24} /> : t('assistantStop')}
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="sx-chat-send"
                  aria-label={t('assistantSend')}
                  style={{
                    padding: '11px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: inputText.trim()
                      ? 'var(--sx-brand)'
                      : 'var(--sx-ink-muted)',
                    color: '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: inputText.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  {isPhone ? <SxIcon name="send" size={22} /> : t('assistantSend')}
                </button>
              )}
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default function InAppAssistantPage() {
  const t = useT();
  return (
    <Suspense
      fallback={
        <div style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '14.5px' }}>
          {t('statusLoading')}
        </div>
      }
    >
      <InAppAssistantContent />
    </Suspense>
  );
}
