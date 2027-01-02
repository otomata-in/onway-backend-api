import {
  DealerFilterQuerySchema,
  type DealerFilterQuery,
  type ListDealersQuery,
} from '@sellox/contracts';

export type DealerFilters = DealerFilterQuery;

const KEYS = Object.keys(DealerFilterQuerySchema.shape) as (keyof DealerFilters)[];

/** Reads each filter on its own, so one bad value in a saved link does not lose the others. */
export function filtersFromSearch(search: URLSearchParams): DealerFilters {
  const filters: Record<string, unknown> = {};
  for (const key of KEYS) {
    const parsed = DealerFilterQuerySchema.shape[key].safeParse(search.get(key) ?? undefined);
    if (parsed.success && parsed.data) {
      filters[key] = parsed.data;
    }
  }
  return filters as DealerFilters;
}

/** Always in the same order, so it also works as a key for the current view. */
export function filtersToSearch(filters: DealerFilters): string {
  const search = new URLSearchParams();
  for (const key of KEYS) {
    const value = filters[key];
    if (value) {
      search.set(key, String(value));
    }
  }
  return search.toString();
}

export function changeFilters(filters: DealerFilters, patch: Partial<DealerFilters>): DealerFilters {
  const next = { ...filters, ...patch };
  if ('district' in patch && patch.district !== filters.district) {
    delete next.locality;
  }
  return next;
}

/** Filters behind the "Filters" button on phones: all except search and the status row. */
export function countPanelFilters(filters: DealerFilters): number {
  return [
    filters.district,
    filters.locality,
    filters.catalogStatus,
    filters.assigneeId,
    filters.includeMapFinds,
  ].filter(Boolean).length;
}

export function hasFilters(filters: DealerFilters): boolean {
  return filtersToSearch(filters) !== '';
}

/** People waiting for a call come first when the view is about callbacks. */
export function sortFor(filters: DealerFilters): NonNullable<ListDealersQuery['sort']> {
  return filters.callbackDue || filters.stage === 'CALLBACK_WAITING' ? 'callback' : 'name';
}
