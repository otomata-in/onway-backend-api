'use client';

import {
  RT_CLIENT_EVENTS,
  RT_NAMESPACE,
  RT_SERVER_EVENTS,
  type ArchiveConversationResponse,
  type BlockActionResponse,
  type CompleteUploadResponse,
  type ConversationDetailDto,
  type ConversationRoleFilter,
  type DealReviewDto,
  type DealReviewTag,
  type DealStage,
  type ListingDetailDto,
  type ListingStatusChangeResponse,
  type MarkConversationReadResponse,
  type MaskedCallResponse,
  type MessageDto,
  type OfferActionResponse,
  type OfferSummaryDto,
  type PresignUploadResponse,
  type ReportReason,
  type ReviewRatingStars,
  type RtConversationUpdatedPayload,
  type RtMessageNewPayload,
  type RtMessageReadPayload,
  type RtOfferUpdatedPayload,
  type RtTypingPayload,
  type RtVisitUpdatedPayload,
  type SafeMeetSpotDto,
  type SafeMeetSpotsResponse,
  type VisitDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { io, type Socket } from 'socket.io-client';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  generateIdempotencyKey,
  readWebSession,
  resolveConsumerApiBaseUrl,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';
import { generateByoAiText, readByoAiConfig } from '../../lib/byoAi';
import { buildSafeSpotsPrompt } from '../../lib/byoAiFeatures';
import { useT } from '../../components/LocaleProvider';
import { MobileBarActions } from '../../components/MobileBarSlot';
import { SxIcon } from '../../components/SxIcon';
import { useChatViewport } from '../../components/useChatViewport';
import { useMobileBarTitle } from '../../lib/mobileBar';
import {
  DealPanel,
  DealThumb,
  MobileDealStageCard,
  MobileDealsInbox,
  dealPriceLabel,
} from './MobileDeals';

interface DealTimelineStepSpec {
  readonly key: string;
  readonly label: string;
  readonly matches: readonly DealStage[];
}

const DEAL_TIMELINE_STEPS: readonly DealTimelineStepSpec[] = [
  { key: 'INQUIRY', label: '1. Inquiry', matches: ['ENQUIRY'] },
  { key: 'NEGOTIATING', label: '2. Negotiating', matches: ['NEGOTIATING'] },
  { key: 'VISIT_SCHEDULED', label: '3. Visit Scheduled', matches: ['VISIT_SCHEDULED'] },
  { key: 'AGREED', label: '4. Agreed', matches: ['AGREED'] },
  { key: 'COMPLETED', label: '5. Completed', matches: ['COMPLETED'] },
];

const REVIEW_TAG_OPTIONS: ReadonlyArray<{
  readonly tag: DealReviewTag;
  readonly label: string;
}> = [
  { tag: 'PUNCTUAL', label: '⏰ Punctual' },
  { tag: 'FAIR_PRICE', label: '🤝 Fair Price' },
  { tag: 'ITEM_AS_DESCRIBED', label: '✅ Item as Described' },
  { tag: 'RESPONSIVE', label: '💬 Responsive' },
  { tag: 'POLITE', label: '🙏 Polite' },
];

const BUYER_QUICK_REPLIES: readonly string[] = [
  'Is this still available?',
  "What's your best price?",
  'Can I visit today?',
  'Share more photos',
];

const SELLER_QUICK_REPLIES: readonly string[] = [
  'Yes, available!',
  'Open to reasonable offers',
  'Available for visit today',
  'Sharing details',
];

const REPORT_REASON_OPTIONS: ReadonlyArray<{
  readonly value: ReportReason;
  readonly label: string;
}> = [
  { value: 'SCAM', label: 'Scam or advance payment fraud' },
  { value: 'OFFENSIVE', label: 'Harassment or abusive language' },
  { value: 'MISLEADING', label: 'Misleading / fake details' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited item' },
  { value: 'ALREADY_SOLD', label: 'Item already sold / ghosting' },
  { value: 'OTHER', label: 'Other safety concern' },
];

const OFFER_STATUS_KEYS: Readonly<Record<string, string>> = {
  PENDING: 'offerStatusPending',
  ACCEPTED: 'offerStatusAccepted',
  DECLINED: 'offerStatusRejected',
  REJECTED: 'offerStatusRejected',
  COUNTERED: 'offerStatusCountered',
  WITHDRAWN: 'offerStatusWithdrawn',
  EXPIRED: 'offerStatusExpired',
};

const VISIT_STATUS_KEYS: Readonly<Record<string, string>> = {
  PROPOSED: 'dealsVisitProposed',
  RESCHEDULED: 'dealsVisitRescheduled',
  CONFIRMED: 'dealsVisitConfirmed',
  COMPLETED: 'dealsVisitCompleted',
  CANCELLED: 'dealsCancelled',
  NO_SHOW: 'dealsVisitNoShow',
};

/** Ordinary system notes are neutral; only payment and scam warnings are alarming. */
function isScamSystemMessage(msg: MessageDto): boolean {
  if (Array.isArray(msg.riskWarnings) && msg.riskWarnings.length > 0) return true;
  return /scam|advance|upi|\bqr\b|otp|warning|മുൻകൂർ/i.test(msg.body ?? '');
}

function formatStageLabel(stage: DealStage): string {
  switch (stage) {
    case 'ENQUIRY':
      return 'INQUIRY';
    case 'NEGOTIATING':
      return 'NEGOTIATING';
    case 'VISIT_SCHEDULED':
      return 'VISIT SCHEDULED';
    case 'AGREED':
      return 'AGREED';
    case 'COMPLETED':
      return 'COMPLETED';
    case 'CANCELLED':
      return 'CANCELLED';
  }
}

function getStageBadgeColors(stage: DealStage): {
  readonly bg: string;
  readonly fg: string;
  readonly border: string;
} {
  switch (stage) {
    case 'ENQUIRY':
      return {
        bg: 'rgba(59, 130, 246, 0.14)',
        fg: '#2563EB',
        border: 'rgba(59, 130, 246, 0.45)',
      };
    case 'NEGOTIATING':
      return {
        bg: 'var(--sx-brand-soft)',
        fg: 'var(--sx-brand)',
        border: 'var(--sx-brand-border)',
      };
    case 'VISIT_SCHEDULED':
      return {
        bg: 'rgba(217, 119, 6, 0.15)',
        fg: 'var(--sx-warning)',
        border: 'rgba(217, 119, 6, 0.45)',
      };
    case 'AGREED':
      return {
        bg: 'rgba(5, 150, 105, 0.15)',
        fg: 'var(--sx-success)',
        border: 'rgba(5, 150, 105, 0.45)',
      };
    case 'COMPLETED':
      return {
        bg: 'rgba(22, 163, 74, 0.18)',
        fg: 'var(--sx-success)',
        border: 'rgba(22, 163, 74, 0.5)',
      };
    case 'CANCELLED':
      return {
        bg: 'var(--sx-danger-soft)',
        fg: 'var(--sx-danger)',
        border: 'rgba(220, 38, 38, 0.45)',
      };
  }
}

function resolveTimelineIndex(stage: DealStage): number {
  const idx = DEAL_TIMELINE_STEPS.findIndex((s) => s.matches.includes(stage));
  return idx >= 0 ? idx : 0;
}

function defaultFutureDatetimeLocal(minutesAhead = 120): string {
  const dt = new Date(Date.now() + minutesAhead * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function formatIcsUtc(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function downloadVisitIcsFile(visit: VisitDto, conv: ConversationDetailDto): void {
  const start = new Date(visit.scheduledAt);
  const end = new Date(start.getTime() + 45 * 60 * 1000);
  const spotLabel = visit.safeMeetSpot
    ? `${visit.safeMeetSpot.name}, ${visit.safeMeetSpot.address}`
    : visit.customLocation?.label ?? 'Public SafeMeetSpot';

  const descriptionLines = [
    `Sell-Ox Verified Inspection Visit`,
    `Listing: ${conv.listing.title} (${conv.listing.price.formatted || formatInr(conv.listing.price.amountInr)})`,
    `Counterpart: ${conv.counterpart.displayName}`,
    `Meetup Spot: ${spotLabel}`,
    visit.notes ? `Notes: ${visit.notes}` : '',
    `Safety Reminder: Inspect in person at a public SafeMeetSpot. Never pay advance UPI transfers or scan QR codes to receive money.`,
  ].filter(Boolean);

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Sell-Ox//Deals & SafeMeet//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:sellox-visit-${visit.id}@sellox.in`,
    `DTSTAMP:${formatIcsUtc(new Date())}`,
    `DTSTART:${formatIcsUtc(start)}`,
    `DTEND:${formatIcsUtc(end)}`,
    `SUMMARY:${escapeIcsText(`Sell-Ox Visit: ${conv.listing.title}`)}`,
    `LOCATION:${escapeIcsText(spotLabel)}`,
    `DESCRIPTION:${escapeIcsText(descriptionLines.join('\n'))}`,
    'STATUS:CONFIRMED',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `sellox-visit-${visit.id.slice(0, 8)}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function buildSafetyTripSummary(visit: VisitDto, conv: ConversationDetailDto): string {
  const spotLabel = visit.safeMeetSpot
    ? `${visit.safeMeetSpot.name} (${visit.safeMeetSpot.address})`
    : visit.customLocation?.label ?? 'Public Meetup Spot';
  const when = new Date(visit.scheduledAt).toLocaleString();
  const priceText = conv.listing.price.formatted || formatInr(conv.listing.price.amountInr);
  return [
    `🛡️ Sell-Ox Safety Trip Summary`,
    `Item: ${conv.listing.title} (${priceText})`,
    `Meeting With: ${conv.counterpart.displayName}`,
    `When: ${when}`,
    `Location: ${spotLabel}`,
    visit.status === 'CONFIRMED' && visit.exactLocationRevealed && visit.revealedPoint
      ? `Coordinates: ${visit.revealedPoint.lat.toFixed(5)}, ${visit.revealedPoint.lng.toFixed(5)}`
      : '',
    `Shared via Sell-Ox SafeMeet`,
  ]
    .filter(Boolean)
    .join('\n');
}

function extractMessageImageUrls(msg: MessageDto): {
  readonly thumb: string | null;
  readonly full: string | null;
} {
  const media = msg.media as
    | {
        readonly variants?: {
          readonly thumb320?: string | null;
          readonly card720?: string | null;
          readonly full1440?: string | null;
        };
        readonly urlThumb?: string | null;
        readonly urlCard?: string | null;
        readonly urlFull?: string | null;
        readonly url?: string | null;
      }
    | null
    | undefined;
  if (!media) return { thumb: null, full: null };
  const thumb =
    media.variants?.card720 ??
    media.variants?.thumb320 ??
    media.variants?.full1440 ??
    media.urlCard ??
    media.urlThumb ??
    media.urlFull ??
    media.url ??
    null;
  const full =
    media.variants?.full1440 ??
    media.variants?.card720 ??
    media.urlFull ??
    media.urlCard ??
    media.url ??
    thumb;
  return { thumb, full };
}

type ActiveSubPanel = 'CHAT' | 'OFFERS' | 'VISITS' | 'REVIEW';
type SocketConnState = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
type InboxArchiveTab = 'OPEN' | 'ARCHIVED';

interface AiSuggestedSafeSpot {
  readonly id: string;
  readonly name: string;
  readonly category: string;
  readonly detail: string;
}

function buildFallbackAiSafeSpots(
  localityLabel: string | null,
  coords: { readonly lat: number; readonly lng: number },
): readonly AiSuggestedSafeSpot[] {
  const area = localityLabel?.trim() || `${coords.lat.toFixed(3)}, ${coords.lng.toFixed(3)}`;
  return [
    {
      id: `ai-police-${area}`,
      name: `Police Aid Post / Traffic Booth — ${area}`,
      category: 'Police Aid Post',
      detail: 'High-visibility public police booth with CCTV coverage',
    },
    {
      id: `ai-transit-${area}`,
      name: `Metro / Bus Transit Hub — ${area}`,
      category: 'Metro / Bus Hub',
      detail: 'Busy commuter entrance with security guards & cameras',
    },
    {
      id: `ai-mall-${area}`,
      name: `Main Shopping Mall / Civic Plaza — ${area}`,
      category: 'Shopping Mall',
      detail: 'Well-lit public lobby suitable for device & item inspection',
    },
    {
      id: `ai-fuel-${area}`,
      name: `24×7 Highway Fuel Station Forecourt — ${area}`,
      category: 'Fuel Station',
      detail: 'Open forecourt with CCTV — ideal for vehicle test drives',
    },
  ];
}

function parseAiSafeSpotLines(
  rawText: string,
  localityLabel: string | null,
  coords: { readonly lat: number; readonly lng: number },
): readonly AiSuggestedSafeSpot[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.replace(/^[\s\-*•\d.)]+/, '').trim())
    .filter((l) => l.length >= 6 && l.length <= 160);

  const parsed: AiSuggestedSafeSpot[] = [];
  for (let i = 0; i < lines.length && parsed.length < 4; i += 1) {
    const line = lines[i];
    if (!line) continue;
    const lower = line.toLowerCase();
    const category = lower.includes('police')
      ? 'Police Aid Post'
      : lower.includes('metro') || lower.includes('station') || lower.includes('bus')
        ? 'Metro / Bus Hub'
        : lower.includes('mall') || lower.includes('plaza') || lower.includes('center')
          ? 'Shopping Mall'
          : lower.includes('fuel') || lower.includes('petrol') || lower.includes('pump')
            ? 'Fuel Station'
            : 'Public Landmark';
    const [head, ...rest] = line.split(/\s[—–-]\s|:\s/);
    const name = (head ?? line).replace(/\*\*/g, '').trim();
    const detail =
      rest.join(' — ').replace(/\*\*/g, '').trim() ||
      'AI-suggested public meetup landmark near listing area';
    if (name.length >= 4) {
      parsed.push({
        id: `ai-spot-${i}-${name.slice(0, 20)}`,
        name,
        category,
        detail,
      });
    }
  }
  return parsed.length > 0 ? parsed : buildFallbackAiSafeSpots(localityLabel, coords);
}

function DealsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const t = useT();
  const activeConversationParam = searchParams?.get('c') ?? null;

  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [sessionChecked, setSessionChecked] = useState<boolean>(false);

  // Phone layout (<= 900px, the breakpoint of the mobile bar and bottom navigation)
  const [isMobileView, setIsMobileView] = useState<boolean>(false);

  // Left pane: Inbox list & filters
  const [roleTab, setRoleTab] = useState<ConversationRoleFilter>('all');
  const [archiveTab, setArchiveTab] = useState<InboxArchiveTab>('OPEN');
  const [localArchivedIds, setLocalArchivedIds] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const [conversations, setConversations] = useState<readonly ConversationDetailDto[]>([]);
  const [inboxLoading, setInboxLoading] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string | null>(activeConversationParam);

  // Real-time Socket.IO state
  const socketRef = useRef<Socket | null>(null);
  const joinedRoomRef = useRef<string | null>(null);
  const [socketState, setSocketState] = useState<SocketConnState>('disconnected');
  const [counterpartTyping, setCounterpartTyping] = useState<boolean>(false);
  const counterpartTypingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastTypingEmitMsRef = useRef<number>(0);
  const localTypingStopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [counterpartLastReadAt, setCounterpartLastReadAt] = useState<string | null>(null);
  const [counterpartLastReadMsgId, setCounterpartLastReadMsgId] = useState<string | null>(
    null,
  );

  // Right pane: Active conversation workspace
  const [activeConversation, setActiveConversation] =
    useState<ConversationDetailDto | null>(null);
  const [messages, setMessages] = useState<readonly MessageDto[]>([]);
  const [offers, setOffers] = useState<readonly OfferSummaryDto[]>([]);
  const [visits, setVisits] = useState<readonly VisitDto[]>([]);
  const [safeMeetSpots, setSafeMeetSpots] = useState<readonly SafeMeetSpotDto[]>([]);
  const [listingCoords, setListingCoords] = useState<{ lat: number; lng: number }>({
    lat: 8.5241,
    lng: 76.9366,
  });
  const [hasListingPublicPoint, setHasListingPublicPoint] = useState<boolean>(false);
  const [listingLocalityLabel, setListingLocalityLabel] = useState<string | null>(null);
  const [aiSuggestedSpots, setAiSuggestedSpots] = useState<readonly AiSuggestedSafeSpot[]>(
    [],
  );
  const [aiSpotsLoading, setAiSpotsLoading] = useState<boolean>(false);
  const [aiSpotsNotice, setAiSpotsNotice] = useState<string | null>(null);

  // Masked Call Bridge & Chat Only state
  const [chatOnlyMode, setChatOnlyMode] = useState<boolean>(false);
  const [maskedCallBusy, setMaskedCallBusy] = useState<boolean>(false);
  const [maskedCallResult, setMaskedCallResult] = useState<MaskedCallResponse | null>(null);
  const [maskedCallNotice, setMaskedCallNotice] = useState<string | null>(null);

  const [activePanel, setActivePanel] = useState<ActiveSubPanel>('CHAT');
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Message composer & photo upload
  const [messageDraft, setMessageDraft] = useState<string>('');
  const [sendingMessage, setSendingMessage] = useState<boolean>(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<boolean>(false);
  const [lightboxImageUrl, setLightboxImageUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);
  const lastMarkedReadIdRef = useRef<string | null>(null);

  // Chat header overflow controls & Report / Block modal state
  const [stageCardOpen, setStageCardOpen] = useState<boolean>(false);
  const [controlsMenuOpen, setControlsMenuOpen] = useState<boolean>(false);
  const [controlsBusy, setControlsBusy] = useState<boolean>(false);
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<ReportReason>('SCAM');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [blockConfirmOpen, setBlockConfirmOpen] = useState<boolean>(false);

  // Structured Offer form & inline counter-offer state
  const [offerAmountInput, setOfferAmountInput] = useState<string>('');
  const [offerNoteInput, setOfferNoteInput] = useState<string>('');
  const [offerExchangeInput, setOfferExchangeInput] = useState<string>('');
  const [counteringOfferId, setCounteringOfferId] = useState<string | null>(null);
  const [counterAmountInput, setCounterAmountInput] = useState<string>('');
  const [counterExchangeInput, setCounterExchangeInput] = useState<string>('');
  const [offerBusy, setOfferBusy] = useState<boolean>(false);

  // Visit scheduling form state
  const [visitScheduledLocal, setVisitScheduledLocal] = useState<string>(() =>
    defaultFutureDatetimeLocal(120),
  );
  const [visitLocationMode, setVisitLocationMode] = useState<'SAFE_SPOT' | 'CUSTOM'>(
    'SAFE_SPOT',
  );
  const [selectedSafeSpotId, setSelectedSafeSpotId] = useState<string>('');
  const [customVisitLabel, setCustomVisitLabel] = useState<string>('');
  const [visitNotesInput, setVisitNotesInput] = useState<string>('');
  const [revealExactOnConfirm, setRevealExactOnConfirm] = useState<boolean>(true);
  const [visitBusy, setVisitBusy] = useState<boolean>(false);

  // Post-Deal 1–5★ Review form state
  const [reviewRating, setReviewRating] = useState<ReviewRatingStars>(5);
  const [reviewTags, setReviewTags] = useState<readonly DealReviewTag[]>([
    'ITEM_AS_DESCRIBED',
    'PUNCTUAL',
  ]);
  const [reviewComment, setReviewComment] = useState<string>('');
  const [submittedReview, setSubmittedReview] = useState<DealReviewDto | null>(null);
  const [reviewBusy, setReviewBusy] = useState<boolean>(false);

  // Keep refs to latest selectedId & session for socket handlers
  const selectedIdRef = useRef<string | null>(selectedId);
  selectedIdRef.current = selectedId;
  const sessionRef = useRef<WebAuthSession | null>(session);
  sessionRef.current = session;

  useEffect(() => {
    setSession(readWebSession());
    setSessionChecked(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  // Track the mobile breakpoint
  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(max-width: 900px)');
    const update = () => setIsMobileView(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Close lightbox on Escape key
  useEffect(() => {
    if (!lightboxImageUrl) return;
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setLightboxImageUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxImageUrl]);

  // Sync URL ?c=<conversationId> into state. On phones the URL alone decides whether
  // a chat is open, so the bar's back arrow and the system back both reach the inbox.
  useEffect(() => {
    if (activeConversationParam && activeConversationParam !== selectedId) {
      setSelectedId(activeConversationParam);
    } else if (isMobileView && !activeConversationParam && selectedId) {
      setSelectedId(null);
      setActivePanel('CHAT');
      setControlsMenuOpen(false);
      setReportModalOpen(false);
      setBlockConfirmOpen(false);
      setMaskedCallResult(null);
      setMaskedCallNotice(null);
    }
  }, [activeConversationParam, selectedId, isMobileView]);

  useChatViewport();
  useMobileBarTitle(
    activeConversationParam && activeConversation?.id === activeConversationParam
      ? activeConversation.counterpart.displayName
      : null,
  );

  // The phone menu closes on any tap outside it
  useEffect(() => {
    if (!isMobileView || !controlsMenuOpen) return;
    const onPointerDown = (ev: PointerEvent) => {
      if (!(ev.target instanceof Element) || !ev.target.closest('.sx-chat-menu-wrap')) {
        setControlsMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [isMobileView, controlsMenuOpen]);

  const selectConversation = useCallback(
    (id: string | null) => {
      // On phones the selection follows the URL once it has changed.
      if (!isMobileView) setSelectedId(id);
      setErrorMessage(null);
      setActionNotice(null);
      setSubmittedReview(null);
      setCounteringOfferId(null);
      setCounterpartTyping(false);
      setControlsMenuOpen(false);
      setReportModalOpen(false);
      setBlockConfirmOpen(false);
      setMaskedCallResult(null);
      setMaskedCallNotice(null);
      setAiSuggestedSpots([]);
      setAiSpotsNotice(null);
      if (id && isMobileView) {
        setActivePanel('CHAT');
        setStageCardOpen(false);
        router.push(`/deals?c=${encodeURIComponent(id)}`);
      } else if (id) {
        router.replace(`/deals?c=${encodeURIComponent(id)}`, { scroll: false });
      } else {
        router.replace('/deals', { scroll: false });
      }
    },
    [router, isMobileView],
  );

  // Load conversations list
  const loadInbox = useCallback(
    async (silent = false) => {
      if (!session) return;
      if (!silent) setInboxLoading(true);
      try {
        const list = await apiFetch<ConversationDetailDto[]>('/v1/conversations', {
          query: {
            role: roleTab,
            status: archiveTab,
            limit: 30,
          },
        });
        setConversations(list);
        if (!selectedIdRef.current && list.length > 0 && !isMobileView) {
          const first = list[0];
          if (first) {
            setSelectedId(first.id);
          }
        }
      } catch (err) {
        if (!silent && err instanceof ConsumerApiError) {
          setErrorMessage(`Could not load inbox: ${err.message}`);
        }
      } finally {
        if (!silent) setInboxLoading(false);
      }
    },
    [session, roleTab, archiveTab, isMobileView],
  );

  useEffect(() => {
    void loadInbox(false);
  }, [loadInbox]);

  // Mark latest message read when viewing a conversation (REST + Socket fast-path)
  const markLatestMessageRead = useCallback(
    async (convId: string, msgs: readonly MessageDto[], viewerId: string) => {
      if (msgs.length === 0) return;
      const sorted = [...msgs].sort(
        (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
      );
      const newest = sorted[sorted.length - 1];
      if (!newest) return;
      if (lastMarkedReadIdRef.current === `${convId}:${newest.id}`) {
        return;
      }
      const hasIncoming = sorted.some((m) => m.senderId && m.senderId !== viewerId);
      if (!hasIncoming) return;

      lastMarkedReadIdRef.current = `${convId}:${newest.id}`;

      if (socketRef.current?.connected) {
        socketRef.current.emit(RT_CLIENT_EVENTS.READ_ACK, {
          conversationId: convId,
          lastReadMessageId: newest.id,
        });
      }

      try {
        await apiFetch<MarkConversationReadResponse>(
          `/v1/conversations/${convId}/read`,
          {
            method: 'POST',
            body: { lastReadMessageId: newest.id },
          },
        );
        setConversations((prev) =>
          prev.map((c) => (c.id === convId ? { ...c, unreadCount: 0 } : c)),
        );
      } catch {
        // Non-fatal read receipt error
      }
    },
    [],
  );

  // Load active conversation messages, offers, and visits
  const loadActiveWorkspace = useCallback(
    async (convId: string, silent = false) => {
      if (!session) return;
      if (!silent) setWorkspaceLoading(true);
      try {
        const [convDetail, msgList, offerList, visitList] = await Promise.all([
          apiFetch<ConversationDetailDto>(`/v1/conversations/${convId}`),
          apiFetch<MessageDto[]>(`/v1/conversations/${convId}/messages`, {
            query: { limit: 50 },
          }),
          apiFetch<OfferSummaryDto[]>(`/v1/conversations/${convId}/offers`),
          apiFetch<VisitDto[]>(`/v1/conversations/${convId}/visits`),
        ]);

        const chronological = [...msgList].sort(
          (a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt),
        );

        setActiveConversation(convDetail);
        setMessages(chronological);
        setOffers(offerList);
        setVisits(visitList);
        if (convDetail.counterpartLastReadAt) {
          setCounterpartLastReadAt(convDetail.counterpartLastReadAt);
        }

        if (convDetail.unreadCount > 0 || !silent) {
          void markLatestMessageRead(convId, chronological, session.user.id);
        }
      } catch (err) {
        if (!silent && err instanceof ConsumerApiError) {
          setErrorMessage(`Failed to load conversation: ${err.message} (${err.code})`);
        }
      } finally {
        if (!silent) setWorkspaceLoading(false);
      }
    },
    [session, markLatestMessageRead],
  );

  // Scroll chat stream smoothly when messages change
  useEffect(() => {
    if (activePanel !== 'CHAT') return;
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages.length, counterpartTyping, activePanel]);

  // ============================================================================
  // Real-Time Socket.IO `/rt` Gateway Lifecycle
  // ============================================================================
  const accessToken = session?.accessToken ?? null;
  const currentUserId = session?.user.id ?? null;

  useEffect(() => {
    if (!accessToken || !currentUserId) {
      socketRef.current?.disconnect();
      socketRef.current = null;
      joinedRoomRef.current = null;
      setSocketState('disconnected');
      return;
    }

    // If socket already exists for this user, rotate token via auth:refresh
    if (socketRef.current) {
      socketRef.current.auth = { token: accessToken };
      if (socketRef.current.connected) {
        socketRef.current.emit(RT_CLIENT_EVENTS.AUTH_REFRESH, {
          token: accessToken,
        });
      }
      return;
    }

    const baseUrl = resolveConsumerApiBaseUrl();
    const namespaceUrl = baseUrl ? `${baseUrl}${RT_NAMESPACE}` : RT_NAMESPACE;

    setSocketState('connecting');
    const socket = io(namespaceUrl, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1200,
      reconnectionDelayMax: 8000,
    });
    socketRef.current = socket;

    const joinActiveRoom = () => {
      const convId = selectedIdRef.current;
      if (!convId) return;
      socket.emit(RT_CLIENT_EVENTS.CONVERSATION_JOIN, { conversationId: convId });
      joinedRoomRef.current = convId;
    };

    socket.on('connect', () => {
      setSocketState('connected');
      joinActiveRoom();
    });

    socket.on('disconnect', () => {
      setSocketState('reconnecting');
      setCounterpartTyping(false);
    });

    socket.on('connect_error', () => {
      setSocketState('reconnecting');
    });

    socket.io.on('reconnect_attempt', () => {
      const latest = readWebSession();
      if (latest?.accessToken) {
        socket.auth = { token: latest.accessToken };
      }
      setSocketState('reconnecting');
    });

    socket.io.on('reconnect', () => {
      setSocketState('connected');
      joinActiveRoom();
      if (selectedIdRef.current) {
        void loadActiveWorkspace(selectedIdRef.current, true);
      }
      void loadInbox(true);
    });

    // Server -> Client: message:new
    socket.on(RT_SERVER_EVENTS.MESSAGE_NEW, (payload: RtMessageNewPayload) => {
      if (!payload?.message) return;
      const incoming = payload.message as unknown as MessageDto;
      if (payload.conversationId === selectedIdRef.current) {
        setMessages((prev) => {
          if (
            prev.some(
              (m) =>
                m.id === incoming.id ||
                (incoming.clientTempId && m.clientTempId === incoming.clientTempId),
            )
          ) {
            return prev;
          }
          return [...prev, incoming];
        });
        setCounterpartTyping(false);

        const viewer = sessionRef.current?.user.id;
        if (viewer && incoming.senderId && incoming.senderId !== viewer) {
          void markLatestMessageRead(payload.conversationId, [incoming], viewer);
        }
      }
      void loadInbox(true);
    });

    // Server -> Client: typing
    socket.on(RT_SERVER_EVENTS.TYPING, (payload: RtTypingPayload) => {
      if (
        payload.conversationId === selectedIdRef.current &&
        payload.userId !== sessionRef.current?.user.id
      ) {
        setCounterpartTyping(Boolean(payload.isTyping));
        if (counterpartTypingTimerRef.current) {
          clearTimeout(counterpartTypingTimerRef.current);
          counterpartTypingTimerRef.current = null;
        }
        if (payload.isTyping) {
          counterpartTypingTimerRef.current = setTimeout(() => {
            setCounterpartTyping(false);
          }, 6000);
        }
      }
    });

    // Server -> Client: message:read
    socket.on(RT_SERVER_EVENTS.MESSAGE_READ, (payload: RtMessageReadPayload) => {
      if (
        payload.conversationId === selectedIdRef.current &&
        payload.userId !== sessionRef.current?.user.id
      ) {
        setCounterpartLastReadMsgId(payload.lastReadMessageId);
        setCounterpartLastReadAt(payload.readAt ?? new Date().toISOString());
      }
    });

    // Server -> Client: offer:updated / visit:updated / conversation:updated / listing:status_changed
    socket.on(RT_SERVER_EVENTS.OFFER_UPDATED, (payload: RtOfferUpdatedPayload) => {
      if (payload.conversationId === selectedIdRef.current) {
        void loadActiveWorkspace(payload.conversationId, true);
      }
      void loadInbox(true);
    });

    socket.on(RT_SERVER_EVENTS.VISIT_UPDATED, (payload: RtVisitUpdatedPayload) => {
      if (payload.conversationId === selectedIdRef.current) {
        void loadActiveWorkspace(payload.conversationId, true);
      }
      void loadInbox(true);
    });

    socket.on(
      RT_SERVER_EVENTS.CONVERSATION_UPDATED,
      (payload: RtConversationUpdatedPayload) => {
        if (payload.conversation?.id === selectedIdRef.current) {
          void loadActiveWorkspace(payload.conversation.id, true);
        }
        void loadInbox(true);
      },
    );

    socket.on(RT_SERVER_EVENTS.LISTING_STATUS_CHANGED, () => {
      if (selectedIdRef.current) {
        void loadActiveWorkspace(selectedIdRef.current, true);
      }
      void loadInbox(true);
    });

    // Presence heartbeat every 45s while connected
    const presenceInterval = window.setInterval(() => {
      if (socket.connected) {
        socket.emit(RT_CLIENT_EVENTS.PRESENCE_PING, {
          clientTimestampIso: new Date().toISOString(),
        });
      }
    }, 45_000);

    return () => {
      window.clearInterval(presenceInterval);
      if (counterpartTypingTimerRef.current) {
        clearTimeout(counterpartTypingTimerRef.current);
      }
      socket.disconnect();
      socketRef.current = null;
      joinedRoomRef.current = null;
    };
  }, [currentUserId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Handle token rotation on existing socket
  useEffect(() => {
    if (!accessToken || !socketRef.current) return;
    socketRef.current.auth = { token: accessToken };
    if (socketRef.current.connected) {
      socketRef.current.emit(RT_CLIENT_EVENTS.AUTH_REFRESH, { token: accessToken });
    }
  }, [accessToken]);

  // Join/Leave conversation room whenever selectedId changes
  useEffect(() => {
    const socket = socketRef.current;
    const prevRoom = joinedRoomRef.current;
    if (prevRoom && prevRoom !== selectedId && socket?.connected) {
      socket.emit(RT_CLIENT_EVENTS.CONVERSATION_LEAVE, { conversationId: prevRoom });
      joinedRoomRef.current = null;
    }
    if (selectedId && socket?.connected) {
      socket.emit(RT_CLIENT_EVENTS.CONVERSATION_JOIN, { conversationId: selectedId });
      joinedRoomRef.current = selectedId;
    }
    setCounterpartTyping(false);
    setCounterpartLastReadMsgId(null);
    setCounterpartLastReadAt(null);
  }, [selectedId]);

  // Load workspace on selection + gentle 20s fallback poll ONLY when socket is disconnected
  useEffect(() => {
    if (!session || !selectedId) {
      setActiveConversation(null);
      setMessages([]);
      setOffers([]);
      setVisits([]);
      return;
    }

    void loadActiveWorkspace(selectedId, false);
  }, [session, selectedId, loadActiveWorkspace]);

  useEffect(() => {
    if (!session || socketState === 'connected') {
      return;
    }
    const interval = window.setInterval(() => {
      if (selectedIdRef.current) {
        void loadActiveWorkspace(selectedIdRef.current, true);
      }
      void loadInbox(true);
    }, 20_000);
    return () => window.clearInterval(interval);
  }, [session, socketState, loadActiveWorkspace, loadInbox]);

  const handleSuggestAiSafeSpots = useCallback(
    async (
      coordsOverride?: { readonly lat: number; readonly lng: number },
      localityOverride?: string | null,
      listingIdOverride?: string | null,
    ) => {
      const targetCoords = coordsOverride ?? listingCoords;
      const targetLocality =
        localityOverride !== undefined ? localityOverride : listingLocalityLabel;
      const targetListingId =
        listingIdOverride !== undefined
          ? listingIdOverride
          : (activeConversation?.listing.id ?? null);

      setAiSpotsLoading(true);
      setAiSpotsNotice(null);

      try {
        const latestSession = readWebSession();
        const baseUrl = resolveConsumerApiBaseUrl();
        const url = baseUrl ? `${baseUrl}/v1/ai/chat` : '/v1/ai/chat';
        const areaText = targetLocality
          ? `${targetLocality} (${targetCoords.lat.toFixed(4)}, ${targetCoords.lng.toFixed(4)})`
          : `${targetCoords.lat.toFixed(4)}, ${targetCoords.lng.toFixed(4)}`;

        if (readByoAiConfig()) {
          const answer = await generateByoAiText(buildSafeSpotsPrompt(areaText));
          const spots = parseAiSafeSpotLines(answer, targetLocality, targetCoords);
          // The parser returns the fallback list when it finds no usable line.
          if (!spots[0]?.id.startsWith('ai-spot-')) throw new Error('No usable AI answer');
          setAiSuggestedSpots(spots);
          setAiSpotsNotice(
            'AI suggested nearby public landmarks — tap any spot to select it.',
          );
          return;
        }

        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
          Accept: 'text/event-stream',
        };
        if (latestSession?.accessToken) {
          headers.Authorization = `Bearer ${latestSession.accessToken}`;
        }

        const resp = await fetch(url, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            message: `Suggest 4 safe public meetup landmarks (Police Aid Post, Metro/Bus Hub, Mall, Fuel Station) near ${areaText} for an in-person marketplace handover. Reply with 4 concise bullet lines.`,
            history: [],
            locale: 'en',
            point: { lat: targetCoords.lat, lng: targetCoords.lng },
            ...(targetListingId ? { listingId: targetListingId } : {}),
          }),
        });

        if (!resp.ok) {
          throw new Error(`AI chat returned ${resp.status}`);
        }

        const rawBody = await resp.text();
        let assembled = '';
        for (const block of rawBody.split(/\r?\n\r?\n/)) {
          const dataLine = block
            .split(/\r?\n/)
            .find((line) => line.startsWith('data:'));
          if (!dataLine) continue;
          try {
            const parsed = JSON.parse(dataLine.slice(5).trim()) as {
              readonly delta?: string;
            };
            if (typeof parsed.delta === 'string') {
              assembled += parsed.delta;
            }
          } catch {
            // Ignore non-JSON SSE control frames
          }
        }

        const spots = parseAiSafeSpotLines(assembled, targetLocality, targetCoords);
        setAiSuggestedSpots(spots);
        setAiSpotsNotice(
          assembled.trim().length > 0
            ? 'AI suggested nearby public landmarks — tap any spot to select it.'
            : 'Showing recommended public meetup categories near the listing area.',
        );
      } catch {
        setAiSuggestedSpots(buildFallbackAiSafeSpots(targetLocality, targetCoords));
        setAiSpotsNotice(
          'Showing recommended public meetup categories near the seller’s listing area.',
        );
      } finally {
        setAiSpotsLoading(false);
      }
    },
    [listingCoords, listingLocalityLabel, activeConversation?.listing.id],
  );

  const handleInitiateMaskedCall = useCallback(async () => {
    if (!activeConversation) return;
    if (chatOnlyMode) {
      setMaskedCallNotice(
        'Chat Only is enabled for this conversation. Turn off Chat Only to place a masked call.',
      );
      return;
    }

    setMaskedCallBusy(true);
    setMaskedCallNotice(null);
    setErrorMessage(null);
    try {
      const res = await apiFetch<MaskedCallResponse>(
        `/v1/conversations/${activeConversation.id}/call`,
        {
          method: 'POST',
          idempotencyKey: generateIdempotencyKey(),
        },
      );
      setMaskedCallResult(res);
      setMaskedCallNotice(
        `Masked relay ready (${res.status}): dial ${res.maskedNumber} — your real number stays private.`,
      );
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setMaskedCallNotice(
          `Masked call unavailable right now: ${err.message} (${err.code}). You can continue safely in chat.`,
        );
      } else {
        setMaskedCallNotice(
          'Masked call bridge is currently disabled in this environment. Continue safely via in-app chat.',
        );
      }
    } finally {
      setMaskedCallBusy(false);
    }
  }, [activeConversation, chatOnlyMode]);

  // Load nearby SafeMeetSpots around the listing's publicPoint when conversation changes
  const activeListingId = activeConversation?.listing.id ?? null;
  useEffect(() => {
    if (!activeListingId) return;
    let cancelled = false;

    const loadSpots = async () => {
      let lat = 8.5241;
      let lng = 76.9366;
      let hasPoint = false;
      let localityLabel: string | null = null;
      try {
        const listingDetail = await apiFetch<ListingDetailDto>(
          `/v1/listings/${activeListingId}`,
        );
        if (listingDetail?.publicPoint) {
          lat = listingDetail.publicPoint.lat;
          lng = listingDetail.publicPoint.lng;
          hasPoint = true;
        }
        const parts = [listingDetail?.localityName, listingDetail?.district].filter(
          (p): p is string => typeof p === 'string' && p.trim().length > 0,
        );
        localityLabel = parts.length > 0 ? parts.join(', ') : null;
      } catch {
        // Fallback to Thiruvananthapuram default center
      }
      if (cancelled) return;
      setListingCoords({ lat, lng });
      setHasListingPublicPoint(hasPoint);
      setListingLocalityLabel(localityLabel);

      try {
        const res = await apiFetch<SafeMeetSpotsResponse>('/v1/safe-meet-spots', {
          query: { lat, lng, radiusKm: 15, limit: 15 },
        });
        if (cancelled) return;
        const spots = res.items ?? [];
        setSafeMeetSpots(spots);
        if (spots.length > 0) {
          setSelectedSafeSpotId((prev) =>
            prev && spots.some((s) => s.id === prev) ? prev : (spots[0]?.id ?? ''),
          );
          setVisitLocationMode('SAFE_SPOT');
        } else {
          setVisitLocationMode('CUSTOM');
          void handleSuggestAiSafeSpots({ lat, lng }, localityLabel, activeListingId);
        }
      } catch {
        if (!cancelled) {
          setSafeMeetSpots([]);
          setVisitLocationMode('CUSTOM');
          void handleSuggestAiSafeSpots({ lat, lng }, localityLabel, activeListingId);
        }
      }
    };

    void loadSpots();
    return () => {
      cancelled = true;
    };
  }, [activeListingId]); // eslint-disable-line react-hooks/exhaustive-deps

  const emitTypingIndicator = useCallback((isTyping: boolean) => {
    const convId = selectedIdRef.current;
    const socket = socketRef.current;
    if (!convId || !socket?.connected) return;

    if (isTyping) {
      const now = Date.now();
      if (now - lastTypingEmitMsRef.current >= 1800) {
        lastTypingEmitMsRef.current = now;
        socket.emit(RT_CLIENT_EVENTS.TYPING, { conversationId: convId, isTyping: true });
      }
      if (localTypingStopTimerRef.current) {
        clearTimeout(localTypingStopTimerRef.current);
      }
      localTypingStopTimerRef.current = setTimeout(() => {
        if (socketRef.current?.connected && selectedIdRef.current === convId) {
          socketRef.current.emit(RT_CLIENT_EVENTS.TYPING, {
            conversationId: convId,
            isTyping: false,
          });
        }
      }, 3000);
    } else {
      if (localTypingStopTimerRef.current) {
        clearTimeout(localTypingStopTimerRef.current);
        localTypingStopTimerRef.current = null;
      }
      socket.emit(RT_CLIENT_EVENTS.TYPING, { conversationId: convId, isTyping: false });
    }
  }, []);

  const sendTextMessage = useCallback(
    async (rawText: string) => {
      const convId = selectedIdRef.current;
      const bodyText = rawText.trim();
      if (!convId || !bodyText) return;

      setSendingMessage(true);
      setErrorMessage(null);
      emitTypingIndicator(false);

      const clientTempId = `web-${Date.now()}`;
      try {
        const sent = await apiFetch<MessageDto>(`/v1/conversations/${convId}/messages`, {
          method: 'POST',
          body: {
            type: 'TEXT',
            body: bodyText,
            clientTempId,
          },
        });
        setMessageDraft('');
        setMessages((prev) =>
          prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
        );
        void loadInbox(true);
      } catch (err) {
        if (err instanceof ConsumerApiError) {
          setErrorMessage(`Could not send message: ${err.message} (${err.code})`);
        } else {
          setErrorMessage('Failed to send message.');
        }
      } finally {
        setSendingMessage(false);
      }
    },
    [emitTypingIndicator, loadInbox],
  );

  const handleSendMessage = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await sendTextMessage(messageDraft);
  };

  // Chat Photo Attachment Upload -> Send IMAGE message
  const handlePhotoFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedId) return;

    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose an image file (JPG, PNG, WebP, or HEIC).');
      return;
    }
    if (file.size > 15 * 1024 * 1024) {
      setErrorMessage('Photo must be 15 MB or smaller.');
      return;
    }

    setUploadingPhoto(true);
    setErrorMessage(null);
    setActionNotice(null);

    try {
      const presigned = await apiFetch<PresignUploadResponse>('/v1/media/upload-url', {
        method: 'POST',
        body: {
          purpose: 'CHAT',
          type: 'IMAGE',
          mimeType: file.type || 'image/jpeg',
          sizeBytes: file.size,
        },
      });

      const putHeaders: Record<string, string> = {
        ...(presigned.requiredHeaders ?? {}),
      };
      if (!putHeaders['Content-Type'] && !putHeaders['content-type']) {
        putHeaders['Content-Type'] = file.type || 'image/jpeg';
      }
      const putRes = await fetch(presigned.uploadUrl, {
        method: presigned.method ?? 'PUT',
        headers: putHeaders,
        body: file,
      });
      if (!putRes.ok) {
        throw new Error(`Photo upload failed (HTTP ${putRes.status})`);
      }

      const etagHeader = putRes.headers.get('etag') ?? undefined;
      const completed = await apiFetch<CompleteUploadResponse>(
        `/v1/media/${presigned.mediaId}/complete`,
        {
          method: 'POST',
          body: etagHeader ? { etag: etagHeader } : {},
        },
      );

      const sent = await apiFetch<MessageDto>(`/v1/conversations/${selectedId}/messages`, {
        method: 'POST',
        body: {
          type: 'IMAGE',
          mediaId: completed.id,
          ...(messageDraft.trim() ? { body: messageDraft.trim() } : {}),
          clientTempId: `web-img-${Date.now()}`,
        },
      });
      setMessageDraft('');
      setMessages((prev) =>
        prev.some((m) => m.id === sent.id) ? prev : [...prev, sent],
      );
      setActionNotice('Photo sent in chat.');
      void loadInbox(true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Photo send failed: ${err.message} (${err.code})`);
      } else if (err instanceof Error) {
        setErrorMessage(`Photo send failed: ${err.message}`);
      } else {
        setErrorMessage('Could not upload photo.');
      }
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleCreateOffer = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedId) return;
    const amountInr = Math.trunc(Number(offerAmountInput));
    if (!Number.isInteger(amountInr) || amountInr <= 0) {
      setErrorMessage('Enter a valid positive whole-rupee offer amount.');
      return;
    }

    setOfferBusy(true);
    setErrorMessage(null);
    setActionNotice(null);

    try {
      await apiFetch<OfferActionResponse>(`/v1/conversations/${selectedId}/offers`, {
        method: 'POST',
        body: {
          amountInr,
          ...(offerNoteInput.trim() ? { note: offerNoteInput.trim() } : {}),
          ...(offerExchangeInput.trim()
            ? { exchangeText: offerExchangeInput.trim() }
            : {}),
        },
      });
      setOfferAmountInput('');
      setOfferNoteInput('');
      setOfferExchangeInput('');
      setActionNotice(`Sent structured offer of ${formatInr(amountInr)}.`);
      if (isMobileView) setActivePanel('CHAT');
      await loadActiveWorkspace(selectedId, true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Offer error: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Unable to send offer.');
      }
    } finally {
      setOfferBusy(false);
    }
  };

  const handleOfferDecision = async (
    offerId: string,
    action: 'accept' | 'decline' | 'withdraw' | 'counter',
  ) => {
    if (!selectedId) return;
    setOfferBusy(true);
    setErrorMessage(null);
    setActionNotice(null);

    try {
      if (action === 'counter') {
        const counterInr = Math.trunc(Number(counterAmountInput));
        if (!Number.isInteger(counterInr) || counterInr <= 0) {
          setErrorMessage('Enter a valid positive whole-rupee counter-offer amount.');
          setOfferBusy(false);
          return;
        }
        await apiFetch<OfferActionResponse>(`/v1/offers/${offerId}/counter`, {
          method: 'POST',
          body: {
            amountInr: counterInr,
            ...(counterExchangeInput.trim()
              ? { exchangeText: counterExchangeInput.trim() }
              : {}),
          },
        });
        setCounteringOfferId(null);
        setCounterAmountInput('');
        setCounterExchangeInput('');
        setActionNotice(`Sent counter-offer of ${formatInr(counterInr)}.`);
      } else {
        await apiFetch<OfferActionResponse>(`/v1/offers/${offerId}/${action}`, {
          method: 'POST',
          body: {},
        });
        setActionNotice(`Offer ${action}ed.`);
      }
      await loadActiveWorkspace(selectedId, true);
      void loadInbox(true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Offer ${action} failed: ${err.message} (${err.code})`);
      } else {
        setErrorMessage(`Unable to ${action} offer.`);
      }
    } finally {
      setOfferBusy(false);
    }
  };

  const handleProposeVisit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedId) return;

    const scheduledMs = Date.parse(visitScheduledLocal);
    if (!Number.isFinite(scheduledMs)) {
      setErrorMessage('Choose a valid visit date and time.');
      return;
    }
    if (scheduledMs < Date.now() + 15 * 60 * 1000) {
      setErrorMessage('Visit must be scheduled at least 15 minutes in the future.');
      return;
    }

    const useSafeSpot =
      visitLocationMode === 'SAFE_SPOT' && selectedSafeSpotId.trim().length > 0;
    if (!useSafeSpot && customVisitLabel.trim().length < 2) {
      setErrorMessage('Select a SafeMeetSpot or enter a custom meetup landmark.');
      return;
    }

    setVisitBusy(true);
    setErrorMessage(null);
    setActionNotice(null);

    try {
      await apiFetch<VisitDto>(`/v1/conversations/${selectedId}/visits`, {
        method: 'POST',
        body: {
          scheduledAt: new Date(scheduledMs).toISOString(),
          ...(useSafeSpot
            ? { safeMeetSpotId: selectedSafeSpotId }
            : {
                customLocation: {
                  label: customVisitLabel.trim(),
                  point: listingCoords,
                },
              }),
          ...(visitNotesInput.trim() ? { notes: visitNotesInput.trim() } : {}),
        },
      });
      setVisitNotesInput('');
      setCustomVisitLabel('');
      setActionNotice(
        'Inspection visit proposed! Exact listing location remains private until confirmed.',
      );
      if (isMobileView) setActivePanel('CHAT');
      await loadActiveWorkspace(selectedId, true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Propose visit failed: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Unable to propose visit.');
      }
    } finally {
      setVisitBusy(false);
    }
  };

  const handleVisitAction = async (
    visitId: string,
    action: 'confirm' | 'cancel' | 'complete',
  ) => {
    if (!selectedId) return;
    setVisitBusy(true);
    setErrorMessage(null);
    setActionNotice(null);

    try {
      const body =
        action === 'confirm'
          ? { revealExactLocation: revealExactOnConfirm }
          : action === 'complete'
            ? { outcome: 'COMPLETED' as const }
            : {};

      await apiFetch<VisitDto>(`/v1/visits/${visitId}/${action}`, {
        method: 'POST',
        body,
      });
      setActionNotice(
        action === 'confirm'
          ? 'Visit CONFIRMED! You can now export the .ics invite or share your Safety Trip summary.'
          : action === 'complete'
            ? 'Visit marked COMPLETED! You can now leave a verified post-deal review.'
            : 'Visit cancelled and any exact-location reveal revoked.',
      );
      await loadActiveWorkspace(selectedId, true);
      void loadInbox(true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Visit ${action} failed: ${err.message} (${err.code})`);
      } else {
        setErrorMessage(`Unable to ${action} visit.`);
      }
    } finally {
      setVisitBusy(false);
    }
  };

  const handleShareSafetyTrip = async (visit: VisitDto) => {
    if (!activeConversation) return;
    const summary = buildSafetyTripSummary(visit, activeConversation);
    try {
      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        await navigator.share({
          title: `Sell-Ox Safety Trip — ${activeConversation.listing.title}`,
          text: summary,
        });
        setActionNotice('Safety Trip summary shared.');
        return;
      }
    } catch {
      // Fall back to clipboard if share sheet is dismissed/unsupported
    }
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
        setActionNotice('Safety Trip summary copied to clipboard! Share it with a trusted contact.');
        return;
      }
    } catch {
      // Fallback notice below
    }
    setActionNotice(summary);
  };

  const handleExportVisitIcs = (visit: VisitDto) => {
    if (!activeConversation) return;
    downloadVisitIcsFile(visit, activeConversation);
    setActionNotice('Downloaded .ics calendar invite for your confirmed visit.');
  };

  // Conversation Controls: Archive / Unarchive, Mark Listing Sold, Report User, Block User
  const handleToggleArchive = async () => {
    if (!activeConversation) return;
    const currentlyArchived =
      Boolean(activeConversation.isArchived) ||
      activeConversation.status === 'ARCHIVED' ||
      localArchivedIds.has(activeConversation.id);
    const nextArchived = !currentlyArchived;

    setControlsBusy(true);
    setControlsMenuOpen(false);
    setErrorMessage(null);
    try {
      await apiFetch<ArchiveConversationResponse>(
        `/v1/conversations/${activeConversation.id}/archive`,
        {
          method: 'POST',
          body: { archived: nextArchived },
        },
      );
      setLocalArchivedIds((prev) => {
        const copy = new Set(prev);
        if (nextArchived) copy.add(activeConversation.id);
        else copy.delete(activeConversation.id);
        return copy;
      });
      setActionNotice(
        nextArchived ? 'Conversation moved to Archived.' : 'Conversation restored to Open inbox.',
      );
      await loadInbox(true);
      await loadActiveWorkspace(activeConversation.id, true);
    } catch (err) {
      // Graceful local fallback if archive endpoint rejects
      setLocalArchivedIds((prev) => {
        const copy = new Set(prev);
        if (nextArchived) copy.add(activeConversation.id);
        else copy.delete(activeConversation.id);
        return copy;
      });
      if (err instanceof ConsumerApiError) {
        setActionNotice(
          nextArchived
            ? 'Archived locally in this session.'
            : 'Restored locally in this session.',
        );
      }
    } finally {
      setControlsBusy(false);
    }
  };

  const handleMarkListingSold = async () => {
    if (!activeConversation) return;
    setControlsBusy(true);
    setControlsMenuOpen(false);
    setErrorMessage(null);
    try {
      await apiFetch<ListingStatusChangeResponse>(
        `/v1/listings/${activeConversation.listing.id}/mark-sold`,
        {
          method: 'POST',
          body: { channel: 'SELLOX_CHAT' },
        },
      );
      setActionNotice('Listing marked as SOLD! Verified post-deal reviews are now unlocked.');
      await loadActiveWorkspace(activeConversation.id, true);
      void loadInbox(true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Could not mark listing sold: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Failed to mark listing sold.');
      }
    } finally {
      setControlsBusy(false);
    }
  };

  const handleReportCounterpart = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!activeConversation) return;
    setControlsBusy(true);
    setErrorMessage(null);
    try {
      await apiFetch('/v1/reports', {
        method: 'POST',
        body: {
          targetType: 'USER',
          targetId: activeConversation.counterpart.id,
          reason: reportReason,
          ...(reportDetails.trim() ? { details: reportDetails.trim() } : {}),
        },
      });
      setReportModalOpen(false);
      setReportDetails('');
      setActionNotice(
        `Safety report submitted for ${activeConversation.counterpart.displayName}. Our Trust & Safety team will review it.`,
      );
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Report failed: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Could not submit report.');
      }
    } finally {
      setControlsBusy(false);
    }
  };

  const handleBlockCounterpart = async () => {
    if (!activeConversation) return;
    setControlsBusy(true);
    setErrorMessage(null);
    try {
      await apiFetch<BlockActionResponse>(
        `/v1/users/${activeConversation.counterpart.id}/block`,
        {
          method: 'POST',
          body: {},
        },
      );
      setBlockConfirmOpen(false);
      setControlsMenuOpen(false);
      setActionNotice(
        `Blocked ${activeConversation.counterpart.displayName}. Shared conversations are now closed.`,
      );
      await loadActiveWorkspace(activeConversation.id, true);
      void loadInbox(true);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Block failed: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Unable to block user.');
      }
    } finally {
      setControlsBusy(false);
    }
  };

  const handleSubmitReview = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedId) return;
    setReviewBusy(true);
    setErrorMessage(null);
    setActionNotice(null);

    try {
      const created = await apiFetch<DealReviewDto>(
        `/v1/conversations/${selectedId}/review`,
        {
          method: 'POST',
          body: {
            rating: reviewRating,
            tags: [...reviewTags],
            ...(reviewComment.trim() ? { comment: reviewComment.trim() } : {}),
          },
        },
      );
      setSubmittedReview(created);
      setActionNotice(`Thank you! Submitted ${created.rating}★ verified deal review.`);
    } catch (err) {
      if (err instanceof ConsumerApiError) {
        setErrorMessage(`Review submission failed: ${err.message} (${err.code})`);
      } else {
        setErrorMessage('Could not submit deal review.');
      }
    } finally {
      setReviewBusy(false);
    }
  };

  // Derived Inbox list respecting Open/Archived toggle + local fallback
  const filteredConversations = useMemo(() => {
    return conversations.filter((c) => {
      const isArch =
        Boolean(c.isArchived) || c.status === 'ARCHIVED' || localArchivedIds.has(c.id);
      return archiveTab === 'ARCHIVED' ? isArch : !isArch;
    });
  }, [conversations, archiveTab, localArchivedIds]);

  // Pinned latest active Offer & Visit for the top of Chat stream
  const pinnedOffer = useMemo(() => {
    const pending = offers.find((o) => o.status === 'PENDING');
    if (pending) return pending;
    return offers.find((o) => o.status === 'ACCEPTED') ?? null;
  }, [offers]);

  const pinnedVisit = useMemo(() => {
    const confirmed = visits.find((v) => v.status === 'CONFIRMED');
    if (confirmed) return confirmed;
    return (
      visits.find((v) => v.status === 'PROPOSED' || v.status === 'RESCHEDULED') ?? null
    );
  }, [visits]);

  // Compute read cutoff timestamp for sent/read double-tick status
  const readCutoffMs = useMemo(() => {
    let cutoff = counterpartLastReadAt ? Date.parse(counterpartLastReadAt) : 0;
    if (counterpartLastReadMsgId) {
      const matched = messages.find((m) => m.id === counterpartLastReadMsgId);
      if (matched) {
        cutoff = Math.max(cutoff, Date.parse(matched.createdAt));
      }
    }
    return cutoff;
  }, [counterpartLastReadAt, counterpartLastReadMsgId, messages]);

  const isDealCompletedForReview = useMemo(() => {
    if (!activeConversation) return false;
    return (
      activeConversation.dealStage === 'COMPLETED' ||
      activeConversation.listing.status === 'SOLD' ||
      visits.some((v) => v.status === 'COMPLETED')
    );
  }, [activeConversation, visits]);

  if (!sessionChecked) {
    return (
      <div style={{ padding: '32px', color: 'var(--sx-ink-muted)', fontSize: '14px' }}>
        {t('statusLoading')}
      </div>
    );
  }

  if (!session) {
    const returnHref = activeConversationParam
      ? `/deals?c=${encodeURIComponent(activeConversationParam)}`
      : '/deals';
    return (
      <div
        className="sx-chat-guest"
        style={{
          maxWidth: '620px',
          margin: '28px auto',
          padding: '32px',
          borderRadius: '18px',
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', color: 'var(--sx-ink)' }}>
          {t('authSignInTitle')}
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: '14.5px', color: 'var(--sx-ink-secondary)' }}>
          {t('authReasonDeals')}
        </p>
        <Link
          href={`/login?from=${encodeURIComponent(returnHref)}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '12px 20px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            textDecoration: 'none',
            fontSize: '14.5px',
            fontWeight: 700,
          }}
        >
          {t('actionSignIn')} →
        </Link>
      </div>
    );
  }

  const currentStageIndex = activeConversation
    ? resolveTimelineIndex(activeConversation.dealStage)
    : 0;
  const isViewerBuyer = activeConversation
    ? activeConversation.buyerId === session.user.id
    : true;
  const isViewerSeller = activeConversation
    ? activeConversation.sellerId === session.user.id
    : false;
  const isActiveArchived = activeConversation
    ? Boolean(activeConversation.isArchived) ||
      activeConversation.status === 'ARCHIVED' ||
      localArchivedIds.has(activeConversation.id)
    : false;
  const quickReplies = isViewerBuyer
    ? [
        t('dealsQuickReplyBuyer1'),
        t('dealsQuickReplyBuyer2'),
        t('dealsQuickReplyBuyer3'),
        t('dealsQuickReplyBuyer4'),
      ]
    : [
        t('dealsQuickReplySeller1'),
        t('dealsQuickReplySeller2'),
        t('dealsQuickReplySeller3'),
        t('dealsQuickReplySeller4'),
      ];

  const localizedTimelineSteps: readonly DealTimelineStepSpec[] = [
    { key: 'INQUIRY', label: `1. ${t('dealsTimelineInquiry')}`, matches: ['ENQUIRY'] },
    { key: 'NEGOTIATING', label: `2. ${t('dealsTimelineNegotiating')}`, matches: ['NEGOTIATING'] },
    {
      key: 'VISIT_SCHEDULED',
      label: `3. ${t('dealsTimelineVisitScheduled')}`,
      matches: ['VISIT_SCHEDULED'],
    },
    { key: 'AGREED', label: `4. ${t('dealsTimelineAgreed')}`, matches: ['AGREED'] },
    { key: 'COMPLETED', label: `5. ${t('dealsTimelineCompleted')}`, matches: ['COMPLETED'] },
  ];

  const localizedReviewTags: ReadonlyArray<{
    readonly tag: DealReviewTag;
    readonly label: string;
  }> = [
    { tag: 'PUNCTUAL', label: `⏰ ${t('sellerReviewTagPunctual')}` },
    { tag: 'FAIR_PRICE', label: `🤝 ${t('sellerReviewTagFairPrice')}` },
    { tag: 'ITEM_AS_DESCRIBED', label: `✅ ${t('sellerReviewTagItemAsDescribed')}` },
    { tag: 'RESPONSIVE', label: `💬 ${t('sellerReviewTagResponsive')}` },
    { tag: 'POLITE', label: `🙏 ${t('sellerReviewTagPolite')}` },
  ];

  const offerStatusLabel = (status: string) => {
    const key = isMobileView ? OFFER_STATUS_KEYS[status] : undefined;
    return key ? t(key) : status;
  };
  const visitTimeLabel = (iso: string) =>
    isMobileView
      ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
      : new Date(iso).toLocaleString();
  const visitStatusLabel = (status: string) => {
    const key = isMobileView ? VISIT_STATUS_KEYS[status] : undefined;
    return key ? t(key) : status;
  };

  // On mobile (<= 900px), show Inbox full-screen when no conversation selected,
  // and full-screen Chat Thread when a conversation is selected.
  const showInboxPane = !isMobileView || !selectedId;
  const showWorkspacePane = !isMobileView || Boolean(selectedId);

  return (
    <div
      className="sx-chat-page"
      data-view={selectedId ? 'thread' : 'inbox'}
      style={{ marginBottom: '28px', maxWidth: '100%', overflowX: 'hidden' }}
    >
      {/* Header Row + Live Socket.IO Connection Status Pill */}
      <div
        className="sx-chat-heading"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '14px',
        }}
      >
        <div className="sx-page-heading">
          <h1 style={{ margin: 0, fontSize: '23px', color: 'var(--sx-ink)' }}>
            {t('dealsTitle')} · {t('actionChat')}, {t('offerTitle')} &amp; {t('dealsVisitScheduleLabel')}
          </h1>
          <div style={{ fontSize: '13px', color: 'var(--sx-ink-muted)', marginTop: '2px' }}>
            {t('dealsPrivacyHidden')}
          </div>
        </div>

        <div
          role="status"
          aria-live="polite"
          className="sx-desktop-only"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '7px',
            padding: '6px 12px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
            border:
              socketState === 'connected'
                ? '1px solid rgba(5, 150, 105, 0.45)'
                : '1px solid rgba(217, 119, 6, 0.5)',
            backgroundColor:
              socketState === 'connected'
                ? 'rgba(5, 150, 105, 0.14)'
                : 'rgba(217, 119, 6, 0.14)',
            color:
              socketState === 'connected' ? 'var(--sx-success)' : 'var(--sx-warning)',
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor:
                socketState === 'connected' ? 'var(--sx-success)' : 'var(--sx-warning)',
            }}
          />
          {socketState === 'connected'
            ? 'Live Connected'
            : socketState === 'connecting'
              ? t('statusLoading')
              : t('dealsReconnecting')}
        </div>
      </div>

      {/* Reconnecting Banner when Socket is Disconnected */}
      {(socketState === 'reconnecting' || socketState === 'disconnected') && (
        <div
          role="status"
          className="sx-chat-offline"
          style={{
            padding: '10px 14px',
            borderRadius: '10px',
            backgroundColor: 'rgba(217, 119, 6, 0.14)',
            border: '1px solid rgba(217, 119, 6, 0.45)',
            color: 'var(--sx-warning)',
            fontSize: '13px',
            fontWeight: 600,
            marginBottom: '12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
            flexWrap: 'wrap',
          }}
        >
          <span>⚡ {t('dealsReconnecting')}</span>
          <button
            type="button"
            onClick={() => {
              socketRef.current?.connect();
              if (selectedId) void loadActiveWorkspace(selectedId, true);
              void loadInbox(true);
            }}
            style={{
              padding: '5px 11px',
              borderRadius: '7px',
              border: '1px solid rgba(217, 119, 6, 0.5)',
              backgroundColor: 'var(--sx-surface)',
              color: 'var(--sx-ink)',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {t('actionRetry')}
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="sx-chat-notice"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid rgba(220, 38, 38, 0.45)',
            color: 'var(--sx-danger)',
            fontSize: '13.5px',
            fontWeight: 600,
            marginBottom: '14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            aria-label="Dismiss error"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--sx-danger)',
              fontWeight: 800,
              cursor: 'pointer',
              fontSize: '15px',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {actionNotice && !errorMessage && (
        <div
          role="status"
          className="sx-chat-notice"
          style={{
            padding: '11px 14px',
            borderRadius: '10px',
            backgroundColor: 'rgba(5, 150, 105, 0.14)',
            border: '1px solid rgba(5, 150, 105, 0.45)',
            color: 'var(--sx-success)',
            fontSize: '13.5px',
            fontWeight: 600,
            marginBottom: '14px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span>{actionNotice}</span>
          <button
            type="button"
            onClick={() => setActionNotice(null)}
            aria-label="Dismiss notice"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--sx-success)',
              fontWeight: 800,
              cursor: 'pointer',
              fontSize: '15px',
            }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Split-Pane Grid (one pane at a time on phones) */}
      <div
        className="sx-deals-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: isMobileView
            ? 'minmax(0, 1fr)'
            : 'minmax(290px, 355px) minmax(0, 1fr)',
          gap: '16px',
          alignItems: 'start',
        }}
      >
        {/* ================================================================ */}
        {/* LEFT PANE: CONVERSATIONS INBOX                                   */}
        {/* ================================================================ */}
        {showInboxPane && isMobileView && (
          <MobileDealsInbox
            conversations={filteredConversations}
            loading={inboxLoading}
            roleTab={roleTab}
            onRoleTab={setRoleTab}
            archived={archiveTab === 'ARCHIVED'}
            onArchived={(next) => setArchiveTab(next ? 'ARCHIVED' : 'OPEN')}
            onOpen={selectConversation}
          />
        )}
        {showInboxPane && !isMobileView && (
          <aside
            aria-label="Conversations Inbox"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              overflow: 'hidden',
              minWidth: 0,
            }}
          >
            {/* Open / Archived Toggle */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                padding: '10px 12px 8px',
                backgroundColor: 'var(--sx-surface-subtle)',
                borderBottom: '1px solid var(--sx-border-subtle)',
                gap: '8px',
              }}
            >
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 800,
                  color: 'var(--sx-ink-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Inbox
              </span>
              <div
                role="tablist"
                aria-label="Inbox archive filter"
                style={{
                  display: 'inline-flex',
                  padding: '2px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  border: '1px solid var(--sx-border)',
                }}
              >
                {(
                  [
                    { key: 'OPEN' as const, label: t('dealsStatusOpen') },
                    { key: 'ARCHIVED' as const, label: t('dealsStatusArchived') },
                  ] as const
                ).map((item) => {
                  const active = archiveTab === item.key;
                  return (
                    <button
                      key={item.key}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setArchiveTab(item.key)}
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        border: 'none',
                        backgroundColor: active ? 'var(--sx-brand)' : 'transparent',
                        color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                        fontSize: '12px',
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* All / Buying / Selling Tabs */}
            <div
              role="tablist"
              aria-label="Filter conversations by role"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                padding: '10px',
                gap: '6px',
                backgroundColor: 'var(--sx-surface-subtle)',
                borderBottom: '1px solid var(--sx-border-subtle)',
              }}
            >
              {(
                [
                  { key: 'all' as const, label: t('dealsRoleAll') },
                  { key: 'buyer' as const, label: t('dealsRoleBuying') },
                  { key: 'seller' as const, label: t('dealsRoleSelling') },
                ] as const
              ).map((tab) => {
                const active = roleTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setRoleTab(tab.key)}
                    style={{
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: active
                        ? '1px solid var(--sx-brand)'
                        : '1px solid var(--sx-border)',
                      backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface)',
                      color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div style={{ maxHeight: '680px', overflowY: 'auto' }}>
              {inboxLoading && filteredConversations.length === 0 ? (
                <div style={{ padding: '24px', color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
                  {t('statusLoading')}
                </div>
              ) : filteredConversations.length === 0 ? (
                <div style={{ padding: '24px', color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
                  <div
                    style={{
                      fontWeight: 700,
                      color: 'var(--sx-ink)',
                      marginBottom: '6px',
                    }}
                  >
                    {archiveTab === 'ARCHIVED'
                      ? t('dealsEmptyArchived')
                      : t('dealsEmptyAllTitle')}
                  </div>
                  {archiveTab === 'ARCHIVED'
                    ? t('dealsEmptyArchived')
                    : t('dealsEmptyAllSubtitle')}
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = conv.id === selectedId;
                  const thumbUrl =
                    conv.listing.thumbnail?.variants.thumb320 ??
                    conv.listing.thumbnail?.variants.card720 ??
                    null;
                  const stageColors = getStageBadgeColors(conv.dealStage);
                  const modeTheme = MODE_THEMES[conv.listing.modeKey] ?? MODE_THEMES.all;
                  const isBuyer = conv.buyerId === session.user.id;

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => selectConversation(conv.id)}
                      style={{
                        display: 'flex',
                        gap: '12px',
                        width: '100%',
                        padding: '13px 14px',
                        textAlign: 'left',
                        border: 'none',
                        borderBottom: '1px solid var(--sx-border-subtle)',
                        borderLeft: isSelected
                          ? '4px solid var(--sx-brand)'
                          : '4px solid transparent',
                        backgroundColor: isSelected
                          ? 'var(--sx-brand-soft)'
                          : 'var(--sx-surface)',
                        cursor: 'pointer',
                      }}
                    >
                      {/* Listing Thumbnail */}
                      <div
                        style={{
                          width: '56px',
                          height: '56px',
                          borderRadius: '10px',
                          overflow: 'hidden',
                          flexShrink: 0,
                          backgroundColor: 'var(--sx-surface-elevated)',
                          border: `1px solid ${modeTheme.border}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '11px',
                          fontWeight: 800,
                          color: modeTheme.accent,
                        }}
                      >
                        {thumbUrl ? (
                          <img
                            src={thumbUrl}
                            alt={conv.listing.title}
                            style={{
                              width: '100%',
                              height: '100%',
                              objectFit: 'cover',
                            }}
                          />
                        ) : (
                          modeTheme.label.slice(0, 4).toUpperCase()
                        )}
                      </div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '6px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '13.5px',
                              fontWeight: 800,
                              color: 'var(--sx-ink)',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {conv.counterpart.displayName}
                          </span>
                          {conv.unreadCount > 0 && (
                            <span
                              aria-label={`${conv.unreadCount} unread messages`}
                              style={{
                                padding: '2px 7px',
                                borderRadius: '999px',
                                backgroundColor: 'var(--sx-brand)',
                                color: '#FFFFFF',
                                fontSize: '11px',
                                fontWeight: 800,
                              }}
                            >
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>

                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--sx-ink-secondary)',
                            fontWeight: 600,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                            marginTop: '2px',
                          }}
                        >
                          {conv.listing.title} ·{' '}
                          <strong style={{ color: 'var(--sx-ink)' }}>
                            {conv.listing.price.formatted ||
                              formatInr(conv.listing.price.amountInr)}
                          </strong>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '6px',
                            flexWrap: 'wrap',
                            marginTop: '6px',
                          }}
                        >
                          <span
                            style={{
                              padding: '2px 7px',
                              borderRadius: '999px',
                              backgroundColor: stageColors.bg,
                              border: `1px solid ${stageColors.border}`,
                              color: stageColors.fg,
                              fontSize: '10.5px',
                              fontWeight: 800,
                            }}
                          >
                            {formatStageLabel(conv.dealStage)}
                          </span>
                          <span
                            style={{
                              fontSize: '11px',
                              color: 'var(--sx-ink-muted)',
                              fontWeight: 600,
                            }}
                          >
                            {isBuyer ? t('dealsRoleBuying') : t('dealsRoleSelling')}
                          </span>
                          {conv.listing.status === 'SOLD' && (
                            <span
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 800,
                                color: 'var(--sx-success)',
                              }}
                            >
                              · {t('statusSold').toUpperCase()}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>
        )}

        {/* ================================================================ */}
        {/* RIGHT PANE: ACTIVE CONVERSATION, TIMELINE, OFFERS, VISITS        */}
        {/* ================================================================ */}
        {showWorkspacePane && (
          <section
            aria-label="Active Deal Workspace"
            className="sx-chat-thread"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              overflow: 'hidden',
              minWidth: 0,
            }}
          >
            {!selectedId || (!activeConversation && !workspaceLoading) ? (
              <div
                className="sx-chat-thread-state"
                style={{
                  padding: '48px 28px',
                  textAlign: 'center',
                  color: 'var(--sx-ink-secondary)',
                }}
              >
                {isMobileView && (
                  <>
                    <span>{t('dealsLoadError')}</span>
                    {selectedId && (
                      <button
                        type="button"
                        className="sx-chat-btn sx-chat-btn-primary"
                        onClick={() => void loadActiveWorkspace(selectedId, false)}
                      >
                        {t('dealsRetry')}
                      </button>
                    )}
                  </>
                )}
                <div
                  className="sx-desktop-only"
                  style={{ fontSize: '17px', fontWeight: 700, color: 'var(--sx-ink)' }}
                >
                  Select a conversation to view chat, structured offers, and scheduled visits
                </div>
                <p
                  className="sx-desktop-only"
                  style={{ margin: '8px 0 0', fontSize: '13.5px', color: 'var(--sx-ink-muted)' }}
                >
                  Choose a thread on the left or start one from any marketplace listing page.
                </p>
              </div>
            ) : workspaceLoading && !activeConversation ? (
              <div
                className="sx-chat-thread-state"
                style={{ padding: '40px 28px', color: 'var(--sx-ink-muted)', fontSize: '14px' }}
              >
                {isMobileView ? t('statusLoading') : 'Loading deal workspace…'}
              </div>
            ) : activeConversation ? (
              <div className="sx-chat-thread-body">
                {isMobileView && (
                  <>
                    <MobileBarActions>
                      <span className="sx-chat-menu-wrap">
                        <button
                          type="button"
                          className="sx-mobile-bar-btn"
                          aria-label="Conversation actions menu"
                          aria-haspopup="menu"
                          aria-expanded={controlsMenuOpen}
                          onClick={() => setControlsMenuOpen((prev) => !prev)}
                        >
                          <SxIcon name="more_vert" size={22} />
                        </button>
                        {controlsMenuOpen && (
                          <div role="menu" className="sx-chat-menu">
                            {isViewerSeller && activeConversation.listing.status !== 'SOLD' && (
                              <button
                                type="button"
                                role="menuitem"
                                disabled={controlsBusy}
                                onClick={() => void handleMarkListingSold()}
                              >
                                {t('dealsMarkSold')}
                              </button>
                            )}
                            <button
                              type="button"
                              role="menuitem"
                              disabled={controlsBusy}
                              onClick={() => void handleToggleArchive()}
                            >
                              {t(isActiveArchived ? 'dealsStatusOpen' : 'dealsArchive')}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setControlsMenuOpen(false);
                                setReportModalOpen(true);
                              }}
                            >
                              {t('dealsReport')}
                            </button>
                            <button
                              type="button"
                              role="menuitem"
                              className="sx-chat-danger"
                              onClick={() => {
                                setControlsMenuOpen(false);
                                setBlockConfirmOpen(true);
                              }}
                            >
                              {t('dealsBlockUser')}
                            </button>
                          </div>
                        )}
                      </span>
                    </MobileBarActions>

                    <Link
                      href={`/listing/${activeConversation.listing.id}`}
                      className="sx-chat-listing"
                    >
                      <DealThumb listing={activeConversation.listing} size={44} />
                      <span className="sx-chat-listing-text">
                        <span className="sx-chat-listing-title">
                          {activeConversation.listing.title}
                        </span>
                        <span className="sx-chat-listing-price">
                          {dealPriceLabel(activeConversation.listing.price)}
                        </span>
                      </span>
                      <span className="sx-chat-stage-badge">
                        {activeConversation.listing.status === 'SOLD'
                          ? t('statusSold').toUpperCase()
                          : activeConversation.dealStage.replaceAll('_', ' ')}
                      </span>
                    </Link>

                    <div className="sx-chat-toolbar">
                      <button
                        type="button"
                        className="sx-chat-chip"
                        onClick={() => setActivePanel('OFFERS')}
                      >
                        <SxIcon name="local_offer" size={16} color="var(--sx-mode-primary)" />
                        {t('dealsMakeOffer')}
                      </button>
                      <button
                        type="button"
                        className="sx-chat-chip"
                        onClick={() => setActivePanel('VISITS')}
                      >
                        <SxIcon name="calendar_today" size={16} color="var(--sx-mode-primary)" />
                        {t('dealsScheduleVisit')}
                      </button>
                      <button
                        type="button"
                        className="sx-chat-chip"
                        aria-pressed={stageCardOpen}
                        onClick={() => setStageCardOpen((prev) => !prev)}
                      >
                        <SxIcon
                          name={stageCardOpen ? 'check' : 'timeline'}
                          size={16}
                          color="var(--sx-mode-primary)"
                        />
                        {t('dealsStageToggle')}
                      </button>
                      {isDealCompletedForReview && (
                        <button
                          type="button"
                          className="sx-chat-chip"
                          onClick={() => setActivePanel('REVIEW')}
                        >
                          <SxIcon name="star" size={16} color="var(--sx-mode-primary)" />
                          {t('dealsReview')}
                        </button>
                      )}
                      <button
                        type="button"
                        data-testid="masked-call-btn"
                        className="sx-chat-call"
                        aria-label={t(
                          chatOnlyMode ? 'dealsCallsDisabledSemantics' : 'dealsMaskedCallSemantics',
                        )}
                        disabled={
                          maskedCallBusy ||
                          chatOnlyMode ||
                          activeConversation.dealStage === 'CANCELLED'
                        }
                        onClick={() => void handleInitiateMaskedCall()}
                      >
                        <SxIcon name={chatOnlyMode ? 'phone_disabled' : 'phone_in_talk'} size={18} />
                        {maskedCallBusy
                          ? t('statusLoading')
                          : t(chatOnlyMode ? 'dealsChatOnly' : 'dealsMaskedCall')}
                      </button>
                      <button
                        type="button"
                        data-testid="chat-only-toggle"
                        className="sx-chat-chip"
                        aria-pressed={chatOnlyMode}
                        onClick={() => {
                          setChatOnlyMode((prev) => !prev);
                          setMaskedCallResult(null);
                          setMaskedCallNotice(null);
                        }}
                      >
                        <SxIcon
                          name={chatOnlyMode ? 'check' : 'chat_bubble'}
                          size={16}
                          color="var(--sx-mode-primary)"
                        />
                        {t('dealsChatOnly')}
                      </button>
                    </div>

                    {(maskedCallResult || maskedCallNotice) && (
                      <div data-testid="masked-call-banner" role="status" className="sx-chat-relay">
                        <SxIcon name="phone_in_talk" size={18} />
                        <span>
                          {maskedCallResult ? (
                            <a href={`tel:${maskedCallResult.maskedNumber.replace(/[^+\d]/g, '')}`}>
                              {maskedCallResult.maskedNumber}
                            </a>
                          ) : (
                            maskedCallNotice
                          )}
                        </span>
                        <button
                          type="button"
                          className="sx-chat-sheet-close"
                          aria-label={t('actionClose')}
                          onClick={() => {
                            setMaskedCallResult(null);
                            setMaskedCallNotice(null);
                          }}
                        >
                          <SxIcon name="close" size={18} />
                        </button>
                      </div>
                    )}

                    {stageCardOpen && (
                      <MobileDealStageCard
                        stage={activeConversation.dealStage}
                        activeIndex={currentStageIndex}
                      />
                    )}

                    {reportModalOpen && (
                      <DealPanel
                        sheet
                        label={t('dealsReport')}
                        onClose={() => setReportModalOpen(false)}
                      >
                        <form
                          className="sx-chat-report"
                          onSubmit={(e) => void handleReportCounterpart(e)}
                        >
                          <h2>{t('dealsReport')}</h2>
                          <div className="sx-chat-choices" role="group" aria-label="Report reason">
                            {REPORT_REASON_OPTIONS.map((opt) => (
                              <button
                                key={opt.value}
                                type="button"
                                className="sx-chat-chip"
                                aria-pressed={reportReason === opt.value}
                                onClick={() => setReportReason(opt.value)}
                              >
                                {reportReason === opt.value && <SxIcon name="check" size={18} />}
                                {opt.label}
                              </button>
                            ))}
                          </div>
                          <textarea
                            rows={2}
                            maxLength={500}
                            aria-label={t('dealsReport')}
                            value={reportDetails}
                            onChange={(e) => setReportDetails(e.target.value)}
                          />
                          <button type="submit" disabled={controlsBusy}>
                            {t('dealsSubmit')}
                          </button>
                        </form>
                      </DealPanel>
                    )}

                    {blockConfirmOpen && (
                      <div
                        className="sx-chat-sheet-backdrop sx-chat-dialog-backdrop"
                        onClick={() => setBlockConfirmOpen(false)}
                      >
                        <div
                          role="alertdialog"
                          aria-modal="true"
                          aria-label={t('dealsBlockConfirmTitle')}
                          className="sx-chat-dialog"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <h2>{t('dealsBlockConfirmTitle')}</h2>
                          <p>{activeConversation.counterpart.displayName}</p>
                          <div>
                            <button
                              type="button"
                              className="sx-chat-btn"
                              onClick={() => setBlockConfirmOpen(false)}
                            >
                              {t('dealsCancel')}
                            </button>
                            <button
                              type="button"
                              className="sx-chat-btn sx-chat-btn-danger"
                              disabled={controlsBusy}
                              onClick={() => void handleBlockCounterpart()}
                            >
                              {t('dealsConfirm')}
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}

                {/* Desktop header: Listing + Counterpart + Controls Menu + 5-Stage Timeline */}
                {!isMobileView && (
                <div
                  style={{
                    padding: '14px 18px',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    borderBottom: '1px solid var(--sx-border-subtle)',
                  }}
                >
                  <div className="sx-deal-header">
                    <div className="sx-deal-header-info">
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--sx-ink-muted)',
                          fontWeight: 600,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span>
                          With{' '}
                          <strong style={{ color: 'var(--sx-ink)' }}>
                            {activeConversation.counterpart.displayName}
                          </strong>
                        </span>
                        {activeConversation.counterpart.verifications.includes('PHONE') && (
                          <span style={{ color: 'var(--sx-success)' }}>
                            · ✓ {t('dealsPhoneVerified')}
                          </span>
                        )}
                        {counterpartTyping && (
                          <span
                            aria-live="polite"
                            style={{
                              color: 'var(--sx-brand)',
                              fontWeight: 800,
                            }}
                          >
                            · {t('dealsTypingLabel')}
                          </span>
                        )}
                      </div>
                      <Link
                        href={`/listing/${activeConversation.listing.id}`}
                        className="sx-deal-header-listing"
                      >
                        <span
                          className="sx-deal-header-title"
                          title={activeConversation.listing.title}
                        >
                          {activeConversation.listing.title}
                        </span>
                        <span className="sx-deal-header-price">
                          {activeConversation.listing.price.formatted ||
                            formatInr(activeConversation.listing.price.amountInr)}
                        </span>
                      </Link>
                    </div>

                    {/* Header Status + Conversation Controls Menu */}
                    <div className="sx-deal-header-actions">
                      {activeConversation.listing.status === 'SOLD' && (
                        <span
                          style={{
                            padding: '4px 9px',
                            borderRadius: '999px',
                            backgroundColor: 'rgba(5, 150, 105, 0.16)',
                            border: '1px solid rgba(5, 150, 105, 0.45)',
                            color: 'var(--sx-success)',
                            fontSize: '11.5px',
                            fontWeight: 800,
                          }}
                        >
                          {t('statusSold').toUpperCase()}
                        </span>
                      )}

                      {activeConversation.dealStage === 'CANCELLED' && (
                        <span
                          style={{
                            padding: '4px 9px',
                            borderRadius: '999px',
                            backgroundColor: 'var(--sx-danger-soft)',
                            border: '1px solid rgba(220, 38, 38, 0.45)',
                            color: 'var(--sx-danger)',
                            fontSize: '11.5px',
                            fontWeight: 800,
                          }}
                        >
                          {t('dealsCancelled').toUpperCase()}
                        </span>
                      )}

                      {isViewerSeller && activeConversation.listing.status !== 'SOLD' && (
                        <button
                          type="button"
                          disabled={controlsBusy}
                          onClick={() => void handleMarkListingSold()}
                          style={{
                            padding: '6px 11px',
                            borderRadius: '8px',
                            border: '1px solid rgba(5, 150, 105, 0.5)',
                            backgroundColor: 'rgba(5, 150, 105, 0.14)',
                            color: 'var(--sx-success)',
                            fontSize: '12px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          ✓ {t('dealsMarkSold')}
                        </button>
                      )}

                      <button
                        type="button"
                        data-testid="masked-call-btn"
                        disabled={
                          maskedCallBusy ||
                          chatOnlyMode ||
                          activeConversation.dealStage === 'CANCELLED'
                        }
                        title={
                          chatOnlyMode
                            ? 'Chat Only mode is active'
                            : 'Place a privacy-preserving masked call'
                        }
                        onClick={() => void handleInitiateMaskedCall()}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-brand-border)',
                          backgroundColor: chatOnlyMode
                            ? 'var(--sx-surface-elevated)'
                            : 'var(--sx-brand-soft)',
                          color: chatOnlyMode ? 'var(--sx-ink-muted)' : 'var(--sx-brand)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor:
                            maskedCallBusy ||
                            chatOnlyMode ||
                            activeConversation.dealStage === 'CANCELLED'
                              ? 'not-allowed'
                              : 'pointer',
                        }}
                      >
                        {maskedCallBusy ? `📞 ${t('statusLoading')}` : `📞 ${t('dealsMaskedCall')}`}
                      </button>

                      <button
                        type="button"
                        data-testid="chat-only-toggle"
                        aria-pressed={chatOnlyMode}
                        onClick={() => {
                          setChatOnlyMode((prev) => {
                            const next = !prev;
                            if (next) {
                              setMaskedCallResult(null);
                              setMaskedCallNotice(
                                'Chat Only enabled — masked voice calls are muted for this thread.',
                              );
                            } else {
                              setMaskedCallNotice(null);
                            }
                            return next;
                          });
                        }}
                        style={{
                          padding: '6px 10px',
                          borderRadius: '8px',
                          border: chatOnlyMode
                            ? '1px solid rgba(217, 119, 6, 0.55)'
                            : '1px solid var(--sx-border)',
                          backgroundColor: chatOnlyMode
                            ? 'rgba(217, 119, 6, 0.14)'
                            : 'var(--sx-surface)',
                          color: chatOnlyMode ? 'var(--sx-warning)' : 'var(--sx-ink-secondary)',
                          fontSize: '12px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        {chatOnlyMode ? `🔇 ${t('dealsChatOnly')}` : `💬 ${t('dealsChatOnly')}`}
                      </button>

                      <button
                        type="button"
                        aria-label="Conversation actions menu"
                        aria-expanded={controlsMenuOpen}
                        onClick={() => setControlsMenuOpen((prev) => !prev)}
                        style={{
                          padding: '6px 11px',
                          borderRadius: '8px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                          fontSize: '13px',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        ⋯ Controls
                      </button>

                      {controlsMenuOpen && (
                        <div
                          role="menu"
                          style={{
                            position: 'absolute',
                            top: 'calc(100% + 6px)',
                            right: 0,
                            minWidth: '210px',
                            backgroundColor: 'var(--sx-surface)',
                            border: '1px solid var(--sx-border)',
                            borderRadius: '12px',
                            boxShadow: 'var(--sx-shadow-lg)',
                            padding: '6px',
                            zIndex: 40,
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '4px',
                          }}
                        >
                          <button
                            type="button"
                            role="menuitem"
                            disabled={controlsBusy}
                            onClick={() => void handleToggleArchive()}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: 'transparent',
                              color: 'var(--sx-ink)',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            {isActiveArchived
                              ? `📂 ${t('dealsStatusOpen')}`
                              : `🗄️ ${t('dealsArchive')}`}
                          </button>

                          {isViewerSeller && activeConversation.listing.status !== 'SOLD' && (
                            <button
                              type="button"
                              role="menuitem"
                              disabled={controlsBusy}
                              onClick={() => void handleMarkListingSold()}
                              style={{
                                width: '100%',
                                textAlign: 'left',
                                padding: '8px 10px',
                                borderRadius: '8px',
                                border: 'none',
                                backgroundColor: 'transparent',
                                color: 'var(--sx-success)',
                                fontSize: '13px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              🏷️ {t('dealsMarkSold')}
                            </button>
                          )}

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setControlsMenuOpen(false);
                              setReportModalOpen(true);
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: 'transparent',
                              color: 'var(--sx-warning)',
                              fontSize: '13px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            🚩 {t('dealsReport')}
                          </button>

                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setControlsMenuOpen(false);
                              setBlockConfirmOpen(true);
                            }}
                            style={{
                              width: '100%',
                              textAlign: 'left',
                              padding: '8px 10px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: 'transparent',
                              color: 'var(--sx-danger)',
                              fontSize: '13px',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            🚫 {t('dealsBlockUser')}
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Masked Call Relay Banner / Notice */}
                  {(maskedCallResult || maskedCallNotice) && (
                    <div
                      data-testid="masked-call-banner"
                      role="status"
                      style={{
                        marginBottom: '12px',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        backgroundColor: maskedCallResult
                          ? 'rgba(5, 150, 105, 0.12)'
                          : 'var(--sx-brand-soft)',
                        border: maskedCallResult
                          ? '1px solid rgba(5, 150, 105, 0.4)'
                          : '1px solid var(--sx-brand-border)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '8px',
                      }}
                    >
                      <div style={{ fontSize: '12.5px', color: 'var(--sx-ink)', fontWeight: 600 }}>
                        {maskedCallResult ? (
                          <>
                            📞 <strong>Masked Relay Number:</strong>{' '}
                            <a
                              href={`tel:${maskedCallResult.maskedNumber.replace(/[^+\d]/g, '')}`}
                              style={{
                                color: 'var(--sx-success)',
                                fontWeight: 800,
                                textDecoration: 'underline',
                              }}
                            >
                              {maskedCallResult.maskedNumber}
                            </a>{' '}
                            <span style={{ color: 'var(--sx-ink-muted)' }}>
                              ({maskedCallResult.status} · expires{' '}
                              {new Date(maskedCallResult.expiresAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                              )
                            </span>
                          </>
                        ) : (
                          maskedCallNotice
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setMaskedCallResult(null);
                          setMaskedCallNotice(null);
                        }}
                        style={{
                          padding: '4px 8px',
                          borderRadius: '6px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink-secondary)',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Dismiss
                      </button>
                    </div>
                  )}

                  {/* Inline Report User Drawer */}
                  {reportModalOpen && (
                    <form
                      onSubmit={(e) => void handleReportCounterpart(e)}
                      style={{
                        marginBottom: '12px',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--sx-surface)',
                        border: '1px solid rgba(217, 119, 6, 0.5)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 800,
                          color: 'var(--sx-ink)',
                          marginBottom: '8px',
                        }}
                      >
                        🚩 Report {activeConversation.counterpart.displayName}
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: '8px',
                          alignItems: 'center',
                        }}
                      >
                        <select
                          aria-label="Report reason"
                          value={reportReason}
                          onChange={(e) => setReportReason(e.target.value as ReportReason)}
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            color: 'var(--sx-ink)',
                            fontSize: '12.5px',
                          }}
                        >
                          {REPORT_REASON_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          maxLength={500}
                          placeholder="Optional details for Trust & Safety…"
                          value={reportDetails}
                          onChange={(e) => setReportDetails(e.target.value)}
                          style={{
                            flex: 1,
                            minWidth: '180px',
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            color: 'var(--sx-ink)',
                            fontSize: '12.5px',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={controlsBusy}
                          style={{
                            padding: '8px 14px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'var(--sx-warning)',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {t('dealsReport')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportModalOpen(false)}
                          style={{
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink-secondary)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {t('dealsCancel')}
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Inline Block User Confirmation */}
                  {blockConfirmOpen && (
                    <div
                      role="alertdialog"
                      aria-label="Confirm block user"
                      style={{
                        marginBottom: '12px',
                        padding: '12px 14px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--sx-danger-soft)',
                        border: '1px solid rgba(220, 38, 38, 0.45)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '10px',
                      }}
                    >
                      <div style={{ fontSize: '13px', color: 'var(--sx-danger)', fontWeight: 700 }}>
                        {t('dealsBlockConfirmTitle')} ({activeConversation.counterpart.displayName})
                      </div>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          disabled={controlsBusy}
                          onClick={() => void handleBlockCounterpart()}
                          style={{
                            padding: '7px 14px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: 'var(--sx-danger)',
                            color: '#FFFFFF',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {t('dealsConfirm')}
                        </button>
                        <button
                          type="button"
                          onClick={() => setBlockConfirmOpen(false)}
                          style={{
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {t('dealsCancel')}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* 5-Stage DealStage Timeline Header */}
                  <ol
                    aria-label="5-stage DealStage progression"
                    className="sx-deal-stages"
                  >
                    {localizedTimelineSteps.map((st, idx) => {
                      const isCancelled = activeConversation.dealStage === 'CANCELLED';
                      const isReached = !isCancelled && idx <= currentStageIndex;
                      const isActive = !isCancelled && idx === currentStageIndex;
                      return (
                        <li
                          key={st.key}
                          style={{
                            padding: '6px 6px',
                            borderRadius: '8px',
                            textAlign: 'center',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: isActive
                              ? 'var(--sx-brand)'
                              : isReached
                                ? 'var(--sx-brand-soft)'
                                : 'var(--sx-surface)',
                            color: isActive
                              ? '#FFFFFF'
                              : isReached
                                ? 'var(--sx-brand)'
                                : 'var(--sx-ink-muted)',
                            border: isActive
                              ? '1px solid var(--sx-brand)'
                              : isReached
                                ? '1px solid var(--sx-brand-border)'
                                : '1px solid var(--sx-border)',
                          }}
                        >
                          {st.label}
                        </li>
                      );
                    })}
                  </ol>

                  {/* Sub-panel Switcher */}
                  <div
                    style={{
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '8px',
                      marginTop: '12px',
                    }}
                  >
                    {(
                      [
                        { key: 'CHAT' as const, label: `💬 ${t('actionChat')} (${messages.length})` },
                        {
                          key: 'OFFERS' as const,
                          label: `💰 ${t('offerTitle')} (${offers.length})`,
                        },
                        {
                          key: 'VISITS' as const,
                          label: `📍 ${t('dealsVisitScheduleLabel')} (${visits.length})`,
                        },
                        ...(isDealCompletedForReview
                          ? [{ key: 'REVIEW' as const, label: `⭐ ${t('dealsReview')}` }]
                          : []),
                      ] as const
                    ).map((btn) => {
                      const active = activePanel === btn.key;
                      return (
                        <button
                          key={btn.key}
                          type="button"
                          onClick={() => setActivePanel(btn.key)}
                          style={{
                            padding: '7px 12px',
                            borderRadius: '8px',
                            border: active
                              ? '1.5px solid var(--sx-brand)'
                              : '1px solid var(--sx-border)',
                            backgroundColor: active
                              ? 'var(--sx-brand)'
                              : 'var(--sx-surface)',
                            color: active ? '#FFFFFF' : 'var(--sx-ink)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {btn.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                )}

                {/* ============================================================ */}
                {/* PANEL A: LIVE CHAT + PINNED OFFER/VISIT CARDS + COMPOSER     */}
                {/* ============================================================ */}
                {(activePanel === 'CHAT' || isMobileView) && (
                  <div className="sx-chat-stream">
                    {/* Pinned Inline Offer & Visit Action Cards */}
                    {(pinnedOffer || pinnedVisit) && (
                      <div
                        aria-label="Pinned active offer and visit summary"
                        className="sx-chat-pinned"
                        style={{
                          padding: '10px 16px',
                          backgroundColor: 'var(--sx-surface-elevated)',
                          borderBottom: '1px solid var(--sx-border-subtle)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '8px',
                        }}
                      >
                        {pinnedOffer && (
                          <div
                            style={{
                              padding: '10px 12px',
                              borderRadius: '10px',
                              backgroundColor: 'var(--sx-surface)',
                              border: '1px solid var(--sx-brand-border)',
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
                              <div style={{ fontSize: '13px', color: 'var(--sx-ink)' }}>
                                <strong>
                                  {isMobileView
                                    ? `${t(
                                        pinnedOffer.senderId === session.user.id
                                          ? 'dealsOfferYours'
                                          : 'dealsOfferReceived',
                                      )} · ${offerStatusLabel(pinnedOffer.status)}:`
                                    : `💰 ${pinnedOffer.status} Offer:`}
                                </strong>{' '}
                                <span
                                  style={{
                                    fontSize: '14.5px',
                                    fontWeight: 800,
                                    color: 'var(--sx-brand)',
                                  }}
                                >
                                  {formatInr(pinnedOffer.amountInr)}
                                </span>{' '}
                                <span
                                  className="sx-desktop-only"
                                  style={{ color: 'var(--sx-ink-muted)', fontSize: '12px' }}
                                >
                                  by{' '}
                                  {pinnedOffer.senderId === session.user.id
                                    ? 'You'
                                    : activeConversation.counterpart.displayName}
                                </span>
                              </div>

                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {pinnedOffer.status === 'PENDING' &&
                                  pinnedOffer.senderId !== session.user.id && (
                                    <>
                                      <button
                                        type="button"
                                        disabled={offerBusy}
                                        onClick={() =>
                                          void handleOfferDecision(pinnedOffer.id, 'accept')
                                        }
                                        style={{
                                          padding: '5px 10px',
                                          borderRadius: '7px',
                                          border: 'none',
                                          backgroundColor: 'var(--sx-success)',
                                          color: '#FFFFFF',
                                          fontSize: '12px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ✓ {t('dealsOfferAccept')}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={offerBusy}
                                        onClick={() => {
                                          setCounteringOfferId(
                                            counteringOfferId === pinnedOffer.id
                                              ? null
                                              : pinnedOffer.id,
                                          );
                                          setCounterAmountInput(String(pinnedOffer.amountInr));
                                        }}
                                        style={{
                                          padding: '5px 10px',
                                          borderRadius: '7px',
                                          border: '1px solid var(--sx-brand)',
                                          backgroundColor: 'var(--sx-surface)',
                                          color: 'var(--sx-brand)',
                                          fontSize: '12px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ⇄ {t('dealsOfferCounter')}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={offerBusy}
                                        onClick={() =>
                                          void handleOfferDecision(pinnedOffer.id, 'decline')
                                        }
                                        style={{
                                          padding: '5px 10px',
                                          borderRadius: '7px',
                                          border: '1px solid rgba(220, 38, 38, 0.45)',
                                          backgroundColor: 'var(--sx-danger-soft)',
                                          color: 'var(--sx-danger)',
                                          fontSize: '12px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ✕ {t('dealsOfferDecline')}
                                      </button>
                                    </>
                                  )}
                                {pinnedOffer.status === 'PENDING' &&
                                  pinnedOffer.senderId === session.user.id && (
                                    <button
                                      type="button"
                                      disabled={offerBusy}
                                      onClick={() =>
                                        void handleOfferDecision(pinnedOffer.id, 'withdraw')
                                      }
                                      style={{
                                        padding: '5px 10px',
                                        borderRadius: '7px',
                                        border: '1px solid var(--sx-border)',
                                        backgroundColor: 'var(--sx-surface-subtle)',
                                        color: 'var(--sx-ink-secondary)',
                                        fontSize: '12px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {t('dealsOfferWithdraw')}
                                    </button>
                                  )}
                                <button
                                  type="button"
                                  onClick={() => setActivePanel('OFFERS')}
                                  style={{
                                    padding: '5px 9px',
                                    borderRadius: '7px',
                                    border: '1px solid var(--sx-border)',
                                    backgroundColor: 'transparent',
                                    color: 'var(--sx-ink-secondary)',
                                    fontSize: '11.5px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Details
                                </button>
                              </div>
                            </div>

                            {counteringOfferId === pinnedOffer.id && (
                              <div
                                style={{
                                  marginTop: '8px',
                                  display: 'flex',
                                  flexWrap: 'wrap',
                                  gap: '6px',
                                }}
                              >
                                <input
                                  type="number"
                                  min={1}
                                  step={1}
                                  placeholder="Counter ₹ INR"
                                  value={counterAmountInput}
                                  onChange={(e) => setCounterAmountInput(e.target.value)}
                                  style={{
                                    width: '130px',
                                    padding: '6px 9px',
                                    borderRadius: '7px',
                                    border: '1px solid var(--sx-border)',
                                    backgroundColor: 'var(--sx-surface-subtle)',
                                    color: 'var(--sx-ink)',
                                    fontSize: '12.5px',
                                  }}
                                />
                                <button
                                  type="button"
                                  disabled={offerBusy}
                                  onClick={() =>
                                    void handleOfferDecision(pinnedOffer.id, 'counter')
                                  }
                                  style={{
                                    padding: '6px 12px',
                                    borderRadius: '7px',
                                    border: 'none',
                                    backgroundColor: 'var(--sx-brand)',
                                    color: '#FFFFFF',
                                    fontSize: '12px',
                                    fontWeight: 700,
                                    cursor: 'pointer',
                                  }}
                                >
                                  Send Counter
                                </button>
                              </div>
                            )}
                          </div>
                        )}

                        {pinnedVisit && (
                          <div
                            style={{
                              padding: '10px 12px',
                              borderRadius: '10px',
                              backgroundColor: 'var(--sx-surface)',
                              border:
                                pinnedVisit.status === 'CONFIRMED'
                                  ? '1px solid rgba(5, 150, 105, 0.5)'
                                  : '1px solid rgba(217, 119, 6, 0.45)',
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
                              <div style={{ fontSize: '12.5px', color: 'var(--sx-ink)' }}>
                                <strong>
                                  {isMobileView
                                    ? `${t('dealsVisitScheduledTitle')} · ${visitStatusLabel(pinnedVisit.status)}:`
                                    : `📍 Visit (${pinnedVisit.status}):`}
                                </strong>{' '}
                                {visitTimeLabel(pinnedVisit.scheduledAt)} ·{' '}
                                <span style={{ color: 'var(--sx-ink-secondary)' }}>
                                  {pinnedVisit.safeMeetSpot?.name ??
                                    pinnedVisit.customLocation?.label ??
                                    'Meetup Spot'}
                                </span>
                              </div>

                              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                {(pinnedVisit.status === 'PROPOSED' ||
                                  pinnedVisit.status === 'RESCHEDULED') &&
                                  pinnedVisit.proposedById !== session.user.id && (
                                    <button
                                      type="button"
                                      disabled={visitBusy}
                                      onClick={() =>
                                        void handleVisitAction(pinnedVisit.id, 'confirm')
                                      }
                                      style={{
                                        padding: '5px 10px',
                                        borderRadius: '7px',
                                        border: 'none',
                                        backgroundColor: 'var(--sx-success)',
                                        color: '#FFFFFF',
                                        fontSize: '12px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ✓ {t('dealsConfirm')}
                                    </button>
                                  )}

                                {pinnedVisit.status === 'CONFIRMED' && (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => handleExportVisitIcs(pinnedVisit)}
                                      style={{
                                        padding: '5px 10px',
                                        borderRadius: '7px',
                                        border: '1px solid var(--sx-brand-border)',
                                        backgroundColor: 'var(--sx-brand-soft)',
                                        color: 'var(--sx-brand)',
                                        fontSize: '12px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      📅 {t('dealsVisitAddToCalendar')}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => void handleShareSafetyTrip(pinnedVisit)}
                                      style={{
                                        padding: '5px 10px',
                                        borderRadius: '7px',
                                        border: '1px solid rgba(5, 150, 105, 0.45)',
                                        backgroundColor: 'rgba(5, 150, 105, 0.14)',
                                        color: 'var(--sx-success)',
                                        fontSize: '12px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      🛡️ {t('dealsVisitShareSafety')}
                                    </button>
                                  </>
                                )}

                                {(pinnedVisit.status === 'PROPOSED' ||
                                  pinnedVisit.status === 'RESCHEDULED' ||
                                  pinnedVisit.status === 'CONFIRMED') && (
                                  <button
                                    type="button"
                                    disabled={visitBusy}
                                    onClick={() =>
                                      void handleVisitAction(pinnedVisit.id, 'cancel')
                                    }
                                    style={{
                                      padding: '5px 9px',
                                      borderRadius: '7px',
                                      border: '1px solid rgba(220, 38, 38, 0.4)',
                                      backgroundColor: 'var(--sx-danger-soft)',
                                      color: 'var(--sx-danger)',
                                      fontSize: '12px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    {t('dealsCancel')}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Messages Stream */}
                    <div
                      ref={chatScrollRef}
                      className="sx-chat-messages"
                      style={{
                        padding: '18px 18px',
                        maxHeight: '440px',
                        minHeight: '260px',
                        overflowY: 'auto',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                        backgroundColor: 'var(--sx-surface)',
                      }}
                    >
                      {messages.length === 0 ? (
                        <div
                          style={{
                            color: 'var(--sx-ink-muted)',
                            fontSize: '13.5px',
                            textAlign: 'center',
                            padding: '24px',
                          }}
                        >
                          {t('dealsStartSafelyPrompt')}
                        </div>
                      ) : (
                        messages.map((msg) => {
                          const isMine = msg.senderId === session.user.id;
                          const isSystem = msg.type === 'SYSTEM';
                          const hasScamWarnings =
                            Array.isArray(msg.riskWarnings) && msg.riskWarnings.length > 0;
                          const imgUrls =
                            msg.type === 'IMAGE'
                              ? extractMessageImageUrls(msg)
                              : { thumb: null, full: null };
                          const isReadByCounterpart =
                            isMine && readCutoffMs > 0 && Date.parse(msg.createdAt) <= readCutoffMs;

                          if (isSystem && isMobileView && !isScamSystemMessage(msg)) {
                            return (
                              <div key={msg.id} className="sx-chat-system">
                                {msg.body}
                              </div>
                            );
                          }

                          if (isSystem) {
                            return (
                              <div
                                key={msg.id}
                                role="alert"
                                style={{
                                  padding: '13px 16px',
                                  borderRadius: '12px',
                                  backgroundColor: 'var(--sx-danger-soft)',
                                  border: '1.5px solid var(--sx-danger)',
                                  color: 'var(--sx-danger)',
                                }}
                              >
                                <div
                                  style={{
                                    fontSize: '11.5px',
                                    fontWeight: 800,
                                    textTransform: 'uppercase',
                                    letterSpacing: '0.04em',
                                    marginBottom: '4px',
                                  }}
                                >
                                  🛡️ {t('scamShieldTitle')}
                                </div>
                                <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                                  {msg.body ?? t('dealsScamBannerBody')}
                                </div>
                              </div>
                            );
                          }

                          return (
                            <div
                              key={msg.id}
                              className="sx-chat-msg"
                              data-mine={isMine}
                              style={{
                                alignSelf: isMine ? 'flex-end' : 'flex-start',
                                maxWidth: '84%',
                              }}
                            >
                              {hasScamWarnings && (
                                <div
                                  role="alert"
                                  style={{
                                    padding: '10px 12px',
                                    borderRadius: '10px',
                                    backgroundColor: 'rgba(217, 119, 6, 0.16)',
                                    border: '1.5px solid var(--sx-warning)',
                                    color: 'var(--sx-warning)',
                                    fontSize: '12.5px',
                                    fontWeight: 700,
                                    marginBottom: '6px',
                                  }}
                                >
                                  ⚠️ {t('scamShieldTitle')}:{' '}
                                  {msg.riskWarnings.map((w) => w.bannerText).join(' · ')}
                                </div>
                              )}

                              <div
                                className="sx-chat-bubble"
                                style={{
                                  padding: msg.type === 'IMAGE' ? '8px' : '10px 14px',
                                  borderRadius: '14px',
                                  backgroundColor: isMine
                                    ? 'var(--sx-brand)'
                                    : 'var(--sx-surface-elevated)',
                                  color: isMine ? '#FFFFFF' : 'var(--sx-ink)',
                                  border: isMine ? 'none' : '1px solid var(--sx-border)',
                                }}
                              >
                                {msg.type === 'IMAGE' && (
                                  <div style={{ marginBottom: msg.body ? '6px' : 0 }}>
                                    {imgUrls.thumb ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setLightboxImageUrl(imgUrls.full ?? imgUrls.thumb)
                                        }
                                        aria-label="Open full-size chat photo"
                                        style={{
                                          display: 'block',
                                          padding: 0,
                                          border: 'none',
                                          background: 'transparent',
                                          cursor: 'zoom-in',
                                          borderRadius: '10px',
                                          overflow: 'hidden',
                                        }}
                                      >
                                        <img
                                          src={imgUrls.thumb}
                                          alt={msg.body || 'Chat attachment'}
                                          style={{
                                            display: 'block',
                                            maxWidth: '260px',
                                            maxHeight: '240px',
                                            width: '100%',
                                            objectFit: 'cover',
                                            borderRadius: '10px',
                                          }}
                                        />
                                      </button>
                                    ) : (
                                      <div
                                        style={{
                                          padding: '10px 12px',
                                          borderRadius: '8px',
                                          backgroundColor: isMine
                                            ? 'rgba(255,255,255,0.16)'
                                            : 'var(--sx-surface)',
                                          fontSize: '12.5px',
                                          fontWeight: 600,
                                        }}
                                      >
                                        📷 Photo attachment (processing…)
                                      </div>
                                    )}
                                  </div>
                                )}

                                {msg.type === 'OFFER' && msg.offer && (
                                  <div
                                    style={{
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      backgroundColor: isMine
                                        ? 'rgba(255,255,255,0.16)'
                                        : 'var(--sx-surface)',
                                      marginBottom: msg.body ? '6px' : 0,
                                      fontSize: '13px',
                                      fontWeight: 700,
                                    }}
                                  >
                                    {isMobileView ? t('offerTitle') : '💰 Offer'}:{' '}
                                    {formatInr(msg.offer.amountInr)} (
                                    {offerStatusLabel(msg.offer.status)})
                                    {msg.offer.exchangeText && (
                                      <div style={{ fontSize: '12px', fontWeight: 500 }}>
                                        Swap note: {msg.offer.exchangeText}
                                      </div>
                                    )}
                                  </div>
                                )}

                                {msg.type === 'VISIT' && msg.visit && (
                                  <div
                                    style={{
                                      padding: '8px 10px',
                                      borderRadius: '8px',
                                      backgroundColor: isMine
                                        ? 'rgba(255,255,255,0.16)'
                                        : 'var(--sx-surface)',
                                      marginBottom: msg.body ? '6px' : 0,
                                      fontSize: '13px',
                                      fontWeight: 700,
                                    }}
                                  >
                                    {isMobileView ? t('dealsVisitScheduledTitle') : '📍 Visit'} (
                                    {visitStatusLabel(msg.visit.status)}):{' '}
                                    {visitTimeLabel(msg.visit.scheduledAt)}
                                  </div>
                                )}

                                {msg.body && (
                                  <div
                                    style={{
                                      fontSize: '14px',
                                      whiteSpace: 'pre-wrap',
                                      wordBreak: 'break-word',
                                      padding: msg.type === 'IMAGE' ? '4px 6px 2px' : 0,
                                    }}
                                  >
                                    {msg.body}
                                  </div>
                                )}
                              </div>

                              <div
                                className="sx-chat-meta"
                                style={{
                                  fontSize: '11px',
                                  color: 'var(--sx-ink-muted)',
                                  marginTop: '3px',
                                  display: 'flex',
                                  justifyContent: isMine ? 'flex-end' : 'flex-start',
                                  alignItems: 'center',
                                  gap: '5px',
                                }}
                              >
                                <span>
                                  {new Date(msg.createdAt).toLocaleTimeString([], {
                                    hour: isMobileView ? 'numeric' : '2-digit',
                                    minute: '2-digit',
                                  })}
                                </span>
                                {isMine && (
                                  <span
                                    title={isReadByCounterpart ? 'Read' : 'Sent'}
                                    aria-label={isReadByCounterpart ? 'Read' : 'Sent'}
                                    style={{
                                      fontWeight: 800,
                                      letterSpacing: '-0.08em',
                                      color: isReadByCounterpart
                                        ? 'var(--sx-brand)'
                                        : 'var(--sx-ink-muted)',
                                    }}
                                  >
                                    {isReadByCounterpart ? '✓✓' : '✓'}
                                  </span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}

                      {/* Live Typing Indicator Bubble */}
                      {counterpartTyping && (
                        <div
                          aria-live="polite"
                          style={{
                            alignSelf: 'flex-start',
                            padding: '8px 12px',
                            borderRadius: '12px',
                            backgroundColor: 'var(--sx-surface-elevated)',
                            border: '1px solid var(--sx-border)',
                            color: 'var(--sx-ink-muted)',
                            fontSize: '12.5px',
                            fontWeight: 700,
                          }}
                        >
                          {activeConversation.counterpart.displayName} · {t('dealsTypingLabel')}
                        </div>
                      )}
                    </div>

                    {/* Quick-Reply Chip Strip (Buyer vs Seller) */}
                    {activeConversation.canSendMessages !== false && (
                      <div
                        aria-label="Quick reply suggestions"
                        className="sx-scrollbar-hidden sx-chat-replies"
                        style={{
                          padding: '8px 16px',
                          borderTop: '1px solid var(--sx-border-subtle)',
                          backgroundColor: 'var(--sx-surface-subtle)',
                          display: 'flex',
                          gap: '7px',
                          overflowX: 'auto',
                          WebkitOverflowScrolling: 'touch',
                        }}
                      >
                        {quickReplies.map((chip) => (
                          <button
                            key={chip}
                            type="button"
                            disabled={sendingMessage || uploadingPhoto}
                            onClick={() => void sendTextMessage(chip)}
                            style={{
                              flexShrink: 0,
                              padding: '5px 11px',
                              borderRadius: '999px',
                              border: '1px solid var(--sx-brand-border)',
                              backgroundColor: 'var(--sx-brand-soft)',
                              color: 'var(--sx-brand)',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: sendingMessage ? 'not-allowed' : 'pointer',
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {chip}
                          </button>
                        ))}
                      </div>
                    )}

                    {isMobileView && activeConversation.canSendMessages === false && (
                      <div className="sx-chat-blocked">{t('dealsBlockedBanner')}</div>
                    )}

                    {/* Message Composer with Photo Attach */}
                    <form
                      onSubmit={(e) => void handleSendMessage(e)}
                      className="sx-chat-composer"
                      data-blocked={activeConversation.canSendMessages === false}
                      style={{
                        padding: '12px 16px',
                        borderTop: '1px solid var(--sx-border-subtle)',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                      }}
                    >
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handlePhotoFileChange(e)}
                        style={{ display: 'none' }}
                      />
                      <button
                        type="button"
                        aria-label="Attach photo"
                        title="Attach photo"
                        className="sx-chat-attach"
                        disabled={
                          uploadingPhoto ||
                          sendingMessage ||
                          activeConversation.canSendMessages === false
                        }
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '10px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          color: 'var(--sx-ink)',
                          fontSize: '15px',
                          cursor: uploadingPhoto ? 'wait' : 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        {isMobileView ? (
                          <SxIcon name={uploadingPhoto ? 'hourglass' : 'photo_camera'} size={24} />
                        ) : uploadingPhoto ? (
                          '⏳'
                        ) : (
                          '📷'
                        )}
                      </button>

                      <input
                        type="text"
                        maxLength={2000}
                        aria-label="Write a message"
                        placeholder={
                          uploadingPhoto ? t('statusLoading') : t('dealsTypeMessageHint')
                        }
                        value={messageDraft}
                        onChange={(e) => {
                          setMessageDraft(e.target.value);
                          emitTypingIndicator(e.target.value.trim().length > 0);
                        }}
                        disabled={
                          sendingMessage ||
                          uploadingPhoto ||
                          activeConversation.canSendMessages === false
                        }
                        style={{
                          flex: 1,
                          minWidth: 0,
                          padding: '11px 14px',
                          borderRadius: '10px',
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface)',
                          fontSize: '14px',
                          color: 'var(--sx-ink)',
                        }}
                      />
                      <button
                        type="submit"
                        disabled={
                          sendingMessage ||
                          uploadingPhoto ||
                          !messageDraft.trim() ||
                          activeConversation.canSendMessages === false
                        }
                        className="sx-chat-send"
                        aria-label={t('assistantSend')}
                        style={{
                          padding: '11px 18px',
                          borderRadius: '10px',
                          border: 'none',
                          backgroundColor:
                            sendingMessage || !messageDraft.trim()
                              ? 'var(--sx-ink-muted)'
                              : 'var(--sx-brand)',
                          color: '#FFFFFF',
                          fontSize: '14px',
                          fontWeight: 700,
                          cursor:
                            sendingMessage || !messageDraft.trim()
                              ? 'not-allowed'
                              : 'pointer',
                          flexShrink: 0,
                        }}
                      >
                        {isMobileView ? (
                          <SxIcon name="send" size={22} />
                        ) : sendingMessage ? (
                          t('statusLoading')
                        ) : (
                          t('assistantSend')
                        )}
                      </button>
                    </form>
                  </div>
                )}

                {/* ============================================================ */}
                {/* PANEL B: STRUCTURED OFFERS DRAWER                            */}
                {/* ============================================================ */}
                {activePanel === 'OFFERS' && (
                  <DealPanel
                    sheet={isMobileView}
                    label={t('offerTitle')}
                    onClose={() => setActivePanel('CHAT')}
                  >
                  <div style={{ padding: '20px' }}>
                    <h2 style={{ margin: '0 0 6px', fontSize: '17px', color: 'var(--sx-ink)' }}>
                      {t('offerTitle')}
                    </h2>
                    <p
                      className="sx-desktop-only"
                      style={{
                        margin: '0 0 16px',
                        fontSize: '13px',
                        color: 'var(--sx-ink-secondary)',
                      }}
                    >
                      Asking price:{' '}
                      <strong style={{ color: 'var(--sx-ink)' }}>
                        {activeConversation.listing.price.formatted ||
                          formatInr(activeConversation.listing.price.amountInr)}
                      </strong>
                      . Accepting an offer moves the deal stage to <code>AGREED</code>.
                    </p>

                    {/* Send Offer Form */}
                    <form
                      onSubmit={(e) => void handleCreateOffer(e)}
                      style={{
                        padding: '16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        border: '1px solid var(--sx-border)',
                        marginBottom: '18px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '13.5px',
                          fontWeight: 700,
                          color: 'var(--sx-ink)',
                          marginBottom: '8px',
                        }}
                      >
                        {t('offerSendTitle')}
                      </div>

                      {activeConversation.listing.price.amountInr > 0 && (
                        <div
                          style={{
                            display: 'flex',
                            gap: '6px',
                            flexWrap: 'wrap',
                            marginBottom: '10px',
                          }}
                        >
                          {[
                            { label: 'Asking Price', pct: 1 },
                            { label: '-5%', pct: 0.95 },
                            { label: '-10%', pct: 0.9 },
                            { label: '-15%', pct: 0.85 },
                          ].map((preset) => {
                            const val = Math.max(
                              1,
                              Math.round(
                                activeConversation.listing.price.amountInr * preset.pct,
                              ),
                            );
                            return (
                              <button
                                key={preset.label}
                                type="button"
                                onClick={() => setOfferAmountInput(String(val))}
                                style={{
                                  padding: '5px 10px',
                                  borderRadius: '999px',
                                  border: '1px solid var(--sx-brand-border)',
                                  backgroundColor: 'var(--sx-brand-soft)',
                                  color: 'var(--sx-brand)',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {preset.label} ({formatInr(val)})
                              </button>
                            );
                          })}
                        </div>
                      )}

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                          gap: '10px',
                          marginBottom: '10px',
                        }}
                      >
                        <input
                          type="number"
                          min={1}
                          step={1}
                          required
                          placeholder={t('dealsOfferAmountLabel')}
                          value={offerAmountInput}
                          onChange={(e) => setOfferAmountInput(e.target.value)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '14px',
                            fontWeight: 700,
                          }}
                        />
                        <input
                          type="text"
                          maxLength={500}
                          placeholder={t('dealsOfferNoteLabel')}
                          value={offerExchangeInput}
                          onChange={(e) => setOfferExchangeInput(e.target.value)}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '13.5px',
                          }}
                        />
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          maxLength={500}
                          placeholder={t('offerMessageHint')}
                          value={offerNoteInput}
                          onChange={(e) => setOfferNoteInput(e.target.value)}
                          style={{
                            flex: 1,
                            minWidth: '200px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '13.5px',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={offerBusy || !offerAmountInput.trim()}
                          style={{
                            padding: '10px 18px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor:
                              offerBusy || !offerAmountInput.trim()
                                ? 'var(--sx-ink-muted)'
                                : 'var(--sx-brand)',
                            color: '#FFFFFF',
                            fontSize: '13.5px',
                            fontWeight: 700,
                            cursor:
                              offerBusy || !offerAmountInput.trim()
                                ? 'not-allowed'
                                : 'pointer',
                          }}
                        >
                          {t('dealsOfferSend')}
                        </button>
                      </div>
                    </form>

                    {/* Offers History */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {offers.length === 0 ? (
                        <div style={{ color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
                          {t('offerEmptyState')}
                        </div>
                      ) : (
                        offers.map((offer) => {
                          const isSender = offer.senderId === session.user.id;
                          const isPending = offer.status === 'PENDING';
                          return (
                            <div
                              key={offer.id}
                              style={{
                                padding: '14px',
                                borderRadius: '12px',
                                border: isPending
                                  ? '1.5px solid var(--sx-brand)'
                                  : '1px solid var(--sx-border)',
                                backgroundColor: isPending
                                  ? 'var(--sx-brand-soft)'
                                  : 'var(--sx-surface)',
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
                                <div>
                                  <span
                                    style={{
                                      fontSize: '17px',
                                      fontWeight: 800,
                                      color: 'var(--sx-ink)',
                                    }}
                                  >
                                    {formatInr(offer.amountInr)}
                                  </span>
                                  <span
                                    style={{
                                      marginLeft: '8px',
                                      fontSize: '12px',
                                      color: 'var(--sx-ink-secondary)',
                                      fontWeight: 600,
                                    }}
                                  >
                                    by{' '}
                                    {isSender
                                      ? 'You'
                                      : activeConversation.counterpart.displayName}
                                  </span>
                                </div>
                                <span
                                  style={{
                                    padding: '3px 9px',
                                    borderRadius: '999px',
                                    backgroundColor: 'var(--sx-surface)',
                                    border: '1px solid var(--sx-border)',
                                    fontSize: '11.5px',
                                    fontWeight: 800,
                                    color: 'var(--sx-ink)',
                                  }}
                                >
                                  {offerStatusLabel(offer.status)}
                                </span>
                              </div>

                              {offer.exchangeText && (
                                <div
                                  style={{
                                    marginTop: '6px',
                                    fontSize: '12.5px',
                                    color: 'var(--sx-brand)',
                                    fontWeight: 600,
                                  }}
                                >
                                  🔄 Exchange Note: {offer.exchangeText}
                                </div>
                              )}
                              {offer.note && (
                                <div
                                  style={{
                                    marginTop: '4px',
                                    fontSize: '12.5px',
                                    color: 'var(--sx-ink-secondary)',
                                  }}
                                >
                                  Note: {offer.note}
                                </div>
                              )}

                              {isPending && (
                                <div
                                  style={{
                                    marginTop: '10px',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '8px',
                                  }}
                                >
                                  {!isSender ? (
                                    <>
                                      <button
                                        type="button"
                                        disabled={offerBusy}
                                        onClick={() =>
                                          void handleOfferDecision(offer.id, 'accept')
                                        }
                                        style={{
                                          padding: '7px 14px',
                                          borderRadius: '8px',
                                          border: 'none',
                                          backgroundColor: 'var(--sx-success)',
                                          color: '#FFFFFF',
                                          fontSize: '12.5px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ✓ {t('dealsOfferAccept')}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={offerBusy}
                                        onClick={() => {
                                          setCounteringOfferId(
                                            counteringOfferId === offer.id
                                              ? null
                                              : offer.id,
                                          );
                                          setCounterAmountInput(String(offer.amountInr));
                                        }}
                                        style={{
                                          padding: '7px 14px',
                                          borderRadius: '8px',
                                          border: '1px solid var(--sx-brand)',
                                          backgroundColor: 'var(--sx-surface)',
                                          color: 'var(--sx-brand)',
                                          fontSize: '12.5px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ⇄ {t('dealsOfferCounter')}
                                      </button>
                                      <button
                                        type="button"
                                        disabled={offerBusy}
                                        onClick={() =>
                                          void handleOfferDecision(offer.id, 'decline')
                                        }
                                        style={{
                                          padding: '7px 14px',
                                          borderRadius: '8px',
                                          border: '1px solid rgba(220, 38, 38, 0.45)',
                                          backgroundColor: 'var(--sx-danger-soft)',
                                          color: 'var(--sx-danger)',
                                          fontSize: '12.5px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ✕ {t('dealsOfferDecline')}
                                      </button>
                                    </>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={offerBusy}
                                      onClick={() =>
                                        void handleOfferDecision(offer.id, 'withdraw')
                                      }
                                      style={{
                                        padding: '7px 14px',
                                        borderRadius: '8px',
                                        border: '1px solid var(--sx-border)',
                                        backgroundColor: 'var(--sx-surface)',
                                        color: 'var(--sx-ink-secondary)',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      {t('dealsOfferWithdraw')}
                                    </button>
                                  )}
                                </div>
                              )}

                              {counteringOfferId === offer.id && (
                                <div
                                  style={{
                                    marginTop: '10px',
                                    padding: '10px',
                                    borderRadius: '8px',
                                    backgroundColor: 'var(--sx-surface)',
                                    border: '1px solid var(--sx-brand-border)',
                                    display: 'flex',
                                    flexWrap: 'wrap',
                                    gap: '8px',
                                  }}
                                >
                                  <input
                                    type="number"
                                    min={1}
                                    step={1}
                                    placeholder="Counter ₹ INR"
                                    value={counterAmountInput}
                                    onChange={(e) => setCounterAmountInput(e.target.value)}
                                    style={{
                                      width: '140px',
                                      padding: '7px 10px',
                                      borderRadius: '6px',
                                      border: '1px solid var(--sx-border)',
                                      backgroundColor: 'var(--sx-surface-subtle)',
                                      color: 'var(--sx-ink)',
                                      fontSize: '13px',
                                    }}
                                  />
                                  <input
                                    type="text"
                                    maxLength={500}
                                    placeholder="Optional exchange / counter note"
                                    value={counterExchangeInput}
                                    onChange={(e) => setCounterExchangeInput(e.target.value)}
                                    style={{
                                      flex: 1,
                                      minWidth: '170px',
                                      padding: '7px 10px',
                                      borderRadius: '6px',
                                      border: '1px solid var(--sx-border)',
                                      backgroundColor: 'var(--sx-surface-subtle)',
                                      color: 'var(--sx-ink)',
                                      fontSize: '13px',
                                    }}
                                  />
                                  <button
                                    type="button"
                                    disabled={offerBusy}
                                    onClick={() =>
                                      void handleOfferDecision(offer.id, 'counter')
                                    }
                                    style={{
                                      padding: '7px 14px',
                                      borderRadius: '6px',
                                      border: 'none',
                                      backgroundColor: 'var(--sx-brand)',
                                      color: '#FFFFFF',
                                      fontSize: '12.5px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Submit Counter
                                  </button>
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                  </DealPanel>
                )}

                {/* ============================================================ */}
                {/* PANEL C: VISIT SCHEDULING & SAFEMEETSPOT PICKER              */}
                {/* ============================================================ */}
                {activePanel === 'VISITS' && (
                  <DealPanel
                    sheet={isMobileView}
                    label={t('dealsScheduleVisit')}
                    onClose={() => setActivePanel('CHAT')}
                  >
                  <div style={{ padding: '20px' }}>
                    <h2 style={{ margin: '0 0 6px', fontSize: '17px', color: 'var(--sx-ink)' }}>
                      {t('dealsScheduleVisit')}
                    </h2>
                    <p
                      style={{
                        margin: '0 0 16px',
                        fontSize: '13px',
                        color: 'var(--sx-ink-secondary)',
                      }}
                    >
                      {t('dealsPrivacyHidden')}
                    </p>

                    {/* Propose Visit Form */}
                    <form
                      onSubmit={(e) => void handleProposeVisit(e)}
                      style={{
                        padding: '16px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        border: '1px solid var(--sx-border)',
                        marginBottom: '18px',
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          flexWrap: 'wrap',
                          gap: '8px',
                          marginBottom: '10px',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 700,
                            color: 'var(--sx-ink)',
                          }}
                        >
                          {t('dealsProposeSafeMeetVisit')}
                        </div>

                        {hasListingPublicPoint && (
                          <span
                            data-testid="safemeet-seller-area-pill"
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '5px',
                              padding: '4px 10px',
                              borderRadius: '999px',
                              backgroundColor: 'rgba(5, 150, 105, 0.12)',
                              border: '1px solid rgba(5, 150, 105, 0.35)',
                              color: 'var(--sx-success)',
                              fontSize: '11.5px',
                              fontWeight: 700,
                            }}
                          >
                            {isMobileView && listingLocalityLabel ? (
                              t('dealsSuggestedNearListing', { locality: listingLocalityLabel })
                            ) : (
                              <>
                                📍 Anchored to seller&apos;s listing area
                                {listingLocalityLabel ? ` · ${listingLocalityLabel}` : ''}
                              </>
                            )}
                          </span>
                        )}
                      </div>

                      <div
                        style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                          gap: '12px',
                          marginBottom: '12px',
                        }}
                      >
                        <div>
                          <label
                            htmlFor="visit-datetime"
                            style={{
                              display: 'block',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--sx-ink)',
                              marginBottom: '4px',
                            }}
                          >
                            Date &amp; Time (&ge; 15 min ahead)
                          </label>
                          <input
                            id="visit-datetime"
                            type="datetime-local"
                            required
                            value={visitScheduledLocal}
                            onChange={(e) => setVisitScheduledLocal(e.target.value)}
                            style={{
                              width: '100%',
                              boxSizing: 'border-box',
                              padding: '9px 10px',
                              borderRadius: '8px',
                              border: '1px solid var(--sx-border)',
                              backgroundColor: 'var(--sx-surface)',
                              color: 'var(--sx-ink)',
                              fontSize: '13.5px',
                            }}
                          />
                        </div>

                        <div>
                          <div
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--sx-ink)',
                              marginBottom: '4px',
                            }}
                          >
                            Meetup Spot Type
                          </div>
                          <div style={{ display: 'flex', gap: '8px' }}>
                            <button
                              type="button"
                              onClick={() => setVisitLocationMode('SAFE_SPOT')}
                              style={{
                                flex: 1,
                                padding: '9px 10px',
                                borderRadius: '8px',
                                border:
                                  visitLocationMode === 'SAFE_SPOT'
                                    ? '2px solid var(--sx-success)'
                                    : '1px solid var(--sx-border)',
                                backgroundColor:
                                  visitLocationMode === 'SAFE_SPOT'
                                    ? 'rgba(5, 150, 105, 0.14)'
                                    : 'var(--sx-surface)',
                                color: 'var(--sx-ink)',
                                fontSize: '12.5px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              🛡️ SafeMeetSpot ({safeMeetSpots.length})
                            </button>
                            <button
                              type="button"
                              onClick={() => setVisitLocationMode('CUSTOM')}
                              style={{
                                flex: 1,
                                padding: '9px 10px',
                                borderRadius: '8px',
                                border:
                                  visitLocationMode === 'CUSTOM'
                                    ? '2px solid var(--sx-brand)'
                                    : '1px solid var(--sx-border)',
                                backgroundColor:
                                  visitLocationMode === 'CUSTOM'
                                    ? 'var(--sx-brand-soft)'
                                    : 'var(--sx-surface)',
                                color: 'var(--sx-ink)',
                                fontSize: '12.5px',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              📌 Custom Landmark
                            </button>
                          </div>
                        </div>
                      </div>

                      {visitLocationMode === 'SAFE_SPOT' && safeMeetSpots.length > 0 ? (
                        <div style={{ marginBottom: '12px' }}>
                          <label
                            htmlFor="safe-meet-spot-select"
                            style={{
                              display: 'block',
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--sx-ink)',
                              marginBottom: '4px',
                            }}
                          >
                            Curated Public SafeMeetSpot
                          </label>
                          <select
                            id="safe-meet-spot-select"
                            value={selectedSafeSpotId}
                            onChange={(e) => setSelectedSafeSpotId(e.target.value)}
                            style={{
                              width: '100%',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              border: '1px solid var(--sx-border)',
                              backgroundColor: 'var(--sx-surface)',
                              color: 'var(--sx-ink)',
                              fontSize: '13.5px',
                            }}
                          >
                            {safeMeetSpots.map((spot) => (
                              <option key={spot.id} value={spot.id}>
                                {spot.name} [{spot.spotType}] — {spot.address}
                                {spot.hasCctv ? ' (CCTV)' : ''}
                                {spot.is24Hours ? ' (24x7)' : ''}
                              </option>
                            ))}
                          </select>
                        </div>
                      ) : (
                        <div style={{ marginBottom: '12px' }}>
                          <input
                            type="text"
                            maxLength={160}
                            placeholder="Enter public landmark (e.g. Metro Station, Mall, or Police Aid Post)"
                            value={customVisitLabel}
                            onChange={(e) => setCustomVisitLabel(e.target.value)}
                            style={{
                              width: '100%',
                              boxSizing: 'border-box',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              border: '1px solid var(--sx-border)',
                              backgroundColor: 'var(--sx-surface)',
                              color: 'var(--sx-ink)',
                              fontSize: '13.5px',
                            }}
                          />
                        </div>
                      )}

                      {/* AI-Suggested SafeMeetSpots Enrichment */}
                      <div
                        style={{
                          marginBottom: '12px',
                          padding: '10px 12px',
                          borderRadius: '10px',
                          backgroundColor: 'var(--sx-surface)',
                          border: '1px solid var(--sx-border-subtle)',
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '12px',
                              fontWeight: 700,
                              color: 'var(--sx-ink-secondary)',
                            }}
                          >
                            Need nearby public landmarks (Police Aid Post, Metro, Mall, Fuel)?
                          </span>
                          <button
                            type="button"
                            data-testid="ai-suggest-safemeet-btn"
                            disabled={aiSpotsLoading}
                            onClick={() => void handleSuggestAiSafeSpots()}
                            style={{
                              padding: '6px 12px',
                              borderRadius: '8px',
                              border: '1px solid var(--sx-brand-border)',
                              backgroundColor: 'var(--sx-brand-soft)',
                              color: 'var(--sx-brand)',
                              fontSize: '12px',
                              fontWeight: 700,
                              cursor: aiSpotsLoading ? 'wait' : 'pointer',
                            }}
                          >
                            {aiSpotsLoading
                              ? `✨ ${t('dealsFindingSafeMeetSpots')}`
                              : '✨ Suggest Safe Meet Spots with AI'}
                          </button>
                        </div>

                        {aiSpotsNotice && (
                          <div
                            style={{
                              marginTop: '6px',
                              fontSize: '11.5px',
                              color: 'var(--sx-ink-muted)',
                            }}
                          >
                            {aiSpotsNotice}
                          </div>
                        )}

                        {aiSuggestedSpots.length > 0 && (
                          <div
                            style={{
                              marginTop: '8px',
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                              gap: '8px',
                            }}
                          >
                            {aiSuggestedSpots.map((spot) => {
                              const formattedLabel = `${spot.name} (${spot.category})`;
                              const selected =
                                visitLocationMode === 'CUSTOM' &&
                                customVisitLabel === formattedLabel;
                              return (
                                <button
                                  key={spot.id}
                                  type="button"
                                  onClick={() => {
                                    setVisitLocationMode('CUSTOM');
                                    setCustomVisitLabel(formattedLabel);
                                  }}
                                  style={{
                                    textAlign: 'left',
                                    padding: '8px 10px',
                                    borderRadius: '8px',
                                    border: selected
                                      ? '2px solid var(--sx-brand)'
                                      : '1px solid var(--sx-border)',
                                    backgroundColor: selected
                                      ? 'var(--sx-brand-soft)'
                                      : 'var(--sx-surface-subtle)',
                                    cursor: 'pointer',
                                  }}
                                >
                                  <div
                                    style={{
                                      fontSize: '12px',
                                      fontWeight: 800,
                                      color: 'var(--sx-ink)',
                                    }}
                                  >
                                    {spot.name}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: '11px',
                                      fontWeight: 700,
                                      color: 'var(--sx-brand)',
                                      marginTop: '2px',
                                    }}
                                  >
                                    {spot.category}
                                  </div>
                                  <div
                                    style={{
                                      fontSize: '11px',
                                      color: 'var(--sx-ink-muted)',
                                      marginTop: '2px',
                                    }}
                                  >
                                    {spot.detail}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                        <input
                          type="text"
                          maxLength={500}
                          placeholder={t('dealsMeetingNotesLabel')}
                          value={visitNotesInput}
                          onChange={(e) => setVisitNotesInput(e.target.value)}
                          style={{
                            flex: 1,
                            minWidth: '200px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                            fontSize: '13.5px',
                          }}
                        />
                        <button
                          type="submit"
                          disabled={visitBusy}
                          style={{
                            padding: '10px 18px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor: visitBusy
                              ? 'var(--sx-ink-muted)'
                              : 'var(--sx-brand)',
                            color: '#FFFFFF',
                            fontSize: '13.5px',
                            fontWeight: 700,
                            cursor: visitBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {t('dealsProposeSafeMeetVisit')}
                        </button>
                      </div>
                    </form>

                    {/* Visits List + Confirm / Cancel / Complete + .ics & Safety Trip */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      {visits.length === 0 ? (
                        <div style={{ color: 'var(--sx-ink-muted)', fontSize: '13.5px' }}>
                          No visits scheduled for this deal yet.
                        </div>
                      ) : (
                        visits.map((visit) => {
                          const isProposer = visit.proposedById === session.user.id;
                          const canConfirm =
                            !isProposer &&
                            (visit.status === 'PROPOSED' ||
                              visit.status === 'RESCHEDULED');
                          const canCancel =
                            visit.status === 'PROPOSED' ||
                            visit.status === 'RESCHEDULED' ||
                            visit.status === 'CONFIRMED';
                          const canComplete = visit.status === 'CONFIRMED';
                          const showExactRevealed =
                            visit.status === 'CONFIRMED' &&
                            visit.exactLocationRevealed === true;

                          return (
                            <div
                              key={visit.id}
                              style={{
                                padding: '14px',
                                borderRadius: '12px',
                                border:
                                  visit.status === 'CONFIRMED'
                                    ? '1.5px solid var(--sx-success)'
                                    : '1px solid var(--sx-border)',
                                backgroundColor:
                                  visit.status === 'CONFIRMED'
                                    ? 'rgba(5, 150, 105, 0.1)'
                                    : 'var(--sx-surface)',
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
                                <div
                                  style={{
                                    fontSize: '15px',
                                    fontWeight: 800,
                                    color: 'var(--sx-ink)',
                                  }}
                                >
                                  🗓️ {visitTimeLabel(visit.scheduledAt)}
                                </div>
                                <span
                                  style={{
                                    padding: '3px 9px',
                                    borderRadius: '999px',
                                    backgroundColor: 'var(--sx-surface)',
                                    border: '1px solid var(--sx-border)',
                                    color: 'var(--sx-ink)',
                                    fontSize: '11.5px',
                                    fontWeight: 800,
                                  }}
                                >
                                  {visitStatusLabel(visit.status)}
                                </span>
                              </div>

                              <div
                                style={{
                                  marginTop: '6px',
                                  fontSize: '13px',
                                  color: 'var(--sx-ink-secondary)',
                                }}
                              >
                                {visit.safeMeetSpot ? (
                                  <>
                                    <strong style={{ color: 'var(--sx-ink)' }}>
                                      🛡️ SafeMeetSpot:
                                    </strong>{' '}
                                    {visit.safeMeetSpot.name} — {visit.safeMeetSpot.address}
                                  </>
                                ) : visit.customLocation ? (
                                  <>
                                    <strong style={{ color: 'var(--sx-ink)' }}>
                                      📌 Meetup Spot:
                                    </strong>{' '}
                                    {visit.customLocation.label}
                                  </>
                                ) : (
                                  'Meetup location pending'
                                )}
                              </div>

                              {visit.notes && (
                                <div
                                  style={{
                                    marginTop: '4px',
                                    fontSize: '12.5px',
                                    color: 'var(--sx-ink-muted)',
                                  }}
                                >
                                  Notes: {visit.notes}
                                </div>
                              )}

                              {showExactRevealed ? (
                                <div
                                  style={{
                                    marginTop: '10px',
                                    padding: '10px 12px',
                                    borderRadius: '8px',
                                    backgroundColor: 'rgba(5, 150, 105, 0.16)',
                                    border: '1px solid var(--sx-success)',
                                    color: 'var(--sx-success)',
                                    fontSize: '12.5px',
                                    fontWeight: 700,
                                  }}
                                >
                                  📍 {t('dealsPrivacyRevealed')}
                                  {visit.revealedPoint && (
                                    <span>
                                      :{' '}
                                      <code>
                                        {visit.revealedPoint.lat.toFixed(6)},{' '}
                                        {visit.revealedPoint.lng.toFixed(6)}
                                      </code>
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <div
                                  style={{
                                    marginTop: '8px',
                                    fontSize: '12px',
                                    color: 'var(--sx-ink-muted)',
                                  }}
                                >
                                  🔒 {t('dealsPrivacyHidden')}
                                </div>
                              )}

                              {(canConfirm || canCancel || canComplete) && (
                                <div
                                  style={{
                                    marginTop: '10px',
                                    display: 'flex',
                                    alignItems: 'center',
                                    flexWrap: 'wrap',
                                    gap: '8px',
                                  }}
                                >
                                  {canConfirm && (
                                    <>
                                      <label
                                        style={{
                                          display: 'inline-flex',
                                          alignItems: 'center',
                                          gap: '5px',
                                          fontSize: '12px',
                                          color: 'var(--sx-ink)',
                                          marginRight: '6px',
                                        }}
                                      >
                                        <input
                                          type="checkbox"
                                          checked={revealExactOnConfirm}
                                          onChange={(e) =>
                                            setRevealExactOnConfirm(e.target.checked)
                                          }
                                        />
                                        Reveal exact pin on confirm
                                      </label>
                                      <button
                                        type="button"
                                        disabled={visitBusy}
                                        onClick={() =>
                                          void handleVisitAction(visit.id, 'confirm')
                                        }
                                        style={{
                                          padding: '7px 14px',
                                          borderRadius: '8px',
                                          border: 'none',
                                          backgroundColor: 'var(--sx-success)',
                                          color: '#FFFFFF',
                                          fontSize: '12.5px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        ✓ {t('dealsVisitConfirm')}
                                      </button>
                                    </>
                                  )}

                                  {visit.status === 'CONFIRMED' && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => handleExportVisitIcs(visit)}
                                        style={{
                                          padding: '7px 13px',
                                          borderRadius: '8px',
                                          border: '1px solid var(--sx-brand-border)',
                                          backgroundColor: 'var(--sx-brand-soft)',
                                          color: 'var(--sx-brand)',
                                          fontSize: '12.5px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        📅 {t('dealsVisitAddToCalendar')}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => void handleShareSafetyTrip(visit)}
                                        style={{
                                          padding: '7px 13px',
                                          borderRadius: '8px',
                                          border: '1px solid rgba(5, 150, 105, 0.5)',
                                          backgroundColor: 'rgba(5, 150, 105, 0.14)',
                                          color: 'var(--sx-success)',
                                          fontSize: '12.5px',
                                          fontWeight: 700,
                                          cursor: 'pointer',
                                        }}
                                      >
                                        🛡️ {t('dealsVisitShareSafety')}
                                      </button>
                                    </>
                                  )}

                                  {canComplete && (
                                    <button
                                      type="button"
                                      disabled={visitBusy}
                                      onClick={() =>
                                        void handleVisitAction(visit.id, 'complete')
                                      }
                                      style={{
                                        padding: '7px 14px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        backgroundColor: 'var(--sx-brand)',
                                        color: '#FFFFFF',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      🏁 Complete Visit
                                    </button>
                                  )}

                                  {canCancel && (
                                    <button
                                      type="button"
                                      disabled={visitBusy}
                                      onClick={() =>
                                        void handleVisitAction(visit.id, 'cancel')
                                      }
                                      style={{
                                        padding: '7px 14px',
                                        borderRadius: '8px',
                                        border: '1px solid rgba(220, 38, 38, 0.45)',
                                        backgroundColor: 'var(--sx-danger-soft)',
                                        color: 'var(--sx-danger)',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      Cancel Visit
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                  </DealPanel>
                )}

                {/* ============================================================ */}
                {/* PANEL D: POST-DEAL 1–5★ VERIFIED REVIEW FORM                 */}
                {/* ============================================================ */}
                {(activePanel === 'REVIEW' ||
                  (isDealCompletedForReview && activePanel === 'CHAT' && !isMobileView)) && (
                  <DealPanel
                    sheet={isMobileView}
                    label={t('dealsReview')}
                    onClose={() => setActivePanel('CHAT')}
                  >
                  <div
                    style={{
                      padding: '20px',
                      borderTop: '1px solid var(--sx-border-subtle)',
                      backgroundColor: 'rgba(217, 119, 6, 0.1)',
                    }}
                  >
                    <h2
                      style={{
                        margin: '0 0 6px',
                        fontSize: '17px',
                        color: 'var(--sx-warning)',
                      }}
                    >
                      ⭐{' '}
                      {t('sellerReviewRateDealTitle', {
                        counterpartyName: activeConversation.counterpart.displayName,
                      })}
                    </h2>
                    <p
                      style={{
                        margin: '0 0 14px',
                        fontSize: '12.5px',
                        color: 'var(--sx-ink-secondary)',
                      }}
                    >
                      Available within 14 days of deal completion (editable once within 48
                      hours).
                    </p>

                    {submittedReview ? (
                      <div
                        style={{
                          padding: '14px',
                          borderRadius: '12px',
                          backgroundColor: 'rgba(5, 150, 105, 0.14)',
                          border: '1px solid rgba(5, 150, 105, 0.45)',
                          color: 'var(--sx-success)',
                          fontSize: '13.5px',
                        }}
                      >
                        <strong>✓ Submitted {submittedReview.rating}★ Review!</strong>{' '}
                        {submittedReview.comment ? `“${submittedReview.comment}”` : ''}
                      </div>
                    ) : (
                      <form onSubmit={(e) => void handleSubmitReview(e)}>
                        <div
                          role="radiogroup"
                          aria-label="Star rating 1 to 5"
                          style={{
                            display: 'flex',
                            gap: '8px',
                            marginBottom: '12px',
                            flexWrap: 'wrap',
                          }}
                        >
                          {([1, 2, 3, 4, 5] as const).map((star) => {
                            const active = star <= reviewRating;
                            return (
                              <button
                                key={star}
                                type="button"
                                onClick={() => setReviewRating(star)}
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '8px',
                                  border: active
                                    ? '2px solid var(--sx-warning)'
                                    : '1px solid var(--sx-border)',
                                  backgroundColor: active
                                    ? 'rgba(217, 119, 6, 0.18)'
                                    : 'var(--sx-surface)',
                                  color: active ? 'var(--sx-warning)' : 'var(--sx-ink)',
                                  fontSize: '15px',
                                  fontWeight: 800,
                                  cursor: 'pointer',
                                }}
                              >
                                {star}★
                              </button>
                            );
                          })}
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            flexWrap: 'wrap',
                            gap: '6px',
                            marginBottom: '12px',
                          }}
                        >
                          {localizedReviewTags.map((item) => {
                            const selected = reviewTags.includes(item.tag);
                            return (
                              <button
                                key={item.tag}
                                type="button"
                                onClick={() =>
                                  setReviewTags((prev) =>
                                    selected
                                      ? prev.filter((t) => t !== item.tag)
                                      : [...prev, item.tag],
                                  )
                                }
                                style={{
                                  padding: '6px 11px',
                                  borderRadius: '999px',
                                  border: selected
                                    ? '2px solid var(--sx-warning)'
                                    : '1px solid var(--sx-border)',
                                  backgroundColor: selected
                                    ? 'rgba(217, 119, 6, 0.18)'
                                    : 'var(--sx-surface)',
                                  color: 'var(--sx-ink)',
                                  fontSize: '12px',
                                  fontWeight: 700,
                                  cursor: 'pointer',
                                }}
                              >
                                {item.label}
                              </button>
                            );
                          })}
                        </div>

                        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                          <input
                            type="text"
                            maxLength={600}
                            placeholder={t('sellerReviewCommentHint')}
                            value={reviewComment}
                            onChange={(e) => setReviewComment(e.target.value)}
                            style={{
                              flex: 1,
                              minWidth: '200px',
                              padding: '10px 12px',
                              borderRadius: '8px',
                              border: '1px solid var(--sx-warning)',
                              backgroundColor: 'var(--sx-surface)',
                              color: 'var(--sx-ink)',
                              fontSize: '13.5px',
                            }}
                          />
                          <button
                            type="submit"
                            disabled={reviewBusy}
                            style={{
                              padding: '10px 18px',
                              borderRadius: '8px',
                              border: 'none',
                              backgroundColor: reviewBusy
                                ? 'var(--sx-ink-muted)'
                                : 'var(--sx-warning)',
                              color: '#FFFFFF',
                              fontSize: '13.5px',
                              fontWeight: 700,
                              cursor: reviewBusy ? 'not-allowed' : 'pointer',
                            }}
                          >
                            {reviewBusy ? t('statusLoading') : t('sellerReviewSubmitVerified')}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                  </DealPanel>
                )}
              </div>
            ) : null}
          </section>
        )}
      </div>

      {/* Full-Size Photo Lightbox Modal */}
      {lightboxImageUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Full-size chat photo preview"
          onClick={() => setLightboxImageUrl(null)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 200,
            backgroundColor: 'rgba(15, 23, 42, 0.86)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              position: 'relative',
              maxWidth: '92vw',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'flex-end',
              gap: '10px',
            }}
          >
            <button
              type="button"
              onClick={() => setLightboxImageUrl(null)}
              aria-label="Close photo preview"
              style={{
                padding: '8px 14px',
                borderRadius: '999px',
                border: '1px solid rgba(255,255,255,0.3)',
                backgroundColor: 'rgba(15, 23, 42, 0.85)',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✕ {t('actionClose')}
            </button>
            <img
              src={lightboxImageUrl}
              alt="Full-size chat attachment"
              style={{
                maxWidth: '92vw',
                maxHeight: '82vh',
                borderRadius: '12px',
                objectFit: 'contain',
                boxShadow: 'var(--sx-shadow-lg)',
              }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export default function DealsPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            padding: '32px',
            borderRadius: '16px',
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            color: 'var(--sx-ink-muted)',
            fontSize: '14px',
          }}
        >
          Loading Sell-Ox Deals, Offers &amp; Visits…
        </div>
      }
    >
      <DealsContent />
    </Suspense>
  );
}
