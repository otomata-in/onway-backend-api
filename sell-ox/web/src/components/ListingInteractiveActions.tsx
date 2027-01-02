'use client';

import type {
  ConversationDetailDto,
  FairPriceBand,
  ListingCardDto,
  ListingDetailDto,
  ListingQuestionDto,
  ListingQuestionsListResponse,
  ModeKey,
  PartnerQuoteDto,
  PartnerQuotesResponse,
  PartnerType,
  PriceInsightDto,
  SafeMeetSpotDto,
  SafeMeetSpotsResponse,
  SimilarListingsResponse,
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
import {
  ListingMobileChips,
  ListingMobileFairPrice,
  ListingMobileMenu,
  ListingMobilePriceHistory,
  ListingMobileQa,
  ListingMobileSimilar,
  ListingSwapText,
  type ListingMobilePriceEvent,
} from './ListingMobileSections';
import { useT } from './LocaleProvider';
import { MobileBarActions } from './MobileBarSlot';
import { SxIcon } from './SxIcon';

const REPORT_REASON_OPTIONS: readonly {
  readonly value: ReportReason;
  readonly label: string;
  readonly arbKey: string;
}[] = [
  { value: 'SCAM', label: 'Scam / Fraud', arbKey: 'listingReasonScam' },
  {
    value: 'PROHIBITED_ITEM',
    label: 'Prohibited / Illegal Item',
    arbKey: 'listingReasonProhibitedItem',
  },
  {
    value: 'OFFENSIVE',
    label: 'Offensive / Inappropriate Content',
    arbKey: 'listingReasonOffensive',
  },
  {
    value: 'MISLEADING',
    label: 'Misleading / Fake Details',
    arbKey: 'listingReasonMisleading',
  },
  {
    value: 'WRONG_CATEGORY',
    label: 'Wrong Category',
    arbKey: 'listingReasonWrongCategory',
  },
  {
    value: 'DUPLICATE',
    label: 'Duplicate Listing',
    arbKey: 'listingReasonDuplicate',
  },
  {
    value: 'ALREADY_SOLD',
    label: 'Already Sold',
    arbKey: 'listingReasonAlreadySold',
  },
  { value: 'OTHER', label: 'Other', arbKey: 'listingReasonOther' },
];

interface PriceHistoryPoint {
  readonly id: string;
  readonly oldPriceInr: number;
  readonly newPriceInr: number;
  readonly source?: string;
  readonly changedAt: string;
}

export interface SellerAvatarProps {
  readonly avatarUrl?: string | null;
  readonly displayName: string;
  readonly size?: number;
}

export function SellerAvatar({
  avatarUrl,
  displayName,
  size = 48,
}: SellerAvatarProps) {
  const [imgFailed, setImgFailed] = useState<boolean>(false);
  const initials = displayName
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  if (avatarUrl && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={`${displayName} avatar`}
        onError={() => setImgFailed(true)}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: `${Math.round(size * 0.28)}px`,
          objectFit: 'cover',
          flexShrink: 0,
          border: '1px solid var(--sx-border)',
          backgroundColor: 'var(--sx-surface-elevated)',
        }}
      />
    );
  }

  return (
    <div
      aria-hidden="true"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: `${Math.round(size * 0.28)}px`,
        backgroundColor: 'var(--sx-brand)',
        color: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${Math.round(size * 0.36)}px`,
        fontWeight: 800,
        flexShrink: 0,
      }}
    >
      {initials || 'SX'}
    </div>
  );
}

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
  readonly status?: string;
  readonly publicPoint?: { readonly lat: number; readonly lng: number };
  readonly section?: 'all' | 'primary' | 'secondary';
  readonly negotiable?: boolean;
  readonly openToExchange?: boolean;
  readonly publishedAt?: string | null;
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

function formatSpotTypeLabel(spotType: SafeMeetSpotDto['spotType']): string {
  switch (spotType) {
    case 'TECHPARK_GATE':
      return 'Tech Park Gate';
    case 'POLICE_AID':
      return 'Police Aid Post';
    case 'MALL':
      return 'Shopping Mall';
    case 'FUEL_STATION':
      return 'Fuel Station';
    case 'METRO':
      return 'Metro Station';
    case 'PUBLIC_LANDMARK':
    default:
      return 'Public Landmark';
  }
}

function SimilarListingThumb({
  item,
}: {
  readonly item: ListingCardDto;
}) {
  const [failed, setFailed] = useState<boolean>(false);
  const src =
    item.thumbnail?.variants?.card720 ??
    item.thumbnail?.variants?.thumb320 ??
    null;

  if (!src || failed) {
    return (
      <div
        style={{
          width: '100%',
          aspectRatio: '16 / 10',
          backgroundColor: 'var(--sx-surface-elevated)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--sx-ink-muted)',
          fontSize: '26px',
        }}
      >
        📷
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={item.title}
      onError={() => setFailed(true)}
      style={{
        width: '100%',
        aspectRatio: '16 / 10',
        objectFit: 'cover',
        display: 'block',
        backgroundColor: 'var(--sx-surface-elevated)',
      }}
    />
  );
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
  status = 'ACTIVE',
  publicPoint,
  section = 'all',
  negotiable = false,
  openToExchange = false,
  publishedAt = null,
}: ListingInteractiveActionsProps) {
  const t = useT();
  const theme = MODE_THEMES[modeKey] ?? MODE_THEMES.all;
  const showPrimary = section === 'all' || section === 'primary';
  const showSecondary = section === 'all' || section === 'secondary';
  const isSold = status === 'SOLD';

  // Session & Compare state
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);

  // Watchlist state
  const [isWatched, setIsWatched] = useState<boolean>(false);
  const [watchBusy, setWatchBusy] = useState<boolean>(false);
  const [watchMessage, setWatchMessage] = useState<string | null>(null);

  // Mobile-only: bar menu, translated snackbar, collapsed partner quotes
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [mobileNotice, setMobileNotice] = useState<{
    readonly id: number;
    readonly text: string;
  } | null>(null);
  const [partnerOpen, setPartnerOpen] = useState<boolean>(false);

  // Share toast state
  const [shareToast, setShareToast] = useState<string | null>(null);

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

  // Price History Timeline state
  const [priceHistoryOpen, setPriceHistoryOpen] = useState<boolean>(false);
  const [priceHistory, setPriceHistory] = useState<readonly PriceHistoryPoint[]>([]);
  const [priceHistoryLoading, setPriceHistoryLoading] = useState<boolean>(false);

  // Nearby Verified SafeMeetSpots state
  const [safeSpots, setSafeSpots] = useState<readonly SafeMeetSpotDto[]>([]);
  const [safeSpotsLoading, setSafeSpotsLoading] = useState<boolean>(false);

  // Similar Listings rail state
  const [similarListings, setSimilarListings] = useState<readonly ListingCardDto[]>([]);
  const [similarLoading, setSimilarLoading] = useState<boolean>(false);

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

  const assistantHref = `/assistant?listingId=${encodeURIComponent(listingId)}&listingTitle=${encodeURIComponent(title)}`;

  const notifyMobile = useCallback((text: string) => {
    setMobileNotice({ id: Date.now(), text });
  }, []);
  const closeMenu = useCallback(() => setMenuOpen(false), []);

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

  // Fire-and-forget view tracking (primary or all)
  useEffect(() => {
    if (!showPrimary) return;
    void apiFetch(`/v1/listings/${encodeURIComponent(listingId)}/view`, {
      method: 'POST',
      auth: false,
    }).catch(() => {
      // Non-blocking telemetry
    });
  }, [listingId, showPrimary]);

  // Load secondary data: Fair-Price IQR, Price History, SafeMeetSpots, Similar Listings, Public Q&A
  useEffect(() => {
    if (!showSecondary) return;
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

    const loadPriceHistory = async () => {
      setPriceHistoryLoading(true);
      try {
        const res = await apiFetch<PriceHistoryPoint[]>(
          `/v1/listings/${encodeURIComponent(listingId)}/price-history`,
          { auth: false },
        );
        if (!cancelled && Array.isArray(res)) {
          setPriceHistory(res);
        }
      } catch {
        // Offline or no history
      } finally {
        if (!cancelled) {
          setPriceHistoryLoading(false);
        }
      }
    };

    const loadSafeMeetSpots = async () => {
      if (!publicPoint) return;
      setSafeSpotsLoading(true);
      try {
        const res = await apiFetch<SafeMeetSpotsResponse | SafeMeetSpotDto[]>(
          '/v1/safe-meet-spots',
          {
            auth: false,
            query: {
              lat: publicPoint.lat,
              lng: publicPoint.lng,
              limit: 6,
            },
          },
        );
        const items = Array.isArray(res) ? res : res?.items ?? [];
        if (!cancelled) {
          setSafeSpots(items);
        }
      } catch {
        // Offline or none nearby
      } finally {
        if (!cancelled) {
          setSafeSpotsLoading(false);
        }
      }
    };

    const loadSimilar = async () => {
      setSimilarLoading(true);
      try {
        const res = await apiFetch<SimilarListingsResponse | ListingCardDto[]>(
          `/v1/listings/${encodeURIComponent(listingId)}/similar`,
          { auth: false, query: { limit: 6 } },
        );
        if (!cancelled) {
          if (Array.isArray(res)) {
            setSimilarListings(res.slice(0, 6));
          } else {
            const seen = new Set<string>([listingId]);
            const merged: ListingCardDto[] = [];
            for (const item of [
              ...(res?.similar ?? []),
              ...(res?.cheaperNearby ?? []),
            ]) {
              if (!seen.has(item.id)) {
                seen.add(item.id);
                merged.push(item);
              }
              if (merged.length >= 6) break;
            }
            setSimilarListings(merged);
          }
        }
      } catch {
        // Offline or empty
      } finally {
        if (!cancelled) {
          setSimilarLoading(false);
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
    void loadPriceHistory();
    void loadSafeMeetSpots();
    void loadSimilar();
    void loadQuestions();

    return () => {
      cancelled = true;
    };
  }, [listingId, publicPoint, showSecondary]);

  useEffect(() => {
    if (!showPrimary) return;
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
  }, [listingId, session, showPrimary]);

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
        notifyMobile(t('savedRemovedToast'));
      } else {
        const saved = await apiFetch<WatchUpsertResponse>(
          `/v1/watchlist/${encodeURIComponent(listingId)}`,
          { method: 'PUT' },
        );
        setIsWatched(true);
        setWatchMessage(
          `Saved! Tracking drops from ${formatInr(saved.priceAtWatchInr)}`,
        );
        notifyMobile(t('listingSaved'));
      }
    } catch (err) {
      setWatchMessage(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not update watchlist right now.',
      );
      notifyMobile(
        err instanceof ConsumerApiError ? err.message : t('savedUnwatchError'),
      );
    } finally {
      setWatchBusy(false);
    }
  };

  const handleShareListing = async () => {
    const shareUrl =
      typeof window !== 'undefined'
        ? window.location.href
        : `https://onwaymarket.in/listing/${encodeURIComponent(listingId)}`;
    const shareText = `${title} — ${formatInr(askingPriceInr)} in ${localityName}, ${district} on Sell-Ox`;

    const showToast = (msg: string) => {
      setShareToast(msg);
      window.setTimeout(() => setShareToast(null), 3000);
    };

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title,
          text: shareText,
          url: shareUrl,
        });
        showToast('Shared listing!');
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Link copied to clipboard!');
        notifyMobile(t('actionCopied'));
      } else {
        showToast(`Copy link: ${shareUrl}`);
        notifyMobile(shareUrl);
      }
    } catch {
      showToast('Could not copy link automatically.');
      notifyMobile(shareUrl);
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
    if (isSold) return;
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
      const message =
        err instanceof ConsumerApiError
          ? err.message
          : 'Unable to start conversation. Verify phone sign-in and try again.';
      setChatError(message);
      notifyMobile(message);
    } finally {
      setChatBusy(false);
    }
  };

  const requireSession = (): boolean => {
    if (readWebSession()) return true;
    navigateTo(`/login?from=${encodeURIComponent(`/listing/${listingId}`)}`);
    return false;
  };

  /** Resolves to true once the question is posted. */
  const handleAskQuestion = async (e: React.FormEvent): Promise<boolean> => {
    e.preventDefault();
    setQaError(null);
    if (!requireSession()) return false;
    const trimmed = newQuestionBody.trim();
    if (trimmed.length < 5) {
      setQaError('Question must be at least 5 characters.');
      return false;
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
      return true;
    } catch (err) {
      setQaError(
        err instanceof ConsumerApiError
          ? err.message
          : 'Could not submit your question.',
      );
      return false;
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

  const mobilePriceEvents = useMemo<readonly ListingMobilePriceEvent[]>(
    () =>
      priceHistory.length > 0
        ? priceHistory.map((pt) => ({
            id: pt.id,
            kind: pt.newPriceInr > pt.oldPriceInr ? 'raised' : 'dropped',
            priceInr: pt.newPriceInr,
            occurredAt: pt.changedAt,
          }))
        : [
            {
              id: 'listed',
              kind: 'listed',
              priceInr: askingPriceInr,
              occurredAt: publishedAt,
            },
          ],
    [askingPriceInr, priceHistory, publishedAt],
  );

  return (
    <div
      className="sx-listing-parts"
      data-testid={
        section === 'secondary'
          ? 'listing-interactive-secondary'
          : 'listing-interactive-actions'
      }
      style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}
    >
      {/* 1. Primary Action Bar: Chat/Offer, Watchlist, Share, Compare, Ask AI, Report */}
      {showPrimary ? (
        <>
          <MobileBarActions>
            <button
              type="button"
              className="sx-mobile-bar-btn"
              aria-label={t(isWatched ? 'listingSaved' : 'listingSave')}
              aria-pressed={isWatched}
              disabled={watchBusy}
              onClick={() => void handleToggleWatch()}
            >
              <SxIcon
                name="favorite"
                size={24}
                style={
                  isWatched
                    ? { fill: 'currentColor', color: 'var(--sx-danger)' }
                    : undefined
                }
              />
            </button>
            <button
              type="button"
              className="sx-mobile-bar-btn"
              aria-label={`${t('actionShare')}, ${t('listingReport')}`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen(true)}
            >
              <SxIcon name="more_vert" size={24} />
            </button>
          </MobileBarActions>

          {menuOpen ? (
            <ListingMobileMenu onClose={closeMenu}>
              <button
                type="button"
                role="menuitem"
                onClick={() => void handleShareListing()}
              >
                <SxIcon name="share" size={20} />
                {t('actionShare')}
              </button>
              <button
                type="button"
                role="menuitemcheckbox"
                aria-checked={inCompare}
                onClick={handleToggleCompare}
              >
                <SxIcon name={inCompare ? 'check' : 'compare_arrows'} size={20} />
                {t('savedCompareToggle')}
              </button>
              {compareIds.length >= 2 ? (
                <Link
                  role="menuitem"
                  href={`/compare?ids=${encodeURIComponent(compareIds.join(','))}`}
                >
                  <SxIcon name="compare_arrows" size={20} />
                  {t('compareTitleWithCount', { count: compareIds.length })}
                </Link>
              ) : null}
              {!isOwner ? (
                <button
                  type="button"
                  role="menuitem"
                  onClick={handleOpenReportModal}
                >
                  <SxIcon name="warning" size={20} />
                  {t('listingReport')}
                </button>
              ) : null}
            </ListingMobileMenu>
          ) : null}

          {mobileNotice ? (
            <div
              key={mobileNotice.id}
              role="status"
              className="sx-listing-m sx-listing-snackbar"
              data-above-cta={!isOwner}
            >
              {mobileNotice.text}
            </div>
          ) : null}

          <ListingMobileChips
            assistantHref={assistantHref}
            modeKey={modeKey}
            prompts={askAiChips}
            negotiable={negotiable}
            openToExchange={openToExchange}
          />

          <section
            aria-label="Interactive Listing Actions"
            className="sx-listing-actions"
            data-owner={isOwner}
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '18px',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {/* Chat / Make Offer Launcher */}
            {isOwner ? (
              <div
                className="sx-listing-owner-note"
                style={{
                  padding: '12px',
                  borderRadius: '10px',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  fontSize: '13px',
                  color: 'var(--sx-ink-secondary)',
                }}
              >
                You own <strong>{title}</strong>. Manage offers in{' '}
                <Link
                  href="/deals"
                  style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
                >
                  Deals &amp; Chat
                </Link>{' '}
                or edit in{' '}
                <Link
                  href="/me"
                  style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
                >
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
                }}
              >
                <label
                  htmlFor={`chat-msg-${listingId}`}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  {isSold
                    ? 'This listing has been marked as Sold'
                    : 'Start Encrypted Chat or Send an Offer'}
                </label>
                <input
                  id={`chat-msg-${listingId}`}
                  type="text"
                  disabled={isSold}
                  value={initialMessage}
                  onChange={(e) => setInitialMessage(e.target.value)}
                  placeholder={`Hi ${sellerDisplayName}, is this still available?`}
                  maxLength={500}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '13.5px',
                  }}
                />
                <button
                  type="button"
                  onClick={() => void handleStartConversation()}
                  disabled={chatBusy || isSold}
                  style={{
                    width: '100%',
                    padding: '12px 18px',
                    borderRadius: '10px',
                    border: 'none',
                    backgroundColor: isSold
                      ? 'var(--sx-surface-elevated)'
                      : 'var(--sx-brand)',
                    color: isSold ? 'var(--sx-ink-muted)' : '#FFFFFF',
                    fontSize: '14.5px',
                    fontWeight: 800,
                    cursor: isSold
                      ? 'not-allowed'
                      : chatBusy
                        ? 'wait'
                        : 'pointer',
                  }}
                >
                  {isSold
                    ? 'Sold Out'
                    : chatBusy
                      ? 'Opening Chat…'
                      : session
                        ? '💬 Chat / Make Offer'
                        : '💬 Sign In to Chat / Make Offer'}
                </button>
                {chatError ? (
                  <div
                    role="alert"
                    style={{
                      fontSize: '12.5px',
                      color: 'var(--sx-danger)',
                      fontWeight: 600,
                    }}
                  >
                    {chatError}
                  </div>
                ) : null}
              </div>
            )}

            {/* Secondary Action Pills: Save, Share, Compare */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <button
                type="button"
                onClick={() => void handleToggleWatch()}
                disabled={watchBusy}
                aria-pressed={isWatched}
                style={{
                  flex: '1 1 130px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: `1px solid ${isWatched ? 'var(--sx-danger)' : 'var(--sx-border)'}`,
                  backgroundColor: isWatched
                    ? 'var(--sx-danger-soft)'
                    : 'var(--sx-surface-subtle)',
                  color: isWatched ? 'var(--sx-danger)' : 'var(--sx-ink)',
                  fontSize: '13px',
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
                data-testid="share-listing-button"
                onClick={() => void handleShareListing()}
                style={{
                  flex: '0 1 auto',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: '1px solid var(--sx-border)',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                ↗ Share
              </button>

              <button
                type="button"
                onClick={handleToggleCompare}
                aria-pressed={inCompare}
                style={{
                  flex: '0 1 auto',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: `1px solid ${inCompare ? 'var(--sx-brand)' : 'var(--sx-border)'}`,
                  backgroundColor: inCompare
                    ? 'var(--sx-brand-soft)'
                    : 'var(--sx-surface-subtle)',
                  color: inCompare ? 'var(--sx-brand)' : 'var(--sx-ink)',
                  fontSize: '13px',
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
                    flex: '1 1 100%',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '9px 14px',
                    borderRadius: '10px',
                    backgroundColor: 'var(--sx-brand)',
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
                style={{
                  fontSize: '12.5px',
                  color: 'var(--sx-success)',
                  fontWeight: 600,
                }}
              >
                {watchMessage}
              </div>
            ) : null}

            {shareToast ? (
              <div
                role="status"
                data-testid="share-toast"
                style={{
                  padding: '8px 12px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--sx-brand-soft)',
                  border: '1px solid var(--sx-brand-border)',
                  color: 'var(--sx-ink)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                }}
              >
                ✓ {shareToast}
              </div>
            ) : null}

            {/* Listing-Scoped Ask AI Quick Chips */}
            <div
              data-testid="ask-ai-listing-strip"
              style={{
                padding: '12px 14px',
                borderRadius: '12px',
                backgroundColor: 'var(--sx-brand-soft)',
                border: '1px solid var(--sx-brand-border)',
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
                    color: 'var(--sx-ink)',
                  }}
                >
                  ✨ Ask AI about this listing
                </span>
                <Link
                  href={`/assistant?listingId=${encodeURIComponent(listingId)}&listingTitle=${encodeURIComponent(title)}`}
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    color: 'var(--sx-brand)',
                    textDecoration: 'underline',
                  }}
                >
                  Open AI Assistant →
                </Link>
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {askAiChips.map((prompt) => (
                  <Link
                    key={prompt}
                    href={`/assistant?listingId=${encodeURIComponent(listingId)}&listingTitle=${encodeURIComponent(title)}&q=${encodeURIComponent(prompt)}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      padding: '5px 10px',
                      borderRadius: '999px',
                      backgroundColor: 'var(--sx-surface)',
                      border: '1px solid var(--sx-brand-border)',
                      color: 'var(--sx-ink)',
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

            {/* Report Ad Footer */}
            {!isOwner ? (
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                  paddingTop: '8px',
                  borderTop: '1px dashed var(--sx-border-subtle)',
                  flexWrap: 'wrap',
                }}
              >
                <span
                  style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                >
                  See something suspicious?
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
                      ? '1px solid var(--sx-danger)'
                      : '1px solid var(--sx-border)',
                    backgroundColor: reportResult
                      ? 'var(--sx-danger-soft)'
                      : 'var(--sx-surface)',
                    color: reportResult
                      ? 'var(--sx-danger)'
                      : 'var(--sx-ink-secondary)',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {reportResult ? '✓ Ad Reported' : '🚩 Report Ad'}
                </button>
              </div>
            ) : null}
          </section>

          {/* Sticky mobile bottom bar: Save + Chat with Seller */}
          {!isOwner ? (
            <div
              className="sx-mobile-sticky-cta"
              data-testid="mobile-sticky-cta"
              role="region"
              aria-label="Quick listing actions"
            >
              <button
                type="button"
                className="sx-listing-btn sx-listing-cta-save"
                onClick={() => void handleToggleWatch()}
                disabled={watchBusy}
                aria-pressed={isWatched}
              >
                <SxIcon
                  name="favorite"
                  size={18}
                  style={isWatched ? { fill: 'currentColor' } : undefined}
                />
                {t(isWatched ? 'listingSaved' : 'listingSave')}
              </button>
              <button
                type="button"
                className="sx-listing-btn sx-listing-cta-chat"
                data-primary="true"
                onClick={() => void handleStartConversation()}
                disabled={chatBusy || isSold}
                aria-busy={chatBusy}
              >
                <SxIcon name="chat" size={18} />
                {t('listingChatWithSeller')}
              </button>
            </div>
          ) : null}

          {/* Compact Report Ad Modal */}
          {reportModalOpen && !isOwner ? (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="report-ad-modal-title"
              data-testid="report-ad-modal"
              className="sx-listing-report"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  setReportModalOpen(false);
                }
              }}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 80,
                backgroundColor: 'rgba(15, 23, 42, 0.6)',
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
                  backgroundColor: 'var(--sx-surface)',
                  borderRadius: '16px',
                  border: '1px solid var(--sx-border)',
                  padding: '20px 22px',
                  boxShadow: 'var(--sx-shadow-lg)',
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
                    style={{
                      margin: 0,
                      fontSize: '17px',
                      fontWeight: 800,
                      color: 'var(--sx-ink)',
                    }}
                  >
                    <ListingSwapText
                      desktop="🚩 Report Ad"
                      mobile={t(
                        reportResult
                          ? 'listingReportSubmittedTitle'
                          : 'listingReport',
                      )}
                    />
                  </h3>
                  <button
                    type="button"
                    className="sx-desktop-only"
                    aria-label="Close report modal"
                    onClick={() => setReportModalOpen(false)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-elevated)',
                      color: 'var(--sx-ink-secondary)',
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
                      backgroundColor: 'var(--sx-surface-subtle)',
                      border: '1px solid var(--sx-border-subtle)',
                    }}
                  >
                    <p
                      style={{
                        margin: 0,
                        fontSize: '13.5px',
                        color: 'var(--sx-ink-secondary)',
                        lineHeight: 1.5,
                      }}
                    >
                      Please sign in to report <strong>{title}</strong> so our
                      Trust &amp; Safety team can review it and hide it from your
                      feed.
                    </p>
                    <Link
                      href={`/login?from=/listing/${encodeURIComponent(listingId)}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        padding: '10px 16px',
                        borderRadius: '10px',
                        backgroundColor: 'var(--sx-brand)',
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
                        backgroundColor: 'var(--sx-surface-subtle)',
                        border: '1px solid var(--sx-success)',
                        color: 'var(--sx-ink)',
                        fontSize: '13.5px',
                        lineHeight: 1.5,
                      }}
                    >
                      <strong>
                        <ListingSwapText
                          desktop="Report received — this listing has been hidden from your feed."
                          mobile={t('listingReportSubmittedHiddenBody')}
                        />
                      </strong>
                      {reportResult.quarantined ? (
                        <div
                          style={{
                            marginTop: '6px',
                            fontWeight: 700,
                            color: 'var(--sx-warning)',
                          }}
                        >
                          <ListingSwapText
                            desktop="This ad has been temporarily suspended for safety review."
                            mobile={t('listingReportQuarantinedBody')}
                          />
                        </div>
                      ) : null}
                    </div>

                    {sellerId ? (
                      <div
                        style={{
                          padding: '12px 14px',
                          borderRadius: '12px',
                          backgroundColor: 'var(--sx-surface-subtle)',
                          border: '1px solid var(--sx-border-subtle)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '10px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div
                          style={{
                            fontSize: '12.5px',
                            color: 'var(--sx-ink-secondary)',
                          }}
                        >
                          Want to stop seeing ads or messages from{' '}
                          <strong>{sellerDisplayName}</strong>?
                        </div>
                        {sellerBlocked ? (
                          <span
                            role="status"
                            style={{
                              padding: '6px 12px',
                              borderRadius: '8px',
                              backgroundColor: 'var(--sx-danger-soft)',
                              border: '1px solid var(--sx-danger)',
                              color: 'var(--sx-danger)',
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
                            <ListingSwapText
                              desktop={blockBusy ? 'Blocking…' : 'Block Seller'}
                              mobile={t('listingBlockSeller')}
                            />
                          </button>
                        )}
                      </div>
                    ) : null}

                    {blockError ? (
                      <div
                        role="alert"
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--sx-danger)',
                          fontWeight: 600,
                        }}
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
                          backgroundColor: 'var(--sx-brand)',
                          color: '#FFFFFF',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <ListingSwapText desktop="Done" mobile={t('listingDone')} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => void handleSubmitReport(e)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: 'var(--sx-ink-secondary)',
                      }}
                    >
                      <ListingSwapText
                        desktop={
                          <>
                            Select the reason for reporting{' '}
                            <strong>{title}</strong> ({publicCode}):
                          </>
                        }
                        mobile={t('listingReportSheetSubtitle')}
                      />
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="Report reason"
                      className="sx-listing-report-reasons"
                      style={{
                        display: 'grid',
                        gridTemplateColumns:
                          'repeat(auto-fit, minmax(190px, 1fr))',
                        gap: '8px',
                      }}
                    >
                      {REPORT_REASON_OPTIONS.map((opt) => {
                        const selected = reportReason === opt.value;
                        return (
                          <label
                            key={opt.value}
                            data-selected={selected}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '8px',
                              padding: '9px 11px',
                              borderRadius: '10px',
                              border: selected
                                ? '1.5px solid var(--sx-danger)'
                                : '1px solid var(--sx-border)',
                              backgroundColor: selected
                                ? 'var(--sx-danger-soft)'
                                : 'var(--sx-surface-subtle)',
                              color: selected
                                ? 'var(--sx-danger)'
                                : 'var(--sx-ink)',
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
                            <ListingSwapText
                              desktop={opt.label}
                              mobile={t(opt.arbKey)}
                            />
                          </label>
                        );
                      })}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '5px',
                      }}
                    >
                      <label
                        htmlFor={`report-details-${listingId}`}
                        style={{
                          fontSize: '12.5px',
                          fontWeight: 700,
                          color: 'var(--sx-ink-secondary)',
                        }}
                      >
                        <ListingSwapText
                          desktop="Additional details (optional)"
                          mobile={t('listingDetailsOptional')}
                        />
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
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface-subtle)',
                          color: 'var(--sx-ink)',
                          fontSize: '13px',
                          resize: 'vertical',
                        }}
                      />
                    </div>

                    {reportError ? (
                      <div
                        role="alert"
                        style={{
                          fontSize: '12.5px',
                          color: 'var(--sx-danger)',
                          fontWeight: 600,
                        }}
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
                          border: '1px solid var(--sx-border)',
                          backgroundColor: 'var(--sx-surface-elevated)',
                          color: 'var(--sx-ink-secondary)',
                          fontSize: '13px',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        <ListingSwapText
                          desktop="Cancel"
                          mobile={t('listingCancel')}
                        />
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
                        <ListingSwapText
                          desktop={reportBusy ? 'Submitting…' : 'Submit Report'}
                          mobile={t('listingSubmit')}
                        />
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </div>
          ) : null}
        </>
      ) : null}

      {/* ==================================================================== */}
      {/* SECONDARY SECTIONS: IQR Gauge, Price History, SafeMeetSpots,         */}
      {/* Partner Quotes, Public Q&A, Similar Listings Rail                    */}
      {/* ==================================================================== */}
      {showSecondary ? (
        <>
          {/* 2. Live Fair-Price IQR Gauge */}
          {askingPriceInr > 0 ? (
            <ListingMobileFairPrice
              priceInr={askingPriceInr}
              data={{
                p25: gaugeData?.p25 ?? null,
                p75: gaugeData?.p75 ?? null,
                median: gaugeData?.median ?? null,
                verdict:
                  gaugeData?.verdict ??
                  priceInsight?.verdict ??
                  initialFairPriceBand?.verdict ??
                  'UNKNOWN',
                deltaPct: gaugeData?.deltaPct ?? null,
                sampleCount:
                  gaugeData?.sampleCount ?? priceInsight?.sampleCount ?? 0,
                radiusKm: gaugeData?.radiusKm ?? priceInsight?.radiusKm ?? 15,
                windowDays:
                  gaugeData?.windowDays ?? priceInsight?.windowDays ?? 60,
                summary:
                  gaugeData?.summary ??
                  priceInsight?.summaryText ??
                  initialFairPriceBand?.explanation ??
                  t('shellFairPriceUnknown'),
              }}
            />
          ) : null}
          <section
            className="sx-desktop-only"
            aria-labelledby="live-fair-price-iqr-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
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
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: 800,
                  color: 'var(--sx-ink)',
                }}
              >
                Live Fair-Price IQR Market Gauge
              </h2>
              {insightLoading ? (
                <span
                  style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                >
                  Refreshing local comps…
                </span>
              ) : gaugeData ? (
                <span
                  style={{
                    fontSize: '11.5px',
                    fontWeight: 700,
                    padding: '3px 9px',
                    borderRadius: '999px',
                    backgroundColor: 'var(--sx-brand-soft)',
                    color: 'var(--sx-ink)',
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
                    backgroundColor: 'var(--sx-surface-elevated)',
                    overflow: 'visible',
                  }}
                  aria-label={`Asking ${formatInr(askingPriceInr)} vs IQR P25 ${formatInr(gaugeData.p25)} to P75 ${formatInr(gaugeData.p75)}`}
                >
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
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  <span>
                    P25: <strong>{formatCompactInr(gaugeData.p25)}</strong>
                  </span>
                  {gaugeData.median !== null ? (
                    <span>
                      Median:{' '}
                      <strong>{formatCompactInr(gaugeData.median)}</strong>
                    </span>
                  ) : null}
                  <span>
                    P75: <strong>{formatCompactInr(gaugeData.p75)}</strong>
                  </span>
                  <span style={{ color: 'var(--sx-brand)', fontWeight: 700 }}>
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
                    color: 'var(--sx-ink-muted)',
                  }}
                >
                  {gaugeData.summary}
                </p>
              </div>
            ) : (
              <p
                style={{
                  margin: '10px 0 0',
                  fontSize: '13px',
                  color: 'var(--sx-ink-muted)',
                }}
              >
                {priceInsight?.summaryText ??
                  'Community giveaway or insufficient nearby comparable listings to plot an IQR band.'}
              </p>
            )}
          </section>

          {/* 2b. Collapsible Price History Timeline */}
          {askingPriceInr > 0 ? (
            <ListingMobilePriceHistory events={mobilePriceEvents} />
          ) : null}
          <section
            className="sx-desktop-only"
            data-testid="price-history-section"
            aria-labelledby="price-history-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '16px 20px',
            }}
          >
            <button
              type="button"
              aria-expanded={priceHistoryOpen}
              onClick={() => setPriceHistoryOpen((prev) => !prev)}
              style={{
                width: '100%',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '10px',
                background: 'transparent',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                color: 'var(--sx-ink)',
                textAlign: 'left',
              }}
            >
              <span
                id="price-history-heading"
                style={{ fontSize: '15.5px', fontWeight: 800 }}
              >
                📉 Price History Timeline ({priceHistory.length})
              </span>
              <span
                style={{
                  fontSize: '12.5px',
                  fontWeight: 700,
                  color: 'var(--sx-brand)',
                }}
              >
                {priceHistoryOpen ? 'Hide ▲' : 'Show ▼'}
              </span>
            </button>

            {priceHistoryOpen ? (
              <div style={{ marginTop: '12px' }}>
                {priceHistoryLoading ? (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    Loading price history…
                  </p>
                ) : priceHistory.length === 0 ? (
                  <p
                    style={{
                      margin: 0,
                      fontSize: '13px',
                      color: 'var(--sx-ink-muted)',
                    }}
                  >
                    No price changes recorded since this listing was published.
                  </p>
                ) : (
                  <ol
                    style={{
                      listStyle: 'none',
                      margin: 0,
                      padding: 0,
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '8px',
                    }}
                  >
                    {priceHistory.map((pt) => {
                      const delta = pt.newPriceInr - pt.oldPriceInr;
                      const pct =
                        pt.oldPriceInr > 0
                          ? (delta / pt.oldPriceInr) * 100
                          : 0;
                      const isDrop = delta < 0;
                      return (
                        <li
                          key={pt.id}
                          style={{
                            padding: '10px 12px',
                            borderRadius: '10px',
                            backgroundColor: 'var(--sx-surface-subtle)',
                            border: '1px solid var(--sx-border-subtle)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            flexWrap: 'wrap',
                            gap: '8px',
                          }}
                        >
                          <div>
                            <div
                              style={{
                                fontSize: '13.5px',
                                fontWeight: 700,
                                color: 'var(--sx-ink)',
                              }}
                            >
                              {formatInr(pt.oldPriceInr)} →{' '}
                              {formatInr(pt.newPriceInr)}
                            </div>
                            <div
                              style={{
                                fontSize: '12px',
                                color: 'var(--sx-ink-muted)',
                              }}
                            >
                              {new Date(pt.changedAt).toLocaleDateString(
                                'en-IN',
                                {
                                  day: 'numeric',
                                  month: 'short',
                                  year: 'numeric',
                                },
                              )}
                            </div>
                          </div>
                          <span
                            style={{
                              padding: '3px 9px',
                              borderRadius: '999px',
                              fontSize: '12px',
                              fontWeight: 800,
                              backgroundColor: isDrop
                                ? 'rgba(5, 150, 105, 0.14)'
                                : 'rgba(217, 119, 6, 0.14)',
                              color: isDrop
                                ? 'var(--sx-success)'
                                : 'var(--sx-warning)',
                            }}
                          >
                            {isDrop ? '▼' : '▲'}{' '}
                            {formatCompactInr(Math.abs(delta))} (
                            {delta > 0 ? '+' : ''}
                            {pct.toFixed(1)}%)
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}
              </div>
            ) : null}
          </section>

          {/* 2c. Nearby Verified SafeMeetSpots Strip */}
          {publicPoint ? (
            <section
              data-testid="safe-meet-spots-strip"
              className="sx-listing-extra sx-listing-spots"
              aria-labelledby="safe-meet-spots-heading"
              style={{
                backgroundColor: 'var(--sx-surface)',
                border: '1px solid var(--sx-border)',
                borderRadius: '16px',
                padding: '18px 20px',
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
                  id="safe-meet-spots-heading"
                  style={{
                    margin: 0,
                    fontSize: '16px',
                    fontWeight: 800,
                    color: 'var(--sx-ink)',
                  }}
                >
                  <ListingSwapText
                    desktop="🛡️ Nearby Verified SafeMeetSpots"
                    mobile={t('exploreSafeMeetSpotHeader')}
                  />
                </h2>
                {safeSpotsLoading ? (
                  <span
                    style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                  >
                    Finding safe handover spots…
                  </span>
                ) : null}
              </div>

              {safeSpots.length === 0 ? (
                <p
                  style={{
                    margin: 0,
                    fontSize: '13px',
                    color: 'var(--sx-ink-muted)',
                  }}
                >
                  Meet in a well-lit public landmark, metro station, or police
                  aid post near {localityName}.
                </p>
              ) : (
                <div
                  style={{
                    display: 'flex',
                    gap: '10px',
                    overflowX: 'auto',
                    paddingBottom: '4px',
                  }}
                >
                  {safeSpots.map((spot) => (
                    <div
                      key={spot.id}
                      style={{
                        minWidth: '220px',
                        maxWidth: '260px',
                        flexShrink: 0,
                        padding: '12px',
                        borderRadius: '12px',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        border: '1px solid var(--sx-border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                      }}
                    >
                      <div>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: '6px',
                            marginBottom: '4px',
                          }}
                        >
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              padding: '2px 8px',
                              borderRadius: '999px',
                              backgroundColor: 'var(--sx-brand-soft)',
                              color: 'var(--sx-ink)',
                            }}
                          >
                            {formatSpotTypeLabel(spot.spotType)}
                          </span>
                          {spot.distanceMeters != null ? (
                            <span
                              style={{
                                fontSize: '11.5px',
                                fontWeight: 700,
                                color: 'var(--sx-ink-muted)',
                              }}
                            >
                              {spot.distanceMeters >= 1000
                                ? `${(spot.distanceMeters / 1000).toFixed(1)} km`
                                : `${spot.distanceMeters} m`}
                            </span>
                          ) : null}
                        </div>
                        <div
                          style={{
                            fontSize: '13.5px',
                            fontWeight: 800,
                            color: 'var(--sx-ink)',
                          }}
                        >
                          {spot.name}
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: 'var(--sx-ink-muted)',
                            marginTop: '2px',
                          }}
                        >
                          {spot.address}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {spot.hasCctv ? (
                            <span
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: '6px',
                                backgroundColor: 'rgba(5, 150, 105, 0.14)',
                                color: 'var(--sx-success)',
                              }}
                            >
                              CCTV
                            </span>
                          ) : null}
                          {spot.is24Hours ? (
                            <span
                              style={{
                                fontSize: '10.5px',
                                fontWeight: 700,
                                padding: '2px 6px',
                                borderRadius: '6px',
                                backgroundColor: 'var(--sx-brand-soft)',
                                color: 'var(--sx-ink)',
                              }}
                            >
                              24×7
                            </span>
                          ) : null}
                        </div>
                        <a
                          href={`https://www.openstreetmap.org/?mlat=${spot.point.lat}&mlon=${spot.point.lng}#map=16/${spot.point.lat}/${spot.point.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontSize: '11.5px',
                            fontWeight: 700,
                            color: 'var(--sx-brand)',
                            textDecoration: 'underline',
                          }}
                        >
                          Directions ↗
                        </a>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {/* 3. Partner Quote Estimator */}
          <section
            aria-labelledby="partner-quote-estimator-heading"
            className="sx-listing-extra sx-listing-partner"
            data-open={partnerOpen}
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <h2
              id="partner-quote-estimator-heading"
              style={{
                margin: 0,
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--sx-ink)',
              }}
            >
              <ListingSwapText
                desktop={<>Partner Quote Estimator ({district})</>}
                mobile={
                  <button
                    type="button"
                    className="sx-listing-partner-toggle"
                    aria-expanded={partnerOpen}
                    onClick={() => setPartnerOpen((prev) => !prev)}
                  >
                    <SxIcon
                      name="handshake"
                      size={18}
                      color="var(--sx-mode-primary)"
                    />
                    <span>Partner Quote Estimator</span>
                    <SxIcon
                      name="chevron_down"
                      size={20}
                      style={{
                        transform: partnerOpen ? 'rotate(180deg)' : undefined,
                      }}
                    />
                  </button>
                }
              />
            </h2>
            <p
              style={{
                margin: '4px 0 12px',
                fontSize: '13px',
                color: 'var(--sx-ink-muted)',
              }}
            >
              Instant SLA-backed quotes for local Movers, 140-point Vehicle
              Inspection, or Property Legal Title Verification.
            </p>

            <div
              role="tablist"
              aria-label="Partner Service Type"
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '6px',
                marginBottom: '12px',
              }}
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
                      border: `1px solid ${active ? 'var(--sx-brand)' : 'var(--sx-border)'}`,
                      backgroundColor: active
                        ? 'var(--sx-brand)'
                        : 'var(--sx-surface-subtle)',
                      color: active ? '#FFFFFF' : 'var(--sx-ink)',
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
                    gridTemplateColumns:
                      'repeat(auto-fit, minmax(160px, 1fr))',
                    gap: '8px',
                  }}
                >
                  <div>
                    <label
                      htmlFor={`pickup-loc-${listingId}`}
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--sx-ink-secondary)',
                      }}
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
                        marginTop: '3px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        color: 'var(--sx-ink)',
                        fontSize: '13px',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`pickup-dist-${listingId}`}
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--sx-ink-secondary)',
                      }}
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
                        marginTop: '3px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        color: 'var(--sx-ink)',
                        fontSize: '13px',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`drop-loc-${listingId}`}
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--sx-ink-secondary)',
                      }}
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
                        marginTop: '3px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        color: 'var(--sx-ink)',
                        fontSize: '13px',
                      }}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`drop-dist-${listingId}`}
                      style={{
                        display: 'block',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: 'var(--sx-ink-secondary)',
                      }}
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
                        marginTop: '3px',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        border: '1px solid var(--sx-border)',
                        backgroundColor: 'var(--sx-surface-subtle)',
                        color: 'var(--sx-ink)',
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
                    backgroundColor: 'var(--sx-surface-subtle)',
                    border: '1px solid var(--sx-border-subtle)',
                    fontSize: '12.5px',
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  Service Area: <strong>{localityName}</strong>, {district},{' '}
                  {state}
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  gap: '8px',
                  flexWrap: 'wrap',
                  alignItems: 'flex-end',
                }}
              >
                <div style={{ flex: '1 1 140px' }}>
                  <label
                    htmlFor={`partner-date-${listingId}`}
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--sx-ink-secondary)',
                    }}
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
                      marginTop: '3px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
                      fontSize: '13px',
                    }}
                  />
                </div>
                <div style={{ flex: '2 1 180px' }}>
                  <label
                    htmlFor={`partner-notes-${listingId}`}
                    style={{
                      display: 'block',
                      fontSize: '12px',
                      fontWeight: 600,
                      color: 'var(--sx-ink-secondary)',
                    }}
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
                      marginTop: '3px',
                      padding: '8px 10px',
                      borderRadius: '8px',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      color: 'var(--sx-ink)',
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
                    backgroundColor: 'var(--sx-brand)',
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
                style={{
                  marginTop: '10px',
                  fontSize: '12.5px',
                  color: 'var(--sx-danger)',
                  fontWeight: 600,
                }}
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
                      backgroundColor: 'var(--sx-surface-subtle)',
                      border: '1px solid var(--sx-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '10px',
                    }}
                  >
                    <div>
                      <div
                        style={{
                          fontWeight: 800,
                          fontSize: '14px',
                          color: 'var(--sx-ink)',
                        }}
                      >
                        {qt.partnerName}
                      </div>
                      <div
                        style={{
                          fontSize: '12px',
                          color: 'var(--sx-ink-muted)',
                        }}
                      >
                        Base {formatInr(qt.baseAmountInr)} + Tax{' '}
                        {formatInr(qt.taxAmountInr)}
                        {qt.estimatedDistanceKm != null
                          ? ` · ~${qt.estimatedDistanceKm.toFixed(1)} km`
                          : ''}{' '}
                        · SLA response ≤ {qt.sla.promisedResponseMinutes}m
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div
                        style={{
                          fontSize: '17px',
                          fontWeight: 800,
                          color: 'var(--sx-success)',
                        }}
                      >
                        {formatInr(qt.totalAmountInr)}
                      </div>
                      <div
                        style={{
                          fontSize: '11px',
                          color: 'var(--sx-ink-muted)',
                        }}
                      >
                        Valid until{' '}
                        {new Date(qt.validUntil).toLocaleDateString('en-IN')}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
          </section>

          {/* 4. Public Q&A Section */}
          <ListingMobileQa
            assistantHref={assistantHref}
            questions={questions}
            total={questionsTotal}
            isOwner={isOwner}
            error={qaError}
            askBusy={askBusy}
            askBody={newQuestionBody}
            onAskBodyChange={setNewQuestionBody}
            askAnonymous={askAnonymous}
            onAskAnonymousChange={setAskAnonymous}
            onAsk={handleAskQuestion}
            onRequireSession={requireSession}
            answerDrafts={answerDrafts}
            onAnswerDraftChange={(questionId, next) =>
              setAnswerDrafts((prev) => ({ ...prev, [questionId]: next }))
            }
            answeringId={answeringId}
            onAnswer={(questionId) => void handleAnswerQuestion(questionId)}
          />
          <section
            className="sx-desktop-only"
            aria-labelledby="public-listing-qa-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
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
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: 800,
                  color: 'var(--sx-ink)',
                }}
              >
                Public Questions &amp; Answers ({questionsTotal})
              </h2>
              {questionsLoading ? (
                <span
                  style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                >
                  Loading Q&amp;A…
                </span>
              ) : null}
            </div>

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
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border-subtle)',
                }}
              >
                <label
                  htmlFor={`ask-q-${listingId}`}
                  style={{
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: 'var(--sx-ink)',
                  }}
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
                    padding: '9px 11px',
                    borderRadius: '8px',
                    border: '1px solid var(--sx-border)',
                    backgroundColor: 'var(--sx-surface)',
                    color: 'var(--sx-ink)',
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
                      color: 'var(--sx-ink-secondary)',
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
                      backgroundColor: 'var(--sx-brand)',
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
                  color: 'var(--sx-danger)',
                  fontWeight: 600,
                }}
              >
                {qaError}
              </div>
            ) : null}

            {questions.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: 'var(--sx-ink-muted)',
                }}
              >
                No public questions yet. Ask the first question to help the
                community!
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
                      border: '1px solid var(--sx-border-subtle)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        fontSize: '12px',
                        color: 'var(--sx-ink-muted)',
                        marginBottom: '4px',
                      }}
                    >
                      <span>
                        <strong>
                          {q.asker?.displayName ?? 'Anonymous Buyer'}
                        </strong>
                        {q.isPinned ? ' · 📌 Pinned' : ''}
                      </span>
                      <span>
                        {new Date(q.createdAt).toLocaleDateString('en-IN')}
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: '14px',
                        fontWeight: 600,
                        color: 'var(--sx-ink)',
                      }}
                    >
                      Q: {q.body}
                    </div>

                    {q.answer ? (
                      <div
                        style={{
                          marginTop: '8px',
                          padding: '8px 10px',
                          borderRadius: '8px',
                          backgroundColor: 'rgba(5, 150, 105, 0.12)',
                          border: '1px solid rgba(5, 150, 105, 0.35)',
                          fontSize: '13.5px',
                          color: 'var(--sx-ink)',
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
                            border: '1px solid var(--sx-border)',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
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
                            backgroundColor: 'var(--sx-brand)',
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
                      <div
                        style={{
                          marginTop: '6px',
                          fontSize: '12px',
                          color: 'var(--sx-ink-muted)',
                        }}
                      >
                        Awaiting seller response
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* 5. Similar Listings Rail */}
          <ListingMobileSimilar items={similarListings} />
          <section
            className="sx-desktop-only"
            data-testid="similar-listings-rail"
            aria-labelledby="similar-listings-heading"
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '8px',
                marginBottom: '12px',
              }}
            >
              <h2
                id="similar-listings-heading"
                style={{
                  margin: 0,
                  fontSize: '16px',
                  fontWeight: 800,
                  color: 'var(--sx-ink)',
                }}
              >
                Similar Listings Nearby
              </h2>
              {similarLoading ? (
                <span
                  style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}
                >
                  Loading…
                </span>
              ) : null}
            </div>

            {similarListings.length === 0 ? (
              <p
                style={{
                  margin: 0,
                  fontSize: '13px',
                  color: 'var(--sx-ink-muted)',
                }}
              >
                Explore more{' '}
                <Link
                  href={`/?mode=${modeKey}`}
                  style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
                >
                  {theme.label} listings in {district} →
                </Link>
              </p>
            ) : (
              <div
                style={{
                  display: 'flex',
                  gap: '12px',
                  overflowX: 'auto',
                  paddingBottom: '6px',
                }}
              >
                {similarListings.map((sim) => (
                  <Link
                    key={sim.id}
                    href={`/listing/${encodeURIComponent(sim.id)}`}
                    style={{
                      minWidth: '210px',
                      maxWidth: '230px',
                      flexShrink: 0,
                      borderRadius: '12px',
                      overflow: 'hidden',
                      border: '1px solid var(--sx-border)',
                      backgroundColor: 'var(--sx-surface-subtle)',
                      textDecoration: 'none',
                      color: 'var(--sx-ink)',
                      display: 'flex',
                      flexDirection: 'column',
                    }}
                  >
                    <SimilarListingThumb item={sim} />
                    <div
                      style={{
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '16px',
                          fontWeight: 800,
                          color: 'var(--sx-ink)',
                        }}
                      >
                        {sim.price.formatted}
                      </div>
                      <div
                        style={{
                          fontSize: '13px',
                          fontWeight: 700,
                          color: 'var(--sx-ink)',
                          display: '-webkit-box',
                          WebkitLineClamp: 2,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {sim.title}
                      </div>
                      <div
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--sx-ink-muted)',
                        }}
                      >
                        {sim.localityName}, {sim.district}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
