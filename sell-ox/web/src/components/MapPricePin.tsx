'use client';

import type { MapPinDto, ModeKey, PriceVerdict } from '@sellox/contracts';
import type { CSSProperties, MouseEvent } from 'react';
import { MODE_THEMES, formatCompactInr } from '../lib/consumerApi';

const SKIP_LEADING_WORDS = new Set([
  'apple',
  'new',
  'used',
  'brand',
  'mint',
  'fresh',
  'urgent',
  'sale',
  'for',
  'rent',
  'sell',
  'almost',
  'single',
  'owner',
  'verified',
]);

const AREA_UNITS = new Set([
  'cent',
  'cents',
  'acre',
  'acres',
  'sqft',
  'sq.ft',
  'bhk',
]);

/**
 * Extracts a compact 1–2 word (or short numeric-unit phrase like "10 Cent Plot")
 * scannable item hint from a listing title for map pins, matching Flutter's
 * `SxPricePin.shortHintFromTitle`.
 */
export function shortHintFromTitle(
  title: string | null | undefined,
  maxChars = 14,
): string {
  if (!title) return '';
  const cleaned = title
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[—–|,·/]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return '';

  const tokens = cleaned.split(' ').filter((t) => t.length > 0);
  while (
    tokens.length > 2 &&
    (SKIP_LEADING_WORDS.has(tokens[0]!.toLowerCase()) ||
      /^(19|20)\d{2}$/.test(tokens[0]!))
  ) {
    tokens.shift();
  }
  if (tokens.length === 0) return '';

  const first = tokens[0]!;
  const second = tokens.length >= 2 ? tokens[1]! : null;
  const third = tokens.length >= 3 ? tokens[2]! : null;

  // Support compact 3-token numeric+unit phrases like "10 Cent Plot" when <= maxChars
  if (
    second &&
    third &&
    /^\d+(\.\d+)?$/.test(first) &&
    AREA_UNITS.has(second.toLowerCase())
  ) {
    const triple = `${first} ${second} ${third}`;
    if (triple.length <= maxChars) return triple;
  }

  const combined = second ? `${first} ${second}` : first;
  if (combined.length <= maxChars) return combined;
  if (first.length <= maxChars) return first;
  return `${first.slice(0, Math.max(1, maxChars - 1))}…`;
}

export function getFairPriceDotColor(verdict: PriceVerdict | string): string | null {
  switch (verdict) {
    case 'GOOD':
      return '#15803D'; // greatDeal
    case 'FAIR':
      return '#0F766E'; // fairPrice
    case 'HIGH':
      return '#D97706'; // slightlyHigh
    case 'OVERPRICED':
      return '#DC2626'; // overpriced
    default:
      return null;
  }
}

export function ModePinIcon({
  modeKey,
  color,
  size = 13,
}: {
  readonly modeKey: ModeKey;
  readonly color: string;
  readonly size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: color,
    strokeWidth: 2.1,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    'aria-hidden': true as const,
    style: { flexShrink: 0, display: 'block' } as CSSProperties,
  };

  switch (modeKey) {
    case 'real_estate':
      return (
        <svg {...common}>
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
          <path d="M9.5 20v-5.5h5V20" />
        </svg>
      );
    case 'motors':
      return (
        <svg {...common}>
          <path d="M5 14l1.5-5h11L19 14" />
          <rect x="3" y="14" width="18" height="4.5" rx="1.5" />
          <circle cx="7" cy="19" r="1.5" />
          <circle cx="17" cy="19" r="1.5" />
        </svg>
      );
    case 'gadgets':
      return (
        <svg {...common}>
          <rect x="6" y="2.5" width="12" height="19" rx="2.2" />
          <line x1="11" y1="18" x2="13" y2="18" />
        </svg>
      );
    case 'appliances':
      return (
        <svg {...common}>
          <rect x="5" y="2.5" width="14" height="19" rx="2" />
          <line x1="5" y1="9" x2="19" y2="9" />
          <line x1="8.5" y1="5.8" x2="8.5" y2="6.2" />
          <line x1="8.5" y1="12.5" x2="8.5" y2="15.5" />
        </svg>
      );
    case 'furniture':
      return (
        <svg {...common}>
          <path d="M4 11V8a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v3" />
          <path d="M3 11h18v5H3z" />
          <path d="M5 16v3M19 16v3" />
        </svg>
      );
    case 'fashion':
      return (
        <svg {...common}>
          <path d="M6.5 4L10 6h4l3.5-2 3 3.5-2.5 2V20H6V9.5l-2.5-2z" />
        </svg>
      );
    case 'hobbies':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 3.5v17M3.5 12h17" />
        </svg>
      );
    case 'pets':
      return (
        <svg {...common}>
          <circle cx="7.5" cy="8" r="1.7" />
          <circle cx="12" cy="6.2" r="1.7" />
          <circle cx="16.5" cy="8" r="1.7" />
          <path d="M12 11c-3 0-5 2.4-4.5 4.8.4 1.7 2 2.2 4.5 2.2s4.1-.5 4.5-2.2C17 13.4 15 11 12 11z" />
        </svg>
      );
    case 'commercial':
      return (
        <svg {...common}>
          <rect x="4" y="4" width="16" height="17" rx="1.5" />
          <path d="M8 8h2M14 8h2M8 12h2M14 12h2M10 21v-4h4v4" />
        </svg>
      );
    case 'free':
      return (
        <svg {...common}>
          <rect x="4" y="9" width="16" height="11" rx="1.5" />
          <path d="M12 9v11M4 13h16" />
          <path d="M12 9c0-2.5-2.5-4-4-2.5S9.5 9 12 9zm0 0c0-2.5 2.5-4 4-2.5S14.5 9 12 9z" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 1 1 13 0c0 5.4-6.5 11-6.5 11z" />
          <circle cx="12" cy="10" r="2.2" />
        </svg>
      );
  }
}

export interface MapPricePinProps {
  readonly pin: MapPinDto;
  readonly isSelected?: boolean;
  readonly zoom?: number;
  readonly inSpiderfy?: boolean;
  readonly showFairPriceDot?: boolean;
  readonly scale?: number;
  readonly style?: CSSProperties;
  readonly onClick?: (e: MouseEvent<HTMLButtonElement>) => void;
}

export function MapPricePin({
  pin,
  isSelected = false,
  zoom = 13,
  inSpiderfy = false,
  showFairPriceDot = true,
  scale = 1,
  style,
  onClick,
}: MapPricePinProps) {
  const theme = MODE_THEMES[pin.modeKey] ?? MODE_THEMES.all;
  const isGiveaway = pin.listingType === 'GIVEAWAY' && pin.priceInr === 0;
  const priceLabel = isGiveaway
    ? 'Free'
    : pin.shortPrice && pin.shortPrice.trim().length > 0
      ? pin.shortPrice.trim()
      : formatCompactInr(pin.priceInr);

  const hint =
    inSpiderfy || zoom >= 13 ? shortHintFromTitle(pin.title, 14) : '';
  const hasHint = hint.length > 0;

  const dotColor = showFairPriceDot
    ? getFairPriceDotColor(pin.priceVerdict)
    : null;

  const effectiveScale = isSelected
    ? Number((scale * 1.14).toFixed(3))
    : scale;

  const borderRadius = pin.hasBoundary
    ? '6px'
    : hasHint
      ? '12px'
      : '999px';

  const borderColor = isSelected
    ? '#FFFFFF'
    : pin.isPromoted
      ? '#D97706'
      : theme.accent;

  const borderWidth = isSelected ? '2.25px' : '1.75px';

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isSelected}
      aria-label={`${pin.title ?? pin.publicCode} — ${priceLabel}${
        pin.isPromoted ? ', promoted' : ''
      }${pin.hasBoundary ? ', with plot boundary' : ''}`}
      style={{
        position: 'relative',
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1px',
        padding: hasHint ? '4px 9px' : '5px 9px',
        borderRadius,
        backgroundColor: isSelected ? theme.accent : 'var(--sx-surface, #FFFFFF)',
        color: isSelected ? '#FFFFFF' : 'var(--sx-ink, #0F172A)',
        border: `${borderWidth} solid ${borderColor}`,
        boxShadow: isSelected
          ? `0 6px 18px rgba(15, 23, 42, 0.34), 0 0 0 2px ${theme.accent}44`
          : '0 3px 10px rgba(15, 23, 42, 0.22)',
        cursor: 'pointer',
        whiteSpace: 'nowrap',
        lineHeight: 1.15,
        transform: `translate(-50%, -50%) scale(${effectiveScale})`,
        transition: 'transform 140ms ease, background-color 140ms ease, box-shadow 140ms ease',
        ...style,
      }}
    >
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        {dotColor ? (
          <span
            aria-hidden="true"
            title={`Price verdict: ${pin.priceVerdict}`}
            style={{
              width: '7px',
              height: '7px',
              borderRadius: '999px',
              backgroundColor: dotColor,
              border: '1.25px solid #FFFFFF',
              flexShrink: 0,
              boxShadow: '0 0 0 0.5px rgba(15,23,42,0.18)',
            }}
          />
        ) : null}

        <ModePinIcon
          modeKey={pin.modeKey}
          color={isSelected ? '#FFFFFF' : theme.accent}
          size={13}
        />

        <span
          style={{
            fontSize: '12px',
            fontWeight: 800,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '-0.01em',
          }}
        >
          {priceLabel}
        </span>

        {pin.isPromoted ? (
          <span
            aria-hidden="true"
            style={{
              fontSize: '10.5px',
              lineHeight: 1,
              color: isSelected ? '#FDE047' : '#D97706',
              marginLeft: '1px',
            }}
          >
            ★
          </span>
        ) : null}
      </span>

      {hasHint ? (
        <span
          className="sx-explore-pin-hint"
          style={{
            fontSize: '9.5px',
            fontWeight: 600,
            lineHeight: 1.1,
            maxWidth: '98px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: isSelected
              ? 'rgba(255, 255, 255, 0.92)'
              : 'var(--sx-ink-secondary, #334155)',
          }}
        >
          {hint}
        </span>
      ) : null}

      {pin.isNewSince ? (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: '-3px',
            right: '-3px',
            width: '8px',
            height: '8px',
            borderRadius: '999px',
            backgroundColor: theme.accent,
            border: '1.5px solid #FFFFFF',
          }}
        />
      ) : null}
    </button>
  );
}
