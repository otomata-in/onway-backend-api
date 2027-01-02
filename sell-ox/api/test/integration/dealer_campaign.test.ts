import crypto from 'node:crypto';
import type {
  DealerDetailDto,
  DealerDto,
  DealerFacetsDto,
  DealerFileUploadDto,
  DealerImportDto,
  DealerImportPreviewDto,
  DealerImportRow,
  DealerTeamMemberDto,
} from '@sellox/contracts';
import type { Prisma } from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  type InMemoryS3Service,
  buildApp,
  createInMemoryS3Service,
  signAccessToken,
} from '../../src/app.js';

const DEALERS = '/v1/admin/dealers';
const UNKNOWN_ID = '00000000-0000-4000-8000-00000000dead';
/** In the name of every dealer of this run, so that other rows in the table do not matter. */
const RUN = `T${crypto.randomBytes(4).toString('hex')}`;

interface TestUser {
  readonly id: string;
  readonly name: string;
  readonly phone: string;
  readonly token: string;
}

describe('Dealer Invite Campaign Portal (live Postgres + Redis)', () => {
  let app: FastifyInstance;
  let s3: InMemoryS3Service;
  let admin: TestUser;
  const users: TestUser[] = [];
  const teamPhones: string[] = [];

  const newPhone = (): string =>
    `+919${crypto.randomInt(0, 1_000_000_000).toString().padStart(9, '0')}`;

  async function createUser(
    role: 'USER' | 'MODERATOR' | 'ADMIN',
    overrides: { phoneVerified?: boolean; status?: 'ACTIVE' | 'SUSPENDED' } = {},
  ): Promise<TestUser> {
    const id = crypto.randomUUID();
    const phone = newPhone();
    const name = `Dealer ${role} ${id.slice(0, 8)}`;
    await app.prisma.user.create({
      data: {
        id,
        displayName: name,
        phoneE164: phone,
        role,
        status: 'ACTIVE',
        phoneVerified: true,
        ...overrides,
      },
    });
    const token = await signAccessToken(
      { userId: id, role, sessionId: crypto.randomUUID(), lang: 'en' },
      { secret: app.config.JWT_ACCESS_SECRET },
    );
    const user = { id, name, phone, token };
    users.push(user);
    return user;
  }

  async function call(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    user: TestUser,
    payload?: object,
  ) {
    const res = await app.inject({
      method,
      url: `${DEALERS}${path}`,
      headers: { authorization: `Bearer ${user.token}` },
      ...(payload ? { payload } : {}),
    });
    expect(res.headers['cache-control']).toBe('no-store');
    return res;
  }

  /** The `data` of a call that has to work. */
  async function ok<T>(
    method: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    path: string,
    payload?: object,
    options: { status?: number; user?: TestUser } = {},
  ): Promise<T> {
    const res = await call(method, path, options.user ?? admin, payload);
    expect(res.statusCode, res.body).toBe(options.status ?? 200);
    return res.json().data as T;
  }

  async function addMember(user: Pick<TestUser, 'phone'>, name: string) {
    teamPhones.push(user.phone);
    return ok<DealerTeamMemberDto>('POST', '/team', { name, phone: user.phone }, { status: 201 });
  }

  const createDealer = (values: object = {}) =>
    ok<DealerDetailDto>(
      'POST',
      '',
      { name: `${RUN} Cars`, district: 'Kollam', ...values },
      { status: 201 },
    );

  /** Straight to the table, for states the API does not create itself. */
  const storeDealer = (data: Partial<Prisma.DealerLeadUncheckedCreateInput> = {}) =>
    app.prisma.dealerLead.create({
      data: {
        name: `${RUN} Stored`,
        district: 'Kollam',
        source: 'SHEET',
        externalRef: `test:${crypto.randomUUID()}`,
        ...data,
      },
    });

  const importSheet = (rows: Partial<DealerImportRow>[], path = '/imports', user = admin) =>
    call('POST', path, user, {
      fileName: `${RUN}.xlsx`,
      rows: rows.map((row, index) => ({
        rowNumber: index + 2,
        name: `${RUN} Row ${index + 2}`,
        district: 'Thrissur',
        ...row,
      })),
    });

  const search = async (query: Record<string, string>): Promise<DealerDto[]> =>
    ok<DealerDto[]>('GET', `?${new URLSearchParams(query)}`);

  const names = (dealers: readonly DealerDto[]) =>
    dealers.map((dealer) => dealer.name.replace(`${RUN} `, ''));

  const kinds = (dealer: DealerDetailDto) => dealer.activities.map((activity) => activity.kind);

  beforeAll(async () => {
    s3 = createInMemoryS3Service();
    app = await buildApp({ s3, logger: false, rateLimit: { enabled: false } });
    await app.ready();
    admin = await createUser('ADMIN');
  });

  afterAll(async () => {
    if (!app) return;
    const userIds = users.map((user) => user.id);
    await app.prisma.dealerLead.deleteMany({ where: { name: { startsWith: RUN } } });
    await app.prisma.dealerLeadImport.deleteMany({ where: { createdById: { in: userIds } } });
    await app.prisma.dealerTeamMember.deleteMany({ where: { phoneE164: { in: teamPhones } } });
    await app.prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await app.close();
  });

  describe('access', () => {
    it('keeps outsiders out of every route', async () => {
      const [outsider, dealer] = await Promise.all([createUser('USER'), createDealer()]);
      const file = `/${dealer.id}/files/${UNKNOWN_ID}`;
      const fileBody = { name: 'a', contentType: 'image/png', sizeBytes: 1, isCatalog: true };
      const routes: [Parameters<typeof call>[0], string, object?][] = [
        ['GET', '/me'],
        ['GET', ''],
        ['GET', '/facets'],
        ['GET', `/${dealer.id}`],
        ['POST', '', { name: 'Outsider', district: 'Kollam' }],
        ['PATCH', `/${dealer.id}`, { version: 1, name: 'Outsider' }],
        ['POST', `/${dealer.id}/contacts`, { kind: 'CALL', version: 1 }],
        ['POST', '/assign', { dealerIds: [dealer.id], assigneeId: null }],
        ['POST', `/${dealer.id}/files`, fileBody],
        ['POST', `${file}/complete`],
        ['POST', `/${dealer.id}/links`, { name: 'a', linkUrl: 'https://a.in', isCatalog: true }],
        ['GET', `${file}/url`],
        ['DELETE', file],
        ['POST', '/imports/preview', { fileName: 'a', rows: [{ rowNumber: 1 }] }],
        ['POST', '/imports', { fileName: 'a', rows: [{ rowNumber: 1 }] }],
        ['GET', '/imports'],
        ['POST', `/imports/${UNKNOWN_ID}/undo`],
        ['GET', '/team'],
        ['POST', '/team', { name: 'Outsider', phone: outsider.phone }],
        ['PATCH', `/team/${UNKNOWN_ID}`, { active: true }],
      ];
      for (const [method, path, payload] of routes) {
        const res = await call(method, path, outsider, payload);
        expect(res.statusCode, `${method} ${path}`).toBe(403);
        expect(res.json().error.code).toBe('FORBIDDEN');
      }
      const anonymous = await app.inject({ method: 'GET', url: `${DEALERS}/me` });
      expect(anonymous.statusCode).toBe(401);
    });

    it('lets a team member in until the moment they are removed', async () => {
      const [caller, moderator] = await Promise.all([createUser('USER'), createUser('MODERATOR')]);
      expect((await call('GET', '/me', caller)).statusCode).toBe(403);
      const member = await addMember(caller, 'Anu');
      expect(member).toEqual({ id: member.id, name: 'Anu', phone: caller.phone, active: true });

      expect(await ok('GET', '/me', undefined, { user: caller })).toEqual({
        name: 'Anu',
        memberId: member.id,
        canManageTeam: false,
      });
      expect(await ok('GET', '/me', undefined, { user: moderator })).toEqual({
        name: moderator.name,
        memberId: null,
        canManageTeam: false,
      });
      expect(await ok('GET', '/me')).toMatchObject({ name: admin.name, canManageTeam: true });

      const dealer = await createDealer();
      const logged = await ok<DealerDetailDto>(
        'POST',
        `/${dealer.id}/contacts`,
        { kind: 'CALL', stage: 'CONTACTED', version: dealer.version },
        { user: caller },
      );
      expect(logged.activities[0]!.actorName).toBe('Anu');

      await ok('PATCH', `/team/${member.id}`, { active: false });
      expect((await call('GET', '/me', caller)).statusCode).toBe(403);
      expect((await call('GET', `/${dealer.id}`, caller)).statusCode).toBe(403);
    });

    it('needs a verified phone and an active account', async () => {
      const [unverified, suspended] = await Promise.all([
        createUser('USER', { phoneVerified: false }),
        createUser('USER', { status: 'SUSPENDED' }),
      ]);
      await addMember(unverified, 'Unverified');
      await addMember(suspended, 'Suspended');
      expect((await call('GET', '/me', unverified)).statusCode).toBe(403);
      expect((await call('GET', '/me', suspended)).statusCode).toBe(403);
    });

    it('lets only an admin manage the team and see its phone numbers', async () => {
      const [caller, moderator] = await Promise.all([createUser('USER'), createUser('MODERATOR')]);
      const member = await addMember(caller, 'Binu');
      for (const user of [caller, moderator]) {
        const added = await call('POST', '/team', user, { name: 'Friend', phone: newPhone() });
        expect(added.statusCode).toBe(403);
        const renamed = await call('PATCH', `/team/${member.id}`, user, { name: 'Boss' });
        expect(renamed.statusCode).toBe(403);
        const team = await ok<DealerTeamMemberDto[]>('GET', '/team', undefined, { user });
        expect(team.find((entry) => entry.id === member.id)).toEqual({
          id: member.id,
          name: 'Binu',
          phone: null,
          active: true,
        });
      }
      const team = await ok<DealerTeamMemberDto[]>('GET', '/team');
      expect(team.find((entry) => entry.id === member.id)!.phone).toBe(caller.phone);

      const again = await call('POST', '/team', admin, { name: 'Binu 2', phone: caller.phone });
      expect(again.statusCode).toBe(409);
      await ok('PATCH', `/team/${member.id}`, { active: false });
      expect(await addMember(caller, 'Binu Back')).toEqual({
        id: member.id,
        name: 'Binu Back',
        phone: caller.phone,
        active: true,
      });
      expect((await call('PATCH', `/team/${UNKNOWN_ID}`, admin, { active: true })).statusCode).toBe(
        404,
      );
    });
  });

  describe('dealers', () => {
    it('adds a dealer by hand once per phone number', async () => {
      const phone = newPhone();
      const dealer = await createDealer({
        phone,
        altPhones: [phone, '+914847122586', '+914847122586'],
        locality: 'Ayathil',
      });
      expect(dealer).toMatchObject({
        phone,
        altPhones: ['+914847122586'],
        locality: 'Ayathil',
        source: 'MANUAL',
        stage: 'DISCOVERED',
        catalogStatus: 'NOT_ASKED',
        version: 1,
        sheetData: null,
        files: [],
      });
      expect(dealer.activities).toMatchObject([{ kind: 'CREATED', actorName: admin.name }]);

      const again = await call('POST', '', admin, { name: 'Other', district: 'Kollam', phone });
      expect(again.statusCode).toBe(409);
      expect(again.json().error.message).toContain(dealer.name);

      // Older rows keep their number in another format.
      const old = newPhone();
      await storeDealer({ phone: `0${old.slice(3, 8)} ${old.slice(8)}` });
      const same = await call('POST', '', admin, { name: 'Other', district: 'Kollam', phone: old });
      expect(same.statusCode).toBe(409);
      expect((await call('GET', `/${UNKNOWN_ID}`, admin)).statusCode).toBe(404);
      expect((await call('GET', '/not-an-id', admin)).statusCode).toBe(400);
    });

    it('edits a dealer, and refuses an edit based on an old version', async () => {
      const dealer = await createDealer({ notes: 'Old' });
      const edit = { name: dealer.name, email: 'a@metro.in', notes: null, version: 1 };
      const edited = await ok<DealerDetailDto>('PATCH', `/${dealer.id}`, edit);
      expect(edited).toMatchObject({ email: 'a@metro.in', notes: null, version: 2 });
      expect(edited.activities[0]).toMatchObject({ kind: 'EDITED', note: 'Changed email, notes' });

      const stale = await call('PATCH', `/${dealer.id}`, admin, edit);
      expect(stale.statusCode).toBe(409);
      expect(stale.json().error).toMatchObject({
        code: 'CONFLICT',
        message: expect.stringContaining('Someone else changed this dealer'),
      });
      const staleCall = { kind: 'CALL', stage: 'CONTACTED', version: 1 };
      expect((await call('POST', `/${dealer.id}/contacts`, admin, staleCall)).statusCode).toBe(409);

      const same = await ok<DealerDetailDto>('PATCH', `/${dealer.id}`, { ...edit, version: 2 });
      expect(same.version).toBe(2);
      expect(kinds(same)).toEqual(['EDITED', 'CREATED']);
    });

    it('lets one of two edits at the same moment win', async () => {
      const dealer = await createDealer();
      const results = await Promise.all(
        ['one@metro.in', 'two@metro.in'].map((email) =>
          call('PATCH', `/${dealer.id}`, admin, { email, version: 1 }),
        ),
      );
      expect(results.map((res) => res.statusCode).sort()).toEqual([200, 409]);
      const after = await ok<DealerDetailDto>('GET', `/${dealer.id}`);
      expect(after.version).toBe(2);
      expect(kinds(after)).toEqual(['EDITED', 'CREATED']);
    });

    it('assigns dealers to active team members only', async () => {
      const caller = await createUser('USER');
      const member = await addMember(caller, 'Cini');
      const [first, second] = [await createDealer(), await createDealer()];
      const assigned = await ok<DealerDetailDto>('PATCH', `/${first.id}`, {
        assigneeId: member.id,
        version: 1,
      });
      expect(assigned.assignee).toEqual({ id: member.id, name: 'Cini' });
      expect(assigned.activities[0]).toMatchObject({ kind: 'ASSIGNED', note: 'Assigned to Cini' });
      expect(assigned.activities).toHaveLength(2);

      const both = { dealerIds: [first.id, second.id], assigneeId: member.id };
      expect(await ok('POST', '/assign', both)).toEqual({ updated: 1 });
      expect(await ok('POST', '/assign', { ...both, assigneeId: null })).toEqual({ updated: 2 });
      const after = await ok<DealerDetailDto>('GET', `/${second.id}`);
      expect(after).toMatchObject({ assignee: null, version: 3 });
      expect(after.activities.map((activity) => activity.note)).toEqual([
        'Unassigned',
        'Assigned to Cini',
        null,
      ]);

      await ok('PATCH', `/team/${member.id}`, { active: false });
      for (const assigneeId of [member.id, UNKNOWN_ID]) {
        const bulk = await call('POST', '/assign', admin, { ...both, assigneeId });
        expect(bulk.statusCode).toBe(400);
        const edit = await call('PATCH', `/${first.id}`, admin, { assigneeId, version: 3 });
        expect(edit.json().error.code).toBe('VALIDATION_ERROR');
      }
    });

    it('logs contacts and keeps the callback time only while it is needed', async () => {
      const dealer = await createDealer();
      let version = dealer.version;
      const log = async (body: object): Promise<DealerDetailDto> => {
        const next = await ok<DealerDetailDto>('POST', `/${dealer.id}/contacts`, {
          ...body,
          version,
        });
        version = next.version;
        return next;
      };
      const callbackAt = '2027-03-01T05:30:00.000Z';

      const noted = await log({ kind: 'NOTE', note: 'Ask for Raju' });
      expect(noted).toMatchObject({ lastContactedAt: null, callbackAt: null, version: 2 });
      expect(noted.activities[0]).toMatchObject({
        kind: 'NOTE',
        note: 'Ask for Raju',
        fromStage: null,
        toStage: null,
      });

      const waiting = await log({ kind: 'CALL', stage: 'CALLBACK_WAITING', callbackAt });
      expect(waiting).toMatchObject({ stage: 'CALLBACK_WAITING', callbackAt });
      expect(waiting.lastContactedAt).not.toBeNull();
      expect(waiting.activities[0]).toMatchObject({
        kind: 'CALL',
        fromStage: 'DISCOVERED',
        toStage: 'CALLBACK_WAITING',
      });

      const stillWaiting = await log({ kind: 'WHATSAPP', note: 'Sent the invite' });
      expect(stillWaiting.callbackAt).toBe(callbackAt);
      expect(stillWaiting.activities[0]).toMatchObject({ fromStage: null, toStage: null });
      expect((await log({ kind: 'NOTE', catalogStatus: 'ASKED' })).callbackAt).toBe(callbackAt);

      const talking = await log({ kind: 'CALL', stage: 'IN_PROGRESS' });
      expect(talking).toMatchObject({ callbackAt: null, catalogStatus: 'ASKED' });

      const planned = await log({ kind: 'CALL', stage: 'IN_PROGRESS', callbackAt });
      expect(planned.callbackAt).toBe(callbackAt);
      expect((await log({ kind: 'NOTE', note: 'Busy this week' })).callbackAt).toBe(callbackAt);
      expect((await log({ kind: 'VISIT' })).callbackAt).toBeNull();

      const empty = await call('POST', `/${dealer.id}/contacts`, admin, { kind: 'NOTE', version });
      expect(empty.statusCode).toBe(400);
    });
  });

  describe('list', () => {
    it('filters and counts', async () => {
      const place = `${RUN}-pur`;
      const now = Date.now();
      await Promise.all([
        storeDealer({
          name: `${RUN} Alpha`, district: 'Kannur', locality: place, stage: 'CALLBACK_WAITING',
          callbackAt: new Date(now - 60_000),
        }),
        storeDealer({
          name: `${RUN} beta`, district: 'kannur', locality: place.toUpperCase(),
          catalogStatus: 'RECEIVED', callbackAt: new Date(now + 3 * 24 * 3_600_000),
        }),
        storeDealer({ name: `${RUN} Gamma`, district: 'Kottayam', locality: place }),
        storeDealer({ name: `${RUN} Map`, district: 'Kannur', locality: place, source: 'OSM' }),
      ]);
      const here = { locality: place };

      expect(names(await search(here))).toEqual(['Alpha', 'beta', 'Gamma']);
      expect(names(await search({ ...here, includeMapFinds: 'true' }))).toContain('Map');
      expect(names(await search({ ...here, district: 'KANNUR' }))).toEqual(['Alpha', 'beta']);
      expect(names(await search({ ...here, stage: 'CALLBACK_WAITING' }))).toEqual(['Alpha']);
      expect(names(await search({ ...here, catalogStatus: 'RECEIVED' }))).toEqual(['beta']);
      expect(names(await search({ ...here, callbackDue: 'true' }))).toEqual(['Alpha']);
      expect(names(await search({ ...here, assigneeId: 'none' }))).toHaveLength(3);
      expect(names(await search({ ...here, assigneeId: UNKNOWN_ID }))).toEqual([]);
      expect(names(await search({ ...here, sort: 'callback' }))).toEqual(['Alpha', 'beta', 'Gamma']);

      const query = new URLSearchParams({ q: place, ...here, district: 'Kannur', stage: 'DISCOVERED' });
      const facets = await ok<DealerFacetsDto>('GET', `/facets?${query}`);
      expect(facets.stages).toEqual({
        DISCOVERED: 1,
        NO_ANSWER: 0,
        CONTACTED: 0,
        CALLBACK_WAITING: 1,
        IN_PROGRESS: 0,
        CONSENTED: 0,
        LIVE_SYNCING: 0,
        REJECTED: 0,
        WRONG_NUMBER: 0,
      });
      expect(facets.catalogStatuses).toEqual({ NOT_ASKED: 0, ASKED: 0, RECEIVED: 1 });
      expect(facets.districts.map(({ count }) => count)).toEqual([1, 1]);
      expect(facets.localities).toEqual([{ value: place.toUpperCase(), count: 1 }]);
      expect(facets.callbackDue).toBe(0);
      expect(facets.mapFinds).toBeGreaterThanOrEqual(1);
      // Choosing a place must not take the other districts out of the list.
      query.set('locality', 'Somewhere else');
      const elsewhere = await ok<DealerFacetsDto>('GET', `/facets?${query}`);
      expect(elsewhere.districts).toEqual(facets.districts);
      expect(elsewhere.localities).toEqual(facets.localities);
      const due = await ok<DealerFacetsDto>('GET', `/facets?${new URLSearchParams({ q: place, ...here })}`);
      expect(due.callbackDue).toBe(1);
      expect(due.districts.map(({ count }) => count)).toEqual([2, 1]);
    });

    it('pages through the list without repeats', async () => {
      const place = `${RUN}-pages`;
      for (let index = 0; index < 5; index += 1) {
        await storeDealer({ name: `${RUN} Same`, locality: place });
      }
      const seen: string[] = [];
      let cursor: string | null = null;
      do {
        const query: string = cursor === null ? '' : `&cursor=${cursor}`;
        const res = await call('GET', `?locality=${place}&limit=2${query}`, admin);
        const body: { data: DealerDto[]; meta: Record<string, unknown> } = res.json();
        expect(body.meta).toMatchObject({ total: 5, limit: 2, cursor });
        seen.push(...body.data.map((dealer) => dealer.id));
        cursor = body.meta.nextCursor as string | null;
        expect(body.meta.hasMore).toBe(cursor !== null);
      } while (cursor !== null);
      expect(seen).toHaveLength(5);
      expect(new Set(seen).size).toBe(5);
      expect((await call('GET', '?cursor=bad', admin)).statusCode).toBe(400);
    });

    it('finds phone numbers in any format and takes search text literally', async () => {
      const [main, alt, whatsapp] = [newPhone(), newPhone(), newPhone()];
      const oldFormat = `0${main.slice(3, 8)} ${main.slice(8)}`;
      await storeDealer({ name: `${RUN} 100% Cars`, phone: oldFormat, altPhones: [alt], whatsapp });
      for (const phone of [main, alt, whatsapp]) {
        const national = phone.slice(3);
        for (const q of [
          phone,
          national,
          `${national.slice(0, 5)} ${national.slice(5)}`,
          `0${national.slice(0, 5)} ${national.slice(5)}`,
          phone.slice(0, 11),
        ]) {
          expect(names(await search({ q })), q).toContain('100% Cars');
        }
      }
      expect(names(await search({ q: `${RUN} 100%` }))).toEqual(['100% Cars']);
      expect(names(await search({ q: `${RUN} 1_0` }))).toEqual([]);
      expect(names(await search({ q: `${RUN}\\` }))).toEqual([]);
    });
  });

  describe('files', () => {
    const catalog = {
      name: 'കാർ list.pdf',
      contentType: 'application/pdf',
      sizeBytes: 1234,
      isCatalog: true,
    };

    it('stores a catalog privately and hands out short links', async () => {
      const [dealer, other] = [await createDealer(), await createDealer()];
      const upload = await ok<DealerFileUploadDto>('POST', `/${dealer.id}/files`, catalog, {
        status: 201,
      });
      const key = `dealer-files/${dealer.id}/${upload.fileId}`;
      expect(upload.uploadUrl).toContain(key);
      expect(upload.uploadUrl).toContain('X-Amz-Expires=900');
      expect(upload.headers).toEqual({ 'Content-Type': 'application/pdf' });
      const file = `/${dealer.id}/files/${upload.fileId}`;
      const elsewhere = `/${other.id}/files/${upload.fileId}`;

      // Not uploaded yet: nothing to see, nothing to open.
      expect((await call('POST', `${file}/complete`, admin)).statusCode).toBe(409);
      expect((await call('GET', `${file}/url`, admin)).statusCode).toBe(404);
      expect(await ok('GET', `/${dealer.id}`)).toMatchObject({ fileCount: 0, files: [] });

      s3.putFakeObject(key, { contentLength: 1234, contentType: 'text/html' });
      expect((await call('POST', `${elsewhere}/complete`, admin)).statusCode).toBe(404);
      const done = await ok<DealerDetailDto>('POST', `${file}/complete`);
      expect(done).toMatchObject({ fileCount: 1, catalogStatus: 'RECEIVED', version: 2 });
      expect(done.files).toMatchObject([
        { id: upload.fileId, name: catalog.name, sizeBytes: 1234, addedByName: admin.name },
      ]);
      const twice = await ok<DealerDetailDto>('POST', `${file}/complete`);
      expect(kinds(twice)).toEqual(['FILE_ADDED', 'CREATED']);
      expect(twice.version).toBe(2);

      const { url } = await ok<{ url: string }>('GET', `${file}/url`);
      const params = new URL(url).searchParams;
      expect(params.get('X-Amz-Expires')).toBe('300');
      expect(params.get('response-content-type')).toBe('application/pdf');
      expect(params.get('response-content-disposition')).toMatch(/^inline; .*UTF-8''%E0%B4%95/);
      expect((await call('GET', `${elsewhere}/url`, admin)).statusCode).toBe(404);
      expect((await call('DELETE', elsewhere, admin)).statusCode).toBe(404);

      const removed = await ok<DealerDetailDto>('DELETE', file);
      expect(removed).toMatchObject({ fileCount: 0, files: [], version: 3 });
      expect(kinds(removed)).toEqual(['FILE_REMOVED', 'FILE_ADDED', 'CREATED']);
      expect((await s3.headObject(key)).exists).toBe(false);
    });

    it('downloads other types instead of opening them', async () => {
      const dealer = await createDealer();
      const sheet = { name: 'stock.csv', contentType: 'text/csv', sizeBytes: 10, isCatalog: false };
      const { fileId } = await ok<DealerFileUploadDto>('POST', `/${dealer.id}/files`, sheet, {
        status: 201,
      });
      s3.putFakeObject(`dealer-files/${dealer.id}/${fileId}`, {
        contentLength: 10,
        contentType: 'text/csv',
      });
      const done = await ok<DealerDetailDto>('POST', `/${dealer.id}/files/${fileId}/complete`);
      expect(done.catalogStatus).toBe('NOT_ASKED');
      const { url } = await ok<{ url: string }>('GET', `/${dealer.id}/files/${fileId}/url`);
      expect(new URL(url).searchParams.get('response-content-disposition')).toMatch(/^attachment; /);

      const html = { ...sheet, contentType: 'text/html' };
      expect((await call('POST', `/${dealer.id}/files`, admin, html)).statusCode).toBe(400);
    });

    it('throws away an upload of another size than announced', async () => {
      const dealer = await createDealer();
      const { fileId } = await ok<DealerFileUploadDto>('POST', `/${dealer.id}/files`, catalog, {
        status: 201,
      });
      const key = `dealer-files/${dealer.id}/${fileId}`;
      s3.putFakeObject(key, { contentLength: 99_000_000, contentType: 'application/pdf' });
      const res = await call('POST', `/${dealer.id}/files/${fileId}/complete`, admin);
      expect(res.statusCode).toBe(400);
      expect(res.json().error.code).toBe('VALIDATION_ERROR');
      expect((await s3.headObject(key)).exists).toBe(false);
      expect(await ok('GET', `/${dealer.id}`)).toMatchObject({
        fileCount: 0,
        catalogStatus: 'NOT_ASKED',
        version: 1,
      });
    });

    it('keeps links', async () => {
      const dealer = await createDealer();
      const link = { name: 'Stock', linkUrl: 'https://docs.google.com/x', isCatalog: true };
      const added = await ok<DealerDetailDto>('POST', `/${dealer.id}/links`, link, { status: 201 });
      expect(added).toMatchObject({ catalogStatus: 'RECEIVED', fileCount: 1, version: 2 });
      expect(added.files).toMatchObject([{ linkUrl: link.linkUrl, contentType: null }]);
      const file = `/${dealer.id}/files/${added.files[0]!.id}`;
      expect(await ok('GET', `${file}/url`)).toEqual({ url: link.linkUrl });
      expect(await ok('DELETE', file)).toMatchObject({ files: [] });

      const script = { ...link, linkUrl: 'javascript:alert(1)' };
      expect((await call('POST', `/${dealer.id}/links`, admin, script)).statusCode).toBe(400);
    });
  });

  describe('sheet import', () => {
    const runImport = async (rows: Partial<DealerImportRow>[]): Promise<DealerImportDto> => {
      const res = await importSheet(rows);
      expect(res.statusCode, res.body).toBe(201);
      return res.json().data;
    };
    const preview = async (rows: Partial<DealerImportRow>[]) => {
      const res = await importSheet(rows, '/imports/preview');
      expect(res.statusCode, res.body).toBe(200);
      return (res.json().data as DealerImportPreviewDto).counts;
    };

    it('imports a sheet, fills blanks the next time, and undoes only untouched dealers', async () => {
      const [a, b] = [newPhone(), newPhone()];
      const rows = [
        { name: `${RUN} Empire`, address: 'Viyyur, Thrissur', phone: `0${a.slice(3)}`, extra: { Stock: '40' } },
        { name: `${RUN} Haven`, district: 'Trichur', address: 'Thrissur', phone: b },
        { name: `${RUN} Empire again`, phone: a },
        { name: 'Not listed' },
      ];
      expect(await preview(rows)).toEqual({ NEW: 2, UPDATE: 0, SAME: 0, DUPLICATE: 1, INVALID: 1 });
      expect(await search({ q: a })).toEqual([]);

      const first = await runImport(rows);
      expect(first).toMatchObject({
        fileName: `${RUN}.xlsx`,
        createdByName: admin.name,
        createdCount: 2,
        updatedCount: 0,
        skippedCount: 2,
        undoneAt: null,
      });
      const [empire, haven] = await search({ importId: first.id });
      expect(empire).toMatchObject({
        name: `${RUN} Empire`,
        locality: 'Viyyur',
        phone: a,
        source: 'SHEET',
        version: 1,
      });
      expect(haven).toMatchObject({ district: 'Thrissur', locality: 'Thrissur', phone: b });
      const detail = await ok<DealerDetailDto>('GET', `/${empire!.id}`);
      expect(detail.sheetData).toEqual({ Stock: '40' });
      expect(detail.activities).toMatchObject([{ kind: 'IMPORTED', note: `From ${RUN}.xlsx` }]);

      // The same sheet again changes nothing; a better one fills blanks only.
      expect(await runImport(rows)).toMatchObject({ createdCount: 0, updatedCount: 0, skippedCount: 4 });
      const better = [
        { name: `${RUN} Renamed`, phone: a, email: 'e@empire.in', extra: { Stock: '9', Owner: 'Raju' } },
      ];
      expect(await preview(better)).toMatchObject({ UPDATE: 1 });
      const second = await runImport(better);
      expect(second).toMatchObject({ createdCount: 0, updatedCount: 1, skippedCount: 0 });
      const filled = await ok<DealerDetailDto>('GET', `/${empire!.id}`);
      expect(filled).toMatchObject({
        name: `${RUN} Empire`,
        email: 'e@empire.in',
        sheetData: { Stock: '40', Owner: 'Raju' },
        version: 2,
      });
      expect(filled.activities[0]).toMatchObject({
        kind: 'IMPORTED',
        note: `From ${RUN}.xlsx: added email, Owner`,
      });

      const listed = await ok<DealerImportDto[]>('GET', '/imports');
      expect(listed.map((entry) => entry.id)).toEqual(expect.arrayContaining([first.id, second.id]));

      const undone = await ok<{ import: DealerImportDto; removed: number; kept: number }>(
        'POST',
        `/imports/${first.id}/undo`,
      );
      expect(undone).toMatchObject({ removed: 1, kept: 1 });
      expect(undone.import.undoneAt).not.toBeNull();
      expect(names(await search({ importId: first.id }))).toEqual(['Empire']);
      expect((await call('POST', `/imports/${first.id}/undo`, admin)).statusCode).toBe(409);
      expect((await call('POST', `/imports/${UNKNOWN_ID}/undo`, admin)).statusCode).toBe(404);
    });

    it('keeps dealers somebody called or sent a file for when an import is undone', async () => {
      const phones = [newPhone(), newPhone(), newPhone()];
      const { id } = await runImport(phones.map((phone) => ({ phone })));
      const [called, withFile] = await search({ importId: id });
      await ok('POST', `/${called!.id}/contacts`, { kind: 'CALL', stage: 'NO_ANSWER', version: 1 });
      await ok(
        'POST',
        `/${withFile!.id}/files`,
        { name: 'a.pdf', contentType: 'application/pdf', sizeBytes: 5, isCatalog: true },
        { status: 201 },
      );
      expect(await ok('POST', `/imports/${id}/undo`)).toMatchObject({ removed: 1, kept: 2 });
    });

    it('moves a map find into the list when it is in a sheet', async () => {
      const phone = newPhone();
      const found = await storeDealer({
        name: `${RUN} Mapped`,
        source: 'OSM',
        phone: `${phone.slice(0, 3)} ${phone.slice(3, 8)} ${phone.slice(8)}`,
      });
      expect(await search({ q: phone })).toEqual([]);
      expect(await runImport([{ phone }])).toMatchObject({ createdCount: 0, updatedCount: 1 });
      expect(await search({ q: phone })).toMatchObject([{ id: found.id, source: 'SHEET' }]);
    });

    it('makes no doubles when the same sheet is imported twice at once', async () => {
      const rows = Array.from({ length: 40 }, () => ({ phone: newPhone() }));
      const results = await Promise.all([importSheet(rows), importSheet(rows), importSheet(rows)]);
      expect(results.map((res) => res.statusCode)).toEqual([201, 201, 201]);
      const created = results.map((res) => res.json().data.createdCount as number);
      expect(created.sort((a, b) => a - b)).toEqual([0, 0, 40]);
      const stored = await app.prisma.dealerLead.count({
        where: { phone: { in: rows.map((row) => row.phone) } },
      });
      expect(stored).toBe(40);
    });

    it('handles the largest sheet, new and again with more data', async () => {
      // Numbers of one block, so that all of them are distinct.
      const block = crypto.randomInt(600_000, 1_000_000);
      const rows = Array.from({ length: 2000 }, (_, index) => ({
        name: `${RUN} Big ${index}`,
        address: 'Thrissur',
        phone: `+91${block}${String(index).padStart(4, '0')}`,
        notes: 'n'.repeat(900),
      }));
      const startedAt = Date.now();
      expect(await runImport(rows)).toMatchObject({ createdCount: 2000, skippedCount: 0 });
      const more = rows.map((row) => ({ ...row, email: 'sales@big.in' }));
      expect(await runImport(more)).toMatchObject({ updatedCount: 2000, skippedCount: 0 });
      expect(Date.now() - startedAt).toBeLessThan(20_000);
      const tooMany = [...rows, rows[0]!];
      expect((await importSheet(tooMany)).statusCode).toBe(400);
    }, 60_000);
  });
});
