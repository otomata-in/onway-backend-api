'use client';

import type { DealerDetailDto, DealerDto } from '@sellox/contracts';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import {
  changeFilters,
  filtersFromSearch,
  filtersToSearch,
  hasFilters,
  type DealerFilters,
} from '../_lib/filters';
import { countLabel } from '../_lib/labels';
import { listReturn } from '../_lib/listReturn';
import { useDealerList } from '../_lib/useDealerList';
import { useDealersApi } from '../_lib/useDealersApi';
import { usePeople } from '../_lib/usePeople';
import { AssignBar } from './AssignBar';
import { DealerDialogs, type DealerDialogKind } from './DealerDialogs';
import { DealerTable } from './DealerTable';
import { ErrorNote, LoadError, Loading, SuccessNote } from './Feedback';
import { FilterBar } from './FilterBar';
import { ImportChip } from './ImportChip';
import { StatusFilter } from './StatusFilter';

const NONE: ReadonlySet<string> = new Set();

export function DealerList() {
  const api = useDealersApi();
  const search = useSearchParams().toString();
  const filters = useMemo(() => filtersFromSearch(new URLSearchParams(search)), [search]);
  const list = useDealerList(api, filters);
  const { me, team } = usePeople(api);
  const [selected, setSelected] = useState(NONE);
  const [dialog, setDialog] = useState<{ id: string; kind: DealerDialogKind } | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    listReturn.canGoBack = false;
  }, []);

  const view = filtersToSearch(filters);
  useEffect(() => {
    setSelected(NONE);
    setMessage(null);
  }, [view]);

  // The History API keeps the scroll position and does not ask the server for the same page again.
  const go = (next: DealerFilters, how: 'pushState' | 'replaceState' = 'pushState') => {
    const query = filtersToSearch(next);
    window.history[how](null, '', query ? `/dealers?${query}` : '/dealers');
  };
  const change = (patch: Partial<DealerFilters>) => go(changeFilters(filters, patch));

  const select = (ids: readonly string[], on: boolean) => {
    const next = new Set(selected);
    ids.forEach((id) => (on ? next.add(id) : next.delete(id)));
    setSelected(next);
    setMessage(null);
  };

  const { page, facets } = list;
  const callbacksDue = facets?.callbackDue ?? 0;
  const open: DealerDto | undefined = page?.dealers.find((dealer) => dealer.id === dialog?.id);

  const saved = (dealer: DealerDetailDto) => {
    list.replaceDealer(dealer);
    setDialog(null);
    setMessage(`Saved: ${dealer.name}`);
  };

  return (
    <div className="dl-stack">
      <header className="dl-page-head">
        <h1>Dealers</h1>
        <div className="dl-button-row">
          <button
            type="button"
            className={callbacksDue > 0 ? 'dl-button dl-due' : 'dl-button'}
            aria-pressed={filters.callbackDue ?? false}
            onClick={() => change({ callbackDue: filters.callbackDue ? undefined : true })}
          >
            Callbacks due ({callbacksDue.toLocaleString('en-IN')})
          </button>
          <Link href="/dealers/new" className="dl-button">
            Add dealer
          </Link>
        </div>
      </header>

      <StatusFilter facets={facets} value={filters.stage} onChange={(stage) => change({ stage })} />
      <FilterBar
        filters={filters}
        facets={facets}
        placesReady={list.placesReady}
        team={team}
        me={me}
        onSearch={(q) => go(changeFilters(filters, { q: q || undefined }), 'replaceState')}
        onChange={change}
        onClear={() => go({})}
      />
      {filters.importId ? (
        <ImportChip
          api={api}
          importId={filters.importId}
          onRemove={() => change({ importId: undefined })}
        />
      ) : null}
      {list.facetsFailed && !list.error ? (
        <ErrorNote>
          The counts could not be loaded.{' '}
          <button type="button" className="dl-link" onClick={list.refresh}>
            Try again
          </button>
        </ErrorNote>
      ) : null}

      <div className="dl-list-head">
        <p role="status" className="dl-total">
          {list.loading ? 'Loading...' : page && !list.error ? countLabel(page.total, 'dealer') : ''}
        </p>
        {message ? <SuccessNote>{message}</SuccessNote> : null}
      </div>

      {list.error ? (
        <LoadError error={list.error} onRetry={list.refresh} />
      ) : !page ? (
        <Loading label="Loading dealers..." />
      ) : page.dealers.length === 0 ? (
        <EmptyList filtered={hasFilters(filters)} onClear={() => go({})} />
      ) : (
        <div className="dl-stack" aria-busy={list.loading}>
          <DealerTable
            dealers={page.dealers}
            selected={selected}
            onSelect={select}
            onOpen={(dealer, kind) => {
              setMessage(null);
              setDialog({ id: dealer.id, kind });
            }}
          />
          {list.moreError ? (
            <LoadError error={list.moreError} onRetry={() => void list.loadMore()} />
          ) : page.nextCursor ? (
            <button
              type="button"
              className="dl-button dl-more"
              disabled={list.loading || list.loadingMore}
              onClick={() => void list.loadMore()}
            >
              {list.loadingMore ? 'Loading...' : 'Load more'}
            </button>
          ) : null}
        </div>
      )}

      {selected.size > 0 ? (
        <AssignBar
          api={api}
          selected={selected}
          team={team}
          me={me}
          onDone={(updated) => {
            setSelected(NONE);
            setMessage(`${countLabel(updated, 'dealer')} assigned`);
            list.refresh();
          }}
          onClear={() => setSelected(NONE)}
        />
      ) : null}
      {dialog && open ? (
        <DealerDialogs
          key={`${dialog.id}-${dialog.kind}`}
          api={api}
          dealer={open}
          kind={dialog.kind}
          onSaved={saved}
          onReloaded={list.replaceDealer}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  );
}

function EmptyList({
  filtered,
  onClear,
}: {
  readonly filtered: boolean;
  readonly onClear: () => void;
}) {
  return (
    <div className="dl-state dl-card">
      <p>{filtered ? 'No dealers match these filters.' : 'No dealers yet.'}</p>
      {filtered ? (
        <button type="button" className="dl-button" onClick={onClear}>
          Clear filters
        </button>
      ) : (
        <Link href="/dealers/import" className="dl-button dl-primary">
          Import a sheet
        </Link>
      )}
    </div>
  );
}
