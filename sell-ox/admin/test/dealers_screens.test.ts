import type { DealerDto } from '@sellox/contracts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DealerTable } from '../src/app/dealers/_components/DealerTable';
import { FilterBar } from '../src/app/dealers/_components/FilterBar';
import { PreviewTable } from '../src/app/dealers/_components/PreviewTable';
import { StatusFilter } from '../src/app/dealers/_components/StatusFilter';
import { Timeline } from '../src/app/dealers/_components/Timeline';
import { STAGES, STAGE_LABELS } from '../src/app/dealers/_lib/labels';

const DEALER: DealerDto = {
  id: '0e6d3a52-1f0b-4b60-8f3e-7f8f8a3a1b01',
  name: 'Green Leaf Cars',
  district: 'Kannur',
  locality: 'Kannur',
  address: null,
  phone: '+919810000001',
  altPhones: [],
  whatsapp: null,
  email: null,
  websiteUrl: null,
  source: 'SHEET',
  stage: 'CALLBACK_WAITING',
  catalogStatus: 'ASKED',
  callbackAt: '2020-01-05T05:30:00.000Z',
  lastContactedAt: null,
  assignee: null,
  notes: null,
  fileCount: 1,
  version: 1,
  createdAt: '2020-01-01T00:00:00.000Z',
  updatedAt: '2020-01-01T00:00:00.000Z',
};
const FACETS = {
  stages: { DISCOVERED: 12, NO_ANSWER: 3 },
  districts: [{ value: 'Kannur', count: 5 }],
  localities: [],
  catalogStatuses: { ASKED: 2 },
  callbackDue: 1,
  mapFinds: 0,
};
const ignore = () => undefined;

const table = (dealer: DealerDto) =>
  renderToStaticMarkup(
    createElement(DealerTable, {
      dealers: [dealer],
      selected: new Set<string>(),
      onSelect: ignore,
      onOpen: ignore,
    }),
  );

const filterBar = (facets: typeof FACETS) =>
  renderToStaticMarkup(
    createElement(FilterBar, {
      filters: { district: 'Kollam' },
      facets,
      placesReady: true,
      team: [],
      me: null,
      onSearch: ignore,
      onChange: ignore,
      onClear: ignore,
    }),
  );

describe('dealer rows', () => {
  it('shows what is needed for the next call', () => {
    const html = table(DEALER);
    expect(html).toContain('href="tel:+919810000001"');
    expect(html).toContain('98100 00001');
    expect(html).toContain('Callback waiting');
    expect(html).toMatch(/dl-overdue">Overdue: 5 Jan 2020, 11:00 am/);
    expect(html).toContain('1 file');
    expect(html).toContain('<small>Kannur</small>');
  });

  it('says why a dealer cannot be called or messaged', () => {
    const html = table({ ...DEALER, phone: null });
    expect(html).toContain('No phone');
    expect(html).toContain('No WhatsApp');
    expect(html).not.toContain('tel:');
  });
});

describe('filters', () => {
  it('shows every status in order with its count', () => {
    const html = renderToStaticMarkup(
      createElement(StatusFilter, { facets: FACETS, value: 'NO_ANSWER', onChange: ignore }),
    );
    const positions = STAGES.map((stage) => html.indexOf(`>${STAGE_LABELS[stage]}<`));
    expect(positions.every((position) => position > 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(html).toContain('All<b>15</b>');
    expect(html).toMatch(/aria-pressed="true">Not connected/);
  });

  it('keeps the chosen district in the list when it has no dealers left', () => {
    expect(filterBar(FACETS)).toContain('Kollam (0)');
    expect(filterBar(FACETS)).toContain('Kannur (5)');
    expect(filterBar(FACETS)).toContain('Filters (1)');
  });

  it('offers map finds only when there are some', () => {
    expect(filterBar(FACETS)).not.toContain('found on the map');
    expect(filterBar({ ...FACETS, mapFinds: 41 })).toContain('found on the map (41)');
  });
});

describe('history and import check', () => {
  it('shows the newest first and escapes notes', () => {
    const activity = (id: string, createdAt: string, note: string | null) => ({
      id,
      kind: 'NOTE' as const,
      fromStage: null,
      toStage: null,
      note,
      actorName: 'Anu',
      createdAt,
    });
    const html = renderToStaticMarkup(
      createElement(Timeline, {
        activities: [
          activity('1', '2020-01-01T00:00:00.000Z', 'older'),
          activity('2', '2020-01-02T00:00:00.000Z', '<b>newer</b>'),
        ],
      }),
    );
    expect(html.indexOf('newer')).toBeLessThan(html.indexOf('older'));
    expect(html).toContain('&lt;b&gt;newer');
  });

  it('labels each row of the sheet', () => {
    const html = renderToStaticMarkup(
      createElement(PreviewTable, {
        preview: {
          counts: { NEW: 1, INVALID: 1 },
          rows: [
            { rowNumber: 2, outcome: 'NEW', name: 'A', district: 'Kollam', locality: null, phone: null, messages: [] },
            { rowNumber: 3, outcome: 'INVALID', name: '', district: null, locality: null, phone: null, messages: ['Dealer name is missing'] },
          ],
        },
      }),
    );
    expect(html).toContain('Dealer name is missing');
    expect(html.indexOf('No name')).toBeLessThan(html.indexOf('>A<'));
  });
});
