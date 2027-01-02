import { describe, expect, it, vi } from 'vitest';
import { SearchListingsQuerySchema } from '@sellox/contracts';
import { SearchApiService, type SearchApiServiceDeps } from '../src/modules/search/service.js';

function setup() {
  const page = { items: [], nextCursor: null, hasMore: false, totalApprox: 0 };
  const browse = vi.fn(async () => page);
  const searchP1 = vi.fn(async () => page);
  const service = new SearchApiService({
    prisma: {},
    redis: {},
    browse,
    searchP1,
  } as unknown as SearchApiServiceDeps);
  const run = (query: Record<string, string>) =>
    service.search(SearchListingsQuerySchema.parse(query), query);
  return { browse, searchP1, run };
}

describe('SearchApiService keyword with a chosen sort', () => {
  it.each(['newest', 'price_asc', 'price_desc', 'best_value', 'most_saved'])(
    'passes the search words on when sorted by %s',
    async (sort) => {
      const { browse, searchP1, run } = setup();
      await run({ q: ' activa ', sort });
      expect(searchP1).not.toHaveBeenCalled();
      expect(browse).toHaveBeenCalledWith(
        expect.objectContaining({ queryText: 'activa' }),
        expect.anything(),
      );
    },
  );

  it('sends no search words for a blank query', async () => {
    const { browse, run } = setup();
    await run({ q: '  ', sort: 'price_asc' }).catch(() => undefined);
    await run({ sort: 'price_asc' });
    for (const [input] of browse.mock.calls as unknown as [Record<string, unknown>][]) {
      expect(input).not.toHaveProperty('queryText');
    }
  });

  it('keeps relevance search as the default for a keyword', async () => {
    const { browse, searchP1, run } = setup();
    await run({ q: 'activa' });
    expect(searchP1).toHaveBeenCalledOnce();
    expect(browse).not.toHaveBeenCalled();
  });
});
