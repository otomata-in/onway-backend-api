'use client';

import type {
  ConversationDetailDto,
  FairPriceBand,
  ListingDetailDto,
  ListingQuestionDto,
  ListingQuestionsListResponse,
  ModeKey,
  PartnerQuoteDto,
  PartnerQuotesResponse,
  PartnerType,
  PriceInsightDto,
  WatchRemoveResponse,
  WatchUpsertResponse,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  blockUser,
  formatCompactInr,
  formatInr,
  readCompareIds,
  readWebSession,
  submitUserReport,
  subscribeCompareIds,
  subscribeWebSession,
  toggleCompareId,
  type ReportReason,
  type SubmitUserReportResponse,
  type WebAuthSession,
} from '../lib/consumerApi';

const REPORT_REASON_OPTIONS: readonly {
  readonly value: ReportReason;
  readonly label: string;
}[] = [
  { value: 'SCAM', label: 'Scam / Fraud' },
  { value: 'PROHIBITED_ITEM', label: 'Prohibited / Illegal Item' },
  { value: 'OFFENSIVE', label: 'Offensive / Inappropriate Content' },
  { value: 'MISLEADING', label: 'Misleading / Fake Details' },
  { value: 'WRONG_CATEGORY', label: 'Wrong Category' },
  { value: 'DUPLICATE', label: 'Duplicate Listing' },
  { value: 'ALREADY_SOLD', label: 'Already Sold' },
  { value: 'OTHER', label: 'Other' },
];

export interface ListingInteractiveActionsProps {
  readonly listingId: string;
  readonly publicCode: string;
  readonly modeKey: ModeKey;
  readonly title: string;
  readonly askingPriceInr: number;
  readonly localityName: string;
  readonly district: string;
  readonly state: string;
  readonly sellerId: string;
  readonly sellerDisplayName: string;
  readonly initialFairPriceBand?: FairPriceBand | null;
}

function defaultPartnerTypeForMode(modeKey: ModeKey): PartnerType {
  if (modeKey === 'motors') {
    return 'VEHICLE_INSPECTION';
  }
  if (modeKey === 'real_estate') {
    return 'PROPERTY_LEGAL_CHECK';
  }
  return 'MOVERS';
}

function getAskAiQuickChips(modeKey: ModeKey): readonly string[] {
  switch (modeKey) {
    case 'real_estate':
      return [
        'Is this price fair for this area?',
        'What legal & title docs should I verify?',
        'Estimate registration & stamp duty',
      ];
    case 'motors':
      return [
        'Is this price fair for the year & km?',
        'What should I check during inspection?',
        'Estimate RC transfer & insurance cost',
      ];
    case 'gadgets':
      return [
        'Is this a good deal vs market price?',
        'What hardware & battery checks to run?',
        'How to verify warranty & serial number?',
      ];
    case 'free':
      return [
        'Draft a polite pickup request message',
        'What should I check before pickup?',
        'Suggest a safe public handover spot',
      ];
    default:
      return [
        'Is this asking price fair locally?',
        'What should I inspect before buying?',
        'Help me draft a polite counter-offer',
      ];
  }
}

function tomorrowIsoDateInput(): string {
  const dt = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return dt.toISOString().slice(0, 10);
}

export function ListingInteractiveActions({
  listingId,
  publicCode,
  modeKey,
  title,
  askingPriceInr,
  localityName,
  district,
  state,
  sellerId,
  sellerDisplayName,
  initialFairPriceBand = null,
}: ListingInteractiveActionsProps) {
  const theme = MODE_THEMES[modeKey] ?? MODE_THEMES.all;

  // Session & Compare state
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Watchlist state
  const [isWatched, setIsWatched] = useState<boolean>(false);
  const [watchBusy, setWatchBusy] = useState<boolean>(false);
  const [watchMessage, setWatchMessage] = useState<string | null>(null);

  // Chat / Make Offer state
  const [initialMessage, setInitialMessage] = useState<string>('');
  const [chatBusy, setChatBusy] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Report Ad & Block Seller state
  const [reportModalOpen, setReportModalOpen] = useState<boolean>(false);
  const [reportReason, setReportReason] = useState<ReportReason>('SCAM');
  const [reportDetails, setReportDetails] = useState<string>('');
  const [reportBusy, setReportBusy] = useState<boolean>(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportResult, setReportResult] =
    useState<SubmitUserReportResponse | null>(null);
  const [blockBusy, setBlockBusy] = useState<boolean>(false);
  const [sellerBlocked, setSellerBlocked] = useState<boolean>(false);
  const [blockError, setBlockError] = useState<string | null>(null);

  // Live Fair-Price IQR Insight state
  const [priceInsight, setPriceInsight] = useState<PriceInsightDto | null>(null);
  const [insightLoading, setInsightLoading] = useState<boolean>(false);

  // Public Q&A state
  const [questions, setQuestions] = useState<readonly ListingQuestionDto[]>([]);
  const [questionsTotal, setQuestionsTotal] = useState<number>(0);
  const [questionsLoading, setQuestionsLoading] = useState<boolean>(false);
  const [newQuestionBody, setNewQuestionBody] = useState<string>('');
  const [askAnonymous, setAskAnonymous] = useState<boolean>(false);
  const [askBusy, setAskBusy] = useState<boolean>(false);
  const [qaError, setQaError] = useState<string | null>(null);
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [answeringId, setAnsweringId] = useState<string | null>(null);

  // Partner Quote Estimator state
  const [partnerType, setPartnerType] = useState<PartnerType>(() =>
    defaultPartnerTypeForMode(modeKey),
  );
  const [pickupLocality, setPickupLocality] = useState<string>(localityName);
  const [pickupDistrict, setPickupDistrict] = useState<string>(district);
  const [dropoffLocality, setDropoffLocality] = useState<string>('Kakkanad Infopark');
  const [dropoffDistrict, setDropoffDistrict] = useState<string>(district);
  const [preferredDate, setPreferredDate] = useState<string>(() =>
    tomorrowIsoDateInput(),
  );
  const [quoteNotes, setQuoteNotes] = useState<string>('');
  const [quotes, setQuotes] = useState<readonly PartnerQuoteDto[]>([]);
  const [quoteBusy, setQuoteBusy] = useState<boolean>(false);
  const [quoteError, setQuoteError] = useState<string | null>(null);

  const isOwner = Boolean(session?.user.id && session.user.id === sellerId);
  const inCompare = compareIds.includes(listingId);
  const askAiChips = useMemo(() => getAskAiQuickChips(modeKey), [modeKey]);

  const navigateTo = useCallback((href: string) => {
    if (typeof window !== 'undefined') {
      window.location.assign(href);
    }
  }, []);

  useEffect(() => {
    setSession(readWebSession());
    setCompareIds(readCompareIds());
    const unsubAuth = subscribeWebSession(() => setSession(readWebSession()));
    const unsubCmp = subscribeCompareIds(() => setCompareIds(readCompareIds()));
    return () => {
      unsubAuth();
      unsubCmp();
    };
  }, []);

  // Load viewer watch context (if signed in), Fair-Price IQR insight, and Public Q&A
  useEffect(() => {
    let cancelled = false;

    const loadInsight = async () => {
      setInsightLoading(true);
      try {
        const res = await apiFetch<PriceInsightDto>(
          `/v1/listings/${encodeURIComponent(listingId)}/price-insight`,
          { auth: false },
        );
        if (!cancelled) {
          setPriceInsight(res);
        }
      } catch {
        // Fallback to SSR initialFairPriceBand when API is offline
      } finally {
        if (!cancelled) {
          setInsightLoading(false);
        }
      }
    };

    const loadQuestions = async () => {
      setQuestionsLoading(true);
      try {
        const res = await apiFetch<ListingQuestionsListResponse>(
          `/v1/listings/${encodeURIComponent(listingId)}/questions`,
          { auth: false, query: { limit: 20 } },
        );
        if (!cancelled) {
          setQuestions(res.items);
          setQuestionsTotal(res.totalCount);
        }
      } catch {
        // Offline or empty
      } finally {
        if (!cancelled) {
          setQuestionsLoading(false);
        }
      }
    };

    void loadInsight();
    void loadQuestions();

    return () => {
      cancelled = true;
    };
  }, [listingId]);

  useEffect(() => {
    let cancelled = false;
    if (!session) {
      setIsWatched(false);
      return () => {
        cancelled = true;
      };
    }

    const loadViewerWatchState = async () => {
      try {
        const detail = await apiFetch<ListingDetailDto>(
          `/v1/listings/${encodeURIComponent(listingId)}`,
        );
        if (!cancelled && detail.viewerContext) {
          setIsWatched(detail.viewerContext.isWatched);
        }
      } catch {
        // Ignore viewer context error
      }
    };

    void loadViewerWatchState();
    return () => {
      cancelled = true;
    };
  }, [listingId, session]);

  const handleToggleWatch = async () => {
    setWatchMessage(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      navigateTo(`/login?from=${encodeURIComponent(`/listing/${listingId}`)}`);
      return;
    }

    setWatchBusy(true);
    try {
      if (isWatched) {
        await apiFetch<WatchRemoveResponse>(
          `/v1/watchlist/${encodeURIComponent(listingId)}`,
          { method: 'DELETE' },
        );
        setIsWatched(false);
        setWatchMessage('Removed from Watchlist');
      } else {
        const saved = await apiFetch<WatchUpsertResponse>(
          `/v1/watchlist/${encodeURIComponent(listingId)}`,
          { method: 'PUT' },
        );
        setIsWatched(true);
        setWatchMessage(
          `Saved! Tracking drops from ${formatInr(saved.priceAtWatchInr)}`,
        );
      }
    } catch (err) {
      setWatchMessage(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not update watchlist right now.',
      );
    } finally {
      setWatchBusy(false);
    }
  };

  const handleToggleCompare = () => {
    const next = toggleCompareId(listingId);
    setCompareIds(next);
  };

  const handleOpenReportModal = () => {
    setReportError(null);
    setBlockError(null);
    setReportModalOpen(true);
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      navigateTo(`/login?from=/listing/${encodeURIComponent(listingId)}`);
      return;
    }

    setReportBusy(true);
    try {
      const trimmed = reportDetails.trim();
      const res = await submitUserReport({
        targetType: 'LISTING',
        targetId: listingId,
        reason: reportReason,
        ...(trimmed.length > 0 ? { details: trimmed } : {}),
      });
      setReportResult(res);
    } catch (err) {
      setReportError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not submit report right now. Please try again.',
      );
    } finally {
      setReportBusy(false);
    }
  };

  const handleBlockSeller = async () => {
    if (!sellerId) {
      return;
    }
    setBlockError(null);
    setBlockBusy(true);
    try {
      await blockUser(sellerId, 'Reported inappropriate listing');
      setSellerBlocked(true);
    } catch (err) {
      setBlockError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not block seller right now.',
      );
    } finally {
      setBlockBusy(false);
    }
  };

  const handleStartConversation = async () => {
    setChatError(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      navigateTo(`/login?from=${encodeURIComponent(`/listing/${listingId}`)}`);
      return;
    }
    if (currentSession.user.id === sellerId) {
      setChatError('You are the owner of this listing.');
      return;
    }

    setChatBusy(true);
    try {
      const trimmed = initialMessage.trim();
      const conv = await apiFetch<ConversationDetailDto>('/v1/conversations', {
        method: 'POST',
        body: {
          listingId,
          ...(trimmed.length > 0 ? { initialMessage: trimmed } : {}),
        },
      });
      navigateTo(`/deals?c=${encodeURIComponent(conv.id)}`);
    } catch (err) {
      setChatError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Unable to start conversation. Verify phone sign-in and try again.',
      );
    } finally {
      setChatBusy(false);
    }
  };

  const handleAskQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQaError(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      navigateTo(`/login?from=${encodeURIComponent(`/listing/${listingId}`)}`);
      return;
    }
    const trimmed = newQuestionBody.trim();
    if (trimmed.length < 5) {
      setQaError('Question must be at least 5 characters.');
      return;
    }

    setAskBusy(true);
    try {
      const created = await apiFetch<ListingQuestionDto>(
        `/v1/listings/${encodeURIComponent(listingId)}/questions`,
        {
          method: 'POST',
          body: {
            body: trimmed,
            isAnonymous: askAnonymous,
          },
        },
      );
      setQuestions((prev) => [created, ...prev]);
      setQuestionsTotal((prev) => prev + 1);
      setNewQuestionBody('');
    } catch (err) {
      setQaError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not submit your question.',
      );
    } finally {
      setAskBusy(false);
    }
  };

  const handleAnswerQuestion = async (questionId: string) => {
    setQaError(null);
    const draft = (answerDrafts[questionId] ?? '').trim();
    if (draft.length < 2) {
      setQaError('Answer must be at least 2 characters.');
      return;
    }
    setAnsweringId(questionId);
    try {
      const updated = await apiFetch<ListingQuestionDto>(
        `/v1/questions/${encodeURIComponent(questionId)}/answer`,
        {
          method: 'POST',
          body: { answer: draft },
        },
      );
      setQuestions((prev) =>
        prev.map((q) => (q.id === questionId ? updated : q)),
      );
      setAnswerDrafts((prev) => {
        const copy = { ...prev };
        delete copy[questionId];
        return copy;
      });
    } catch (err) {
      setQaError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not post answer.',
      );
    } finally {
      setAnsweringId(null);
    }
  };

  const handleRequestPartnerQuotes = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuoteError(null);
    const currentSession = readWebSession();
    if (!currentSession) {
      navigateTo(`/login?from=${encodeURIComponent(`/listing/${listingId}`)}`);
      return;
    }

    const isoDate = preferredDate
      ? new Date(`${preferredDate}T10:00:00.000Z`).toISOString()
      : new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    setQuoteBusy(true);
    try {
      const body =
        partnerType === 'MOVERS'
          ? {
              partnerType,
              listingId,
              pickupLocation: {
                localityName: pickupLocality.trim() || localityName,
                district: pickupDistrict.trim() || district,
                state,
              },
              dropoffLocation: {
                localityName: dropoffLocality.trim() || 'City Center',
                district: dropoffDistrict.trim() || district,
                state,
              },
              preferredDate: isoDate,
              ...(quoteNotes.trim() ? { notes: quoteNotes.trim() } : {}),
            }
          : {
              partnerType,
              listingId,
              serviceLocation: {
                localityName,
                district,
                state,
              },
              preferredDate: isoDate,
              ...(quoteNotes.trim() ? { notes: quoteNotes.trim() } : {}),
            };

      const res = await apiFetch<PartnerQuotesResponse>('/v1/partners/quotes', {
        method: 'POST',
        body,
      });
      setQuotes(res.quotes);
    } catch (err) {
      setQuoteError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Unable to fetch partner quotes right now.',
      );
    } finally {
      setQuoteBusy(false);
    }
  };

  // Compute IQR gauge metrics from live `priceInsight` or SSR `initialFairPriceBand`
  const gaugeData = useMemo(() => {
    const p25 =
      priceInsight && !priceInsight.suppressed && priceInsight.p25Inr !== null
        ? priceInsight.p25Inr
        : initialFairPriceBand?.bandMinInr ?? null;
    const p75 =
      priceInsight && !priceInsight.suppressed && priceInsight.p75Inr !== null
        ? priceInsight.p75Inr
        : initialFairPriceBand?.bandMaxInr ?? null;
    const median =
      priceInsight && !priceInsight.suppressed && priceInsight.medianInr !== null
        ? priceInsight.medianInr
        : initialFairPriceBand?.medianInr ?? null;
    if (p25 === null || p75 === null || p75 <= 0) {
      return null;
    }

    const domainMin = Math.max(0, Math.min(askingPriceInr, p25) * 0.85);
    const domainMax = Math.max(askingPriceInr, p75) * 1.15;
    const span = Math.max(1, domainMax - domainMin);
    const toPct = (val: number) =>
      Math.min(100, Math.max(0, ((val - domainMin) / span) * 100));

    return {
      p25,
      p75,
      median,
      bandLeftPct: toPct(p25),
      bandWidthPct: Math.max(4, toPct(p75) - toPct(p25)),
      medianPct: median !== null ? toPct(median) : null,
      askingPct: toPct(askingPriceInr),
      verdict: priceInsight?.verdict ?? initialFairPriceBand?.verdict ?? 'UNKNOWN',
      sampleCount:
        priceInsight?.sampleCount ?? initialFairPriceBand?.comparableCount ?? 0,
      radiusKm: priceInsight?.radiusKm ?? initialFairPriceBand?.radiusKm ?? 15,
      windowDays:
        priceInsight?.windowDays ?? initialFairPriceBand?.windowDays ?? 60,
      deltaPct: priceInsight?.deltaPct ?? initialFairPriceBand?.deltaPct ?? null,
      summary:
        priceInsight?.summaryText ??
        initialFairPriceBand?.explanation ??
        'Comparative neighbourhood IQR pricing insight.',
    };
  }, [askingPriceInr, initialFairPriceBand, priceInsight]);

  return (
    <div
      data-testid="listing-interactive-actions"
      style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}
    >
      {/* 1. Primary Action Bar: Watchlist, Compare, Chat / Make Offer, Seller Link */}
      <section
        aria-label="Interactive Listing Actions"
        style={{
          backgroundColor: '#FFFFFF',
          border: `1px solid ${theme.border}`,
          borderRadius: '16px',
          padding: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '10px',
          }}
        >
          <span
            style={{
              fontSize: '12px',
              fontWeight: 800,
              padding: '4px 10px',
              borderRadius: '999px',
              backgroundColor: theme.softBg,
              color: theme.accent,
              border: `1px solid ${theme.border}`,
            }}
          >
            {theme.label} · {publicCode}
          </span>

          <Link
            href={`/seller/${encodeURIComponent(sellerId)}`}
            style={{
              fontSize: '13px',
              fontWeight: 700,
              color: '#5B3FC0',
              textDecoration: 'underline',
            }}
          >
            Seller: {sellerDisplayName} →
          </Link>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
          <button
            type="button"
            onClick={() => void handleToggleWatch()}
            disabled={watchBusy}
            aria-pressed={isWatched}
            style={{
              flex: '1 1 150px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: `1px solid ${isWatched ? '#DC2626' : '#CBD5E1'}`,
              backgroundColor: isWatched ? '#FEF2F2' : '#F8FAFC',
              color: isWatched ? '#B91C1C' : '#0F172A',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: watchBusy ? 'wait' : 'pointer',
            }}
          >
            {watchBusy
              ? 'Updating…'
              : isWatched
                ? '♥ Saved in Watchlist'
                : '♡ Save to Watchlist'}
          </button>

          <button
            type="button"
            onClick={handleToggleCompare}
            aria-pressed={inCompare}
            style={{
              flex: '1 1 140px',
              padding: '10px 14px',
              borderRadius: '10px',
              border: `1px solid ${inCompare ? '#4338CA' : '#CBD5E1'}`,
              backgroundColor: inCompare ? '#EEF2FF' : '#F8FAFC',
              color: inCompare ? '#4338CA' : '#0F172A',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {inCompare ? '✓ In Compare' : '+ Compare'}
          </button>

          {compareIds.length >= 2 ? (
            <Link
              href={`/compare?ids=${encodeURIComponent(compareIds.join(','))}`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '10px 14px',
                borderRadius: '10px',
                backgroundColor: '#4338CA',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '13px',
                fontWeight: 700,
              }}
            >
              Compare Now ({compareIds.length})
            </Link>
          ) : null}
        </div>

        {watchMessage ? (
          <div
            role="status"
            style={{ fontSize: '12.5px', color: '#047857', fontWeight: 600 }}
          >
            {watchMessage}
          </div>
        ) : null}

        {/* Listing-Scoped Ask AI Quick Chips */}
        <div
          data-testid="ask-ai-listing-strip"
          style={{
            padding: '12px 14px',
            borderRadius: '12px',
            backgroundColor: '#F5F3FF',
            border: '1px solid #DDD6FE',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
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
                fontSize: '12.5px',
                fontWeight: 800,
                color: '#4C1D95',
              }}
            >
              ✨ Ask AI about this listing
            </span>
            <Link
              href={`/assistant?listingId=${encodeURIComponent(listingId)}&listingTitle=${encodeURIComponent(title)}`}
              style={{
                fontSize: '12px',
                fontWeight: 700,
                color: '#5B3FC0',
                textDecoration: 'underline',
              }}
            >
              Open AI Assistant →
            </Link>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
            {askAiChips.map((prompt) => (
              <Link
                key={prompt}
                href={`/assistant?listingId=${encodeURIComponent(listingId)}&listingTitle=${encodeURIComponent(title)}&q=${encodeURIComponent(prompt)}`}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  padding: '6px 11px',
                  borderRadius: '999px',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #C4B5FD',
                  color: '#4C1D95',
                  fontSize: '12px',
                  fontWeight: 700,
                  textDecoration: 'none',
                }}
              >
                {prompt}
              </Link>
            ))}
          </div>
        </div>

        {/* Chat / Make Offer Launcher */}
        {isOwner ? (
          <div
            style={{
              padding: '12px',
              borderRadius: '10px',
              backgroundColor: '#F1F5F9',
              fontSize: '13px',
              color: '#334155',
            }}
          >
            You own <strong>{title}</strong>. Manage offers in{' '}
            <Link href="/deals" style={{ color: '#5B3FC0', fontWeight: 700 }}>
              Deals &amp; Chat
            </Link>{' '}
            or edit in{' '}
            <Link href="/me" style={{ color: '#5B3FC0', fontWeight: 700 }}>
              My Account
            </Link>
            .
          </div>
        ) : (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              paddingTop: '8px',
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <label
              htmlFor={`chat-msg-${listingId}`}
              style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}
            >
              Start Encrypted Chat or Send an Offer
            </label>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              <input
                id={`chat-msg-${listingId}`}
                type="text"
                value={initialMessage}
                onChange={(e) => setInitialMessage(e.target.value)}
                placeholder={`Hi ${sellerDisplayName}, is this still available?`}
                maxLength={500}
                style={{
                  flex: '1 1 200px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13.5px',
                }}
              />
              <button
                type="button"
                onClick={() => void handleStartConversation()}
                disabled={chatBusy}
                style={{
                  padding: '10px 18px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: '#7459D9',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 800,
                  cursor: chatBusy ? 'wait' : 'pointer',
                }}
              >
                {chatBusy
                  ? 'Opening Chat…'
                  : session
                    ? 'Chat / Make Offer'
                    : 'Sign In to Chat / Make Offer'}
              </button>
            </div>
            {chatError ? (
              <div
                role="alert"
                style={{ fontSize: '12.5px', color: '#B91C1C', fontWeight: 600 }}
              >
                {chatError}
              </div>
            ) : null}

            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                paddingTop: '8px',
                borderTop: '1px dashed #E2E8F0',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '12px', color: '#64748B' }}>
                See something suspicious or prohibited?
              </span>
              <button
                type="button"
                data-testid="report-ad-button"
                onClick={handleOpenReportModal}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: reportResult
                    ? '1px solid #FCA5A5'
                    : '1px solid #E2E8F0',
                  backgroundColor: reportResult ? '#FEF2F2' : '#FFFFFF',
                  color: reportResult ? '#991B1B' : '#475569',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {reportResult ? '✓ Ad Reported' : '🚩 Report Ad'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Compact Report Ad Modal */}
      {reportModalOpen && !isOwner ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-ad-modal-title"
          data-testid="report-ad-modal"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setReportModalOpen(false);
            }
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '16px',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '460px',
              maxHeight: '90vh',
              overflowY: 'auto',
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              border: '1px solid #CBD5E1',
              padding: '20px 22px',
              boxShadow: '0 20px 45px rgba(15, 23, 42, 0.25)',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
              }}
            >
              <h3
                id="report-ad-modal-title"
                style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0F172A' }}
              >
                🚩 Report Ad
              </h3>
              <button
                type="button"
                aria-label="Close report modal"
                onClick={() => setReportModalOpen(false)}
                style={{
                  padding: '5px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#F8FAFC',
                  color: '#334155',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>

            {!session ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                }}
              >
                <p style={{ margin: 0, fontSize: '13.5px', color: '#334155', lineHeight: 1.5 }}>
                  Please sign in to report <strong>{title}</strong> so our Trust &amp; Safety team can
                  review it and hide it from your feed.
                </p>
                <Link
                  href={`/login?from=/listing/${encodeURIComponent(listingId)}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '10px 16px',
                    borderRadius: '10px',
                    backgroundColor: '#7459D9',
                    color: '#FFFFFF',
                    fontSize: '13.5px',
                    fontWeight: 800,
                    textDecoration: 'none',
                  }}
                >
                  Sign In to Report Ad →
                </Link>
              </div>
            ) : reportResult ? (
              <div
                data-testid="report-ad-confirmation"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '12px',
                }}
              >
                <div
                  role="status"
                  style={{
                    padding: '14px',
                    borderRadius: '12px',
                    backgroundColor: '#ECFDF5',
                    border: '1px solid #6EE7B7',
                    color: '#065F46',
                    fontSize: '13.5px',
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Report received — this listing has been hidden from your feed.</strong>
                  {reportResult.quarantined ? (
                    <div style={{ marginTop: '6px', fontWeight: 700, color: '#92400E' }}>
                      This ad has been temporarily suspended for safety review.
                    </div>
                  ) : null}
                </div>

                {sellerId ? (
                  <div
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '10px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ fontSize: '12.5px', color: '#334155' }}>
                      Want to stop seeing ads or messages from{' '}
                      <strong>{sellerDisplayName}</strong>?
                    </div>
                    {sellerBlocked ? (
                      <span
                        role="status"
                        style={{
                          padding: '6px 12px',
                          borderRadius: '8px',
                          backgroundColor: '#FEF2F2',
                          border: '1px solid #FCA5A5',
                          color: '#991B1B',
                          fontSize: '12.5px',
                          fontWeight: 800,
                        }}
                      >
                        ✓ Seller Blocked
                      </span>
                    ) : (
                      <button
                        type="button"
                        data-testid="block-seller-button"
                        disabled={blockBusy}
                        onClick={() => void handleBlockSeller()}
                        style={{
                          padding: '7px 14px',
                          borderRadius: '8px',
                          border: '1px solid #DC2626',
                          backgroundColor: '#DC2626',
                          color: '#FFFFFF',
                          fontSize: '12.5px',
                          fontWeight: 800,
                          cursor: blockBusy ? 'wait' : 'pointer',
                        }}
                      >
                        {blockBusy ? 'Blocking…' : 'Block Seller'}
                      </button>
                    )}
                  </div>
                ) : null}

                {blockError ? (
                  <div
                    role="alert"
                    style={{ fontSize: '12.5px', color: '#B91C1C', fontWeight: 600 }}
                  >
                    {blockError}
                  </div>
                ) : null}

                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    style={{
                      padding: '8px 16px',
                      borderRadius: '9px',
                      border: 'none',
                      backgroundColor: '#0F172A',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={(e) => void handleSubmitReport(e)}
                style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
              >
                <div style={{ fontSize: '12.5px', color: '#475569' }}>
                  Select the reason for reporting <strong>{title}</strong> ({publicCode}):
                </div>

                <div
                  role="radiogroup"
                  aria-label="Report reason"
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                    gap: '8px',
                  }}
                >
                  {REPORT_REASON_OPTIONS.map((opt) => {
                    const selected = reportReason === opt.value;
                    return (
                      <label
                        key={opt.value}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px',
                          padding: '9px 11px',
                          borderRadius: '10px',
                          border: selected ? '1.5px solid #DC2626' : '1px solid #CBD5E1',
                          backgroundColor: selected ? '#FEF2F2' : '#FFFFFF',
                          color: selected ? '#991B1B' : '#0F172A',
                          fontSize: '12.5px',
                          fontWeight: selected ? 800 : 600,
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="radio"
                          name="reportReason"
                          value={opt.value}
                          checked={selected}
                          onChange={() => setReportReason(opt.value)}
                        />
                        <span>{opt.label}</span>
                      </label>
                    );
                  })}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                  <label
                    htmlFor={`report-details-${listingId}`}
                    style={{ fontSize: '12.5px', fontWeight: 700, color: '#334155' }}
                  >
                    Additional details (optional)
                  </label>
                  <textarea
                    id={`report-details-${listingId}`}
                    rows={3}
                    maxLength={1000}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Share any context that helps our Trust & Safety team review faster…"
                    style={{
                      padding: '9px 11px',
                      borderRadius: '10px',
                      border: '1px solid #CBD5E1',
                      fontSize: '13px',
                      resize: 'vertical',
                    }}
                  />
                </div>

                {reportError ? (
                  <div
                    role="alert"
                    style={{ fontSize: '12.5px', color: '#B91C1C', fontWeight: 600 }}
                  >
                    {reportError}
                  </div>
                ) : null}

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'flex-end',
                    gap: '8px',
                    paddingTop: '4px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setReportModalOpen(false)}
                    style={{
                      padding: '9px 14px',
                      borderRadius: '9px',
                      border: '1px solid #CBD5E1',
                      backgroundColor: '#F8FAFC',
                      color: '#334155',
                      fontSize: '13px',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportBusy}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '9px',
                      border: 'none',
                      backgroundColor: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '13px',
                      fontWeight: 800,
                      cursor: reportBusy ? 'wait' : 'pointer',
                    }}
                  >
                    {reportBusy ? 'Submitting…' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      ) : null}

      {/* 2. Live Fair-Price IQR Gauge */}
      <section
        aria-labelledby="live-fair-price-iqr-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '20px',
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
          <h2
            id="live-fair-price-iqr-heading"
            style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}
          >
            Live Fair-Price IQR Market Gauge
          </h2>
          {insightLoading ? (
            <span style={{ fontSize: '12px', color: '#64748B' }}>
              Refreshing local comps…
            </span>
          ) : gaugeData ? (
            <span
              style={{
                fontSize: '11.5px',
                fontWeight: 700,
                padding: '3px 9px',
                borderRadius: '999px',
                backgroundColor: '#EFF6FF',
                color: '#1E40AF',
              }}
            >
              {gaugeData.sampleCount} comps · {gaugeData.radiusKm}km ·{' '}
              {gaugeData.windowDays}d
            </span>
          ) : null}
        </div>

        {gaugeData ? (
          <div style={{ marginTop: '14px' }}>
            <div
              style={{
                position: 'relative',
                height: '18px',
                borderRadius: '999px',
                backgroundColor: '#E2E8F0',
                overflow: 'visible',
              }}
              aria-label={`Asking ${formatInr(askingPriceInr)} vs IQR P25 ${formatInr(gaugeData.p25)} to P75 ${formatInr(gaugeData.p75)}`}
            >
              {/* P25..P75 Interquartile Band */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  bottom: 0,
                  left: `${gaugeData.bandLeftPct}%`,
                  width: `${gaugeData.bandWidthPct}%`,
                  backgroundColor: '#6EE7B7',
                  borderRadius: '999px',
                  border: '1px solid #059669',
                }}
              />
              {/* Median Tick */}
              {gaugeData.medianPct !== null ? (
                <div
                  title={`Local Median: ${formatInr(gaugeData.median)}`}
                  style={{
                    position: 'absolute',
                    top: '-3px',
                    bottom: '-3px',
                    left: `${gaugeData.medianPct}%`,
                    width: '3px',
                    backgroundColor: '#065F46',
                  }}
                />
              ) : null}
              {/* Asking Price Marker */}
              <div
                title={`This Listing: ${formatInr(askingPriceInr)}`}
                style={{
                  position: 'absolute',
                  top: '-4px',
                  left: `calc(${gaugeData.askingPct}% - 8px)`,
                  width: '16px',
                  height: '26px',
                  borderRadius: '6px',
                  backgroundColor: '#7459D9',
                  border: '2px solid #FFFFFF',
                  boxShadow: '0 1px 4px rgba(15,23,42,0.35)',
                }}
              />
            </div>

            <div
              style={{
                marginTop: '10px',
                display: 'flex',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '12.5px',
                color: '#334155',
              }}
            >
              <span>
                P25: <strong>{formatCompactInr(gaugeData.p25)}</strong>
              </span>
              {gaugeData.median !== null ? (
                <span>
                  Median: <strong>{formatCompactInr(gaugeData.median)}</strong>
                </span>
              ) : null}
              <span>
                P75: <strong>{formatCompactInr(gaugeData.p75)}</strong>
              </span>
              <span style={{ color: '#5B3FC0', fontWeight: 700 }}>
                Asking: {formatCompactInr(askingPriceInr)}
                {gaugeData.deltaPct !== null
                  ? ` (${gaugeData.deltaPct > 0 ? '+' : ''}${gaugeData.deltaPct.toFixed(1)}%)`
                  : ''}
              </span>
            </div>

            <p
              style={{
                margin: '10px 0 0',
                fontSize: '13px',
                color: '#475569',
              }}
            >
              {gaugeData.summary}
            </p>
          </div>
        ) : (
          <p style={{ margin: '10px 0 0', fontSize: '13px', color: '#475569' }}>
            {priceInsight?.summaryText ??
              'Community giveaway or insufficient nearby comparable listings to plot an IQR band.'}
          </p>
        )}
      </section>

      {/* 3. Partner Quote Estimator (MOVERS / VEHICLE_INSPECTION / PROPERTY_LEGAL_CHECK) */}
      <section
        aria-labelledby="partner-quote-estimator-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '20px',
        }}
      >
        <h2
          id="partner-quote-estimator-heading"
          style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}
        >
          Partner Quote Estimator ({district})
        </h2>
        <p style={{ margin: '4px 0 12px', fontSize: '13px', color: '#475569' }}>
          Instant SLA-backed quotes for local Movers, 140-point Vehicle
          Inspection, or Property Legal Title Verification.
        </p>

        <div
          role="tablist"
          aria-label="Partner Service Type"
          style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginBottom: '12px' }}
        >
          {(
            [
              { key: 'MOVERS', label: 'Movers & Transport' },
              { key: 'VEHICLE_INSPECTION', label: 'Vehicle Inspection' },
              { key: 'PROPERTY_LEGAL_CHECK', label: 'Property Legal Check' },
            ] as const
          ).map((tab) => {
            const active = partnerType === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setPartnerType(tab.key);
                  setQuotes([]);
                  setQuoteError(null);
                }}
                style={{
                  padding: '7px 11px',
                  borderRadius: '8px',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  border: `1px solid ${active ? '#7459D9' : '#CBD5E1'}`,
                  backgroundColor: active ? '#7459D9' : '#F8FAFC',
                  color: active ? '#FFFFFF' : '#0F172A',
                  cursor: 'pointer',
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => void handleRequestPartnerQuotes(e)}
          style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}
        >
          {partnerType === 'MOVERS' ? (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
                gap: '8px',
              }}
            >
              <div>
                <label
                  htmlFor={`pickup-loc-${listingId}`}
                  style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}
                >
                  Pickup Locality
                </label>
                <input
                  id={`pickup-loc-${listingId}`}
                  type="text"
                  value={pickupLocality}
                  onChange={(e) => setPickupLocality(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '3px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor={`pickup-dist-${listingId}`}
                  style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}
                >
                  Pickup District
                </label>
                <input
                  id={`pickup-dist-${listingId}`}
                  type="text"
                  value={pickupDistrict}
                  onChange={(e) => setPickupDistrict(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '3px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor={`drop-loc-${listingId}`}
                  style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}
                >
                  Dropoff Locality
                </label>
                <input
                  id={`drop-loc-${listingId}`}
                  type="text"
                  value={dropoffLocality}
                  onChange={(e) => setDropoffLocality(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '3px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                  }}
                />
              </div>
              <div>
                <label
                  htmlFor={`drop-dist-${listingId}`}
                  style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}
                >
                  Dropoff District
                </label>
                <input
                  id={`drop-dist-${listingId}`}
                  type="text"
                  value={dropoffDistrict}
                  onChange={(e) => setDropoffDistrict(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    boxSizing: 'border-box',
                    marginTop: '3px',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '13px',
                  }}
                />
              </div>
            </div>
          ) : (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: '8px',
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                fontSize: '12.5px',
                color: '#334155',
              }}
            >
              Service Area: <strong>{localityName}</strong>, {district}, {state}
            </div>
          )}

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 140px' }}>
              <label
                htmlFor={`partner-date-${listingId}`}
                style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}
              >
                Preferred Date
              </label>
              <input
                id={`partner-date-${listingId}`}
                type="date"
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                required
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  marginTop: '3px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                }}
              />
            </div>
            <div style={{ flex: '2 1 180px' }}>
              <label
                htmlFor={`partner-notes-${listingId}`}
                style={{ display: 'block', fontSize: '12px', fontWeight: 600 }}
              >
                Notes (optional)
              </label>
              <input
                id={`partner-notes-${listingId}`}
                type="text"
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
                placeholder="Floor, lift access, or preferred time"
                maxLength={300}
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  marginTop: '3px',
                  padding: '8px 10px',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '13px',
                }}
              />
            </div>
            <button
              type="submit"
              disabled={quoteBusy}
              style={{
                padding: '9px 16px',
                borderRadius: '8px',
                border: 'none',
                backgroundColor: '#7459D9',
                color: '#FFFFFF',
                fontSize: '13px',
                fontWeight: 700,
                cursor: quoteBusy ? 'wait' : 'pointer',
              }}
            >
              {quoteBusy
                ? 'Estimating…'
                : session
                  ? 'Get Partner Quotes'
                  : 'Sign In for Quotes'}
            </button>
          </div>
        </form>

        {quoteError ? (
          <div
            role="alert"
            style={{ marginTop: '10px', fontSize: '12.5px', color: '#B91C1C', fontWeight: 600 }}
          >
            {quoteError}
          </div>
        ) : null}

        {quotes.length > 0 ? (
          <ul
            style={{
              listStyle: 'none',
              margin: '12px 0 0',
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {quotes.map((qt) => (
              <li
                key={qt.quoteId}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: '14px', color: '#0F172A' }}>
                    {qt.partnerName}
                  </div>
                  <div style={{ fontSize: '12px', color: '#475569' }}>
                    Base {formatInr(qt.baseAmountInr)} + Tax {formatInr(qt.taxAmountInr)}
                    {qt.estimatedDistanceKm != null
                      ? ` · ~${qt.estimatedDistanceKm.toFixed(1)} km`
                      : ''}{' '}
                    · SLA response ≤ {qt.sla.promisedResponseMinutes}m
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: '#047857' }}>
                    {formatInr(qt.totalAmountInr)}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>
                    Valid until {new Date(qt.validUntil).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {/* 4. Public Q&A Section */}
      <section
        aria-labelledby="public-listing-qa-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '20px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '8px',
            marginBottom: '12px',
          }}
        >
          <h2
            id="public-listing-qa-heading"
            style={{ margin: 0, fontSize: '16px', fontWeight: 800 }}
          >
            Public Questions &amp; Answers ({questionsTotal})
          </h2>
          {questionsLoading ? (
            <span style={{ fontSize: '12px', color: '#64748B' }}>Loading Q&amp;A…</span>
          ) : null}
        </div>

        {/* Buyer Ask a Question Form */}
        {!isOwner ? (
          <form
            onSubmit={(e) => void handleAskQuestion(e)}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
              marginBottom: '16px',
              padding: '12px',
              borderRadius: '10px',
              backgroundColor: '#F8FAFC',
              border: '1px solid #E2E8F0',
            }}
          >
            <label
              htmlFor={`ask-q-${listingId}`}
              style={{ fontSize: '12.5px', fontWeight: 700, color: '#0F172A' }}
            >
              Ask a Public Question (Zero phone/email allowed)
            </label>
            <textarea
              id={`ask-q-${listingId}`}
              rows={2}
              value={newQuestionBody}
              onChange={(e) => setNewQuestionBody(e.target.value)}
              placeholder="Ask about service history, warranty, dimensions, or inspection availability…"
              maxLength={500}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '9px 11px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13px',
                fontFamily: 'inherit',
              }}
            />
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
              }}
            >
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  fontSize: '12.5px',
                  color: '#475569',
                }}
              >
                <input
                  type="checkbox"
                  checked={askAnonymous}
                  onChange={(e) => setAskAnonymous(e.target.checked)}
                />
                Ask anonymously
              </label>

              <button
                type="submit"
                disabled={askBusy}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#7459D9',
                  color: '#FFFFFF',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: askBusy ? 'wait' : 'pointer',
                }}
              >
                {askBusy
                  ? 'Posting…'
                  : session
                    ? 'Ask a Question'
                    : 'Sign In to Ask'}
              </button>
            </div>
          </form>
        ) : null}

        {qaError ? (
          <div
            role="alert"
            style={{
              marginBottom: '10px',
              fontSize: '12.5px',
              color: '#B91C1C',
              fontWeight: 600,
            }}
          >
            {qaError}
          </div>
        ) : null}

        {questions.length === 0 ? (
          <p style={{ margin: 0, fontSize: '13px', color: '#64748B' }}>
            No public questions yet. Ask the first question to help the community!
          </p>
        ) : (
          <ul
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '10px',
            }}
          >
            {questions.map((q) => (
              <li
                key={q.id}
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  border: '1px solid #E2E8F0',
                  backgroundColor: '#FFFFFF',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: '12px',
                    color: '#64748B',
                    marginBottom: '4px',
                  }}
                >
                  <span>
                    <strong>{q.asker?.displayName ?? 'Anonymous Buyer'}</strong>
                    {q.isPinned ? ' · 📌 Pinned' : ''}
                  </span>
                  <span>
                    {new Date(q.createdAt).toLocaleDateString('en-IN')}
                  </span>
                </div>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>
                  Q: {q.body}
                </div>

                {q.answer ? (
                  <div
                    style={{
                      marginTop: '8px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      backgroundColor: '#ECFDF5',
                      border: '1px solid #A7F3D0',
                      fontSize: '13.5px',
                      color: '#065F46',
                    }}
                  >
                    <strong>Seller Answer:</strong> {q.answer}
                  </div>
                ) : isOwner ? (
                  <div
                    style={{
                      marginTop: '8px',
                      display: 'flex',
                      gap: '8px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <input
                      type="text"
                      value={answerDrafts[q.id] ?? ''}
                      onChange={(e) =>
                        setAnswerDrafts((prev) => ({
                          ...prev,
                          [q.id]: e.target.value,
                        }))
                      }
                      placeholder="Write a public answer for buyers…"
                      maxLength={1000}
                      style={{
                        flex: '1 1 200px',
                        padding: '7px 10px',
                        borderRadius: '8px',
                        border: '1px solid #CBD5E1',
                        fontSize: '13px',
                      }}
                    />
                    <button
                      type="button"
                      disabled={answeringId === q.id}
                      onClick={() => void handleAnswerQuestion(q.id)}
                      style={{
                        padding: '7px 13px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor: '#7459D9',
                        color: '#FFFFFF',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        cursor: answeringId === q.id ? 'wait' : 'pointer',
                      }}
                    >
                      {answeringId === q.id ? 'Saving…' : 'Answer'}
                    </button>
                  </div>
                ) : (
                  <div style={{ marginTop: '6px', fontSize: '12px', color: '#94A3B8' }}>
                    Awaiting seller response
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
