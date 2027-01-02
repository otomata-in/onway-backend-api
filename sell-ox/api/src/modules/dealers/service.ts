import crypto from 'node:crypto';
import {
  type AddDealerLinkBody,
  type AssignDealersBody,
  type CreateDealerBody,
  type CreateDealerFileBody,
  type CreateDealerTeamMemberBody,
  type DealerActivityKind,
  DealerActivityKindSchema,
  type DealerCatalogStatus,
  DealerCatalogStatusSchema,
  type DealerDetailDto,
  type DealerDto,
  type DealerFacetsDto,
  type DealerFileUploadDto,
  type DealerFileUrlDto,
  type DealerFilterQuery,
  type DealerImportDto,
  type DealerImportPreviewDto,
  type DealerStage,
  DealerStageSchema,
  type DealerTeamMemberDto,
  type ImportDealersBody,
  type ListDealersQuerySchema,
  type LogDealerContactBody,
  type UndoDealerImportResultDto,
  type UpdateDealerBody,
  type UpdateDealerTeamMemberBody,
} from '@sellox/contracts';
import {
  type DealerLead,
  type DealerLeadFile,
  type DealerLeadImport,
  type DealerTeamMember,
  Prisma,
  type PrismaClient,
} from '@sellox/db';
import type { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { S3Service } from '../../plugins/s3.js';
import type { DealerActor } from './access.js';
import {
  type ExistingDealer,
  MAP_SOURCES,
  type PlannedUpdate,
  type SheetDealer,
  otherPhones,
  phoneKey,
  planImport,
} from './sheetRows.js';

type Tx = Prisma.TransactionClient;

const UPLOAD_URL_TTL_SEC = 15 * 60;
const DOWNLOAD_URL_TTL_SEC = 5 * 60;
const MAX_ACTIVITIES_IN_DETAIL = 200;
const MAX_IMPORTS_LISTED = 50;
const INSERT_CHUNK = 500;
/** Long enough to wait for another import that holds the lock. */
const DEALER_LIST_TX = { timeout: 60_000, maxWait: 10_000 } as const;

/** Browsers show these without running anything. Everything else is downloaded. */
const INLINE_CONTENT_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

const DEALER_CHANGED_MESSAGE = 'Someone else changed this dealer.';

const CATALOG_STATUS_NOTES: Readonly<Record<DealerCatalogStatus, string>> = {
  NOT_ASKED: 'Catalog not asked for yet',
  ASKED: 'Asked for the catalog',
  RECEIVED: 'Catalog received',
};

const FIELD_LABELS = {
  name: 'name',
  district: 'district',
  locality: 'place',
  address: 'address',
  phone: 'phone number',
  altPhones: 'other phone numbers',
  whatsapp: 'WhatsApp number',
  email: 'email',
  websiteUrl: 'website',
  notes: 'notes',
} as const;
type EditableField = keyof typeof FIELD_LABELS;

const VISIBLE_FILE = {
  OR: [{ readyAt: { not: null } }, { linkUrl: { not: null } }],
} satisfies Prisma.DealerLeadFileWhereInput;

const DEALER_INCLUDE = {
  assignee: { select: { id: true, name: true } },
  _count: { select: { files: { where: VISIBLE_FILE } } },
} satisfies Prisma.DealerLeadInclude;

type DealerRow = Prisma.DealerLeadGetPayload<{ include: typeof DEALER_INCLUDE }>;

interface DealerLogger {
  warn: (obj: unknown, msg?: string) => void;
}

export interface DealerServiceDeps {
  readonly prisma: PrismaClient;
  readonly s3: S3Service;
  readonly logger?: DealerLogger;
  readonly now?: () => Date;
}

interface ActivityInput {
  readonly kind: DealerActivityKind;
  readonly note?: string | null;
  readonly fromStage?: DealerStage;
  readonly toStage?: DealerStage;
}

function conflict(message: string): ApiHttpError {
  return new ApiHttpError('CONFLICT', message);
}

function invalid(field: string, message: string): ApiHttpError {
  return new ApiHttpError('VALIDATION_ERROR', message, {
    details: [{ field, issue: 'invalid', message }],
  });
}

function notFound(what: string): ApiHttpError {
  return new ApiHttpError('NOT_FOUND', `${what} not found`);
}

function readSheetData(raw: Prisma.JsonValue): Record<string, string> {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
    ? Object.fromEntries(Object.entries(raw).map(([key, value]) => [key, String(value)]))
    : {};
}

function toDealerDto(row: DealerRow): DealerDto {
  return {
    id: row.id,
    name: row.name,
    district: row.district,
    locality: row.locality,
    address: row.address,
    phone: row.phone,
    altPhones: row.altPhones,
    whatsapp: row.whatsapp,
    email: row.email,
    websiteUrl: row.websiteUrl,
    source: row.source,
    stage: row.stage,
    catalogStatus: row.catalogStatus,
    callbackAt: row.callbackAt?.toISOString() ?? null,
    lastContactedAt: row.lastContactedAt?.toISOString() ?? null,
    assignee: row.assignee,
    notes: row.notes,
    fileCount: row._count.files,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toImportDto(row: DealerLeadImport): DealerImportDto {
  return {
    id: row.id,
    fileName: row.fileName,
    createdByName: row.createdByName,
    createdAt: row.createdAt.toISOString(),
    createdCount: row.createdCount,
    updatedCount: row.updatedCount,
    skippedCount: row.skippedCount,
    undoneAt: row.undoneAt?.toISOString() ?? null,
  };
}

function toMemberDto(row: DealerTeamMember, showPhone: boolean): DealerTeamMemberDto {
  return {
    id: row.id,
    name: row.name,
    phone: showPhone ? row.phoneE164 : null,
    active: row.active,
  };
}

// ----------------------------------------------------------------------------
// Filters. Raw SQL because phones are searched by digits, also inside `alt_phones`.
// ----------------------------------------------------------------------------

/** First moment of tomorrow in India (UTC+5:30, no daylight saving). */
export function endOfTodayInIndia(now: Date): Date {
  const offsetMs = 5.5 * 60 * 60 * 1000;
  const dayMs = 24 * 60 * 60 * 1000;
  return new Date((Math.floor((now.getTime() + offsetMs) / dayMs) + 1) * dayMs - offsetMs);
}

function likePattern(text: string): string {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`;
}

/** Digits with the country code in front, whatever format the number was stored in. */
function phoneDigits(column: Prisma.Sql): Prisma.Sql {
  return Prisma.sql`('91' || regexp_replace(regexp_replace(${column}, '[^0-9]', '', 'g'), '^(0091|91|0)(?=[0-9]{10}$)', ''))`;
}

function searchCondition(q: string): Prisma.Sql {
  const pattern = likePattern(q);
  const matches = [
    Prisma.sql`l.name ILIKE ${pattern}`,
    Prisma.sql`l.locality ILIKE ${pattern}`,
    Prisma.sql`l.address ILIKE ${pattern}`,
    Prisma.sql`l.email ILIKE ${pattern}`,
    Prisma.sql`l.phone ILIKE ${pattern}`,
    Prisma.sql`l.whatsapp ILIKE ${pattern}`,
    Prisma.sql`array_to_string(l.alt_phones, ' ') ILIKE ${pattern}`,
  ];
  const digits = q.replace(/\D/g, '');
  if (digits.length >= 3 && digits.length * 2 > q.replace(/\s/g, '').length) {
    const digitPattern = `%${digits.replace(/^0+/, '')}%`;
    matches.push(
      Prisma.sql`${phoneDigits(Prisma.sql`l.phone`)} LIKE ${digitPattern}`,
      Prisma.sql`${phoneDigits(Prisma.sql`l.whatsapp`)} LIKE ${digitPattern}`,
      Prisma.sql`EXISTS (SELECT 1 FROM unnest(l.alt_phones) AS alt(number) WHERE ${phoneDigits(Prisma.sql`alt.number`)} LIKE ${digitPattern})`,
    );
  }
  return Prisma.sql`(${Prisma.join(matches, ' OR ')})`;
}

const NOT_A_MAP_FIND = Prisma.sql`l.source NOT IN ('OSM', 'GOOGLE_PLACES')`;

function callbackDueCondition(now: Date): Prisma.Sql {
  return Prisma.sql`l.callback_at < ${endOfTodayInIndia(now)}`;
}

/** `WHERE` for the filters, leaving one out for the facet that shows its choices. */
function whereSql(
  filters: DealerFilterQuery,
  now: Date,
  ignore?: keyof DealerFilterQuery,
): Prisma.Sql {
  const active: DealerFilterQuery =
    ignore === undefined ? filters : { ...filters, [ignore]: undefined };
  const conditions: Prisma.Sql[] = [];

  if (active.includeMapFinds !== true && active.importId === undefined) {
    conditions.push(NOT_A_MAP_FIND);
  }
  if (active.q) {
    conditions.push(searchCondition(active.q));
  }
  if (active.district) {
    conditions.push(Prisma.sql`lower(l.district) = lower(${active.district})`);
  }
  if (active.locality) {
    conditions.push(Prisma.sql`lower(l.locality) = lower(${active.locality})`);
  }
  if (active.stage) {
    conditions.push(Prisma.sql`l.stage = ${active.stage}::"DealerLeadStage"`);
  }
  if (active.catalogStatus) {
    conditions.push(Prisma.sql`l.catalog_status = ${active.catalogStatus}::"DealerCatalogStatus"`);
  }
  if (active.assigneeId !== undefined) {
    conditions.push(
      active.assigneeId === 'none'
        ? Prisma.sql`l.assignee_id IS NULL`
        : Prisma.sql`l.assignee_id = ${active.assigneeId}::uuid`,
    );
  }
  if (active.importId !== undefined) {
    conditions.push(Prisma.sql`l.import_id = ${active.importId}::uuid`);
  }
  if (active.callbackDue === true) {
    conditions.push(callbackDueCondition(now));
  }
  return conditions.length > 0
    ? Prisma.sql`WHERE ${Prisma.join(conditions, ' AND ')}`
    : Prisma.empty;
}

const ORDER_BY = {
  name: Prisma.sql`lower(l.name) ASC, l.id ASC`,
  recent: Prisma.sql`l.updated_at DESC, l.id ASC`,
  callback: Prisma.sql`l.callback_at ASC NULLS LAST, l.id ASC`,
} as const;

// ----------------------------------------------------------------------------
// Writes shared by several actions
// ----------------------------------------------------------------------------

/** One import or new dealer at a time, so two people cannot add the same dealer at once. */
async function lockDealerList(tx: Tx): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('sellox.dealer_campaign'))`;
}

async function assertActiveMember(tx: Tx, memberId: string): Promise<string> {
  const member = await tx.dealerTeamMember.findFirst({
    where: { id: memberId, active: true },
    select: { name: true },
  });
  if (!member) {
    throw invalid('assigneeId', 'Choose someone who is on the team');
  }
  return member.name;
}

/** Writes only when nobody changed the dealer since `version`. */
async function updateAtVersion(
  tx: Tx,
  id: string,
  version: number,
  data: Prisma.DealerLeadUncheckedUpdateManyInput,
): Promise<void> {
  const { count } = await tx.dealerLead.updateMany({
    where: { id, version },
    data: { ...data, version: { increment: 1 } },
  });
  if (count === 0) {
    throw conflict(DEALER_CHANGED_MESSAGE);
  }
}

export class DealerService {
  private readonly prisma: PrismaClient;
  private readonly s3: S3Service;
  private readonly logger: DealerLogger | undefined;
  private readonly now: () => Date;

  constructor(deps: DealerServiceDeps) {
    this.prisma = deps.prisma;
    this.s3 = deps.s3;
    this.logger = deps.logger;
    this.now = deps.now ?? (() => new Date());
  }

  // --------------------------------------------------------------------------
  // Reading
  // --------------------------------------------------------------------------

  public async list(
    query: z.output<typeof ListDealersQuerySchema>,
    offset: number,
  ): Promise<{ dealers: DealerDto[]; total: number; hasMore: boolean }> {
    const { sort, limit, cursor: _cursor, ...filters } = query;
    const where = whereSql(filters, this.now());
    const [ids, [count]] = await Promise.all([
      this.prisma.$queryRaw<Array<{ id: string }>>`
        SELECT l.id FROM dealer_leads l ${where}
        ORDER BY ${ORDER_BY[sort]} LIMIT ${limit + 1} OFFSET ${offset}`,
      this.prisma.$queryRaw<Array<{ total: number }>>`
        SELECT count(*)::int AS total FROM dealer_leads l ${where}`,
    ]);
    const page = ids.slice(0, limit).map((row) => row.id);
    const rows = await this.prisma.dealerLead.findMany({
      where: { id: { in: page } },
      include: DEALER_INCLUDE,
    });
    const byId = new Map(rows.map((row) => [row.id, row]));
    return {
      dealers: page.flatMap((id) => {
        const row = byId.get(id);
        return row ? [toDealerDto(row)] : [];
      }),
      total: count?.total ?? 0,
      hasMore: ids.length > limit,
    };
  }

  public async facets(filters: DealerFilterQuery): Promise<DealerFacetsDto> {
    const now = this.now();
    type Facet = { value: string; count: number };
    const [stages, catalogStatuses, districts, localities, [due], mapFinds] = await Promise.all([
      this.prisma.$queryRaw<Facet[]>`
        SELECT l.stage::text AS value, count(*)::int AS count
        FROM dealer_leads l ${whereSql(filters, now, 'stage')} GROUP BY l.stage`,
      this.prisma.$queryRaw<Facet[]>`
        SELECT l.catalog_status::text AS value, count(*)::int AS count
        FROM dealer_leads l ${whereSql(filters, now, 'catalogStatus')} GROUP BY l.catalog_status`,
      // Grouped like the filter compares: "thrissur" and "Thrissur" are one choice.
      // A place lies in one district, so it is ignored too: the other districts stay on offer.
      this.prisma.$queryRaw<Facet[]>`
        SELECT mode() WITHIN GROUP (ORDER BY l.district) AS value, count(*)::int AS count
        FROM dealer_leads l ${whereSql({ ...filters, locality: undefined }, now, 'district')}
        GROUP BY lower(l.district) ORDER BY count DESC, value ASC`,
      this.prisma.$queryRaw<Array<{ value: string | null; count: number }>>`
        SELECT mode() WITHIN GROUP (ORDER BY l.locality) AS value, count(*)::int AS count
        FROM dealer_leads l ${whereSql(filters, now, 'locality')}
        GROUP BY lower(l.locality) ORDER BY count DESC, value ASC`,
      this.prisma.$queryRaw<Array<{ count: number }>>`
        SELECT (count(*) FILTER (WHERE ${callbackDueCondition(now)}))::int AS count
        FROM dealer_leads l ${whereSql(filters, now, 'callbackDue')}`,
      this.prisma.dealerLead.count({ where: { source: { in: [...MAP_SOURCES] } } }),
    ]);
    const countOf = (facets: readonly Facet[], value: string): number =>
      facets.find((facet) => facet.value === value)?.count ?? 0;
    return {
      stages: Object.fromEntries(
        DealerStageSchema.options.map((stage) => [stage, countOf(stages, stage)]),
      ),
      catalogStatuses: Object.fromEntries(
        DealerCatalogStatusSchema.options.map((status) => [
          status,
          countOf(catalogStatuses, status),
        ]),
      ),
      districts,
      localities: localities.flatMap(({ value, count }) => (value ? [{ value, count }] : [])),
      callbackDue: due?.count ?? 0,
      mapFinds,
    };
  }

  public async getDetail(id: string): Promise<DealerDetailDto> {
    const row = await this.prisma.dealerLead.findUnique({
      where: { id },
      include: {
        ...DEALER_INCLUDE,
        activities: {
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          take: MAX_ACTIVITIES_IN_DETAIL,
        },
        files: { where: VISIBLE_FILE, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] },
      },
    });
    if (!row) {
      throw notFound('Dealer');
    }
    return {
      ...toDealerDto(row),
      sheetData: row.sheetData === null ? null : readSheetData(row.sheetData),
      activities: row.activities.map((activity) => ({
        id: activity.id,
        kind: DealerActivityKindSchema.parse(activity.kind),
        fromStage: activity.fromStage,
        toStage: activity.toStage,
        note: activity.note,
        actorName: activity.actorName,
        createdAt: activity.createdAt.toISOString(),
      })),
      files: row.files.map((file) => ({
        id: file.id,
        isCatalog: file.isCatalog,
        name: file.name,
        linkUrl: file.linkUrl,
        contentType: file.contentType,
        sizeBytes: file.sizeBytes,
        addedByName: file.addedByName,
        createdAt: file.createdAt.toISOString(),
      })),
    };
  }

  // --------------------------------------------------------------------------
  // Dealers
  // --------------------------------------------------------------------------

  public async create(actor: DealerActor, body: CreateDealerBody): Promise<DealerDetailDto> {
    const id = crypto.randomUUID();
    await this.prisma.$transaction(async (tx) => {
      await lockDealerList(tx);
      if (body.phone) {
        await this.assertPhoneIsNew(tx, body.phone);
      }
      if (body.assigneeId) {
        await assertActiveMember(tx, body.assigneeId);
      }
      await tx.dealerLead.create({
        data: {
          ...body,
          altPhones: otherPhones(body.phone ?? null, body.altPhones ?? []),
          id,
          source: 'MANUAL',
          externalRef: `manual:${crypto.randomUUID()}`,
        },
      });
      await this.addActivity(tx, actor, id, { kind: 'CREATED' });
    }, DEALER_LIST_TX);
    return this.getDetail(id);
  }

  public async update(
    actor: DealerActor,
    id: string,
    body: UpdateDealerBody,
  ): Promise<DealerDetailDto> {
    const { version, assigneeId, ...fields } = body;
    const lead = await this.findLeadAtVersion(id, version);

    const phone = fields.phone === undefined ? lead.phone : fields.phone;
    const altPhones = otherPhones(phone, fields.altPhones ?? lead.altPhones);
    const wanted: Partial<Pick<DealerLead, EditableField>> = {
      ...fields,
      // Left alone unless a phone number is part of the edit.
      ...(fields.phone !== undefined || fields.altPhones !== undefined ? { altPhones } : {}),
    };
    const changed = (Object.keys(FIELD_LABELS) as EditableField[]).filter(
      (field) =>
        wanted[field] !== undefined && JSON.stringify(wanted[field]) !== JSON.stringify(lead[field]),
    );
    const reassigned = assigneeId !== undefined && assigneeId !== lead.assigneeId;

    if (changed.length > 0 || reassigned) {
      await this.prisma.$transaction(async (tx) => {
        const assigneeName =
          reassigned && assigneeId !== null ? await assertActiveMember(tx, assigneeId) : null;
        await updateAtVersion(tx, id, version, {
          ...wanted,
          ...(reassigned ? { assigneeId } : {}),
        });
        if (changed.length > 0) {
          const labels = changed.map((field) => FIELD_LABELS[field]);
          await this.addActivity(tx, actor, id, {
            kind: 'EDITED',
            note: `Changed ${labels.join(', ')}`,
          });
        }
        if (reassigned) {
          await this.addActivity(tx, actor, id, {
            kind: 'ASSIGNED',
            note: assigneeName === null ? 'Unassigned' : `Assigned to ${assigneeName}`,
          });
        }
      });
    }
    return this.getDetail(id);
  }

  public async logContact(
    actor: DealerActor,
    id: string,
    body: LogDealerContactBody,
  ): Promise<DealerDetailDto> {
    const lead = await this.findLeadAtVersion(id, body.version);
    const stage = body.stage ?? lead.stage;
    const given = body.callbackAt === undefined ? undefined : toDate(body.callbackAt);
    const keepsCallback =
      stage === 'CALLBACK_WAITING' || (body.kind === 'NOTE' && body.stage === undefined);
    const callbackAt = given !== undefined ? given : keepsCallback ? lead.callbackAt : null;
    // A change of only the catalog status would otherwise be an empty line in the history.
    const catalogNote =
      body.catalogStatus !== undefined && body.catalogStatus !== lead.catalogStatus
        ? CATALOG_STATUS_NOTES[body.catalogStatus]
        : null;

    await this.prisma.$transaction(async (tx) => {
      await updateAtVersion(tx, id, body.version, {
        stage,
        callbackAt,
        ...(body.catalogStatus !== undefined ? { catalogStatus: body.catalogStatus } : {}),
        ...(body.kind !== 'NOTE' ? { lastContactedAt: this.now() } : {}),
      });
      await this.addActivity(tx, actor, id, {
        kind: body.kind,
        note: body.note ?? catalogNote,
        ...(stage !== lead.stage ? { fromStage: lead.stage, toStage: stage } : {}),
      });
    });
    return this.getDetail(id);
  }

  public async assign(actor: DealerActor, body: AssignDealersBody): Promise<{ updated: number }> {
    const { assigneeId } = body;
    return this.prisma.$transaction(async (tx) => {
      const note =
        assigneeId === null
          ? 'Unassigned'
          : `Assigned to ${await assertActiveMember(tx, assigneeId)}`;
      // One statement, so a dealer that is changed at the same moment is neither lost nor
      // written to the history twice.
      const changed = await tx.$queryRaw<Array<{ id: string }>>`
        UPDATE dealer_leads
        SET assignee_id = ${assigneeId}::uuid, version = version + 1, updated_at = ${this.now()}
        WHERE id = ANY(${body.dealerIds}::uuid[])
          AND assignee_id IS DISTINCT FROM ${assigneeId}::uuid
        RETURNING id`;
      await this.addActivities(
        tx,
        actor,
        changed.map(({ id }) => ({ leadId: id, kind: 'ASSIGNED', note })),
      );
      return { updated: changed.length };
    });
  }

  // --------------------------------------------------------------------------
  // Files and links
  // --------------------------------------------------------------------------

  public async createFile(
    actor: DealerActor,
    dealerId: string,
    body: CreateDealerFileBody,
  ): Promise<DealerFileUploadDto> {
    await this.findLead(dealerId);
    const fileId = crypto.randomUUID();
    const storageKey = `dealer-files/${dealerId}/${fileId}`;
    const { uploadUrl, headers } = await this.s3.createPresignedFilePutUrl({
      key: storageKey,
      contentType: body.contentType,
      contentLength: body.sizeBytes,
      expiresInSec: UPLOAD_URL_TTL_SEC,
    });
    await this.prisma.dealerLeadFile.create({
      data: {
        id: fileId,
        leadId: dealerId,
        ...body,
        storageKey,
        addedById: actor.userId,
        addedByName: actor.name,
      },
    });
    return { fileId, uploadUrl, headers: { ...headers } };
  }

  public async completeFile(
    actor: DealerActor,
    dealerId: string,
    fileId: string,
  ): Promise<DealerDetailDto> {
    const file = await this.findFile(dealerId, fileId);
    if (file.readyAt === null && file.storageKey !== null) {
      const stored = await this.s3.headObject(file.storageKey);
      if (!stored.exists) {
        throw conflict('The file has not arrived. Upload it again.');
      }
      // The declared size was checked against the limit, so this also catches files over it.
      if (stored.contentLength !== file.sizeBytes) {
        await this.prisma.dealerLeadFile.deleteMany({ where: { id: fileId, readyAt: null } });
        await this.deleteObject(file.storageKey, fileId);
        throw invalid('sizeBytes', 'The uploaded file has a different size. Upload it again.');
      }
      await this.prisma.$transaction(async (tx) => {
        const { count } = await tx.dealerLeadFile.updateMany({
          where: { id: fileId, readyAt: null },
          data: { readyAt: this.now() },
        });
        if (count > 0) {
          await this.recordFileAdded(tx, actor, file);
        }
      });
    }
    return this.getDetail(dealerId);
  }

  public async addLink(
    actor: DealerActor,
    dealerId: string,
    body: AddDealerLinkBody,
  ): Promise<DealerDetailDto> {
    await this.findLead(dealerId);
    await this.prisma.$transaction(async (tx) => {
      const file = await tx.dealerLeadFile.create({
        data: {
          leadId: dealerId,
          ...body,
          addedById: actor.userId,
          addedByName: actor.name,
          readyAt: this.now(),
        },
      });
      await this.recordFileAdded(tx, actor, file);
    });
    return this.getDetail(dealerId);
  }

  public async getFileUrl(dealerId: string, fileId: string): Promise<DealerFileUrlDto> {
    const file = await this.findFile(dealerId, fileId);
    if (file.linkUrl !== null) {
      return { url: file.linkUrl };
    }
    if (file.readyAt === null || file.storageKey === null) {
      throw notFound('File');
    }
    const contentType = file.contentType ?? 'application/octet-stream';
    const url = await this.s3.createPresignedGetUrl({
      key: file.storageKey,
      fileName: file.name,
      contentType,
      inline: INLINE_CONTENT_TYPES.has(contentType),
      expiresInSec: DOWNLOAD_URL_TTL_SEC,
    });
    return { url };
  }

  public async removeFile(
    actor: DealerActor,
    dealerId: string,
    fileId: string,
  ): Promise<DealerDetailDto> {
    const file = await this.findFile(dealerId, fileId);
    await this.prisma.$transaction(async (tx) => {
      const { count } = await tx.dealerLeadFile.deleteMany({ where: { id: fileId } });
      if (count === 0) {
        throw notFound('File');
      }
      await tx.dealerLead.update({
        where: { id: dealerId },
        data: { version: { increment: 1 } },
      });
      await this.addActivity(tx, actor, dealerId, { kind: 'FILE_REMOVED', note: file.name });
    });
    if (file.storageKey !== null) {
      await this.deleteObject(file.storageKey, fileId);
    }
    return this.getDetail(dealerId);
  }

  // --------------------------------------------------------------------------
  // Sheet import
  // --------------------------------------------------------------------------

  public async previewImport(body: ImportDealersBody): Promise<DealerImportPreviewDto> {
    return planImport(body.rows, await this.loadExisting(this.prisma)).preview;
  }

  public async runImport(actor: DealerActor, body: ImportDealersBody): Promise<DealerImportDto> {
    const importId = crypto.randomUUID();
    const saved = await this.prisma.$transaction(async (tx) => {
      await lockDealerList(tx);
      const { creates, updates } = planImport(body.rows, await this.loadExisting(tx));
      const row = await tx.dealerLeadImport.create({
        data: {
          id: importId,
          fileName: body.fileName,
          createdById: actor.userId,
          createdByName: actor.name,
          createdCount: creates.length,
          updatedCount: updates.length,
          skippedCount: body.rows.length - creates.length - updates.length,
          createdAt: this.now(),
        },
      });
      const createdIds = await this.insertFromSheet(tx, importId, creates);
      await this.fillFromSheet(tx, updates);

      const from = `From ${body.fileName}`;
      await this.addActivities(tx, actor, [
        ...createdIds.map((leadId) => ({ leadId, kind: 'IMPORTED' as const, note: from })),
        ...updates.map(({ existing, filled }) => ({
          leadId: existing.id,
          kind: 'IMPORTED' as const,
          note: filled.length > 0 ? `${from}: added ${filled.join(', ')}` : from,
        })),
      ]);
      return row;
    }, DEALER_LIST_TX);
    return toImportDto(saved);
  }

  public async listImports(): Promise<DealerImportDto[]> {
    const rows = await this.prisma.dealerLeadImport.findMany({
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: MAX_IMPORTS_LISTED,
    });
    return rows.map(toImportDto);
  }

  public async undoImport(id: string): Promise<UndoDealerImportResultDto> {
    return this.prisma.$transaction(async (tx) => {
      await lockDealerList(tx);
      const existing = await tx.dealerLeadImport.findUnique({ where: { id } });
      if (!existing) {
        throw notFound('Import');
      }
      if (existing.undoneAt !== null) {
        throw conflict('This import has already been undone');
      }
      // `version` is checked on the row itself, so a call logged at this moment saves the dealer.
      const removed = await tx.$executeRaw`
        DELETE FROM dealer_leads l
        WHERE l.import_id = ${id}::uuid
          AND l.version = 1
          AND NOT EXISTS (
            SELECT 1 FROM dealer_lead_activities a WHERE a.lead_id = l.id AND a.kind <> 'IMPORTED')
          AND NOT EXISTS (SELECT 1 FROM dealer_lead_files f WHERE f.lead_id = l.id)`;
      const kept = await tx.dealerLead.count({ where: { importId: id } });
      const undone = await tx.dealerLeadImport.update({
        where: { id },
        data: { undoneAt: this.now() },
      });
      return { import: toImportDto(undone), removed, kept };
    }, DEALER_LIST_TX);
  }

  // --------------------------------------------------------------------------
  // Team
  // --------------------------------------------------------------------------

  public async listTeam(showPhones: boolean): Promise<DealerTeamMemberDto[]> {
    const members = await this.prisma.dealerTeamMember.findMany({
      orderBy: [{ active: 'desc' }, { name: 'asc' }, { id: 'asc' }],
    });
    return members.map((member) => toMemberDto(member, showPhones));
  }

  public async addTeamMember(body: CreateDealerTeamMemberBody): Promise<DealerTeamMemberDto> {
    const { name, phone: phoneE164 } = body;
    const existing = await this.prisma.dealerTeamMember.findUnique({ where: { phoneE164 } });
    if (existing?.active) {
      throw conflict(`${existing.name} already has this phone number`);
    }
    const member = existing
      ? await this.prisma.dealerTeamMember.update({
          where: { phoneE164 },
          data: { name, active: true },
        })
      : await this.prisma.dealerTeamMember.create({ data: { name, phoneE164 } });
    return toMemberDto(member, true);
  }

  public async updateTeamMember(
    id: string,
    body: UpdateDealerTeamMemberBody,
  ): Promise<DealerTeamMemberDto> {
    const { count } = await this.prisma.dealerTeamMember.updateMany({ where: { id }, data: body });
    if (count === 0) {
      throw notFound('Team member');
    }
    return toMemberDto(
      await this.prisma.dealerTeamMember.findUniqueOrThrow({ where: { id } }),
      true,
    );
  }

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------

  private async findLead(id: string): Promise<DealerLead> {
    const lead = await this.prisma.dealerLead.findUnique({ where: { id } });
    if (!lead) {
      throw notFound('Dealer');
    }
    return lead;
  }

  private async findLeadAtVersion(id: string, version: number): Promise<DealerLead> {
    const lead = await this.findLead(id);
    if (lead.version !== version) {
      throw conflict(DEALER_CHANGED_MESSAGE);
    }
    return lead;
  }

  private async findFile(dealerId: string, fileId: string): Promise<DealerLeadFile> {
    const file = await this.prisma.dealerLeadFile.findFirst({
      where: { id: fileId, leadId: dealerId },
    });
    if (!file) {
      throw notFound('File');
    }
    return file;
  }

  private async assertPhoneIsNew(tx: Tx, phone: string): Promise<void> {
    const key = phoneKey(phone);
    const candidates = await tx.$queryRaw<Array<{ name: string; district: string; phone: string }>>`
      SELECT name, district, phone FROM dealer_leads
      WHERE regexp_replace(phone, '[^0-9]', '', 'g') LIKE ${`%${key}%`}`;
    const same = candidates.find((candidate) => phoneKey(candidate.phone) === key);
    if (same) {
      throw conflict(`${same.name} (${same.district}) already has this phone number`);
    }
  }

  private async addActivity(
    tx: Tx,
    actor: DealerActor,
    leadId: string,
    activity: ActivityInput,
  ): Promise<void> {
    await this.addActivities(tx, actor, [{ leadId, ...activity }]);
  }

  private async addActivities(
    tx: Tx,
    actor: DealerActor,
    activities: readonly (ActivityInput & { readonly leadId: string })[],
  ): Promise<void> {
    for (let start = 0; start < activities.length; start += INSERT_CHUNK) {
      await tx.dealerLeadActivity.createMany({
        data: activities.slice(start, start + INSERT_CHUNK).map((activity) => ({
          ...activity,
          actorId: actor.userId,
          actorName: actor.name,
          createdAt: this.now(),
        })),
      });
    }
  }

  private async recordFileAdded(tx: Tx, actor: DealerActor, file: DealerLeadFile): Promise<void> {
    await tx.dealerLead.update({
      where: { id: file.leadId },
      data: {
        version: { increment: 1 },
        ...(file.isCatalog ? { catalogStatus: 'RECEIVED' } : {}),
      },
    });
    await this.addActivity(tx, actor, file.leadId, {
      kind: 'FILE_ADDED',
      note: file.isCatalog ? `Catalog: ${file.name}` : file.name,
    });
  }

  /** A leftover object costs a little storage, so it never fails the request. */
  private async deleteObject(key: string, fileId: string): Promise<void> {
    try {
      await this.s3.deleteObject(key);
    } catch (err) {
      this.logger?.warn({ err, fileId }, 'dealer_file_object_delete_failed');
    }
  }

  /** Every dealer, those people work with first, so that they win over a map find. */
  private async loadExisting(db: Tx): Promise<ExistingDealer[]> {
    const rows = await db.dealerLead.findMany({
      select: {
        id: true,
        name: true,
        district: true,
        locality: true,
        address: true,
        phone: true,
        altPhones: true,
        whatsapp: true,
        email: true,
        websiteUrl: true,
        notes: true,
        sheetData: true,
        source: true,
        version: true,
      },
      orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    });
    const dealers = rows.map((row) => ({ ...row, sheetData: readSheetData(row.sheetData) }));
    const isMapFind = (dealer: ExistingDealer): boolean => MAP_SOURCES.includes(dealer.source);
    return [
      ...dealers.filter((dealer) => !isMapFind(dealer)),
      ...dealers.filter((dealer) => isMapFind(dealer)),
    ];
  }

  private async insertFromSheet(
    tx: Tx,
    importId: string,
    dealers: readonly SheetDealer[],
  ): Promise<string[]> {
    const createdAt = this.now();
    const data = dealers.map(({ sheetData, altPhones, ...dealer }) => ({
      ...dealer,
      id: crypto.randomUUID(),
      altPhones: [...altPhones],
      ...(Object.keys(sheetData).length > 0 ? { sheetData } : {}),
      source: 'SHEET' as const,
      externalRef: `sheet:${crypto.randomUUID()}`,
      importId,
      createdAt,
    }));
    for (let start = 0; start < data.length; start += INSERT_CHUNK) {
      await tx.dealerLead.createMany({ data: data.slice(start, start + INSERT_CHUNK) });
    }
    return data.map(({ id }) => id);
  }

  /** One statement for all rows. Stops when a dealer was edited after it was read. */
  private async fillFromSheet(tx: Tx, updates: readonly PlannedUpdate[]): Promise<void> {
    if (updates.length === 0) {
      return;
    }
    const rows = updates.map(({ existing, merged }) => ({
      id: existing.id,
      version: existing.version,
      source: MAP_SOURCES.includes(existing.source) ? 'SHEET' : existing.source,
      phone: merged.phone,
      alt_phones: merged.altPhones,
      whatsapp: merged.whatsapp,
      email: merged.email,
      website_url: merged.websiteUrl,
      address: merged.address,
      locality: merged.locality,
      notes: merged.notes,
      sheet_data: Object.keys(merged.sheetData).length > 0 ? merged.sheetData : null,
    }));
    const count = await tx.$executeRaw`
      UPDATE dealer_leads l
      SET source = u.source::"DealerLeadSource",
          phone = u.phone,
          alt_phones = u.alt_phones,
          whatsapp = u.whatsapp,
          email = u.email,
          website_url = u.website_url,
          address = u.address,
          locality = u.locality,
          notes = u.notes,
          sheet_data = u.sheet_data,
          version = l.version + 1,
          updated_at = ${this.now()}
      FROM jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) AS u(
        id uuid, version int, source text, phone text, alt_phones text[], whatsapp text,
        email text, website_url text, address text, locality text, notes text, sheet_data jsonb)
      WHERE l.id = u.id AND l.version = u.version`;
    if (count !== updates.length) {
      throw conflict('Someone changed a dealer from this sheet just now. Import the sheet again.');
    }
  }
}

function toDate(value: string | null): Date | null {
  return value === null ? null : new Date(value);
}
