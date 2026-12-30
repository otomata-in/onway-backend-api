'use client';

import type { ModeKey, PublicListingDto } from '@sellox/contracts';
import { useEffect, useState } from 'react';
import { getLocalizedModeLabel, type SupportedWebLocale } from '../lib/seoMetadata';
import { ListingCard } from './ListingCard';

export type ListingViewMode = 'large' | 'grid' | 'compact' | 'list';

const VIEW_STORAGE_KEY = 'sellox_listing_view_v1';

export interface HomeListingsBoardProps {
  readonly listings: readonly PublicListingDto[];
  readonly locale: SupportedWebLocale;
  readonly activeMode: ModeKey;
  readonly inspectedLabel: string;
}

function ViewLargeIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="18" height="11" rx="2" />
      <line x1="3" y1="18" x2="15" y2="18" />
      <line x1="3" y1="21" x2="11" y2="21" />
    </svg>
  );
}

function ViewGridIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" />
    </svg>
  );
}

function ViewCompactIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="3" width="4.5" height="4.5" rx="1" />
      <rect x="3" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="9.75" width="4.5" height="4.5" rx="1" />
      <rect x="3" y="16.5" width="4.5" height="4.5" rx="1" />
      <rect x="9.75" y="16.5" width="4.5" height="4.5" rx="1" />
      <rect x="16.5" y="16.5" width="4.5" height="4.5" rx="1" />
    </svg>
  );
}

function ViewListIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="15"
      height="15"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={active ? '2.2' : '1.9'}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="5" height="5" rx="1" />
      <line x1="11" y1="6.5" x2="21" y2="6.5" />
      <rect x="3" y="14" width="5" height="5" rx="1" />
      <line x1="11" y1="16.5" x2="21" y2="16.5" />
    </svg>
  );
}

export function HomeListingsBoard({
  listings,
  locale,
  activeMode,
  inspectedLabel,
}: HomeListingsBoardProps) {
  const [viewMode, setViewMode] = useState<ListingViewMode>('grid');

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
      if (saved === 'large' || saved === 'grid' || saved === 'compact' || saved === 'list') {
        setViewMode(saved);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleChangeView = (next: ListingViewMode) => {
    setViewMode(next);
    try {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
  };

  const cardVariant = viewMode === 'list' ? 'list' : 'grid';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span
          style={{
            fontSize: '12px',
            fontWeight: 600,
            color: 'var(--sx-ink-muted, #64748B)',
          }}
        >
          View:
        </span>
        <div
          role="group"
          aria-label="Change listing view layout"
          data-testid="home-listing-view-switcher"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '3px',
            padding: '3px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-surface-elevated, #F1F5F9)',
            border: '1px solid var(--sx-border, #CBD5E1)',
          }}
        >
          {(
            [
              { id: 'large', label: 'Large', icon: (a: boolean) => <ViewLargeIcon active={a} /> },
              { id: 'grid', label: 'Grid', icon: (a: boolean) => <ViewGridIcon active={a} /> },
              {
                id: 'compact',
                label: 'Compact',
                icon: (a: boolean) => <ViewCompactIcon active={a} />,
              },
              { id: 'list', label: 'List', icon: (a: boolean) => <ViewListIcon active={a} /> },
            ] as const
          ).map((opt) => {
            const active = viewMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleChangeView(opt.id)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  padding: '5px 10px',
                  borderRadius: '7px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 600,
                  backgroundColor: active
                    ? 'var(--sx-surface, #FFFFFF)'
                    : 'transparent',
                  color: active
                    ? 'var(--sx-brand, #7459D9)'
                    : 'var(--sx-ink-secondary, #475569)',
                  boxShadow: active ? '0 1px 3px rgba(15, 23, 42, 0.1)' : 'none',
                }}
              >
                {opt.icon(active)}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div
        className="sx-home-grid"
        data-view-mode={viewMode}
      >
        {listings.map((item) => (
          <ListingCard
            key={item.id}
            listing={item}
            variant={cardVariant}
            locale={locale}
            showModeBadge={activeMode === 'all'}
            modeLabel={getLocalizedModeLabel(item.modeKey, locale)}
            inspectedLabel={inspectedLabel}
          />
        ))}
      </div>
    </div>
  );
}

