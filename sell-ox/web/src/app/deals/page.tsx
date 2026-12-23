'use client';

import type {
  ConversationDetailDto,
  ConversationRoleFilter,
  DealReviewDto,
  DealReviewTag,
  DealStage,
  ListingDetailDto,
  MarkConversationReadResponse,
  MessageDto,
  OfferActionResponse,
  OfferSummaryDto,
  ReviewRatingStars,
  SafeMeetSpotDto,
  SafeMeetSpotsResponse,
  VisitDto,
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
  type FormEvent,
} from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';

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
      return { bg: '#EFF6FF', fg: '#1E40AF', border: '#93C5FD' };
    case 'NEGOTIATING':
      return { bg: '#EEF2FF', fg: '#4338CA', border: '#A5B4FC' };
    case 'VISIT_SCHEDULED':
      return { bg: '#FFFBEB', fg: '#92400E', border: '#FCD34D' };
    case 'AGREED':
      return { bg: '#ECFDF5', fg: '#065F46', border: '#6EE7B7' };
    case 'COMPLETED':
      return { bg: '#DCFCE7', fg: '#166534', border: '#4ADE80' };
    case 'CANCELLED':
      return { bg: '#FEF2F2', fg: '#991B1B', border: '#FCA5A5' };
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

type ActiveSubPanel = 'CHAT' | 'OFFERS' | 'VISITS' | 'REVIEW';

function DealsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeConversationParam = searchParams?.get('c') ?? null;

  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [sessionChecked, setSessionChecked] = useState<boolean>(false);

  // Left pane: Inbox list
  const [roleTab, setRoleTab] = useState<ConversationRoleFilter>('all');
  const [conversations, setConversations] = useState<readonly ConversationDetailDto[]>([]);
  const [inboxLoading, setInboxLoading] = useState<boolean>(false);
  const [selectedId, setSelectedId] = useState<string | null>(activeConversationParam);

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

  const [activePanel, setActivePanel] = useState<ActiveSubPanel>('CHAT');
  const [workspaceLoading, setWorkspaceLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  // Message composer
  const [messageDraft, setMessageDraft] = useState<string>('');
  const [sendingMessage, setSendingMessage] = useState<boolean>(false);
  const lastMarkedReadIdRef = useRef<string | null>(null);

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

  useEffect(() => {
    setSession(readWebSession());
    setSessionChecked(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  // Sync URL ?c=<conversationId> into state
  useEffect(() => {
    if (activeConversationParam && activeConversationParam !== selectedId) {
      setSelectedId(activeConversationParam);
    }
  }, [activeConversationParam, selectedId]);

  const selectConversation = useCallback(
    (id: string) => {
      setSelectedId(id);
      setErrorMessage(null);
      setActionNotice(null);
      setSubmittedReview(null);
      setCounteringOfferId(null);
      router.replace(`/deals?c=${encodeURIComponent(id)}`, { scroll: false });
    },
    [router],
  );

  // Load conversations list
  const loadInbox = useCallback(
    async (silent = false) => {
      if (!session) return;
      if (!silent) setInboxLoading(true);
      try {
        const list = await apiFetch<ConversationDetailDto[]>('/v1/conversations', {
          query: { role: roleTab, limit: 30 },
        });
        setConversations(list);
        if (!selectedId && list.length > 0) {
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
    [session, roleTab, selectedId],
  );

  useEffect(() => {
    void loadInbox(false);
  }, [loadInbox]);

  // Mark latest message read when viewing a conversation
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

  // Initial load + 5-second live auto-refresh while a conversation is open
  useEffect(() => {
    if (!session || !selectedId) {
      setActiveConversation(null);
      setMessages([]);
      setOffers([]);
      setVisits([]);
      return;
    }

    void loadActiveWorkspace(selectedId, false);

    const interval = window.setInterval(() => {
      void loadActiveWorkspace(selectedId, true);
      void loadInbox(true);
    }, 5000);

    return () => window.clearInterval(interval);
  }, [session, selectedId, loadActiveWorkspace, loadInbox]);

  // Load nearby SafeMeetSpots around the listing's publicPoint when conversation changes
  const activeListingId = activeConversation?.listing.id ?? null;
  useEffect(() => {
    if (!activeListingId) return;
    let cancelled = false;

    const loadSpots = async () => {
      let lat = 8.5241;
      let lng = 76.9366;
      try {
        const listingDetail = await apiFetch<ListingDetailDto>(
          `/v1/listings/${activeListingId}`,
        );
        if (listingDetail?.publicPoint) {
          lat = listingDetail.publicPoint.lat;
          lng = listingDetail.publicPoint.lng;
        }
      } catch {
        // Fallback to Thiruvananthapuram default center
      }
      if (cancelled) return;
      setListingCoords({ lat, lng });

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
        }
      } catch {
        if (!cancelled) {
          setSafeMeetSpots([]);
        }
      }
    };

    void loadSpots();
    return () => {
      cancelled = true;
    };
  }, [activeListingId]);

  const handleSendMessage = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedId || !messageDraft.trim()) return;

    const bodyText = messageDraft.trim();
    setSendingMessage(true);
    setErrorMessage(null);

    try {
      const sent = await apiFetch<MessageDto>(
        `/v1/conversations/${selectedId}/messages`,
        {
          method: 'POST',
          body: {
            type: 'TEXT',
            body: bodyText,
            clientTempId: `web-${Date.now()}`,
          },
        },
      );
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
      await apiFetch<OfferActionResponse>(
        `/v1/conversations/${selectedId}/offers`,
        {
          method: 'POST',
          body: {
            amountInr,
            ...(offerNoteInput.trim() ? { note: offerNoteInput.trim() } : {}),
            ...(offerExchangeInput.trim()
              ? { exchangeText: offerExchangeInput.trim() }
              : {}),
          },
        },
      );
      setOfferAmountInput('');
      setOfferNoteInput('');
      setOfferExchangeInput('');
      setActionNotice(`Sent structured offer of ${formatInr(amountInr)}.`);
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
      setActionNotice('Inspection visit proposed! Exact listing location remains private until confirmed.');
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
          ? 'Visit CONFIRMED.'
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
      <div style={{ padding: '32px', color: '#475569', fontSize: '14px' }}>
        Loading Deals &amp; Chat hub…
      </div>
    );
  }

  if (!session) {
    const returnHref = activeConversationParam
      ? `/deals?c=${encodeURIComponent(activeConversationParam)}`
      : '/deals';
    return (
      <div
        style={{
          maxWidth: '620px',
          margin: '28px auto',
          padding: '32px',
          borderRadius: '18px',
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', color: '#0F172A' }}>
          Sign in to view your Deals, Offers &amp; Visits
        </h1>
        <p style={{ margin: '0 0 20px', fontSize: '14.5px', color: '#475569' }}>
          Negotiate structured INR offers, schedule CCTV-monitored SafeMeetSpot inspection
          visits, and chat safely with built-in Scam Shield warnings.
        </p>
        <Link
          href={`/login?from=${encodeURIComponent(returnHref)}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            padding: '12px 20px',
            borderRadius: '10px',
            backgroundColor: '#1E3A8A',
            color: '#FFFFFF',
            textDecoration: 'none',
            fontSize: '14.5px',
            fontWeight: 700,
          }}
        >
          Sign In with Phone OTP →
        </Link>
      </div>
    );
  }

  const currentStageIndex = activeConversation
    ? resolveTimelineIndex(activeConversation.dealStage)
    : 0;

  return (
    <div style={{ marginBottom: '28px' }}>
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
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', color: '#0F172A' }}>
            Deals Hub · Live Chat, Structured Offers &amp; Visits
          </h1>
          <div style={{ fontSize: '13px', color: '#475569' }}>
            Auto-syncing every 5s · Scam Shield active · Exact address hidden until visit is
            CONFIRMED
          </div>
        </div>
      </div>

      {errorMessage && (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
            fontSize: '13.5px',
            fontWeight: 600,
            marginBottom: '14px',
          }}
        >
          {errorMessage}
        </div>
      )}

      {actionNotice && !errorMessage && (
        <div
          role="status"
          style={{
            padding: '11px 14px',
            borderRadius: '10px',
            backgroundColor: '#ECFDF5',
            border: '1px solid #6EE7B7',
            color: '#065F46',
            fontSize: '13.5px',
            fontWeight: 600,
            marginBottom: '14px',
          }}
        >
          {actionNotice}
        </div>
      )}

      {/* Split-Pane Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(290px, 360px) minmax(0, 1fr)',
          gap: '16px',
          alignItems: 'start',
        }}
      >
        {/* ================================================================ */}
        {/* LEFT PANE: CONVERSATIONS INBOX                                   */}
        {/* ================================================================ */}
        <aside
          aria-label="Conversations Inbox"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            overflow: 'hidden',
          }}
        >
          {/* All / Buying / Selling Tabs */}
          <div
            role="tablist"
            aria-label="Filter conversations by role"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              padding: '10px',
              gap: '6px',
              backgroundColor: '#F8FAFC',
              borderBottom: '1px solid #E2E8F0',
            }}
          >
            {(
              [
                { key: 'all' as const, label: 'All' },
                { key: 'buyer' as const, label: 'Buying' },
                { key: 'seller' as const, label: 'Selling' },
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
                    border: active ? '1px solid #1E3A8A' : '1px solid #CBD5E1',
                    backgroundColor: active ? '#1E3A8A' : '#FFFFFF',
                    color: active ? '#FFFFFF' : '#334155',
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
            {inboxLoading && conversations.length === 0 ? (
              <div style={{ padding: '24px', color: '#64748B', fontSize: '13.5px' }}>
                Loading conversations…
              </div>
            ) : conversations.length === 0 ? (
              <div style={{ padding: '24px', color: '#64748B', fontSize: '13.5px' }}>
                <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>
                  No conversations in this tab yet
                </div>
                Open any listing and click <strong>Chat / Make Offer</strong> to start a
                protected deal thread.
              </div>
            ) : (
              conversations.map((conv) => {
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
                      borderBottom: '1px solid #F1F5F9',
                      borderLeft: isSelected
                        ? '4px solid #1E3A8A'
                        : '4px solid transparent',
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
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
                        backgroundColor: modeTheme.softBg,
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
                            color: '#0F172A',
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
                              backgroundColor: '#1E3A8A',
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
                          color: '#334155',
                          fontWeight: 600,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          marginTop: '2px',
                        }}
                      >
                        {conv.listing.title} ·{' '}
                        <strong style={{ color: '#0F172A' }}>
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
                            color: '#64748B',
                            fontWeight: 600,
                          }}
                        >
                          {isBuyer ? 'Buying' : 'Selling'}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* ================================================================ */}
        {/* RIGHT PANE: ACTIVE CONVERSATION, TIMELINE, OFFERS, VISITS        */}
        {/* ================================================================ */}
        <section
          aria-label="Active Deal Workspace"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            overflow: 'hidden',
          }}
        >
          {!selectedId || (!activeConversation && !workspaceLoading) ? (
            <div style={{ padding: '48px 28px', textAlign: 'center', color: '#475569' }}>
              <div style={{ fontSize: '17px', fontWeight: 700, color: '#0F172A' }}>
                Select a conversation to view chat, structured offers, and scheduled visits
              </div>
              <p style={{ margin: '8px 0 0', fontSize: '13.5px' }}>
                Choose a thread on the left or start one from any marketplace listing page.
              </p>
            </div>
          ) : workspaceLoading && !activeConversation ? (
            <div style={{ padding: '40px 28px', color: '#64748B', fontSize: '14px' }}>
              Loading deal workspace…
            </div>
          ) : activeConversation ? (
            <div>
              {/* Header: Listing + Counterpart + 5-Stage DealStage Timeline */}
              <div
                style={{
                  padding: '16px 20px',
                  backgroundColor: '#F8FAFC',
                  borderBottom: '1px solid #E2E8F0',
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
                    <div style={{ fontSize: '12px', color: '#64748B', fontWeight: 600 }}>
                      With <strong>{activeConversation.counterpart.displayName}</strong>
                      {activeConversation.counterpart.verifications.includes('PHONE') &&
                        ' · ✓ Phone Verified'}
                    </div>
                    <Link
                      href={`/listing/${activeConversation.listing.id}`}
                      style={{
                        fontSize: '16.5px',
                        fontWeight: 800,
                        color: '#0F172A',
                        textDecoration: 'none',
                      }}
                    >
                      {activeConversation.listing.title} —{' '}
                      <span style={{ color: '#047857' }}>
                        {activeConversation.listing.price.formatted ||
                          formatInr(activeConversation.listing.price.amountInr)}
                      </span>
                    </Link>
                  </div>

                  {activeConversation.dealStage === 'CANCELLED' && (
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '999px',
                        backgroundColor: '#FEF2F2',
                        border: '1px solid #FCA5A5',
                        color: '#991B1B',
                        fontSize: '12px',
                        fontWeight: 800,
                      }}
                    >
                      DEAL CANCELLED
                    </span>
                  )}
                </div>

                {/* 5-Stage DealStage Timeline Header: INQUIRY -> NEGOTIATING -> VISIT_SCHEDULED -> AGREED -> COMPLETED */}
                <ol
                  aria-label="5-stage DealStage progression"
                  style={{
                    listStyle: 'none',
                    margin: 0,
                    padding: 0,
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
                    gap: '6px',
                  }}
                >
                  {DEAL_TIMELINE_STEPS.map((st, idx) => {
                    const isCancelled = activeConversation.dealStage === 'CANCELLED';
                    const isReached = !isCancelled && idx <= currentStageIndex;
                    const isActive = !isCancelled && idx === currentStageIndex;
                    return (
                      <li
                        key={st.key}
                        style={{
                          padding: '7px 8px',
                          borderRadius: '8px',
                          textAlign: 'center',
                          fontSize: '11.5px',
                          fontWeight: 700,
                          backgroundColor: isActive
                            ? '#1E3A8A'
                            : isReached
                              ? '#DBEAFE'
                              : '#FFFFFF',
                          color: isActive
                            ? '#FFFFFF'
                            : isReached
                              ? '#1E3A8A'
                              : '#64748B',
                          border: isActive
                            ? '1px solid #1E3A8A'
                            : isReached
                              ? '1px solid #93C5FD'
                              : '1px solid #CBD5E1',
                        }}
                      >
                        {st.label}
                      </li>
                    );
                  })}
                </ol>

                {/* Sub-panel Switcher: Chat / Structured Offers / Visit Scheduling / Review */}
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '8px',
                    marginTop: '14px',
                  }}
                >
                  {(
                    [
                      { key: 'CHAT' as const, label: `💬 Live Chat (${messages.length})` },
                      {
                        key: 'OFFERS' as const,
                        label: `💰 Structured Offers (${offers.length})`,
                      },
                      {
                        key: 'VISITS' as const,
                        label: `📍 Visits & Safe Meet (${visits.length})`,
                      },
                      ...(isDealCompletedForReview
                        ? [{ key: 'REVIEW' as const, label: '⭐ Leave 1–5★ Review' }]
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
                          padding: '8px 13px',
                          borderRadius: '8px',
                          border: active ? '1.5px solid #0F172A' : '1px solid #CBD5E1',
                          backgroundColor: active ? '#0F172A' : '#FFFFFF',
                          color: active ? '#FFFFFF' : '#0F172A',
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

              {/* ============================================================ */}
              {/* PANEL A: LIVE CHAT + SCAM SHIELD + MESSAGE COMPOSER          */}
              {/* ============================================================ */}
              {activePanel === 'CHAT' && (
                <div>
                  <div
                    style={{
                      padding: '18px 20px',
                      maxHeight: '440px',
                      overflowY: 'auto',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    {messages.length === 0 ? (
                      <div style={{ color: '#64748B', fontSize: '13.5px', textAlign: 'center', padding: '24px' }}>
                        No messages yet. Say hello, ask a question, or send a structured INR
                        offer!
                      </div>
                    ) : (
                      messages.map((msg) => {
                        const isMine = msg.senderId === session.user.id;
                        const isSystem = msg.type === 'SYSTEM';
                        const hasScamWarnings =
                          Array.isArray(msg.riskWarnings) && msg.riskWarnings.length > 0;

                        if (isSystem) {
                          return (
                            <div
                              key={msg.id}
                              role="alert"
                              style={{
                                padding: '13px 16px',
                                borderRadius: '12px',
                                backgroundColor: '#FEF2F2',
                                border: '2px solid #DC2626',
                                color: '#7F1D1D',
                              }}
                            >
                              <div
                                style={{
                                  fontSize: '12px',
                                  fontWeight: 800,
                                  textTransform: 'uppercase',
                                  letterSpacing: '0.04em',
                                  color: '#B91C1C',
                                  marginBottom: '4px',
                                }}
                              >
                                🛡️ Sell-Ox Scam Shield &amp; System Safety Alert
                              </div>
                              <div style={{ fontSize: '13.5px', fontWeight: 700 }}>
                                {msg.body ?? 'Never pay advance deposits, scan UPI QR codes to receive money, or share OTPs.'}
                              </div>
                            </div>
                          );
                        }

                        return (
                          <div
                            key={msg.id}
                            style={{
                              alignSelf: isMine ? 'flex-end' : 'flex-start',
                              maxWidth: '80%',
                            }}
                          >
                            {hasScamWarnings && (
                              <div
                                role="alert"
                                style={{
                                  padding: '10px 12px',
                                  borderRadius: '10px',
                                  backgroundColor: '#FFFBEB',
                                  border: '2px solid #D97706',
                                  color: '#78350F',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  marginBottom: '6px',
                                }}
                              >
                                ⚠️ Scam Shield Warning:{' '}
                                {msg.riskWarnings.map((w) => w.bannerText).join(' · ')}
                              </div>
                            )}

                            <div
                              style={{
                                padding: '10px 14px',
                                borderRadius: '14px',
                                backgroundColor: isMine ? '#1E3A8A' : '#F1F5F9',
                                color: isMine ? '#FFFFFF' : '#0F172A',
                                border: isMine ? 'none' : '1px solid #CBD5E1',
                              }}
                            >
                              {msg.type === 'OFFER' && msg.offer && (
                                <div
                                  style={{
                                    padding: '8px 10px',
                                    borderRadius: '8px',
                                    backgroundColor: isMine
                                      ? 'rgba(255,255,255,0.14)'
                                      : '#FFFFFF',
                                    marginBottom: msg.body ? '6px' : 0,
                                    fontSize: '13px',
                                    fontWeight: 700,
                                  }}
                                >
                                  💰 Offer: {formatInr(msg.offer.amountInr)} ({msg.offer.status})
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
                                      ? 'rgba(255,255,255,0.14)'
                                      : '#FFFFFF',
                                    marginBottom: msg.body ? '6px' : 0,
                                    fontSize: '13px',
                                    fontWeight: 700,
                                  }}
                                >
                                  📍 Visit ({msg.visit.status}):{' '}
                                  {new Date(msg.visit.scheduledAt).toLocaleString()}
                                </div>
                              )}

                              {msg.body && (
                                <div style={{ fontSize: '14px', whiteSpace: 'pre-wrap' }}>
                                  {msg.body}
                                </div>
                              )}
                            </div>

                            <div
                              style={{
                                fontSize: '11px',
                                color: '#64748B',
                                marginTop: '3px',
                                textAlign: isMine ? 'right' : 'left',
                              }}
                            >
                              {new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Message Composer */}
                  <form
                    onSubmit={(e) => void handleSendMessage(e)}
                    style={{
                      padding: '14px 20px',
                      borderTop: '1px solid #E2E8F0',
                      backgroundColor: '#F8FAFC',
                      display: 'flex',
                      gap: '10px',
                    }}
                  >
                    <input
                      type="text"
                      maxLength={2000}
                      aria-label="Write a message"
                      placeholder="Write a message (never share OTPs or pay advance UPI transfers)…"
                      value={messageDraft}
                      onChange={(e) => setMessageDraft(e.target.value)}
                      disabled={sendingMessage || activeConversation.canSendMessages === false}
                      style={{
                        flex: 1,
                        padding: '11px 14px',
                        borderRadius: '10px',
                        border: '1px solid #94A3B8',
                        backgroundColor: '#FFFFFF',
                        fontSize: '14px',
                        color: '#0F172A',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={
                        sendingMessage ||
                        !messageDraft.trim() ||
                        activeConversation.canSendMessages === false
                      }
                      style={{
                        padding: '11px 20px',
                        borderRadius: '10px',
                        border: 'none',
                        backgroundColor:
                          sendingMessage || !messageDraft.trim() ? '#94A3B8' : '#1E3A8A',
                        color: '#FFFFFF',
                        fontSize: '14px',
                        fontWeight: 700,
                        cursor:
                          sendingMessage || !messageDraft.trim() ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {sendingMessage ? 'Sending…' : 'Send'}
                    </button>
                  </form>
                </div>
              )}

              {/* ============================================================ */}
              {/* PANEL B: STRUCTURED OFFERS DRAWER                            */}
              {/* ============================================================ */}
              {activePanel === 'OFFERS' && (
                <div style={{ padding: '20px' }}>
                  <h2 style={{ margin: '0 0 6px', fontSize: '17px', color: '#0F172A' }}>
                    Structured INR Offers &amp; Turn-Taking Negotiation
                  </h2>
                  <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569' }}>
                    Asking price:{' '}
                    <strong>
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
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      marginBottom: '18px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: '#0F172A',
                        marginBottom: '8px',
                      }}
                    >
                      Send New Structured Offer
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
                            Math.round(activeConversation.listing.price.amountInr * preset.pct),
                          );
                          return (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => setOfferAmountInput(String(val))}
                              style={{
                                padding: '5px 10px',
                                borderRadius: '999px',
                                border: '1px solid #93C5FD',
                                backgroundColor: '#EFF6FF',
                                color: '#1E3A8A',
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
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '10px',
                        marginBottom: '10px',
                      }}
                    >
                      <input
                        type="number"
                        min={1}
                        step={1}
                        required
                        placeholder="Offer amount in ₹ INR"
                        value={offerAmountInput}
                        onChange={(e) => setOfferAmountInput(e.target.value)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #94A3B8',
                          fontSize: '14px',
                          fontWeight: 700,
                        }}
                      />
                      <input
                        type="text"
                        maxLength={500}
                        placeholder="Optional exchange / swap proposal note"
                        value={offerExchangeInput}
                        onChange={(e) => setOfferExchangeInput(e.target.value)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #94A3B8',
                          fontSize: '13.5px',
                        }}
                      />
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        maxLength={500}
                        placeholder="Optional note (e.g. Ready for immediate pickup after inspection)"
                        value={offerNoteInput}
                        onChange={(e) => setOfferNoteInput(e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '220px',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #94A3B8',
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
                            offerBusy || !offerAmountInput.trim() ? '#94A3B8' : '#047857',
                          color: '#FFFFFF',
                          fontSize: '13.5px',
                          fontWeight: 700,
                          cursor:
                            offerBusy || !offerAmountInput.trim()
                              ? 'not-allowed'
                              : 'pointer',
                        }}
                      >
                        Send Offer
                      </button>
                    </div>
                  </form>

                  {/* Offers History + Inline Accept / Decline / Counter / Withdraw */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {offers.length === 0 ? (
                      <div style={{ color: '#64748B', fontSize: '13.5px' }}>
                        No structured offers in this conversation yet.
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
                                ? '1.5px solid #4338CA'
                                : '1px solid #CBD5E1',
                              backgroundColor: isPending ? '#EEF2FF' : '#FFFFFF',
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
                                    color: '#0F172A',
                                  }}
                                >
                                  {formatInr(offer.amountInr)}
                                </span>
                                <span
                                  style={{
                                    marginLeft: '8px',
                                    fontSize: '12px',
                                    color: '#475569',
                                    fontWeight: 600,
                                  }}
                                >
                                  by {isSender ? 'You' : activeConversation.counterpart.displayName}
                                </span>
                              </div>
                              <span
                                style={{
                                  padding: '3px 9px',
                                  borderRadius: '999px',
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #94A3B8',
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                  color: '#0F172A',
                                }}
                              >
                                {offer.status}
                              </span>
                            </div>

                            {offer.exchangeText && (
                              <div
                                style={{
                                  marginTop: '6px',
                                  fontSize: '12.5px',
                                  color: '#4338CA',
                                  fontWeight: 600,
                                }}
                              >
                                🔄 Exchange Note: {offer.exchangeText}
                              </div>
                            )}
                            {offer.note && (
                              <div style={{ marginTop: '4px', fontSize: '12.5px', color: '#334155' }}>
                                Note: {offer.note}
                              </div>
                            )}

                            {/* Inline Action Buttons */}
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
                                      onClick={() => void handleOfferDecision(offer.id, 'accept')}
                                      style={{
                                        padding: '7px 14px',
                                        borderRadius: '8px',
                                        border: 'none',
                                        backgroundColor: '#047857',
                                        color: '#FFFFFF',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ✓ Accept
                                    </button>
                                    <button
                                      type="button"
                                      disabled={offerBusy}
                                      onClick={() => {
                                        setCounteringOfferId(
                                          counteringOfferId === offer.id ? null : offer.id,
                                        );
                                        setCounterAmountInput(String(offer.amountInr));
                                      }}
                                      style={{
                                        padding: '7px 14px',
                                        borderRadius: '8px',
                                        border: '1px solid #4338CA',
                                        backgroundColor: '#FFFFFF',
                                        color: '#4338CA',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ⇄ Counter
                                    </button>
                                    <button
                                      type="button"
                                      disabled={offerBusy}
                                      onClick={() => void handleOfferDecision(offer.id, 'decline')}
                                      style={{
                                        padding: '7px 14px',
                                        borderRadius: '8px',
                                        border: '1px solid #FCA5A5',
                                        backgroundColor: '#FEF2F2',
                                        color: '#991B1B',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ✕ Decline
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={offerBusy}
                                    onClick={() => void handleOfferDecision(offer.id, 'withdraw')}
                                    style={{
                                      padding: '7px 14px',
                                      borderRadius: '8px',
                                      border: '1px solid #CBD5E1',
                                      backgroundColor: '#FFFFFF',
                                      color: '#334155',
                                      fontSize: '12.5px',
                                      fontWeight: 700,
                                      cursor: 'pointer',
                                    }}
                                  >
                                    Withdraw Offer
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
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #A5B4FC',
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
                                    width: '150px',
                                    padding: '7px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid #94A3B8',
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
                                    minWidth: '180px',
                                    padding: '7px 10px',
                                    borderRadius: '6px',
                                    border: '1px solid #94A3B8',
                                    fontSize: '13px',
                                  }}
                                />
                                <button
                                  type="button"
                                  disabled={offerBusy}
                                  onClick={() => void handleOfferDecision(offer.id, 'counter')}
                                  style={{
                                    padding: '7px 14px',
                                    borderRadius: '6px',
                                    border: 'none',
                                    backgroundColor: '#4338CA',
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
              )}

              {/* ============================================================ */}
              {/* PANEL C: VISIT SCHEDULING & SAFEMEETSPOT PICKER              */}
              {/* ============================================================ */}
              {activePanel === 'VISITS' && (
                <div style={{ padding: '20px' }}>
                  <h2 style={{ margin: '0 0 6px', fontSize: '17px', color: '#0F172A' }}>
                    Inspection Visit Scheduling &amp; Public SafeMeetSpots
                  </h2>
                  <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#475569' }}>
                    Meet at curated CCTV-covered public landmarks, metro stations, malls, or
                    police aid posts. Exact seller location is strictly suppressed until a visit
                    is <strong>CONFIRMED</strong>.
                  </p>

                  {/* Propose Visit Form */}
                  <form
                    onSubmit={(e) => void handleProposeVisit(e)}
                    style={{
                      padding: '16px',
                      borderRadius: '12px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #CBD5E1',
                      marginBottom: '18px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: '#0F172A',
                        marginBottom: '10px',
                      }}
                    >
                      Propose Inspection Visit
                    </div>

                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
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
                            border: '1px solid #94A3B8',
                            fontSize: '13.5px',
                          }}
                        />
                      </div>

                      <div>
                        <div
                          style={{
                            fontSize: '12px',
                            fontWeight: 700,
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
                                  ? '2px solid #047857'
                                  : '1px solid #CBD5E1',
                              backgroundColor:
                                visitLocationMode === 'SAFE_SPOT' ? '#ECFDF5' : '#FFFFFF',
                              color: '#0F172A',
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
                                  ? '2px solid #1E3A8A'
                                  : '1px solid #CBD5E1',
                              backgroundColor:
                                visitLocationMode === 'CUSTOM' ? '#EFF6FF' : '#FFFFFF',
                              color: '#0F172A',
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
                            border: '1px solid #94A3B8',
                            backgroundColor: '#FFFFFF',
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
                          placeholder="Enter public landmark (e.g. Technopark Phase-1 Main Gate Security Aid Post)"
                          value={customVisitLabel}
                          onChange={(e) => setCustomVisitLabel(e.target.value)}
                          style={{
                            width: '100%',
                            boxSizing: 'border-box',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: '1px solid #94A3B8',
                            fontSize: '13.5px',
                          }}
                        />
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <input
                        type="text"
                        maxLength={500}
                        placeholder="Optional visit notes (e.g. Bringing mechanic for test drive)"
                        value={visitNotesInput}
                        onChange={(e) => setVisitNotesInput(e.target.value)}
                        style={{
                          flex: 1,
                          minWidth: '220px',
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #94A3B8',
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
                          backgroundColor: visitBusy ? '#94A3B8' : '#1E3A8A',
                          color: '#FFFFFF',
                          fontSize: '13.5px',
                          fontWeight: 700,
                          cursor: visitBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Propose Visit
                      </button>
                    </div>
                  </form>

                  {/* Visits List + Confirm / Cancel / Complete + CONFIRMED-only exactLocationRevealed invariant */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {visits.length === 0 ? (
                      <div style={{ color: '#64748B', fontSize: '13.5px' }}>
                        No visits scheduled for this deal yet.
                      </div>
                    ) : (
                      visits.map((visit) => {
                        const isProposer = visit.proposedById === session.user.id;
                        const canConfirm =
                          !isProposer &&
                          (visit.status === 'PROPOSED' || visit.status === 'RESCHEDULED');
                        const canCancel =
                          visit.status === 'PROPOSED' ||
                          visit.status === 'RESCHEDULED' ||
                          visit.status === 'CONFIRMED';
                        const canComplete = visit.status === 'CONFIRMED';

                        // STRICT PRIVACY INVARIANT: exactLocationRevealed notice ONLY when CONFIRMED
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
                                  ? '1.5px solid #047857'
                                  : '1px solid #CBD5E1',
                              backgroundColor:
                                visit.status === 'CONFIRMED' ? '#ECFDF5' : '#FFFFFF',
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
                              <div style={{ fontSize: '15px', fontWeight: 800, color: '#0F172A' }}>
                                🗓️ {new Date(visit.scheduledAt).toLocaleString()}
                              </div>
                              <span
                                style={{
                                  padding: '3px 9px',
                                  borderRadius: '999px',
                                  backgroundColor: '#FFFFFF',
                                  border: '1px solid #94A3B8',
                                  fontSize: '11.5px',
                                  fontWeight: 800,
                                }}
                              >
                                {visit.status}
                              </span>
                            </div>

                            <div style={{ marginTop: '6px', fontSize: '13px', color: '#334155' }}>
                              {visit.safeMeetSpot ? (
                                <>
                                  <strong>🛡️ SafeMeetSpot:</strong> {visit.safeMeetSpot.name} —{' '}
                                  {visit.safeMeetSpot.address}
                                </>
                              ) : visit.customLocation ? (
                                <>
                                  <strong>📌 Meetup Spot:</strong> {visit.customLocation.label}
                                </>
                              ) : (
                                'Meetup location pending'
                              )}
                            </div>

                            {visit.notes && (
                              <div style={{ marginTop: '4px', fontSize: '12.5px', color: '#475569' }}>
                                Notes: {visit.notes}
                              </div>
                            )}

                            {/* STRICT CONFIRMED-ONLY exactLocationRevealed notice */}
                            {showExactRevealed ? (
                              <div
                                style={{
                                  marginTop: '10px',
                                  padding: '10px 12px',
                                  borderRadius: '8px',
                                  backgroundColor: '#DCFCE7',
                                  border: '1px solid #16A34A',
                                  color: '#14532D',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                }}
                              >
                                📍 Exact Listing Location Revealed (Visit CONFIRMED)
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
                                  color: '#64748B',
                                }}
                              >
                                🔒 Exact listing pin remains hidden until visit status is{' '}
                                <code>CONFIRMED</code>.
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
                                        color: '#0F172A',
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
                                        backgroundColor: '#047857',
                                        color: '#FFFFFF',
                                        fontSize: '12.5px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      ✓ Confirm Visit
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
                                      backgroundColor: '#1E3A8A',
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
                                      border: '1px solid #FCA5A5',
                                      backgroundColor: '#FEF2F2',
                                      color: '#991B1B',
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
              )}

              {/* ============================================================ */}
              {/* PANEL D: POST-DEAL 1–5★ VERIFIED REVIEW FORM                 */}
              {/* ============================================================ */}
              {(activePanel === 'REVIEW' ||
                (isDealCompletedForReview && activePanel === 'CHAT')) && (
                <div
                  style={{
                    padding: '20px',
                    borderTop: '1px solid #E2E8F0',
                    backgroundColor: '#FFFBEB',
                  }}
                >
                  <h2 style={{ margin: '0 0 6px', fontSize: '17px', color: '#78350F' }}>
                    ⭐ Verified Post-Deal Review for {activeConversation.counterpart.displayName}
                  </h2>
                  <p style={{ margin: '0 0 14px', fontSize: '12.5px', color: '#92400E' }}>
                    Available within 14 days of deal completion (editable once within 48 hours).
                  </p>

                  {submittedReview ? (
                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        backgroundColor: '#ECFDF5',
                        border: '1px solid #6EE7B7',
                        color: '#065F46',
                        fontSize: '13.5px',
                      }}
                    >
                      <strong>
                        ✓ Submitted {submittedReview.rating}★ Review!
                      </strong>{' '}
                      {submittedReview.comment ? `“${submittedReview.comment}”` : ''}
                    </div>
                  ) : (
                    <form onSubmit={(e) => void handleSubmitReview(e)}>
                      <div
                        role="radiogroup"
                        aria-label="Star rating 1 to 5"
                        style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}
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
                                  ? '2px solid #D97706'
                                  : '1px solid #CBD5E1',
                                backgroundColor: active ? '#FEF3C7' : '#FFFFFF',
                                color: '#78350F',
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
                        {REVIEW_TAG_OPTIONS.map((item) => {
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
                                  ? '2px solid #B45309'
                                  : '1px solid #CBD5E1',
                                backgroundColor: selected ? '#FEF3C7' : '#FFFFFF',
                                color: '#78350F',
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
                          placeholder="Share how the handover went (optional, up to 600 chars)…"
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          style={{
                            flex: 1,
                            minWidth: '220px',
                            padding: '10px 12px',
                            borderRadius: '8px',
                            border: '1px solid #F59E0B',
                            backgroundColor: '#FFFFFF',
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
                            backgroundColor: reviewBusy ? '#94A3B8' : '#B45309',
                            color: '#FFFFFF',
                            fontSize: '13.5px',
                            fontWeight: 700,
                            cursor: reviewBusy ? 'not-allowed' : 'pointer',
                          }}
                        >
                          {reviewBusy ? 'Submitting…' : 'Submit Verified Review'}
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </section>
      </div>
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
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            color: '#475569',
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
