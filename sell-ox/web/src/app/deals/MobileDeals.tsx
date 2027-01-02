'use client';

import type {
  ConversationDetailDto,
  ConversationRoleFilter,
  DealStage,
  MessageDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useT, useWebLocale } from '../../components/LocaleProvider';
import { SxIcon } from '../../components/SxIcon';
import { formatCompactInr, formatInr } from '../../lib/consumerApi';

/** Same storage keys as the app (`focus_deals_provider.dart`). */
const FOCUS_IDS_KEY = 'deals_focus_ids_v1';
const OUT_OF_FOCUS_IDS_KEY = 'deals_out_of_focus_ids_v1';
const TOAST_MS = 2000;

type Translate = ReturnType<typeof useT>;

function readIdSet(key: string): ReadonlySet<string> {
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]');
    return new Set(
      Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : [],
    );
  } catch {
    return new Set();
  }
}

function writeIdSet(key: string, ids: ReadonlySet<string>): void {
  try {
    window.localStorage.setItem(key, JSON.stringify([...ids]));
  } catch {
    // Private mode: the pin still applies until the page is closed.
  }
}

export function dealPriceLabel(price: ConversationDetailDto['listing']['price']): string {
  return price.amountInr >= 100_000
    ? formatCompactInr(price.amountInr)
    : price.formatted || formatInr(price.amountInr);
}

function relativeDateLabel(iso: string | null, locale: string, t: Translate): string {
  const ms = iso ? Date.parse(iso) : NaN;
  if (!Number.isFinite(ms)) return '';
  const minutes = Math.floor((Date.now() - ms) / 60_000);
  if (minutes < 1) return t('timeJustNow');
  if (minutes < 60) return t('timeMinutesAgo', { minutes });
  if (minutes < 24 * 60) return t('timeHoursAgo', { hours: Math.floor(minutes / 60) });
  const days = Math.floor(minutes / (24 * 60));
  if (days < 7) return t('timeDaysAgo', { days });
  const year = (value: number) =>
    new Date(value).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', year: 'numeric' });
  return new Date(ms).toLocaleDateString(`${locale}-IN`, {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    ...(year(ms) === year(Date.now()) ? {} : { year: 'numeric' as const }),
  });
}

function lastMessagePreview(message: MessageDto | null, t: Translate): string {
  if (!message) return '—';
  if (message.body?.trim()) return message.body;
  if (message.type === 'IMAGE') return t('dealsPhotoLabel');
  if (message.type === 'OFFER') {
    return message.offer
      ? `${t('offerTitle')} · ${formatInr(message.offer.amountInr)}`
      : t('offerTitle');
  }
  return message.type === 'VISIT' ? t('dealsVisitScheduleLabel') : '—';
}

export function DealThumb({
  listing,
  size,
}: {
  readonly listing: ConversationDetailDto['listing'];
  readonly size: number;
}) {
  const url = listing.thumbnail?.variants.thumb320 ?? listing.thumbnail?.variants.card720 ?? null;
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  return (
    <span className="sx-chat-thumb" style={{ width: size, height: size }}>
      {url && url !== failedUrl ? (
        <img src={url} alt="" loading="lazy" onError={() => setFailedUrl(url)} />
      ) : (
        <SxIcon name="image" size={22} />
      )}
    </span>
  );
}

function FilterChip({
  selected,
  onClick,
  children,
}: {
  readonly selected: boolean;
  readonly onClick: () => void;
  readonly children: ReactNode;
}) {
  return (
    <button type="button" className="sx-chat-chip" aria-pressed={selected} onClick={onClick}>
      {selected && <SxIcon name="check" size={18} />}
      {children}
    </button>
  );
}

/** Deals inbox as in the app: filter rail, focus strip, compact conversation rows. */
export function MobileDealsInbox({
  conversations,
  loading,
  roleTab,
  onRoleTab,
  archived,
  onArchived,
  onOpen,
}: {
  readonly conversations: readonly ConversationDetailDto[];
  readonly loading: boolean;
  readonly roleTab: ConversationRoleFilter;
  readonly onRoleTab: (role: ConversationRoleFilter) => void;
  readonly archived: boolean;
  readonly onArchived: (archived: boolean) => void;
  readonly onOpen: (conversationId: string) => void;
}) {
  const { locale, tArb: t } = useWebLocale();
  const [focusIds, setFocusIds] = useState<ReadonlySet<string>>(() => new Set());
  const [hiddenIds, setHiddenIds] = useState<ReadonlySet<string>>(() => new Set());
  const [hiddenOpen, setHiddenOpen] = useState<boolean>(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFocusIds(readIdSet(FOCUS_IDS_KEY));
    setHiddenIds(readIdSet(OUT_OF_FOCUS_IDS_KEY));
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((text: string) => {
    setToast(text);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(null), TOAST_MS);
  }, []);

  const applySets = (nextFocus: ReadonlySet<string>, nextHidden: ReadonlySet<string>) => {
    setFocusIds(nextFocus);
    setHiddenIds(nextHidden);
    writeIdSet(FOCUS_IDS_KEY, nextFocus);
    writeIdSet(OUT_OF_FOCUS_IDS_KEY, nextHidden);
  };

  // A chat is either pinned or parked, never both.
  const toggleFocus = (id: string) => {
    const focus = new Set(focusIds);
    const hidden = new Set(hiddenIds);
    const added = !focus.delete(id);
    if (added) {
      focus.add(id);
      hidden.delete(id);
    }
    applySets(focus, hidden);
    showToast(t(added ? 'dealsFocusAddedToast' : 'dealsFocusRemovedToast'));
  };

  const toggleHidden = (id: string) => {
    const focus = new Set(focusIds);
    const hidden = new Set(hiddenIds);
    const added = !hidden.delete(id);
    if (added) {
      hidden.add(id);
      focus.delete(id);
    }
    applySets(focus, hidden);
    showToast(t(added ? 'dealsOutOfFocusAddedToast' : 'dealsOutOfFocusRemovedToast'));
  };

  const focused = conversations.filter((c) => focusIds.has(c.id));
  const parked = conversations.filter((c) => hiddenIds.has(c.id) && !focusIds.has(c.id));
  const regular = conversations.filter((c) => !focusIds.has(c.id) && !hiddenIds.has(c.id));
  const parkedUnread = parked.filter((c) => c.unreadCount > 0).length;

  const renderRow = (conv: ConversationDetailDto) => {
    const isFocused = focusIds.has(conv.id);
    const isParked = hiddenIds.has(conv.id);
    const unread = conv.unreadCount > 0;
    const date = relativeDateLabel(conv.lastMessageAt, locale, t);
    return (
      <li key={conv.id} className="sx-chat-row">
        <button
          type="button"
          className="sx-chat-row-open"
          aria-label={`${conv.counterpart.displayName}, ${conv.listing.title}`}
          onClick={() => onOpen(conv.id)}
        />
        <DealThumb listing={conv.listing} size={56} />
        <div className="sx-chat-row-body">
          <div className="sx-chat-row-top">
            <span className="sx-chat-row-name">
              <span>{conv.counterpart.displayName}</span>
              {conv.counterpart.verifications.includes('PHONE') && (
                <SxIcon name="verified" size={14} color="var(--sx-mode-primary)" />
              )}
            </span>
            {date && <span className="sx-chat-row-date">{date}</span>}
            <button
              type="button"
              className="sx-chat-row-toggle"
              data-on={isParked}
              aria-pressed={isParked}
              aria-label={t('dealsOutOfFocusAddedToast')}
              onClick={() => toggleHidden(conv.id)}
            >
              <SxIcon name="visibility_off" size={18} />
            </button>
            <button
              type="button"
              className="sx-chat-row-toggle sx-chat-row-star"
              data-on={isFocused}
              aria-pressed={isFocused}
              aria-label={t('dealsFocusAddedToast')}
              onClick={() => toggleFocus(conv.id)}
            >
              <SxIcon name="star" size={20} />
            </button>
          </div>
          <div className="sx-chat-row-title">
            {conv.listing.title} · {dealPriceLabel(conv.listing.price)}
          </div>
          <div className="sx-chat-row-last" data-unread={unread}>
            <span>{lastMessagePreview(conv.lastMessage, t)}</span>
            {unread && (
              <span
                className="sx-chat-row-badge"
                aria-label={t('dealsUnreadCount', { count: conv.unreadCount })}
              >
                {conv.unreadCount}
              </span>
            )}
          </div>
        </div>
      </li>
    );
  };

  const showAllEmpty = !archived && roleTab === 'all';
  const emptyText = archived
    ? t('dealsEmptyArchived')
    : roleTab === 'buyer'
      ? t('dealsEmptyBuying')
      : roleTab === 'seller'
        ? t('dealsEmptySelling')
        : t('dealsEmptyAllTitle');

  return (
    <div className="sx-chat-inbox">
      <div className="sx-chat-rail sx-chat-inbox-rail sx-scrollbar-hidden">
        <FilterChip selected={roleTab === 'all'} onClick={() => onRoleTab('all')}>
          {t('dealsRoleAll')}
        </FilterChip>
        <FilterChip selected={roleTab === 'buyer'} onClick={() => onRoleTab('buyer')}>
          {t('dealsRoleBuying')}
        </FilterChip>
        <FilterChip selected={roleTab === 'seller'} onClick={() => onRoleTab('seller')}>
          {t('dealsRoleSelling')}
        </FilterChip>
        <FilterChip selected={archived} onClick={() => onArchived(!archived)}>
          {t(archived ? 'dealsStatusArchived' : 'dealsStatusOpen')}
        </FilterChip>
        <Link href="/inbox/agent-actions" className="sx-chat-chip">
          <SxIcon name="fact_check" size={16} color="var(--sx-mode-primary)" />
          {t('dealsAiApprovals')}
        </Link>
      </div>

      {loading && conversations.length === 0 ? (
        <div className="sx-chat-empty" role="status">
          {t('statusLoading')}
        </div>
      ) : conversations.length === 0 ? (
        <div className="sx-chat-empty">
          <SxIcon name="chat_bubble" size={48} color="var(--sx-ink-muted)" strokeWidth={1.4} />
          <strong>{emptyText}</strong>
          {showAllEmpty && (
            <>
              <span>{t('dealsEmptyAllSubtitle')}</span>
              <Link href="/explore" className="sx-chat-btn sx-chat-btn-primary">
                {t('dealsExploreNearby')}
              </Link>
            </>
          )}
        </div>
      ) : (
        <>
          <div className="sx-chat-focus">
            <SxIcon name="star" size={18} style={{ fill: 'currentColor' }} />
            <span>
              {focused.length > 0
                ? t('dealsMainFocusHeaderCount', { count: focused.length })
                : t('dealsMainFocusHeaderEmpty')}
            </span>
          </div>
          {focused.length > 0 && (
            <>
              <ul className="sx-chat-rows">{focused.map(renderRow)}</ul>
              <div className="sx-chat-section-label">{t('dealsAllConversations')}</div>
            </>
          )}
          <ul className="sx-chat-rows">{regular.map(renderRow)}</ul>
          {parked.length > 0 && (
            <>
              <button
                type="button"
                className="sx-chat-parked"
                aria-expanded={hiddenOpen}
                onClick={() => setHiddenOpen((prev) => !prev)}
              >
                <SxIcon name="visibility_off" size={18} color="var(--sx-ink-muted)" />
                <span>{t('dealsOutOfFocusHeaderCount', { count: parked.length })}</span>
                {parkedUnread > 0 && <span className="sx-chat-row-badge">{parkedUnread}</span>}
                <SxIcon
                  name="chevron_down"
                  size={20}
                  color="var(--sx-ink-muted)"
                  style={{ transform: hiddenOpen ? 'rotate(180deg)' : 'none' }}
                />
              </button>
              {hiddenOpen && <ul className="sx-chat-rows">{parked.map(renderRow)}</ul>}
            </>
          )}
        </>
      )}

      {toast && (
        <div className="sx-chat-toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}

const STAGE_ICONS: readonly { readonly key: string; readonly icon: string }[] = [
  { key: 'dealsTimelineInquiry', icon: 'chat_bubble' },
  { key: 'dealsTimelineNegotiating', icon: 'local_offer' },
  { key: 'dealsTimelineVisitScheduled', icon: 'calendar_today' },
  { key: 'dealsTimelineAgreed', icon: 'handshake' },
  { key: 'dealsTimelineCompleted', icon: 'check_circle' },
];

export function MobileDealStageCard({
  stage,
  activeIndex,
}: {
  readonly stage: DealStage;
  readonly activeIndex: number;
}) {
  const t = useT();
  const cancelled = stage === 'CANCELLED';
  return (
    <div
      className="sx-chat-stage-card"
      role="group"
      aria-label={t('dealsProgressStageSemantics', { stage: stage.replaceAll('_', ' ') })}
    >
      <div className="sx-chat-stage-head">
        <strong>{t('dealsTimelineTitle')}</strong>
        {cancelled ? (
          <span className="sx-chat-stage-cancelled">{t('dealsCancelled')}</span>
        ) : (
          <span>
            {activeIndex + 1}/{STAGE_ICONS.length}
          </span>
        )}
      </div>
      <ol className="sx-chat-stage-steps">
        {STAGE_ICONS.map((step, index) => {
          const done = !cancelled && (index < activeIndex || stage === 'COMPLETED');
          const current = !cancelled && !done && index === activeIndex;
          return (
            <li key={step.key} data-state={done ? 'done' : current ? 'current' : 'next'}>
              <SxIcon name={done ? 'check_circle' : step.icon} size={15} />
              {t(step.key)}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Bottom sheet on phones; on desktop the content stays inline where it is used. */
export function DealPanel({
  sheet,
  label,
  onClose,
  children,
}: {
  readonly sheet: boolean;
  readonly label: string;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const t = useT();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!sheet) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sheet]);

  if (!sheet) return <>{children}</>;
  return (
    <div className="sx-chat-sheet-backdrop" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className="sx-chat-sheet"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="sx-chat-sheet-bar">
          <span className="sx-chat-sheet-handle" aria-hidden="true" />
          <button
            type="button"
            className="sx-chat-sheet-close"
            aria-label={t('actionClose')}
            onClick={onClose}
          >
            <SxIcon name="close" size={22} />
          </button>
        </div>
        <div className="sx-chat-sheet-body">{children}</div>
      </div>
    </div>
  );
}
