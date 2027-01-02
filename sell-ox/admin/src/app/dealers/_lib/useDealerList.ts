import type { DealerDto, DealerFacetsDto } from '@sellox/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { filtersToSearch, sortFor, type DealerFilters } from './filters';

export interface DealerPage {
  readonly dealers: readonly DealerDto[];
  readonly total: number;
  readonly nextCursor: string | null;
}

/** Adds a page to the list. A dealer that moved between pages meanwhile is not shown twice. */
export function joinPages(first: DealerPage | null, next: DealerPage): DealerPage {
  const seen = new Set(first?.dealers.map((dealer) => dealer.id));
  return {
    ...next,
    dealers: [...(first?.dealers ?? []), ...next.dealers.filter((dealer) => !seen.has(dealer.id))],
  };
}

/** Keeps rows changed on this screen when an answer that was asked for earlier arrives late. */
export function keepNewer(
  page: DealerPage,
  changedHere: ReadonlyMap<string, DealerDto>,
): DealerPage {
  return {
    ...page,
    dealers: page.dealers.map((dealer) => {
      const local = changedHere.get(dealer.id);
      return local && local.version > dealer.version ? local : dealer;
    }),
  };
}

/** The last view, so coming back from a dealer shows the same rows at the same scroll position. */
let lastView: { key: string; page: DealerPage; facets: DealerFacetsDto | null } | null = null;

export function lastListHref(): string {
  return lastView?.key ? `/dealers?${lastView.key}` : '/dealers';
}

export function useDealerList(api: DealersApi, filters: DealerFilters) {
  const key = filtersToSearch(filters);
  const [page, setPage] = useState<DealerPage | null>(() =>
    lastView?.key === key ? lastView.page : null,
  );
  const [facets, setFacets] = useState<DealerFacetsDto | null>(() => lastView?.facets ?? null);
  const [error, setError] = useState<unknown>(null);
  /** Places belong to one district, so they cannot be offered while another one is loading. */
  const [placesFor, setPlacesFor] = useState<string | null>(null);
  const [facetsFailed, setFacetsFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<unknown>(null);

  const listRequest = useRef(0);
  const facetsRequest = useRef(0);
  const changedHere = useRef(new Map<string, DealerDto>());
  const movedSincePage = useRef(false);
  const pageRef = useRef(page);
  const pageKey = useRef(page ? key : null);
  const filtersRef = useRef(filters);
  filtersRef.current = filters;

  const fetchPage = useCallback(
    async (cursor: string | null): Promise<DealerPage> => {
      const { data, meta } = await api.list({
        ...filtersRef.current,
        sort: sortFor(filtersRef.current),
        limit: 50,
        ...(cursor ? { cursor } : {}),
      });
      return { dealers: data, total: meta.total, nextCursor: meta.nextCursor };
    },
    [api],
  );

  const show = useCallback((next: DealerPage) => {
    pageRef.current = keepNewer(next, changedHere.current);
    setPage(pageRef.current);
  }, []);

  const refreshFacets = useCallback(() => {
    const request = ++facetsRequest.current;
    const district = filtersRef.current.district ?? '';
    api.facets(filtersRef.current).then(
      (next) => {
        if (request === facetsRequest.current) {
          setFacets(next);
          setPlacesFor(district);
          setFacetsFailed(false);
        }
      },
      () => {
        if (request === facetsRequest.current) {
          setFacetsFailed(true);
        }
      },
    );
  }, [api]);

  /** Loads as many rows as are on screen, so a refresh does not shorten the list. */
  const refreshList = useCallback(async () => {
    const request = ++listRequest.current;
    const isCurrent = () => request === listRequest.current;
    const forKey = filtersToSearch(filtersRef.current);
    const wanted = pageKey.current === forKey ? (pageRef.current?.dealers.length ?? 0) : 0;
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    setMoreError(null);
    try {
      let next = await fetchPage(null);
      while (isCurrent() && next.nextCursor && next.dealers.length < wanted) {
        next = joinPages(next, await fetchPage(next.nextCursor));
      }
      if (isCurrent()) {
        pageKey.current = forKey;
        movedSincePage.current = false;
        show(next);
        setLoading(false);
      }
    } catch (reason) {
      if (isCurrent()) {
        setError(reason);
        setLoading(false);
      }
    }
  }, [fetchPage, show]);

  const refresh = useCallback(() => {
    void refreshList();
    refreshFacets();
  }, [refreshFacets, refreshList]);

  useEffect(() => {
    refresh();
    return () => {
      listRequest.current += 1;
      facetsRequest.current += 1;
    };
  }, [key, refresh]);

  useEffect(() => {
    if (page && pageKey.current !== null) {
      lastView = { key: pageKey.current, page, facets };
    }
  }, [facets, page]);

  /**
   * The cursor counts rows, and a dealer that was called leaves a filter like "New". The next page
   * would then skip dealers, so after a change this looks for the missing ones from the start.
   */
  const loadMore = useCallback(async () => {
    const current = pageRef.current;
    if (!current?.nextCursor) {
      return;
    }
    const request = ++listRequest.current;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const isCurrent = () => request === listRequest.current;
      let next = await fetchPage(movedSincePage.current ? null : current.nextCursor);
      let joined = joinPages(current, next);
      while (isCurrent() && next.nextCursor && joined.dealers.length < current.dealers.length + 25) {
        next = await fetchPage(next.nextCursor);
        joined = joinPages(joined, next);
      }
      if (isCurrent()) {
        movedSincePage.current = false;
        show(joined);
        setLoadingMore(false);
      }
    } catch (reason) {
      if (request === listRequest.current) {
        setMoreError(reason);
        setLoadingMore(false);
      }
    }
  }, [fetchPage, show]);

  /** Puts a saved dealer in its row and updates the counts; the row stays where it is. */
  const replaceDealer = useCallback(
    (dealer: DealerDto) => {
      changedHere.current.set(dealer.id, dealer);
      movedSincePage.current = true;
      if (pageRef.current) {
        show({
          ...pageRef.current,
          dealers: pageRef.current.dealers.map((row) => (row.id === dealer.id ? dealer : row)),
        });
      }
      refreshFacets();
    },
    [refreshFacets, show],
  );

  return {
    page,
    facets,
    placesReady: placesFor === (filters.district ?? ''),
    facetsFailed,
    error,
    loading,
    loadingMore,
    moreError,
    refresh,
    loadMore,
    replaceDealer,
  };
}
