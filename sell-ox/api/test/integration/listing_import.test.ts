import crypto from 'node:crypto';
import {
  type ListingImportActionResultDto,
  type ListingImportDetailDto,
  QUEUE_NAMES,
} from '@sellox/contracts';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type InMemoryQueueRegistry,
  type InMemoryS3Service,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryS3Service,
  signAccessToken,
} from '../../src/app.js';

const IMPORTS = '/v1/admin/imports';
const UNKNOWN_ID = '00000000-0000-4000-8000-00000000dead';

interface TestUser {
  readonly id: string;
  readonly phone: string;
  readonly token: string;
}

interface Ad {
  readonly ref: string;
  readonly title?: string;
  readonly price?: number | string;
  readonly phone?: string;
  readonly description?: string;
  readonly [key: string]: unknown;
}

describe('Listing Import Portal (live Postgres + Redis)', () => {
  let app: FastifyInstance;
  let queues: InMemoryQueueRegistry;
  let s3: InMemoryS3Service;
  const users: TestUser[] = [];

  async function createUser(
    role: 'USER' | 'MODERATOR' | 'ADMIN',
    overrides: { phoneVerified?: boolean } = {},
  ): Promise<TestUser> {
    const id = crypto.randomUUID();
    const phone = `+919${crypto.randomInt(0, 1_000_000_000).toString().padStart(9, '0')}`;
    await app.prisma.user.create({
      data: {
        id,
        displayName: `Import ${role} ${id.slice(0, 8)}`,
        phoneE164: phone,
        role,
        status: 'ACTIVE',
        phoneVerified: overrides.phoneVerified ?? true,
      },
    });
    const token = await signAccessToken(
      { userId: id, role, sessionId: crypto.randomUUID(), lang: 'en' },
      { secret: app.config.JWT_ACCESS_SECRET },
    );
    const user = { id, phone, token };
    users.push(user);
    return user;
  }

  /** Every response of every test goes through here, so a leaked phone fails any of them. */
  async function call(
    method: 'GET' | 'POST' | 'PATCH',
    url: string,
    user: TestUser,
    payload?: object,
  ) {
    const res = await app.inject({
      method,
      url,
      headers: { authorization: `Bearer ${user.token}` },
      ...(payload ? { payload } : {}),
    });
    for (const { phone } of users) {
      expect(res.body).not.toContain(phone.slice(3));
    }
    return res;
  }

  async function action(
    name: string,
    batchId: string,
    user: TestUser,
    payload: object = {},
  ): Promise<ListingImportActionResultDto> {
    const res = await call('POST', `${IMPORTS}/${batchId}/${name}`, user, payload);
    expect(res.statusCode, res.body).toBe(200);
    return res.json().data;
  }

  function ad({ ref, ...values }: Ad): object {
    return {
      ref,
      category: 'fashion.mens',
      title: `Linen kurta set ${ref}`,
      description: 'Handloom cotton linen kurta, worn once and washed.',
      price: 1800,
      condition: 'good',
      locality: 'Kazhakkoottam',
      attributes: { brand: 'Fabindia', size: 'L', gender: 'men' },
      ...values,
    };
  }

  function intakeBody(seller: TestUser | null, ads: readonly object[], overrides: object = {}) {
    return {
      name: 'Integration batch',
      origin: 'FACEBOOK_MARKETPLACE',
      permission: 'SELLER_DIRECT',
      permissionNote: 'Seller agreed in a message on 31 December',
      permissionConfirmed: true,
      staffMayPublish: true,
      ...(seller ? { sellerPhone: seller.phone } : {}),
      format: 'JSON',
      content: JSON.stringify(ads),
      ...overrides,
    };
  }

  async function intake(
    staff: TestUser,
    seller: TestUser | null,
    ads: readonly Ad[],
    overrides: object = {},
  ): Promise<ListingImportDetailDto> {
    const res = await call('POST', IMPORTS, staff, intakeBody(seller, ads.map(ad), overrides));
    expect(res.statusCode, res.body).toBe(201);
    const detail: ListingImportDetailDto = res.json().data;
    return detail;
  }

  async function approveAndApply(
    admin: TestUser,
    detail: ListingImportDetailDto,
  ): Promise<ListingImportActionResultDto> {
    const itemIds = detail.items.map((item) => item.id);
    const approved = await action('decide', detail.batch.id, admin, { itemIds, decision: 'APPROVE' });
    expect(approved.failures).toEqual([]);
    const applied = await action('apply', detail.batch.id, admin);
    expect(applied.failures).toEqual([]);
    return applied;
  }

  async function addReadyPhoto(listingId: string): Promise<void> {
    const id = crypto.randomUUID();
    await app.prisma.listingMedia.create({
      data: {
        id,
        listingId,
        status: 'READY',
        objectKeyRaw: `test/import/${id}.jpg`,
        urlThumb: `http://localhost:9020/sellox-media/test/import/${id}_320.webp`,
        mimeType: 'image/jpeg',
        sizeBytes: 98_000,
      },
    });
  }

  /** One applied and published ad with its listing id. */
  async function publishedAd(admin: TestUser, seller: TestUser, values: Ad) {
    const applied = await approveAndApply(admin, await intake(admin, seller, [values]));
    const listingId = applied.items[0]!.listing!.id;
    await addReadyPhoto(listingId);
    const published = await action('publish', applied.batch.id, admin, { photosConfirmed: true });
    expect(published.failures).toEqual([]);
    return { batchId: applied.batch.id, listingId };
  }

  const alertEvents = (listingId: string) =>
    queues
      .getJobs(QUEUE_NAMES.ALERTS_MATCH)
      .filter((job) => job.data.listingId === listingId)
      .map((job) => job.data.event);

  const loadListing = (id: string) => app.prisma.listing.findUniqueOrThrow({ where: { id } });

  beforeAll(async () => {
    queues = createInMemoryQueueRegistry();
    s3 = createInMemoryS3Service();
    app = await buildApp({ queues, s3, logger: false });
    await app.ready();
  });

  afterAll(async () => {
    if (!app) return;
    const userIds = users.map((user) => user.id);
    await app.prisma.listingImportBatch.deleteMany({ where: { createdById: { in: userIds } } });
    await app.prisma.listing.deleteMany({ where: { sellerId: { in: userIds } } });
    await app.prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  it('lets only staff in, and only ADMIN write listings', async () => {
    const [user, moderator, seller] = await Promise.all([
      createUser('USER'),
      createUser('MODERATOR'),
      createUser('USER'),
    ]);
    expect((await call('GET', IMPORTS, user)).statusCode).toBe(403);
    expect((await call('POST', IMPORTS, user, intakeBody(seller, []))).statusCode).toBe(403);

    const detail = await intake(moderator, seller, [{ ref: 'RBAC-1' }]);
    const itemIds = [detail.items[0]!.id];
    expect((await call('GET', `${IMPORTS}/${detail.batch.id}`, user)).statusCode).toBe(403);
    const approved = await action('decide', detail.batch.id, moderator, {
      itemIds,
      decision: 'APPROVE',
    });
    expect(approved.items[0]!.status).toBe('APPROVED');

    for (const [name, payload] of [
      ['apply', {}],
      ['publish', { photosConfirmed: true }],
      ['undo', { reason: 'not allowed' }],
    ] as const) {
      const res = await call('POST', `${IMPORTS}/${detail.batch.id}/${name}`, moderator, payload);
      expect(res.statusCode, name).toBe(403);
    }
    expect(await app.prisma.listing.count({ where: { sellerId: seller.id } })).toBe(0);
  });

  it('takes an ad from intake to a live listing owned by the seller', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const detail = await intake(admin, seller, [{ ref: 'FLOW-1' }]);
    const [item] = detail.items;
    expect(item).toMatchObject({
      status: 'READY',
      operation: 'CREATE',
      seller: { id: seller.id },
      sellerPhoneMasked: null,
      listing: null,
    });
    expect(detail.batch.counts).toEqual({
      NEEDS_FIX: 0,
      READY: 1,
      REJECTED: 0,
      APPROVED: 0,
      APPLIED: 0,
      PUBLISHED: 0,
      UNDONE: 0,
    });
    const stored = await app.prisma.listingImportItem.findUniqueOrThrow({ where: { id: item!.id } });
    expect(stored.sellerPhone).toBeNull();

    const applied = await approveAndApply(admin, detail);
    const listingId = applied.items[0]!.listing!.id;
    expect(applied.items[0]!.listing!.status).toBe('DRAFT');
    expect(await loadListing(listingId)).toMatchObject({
      sellerId: seller.id,
      localityName: 'Kazhakkoottam',
      district: 'Thiruvananthapuram',
      locationPrecision: 'APPROXIMATE',
      priceInr: 1800,
      condition: 'GOOD',
      publishedAt: null,
    });
    // The public pin is moved away from the stored one.
    const [pin] = await app.prisma.$queryRaw<Array<{ metres: number }>>`
      SELECT ST_Distance(location, public_location) AS metres FROM listings WHERE id = ${listingId}::uuid`;
    expect(pin!.metres).toBeGreaterThan(200);

    const noPhoto = await action('publish', detail.batch.id, admin, { photosConfirmed: true });
    expect(noPhoto.succeededCount).toBe(0);
    expect(noPhoto.failures[0]!.reason).toMatch(/photo/i);
    expect(noPhoto.items[0]).toMatchObject({
      status: 'APPLIED',
      lastError: noPhoto.failures[0]!.reason,
    });
    expect((await loadListing(listingId)).status).toBe('DRAFT');

    await addReadyPhoto(listingId);
    const published = await action('publish', detail.batch.id, admin, { photosConfirmed: true });
    expect(published.succeededCount).toBe(1);
    expect(published.items[0]).toMatchObject({
      status: 'PUBLISHED',
      lastError: null,
      listing: { status: 'ACTIVE' },
    });
    expect(published.items[0]!.photos).toHaveLength(1);
    expect(published.events.map((event) => event.action)).toEqual([
      'PUBLISHED',
      'PUBLISHED',
      'APPLIED',
      'APPROVED',
      'CREATED',
    ]);
    expect(published.events[0]!.details).toMatchObject({ succeededCount: 1, failedCount: 0 });
    expect(alertEvents(listingId)).toEqual(['NEW_ACTIVE']);
  });

  it('uploads photos through the media pipeline, scoped to the row', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const detail = await intake(admin, seller, [{ ref: 'PHOTO-1' }, { ref: 'PHOTO-2' }]);
    const itemUrl = (index: number) =>
      `${IMPORTS}/${detail.batch.id}/items/${detail.items[index]!.id}/photos`;
    const photo = { mimeType: 'image/jpeg', sizeBytes: 1234 };
    expect((await call('POST', itemUrl(0), admin, photo)).statusCode).toBe(409);

    await approveAndApply(admin, detail);
    const created = await call('POST', itemUrl(0), admin, photo);
    expect(created.statusCode, created.body).toBe(201);
    const { mediaId } = created.json().data;
    const media = await app.prisma.listingMedia.findUniqueOrThrow({ where: { id: mediaId } });
    s3.putFakeObject(media.objectKeyRaw, { contentLength: 1234, contentType: 'image/jpeg' });

    expect((await call('POST', `${itemUrl(1)}/${mediaId}/complete`, admin)).statusCode).toBe(404);
    const completed = await call('POST', `${itemUrl(0)}/${mediaId}/complete`, admin);
    expect(completed.statusCode, completed.body).toBe(200);
    expect(completed.json().data).toEqual({ mediaId, status: 'PROCESSING' });
  });

  it('blocks sellers without a verified, active account until that changes', async () => {
    const [admin, unverified] = await Promise.all([
      createUser('ADMIN'),
      createUser('USER', { phoneVerified: false }),
    ]);
    const detail = await intake(admin, unverified, [{ ref: 'SELLER-1' }]);
    const item = detail.items[0]!;
    expect(item).toMatchObject({ status: 'NEEDS_FIX', seller: null });
    expect(item.sellerPhoneMasked).toMatch(/^\+91\*+\d{4}$/);
    expect(item.issues.map((issue) => issue.code)).toContain('SELLER_NOT_VERIFIED');

    const decision = { itemIds: [item.id], decision: 'APPROVE' };
    const refused = await action('decide', detail.batch.id, admin, decision);
    expect(refused.failures).toHaveLength(1);
    expect(refused.items[0]!.status).toBe('NEEDS_FIX');

    await app.prisma.user.update({ where: { id: unverified.id }, data: { phoneVerified: true } });
    const rechecked = await call('POST', `${IMPORTS}/${detail.batch.id}/revalidate`, admin);
    expect(rechecked.statusCode, rechecked.body).toBe(200);
    expect(rechecked.json().data.items[0]).toMatchObject({
      status: 'READY',
      seller: { id: unverified.id },
      sellerPhoneMasked: null,
    });

    // Suspended between approval and apply.
    await action('decide', detail.batch.id, admin, decision);
    await app.prisma.user.update({ where: { id: unverified.id }, data: { status: 'SUSPENDED' } });
    const applied = await action('apply', detail.batch.id, admin);
    expect(applied.succeededCount).toBe(0);
    expect(applied.items[0]).toMatchObject({ status: 'NEEDS_FIX', listing: null });
    expect(applied.items[0]!.lastError).toMatch(/not active/);
    expect(await app.prisma.listing.count({ where: { sellerId: unverified.id } })).toBe(0);
  });

  it('re-checks an edited row, drops its approval and refuses a stale version', async () => {
    const [moderator, seller] = await Promise.all([createUser('MODERATOR'), createUser('USER')]);
    const detail = await intake(moderator, seller, [{ ref: 'EDIT-1', price: 'call me' }]);
    const item = detail.items[0]!;
    expect(item.status).toBe('NEEDS_FIX');
    const url = `${IMPORTS}/${detail.batch.id}/items/${item.id}`;

    const unrelated = await call('PATCH', url, moderator, {
      expectedVersion: item.version,
      row: { negotiable: false },
    });
    expect(unrelated.json().data.items[0].status).toBe('NEEDS_FIX');

    const fixed = await call('PATCH', url, moderator, {
      expectedVersion: item.version + 1,
      row: { priceInr: 2000 },
    });
    expect(fixed.statusCode, fixed.body).toBe(200);
    expect(fixed.json().data.items[0]).toMatchObject({
      status: 'READY',
      issues: [],
      version: item.version + 2,
      row: { priceInr: 2000, negotiable: false },
    });

    const stale = await call('PATCH', url, moderator, {
      expectedVersion: item.version,
      row: { priceInr: 1 },
    });
    expect(stale.statusCode).toBe(409);
    expect(stale.json().error.code).toBe('CONFLICT');

    const approved = await action('decide', detail.batch.id, moderator, {
      itemIds: [item.id],
      decision: 'APPROVE',
    });
    const edited = await call('PATCH', url, moderator, {
      expectedVersion: approved.items[0]!.version,
      row: { title: 'Short' },
    });
    expect(edited.json().data.items[0].status).toBe('NEEDS_FIX');
  });

  it('creates one listing when apply is clicked twice', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const detail = await intake(admin, seller, [{ ref: 'DOUBLE-1' }]);
    const itemIds = [detail.items[0]!.id];
    await action('decide', detail.batch.id, admin, { itemIds, decision: 'APPROVE' });

    const results = await Promise.all([
      action('apply', detail.batch.id, admin),
      action('apply', detail.batch.id, admin),
    ]);
    expect(results[0].succeededCount + results[1].succeededCount).toBe(1);
    const again = await action('apply', detail.batch.id, admin, { itemIds });
    expect(again.succeededCount).toBe(0);
    expect(again.failures[0]!.reason).toMatch(/already in the database/);
    expect(again.items[0]).toMatchObject({ status: 'APPLIED', lastError: null });
    expect(await app.prisma.listing.count({ where: { sellerId: seller.id } })).toBe(1);
  });

  it('leaves publishing to the seller when staff may not publish', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const detail = await intake(admin, seller, [{ ref: 'NOPUB-1' }], { staffMayPublish: false });
    const applied = await approveAndApply(admin, detail);
    await addReadyPhoto(applied.items[0]!.listing!.id);
    const res = await call('POST', `${IMPORTS}/${detail.batch.id}/publish`, admin, {
      photosConfirmed: true,
    });
    expect(res.statusCode).toBe(403);
    expect(res.json().error.message).toMatch(/seller did not agree/i);
    expect((await loadListing(applied.items[0]!.listing!.id)).status).toBe('DRAFT');
  });

  it('undoes a whole batch of new ads, then reopens and applies it again', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const applied = await approveAndApply(
      admin,
      await intake(admin, seller, [{ ref: 'UNDO-1' }, { ref: 'UNDO-2' }]),
    );
    const firstListingIds = applied.items.map((item) => item.listing!.id);

    const undone = await action('undo', applied.batch.id, admin, { reason: 'Wrong price list' });
    expect(undone).toMatchObject({ succeededCount: 2, failures: [], batch: { status: 'UNDONE' } });
    for (const id of firstListingIds) {
      const listing = await loadListing(id);
      expect(listing.status).toBe('REMOVED');
      expect(listing.deletedAt).not.toBeNull();
    }

    const reopened = await action('reopen', applied.batch.id, admin);
    expect(reopened.batch.status).toBe('OPEN');
    expect(reopened.items.map((item) => [item.status, item.operation, item.listing])).toEqual([
      ['READY', 'CREATE', null],
      ['READY', 'CREATE', null],
    ]);
    const second = await approveAndApply(admin, reopened);
    for (const item of second.items) {
      expect(firstListingIds).not.toContain(item.listing!.id);
      expect(item.listing!.status).toBe('DRAFT');
    }
  });

  it('updates a live ad, alerts on the price drop and restores the old values on undo', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const { listingId } = await publishedAd(admin, seller, { ref: 'UPD-1' });
    const original = await loadListing(listingId);

    const detail = await intake(admin, seller, [
      {
        ref: 'UPD-1',
        title: 'Linen kurta set, price reduced',
        price: 1200,
        attributes: { brand: 'Khadi', size: 'L', gender: 'men' },
      },
    ]);
    expect(detail.items[0]).toMatchObject({ operation: 'UPDATE', listing: { id: listingId } });
    const applied = await approveAndApply(admin, detail);
    expect(applied.items[0]!.listing!.id).toBe(listingId);
    expect(await loadListing(listingId)).toMatchObject({
      status: 'ACTIVE',
      priceInr: 1200,
      attributes: { brand: 'Khadi', size: 'L', gender: 'men' },
    });
    expect(alertEvents(listingId)).toEqual(['NEW_ACTIVE', 'PRICE_DROP']);

    const publishUpdate = await action('publish', detail.batch.id, admin, {
      photosConfirmed: true,
      itemIds: [detail.items[0]!.id],
    });
    expect(publishUpdate.failures).toHaveLength(1);

    const undone = await action('undo', detail.batch.id, admin, { reason: 'Seller asked' });
    expect(undone.failures).toEqual([]);
    const restored = await loadListing(listingId);
    for (const key of ['title', 'description', 'priceInr', 'condition', 'attributes'] as const) {
      expect(restored[key], key).toEqual(original[key]);
    }
    expect(restored.status).toBe('ACTIVE');
  });

  it('restores property ads, including attributes the import added', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const category = await app.prisma.category.findUniqueOrThrow({
      where: { key: 'real_estate.land' },
      select: { schemaJson: true },
    });
    const fields = (category.schemaJson as { fields: Array<Record<string, unknown>> }).fields;
    expect(fields.map((field) => field.key)).toEqual(
      expect.arrayContaining(['area_value', 'area_unit', 'road_access']),
    );
    const land = {
      ref: 'LAND-1',
      category: 'real_estate.land',
      title: 'House plot near Technopark',
      price: 2_500_000,
      condition: undefined,
      attributes: { area_value: 10, area_unit: 'cents', road_access: true },
    };
    const first = await approveAndApply(admin, await intake(admin, seller, [land]));
    const listingId = first.items[0]!.listing!.id;
    const original = await loadListing(listingId);
    expect(original.condition).toBeNull();
    expect(original.attributes).toHaveProperty('area_sqft_normalized');

    const extra = fields.find(
      (field) => field.type === 'boolean' && field.key !== 'road_access' && !field.visibleWhen,
    );
    expect(extra).toBeDefined();
    const update = await approveAndApply(
      admin,
      await intake(admin, seller, [
        {
          ...land,
          attributes: { ...land.attributes, area_value: 12, [String(extra!.key)]: true },
        },
      ]),
    );
    expect((await loadListing(listingId)).attributes).toHaveProperty(String(extra!.key), true);

    const undone = await action('undo', update.batch.id, admin, { reason: 'Wrong plot' });
    expect(undone.failures).toEqual([]);
    expect((await loadListing(listingId)).attributes).toEqual(original.attributes);
  });

  it('keeps a later seller edit, and undoes stacked imports newest first', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const { batchId: createBatchId, listingId } = await publishedAd(admin, seller, { ref: 'STACK-1' });
    const older = await approveAndApply(admin, await intake(admin, seller, [{ ref: 'STACK-1', price: 1700 }]));
    const newer = await approveAndApply(admin, await intake(admin, seller, [{ ref: 'STACK-1', price: 1600 }]));

    for (const batchId of [createBatchId, older.batch.id]) {
      const blocked = await action('undo', batchId, admin, { reason: 'Out of order' });
      expect(blocked.failures[0]!.reason).toMatch(/later import/i);
    }

    const edit = await app.inject({
      method: 'PATCH',
      url: `/v1/listings/${listingId}`,
      headers: { authorization: `Bearer ${seller.token}` },
      payload: { priceInr: 1550 },
    });
    expect(edit.statusCode, edit.body).toBe(200);
    const refused = await action('undo', newer.batch.id, admin, { reason: 'Too late' });
    expect(refused.succeededCount).toBe(0);
    expect(refused.items[0]!.status).toBe('APPLIED');
    expect(refused.items[0]!.lastError).toMatch(/changed after this import/);
    expect(refused.batch.status).toBe('OPEN');
    expect((await loadListing(listingId)).priceInr).toBe(1550);
  });

  it('refuses a category change on a published ad', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    await publishedAd(admin, seller, { ref: 'CAT-1' });
    const detail = await intake(admin, seller, [
      { ref: 'CAT-1', category: 'fashion.womens', attributes: { brand: 'Fabindia', size: 'L' } },
    ]);
    expect(detail.items[0]!.status).toBe('NEEDS_FIX');
    expect(detail.items[0]!.issues.map((issue) => issue.code)).toContain('CATEGORY_LOCKED');
  });

  it('changes and restores the category of an ad that is still a draft', async () => {
    const [admin, seller] = await Promise.all([createUser('ADMIN'), createUser('USER')]);
    const created = await approveAndApply(admin, await intake(admin, seller, [{ ref: 'CAT-2' }]));
    const listingId = created.items[0]!.listing!.id;
    const original = await loadListing(listingId);
    const updated = await approveAndApply(
      admin,
      await intake(admin, seller, [
        {
          ref: 'CAT-2',
          category: 'gadgets.accessories',
          title: 'Leather phone case, brown',
          attributes: { brand: 'Spigen', model: 'Rugged Armor', bill_available: true },
        },
      ]),
    );
    expect((await loadListing(listingId)).categoryKey).toBe('gadgets.accessories');
    const undone = await action('undo', updated.batch.id, admin, { reason: 'Wrong category' });
    expect(undone.failures).toEqual([]);
    const restored = await loadListing(listingId);
    for (const key of ['categoryKey', 'categoryId', 'modeKey', 'title', 'attributes'] as const) {
      expect(restored[key], key).toEqual(original[key]);
    }
  });

  it('skips sold, reserved and chatted ads on undo, and handles each row on its own', async () => {
    const [admin, seller, buyer] = await Promise.all([
      createUser('ADMIN'),
      createUser('USER'),
      createUser('USER'),
    ]);
    const applied = await approveAndApply(
      admin,
      await intake(
        admin,
        seller,
        ['SOLD', 'RESERVED', 'CHAT', 'PLAIN'].map((ref) => ({ ref })),
      ),
    );
    const listingIds = applied.items.map((item) => item.listing!.id);
    const now = new Date();
    await app.prisma.listing.update({
      where: { id: listingIds[0]! },
      data: { status: 'SOLD', publishedAt: now, soldAt: now },
    });
    await app.prisma.listing.update({
      where: { id: listingIds[1]! },
      data: { status: 'RESERVED', publishedAt: now, reservedUntil: new Date(Date.now() + 3_600_000) },
    });
    await app.prisma.conversation.create({
      data: { listingId: listingIds[2]!, buyerId: buyer.id, sellerId: seller.id },
    });

    const first = await action('undo', applied.batch.id, admin, { reason: 'Clean up' });
    expect(first.succeededCount).toBe(1);
    expect(first.failures.map((failure) => failure.rowNumber)).toEqual([1, 2, 3]);
    expect(first.failures[0]!.reason).toMatch(/sold/);
    expect(first.failures[1]!.reason).toMatch(/reserved/);
    expect(first.failures[2]!.reason).toMatch(/chats/);
    expect(first.items.map((item) => item.status)).toEqual([
      'APPLIED',
      'APPLIED',
      'APPLIED',
      'UNDONE',
    ]);
    expect(first.batch.status).toBe('OPEN');

    const second = await action('undo', applied.batch.id, admin, {
      reason: 'Clean up, chats included',
      includeListingsWithChats: true,
    });
    expect(second.succeededCount).toBe(1);
    expect(second.failures.map((failure) => failure.rowNumber)).toEqual([1, 2]);
    expect((await loadListing(listingIds[0]!)).status).toBe('SOLD');
    expect((await loadListing(listingIds[1]!)).status).toBe('RESERVED');
    expect((await loadListing(listingIds[2]!)).status).toBe('REMOVED');
  });

  it('applies the good rows when another one fails, and names every refused id', async () => {
    const [admin, good, suspended] = await Promise.all([
      createUser('ADMIN'),
      createUser('USER'),
      createUser('USER'),
    ]);
    const detail = await intake(admin, good, [
      { ref: 'PART-1' },
      { ref: 'PART-2', phone: suspended.phone },
      { ref: 'PART-3' },
    ]);
    expect(detail.items[1]!.seller!.id).toBe(suspended.id);
    const itemIds = detail.items.map((item) => item.id);
    await action('decide', detail.batch.id, admin, { itemIds, decision: 'APPROVE' });
    await app.prisma.user.update({ where: { id: suspended.id }, data: { status: 'SUSPENDED' } });

    const applied = await action('apply', detail.batch.id, admin, { itemIds });
    expect(applied.succeededCount).toBe(2);
    expect(applied.failures.map((failure) => failure.itemId)).toEqual([itemIds[1]]);
    expect(applied.items.map((item) => item.status)).toEqual(['APPLIED', 'NEEDS_FIX', 'APPLIED']);

    const unknown = await call('POST', `${IMPORTS}/${detail.batch.id}/apply`, admin, {
      itemIds: [itemIds[0], UNKNOWN_ID],
    });
    expect(unknown.statusCode).toBe(404);
  });

  it('clears the duplicate error once the other row with that reference is rejected', async () => {
    const [moderator, seller] = await Promise.all([createUser('MODERATOR'), createUser('USER')]);
    const detail = await intake(moderator, seller, [
      { ref: 'DUP', title: 'Linen kurta, blue' },
      { ref: 'DUP', title: 'Linen kurta, green' },
    ]);
    expect(detail.items.map((item) => item.status)).toEqual(['NEEDS_FIX', 'NEEDS_FIX']);
    const rejected = await action('decide', detail.batch.id, moderator, {
      itemIds: [detail.items[0]!.id],
      decision: 'REJECT',
      note: `Seller ${seller.phone} sent it twice`,
    });
    expect(rejected.items.map((item) => item.status)).toEqual(['REJECTED', 'READY']);
    expect(rejected.events[0]!.details.note).toBe('Seller [number] sent it twice');
  });

  it('pages batches newest first and keeps rows inside their own batch', async () => {
    const [moderator, seller] = await Promise.all([createUser('MODERATOR'), createUser('USER')]);
    const older = await intake(moderator, seller, [{ ref: 'PAGE-1' }]);
    const newer = await intake(moderator, seller, [{ ref: 'PAGE-2' }]);

    const page1 = await call('GET', `${IMPORTS}?limit=1`, moderator);
    expect(page1.headers['cache-control']).toBe('no-store');
    expect(page1.json().data.map((batch: { id: string }) => batch.id)).toEqual([newer.batch.id]);
    expect(page1.json().meta.hasMore).toBe(true);
    const page2 = await call(
      'GET',
      `${IMPORTS}?limit=1&cursor=${page1.json().meta.nextCursor}`,
      moderator,
    );
    expect(page2.json().data.map((batch: { id: string }) => batch.id)).toEqual([older.batch.id]);
    expect((await call('GET', `${IMPORTS}?cursor=nonsense`, moderator)).statusCode).toBe(400);
    expect((await call('GET', `${IMPORTS}?limit=51`, moderator)).statusCode).toBe(400);

    const foreign = await call(
      'PATCH',
      `${IMPORTS}/${newer.batch.id}/items/${older.items[0]!.id}`,
      moderator,
      { expectedVersion: 1, row: { priceInr: 5 } },
    );
    expect(foreign.statusCode).toBe(404);
  });

  it('accepts 1,000,000 Malayalam characters', async () => {
    const [moderator, seller] = await Promise.all([createUser('MODERATOR'), createUser('USER')]);
    const json = JSON.stringify([ad({ ref: 'BIG-1' })]);
    const filler = 'മ'.repeat(1_000_000 - json.length - 10);
    const content = JSON.stringify([ad({ ref: 'BIG-1', note: filler })]).slice(0, 1_000_000);
    expect(Buffer.byteLength(content)).toBeGreaterThan(2_900_000);
    const res = await call('POST', IMPORTS, moderator, intakeBody(seller, [], { content }));
    expect(res.statusCode, res.body.slice(0, 500)).toBe(201);
  });
});
