'use client';

import type { DealerFacetsDto, DealerPortalMeDto, DealerTeamMemberDto } from '@sellox/contracts';
import { useEffect, useRef, useState } from 'react';
import { countPanelFilters, hasFilters, type DealerFilters } from '../_lib/filters';
import { CATALOG_LABELS, CATALOG_STATUSES } from '../_lib/labels';
import { memberOptions, type Option } from '../_lib/members';

const SEARCH_DELAY_MS = 300;

/** Keeps the chosen value in the list even when no dealer has it any more. */
function facetOptions(
  facet: readonly { readonly value: string; readonly count: number }[] | undefined,
  chosen: string | undefined,
): readonly Option[] {
  const options = (facet ?? []).map(({ value, count }) => ({ value, label: `${value} (${count})` }));
  return chosen && !options.some(({ value }) => value === chosen)
    ? [{ value: chosen, label: facet ? `${chosen} (0)` : chosen }, ...options]
    : options;
}

function FilterSelect({
  label,
  any,
  options,
  value,
  disabled = false,
  onChange,
}: {
  readonly label: string;
  readonly any: string;
  readonly options: readonly Option[];
  readonly value: string | undefined;
  readonly disabled?: boolean;
  readonly onChange: (value: string | undefined) => void;
}) {
  return (
    <label className="dl-field">
      <span>{label}</span>
      <select
        value={value ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value || undefined)}
      >
        <option value="">{any}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

function SearchBox({
  value,
  onSearch,
}: {
  readonly value: string;
  readonly onSearch: (text: string) => void;
}) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Follow Back, Forward and "Clear filters", but never overwrite what is being typed.
  useEffect(() => {
    if (value !== sent.current) {
      clearTimeout(timer.current);
      sent.current = value;
      setText(value);
    }
  }, [value]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const send = (next: string) => {
    clearTimeout(timer.current);
    sent.current = next.trim();
    onSearch(sent.current);
  };

  return (
    <form
      role="search"
      className="dl-search"
      onSubmit={(event) => {
        event.preventDefault();
        send(text);
      }}
    >
      <label className="dl-field">
        <span>Search</span>
        <input
          type="search"
          placeholder="Name, place or phone"
          maxLength={120}
          value={text}
          onChange={(event) => {
            const next = event.target.value;
            setText(next);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => send(next), SEARCH_DELAY_MS);
          }}
        />
      </label>
    </form>
  );
}

export function FilterBar({
  filters,
  facets,
  placesReady,
  team,
  me,
  onSearch,
  onChange,
  onClear,
}: {
  readonly filters: DealerFilters;
  readonly facets: DealerFacetsDto | null;
  readonly placesReady: boolean;
  readonly team: readonly DealerTeamMemberDto[];
  readonly me: DealerPortalMeDto | null;
  readonly onSearch: (text: string) => void;
  readonly onChange: (patch: Partial<DealerFilters>) => void;
  readonly onClear: () => void;
}) {
  const [open, setOpen] = useState(false);
  const active = countPanelFilters(filters);
  const mapFinds = facets?.mapFinds ?? 0;

  return (
    <section className="dl-filters" aria-label="Filters">
      <SearchBox value={filters.q ?? ''} onSearch={onSearch} />
      <button
        type="button"
        className="dl-button dl-filters-toggle"
        aria-expanded={open}
        aria-controls="dl-filter-panel"
        onClick={() => setOpen(!open)}
      >
        {active > 0 ? `Filters (${active})` : 'Filters'}
      </button>
      <div id="dl-filter-panel" className="dl-filter-panel" data-open={open}>
        <FilterSelect
          label="District"
          any="All districts"
          options={facetOptions(facets?.districts, filters.district)}
          value={filters.district}
          onChange={(district) => onChange({ district })}
        />
        <FilterSelect
          label="Place"
          any="All places"
          options={facetOptions(facets?.localities, filters.locality)}
          value={filters.locality}
          disabled={!placesReady}
          onChange={(locality) => onChange({ locality })}
        />
        <FilterSelect
          label="Catalog"
          any="Any"
          options={CATALOG_STATUSES.map((value) => ({
            value,
            label: facets
              ? `${CATALOG_LABELS[value]} (${facets.catalogStatuses[value] ?? 0})`
              : CATALOG_LABELS[value],
          }))}
          value={filters.catalogStatus}
          onChange={(value) =>
            onChange({ catalogStatus: value as DealerFilters['catalogStatus'] })
          }
        />
        <FilterSelect
          label="Assigned to"
          any="Anyone"
          options={[
            { value: 'none', label: 'Nobody' },
            ...memberOptions(team, me, filters.assigneeId),
          ]}
          value={filters.assigneeId}
          onChange={(assigneeId) => onChange({ assigneeId })}
        />
        {mapFinds > 0 || filters.includeMapFinds ? (
          <label className="dl-check">
            <input
              type="checkbox"
              checked={filters.includeMapFinds ?? false}
              onChange={(event) =>
                onChange({ includeMapFinds: event.target.checked || undefined })
              }
            />
            Include dealers found on the map ({mapFinds.toLocaleString('en-IN')})
          </label>
        ) : null}
      </div>
      {hasFilters(filters) ? (
        <button type="button" className="dl-button dl-quiet dl-clear" onClick={onClear}>
          Clear filters
        </button>
      ) : null}
    </section>
  );
}
