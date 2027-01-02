'use client';

/**
 * Mobile (<=900px) building blocks of the listing detail page, mirroring
 * app/lib/features/listing. Everything here is hidden on desktop by `.sx-listing-m`.
 */

import type {
  ListingCardDto,
  ListingQuestionDto,
  ModeKey,
} from '@sellox/contracts';
import Link from 'next/link';
import {
  useEffect,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { formatCompactInr } from '../lib/consumerApi';
import { useWebLocale } from './LocaleProvider';
import { SxIcon } from './SxIcon';

/** Shows one wording on desktop and the app's (translated) wording on mobile. */
export function ListingSwapText({
  desktop,
  mobile,
}: {
  readonly desktop: ReactNode;
  readonly mobile: ReactNode;
}) {
  return (
    <>
      <span className="sx-desktop-only">{desktop}</span>
      <span className="sx-listing-m">{mobile}</span>
    </>
  );
}

/** Bottom sheet or centred dialog, rendered on <body> so no parent can clip it. */
export function ListingMobileSheet({
  title,
  onClose,
  variant = 'sheet',
  children,
}: {
  readonly title: string;
  readonly onClose: () => void;
  readonly variant?: 'sheet' | 'dialog';
  readonly children: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div
      className="sx-listing-m sx-listing-overlay"
      data-variant={variant}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="sx-listing-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <h2 className="sx-listing-sheet-title">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/** `⋮` menu under the mobile bar. */
export function ListingMobileMenu({
  onClose,
  children,
}: {
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (typeof document === 'undefined') return null;
  return createPortal(
    <div className="sx-listing-m sx-listing-menu-backdrop" onClick={onClose}>
      <div className="sx-listing-menu" role="menu">
        {children}
      </div>
    </div>,
    document.body,
  );
}

interface AskAiChip {
  readonly en: string;
  readonly ml: string;
}

const FAIR_PRICE: AskAiChip = { en: 'Fair price?', ml: 'ന്യായമായ വിലയാണോ?' };
const COMPARE_SIMILAR: AskAiChip = {
  en: 'Compare similar',
  ml: 'സമാനമായവ താരതമ്യം',
};
const ASK_SELLER: AskAiChip = {
  en: 'Ask seller',
  ml: 'വിൽപ്പനക്കാരനോട് ചോദിക്കുക',
};
const DEFAULT_CHIPS: readonly AskAiChip[] = [
  FAIR_PRICE,
  { en: 'What to check?', ml: 'എന്തൊക്കെ ശ്രദ്ധിക്കണം?' },
  ASK_SELLER,
];

/** Same labels as `AssistantPromptChip.forListing` in the app. */
const ASK_AI_CHIPS: Partial<Record<string, readonly AskAiChip[]>> = {
  real_estate: [
    FAIR_PRICE,
    { en: 'Legal & plot checklist', ml: 'രേഖകളും പ്ലോട്ടും പരിശോധിക്കൂ' },
    { en: 'Compare nearby', ml: 'അടുത്തുള്ളവ താരതമ്യം' },
  ],
  gadgets: [
    FAIR_PRICE,
    { en: 'Device check list', ml: 'പരിശോധിക്കേണ്ട കാര്യങ്ങൾ' },
    COMPARE_SIMILAR,
  ],
  motors: [
    FAIR_PRICE,
    { en: 'RC & inspection list', ml: 'RC & പരിശോധന ലിസ്റ്റ്' },
    COMPARE_SIMILAR,
  ],
  appliances: [
    FAIR_PRICE,
    { en: 'Appliance check list', ml: 'പരിശോധിക്കേണ്ട കാര്യങ്ങൾ' },
    COMPARE_SIMILAR,
  ],
  furniture: [
    FAIR_PRICE,
    { en: 'Wood & build check', ml: 'ഗുണമേന്മ പരിശോധന' },
    COMPARE_SIMILAR,
  ],
  fashion: [
    FAIR_PRICE,
    { en: 'Size & authenticity', ml: 'സൈസും ഗുണമേന്മയും' },
    ASK_SELLER,
  ],
  hobbies: [
    FAIR_PRICE,
    { en: 'Condition & parts', ml: 'അവസ്ഥയും ഭാഗങ്ങളും' },
    COMPARE_SIMILAR,
  ],
  pets: [
    { en: 'Vaccination & health', ml: 'വാക്സിനേഷനും ആരോഗ്യവും' },
    { en: 'Care checklist', ml: 'പരിപാലന ലിസ്റ്റ്' },
    { en: 'Ask owner', ml: 'ഉടമയോട് ചോദിക്കുക' },
  ],
  commercial: [
    FAIR_PRICE,
    { en: 'Specs & bill check', ml: 'സ്പെക്സ് & ബിൽ പരിശോധന' },
    COMPARE_SIMILAR,
  ],
  free: [
    { en: 'Still available?', ml: 'ഇപ്പോഴും ലഭ്യമാണോ?' },
    { en: 'Pickup timing', ml: 'പിക്കപ്പ് സമയം' },
    { en: 'Condition check', ml: 'അവസ്ഥ പരിശോധന' },
  ],
};

export function ListingMobileChips({
  assistantHref,
  modeKey,
  prompts,
  negotiable,
  openToExchange,
}: {
  readonly assistantHref: string;
  readonly modeKey: ModeKey;
  /** Full questions sent to the assistant, in the same order as the chips. */
  readonly prompts: readonly string[];
  readonly negotiable: boolean;
  readonly openToExchange: boolean;
}) {
  const { locale, tArb } = useWebLocale();
  const chips = ASK_AI_CHIPS[modeKey] ?? DEFAULT_CHIPS;
  return (
    <div className="sx-listing-m sx-listing-chips">
      <div className="sx-listing-chip-row">
        <Link href={assistantHref} className="sx-listing-chip">
          <SxIcon name="auto_awesome" size={16} color="var(--sx-mode-primary)" />
          {tArb('listingAskAi')}
        </Link>
        {negotiable ? (
          <span className="sx-listing-chip">{tArb('listingNegotiable')}</span>
        ) : null}
        {openToExchange ? (
          <span className="sx-listing-chip">{tArb('listingOpenToExchange')}</span>
        ) : null}
      </div>
      <div className="sx-listing-chip-scroll">
        {chips.map((chip, index) => (
          <Link
            key={chip.en}
            href={`${assistantHref}&q=${encodeURIComponent(prompts[index] ?? chip.en)}`}
            className="sx-listing-chip"
            data-small="true"
          >
            {locale === 'ml' ? chip.ml : chip.en}
          </Link>
        ))}
      </div>
    </div>
  );
}

export interface ListingMobileFairPriceData {
  readonly p25: number | null;
  readonly p75: number | null;
  readonly median: number | null;
  readonly verdict: string;
  readonly deltaPct: number | null;
  readonly sampleCount: number;
  readonly radiusKm: number;
  readonly windowDays: number;
  readonly summary: string;
}

type FairPriceTone = 'great' | 'fair' | 'high' | 'over' | 'unknown';

const TONE_META: Readonly<
  Record<FairPriceTone, { readonly icon: string; readonly labelKey: string }>
> = {
  great: { icon: 'trending_down', labelKey: 'shellFairPriceGreat' },
  fair: { icon: 'check_circle', labelKey: 'shellFairPriceFair' },
  high: { icon: 'trending_up', labelKey: 'shellFairPriceHigh' },
  over: { icon: 'warning', labelKey: 'shellFairPriceOverpriced' },
  unknown: { icon: 'help', labelKey: 'shellFairPriceUnknown' },
};

function toneFor(verdict: string, deltaPct: number | null): FairPriceTone {
  if (verdict === 'GOOD') return 'great';
  if (verdict === 'FAIR') return 'fair';
  if (verdict === 'HIGH') {
    return deltaPct !== null && deltaPct > 25 ? 'over' : 'high';
  }
  return 'unknown';
}

export function ListingMobileFairPrice({
  priceInr,
  data,
}: {
  readonly priceInr: number;
  readonly data: ListingMobileFairPriceData;
}) {
  const { tArb } = useWebLocale();
  const [whyOpen, setWhyOpen] = useState<boolean>(false);
  const tone = toneFor(data.verdict, data.deltaPct);
  const meta = TONE_META[tone];
  const delta =
    data.deltaPct !== null && Math.round(data.deltaPct) !== 0
      ? ` · ${data.deltaPct > 0 ? '+' : ''}${Math.round(data.deltaPct)}%`
      : '';
  const { p25, p75 } = data;
  const hasRange = p25 !== null && p75 !== null && p75 > p25;
  let markerPct = 50;
  if (hasRange) {
    const pad = (p75 - p25) * 0.35;
    markerPct =
      Math.min(
        1,
        Math.max(0, (priceInr - p25 + pad) / (p75 - p25 + pad * 2)),
      ) * 100;
  }

  return (
    <div className="sx-listing-m sx-listing-card sx-listing-fair" data-tone={tone}>
      <div className="sx-listing-fair-head">
        <span className="sx-listing-fair-badge">
          <SxIcon name={meta.icon} size={14} strokeWidth={2.2} />
          {tArb(meta.labelKey)}
          {delta}
        </span>
        <button
          type="button"
          className="sx-listing-text-btn"
          onClick={() => setWhyOpen(true)}
        >
          <SxIcon name="help" size={18} />
          {tArb('listingFairPriceWhy')}
        </button>
      </div>
      {hasRange ? (
        <>
          <div className="sx-listing-fair-track" aria-hidden="true">
            <span className="sx-listing-fair-band" />
            <span
              className="sx-listing-fair-marker"
              style={{ left: `calc((100% - 14px) * ${(markerPct / 100).toFixed(4)})` }}
            />
          </div>
          <div className="sx-listing-fair-scale">
            <span>P25 {formatCompactInr(p25)}</span>
            <span>P75 {formatCompactInr(p75)}</span>
          </div>
        </>
      ) : (
        <p className="sx-listing-fair-note">{data.summary}</p>
      )}
      {whyOpen ? (
        <ListingMobileSheet
          title={tArb('listingFairPriceWhyTitle')}
          onClose={() => setWhyOpen(false)}
        >
          <p className="sx-listing-sheet-text">{data.summary}</p>
          <div className="sx-listing-facts">
            <span>{tArb('listingFairPriceComparables', { count: data.sampleCount })}</span>
            <span>
              {tArb('listingFairPriceRadius', { radiusKm: Math.round(data.radiusKm) })}
            </span>
            <span>{tArb('listingFairPriceWindow', { days: data.windowDays })}</span>
            {data.median !== null ? (
              <span>
                {tArb('listingFairPriceMedian', {
                  median: formatCompactInr(data.median),
                })}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            className="sx-listing-btn"
            data-primary="true"
            onClick={() => setWhyOpen(false)}
          >
            {tArb('listingGotIt')}
          </button>
        </ListingMobileSheet>
      ) : null}
    </div>
  );
}

export interface ListingMobilePriceEvent {
  readonly id: string;
  readonly kind: 'listed' | 'dropped' | 'raised';
  readonly priceInr: number;
  readonly occurredAt: string | null;
}

const PRICE_EVENT_KEYS = {
  listed: 'listingPriceEventListed',
  dropped: 'listingPriceEventDropped',
  raised: 'listingPriceEventRaised',
} as const;

export function ListingMobilePriceHistory({
  events,
}: {
  readonly events: readonly ListingMobilePriceEvent[];
}) {
  const { locale, tArb } = useWebLocale();
  const [open, setOpen] = useState<boolean>(false);
  return (
    <div className="sx-listing-m sx-listing-card sx-listing-history">
      <button
        type="button"
        className="sx-listing-history-toggle"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
      >
        <SxIcon name="history" size={18} color="var(--sx-mode-primary)" />
        <span>{tArb('listingPriceHistoryTitle', { count: events.length })}</span>
        <SxIcon
          name="chevron_down"
          size={20}
          style={{ transform: open ? 'rotate(180deg)' : undefined }}
        />
      </button>
      {open ? (
        <ul className="sx-listing-history-list">
          {events.map((event) => (
            <li key={event.id} data-kind={event.kind}>
              <span>
                <strong>{tArb(PRICE_EVENT_KEYS[event.kind])}</strong>
                {event.occurredAt ? (
                  <small>{formatListingDate(event.occurredAt, locale)}</small>
                ) : null}
              </span>
              <b>{formatCompactInr(event.priceInr)}</b>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

export function formatListingDate(iso: string, locale: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString(locale === 'ml' ? 'ml-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}

export function ListingMobileQa({
  assistantHref,
  questions,
  total,
  isOwner,
  error,
  askBusy,
  askBody,
  onAskBodyChange,
  askAnonymous,
  onAskAnonymousChange,
  onAsk,
  onRequireSession,
  answerDrafts,
  onAnswerDraftChange,
  answeringId,
  onAnswer,
}: {
  readonly assistantHref: string;
  readonly questions: readonly ListingQuestionDto[];
  readonly total: number;
  readonly isOwner: boolean;
  readonly error: string | null;
  readonly askBusy: boolean;
  readonly askBody: string;
  readonly onAskBodyChange: (next: string) => void;
  readonly askAnonymous: boolean;
  readonly onAskAnonymousChange: (next: boolean) => void;
  /** Resolves to true once the question is posted. */
  readonly onAsk: (event: FormEvent) => Promise<boolean>;
  /** Returns false (and leaves for the login page) for signed-out visitors. */
  readonly onRequireSession: () => boolean;
  readonly answerDrafts: Readonly<Record<string, string>>;
  readonly onAnswerDraftChange: (questionId: string, next: string) => void;
  readonly answeringId: string | null;
  readonly onAnswer: (questionId: string) => void;
}) {
  const { tArb } = useWebLocale();
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  return (
    <div className="sx-listing-m sx-listing-qa">
      <div className="sx-listing-qa-head">
        <h2 className="sx-listing-h3">{tArb('listingQaTitle', { count: total })}</h2>
        <Link href={assistantHref} className="sx-listing-chip">
          <SxIcon name="auto_awesome" size={16} color="var(--sx-mode-primary)" />
          {tArb('listingAskAi')}
        </Link>
      </div>

      {questions.length === 0 ? (
        <p className="sx-listing-muted">{tArb('listingQaEmpty')}</p>
      ) : (
        <ul className="sx-listing-qa-list">
          {questions.map((q) => (
            <li key={q.id} className="sx-listing-card">
              <strong>Q: {q.body}</strong>
              {q.asker?.displayName ? <small>{q.asker.displayName}</small> : null}
              {q.answer ? (
                <p>
                  <span className="sx-listing-owner-badge">
                    {tArb('listingQaOwnerBadge')}
                  </span>
                  {q.answer}
                </p>
              ) : isOwner ? (
                <div className="sx-listing-answer">
                  <input
                    type="text"
                    aria-label={`Q: ${q.body}`}
                    value={answerDrafts[q.id] ?? ''}
                    maxLength={1000}
                    onChange={(e) => onAnswerDraftChange(q.id, e.target.value)}
                  />
                  <button
                    type="button"
                    className="sx-listing-btn"
                    data-primary="true"
                    disabled={answeringId === q.id}
                    onClick={() => onAnswer(q.id)}
                  >
                    {tArb('listingSubmit')}
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {error && !dialogOpen ? (
        <p role="alert" className="sx-listing-error">
          {error}
        </p>
      ) : null}

      {!isOwner ? (
        <button
          type="button"
          className="sx-listing-btn sx-listing-ask-btn"
          onClick={() => {
            if (onRequireSession()) setDialogOpen(true);
          }}
        >
          <SxIcon name="forum" size={18} />
          {tArb('listingQaAskButton')}
        </button>
      ) : null}

      {dialogOpen ? (
        <ListingMobileSheet
          variant="dialog"
          title={tArb('listingAskQuestionTitle')}
          onClose={() => setDialogOpen(false)}
        >
          <form
            onSubmit={(e) => {
              void onAsk(e).then((posted) => {
                if (posted) setDialogOpen(false);
              });
            }}
          >
            <textarea
              className="sx-listing-field"
              rows={3}
              autoFocus
              maxLength={500}
              value={askBody}
              aria-label={tArb('listingAskQuestionTitle')}
              placeholder={tArb('listingAskQuestionHint')}
              onChange={(e) => onAskBodyChange(e.target.value)}
            />
            <label className="sx-listing-check">
              <input
                type="checkbox"
                checked={askAnonymous}
                onChange={(e) => onAskAnonymousChange(e.target.checked)}
              />
              Ask anonymously
            </label>
            {error ? (
              <p role="alert" className="sx-listing-error">
                {error}
              </p>
            ) : null}
            <div className="sx-listing-sheet-actions">
              <button
                type="button"
                className="sx-listing-text-btn"
                onClick={() => setDialogOpen(false)}
              >
                {tArb('listingCancel')}
              </button>
              <button
                type="submit"
                className="sx-listing-btn"
                data-primary="true"
                disabled={askBusy}
              >
                {tArb('listingPostQuestion')}
              </button>
            </div>
          </form>
        </ListingMobileSheet>
      ) : null}
    </div>
  );
}

export function ListingMobileSimilar({
  items,
}: {
  readonly items: readonly ListingCardDto[];
}) {
  const { tArb } = useWebLocale();
  if (items.length === 0) return null;
  return (
    <div className="sx-listing-m sx-listing-similar">
      <h2 className="sx-listing-h3">{tArb('listingSimilarListingsTitle')}</h2>
      <div className="sx-listing-similar-rail">
        {items.map((item) => (
          <Link
            key={item.id}
            href={`/listing/${encodeURIComponent(item.id)}`}
            className="sx-listing-card"
          >
            <strong>{item.title}</strong>
            <b>{item.price.shortFormatted ?? item.price.formatted}</b>
            <small>{item.localityName}</small>
          </Link>
        ))}
      </div>
    </div>
  );
}
