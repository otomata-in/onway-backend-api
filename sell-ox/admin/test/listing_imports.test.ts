import {
  CreateListingImportBodySchema,
  type ListingImportActionResultDto,
  type ListingImportDetailDto,
  type ListingImportItemDto,
  type ListingImportItemStatus,
} from '@sellox/contracts';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ActionBar } from '../src/app/imports/_components/ActionBar';
import { BatchHeader } from '../src/app/imports/_components/BatchHeader';
import { BatchList } from '../src/app/imports/_components/BatchList';
import { HistoryList } from '../src/app/imports/_components/HistoryList';
import { OutcomeNotice } from '../src/app/imports/_components/ImportDetailClient';
import { ItemsTable } from '../src/app/imports/_components/ItemsTable';
import { NewImportForm } from '../src/app/imports/_components/NewImportForm';
import {
  EMPTY_IMPORT_DRAFT,
  IMPORT_ACTIONS,
  browserUploadHeaders,
  buildCreateBody,
  buildCsvTemplate,
  buildItemPatch,
  canAddPhotos,
  canEditItem,
  checkPhotoFile,
  countWithoutReadyPhoto,
  describeError,
  describeEvent,
  describeIssueField,
  draftFromRow,
  formatIst,
  formatPrice,
  hasProcessingPhotos,
  normalizePhone,
  planAction,
  rebaseDraft,
  safeExternalUrl,
  selectionBody,
  summarizeRecheck,
  summarizeResult,
  type ActionPlan,
  type ImportAction,
  type NewImportDraft,
} from '../src/app/imports/importsModel';
import { uploadImportPhoto } from '../src/app/imports/photoUpload';
import {
  AdminApiHttpError,
  createAdminApiClient,
  type FetchLike,
} from '../src/lib/apiClient';

const uuid = (n: number) =>
  `10000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const BATCH_ID = uuid(900);
const MEDIA_ID = uuid(901);
const LISTING = {
  id: uuid(902),
  publicCode: 'SX-1234',
  status: 'DRAFT',
} as const;
const NOW = '2027-01-01T04:30:00.000Z';

function makeItem(
  rowNumber: number,
  status: ListingImportItemStatus,
  overrides: Partial<ListingImportItemDto> = {},
): ListingImportItemDto {
  return {
    id: uuid(rowNumber),
    rowNumber,
    version: 3,
    status,
    operation: 'CREATE',
    row: {
      externalRef: `REF-${rowNumber}`,
      sourceUrl: null,
      categoryKey: 'appliances.washing_machine',
      listingType: 'SALE',
      title: `Washing machine ${rowNumber}`,
      description: 'Front load, used for two years, working well.',
      priceInr: 1_250_000,
      negotiable: true,
      condition: 'GOOD',
      attributes: { brand: 'LG', age_years: 2 },
      locality: 'Pattom',
      lat: null,
      lng: null,
    },
    seller: null,
    sellerPhoneMasked: '+91******3210',
    issues: [],
    lastError: null,
    listing: null,
    photos: [],
    ...overrides,
  };
}

const ONE_OF_EACH: readonly ListingImportItemDto[] = [
  makeItem(1, 'NEEDS_FIX'),
  makeItem(2, 'READY'),
  makeItem(3, 'APPROVED'),
  makeItem(4, 'APPLIED', { listing: LISTING }),
  makeItem(5, 'PUBLISHED', { listing: { ...LISTING, status: 'ACTIVE' } }),
  makeItem(6, 'REJECTED'),
  makeItem(7, 'UNDONE'),
];

function makeDetail(
  items: readonly ListingImportItemDto[] = ONE_OF_EACH,
): ListingImportDetailDto {
  const counts = {
    NEEDS_FIX: 0,
    READY: 0,
    REJECTED: 0,
    APPROVED: 0,
    APPLIED: 0,
    PUBLISHED: 0,
    UNDONE: 0,
  };
  for (const item of items) {
    counts[item.status] += 1;
  }
  return {
    batch: {
      id: BATCH_ID,
      name: 'Kowdiar dealer stock',
      origin: 'FACEBOOK_MARKETPLACE',
      permission: 'DEALER_CATALOG',
      permissionNote: 'WhatsApp reply, 31 Dec',
      staffMayPublish: true,
      status: 'OPEN',
      totalItems: items.length,
      counts,
      createdAt: NOW,
      updatedAt: NOW,
    },
    items: [...items],
    events: [
      {
        id: uuid(800),
        action: 'UNDONE',
        actorName: 'Admin A1',
        details: { succeededCount: 2, failedCount: 1, reason: 'Wrong prices' },
        createdAt: NOW,
      },
    ],
  };
}

const plan = (
  action: ImportAction,
  options: {
    readonly selected?: readonly number[];
    readonly role?: string | null;
    readonly staffMayPublish?: boolean;
    readonly items?: readonly ListingImportItemDto[];
  } = {},
): ActionPlan =>
  planAction(
    action,
    options.items ?? ONE_OF_EACH,
    new Set((options.selected ?? []).map(uuid)),
    {
      role: options.role === undefined ? 'ADMIN' : options.role,
      staffMayPublish: options.staffMayPublish ?? true,
    },
  );

const rowsOf = (value: ActionPlan) => value.targets.map((i) => i.rowNumber);

describe('listing import actions', () => {
  it('picks the eligible rows for each action when nothing is selected', () => {
    const rows = Object.fromEntries(
      IMPORT_ACTIONS.map((action) => [action, rowsOf(plan(action))]),
    );
    expect(rows).toEqual({
      RECHECK: [1, 2, 3],
      APPROVE: [2],
      REJECT: [1, 2, 3],
      APPLY: [3],
      PUBLISH: [4],
      UNDO: [4, 5],
      REOPEN: [6, 7],
    });
  });

  it('uses only selected rows that fit, except for the re-check of the whole import', () => {
    expect(rowsOf(plan('REJECT', { selected: [1, 4] }))).toEqual([1]);
    const none = plan('APPROVE', { selected: [1] });
    expect(none.count).toBe(0);
    expect(none.blockedReason).toBe('No rows here are ready to approve.');
    expect(plan('RECHECK', { selected: [1] })).toMatchObject({
      count: 3,
      scope: 'ALL',
    });
  });

  it('does not offer to publish a row that changed an existing ad', () => {
    const items = [makeItem(1, 'APPLIED', { operation: 'UPDATE' })];
    expect(plan('PUBLISH', { items }).count).toBe(0);
    expect(plan('UNDO', { items }).count).toBe(1);
  });

  it('keeps writing, publishing and undo for admins', () => {
    const blocked = (role: string | null) =>
      IMPORT_ACTIONS.filter((action) => plan(action, { role }).blockedReason);
    expect(blocked('ADMIN')).toEqual([]);
    expect(blocked('MODERATOR')).toEqual(['APPLY', 'PUBLISH', 'UNDO']);
    expect(blocked('USER')).toEqual([...IMPORT_ACTIONS]);
    expect(blocked(null)).toEqual([...IMPORT_ACTIONS]);
    expect(plan('UNDO', { role: 'MODERATOR' }).blockedReason).toBe(
      'Needs an admin.',
    );
  });

  it('blocks publishing when the seller did not allow staff to do it', () => {
    expect(plan('PUBLISH', { staffMayPublish: false }).blockedReason).toBe(
      'The seller publishes these from their own account.',
    );
  });

  it('sends the counted rows, and leaves ids out only for undoing the whole import', () => {
    expect(selectionBody(plan('APPLY'))).toEqual({ itemIds: [uuid(3)] });
    expect(selectionBody(plan('UNDO', { selected: [4] }))).toEqual({
      itemIds: [uuid(4)],
    });
    expect(selectionBody(plan('UNDO'))).toEqual({});
  });

  it('reports how many rows worked and why the others did not', () => {
    const result: ListingImportActionResultDto = {
      ...makeDetail(),
      succeededCount: 1,
      failures: [{ itemId: uuid(5), rowNumber: 5, reason: 'This ad is sold.' }],
    };
    expect(summarizeResult('UNDO', result)).toEqual({
      message: '1 row undone. 1 row failed.',
      failures: [
        {
          itemId: uuid(5),
          rowNumber: 5,
          title: 'Washing machine 5',
          reason: 'This ad is sold.',
        },
      ],
    });
    expect(
      summarizeResult('APPLY', { ...result, succeededCount: 2, failures: [] })
        .message,
    ).toBe('2 rows written to the database.');
    expect(summarizeRecheck(makeDetail(), 3).message).toBe(
      '3 rows re-checked. 1 need fixing, 1 ready to approve.',
    );
  });
});

describe('new import form', () => {
  const draft: NewImportDraft = {
    ...EMPTY_IMPORT_DRAFT,
    name: '  Dealer stock ',
    permissionNote: 'WhatsApp reply, 31 Dec',
    permissionConfirmed: true,
    sellerPhone: '98765 43210',
    format: 'CSV',
    content: { PASTE: 'left over text', CSV: 'ref,title\n1,Sofa', JSON: '' },
  };

  it('builds the request from the active format only', () => {
    expect(buildCreateBody(draft)).toEqual({
      ok: true,
      body: {
        name: 'Dealer stock',
        origin: 'FACEBOOK_MARKETPLACE',
        permission: 'SELLER_DIRECT',
        permissionNote: 'WhatsApp reply, 31 Dec',
        permissionConfirmed: true,
        staffMayPublish: false,
        sellerPhone: '+919876543210',
        format: 'CSV',
        content: 'ref,title\n1,Sofa',
      },
    });
  });

  it('explains every missing field, including the agreement', () => {
    const built = buildCreateBody({ ...EMPTY_IMPORT_DRAFT, sellerPhone: '12' });
    expect(built.ok).toBe(false);
    if (!built.ok) {
      expect(Object.keys(built.errors).sort()).toEqual([
        'content',
        'name',
        'permissionConfirmed',
        'permissionNote',
        'sellerPhone',
      ]);
    }
  });

  it('accepts common ways of writing a phone number', () => {
    for (const value of ['9876543210', '09876543210', '+91 98765-43210', '919876543210']) {
      expect(normalizePhone(value)).toBe('+919876543210');
    }
    expect(normalizePhone('+971501234567')).toBe('+971501234567');
    expect(normalizePhone('12345')).toBeNull();
    expect(normalizePhone('call me')).toBeNull();
  });

  it('gives a CSV template with every column and one quoted example', () => {
    const [header, example, end] = buildCsvTemplate().split('\r\n');
    expect(header).toBe(
      'ref,category,type,title,description,price,negotiable,condition,locality,phone,url,attr.brand,attr.capacity_value,attr.capacity_unit,attr.age_years,attr.pickup_size',
    );
    expect(example).toContain(
      '"Replace this row. Front load, used for two years, working well."',
    );
    expect(end).toBe('');
  });
});

describe('editing a row', () => {
  const item = makeItem(1, 'NEEDS_FIX');
  const draft = draftFromRow(item.row);

  it('sends only what changed, with the version that was edited', () => {
    expect(
      buildItemPatch(item, {
        ...draft,
        title: ' LG washing machine ',
        priceInr: '₹ 12,50,500',
        condition: '',
        lat: '8.52',
        lng: '76.94',
        attributes: '{"brand":"LG","age_years":3}',
        sellerPhone: '9876543210',
      }),
    ).toEqual({
      ok: true,
      body: {
        expectedVersion: 3,
        row: {
          title: 'LG washing machine',
          priceInr: 1_250_500,
          condition: null,
          lat: 8.52,
          lng: 76.94,
          attributes: { brand: 'LG', age_years: 3 },
        },
        sellerPhone: '+919876543210',
      },
    });
    expect(buildItemPatch(item, { ...draft, priceInr: '' })).toMatchObject({
      body: { row: { priceInr: null } },
    });
  });

  it('refuses an unchanged row and unreadable values', () => {
    expect(buildItemPatch(item, draft)).toEqual({
      ok: false,
      errors: { form: 'Nothing has changed.' },
    });
    const errorsFor = (change: Partial<typeof draft>) => {
      const built = buildItemPatch(item, { ...draft, ...change });
      return built.ok ? [] : Object.keys(built.errors);
    };
    expect(errorsFor({ priceInr: '12.5 lakh' })).toEqual(['priceInr']);
    expect(errorsFor({ priceInr: '99999999999' })).toEqual(['priceInr']);
    expect(errorsFor({ attributes: '{brand}' })).toEqual(['attributes']);
    expect(errorsFor({ attributes: '[1]' })).toEqual(['attributes']);
    expect(errorsFor({ attributes: 'null' })).toEqual(['attributes']);
    expect(errorsFor({ lat: '8.5' })).toEqual(['lng']);
    expect(errorsFor({ lat: '95', lng: 'east' })).toEqual(['lat', 'lng']);
    expect(errorsFor({ sellerPhone: '12' })).toEqual(['sellerPhone']);
    expect(errorsFor({ title: 'x'.repeat(201) })).toEqual(['title']);
  });

  it('carries edits over to a newer copy and names real conflicts', () => {
    const edited = { ...draft, title: 'My title' };
    const other = rebaseDraft(edited, item.row, { ...item.row, priceInr: 5 });
    expect(other.conflicts).toEqual([]);
    expect(other.draft).toMatchObject({ title: 'My title', priceInr: '5' });

    const same = rebaseDraft(edited, item.row, { ...item.row, title: 'Theirs' });
    expect(same.conflicts).toEqual(['Title']);
    expect(same.draft.title).toBe('My title');
  });

  it('allows edits before writing and photos after it', () => {
    expect(
      ONE_OF_EACH.filter(canEditItem).map((entry) => entry.status),
    ).toEqual(['NEEDS_FIX', 'READY', 'APPROVED', 'REJECTED']);
    expect(
      ONE_OF_EACH.filter(canAddPhotos).map((entry) => entry.status),
    ).toEqual(['APPLIED', 'PUBLISHED']);
  });
});

describe('text shown to staff', () => {
  it('formats prices, IST times and field names', () => {
    expect(formatPrice(makeItem(1, 'READY').row)).toBe('₹12,50,000');
    expect(formatPrice({ priceInr: 0, listingType: 'GIVEAWAY' })).toBe('Free');
    expect(formatPrice({ priceInr: null, listingType: 'SALE' })).toBe('No price');
    expect(formatIst(NOW)).toMatch(/1 Jan 2027.*10:00.*IST$/);
    expect(describeIssueField('priceInr')).toBe('Price in rupees');
    expect(describeIssueField('attributes.age_years')).toBe('Other details');
    expect(describeIssueField('row')).toBe('Row');
  });

  it('describes history without internal codes', () => {
    const event = makeDetail().events[0]!;
    expect(describeEvent(event)).toBe(
      'Rows undone: 2 done, 1 failed, Wrong prices',
    );
    expect(
      describeEvent({ ...event, action: 'CREATED', details: { rowCount: 1 } }),
    ).toBe('Import created: 1 row');
    expect(
      describeEvent({ ...event, action: 'APPLIED', details: { selectedCount: 4 } }),
    ).toBe('Rows written to database: started for 4 rows');
    expect(
      describeEvent({ ...event, action: 'EDITED', details: { rowNumber: 3 } }),
    ).toBe('Row edited: row 3');
    expect(
      describeEvent({ ...event, action: 'SOMETHING_NEW', details: {} }),
    ).toBe('Something new');
  });

  it('turns errors into plain text', () => {
    const http = (status: number) =>
      new AdminApiHttpError({
        status,
        code: 'CONFLICT',
        message: 'This row was changed.',
        details: [{ message: 'Load it again.' }, { message: 'This row was changed.' }],
      });
    expect(describeError(http(409))).toBe('This row was changed. Load it again.');
    expect(describeError(http(401))).toContain('operator token');
    expect(describeError(new TypeError('Failed to fetch'))).toContain(
      'Could not reach the server',
    );
    const invalid = CreateListingImportBodySchema.safeParse({});
    expect(describeError(invalid.error)).toContain('could not read');
    expect(describeError(new Error('Too big'))).toBe('Too big');
    expect(describeError('?')).toBe('Something went wrong.');
  });

  it('only makes web links clickable', () => {
    expect(safeExternalUrl('https://example.com/a')).toBe('https://example.com/a');
    expect(safeExternalUrl('javascript:alert(1)')).toBeNull();
    expect(safeExternalUrl('not a link')).toBeNull();
    expect(safeExternalUrl(null)).toBeNull();
  });
});

describe('photos', () => {
  const photo = (status: 'READY' | 'PROCESSING' | 'FAILED') => ({
    id: MEDIA_ID,
    status,
    thumbUrl: null,
  });

  it('asks for updates only while a photo is processing', () => {
    const withPhoto = (status: 'READY' | 'PROCESSING' | 'FAILED') =>
      makeDetail([makeItem(1, 'APPLIED', { photos: [photo(status)] })]);
    expect(hasProcessingPhotos(withPhoto('PROCESSING'))).toBe(true);
    expect(hasProcessingPhotos(withPhoto('READY'))).toBe(false);
    expect(hasProcessingPhotos(withPhoto('FAILED'))).toBe(false);
    expect(hasProcessingPhotos(null)).toBe(false);
    expect(countWithoutReadyPhoto(withPhoto('READY').items)).toBe(0);
    expect(countWithoutReadyPhoto(withPhoto('PROCESSING').items)).toBe(1);
  });

  it('checks the file before asking for an upload link', () => {
    expect(checkPhotoFile({ type: 'image/png', size: 10 })).toEqual({
      ok: true,
      body: { mimeType: 'image/png', sizeBytes: 10 },
    });
    expect(checkPhotoFile({ type: 'image/svg+xml', size: 10 }).ok).toBe(false);
    expect(checkPhotoFile({ type: 'image/png', size: 0 }).ok).toBe(false);
    expect(checkPhotoFile({ type: 'image/png', size: 16 * 1024 * 1024 }).ok).toBe(
      false,
    );
    expect(
      browserUploadHeaders({ 'Content-Type': 'image/png', 'content-length': '10' }),
    ).toEqual({ 'Content-Type': 'image/png' });
  });

  it('uploads to storage and then confirms, and stops if storage refuses', async () => {
    const client = {
      requestListingImportPhoto: vi.fn(async () => ({
        mediaId: MEDIA_ID,
        uploadUrl: 'https://storage.test/put',
        requiredHeaders: { 'Content-Type': 'image/jpeg', 'Content-Length': '3' },
      })),
      completeListingImportPhoto: vi.fn(async () => ({
        mediaId: MEDIA_ID,
        status: 'PROCESSING' as const,
      })),
    };
    const params = {
      client,
      batchId: BATCH_ID,
      itemId: uuid(4),
      file: new Blob(['abc'], { type: 'image/jpeg' }),
    };
    const ok = vi.fn<FetchLike>(async () => new Response(null, { status: 200 }));
    await uploadImportPhoto({ ...params, fetchImpl: ok });
    expect(ok).toHaveBeenCalledWith('https://storage.test/put', {
      method: 'PUT',
      headers: { 'Content-Type': 'image/jpeg' },
      body: params.file,
    });
    expect(client.completeListingImportPhoto).toHaveBeenCalledWith(
      BATCH_ID,
      uuid(4),
      MEDIA_ID,
    );

    client.completeListingImportPhoto.mockClear();
    await expect(
      uploadImportPhoto({
        ...params,
        fetchImpl: async () => new Response(null, { status: 403 }),
      }),
    ).rejects.toThrow('Photo storage refused the file (403).');
    expect(client.completeListingImportPhoto).not.toHaveBeenCalled();
  });
});

describe('API client', () => {
  function clientReturning(data: unknown, meta: object = {}, status = 200) {
    const calls: {
      method: string;
      path: string;
      body: unknown;
      headers: Record<string, string>;
    }[] = [];
    const client = createAdminApiClient({
      baseUrl: 'http://api.test',
      accessToken: 'token-1',
      fetchImpl: async (input, init) => {
        calls.push({
          method: init?.method ?? 'GET',
          path: String(input).replace('http://api.test', ''),
          body: init?.body ? JSON.parse(String(init.body)) : undefined,
          headers: init?.headers as Record<string, string>,
        });
        return new Response(
          JSON.stringify({ data, meta: { requestId: 'req-1', ...meta } }),
          { status },
        );
      },
    });
    return { client, calls };
  }

  it('lists imports page by page', async () => {
    const { batch } = makeDetail();
    const { client, calls } = clientReturning([batch], {
      nextCursor: 'next',
      hasMore: true,
    });
    await expect(
      client.listListingImports({ limit: 20, cursor: 'abc' }),
    ).resolves.toEqual({ items: [batch], nextCursor: 'next', hasMore: true });
    expect(calls[0]).toMatchObject({
      method: 'GET',
      path: '/v1/admin/imports?limit=20&cursor=abc',
      headers: { Authorization: 'Bearer token-1' },
    });
  });

  it('creates, reads, edits and re-checks an import', async () => {
    const detail = makeDetail();
    const { client, calls } = clientReturning(detail, {}, 201);
    const body = {
      name: 'Dealer stock',
      origin: 'OLX',
      permission: 'SELLER_DIRECT',
      permissionNote: 'WhatsApp reply, 31 Dec',
      permissionConfirmed: true,
      staffMayPublish: false,
      format: 'PASTE',
      content: 'Sofa for sale',
    } as const;
    const patch = { expectedVersion: 3, row: { title: 'New title' } };
    await expect(client.createListingImport(body)).resolves.toEqual(detail);
    await client.getListingImport(BATCH_ID);
    await client.updateListingImportItem(BATCH_ID, uuid(1), patch);
    await client.revalidateListingImport(BATCH_ID);
    expect(calls.map(({ method, path, body: sent }) => [method, path, sent])).toEqual([
      ['POST', '/v1/admin/imports', body],
      ['GET', `/v1/admin/imports/${BATCH_ID}`, undefined],
      ['PATCH', `/v1/admin/imports/${BATCH_ID}/items/${uuid(1)}`, patch],
      ['POST', `/v1/admin/imports/${BATCH_ID}/revalidate`, {}],
    ]);
    expect(calls[0]!.headers['Idempotency-Key']).toBeTruthy();
  });

  it('runs every batch action', async () => {
    const result = { ...makeDetail(), succeededCount: 1, failures: [] };
    const { client, calls } = clientReturning(result);
    const itemIds = [uuid(1)];
    const undo = { reason: 'Wrong prices', includeListingsWithChats: false };
    await client.decideListingImport(BATCH_ID, { itemIds, decision: 'APPROVE' });
    await client.applyListingImport(BATCH_ID, { itemIds });
    await client.publishListingImport(BATCH_ID, { itemIds, photosConfirmed: true });
    await client.undoListingImport(BATCH_ID, undo);
    await expect(client.reopenListingImport(BATCH_ID)).resolves.toEqual(result);
    const base = `/v1/admin/imports/${BATCH_ID}`;
    expect(calls.map(({ path, body }) => [path, body])).toEqual([
      [`${base}/decide`, { itemIds, decision: 'APPROVE' }],
      [`${base}/apply`, { itemIds }],
      [`${base}/publish`, { itemIds, photosConfirmed: true }],
      [`${base}/undo`, undo],
      [`${base}/reopen`, {}],
    ]);
  });

  it('asks for a photo upload link and confirms the upload', async () => {
    const upload = {
      mediaId: MEDIA_ID,
      uploadUrl: 'https://storage.test/put',
      requiredHeaders: {},
    };
    const first = clientReturning(upload, {}, 201);
    const photo = { mimeType: 'image/webp', sizeBytes: 5 } as const;
    await expect(
      first.client.requestListingImportPhoto(BATCH_ID, uuid(4), photo),
    ).resolves.toEqual(upload);
    const second = clientReturning({ mediaId: MEDIA_ID, status: 'PROCESSING' });
    await second.client.completeListingImportPhoto(BATCH_ID, uuid(4), MEDIA_ID);
    const base = `/v1/admin/imports/${BATCH_ID}/items/${uuid(4)}/photos`;
    expect(first.calls[0]).toMatchObject({ path: base, body: photo });
    expect(second.calls[0]).toMatchObject({
      path: `${base}/${MEDIA_ID}/complete`,
      body: {},
    });
  });

  it('never sends a request for an id that is not valid', async () => {
    const { client, calls } = clientReturning(makeDetail());
    await expect(client.getListingImport('../users')).rejects.toThrow();
    expect(calls).toEqual([]);
  });
});

describe('screens', () => {
  const noop = () => undefined;
  const plansFor = (role: string) =>
    Object.fromEntries(
      IMPORT_ACTIONS.map((action) => [action, plan(action, { role })]),
    ) as Record<ImportAction, ActionPlan>;

  it('shows counts on every action and tells a moderator what needs an admin', () => {
    const render = (role: string) =>
      renderToStaticMarkup(
        createElement(ActionBar, {
          plans: plansFor(role),
          selectedCount: 0,
          busy: false,
          onRun: async () => true,
          onClearSelection: noop,
        }),
      );
    expect(render('ADMIN')).toContain('Undo (2)');
    expect(render('ADMIN')).not.toContain('Needs an admin.');
    expect(render('MODERATOR').split('Needs an admin.')).toHaveLength(4);
  });

  it('shows errors and warnings in words, and the open row can be edited', () => {
    const item = makeItem(1, 'NEEDS_FIX', {
      lastError: 'The seller account is not active.',
      issues: [
        { field: 'title', code: 'A', message: 'Too short.', severity: 'ERROR' },
        { field: 'priceInr', code: 'B', message: 'Low.', severity: 'WARNING' },
      ],
    });
    const html = renderToStaticMarkup(
      createElement(ItemsTable, {
        items: [item, makeItem(4, 'APPLIED', { listing: LISTING })],
        selectedIds: new Set<string>(),
        expandedIds: new Set([uuid(1), uuid(4)]),
        busy: false,
        onSelect: noop,
        onToggleExpanded: noop,
        onSave: async () => null,
        onUpload: async () => undefined,
        onUploadsFinished: noop,
      }),
    );
    expect(html).toContain('<strong>Error.</strong> Title: Too short.');
    expect(html).toContain('<strong>Warning.</strong> Price in rupees: Low.');
    expect(html).toContain('The seller account is not active.');
    expect(html).toContain('₹12,50,000');
    expect(html).toContain('SX-1234');
    expect(html).toContain('Private draft');
    expect(html).toContain('Save and re-check this row');
    expect(html).toContain('This row is already in the database.');
    expect(html).toContain('original photos');
  });

  it('shows the import list, header, history and results', () => {
    const detail = makeDetail();
    const list = renderToStaticMarkup(
      createElement(BatchList, { batches: [detail.batch] }),
    );
    expect(list).toContain(`href="/imports/${BATCH_ID}"`);
    expect(list).toContain('Facebook Marketplace');
    expect(list).toContain('Ready to approve: 1');
    const header = renderToStaticMarkup(
      createElement(BatchHeader, { batch: detail.batch }),
    );
    expect(header).toContain('WhatsApp reply, 31 Dec');
    expect(header).toContain('Staff may publish for the seller');
    expect(
      renderToStaticMarkup(createElement(HistoryList, { events: detail.events })),
    ).toContain('Wrong prices');
    expect(
      renderToStaticMarkup(
        createElement(OutcomeNotice, {
          outcome: {
            message: '0 rows published. 1 row failed.',
            failures: [
              { itemId: uuid(1), rowNumber: 1, title: 'Sofa', reason: 'No photo.' },
            ],
          },
        }),
      ),
    ).toContain('Row 1, Sofa: No photo.');
  });

  it('says that nothing is fetched from other sites', () => {
    const html = renderToStaticMarkup(
      createElement(NewImportForm, { onCreate: async () => undefined }),
    );
    expect(html).toContain('does not fetch ads from Facebook or any other site');
    expect(html).toContain('download="sell-ox-import-template.csv"');
    expect(html).toContain('The seller agreed to have this listed on Sell-Ox');
  });
});
