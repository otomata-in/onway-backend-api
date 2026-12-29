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
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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

const CITY_CONTEXTS: readonly CityContextOption[] = [
  { key: 'tvm', label: 'Thiruvananthapuram (Kazhakkoottam)', lat: 8.5581, lng: 76.8816 },
  { key: 'kochi', label: 'Kochi / Ernakulam (Kakkanad)', lat: 10.0099, lng: 76.3616 },
  { key: 'kozhikode', label: 'Kozhikode (Cyberpark)', lat: 11.2588, lng: 75.7865 },
  { key: 'thrissur', label: 'Thrissur (Swaraj Round / Guruvayur)', lat: 10.5276, lng: 76.2144 },
  { key: 'coimbatore', label: 'Coimbatore (RS Puram)', lat: 11.0168, lng: 76.9558 },
  { key: 'bengaluru', label: 'Bengaluru (Indiranagar)', lat: 12.9784, lng: 77.6408 },
  { key: 'chennai', label: 'Chennai (Adyar / OMR)', lat: 13.0827, lng: 80.2707 },
  { key: 'hyderabad', label: 'Hyderabad (HITEC City)', lat: 17.3850, lng: 78.4867 },
  { key: 'mumbai', label: 'Mumbai (Bandra)', lat: 19.0760, lng: 72.8777 },
  { key: 'delhi', label: 'Delhi NCR', lat: 28.6139, lng: 77.2090 },
  { key: 'kolkata', label: 'Kolkata (Salt Lake)', lat: 22.5726, lng: 88.3639 },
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
    label: 'Compare best-value cars in Kochi',
    modeKey: 'motors',
    cityKey: 'kochi',
  },
  {
    label: 'Check fair price for iPhone 15',
    modeKey: 'gadgets',
    cityKey: 'kochi',
  },
];

const LISTING_PROMPT_CHIPS: readonly string[] = [
  'Is this price fair for the area?',
  'Draft a polite counter-offer message',
  'What red flags or documents should I verify?',
];

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const MAX_STORED_SESSIONS = 50;
const COMPACTION_TRIGGER_TURNS = 10;
const VERBATIM_RECENT_TURNS = 6;
const MAX_ROLLING_SUMMARY_CHARS = 1400;
const MAX_ENTITY_LEDGER_ITEMS = 12;
const MAX_TIER3_HISTORY_CHARS = 6000;
const MAX_HISTORY_MESSAGES = 16;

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
  readonly pinned: boolean;
  readonly updatedAt: string;
  readonly turnCount: number;
  readonly hasMemory: boolean;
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

  const indexEntry: StoredSessionIndexEntry = {
    id: record.id,
    title: record.title,
    scopeKind: record.scopeKind,
    ...(record.scopedListingId ? { scopedListingId: record.scopedListingId } : {}),
    ...(record.scopedListingTitle ? { scopedListingTitle: record.scopedListingTitle } : {}),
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

/**
 * Tier 3: Token-budgeted recent turns combined with Tier 1 Entity Ledger + Tier 2 Rolling Summary.
 */
function buildThreeTierHistory(session: StoredChatSession): AiChatHistoryMessage[] {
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

  const memoryBlock = memoryParts.join('\n\n').slice(0, 1950);
  const prefixMessages: AiChatHistoryMessage[] =
    memoryBlock.length > 0 ? [{ role: 'assistant', content: memoryBlock }] : [];

  const remainingBudgetChars = Math.max(
    1200,
    MAX_TIER3_HISTORY_CHARS - memoryBlock.length,
  );
  const maxRecentMsgs = MAX_HISTORY_MESSAGES - prefixMessages.length;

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

  return [...prefixMessages, ...selectedRecent];
}

function formatRelativeTime(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60_000) return 'just now';
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

// ============================================================================
// Inner Assistant Component (uses useSearchParams safely inside Suspense)
// ============================================================================

function InAppAssistantContent() {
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
  const [searchFilter, setSearchFilter] = useState('');
  const [renamingSessionId, setRenamingSessionId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [showMemoryDetails, setShowMemoryDetails] = useState(false);

  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [decidingActionId, setDecidingActionId] = useState<string | null>(null);

  const activeSessionRef = useRef<StoredChatSession>(activeSession);
  activeSessionRef.current = activeSession;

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

  const handleSelectSession = (sessionId: string) => {
    if (isStreaming) {
      abortRef.current?.abort();
    }
    const loaded = readStoredSession(userId, sessionId);
    if (loaded) {
      setActiveSession(loaded);
      setShowMemoryDetails(false);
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

      const history = buildThreeTierHistory(sessionForContext);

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

      try {
        const base = resolveConsumerApiBaseUrl();
        const validListingId =
          baseSession.scopedListingId && UUID_REGEX.test(baseSession.scopedListingId)
            ? baseSession.scopedListingId
            : undefined;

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
            history,
            locale: activeLocale,
            modeKey: activeMode,
            point: { lat: city.lat, lng: city.lng },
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
              updateAssistantTurn((prev) => {
                const exists = prev.toolCalls.some((c) => c.callId === badge.callId);
                return {
                  ...prev,
                  toolCalls: exists
                    ? prev.toolCalls.map((c) => (c.callId === badge.callId ? badge : c))
                    : [...prev.toolCalls, badge],
                };
              });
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
                  : 'Assistant stream encountered an error.';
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
        (s.scopedListingTitle?.toLowerCase().includes(q) ?? false) ||
        s.scopeKind.includes(q),
    );
  }, [sessionIndex, searchFilter]);

  const pinnedSessions = useMemo(
    () => filteredSessions.filter((s) => s.pinned),
    [filteredSessions],
  );
  const recentSessions = useMemo(
    () => filteredSessions.filter((s) => !s.pinned),
    [filteredSessions],
  );

  const memoryActive = activeSession.rollingSummary.trim().length > 0;
  const entityLedgerCount = activeSession.referencedListings.length;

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
          border: isActive ? '1.5px solid #7459D9' : '1px solid #E2E8F0',
          backgroundColor: isActive ? '#F3EFFF' : '#FFFFFF',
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
                border: '1px solid #7459D9',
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
            }}
          >
            <div
              style={{
                fontSize: '13px',
                fontWeight: isActive ? 800 : 700,
                color: '#0F172A',
                lineHeight: 1.3,
                wordBreak: 'break-word',
              }}
            >
              {entry.title}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '1px 7px',
                  borderRadius: '999px',
                  fontSize: '10px',
                  fontWeight: 800,
                  backgroundColor: isListingScope ? '#ECFDF5' : '#F1F5F9',
                  color: isListingScope ? '#047857' : '#475569',
                  border: `1px solid ${isListingScope ? '#A7F3D0' : '#CBD5E1'}`,
                }}
              >
                {isListingScope ? 'Listing' : 'General'}
              </span>
              {entry.hasMemory && (
                <span
                  style={{
                    fontSize: '10px',
                    fontWeight: 700,
                    color: '#5B3FC0',
                  }}
                >
                  ● Memory
                </span>
              )}
              <span style={{ fontSize: '10.5px', color: '#64748B', marginLeft: 'auto' }}>
                {formatRelativeTime(entry.updatedAt)}
              </span>
            </div>
          </button>
        )}

        {/* Row Actions */}
        <div style={{ display: 'flex', gap: '4px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            title={entry.pinned ? 'Unpin session' : 'Pin session'}
            onClick={() => handleTogglePin(entry.id)}
            style={{
              padding: '2px 7px',
              borderRadius: '6px',
              border: '1px solid #E2E8F0',
              backgroundColor: entry.pinned ? '#FEF3C7' : '#F8FAFC',
              color: entry.pinned ? '#92400E' : '#475569',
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
              border: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              color: '#475569',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Rename
          </button>
          <button
            type="button"
            title="Delete session"
            onClick={() => handleDeleteSession(entry.id)}
            style={{
              padding: '2px 7px',
              borderRadius: '6px',
              border: '1px solid #FECACA',
              backgroundColor: '#FEF2F2',
              color: '#B91C1C',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Delete
          </button>
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
      {/* Header & Context Bar */}
      <section
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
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
              <h1 style={{ margin: 0, fontSize: '23px', fontWeight: 800 }}>
                Sell-Ox In-App AI Shopping &amp; Selling Assistant
              </h1>
              {memoryActive && (
                <button
                  type="button"
                  onClick={() => setShowMemoryDetails((prev) => !prev)}
                  title={`Tier-2 rolling compaction active (${activeSession.summarizedUpToIdx} earlier turns summarized, ${entityLedgerCount} listings tracked)`}
                  style={{
                    padding: '3px 10px',
                    borderRadius: '999px',
                    border: '1px solid #C4B5FD',
                    backgroundColor: '#F3EFFF',
                    color: '#5B3FC0',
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
                    border: '1px solid #BAE6FD',
                    backgroundColor: '#F0F9FF',
                    color: '#0369A1',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {entityLedgerCount} listing{entityLedgerCount === 1 ? '' : 's'} in ledger
                </span>
              )}
            </div>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#475569' }}>
              Persistent multi-thread SSE assistant with 3-tier memory, fair-price intelligence, and Human-in-the-Loop write safety.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setSidebarOpen((prev) => !prev)}
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: sidebarOpen ? '#F3EFFF' : '#F8FAFC',
                color: sidebarOpen ? '#5B3FC0' : '#0F172A',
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
                border: '1px solid #CBD5E1',
                backgroundColor: '#F8FAFC',
                color: '#0F172A',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Connect External AI (MCP)
            </Link>
            <Link
              href="/inbox/agent-actions"
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: '1px solid #FDBA74',
                backgroundColor: '#FFF7ED',
                color: '#7C2D12',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              HITL Inbox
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
              backgroundColor: '#ECFDF5',
              border: '1px solid #6EE7B7',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: '#047857',
                  color: '#FFFFFF',
                  fontSize: '11px',
                  fontWeight: 800,
                }}
              >
                LISTING SCOPE
              </span>
              <strong style={{ fontSize: '13.5px', color: '#064E3B' }}>
                {activeSession.scopedListingTitle ?? `Listing ${activeSession.scopedListingId.slice(0, 8)}…`}
              </strong>
              <Link
                href={`/listing/${activeSession.scopedListingId}`}
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  color: '#047857',
                  textDecoration: 'underline',
                }}
              >
                View Listing →
              </Link>
            </div>
            <button
              type="button"
              onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
              style={{
                padding: '5px 10px',
                borderRadius: '8px',
                border: '1px solid #A7F3D0',
                backgroundColor: '#FFFFFF',
                color: '#065F46',
                fontSize: '12px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Switch to General Chat
            </button>
          </div>
        )}

        {/* Optional expandable Tier-1 & Tier-2 Memory Inspector */}
        {showMemoryDetails && memoryActive && (
          <div
            style={{
              padding: '12px 14px',
              borderRadius: '12px',
              backgroundColor: '#F5F3FF',
              border: '1px solid #DDD6FE',
              fontSize: '12.5px',
              color: '#3B0764',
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
                color: '#4C1D95',
              }}
            >
              {activeSession.rollingSummary}
            </pre>
          </div>
        )}

        {/* Mode, City & Language Context Selectors */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            backgroundColor: '#F8FAFC',
            padding: '12px 14px',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
          }}
        >
          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '12.5px',
              fontWeight: 700,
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
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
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

          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '12.5px',
              fontWeight: 700,
            }}
          >
            City / Corridor Anchor
            <select
              value={activeSession.cityKey}
              onChange={(e) =>
                setActiveSession((prev) => ({
                  ...prev,
                  cityKey: e.target.value,
                }))
              }
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '13.5px',
              }}
            >
              {CITY_CONTEXTS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '4px',
              fontSize: '12.5px',
              fontWeight: 700,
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
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '13.5px',
              }}
            >
              <option value="en">English (en)</option>
              <option value="ml">മലയാളം / Malayalam (ml)</option>
            </select>
          </label>
        </div>

        {/* Prompt Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748B' }}>
            Try a prompt:
          </span>
          {activeSession.scopeKind === 'listing'
            ? LISTING_PROMPT_CHIPS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isStreaming || !authSession}
                  onClick={() => void sendChatMessage(prompt)}
                  style={{
                    padding: '7px 13px',
                    borderRadius: '999px',
                    border: '1px solid #6EE7B7',
                    backgroundColor: '#ECFDF5',
                    color: '#047857',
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
                    border: '1px solid #C4B5FD',
                    backgroundColor: '#F3EFFF',
                    color: '#5B3FC0',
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
        <div style={{ padding: '28px', color: '#475569' }}>Loading assistant…</div>
      ) : !authSession ? (
        <section
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '21px', fontWeight: 800 }}>
            Sign in to chat with the Sell-Ox AI Assistant
          </h2>
          <p style={{ margin: '0 0 18px', color: '#475569', fontSize: '14px' }}>
            Stream live search recommendations, fair-price checks, and HITL-protected listing &amp; offer drafts.
          </p>
          <Link
            href="/login"
            style={{
              display: 'inline-flex',
              padding: '10px 20px',
              borderRadius: '10px',
              backgroundColor: '#7459D9',
              color: '#FFFFFF',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Sign In
          </Link>
        </section>
      ) : (
        <div
          style={{
            display: 'flex',
            gap: '16px',
            alignItems: 'stretch',
            flexWrap: 'wrap',
          }}
        >
          {/* Persistent Sessions History Sidebar / Drawer */}
          {sidebarOpen && (
            <aside
              aria-label="Chat Sessions History"
              style={{
                width: '280px',
                flex: '0 0 280px',
                backgroundColor: '#FFFFFF',
                border: '1px solid #CBD5E1',
                borderRadius: '16px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
                maxHeight: '660px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  type="button"
                  onClick={() => handleCreateNewChat({ scopeKind: 'general' })}
                  style={{
                    flex: 1,
                    padding: '9px 12px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: '#7459D9',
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
                placeholder="Search chats…"
                aria-label="Search chat sessions"
                style={{
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                  backgroundColor: '#F8FAFC',
                }}
              />

              <div
                style={{
                  flex: 1,
                  overflowY: 'auto',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '10px',
                  paddingRight: '2px',
                }}
              >
                {pinnedSessions.length > 0 && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div
                      style={{
                        fontSize: '11px',
                        fontWeight: 800,
                        color: '#64748B',
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase',
                      }}
                    >
                      Pinned ({pinnedSessions.length})
                    </div>
                    {pinnedSessions.map(renderSessionRow)}
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <div
                    style={{
                      fontSize: '11px',
                      fontWeight: 800,
                      color: '#64748B',
                      letterSpacing: '0.05em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Recent ({recentSessions.length})
                  </div>
                  {recentSessions.length === 0 ? (
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: '#64748B',
                        padding: '12px 8px',
                        textAlign: 'center',
                      }}
                    >
                      {searchFilter.trim()
                        ? 'No matching sessions.'
                        : 'Your conversations will appear here.'}
                    </div>
                  ) : (
                    recentSessions.map(renderSessionRow)
                  )}
                </div>
              </div>

              {/* Footer: Session Count + Clear All */}
              {sessionIndex.length > 0 && (
                <div
                  style={{
                    borderTop: '1px solid #E2E8F0',
                    paddingTop: '10px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '8px',
                  }}
                >
                  <span style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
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
                          backgroundColor: '#B91C1C',
                          color: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Confirm Clear
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearAll(false)}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          backgroundColor: '#FFFFFF',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearAll(true)}
                      style={{
                        padding: '4px 9px',
                        borderRadius: '6px',
                        border: '1px solid #FECACA',
                        backgroundColor: '#FEF2F2',
                        color: '#B91C1C',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      Clear All
                    </button>
                  )}
                </div>
              )}
            </aside>
          )}

          {/* Main Conversation Stream */}
          <section
            aria-label="Assistant Conversation Stream"
            style={{
              flex: '1 1 480px',
              minWidth: '300px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '16px',
              display: 'flex',
              flexDirection: 'column',
              minHeight: '500px',
              overflow: 'hidden',
            }}
          >
            {/* Active Session Sub-header */}
            <div
              style={{
                padding: '11px 18px',
                borderBottom: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '10px',
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <strong style={{ fontSize: '14px', color: '#0F172A' }}>
                  {activeSession.title}
                </strong>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '999px',
                    fontSize: '10.5px',
                    fontWeight: 800,
                    backgroundColor:
                      activeSession.scopeKind === 'listing' ? '#ECFDF5' : '#EEF2FF',
                    color:
                      activeSession.scopeKind === 'listing' ? '#047857' : '#4338CA',
                  }}
                >
                  {activeSession.scopeKind === 'listing' ? 'Listing' : 'General'}
                </span>
              </div>
              <div style={{ fontSize: '11.5px', color: '#64748B', fontWeight: 600 }}>
                {activeSession.turns.length} turn{activeSession.turns.length === 1 ? '' : 's'}
                {memoryActive ? ' · Rolling memory active' : ''}
              </div>
            </div>

            {/* Messages Stream */}
            <div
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
              {activeSession.turns.length === 0 ? (
                <div
                  style={{
                    margin: 'auto',
                    textAlign: 'center',
                    maxWidth: '520px',
                    color: '#475569',
                    padding: '28px 12px',
                  }}
                >
                  <div
                    style={{
                      fontSize: '17px',
                      fontWeight: 800,
                      color: '#0F172A',
                      marginBottom: '6px',
                    }}
                  >
                    {activeSession.scopeKind === 'listing'
                      ? `Ask about ${activeSession.scopedListingTitle ?? 'this listing'}`
                      : 'Ask anything about Kerala & South India listings'}
                  </div>
                  <p style={{ margin: 0, fontSize: '13.5px' }}>
                    {activeSession.scopeKind === 'listing'
                      ? 'Check fair-market valuation, compare nearby alternatives, or draft a safe HITL counter-offer.'
                      : 'Click one of the prompt chips above or ask in English or Malayalam to compare prices, discover nearby plots/vehicles/gadgets, or draft an offer.'}
                  </p>
                </div>
              ) : (
                activeSession.turns.map((turn) => {
                  const isUser = turn.role === 'user';
                  return (
                    <div
                      key={turn.id}
                      style={{
                        alignSelf: isUser ? 'flex-end' : 'flex-start',
                        maxWidth: isUser ? '76%' : '92%',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '10px',
                      }}
                    >
                      <div
                        style={{
                          padding: '13px 16px',
                          borderRadius: '14px',
                          backgroundColor: isUser ? '#7459D9' : '#F8FAFC',
                          color: isUser ? '#FFFFFF' : '#0F172A',
                          border: isUser ? 'none' : '1px solid #E2E8F0',
                          fontSize: '14.5px',
                          whiteSpace: 'pre-wrap',
                        }}
                      >
                        {turn.text ||
                          (turn.streaming
                            ? 'Thinking…'
                            : turn.errorText
                              ? ''
                              : '(No text reply)')}
                        {turn.streaming && (
                          <span
                            aria-hidden="true"
                            style={{
                              display: 'inline-block',
                              marginLeft: '6px',
                              color: '#2563EB',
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
                              color: '#B91C1C',
                              fontWeight: 700,
                              fontSize: '13.5px',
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
                                    ? '#ECFDF5'
                                    : tc.status === 'FAILED'
                                      ? '#FEF2F2'
                                      : '#F3EFFF',
                                color:
                                  tc.status === 'SUCCEEDED'
                                    ? '#047857'
                                    : tc.status === 'FAILED'
                                      ? '#B91C1C'
                                      : '#5B3FC0',
                                border: '1px solid #CBD5E1',
                              }}
                            >
                              ⚙ {tc.tool} ({tc.status})
                              {tc.summary ? ` · ${tc.summary}` : ''}
                            </span>
                          ))}
                        </div>
                      )}

                      {/* Inline Clickable Listing Cards */}
                      {turn.listings.length > 0 && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                          {turn.querySummary && (
                            <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>
                              Matched listings for “{turn.querySummary}”:
                            </div>
                          )}
                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                              gap: '10px',
                            }}
                          >
                            {turn.listings.map((card) => {
                              const theme = MODE_THEMES[card.modeKey] ?? MODE_THEMES.all;
                              return (
                                <Link
                                  key={card.id}
                                  href={`/listing/${card.id}`}
                                  style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '6px',
                                    padding: '12px',
                                    borderRadius: '12px',
                                    border: '1px solid #CBD5E1',
                                    backgroundColor: '#FFFFFF',
                                    textDecoration: 'none',
                                    color: '#0F172A',
                                  }}
                                >
                                  <div
                                    style={{
                                      display: 'flex',
                                      justifyContent: 'space-between',
                                      gap: '6px',
                                    }}
                                  >
                                    <span
                                      style={{
                                        padding: '2px 7px',
                                        borderRadius: '999px',
                                        fontSize: '10.5px',
                                        fontWeight: 700,
                                        backgroundColor: theme.softBg,
                                        color: theme.accent,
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
                                              ? '#047857'
                                              : card.fairPriceVerdict === 'HIGH'
                                                ? '#B45309'
                                                : '#1E40AF',
                                        }}
                                      >
                                        {card.fairPriceVerdict} PRICE
                                      </span>
                                    )}
                                  </div>
                                  <strong style={{ fontSize: '14px', lineHeight: 1.3 }}>
                                    {card.title}
                                  </strong>
                                  <div
                                    style={{
                                      fontSize: '15px',
                                      fontWeight: 800,
                                      color: '#5B3FC0',
                                    }}
                                  >
                                    {card.price.formatted}
                                  </div>
                                  <div style={{ fontSize: '12px', color: '#64748B' }}>
                                    {card.localityName}, {card.district}
                                  </div>
                                </Link>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {/* Inline HITL Confirm Cards */}
                      {turn.hitlProposals.map((proposal) => {
                        const isDeciding = decidingActionId === proposal.agentActionId;
                        return (
                          <div
                            key={proposal.agentActionId}
                            style={{
                              border: '2px solid #F59E0B',
                              backgroundColor: '#FFFBEB',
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
                                flexWrap: 'wrap',
                                gap: '8px',
                              }}
                            >
                              <span
                                style={{
                                  padding: '2px 9px',
                                  borderRadius: '999px',
                                  backgroundColor: '#FEF3C7',
                                  color: '#92400E',
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                }}
                              >
                                HITL APPROVAL REQUIRED · {proposal.kind}
                              </span>
                              <span style={{ fontSize: '11.5px', color: '#78350F' }}>
                                Expires {new Date(proposal.expiresAt).toLocaleString('en-IN')}
                              </span>
                            </div>

                            <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>
                              {proposal.summary}
                            </div>

                            <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                              SHA-256 Digest:{' '}
                              <code>{proposal.payloadDigest.slice(0, 20)}…</code>
                            </div>

                            {proposal.decisionStatus === 'PENDING' ? (
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                <button
                                  type="button"
                                  disabled={isDeciding}
                                  onClick={() =>
                                    void handleHitlDecision(turn.id, proposal, 'approve')
                                  }
                                  style={{
                                    padding: '8px 14px',
                                    borderRadius: '8px',
                                    border: 'none',
                                    backgroundColor: '#047857',
                                    color: '#FFFFFF',
                                    fontSize: '13px',
                                    fontWeight: 800,
                                    cursor: isDeciding ? 'not-allowed' : 'pointer',
                                  }}
                                >
                                  {isDeciding ? 'Submitting…' : 'Approve & Execute'}
                                </button>
                                <button
                                  type="button"
                                  disabled={isDeciding}
                                  onClick={() =>
                                    void handleHitlDecision(turn.id, proposal, 'reject')
                                  }
                                  style={{
                                    padding: '8px 14px',
                                    borderRadius: '8px',
                                    border: '1px solid #FCA5A5',
                                    backgroundColor: '#FEF2F2',
                                    color: '#B91C1C',
                                    fontSize: '13px',
                                    fontWeight: 700,
                                    cursor: isDeciding ? 'not-allowed' : 'pointer',
                                  }}
                                >
                                  Reject
                                </button>
                                <Link
                                  href="/inbox/agent-actions"
                                  style={{
                                    padding: '8px 12px',
                                    borderRadius: '8px',
                                    border: '1px solid #CBD5E1',
                                    backgroundColor: '#FFFFFF',
                                    color: '#0F172A',
                                    fontSize: '12.5px',
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                  }}
                                >
                                  Edit Price / Override in Inbox →
                                </Link>
                              </div>
                            ) : (
                              <div
                                style={{
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  color:
                                    proposal.decisionStatus === 'EXECUTED'
                                      ? '#047857'
                                      : '#B91C1C',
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

            {/* Chat Composer */}
            <form
              onSubmit={handleSubmit}
              style={{
                borderTop: '1px solid #E2E8F0',
                backgroundColor: '#F8FAFC',
                padding: '14px 18px',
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
                  activeSession.scopeKind === 'listing'
                    ? 'Ask about this listing’s price, seller, or draft an offer…'
                    : 'Ask for plots, cars, mobiles, fair price checks, or listing help…'
                }
                maxLength={2000}
                disabled={isStreaming}
                style={{
                  flex: 1,
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  fontSize: '14.5px',
                }}
              />

              {isStreaming ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  style={{
                    padding: '11px 16px',
                    borderRadius: '10px',
                    border: '1px solid #FCA5A5',
                    backgroundColor: '#FEF2F2',
                    color: '#B91C1C',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    cursor: 'pointer',
                  }}
                >
                  Stop
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  style={{
                    padding: '11px 20px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: inputText.trim() ? '#7459D9' : '#94A3B8',
                    color: '#FFFFFF',
                    fontSize: '14px',
                    fontWeight: 800,
                    cursor: inputText.trim() ? 'pointer' : 'not-allowed',
                  }}
                >
                  Send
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
  return (
    <Suspense
      fallback={
        <div style={{ padding: '32px', color: '#475569', fontSize: '14.5px' }}>
          Loading Sell-Ox AI Assistant…
        </div>
      }
    >
      <InAppAssistantContent />
    </Suspense>
  );
}
