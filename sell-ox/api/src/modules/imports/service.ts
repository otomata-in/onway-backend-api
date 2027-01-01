import crypto from 'node:crypto';
import {
  type CategorySchemaDto,
  type CreateListingImportBody,
  type DecideListingImportBody,
  type ItemCondition,
  type ListingImportActionResultDto,
  type ListingImportBatchDto,
  type ListingImportDetailDto,
  type ListingImportIssue,
  ListingImportIssueSchema,
  type ListingImportItemDto,
  type ListingImportItemStatus,
  ListingImportItemStatusSchema,
  type ListingImportOperation,
  type ListingImportPhotoBody,
  type ListingImportPhotoCompleteDto,
  type ListingImportPhotoUploadDto,
  type ListingImportRow,
  ListingImportRowSchema,
  type ListingStatus,
  type ListingType,
  type UndoListingImportBody,
  type UpdateListingImportItemBody,
} from '@sellox/contracts';
import {
  type ListingImportBatch,
  type ListingImportEvent,
  type ListingImportItem,
  Prisma,
  type PrismaClient,
} from '@sellox/db';
import {
  DomainError,
  ListingService,
  type MachineContext,
  createPrismaListingRepository,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { maskPhoneE164 } from '../auth/otpProvider.js';
import { ListingsApiService } from '../listings/service.js';
import type { MediaService } from '../media/service.js';
import { findPhoneNumbers, parseImportContent } from './parse.js';
import { type ImportValidationContext, validateImportRow } from './validate.js';

type Tx = Prisma.TransactionClient;

const NOT_APPLIED: readonly ListingImportItemStatus[] = ['NEEDS_FIX', 'READY', 'APPROVED'];
const EDITABLE: readonly ListingImportItemStatus[] = [...NOT_APPLIED, 'REJECTED'];
const IN_DATABASE: readonly ListingImportItemStatus[] = ['APPLIED', 'PUBLISHED'];
const UPDATABLE_LISTING: readonly ListingStatus[] = ['DRAFT', 'ACTIVE', 'PAUSED'];

/** Same reach as the seller app uses when it names the place of a pin. */
const NEAREST_LOCALITY_MAX_M = 40_000;
const ROW_TX_TIMEOUT_MS = 15_000;
const MAX_EVENTS_IN_DETAIL = 100;
/** Added by the listing service on every save, so never a seller's own edit. */
const SERVER_COMPUTED_ATTRIBUTE = 'area_sqft_normalized';

const ROW_CHANGED_MESSAGE = 'Someone else changed this row. Refresh and try again.';
const UNEXPECTED_FAILURE_MESSAGE = 'Something went wrong with this row. Try again.';

interface ImportLogger {
  warn: (obj: unknown, msg?: string) => void;
}

export interface ListingImportServiceDeps {
  readonly prisma: PrismaClient;
  readonly mediaService: MediaService;
  readonly fuzzSecret: string;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'> | null;
  readonly queues?: QueueRegistry | null;
  readonly logger?: ImportLogger;
  readonly now?: () => Date;
}

/** Parse problems keep a marker, because re-running the checks cannot find them again. */
interface StoredIssue extends ListingImportIssue {
  readonly fromParser?: true;
}

interface Place {
  readonly localityId: string | null;
  readonly localityName: string;
  readonly district: string;
}

interface CheckInput {
  readonly id: string;
  readonly row: ListingImportRow;
  readonly sellerId: string | null;
  readonly sellerPhone: string | null;
  readonly parseIssues: readonly StoredIssue[];
}

interface CheckResult {
  readonly status: 'READY' | 'NEEDS_FIX';
  readonly issues: readonly StoredIssue[];
  readonly operation: ListingImportOperation;
  /** UPDATE only: the live listing this row changes. */
  readonly listingId: string | null;
  readonly sellerId: string | null;
  readonly sellerPhone: string | null;
  readonly location: { readonly lat: number; readonly lng: number } | null;
  readonly place: Place | null;
}

interface ListingValues {
  readonly title: string;
  readonly description: string;
  readonly priceInr: number;
  readonly negotiable: boolean;
  readonly condition: ItemCondition | null;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly listingType: ListingType;
  readonly categoryKey: string;
  /** Version the listing had with these values; orders updates from different batches. */
  readonly version: number;
}

interface LocalityRow {
  readonly id: string;
  readonly slug: string;
  readonly name_en: string;
  readonly name_ml: string;
  readonly aliases: string[];
  readonly district: string;
  readonly lat: number;
  readonly lng: number;
}

interface RowActionInput {
  readonly batchId: string;
  readonly actorId: string;
  readonly action: string;
  readonly itemIds: readonly string[] | undefined;
  readonly isEligible: (item: ListingImportItem) => boolean;
  readonly ineligibleReason: (item: ListingImportItem) => string;
  readonly eventDetails?: Readonly<Record<string, unknown>>;
  /** Apply, publish and undo keep the reason on the row; the other actions only report it. */
  readonly keepError: boolean;
  readonly handle: (item: ListingImportItem) => Promise<void>;
  readonly afterAll?: (succeeded: readonly ListingImportItem[]) => Promise<void>;
}

function conflict(message: string): ApiHttpError {
  return new ApiHttpError('CONFLICT', message);
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function unique(values: readonly (string | null)[]): string[] {
  return [...new Set(values.filter((value): value is string => value !== null))];
}

function readRow(item: Pick<ListingImportItem, 'row'>): ListingImportRow {
  return ListingImportRowSchema.parse(item.row);
}

function readIssues(raw: unknown): StoredIssue[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.flatMap((entry) => {
    const parsed = ListingImportIssueSchema.safeParse(entry);
    if (!parsed.success) {
      return [];
    }
    return [asRecord(entry).fromParser === true ? { ...parsed.data, fromParser: true } : parsed.data];
  });
}

function readParseIssues(item: Pick<ListingImportItem, 'issues'>): StoredIssue[] {
  return readIssues(item.issues).filter((issue) => issue.fromParser === true);
}

function touchesField(issueField: string, editedField: string): boolean {
  return issueField === editedField || issueField.startsWith(`${editedField}.`);
}

function toCheckInput(item: ListingImportItem): CheckInput {
  return {
    id: item.id,
    row: readRow(item),
    sellerId: item.sellerId,
    sellerPhone: item.sellerPhone,
    parseIssues: readParseIssues(item),
  };
}

function checkResultData(result: CheckResult) {
  return {
    status: result.status,
    issues: toJson(result.issues),
    operation: result.operation,
    listingId: result.listingId,
    sellerId: result.sellerId,
    sellerPhone: result.sellerPhone,
    lastError: null,
  };
}

function errorSummary(issues: readonly StoredIssue[]): string {
  return issues
    .filter((issue) => issue.severity === 'ERROR')
    .slice(0, 3)
    .map((issue) => issue.message)
    .join(' ');
}

/** Free text from staff goes into the log, so a phone number typed there is dropped. */
function withoutPhoneNumbers(text: string): string {
  return findPhoneNumbers(text).reduceRight(
    (rest, { start, end }) => `${rest.slice(0, start)}[number]${rest.slice(end)}`,
    text,
  );
}

function sellerContext(sellerId: string, now: Date): MachineContext {
  return {
    now,
    actorId: sellerId,
    actorRole: 'USER',
    actor: { kind: 'USER', userId: sellerId, role: 'USER' },
  };
}

function canonicalJson(value: unknown): string {
  return JSON.stringify(value, (_key, nested: unknown) =>
    typeof nested === 'object' && nested !== null && !Array.isArray(nested)
      ? Object.fromEntries(Object.entries(nested).sort(([a], [b]) => (a < b ? -1 : 1)))
      : nested,
  );
}

function withoutComputed(attributes: Readonly<Record<string, unknown>>): Record<string, unknown> {
  const { [SERVER_COMPUTED_ATTRIBUTE]: _computed, ...own } = attributes;
  return own;
}

function sameValues(a: ListingValues, b: ListingValues): boolean {
  const comparable = ({ version: _version, ...values }: ListingValues): string =>
    canonicalJson({ ...values, attributes: withoutComputed(values.attributes) });
  return comparable(a) === comparable(b);
}

function readValues(raw: Prisma.JsonValue): ListingValues | null {
  return typeof raw === 'object' && raw !== null && !Array.isArray(raw)
    ? (raw as unknown as ListingValues)
    : null;
}

async function loadValues(tx: Tx, listingId: string): Promise<ListingValues> {
  const listing = await tx.listing.findUniqueOrThrow({
    where: { id: listingId },
    select: {
      title: true,
      description: true,
      priceInr: true,
      negotiable: true,
      condition: true,
      attributes: true,
      listingType: true,
      categoryKey: true,
      version: true,
    },
  });
  return { ...listing, attributes: asRecord(listing.attributes) };
}

/**
 * Locks the row and stops when it is not the version the caller looked at. Every status change
 * bumps `version`, so a second click or a parallel edit always ends here.
 */
async function lockItem(tx: Tx, item: ListingImportItem): Promise<void> {
  const rows = await tx.$queryRaw<Array<{ version: number }>>`
    SELECT version FROM public.listing_import_items WHERE id = ${item.id}::uuid FOR UPDATE`;
  if (rows[0]?.version !== item.version) {
    throw conflict(ROW_CHANGED_MESSAGE);
  }
}

async function lockListing(
  tx: Tx,
  listingId: string,
): Promise<{ status: ListingStatus; deleted_at: Date | null } | null> {
  const rows = await tx.$queryRaw<Array<{ status: ListingStatus; deleted_at: Date | null }>>`
    SELECT status, deleted_at FROM public.listings WHERE id = ${listingId}::uuid FOR UPDATE`;
  return rows[0] ?? null;
}

async function finishItem(
  tx: Tx,
  item: ListingImportItem,
  data: Prisma.ListingImportItemUpdateInput,
): Promise<void> {
  await tx.listingImportItem.update({
    where: { id: item.id },
    data: { ...data, lastError: null, version: { increment: 1 } },
  });
}

export class ListingImportService {
  private readonly prisma: PrismaClient;
  private readonly mediaService: MediaService;
  private readonly fuzzSecret: string;
  private readonly broadcaster: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  private readonly queues: QueueRegistry | null | undefined;
  private readonly logger: ImportLogger | undefined;
  private readonly now: () => Date;

  constructor(deps: ListingImportServiceDeps) {
    this.prisma = deps.prisma;
    this.mediaService = deps.mediaService;
    this.fuzzSecret = deps.fuzzSecret;
    this.broadcaster = deps.broadcaster;
    this.queues = deps.queues;
    this.logger = deps.logger;
    this.now = deps.now ?? (() => new Date());
  }

  // --------------------------------------------------------------------------
  // Intake and reading
  // --------------------------------------------------------------------------

  public async createBatch(
    actorId: string,
    body: CreateListingImportBody,
  ): Promise<ListingImportDetailDto> {
    const inputs = parseImportContent(body.format, body.content).map((parsed) => ({
      rowNumber: parsed.rowNumber,
      check: {
        id: crypto.randomUUID(),
        row: parsed.row,
        sellerId: null,
        // A phone the parser could not read must not silently become the batch seller.
        sellerPhone:
          parsed.sellerPhone ??
          (parsed.parseIssues.some((issue) => issue.field === 'sellerPhone')
            ? null
            : (body.sellerPhone ?? null)),
        parseIssues: parsed.parseIssues.map((issue) => ({ ...issue, fromParser: true as const })),
      } satisfies CheckInput,
    }));

    const batchId = crypto.randomUUID();
    const results = await this.checkRows(
      batchId,
      inputs.map((input) => input.check),
    );

    await this.prisma.$transaction([
      this.prisma.listingImportBatch.create({
        data: {
          id: batchId,
          name: body.name,
          origin: body.origin,
          permission: body.permission,
          permissionNote: body.permissionNote,
          staffMayPublish: body.staffMayPublish,
          createdById: actorId,
        },
      }),
      this.prisma.listingImportItem.createMany({
        data: inputs.map(({ rowNumber, check }) => ({
          id: check.id,
          batchId,
          rowNumber,
          externalRef: check.row.externalRef,
          row: toJson(check.row),
          ...checkResultData(this.resultFor(results, check.id)),
        })),
      }),
      this.prisma.listingImportEvent.create({
        data: {
          batchId,
          actorId,
          action: 'CREATED',
          details: { rowCount: inputs.length, permissionConfirmed: true },
        },
      }),
    ]);

    return this.getDetail(batchId);
  }

  public async listBatches(input: {
    readonly limit: number;
    readonly before: { readonly createdAt: Date; readonly id: string } | null;
  }): Promise<{ batches: ListingImportBatchDto[]; hasMore: boolean }> {
    const { limit, before } = input;
    const rows = await this.prisma.listingImportBatch.findMany({
      ...(before
        ? {
            where: {
              OR: [
                { createdAt: { lt: before.createdAt } },
                { createdAt: before.createdAt, id: { lt: before.id } },
              ],
            },
          }
        : {}),
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
    });
    const page = rows.slice(0, limit);
    const groups = await this.prisma.listingImportItem.groupBy({
      by: ['batchId', 'status'],
      where: { batchId: { in: page.map((batch) => batch.id) } },
      _count: { _all: true },
    });
    return {
      batches: page.map((batch) =>
        this.toBatchDto(
          batch,
          groups
            .filter((group) => group.batchId === batch.id)
            .map((group) => [group.status, group._count._all] as const),
        ),
      ),
      hasMore: rows.length > limit,
    };
  }

  public async getDetail(batchId: string): Promise<ListingImportDetailDto> {
    const batch = await this.prisma.listingImportBatch.findUnique({
      where: { id: batchId },
      include: {
        items: { orderBy: { rowNumber: 'asc' } },
        events: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: MAX_EVENTS_IN_DETAIL },
      },
    });
    if (!batch) {
      throw new ApiHttpError('NOT_FOUND', 'Import batch not found');
    }

    const listingIds = unique(batch.items.map((item) => item.listingId));
    const userIds = unique([
      ...batch.items.map((item) => item.sellerId),
      ...batch.events.map((event) => event.actorId),
    ]);
    const [users, listings, photos] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, displayName: true },
      }),
      this.prisma.listing.findMany({
        where: { id: { in: listingIds } },
        select: { id: true, publicCode: true, status: true },
      }),
      this.prisma.listingMedia.findMany({
        where: { listingId: { in: listingIds }, type: 'IMAGE' },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        select: { id: true, listingId: true, status: true, urlThumb: true },
      }),
    ]);
    const nameById = new Map(users.map((user) => [user.id, user.displayName]));
    const listingById = new Map(listings.map((listing) => [listing.id, listing]));

    const toItemDto = (item: ListingImportItem): ListingImportItemDto => {
      const sellerName = item.sellerId !== null ? nameById.get(item.sellerId) : undefined;
      return {
        id: item.id,
        rowNumber: item.rowNumber,
        version: item.version,
        status: item.status,
        operation: item.operation,
        row: readRow(item),
        seller:
          item.sellerId !== null && sellerName !== undefined
            ? { id: item.sellerId, displayName: sellerName }
            : null,
        sellerPhoneMasked: item.sellerPhone !== null ? maskPhoneE164(item.sellerPhone) : null,
        issues: readIssues(item.issues).map(({ fromParser: _fromParser, ...issue }) => issue),
        lastError: item.lastError,
        listing: (item.listingId !== null ? listingById.get(item.listingId) : undefined) ?? null,
        photos: photos
          .filter((photo) => photo.listingId === item.listingId)
          .map((photo) => ({ id: photo.id, status: photo.status, thumbUrl: photo.urlThumb })),
      };
    };
    const toEventDto = (event: ListingImportEvent) => ({
      id: event.id,
      action: event.action,
      actorName: nameById.get(event.actorId) ?? null,
      details: asRecord(event.details),
      createdAt: event.createdAt.toISOString(),
    });

    return {
      batch: this.toBatchDto(
        batch,
        batch.items.map((item) => [item.status, 1] as const),
      ),
      items: batch.items.map(toItemDto),
      events: batch.events.map(toEventDto),
    };
  }

  // --------------------------------------------------------------------------
  // Checks and review
  // --------------------------------------------------------------------------

  public async revalidate(
    actorId: string,
    batchId: string,
    itemIds?: readonly string[],
  ): Promise<ListingImportDetailDto> {
    const items = (await this.loadItems(batchId, itemIds)).filter((item) =>
      NOT_APPLIED.includes(item.status),
    );
    if (items.length > 0) {
      await this.recheck(batchId, items);
      await this.logEvent(this.prisma, batchId, actorId, 'REVALIDATED', {
        rowCount: items.length,
      });
    }
    return this.getDetail(batchId);
  }

  public async updateItem(
    actorId: string,
    batchId: string,
    itemId: string,
    body: UpdateListingImportItemBody,
  ): Promise<ListingImportDetailDto> {
    const item = await this.requireItem(batchId, itemId);
    if (!EDITABLE.includes(item.status)) {
      throw new ApiHttpError(
        'INVALID_STATE_TRANSITION',
        `A row that is ${item.status} cannot be edited`,
      );
    }

    const editedFields = [
      ...Object.keys(body.row),
      ...(body.sellerPhone !== undefined ? ['sellerPhone'] : []),
    ];
    const row = ListingImportRowSchema.parse({ ...readRow(item), ...body.row });
    const result = this.resultFor(
      await this.checkRows(batchId, [
        {
          id: item.id,
          row,
          sellerId: body.sellerPhone !== undefined ? null : item.sellerId,
          sellerPhone: body.sellerPhone ?? item.sellerPhone,
          parseIssues: readParseIssues(item).filter(
            (issue) => !editedFields.some((field) => touchesField(issue.field, field)),
          ),
        },
      ]),
      item.id,
    );

    await this.prisma.$transaction(async (tx) => {
      const saved = await tx.listingImportItem.updateMany({
        where: {
          id: item.id,
          batchId,
          version: body.expectedVersion,
          status: { in: [...EDITABLE] },
        },
        data: {
          ...checkResultData(result),
          row: toJson(row),
          version: { increment: 1 },
        },
      });
      if (saved.count === 0) {
        throw conflict(ROW_CHANGED_MESSAGE);
      }
      await this.logEvent(tx, batchId, actorId, 'EDITED', {
        itemId: item.id,
        rowNumber: item.rowNumber,
        fields: editedFields,
      });
    });
    return this.getDetail(batchId);
  }

  public decide(
    actorId: string,
    batchId: string,
    body: DecideListingImportBody,
  ): Promise<ListingImportActionResultDto> {
    const approve = body.decision === 'APPROVE';
    return this.runRowAction({
      batchId,
      actorId,
      action: approve ? 'APPROVED' : 'REJECTED',
      itemIds: body.itemIds,
      isEligible: (item) => (approve ? item.status === 'READY' : NOT_APPLIED.includes(item.status)),
      ineligibleReason: (item) =>
        approve
          ? `Only READY rows can be approved; this row is ${item.status}.`
          : `A row that is ${item.status} cannot be rejected.`,
      ...(body.note ? { eventDetails: { note: withoutPhoneNumbers(body.note) } } : {}),
      keepError: false,
      handle: async (item) => {
        await this.saveChecked(
          item,
          approve
            ? { ...checkResultData(await this.assertStillPasses(item)), status: 'APPROVED' }
            : { status: 'REJECTED', listingId: null, lastError: null },
        );
      },
      afterAll: async (succeeded) => {
        if (approve || succeeded.length === 0) {
          return;
        }
        // Rejecting one of two rows with the same reference clears the other one.
        const siblings = await this.prisma.listingImportItem.findMany({
          where: {
            batchId,
            status: 'NEEDS_FIX',
            externalRef: { in: unique(succeeded.map((item) => item.externalRef)) },
          },
        });
        await this.recheck(batchId, siblings);
      },
    });
  }

  // --------------------------------------------------------------------------
  // Writing listings
  // --------------------------------------------------------------------------

  public apply(
    actorId: string,
    batchId: string,
    itemIds?: readonly string[],
  ): Promise<ListingImportActionResultDto> {
    return this.runRowAction({
      batchId,
      actorId,
      action: 'APPLIED',
      itemIds,
      isEligible: (item) => item.status === 'APPROVED',
      ineligibleReason: (item) =>
        IN_DATABASE.includes(item.status)
          ? 'This row is already in the database.'
          : `Only APPROVED rows can be applied; this row is ${item.status}.`,
      keepError: true,
      handle: async (item) => {
        const checked = await this.assertStillPasses(item);
        if (checked.sellerId === null || checked.location === null) {
          throw conflict('This row has no seller or location.');
        }
        if (checked.operation === 'UPDATE' && checked.listingId !== null) {
          await this.applyUpdate(item, checked.sellerId, checked.listingId);
        } else {
          await this.applyCreate(item, checked.sellerId, checked.location, checked.place);
        }
      },
      afterAll: async (succeeded) => {
        if (succeeded.length > 0) {
          await this.setBatchStatus(batchId, 'OPEN');
        }
      },
    });
  }

  private async applyCreate(
    item: ListingImportItem,
    sellerId: string,
    location: { readonly lat: number; readonly lng: number },
    place: Place | null,
  ): Promise<void> {
    const row = readRow(item);
    const modeKey = row.categoryKey.split('.')[0] ?? 'all';
    const listingId = crypto.randomUUID();
    await this.changeListing(
      item,
      {
        after: (tx) => finishItem(tx, item, { status: 'APPLIED', operation: 'CREATE', listingId }),
      },
      (listings) =>
        listings.createDraft(
          {
            id: listingId,
            sellerId,
            modeKey,
            categoryKey: row.categoryKey,
            localityId: place?.localityId ?? null,
            localityName:
              place?.localityName ?? `India (${location.lat.toFixed(3)}, ${location.lng.toFixed(3)})`,
            district: place?.district ?? 'India',
            listingType: row.listingType,
            title: row.title,
            description: row.description,
            priceInr: row.listingType === 'GIVEAWAY' ? 0 : (row.priceInr ?? 0),
            negotiable: row.negotiable,
            condition: modeKey === 'real_estate' ? null : row.condition,
            attributes: row.attributes,
            exactLat: location.lat,
            exactLng: location.lng,
            locationPrecision: 'APPROXIMATE',
            fuzzSecret: this.fuzzSecret,
          },
          sellerContext(sellerId, this.now()),
        ),
    );
  }

  private async applyUpdate(
    item: ListingImportItem,
    sellerId: string,
    listingId: string,
  ): Promise<void> {
    const row = readRow(item);
    let before: ListingValues | null = null;
    await this.changeListing(
      item,
      {
        before: async (tx) => {
          const listing = await lockListing(tx, listingId);
          if (!listing || listing.deleted_at || !UPDATABLE_LISTING.includes(listing.status)) {
            throw conflict('The ad this row updates is no longer a draft, live or paused.');
          }
          before = await loadValues(tx, listingId);
        },
        after: async (tx) =>
          finishItem(tx, item, {
            status: 'APPLIED',
            operation: 'UPDATE',
            listingId,
            beforeSnapshot: toJson(before),
            afterSnapshot: toJson(await loadValues(tx, listingId)),
          }),
      },
      // The API service also tells watchers about a price drop on a live ad.
      (listings) =>
        this.listingsApi(listings).updateListing(sellerId, 'USER', listingId, {
          categoryKey: row.categoryKey,
          listingType: row.listingType,
          title: row.title,
          description: row.description,
          priceInr: row.listingType === 'GIVEAWAY' ? 0 : (row.priceInr ?? 0),
          negotiable: row.negotiable,
          condition: row.categoryKey.startsWith('real_estate.') ? null : row.condition,
          attributes: row.attributes,
        }),
    );
  }

  public async publish(
    actorId: string,
    batchId: string,
    itemIds?: readonly string[],
  ): Promise<ListingImportActionResultDto> {
    const batch = await this.requireBatch(batchId);
    if (!batch.staffMayPublish) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'The seller did not agree to staff publishing for this batch. They publish the drafts from their own account.',
      );
    }
    return this.runRowAction({
      batchId,
      actorId,
      action: 'PUBLISHED',
      itemIds,
      isEligible: (item) => item.status === 'APPLIED' && item.operation === 'CREATE',
      ineligibleReason: (item) =>
        item.operation === 'UPDATE'
          ? 'This row changed an existing ad, so there is nothing to publish.'
          : `Only APPLIED rows can be published; this row is ${item.status}.`,
      eventDetails: { photosConfirmed: true },
      keepError: true,
      handle: (item) => this.publishItem(item),
    });
  }

  private async publishItem(item: ListingImportItem): Promise<void> {
    const { sellerId, listingId } = this.requireWritten(item);
    const [listing, seller] = await Promise.all([
      this.prisma.listing.findUnique({
        where: { id: listingId },
        select: { status: true, deletedAt: true },
      }),
      this.prisma.user.findUnique({
        where: { id: sellerId },
        select: { status: true, deletedAt: true },
      }),
    ]);
    if (!listing || listing.deletedAt || listing.status === 'REMOVED') {
      throw conflict('This ad was removed.');
    }
    if (listing.status === 'REJECTED') {
      throw conflict('Moderation rejected this ad. The seller has to change it first.');
    }
    if (listing.status !== 'DRAFT') {
      // The seller published it from their own account.
      await this.prisma.$transaction(async (tx) => {
        await lockItem(tx, item);
        await finishItem(tx, item, { status: 'PUBLISHED' });
      });
      return;
    }
    if (!seller || seller.deletedAt || seller.status !== 'ACTIVE') {
      throw conflict('The seller account is not active.');
    }
    await this.changeListing(
      item,
      { after: (tx) => finishItem(tx, item, { status: 'PUBLISHED' }) },
      (listings) =>
        this.listingsApi(listings).publishListing(sellerId, 'USER', listingId, {
          acceptWarnings: true,
        }),
    );
  }

  // --------------------------------------------------------------------------
  // Undo and reopen
  // --------------------------------------------------------------------------

  public undo(
    actorId: string,
    batchId: string,
    body: UndoListingImportBody,
  ): Promise<ListingImportActionResultDto> {
    return this.runRowAction({
      batchId,
      actorId,
      action: 'UNDONE',
      itemIds: body.itemIds,
      isEligible: (item) => IN_DATABASE.includes(item.status),
      ineligibleReason: (item) =>
        item.status === 'UNDONE'
          ? 'This row is already undone.'
          : `This row is ${item.status}, so there is nothing to undo.`,
      eventDetails: {
        reason: withoutPhoneNumbers(body.reason),
        includeListingsWithChats: body.includeListingsWithChats,
      },
      keepError: true,
      handle: (item) => this.undoItem(item, body.includeListingsWithChats),
      afterAll: async (succeeded) => {
        if (succeeded.length === 0) {
          return;
        }
        const remaining = await this.prisma.listingImportItem.count({
          where: { batchId, status: { in: [...IN_DATABASE] } },
        });
        if (remaining === 0) {
          await this.setBatchStatus(batchId, 'UNDONE');
        }
      },
    });
  }

  private async undoItem(item: ListingImportItem, includeWithChats: boolean): Promise<void> {
    const { sellerId, listingId } = this.requireWritten(item);
    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      select: { status: true, deletedAt: true },
    });
    if (!listing || listing.deletedAt || listing.status === 'REMOVED') {
      await this.prisma.$transaction(async (tx) => {
        await lockItem(tx, item);
        await finishItem(tx, item, { status: 'UNDONE' });
      });
      return;
    }

    const written = readValues(item.afterSnapshot);
    const hooks = {
      before: async (tx: Tx): Promise<void> => {
        // Holding the listing row also keeps a new chat from starting until this is done.
        const locked = await lockListing(tx, listingId);
        if (locked?.status === 'SOLD') {
          throw conflict('This ad is sold, so it stays as it is.');
        }
        if (locked?.status === 'RESERVED') {
          throw conflict('This ad is reserved for a buyer, so it stays as it is.');
        }
        await this.assertNoNewerImport(tx, item, listingId, written?.version ?? 0);
        if (item.operation === 'CREATE') {
          const chats = await tx.conversation.count({ where: { listingId } });
          if (chats > 0 && !includeWithChats) {
            throw conflict('Buyers have started chats on this ad.');
          }
        } else if (!written || !sameValues(await loadValues(tx, listingId), written)) {
          throw conflict('The ad was changed after this import, so the old values were not restored.');
        }
      },
      after: (tx: Tx) => finishItem(tx, item, { status: 'UNDONE' }),
    };

    if (item.operation === 'CREATE') {
      await this.changeListing(item, hooks, (listings) =>
        listings.removeListing(listingId, sellerContext(sellerId, this.now())),
      );
      return;
    }

    const original = readValues(item.beforeSnapshot);
    if (!original || !written) {
      throw conflict('The earlier values of this ad were not stored.');
    }
    const { version: _version, attributes, ...values } = original;
    // An edit merges attributes, so the ones this import added are cleared by name.
    const added = Object.keys(written.attributes).filter((key) => !(key in attributes));
    await this.changeListing(item, hooks, (listings) =>
      listings.editListing(
        {
          listingId,
          ...values,
          attributes: {
            ...withoutComputed(attributes),
            ...Object.fromEntries(added.map((key) => [key, null])),
          },
        },
        sellerContext(sellerId, this.now()),
      ),
    );
  }

  private async assertNoNewerImport(
    tx: Tx,
    item: ListingImportItem,
    listingId: string,
    version: number,
  ): Promise<void> {
    const others = await tx.listingImportItem.findMany({
      where: {
        listingId,
        id: { not: item.id },
        operation: 'UPDATE',
        status: { in: [...IN_DATABASE] },
      },
      select: { afterSnapshot: true, batch: { select: { name: true } } },
    });
    const newer = others.find((other) => (readValues(other.afterSnapshot)?.version ?? 0) > version);
    if (newer) {
      throw conflict(`A later import ("${newer.batch.name}") changed this ad. Undo that one first.`);
    }
  }

  public reopen(
    actorId: string,
    batchId: string,
    itemIds?: readonly string[],
  ): Promise<ListingImportActionResultDto> {
    return this.runRowAction({
      batchId,
      actorId,
      action: 'REOPENED',
      itemIds,
      isEligible: (item) => item.status === 'UNDONE' || item.status === 'REJECTED',
      ineligibleReason: (item) =>
        `Only UNDONE or REJECTED rows can be reopened; this row is ${item.status}.`,
      keepError: false,
      handle: async (item) => {
        const result = this.resultFor(
          await this.checkRows(batchId, [toCheckInput(item)]),
          item.id,
        );
        await this.saveChecked(item, {
          ...checkResultData(result),
          beforeSnapshot: Prisma.DbNull,
          afterSnapshot: Prisma.DbNull,
        });
      },
      afterAll: async (succeeded) => {
        if (succeeded.length > 0) {
          await this.setBatchStatus(batchId, 'OPEN');
        }
      },
    });
  }

  // --------------------------------------------------------------------------
  // Photos
  // --------------------------------------------------------------------------

  public async createPhotoUpload(
    batchId: string,
    itemId: string,
    body: ListingImportPhotoBody,
  ): Promise<ListingImportPhotoUploadDto> {
    const { sellerId, listingId } = this.requireWritten(await this.requireItem(batchId, itemId));
    const upload = await this.mediaService.createUploadUrl(sellerId, {
      purpose: 'LISTING',
      listingId,
      type: 'IMAGE',
      mimeType: body.mimeType,
      sizeBytes: body.sizeBytes,
    });
    return {
      mediaId: upload.mediaId,
      uploadUrl: upload.uploadUrl,
      requiredHeaders: upload.requiredHeaders,
    };
  }

  public async completePhotoUpload(
    actorId: string,
    batchId: string,
    itemId: string,
    mediaId: string,
  ): Promise<ListingImportPhotoCompleteDto> {
    const item = await this.requireItem(batchId, itemId);
    const { sellerId, listingId } = this.requireWritten(item);
    const media = await this.prisma.listingMedia.findFirst({
      where: { id: mediaId, listingId },
      select: { status: true },
    });
    if (!media) {
      throw new ApiHttpError('NOT_FOUND', 'Photo not found on this row');
    }
    if (media.status === 'PROCESSING' || media.status === 'READY') {
      return { mediaId, status: media.status };
    }
    const completed = await this.mediaService.completeUpload(sellerId, mediaId);
    await this.logEvent(this.prisma, batchId, actorId, 'PHOTO_ADDED', {
      itemId,
      rowNumber: item.rowNumber,
      mediaId,
    });
    return { mediaId, status: completed.status };
  }

  // --------------------------------------------------------------------------
  // Row handling
  // --------------------------------------------------------------------------

  /** Runs one action row by row. A row that fails is reported and never stops the others. */
  private async runRowAction(input: RowActionInput): Promise<ListingImportActionResultDto> {
    const { batchId, actorId, action, itemIds } = input;
    const items = await this.loadItems(batchId, itemIds);
    const eligible = items.filter(input.isEligible);
    const failures: ListingImportActionResultDto['failures'] = [];
    const fail = (item: ListingImportItem, reason: string): void => {
      failures.push({ itemId: item.id, rowNumber: item.rowNumber, reason });
    };
    if (itemIds) {
      for (const item of items.filter((candidate) => !eligible.includes(candidate))) {
        fail(item, input.ineligibleReason(item));
      }
    }

    const succeeded: ListingImportItem[] = [];
    if (eligible.length > 0) {
      // Logged before the first row, so an interrupted run still shows who started it.
      const event = await this.logEvent(this.prisma, batchId, actorId, action, {
        ...input.eventDetails,
        selectedCount: eligible.length,
      });
      for (const item of eligible) {
        try {
          await input.handle(item);
          succeeded.push(item);
        } catch (err) {
          const reason = this.failureReason(err, item);
          fail(item, reason);
          if (input.keepError) {
            // A row that moved on meanwhile (e.g. a double click that won) keeps its clean state.
            await this.prisma.listingImportItem.updateMany({
              where: { id: item.id, version: item.version },
              data: { lastError: reason },
            });
          }
        }
      }
      await input.afterAll?.(succeeded);
      await this.prisma.listingImportEvent.update({
        where: { id: event.id },
        data: {
          details: toJson({
            ...input.eventDetails,
            selectedCount: eligible.length,
            succeededCount: succeeded.length,
            failedCount: eligible.length - succeeded.length,
            itemIds: succeeded.map((item) => item.id),
          }),
        },
      });
    }

    return {
      ...(await this.getDetail(batchId)),
      succeededCount: succeeded.length,
      failures: failures.sort((a, b) => a.rowNumber - b.rowNumber),
    };
  }

  private failureReason(err: unknown, item: ListingImportItem): string {
    if (
      (err instanceof ApiHttpError || err instanceof DomainError) &&
      err.code !== 'INTERNAL_ERROR'
    ) {
      return err.code === 'NOT_FOUND' ? 'The ad no longer exists.' : err.message;
    }
    this.logger?.warn({ err, itemId: item.id }, 'Listing import row failed');
    return UNEXPECTED_FAILURE_MESSAGE;
  }

  /**
   * Runs one listing command in the same transaction that updates the import row. Either both are
   * saved or neither, so a crash cannot leave a listing without its row, or an edit without the
   * values needed to undo it.
   */
  private async changeListing(
    item: ListingImportItem,
    hooks: {
      readonly before?: (tx: Tx) => Promise<void>;
      readonly after: (tx: Tx) => Promise<void>;
    },
    run: (listings: ListingService) => Promise<unknown>,
  ): Promise<void> {
    let committed = false;
    const listings = new ListingService({
      repo: {
        runInTransaction: async (command) => {
          const result = await this.prisma.$transaction(
            async (tx) => {
              await lockItem(tx, item);
              await hooks.before?.(tx);
              // The repository only ever calls `$transaction`; hand it the one already open.
              const joined = {
                $transaction: (fn: (trx: Tx) => Promise<unknown>) => fn(tx),
              } as unknown as PrismaClient;
              const outcome = await createPrismaListingRepository(joined).runInTransaction(command);
              await hooks.after(tx);
              return outcome;
            },
            { timeout: ROW_TX_TIMEOUT_MS },
          );
          committed = true;
          return result;
        },
      },
    });
    try {
      await run(listings);
    } catch (err) {
      if (!committed) {
        throw err;
      }
      // Only follow-up work (alerts, re-reading the ad) failed; the change itself is saved.
      this.logger?.warn({ err, itemId: item.id }, 'Listing import follow-up failed');
    }
  }

  private listingsApi(listingService: ListingService): ListingsApiService {
    return new ListingsApiService({
      prisma: this.prisma,
      listingService,
      fuzzSecret: this.fuzzSecret,
      broadcaster: this.broadcaster,
      queues: this.queues,
      logger: this.logger,
      now: this.now,
    });
  }

  private async loadItems(
    batchId: string,
    itemIds?: readonly string[],
  ): Promise<ListingImportItem[]> {
    await this.requireBatch(batchId);
    const ids = itemIds ? [...new Set(itemIds)] : undefined;
    const items = await this.prisma.listingImportItem.findMany({
      where: { batchId, ...(ids ? { id: { in: ids } } : {}) },
      orderBy: { rowNumber: 'asc' },
    });
    if (ids && items.length !== ids.length) {
      throw new ApiHttpError('NOT_FOUND', 'One or more rows are not in this batch');
    }
    return items;
  }

  private async requireBatch(batchId: string): Promise<ListingImportBatch> {
    const batch = await this.prisma.listingImportBatch.findUnique({ where: { id: batchId } });
    if (!batch) {
      throw new ApiHttpError('NOT_FOUND', 'Import batch not found');
    }
    return batch;
  }

  private async requireItem(batchId: string, itemId: string): Promise<ListingImportItem> {
    const item = await this.prisma.listingImportItem.findFirst({ where: { id: itemId, batchId } });
    if (!item) {
      throw new ApiHttpError('NOT_FOUND', 'Row not found in this batch');
    }
    return item;
  }

  private requireWritten(item: ListingImportItem): { sellerId: string; listingId: string } {
    if (!IN_DATABASE.includes(item.status) || item.sellerId === null || item.listingId === null) {
      throw new ApiHttpError('INVALID_STATE_TRANSITION', 'Apply this row before doing this');
    }
    return { sellerId: item.sellerId, listingId: item.listingId };
  }

  private async logEvent(
    db: Tx,
    batchId: string,
    actorId: string,
    action: string,
    details: Readonly<Record<string, unknown>>,
  ): Promise<ListingImportEvent> {
    await db.listingImportBatch.update({
      where: { id: batchId },
      data: { updatedAt: this.now() },
    });
    return db.listingImportEvent.create({
      data: { batchId, actorId, action, details: toJson(details) },
    });
  }

  private async setBatchStatus(batchId: string, status: ListingImportBatch['status']): Promise<void> {
    await this.prisma.listingImportBatch.update({ where: { id: batchId }, data: { status } });
  }

  private async saveChecked(
    item: ListingImportItem,
    data: Prisma.ListingImportItemUncheckedUpdateManyInput,
  ): Promise<void> {
    const saved = await this.prisma.listingImportItem.updateMany({
      where: { id: item.id, version: item.version },
      data: { ...data, version: { increment: 1 } },
    });
    if (saved.count === 0) {
      throw conflict(ROW_CHANGED_MESSAGE);
    }
  }

  /** Approval survives only when the row would still do exactly what was approved. */
  private async recheck(batchId: string, items: readonly ListingImportItem[]): Promise<void> {
    const results = await this.checkRows(batchId, items.map(toCheckInput));
    for (const item of items) {
      const result = this.resultFor(results, item.id);
      const keepsApproval =
        item.status === 'APPROVED' && result.status === 'READY' && this.sameTarget(item, result);
      // Someone who changed the row in the meantime has already had it checked again.
      await this.prisma.listingImportItem.updateMany({
        where: { id: item.id, version: item.version },
        data: {
          ...checkResultData(result),
          ...(keepsApproval ? { status: 'APPROVED' as const } : {}),
          version: { increment: 1 },
        },
      });
    }
  }

  private sameTarget(item: ListingImportItem, result: CheckResult): boolean {
    return item.operation === result.operation && item.listingId === result.listingId;
  }

  /** Checks the row again right before it is approved or applied; a change goes back to review. */
  private async assertStillPasses(item: ListingImportItem): Promise<CheckResult> {
    const result = this.resultFor(
      await this.checkRows(item.batchId, [toCheckInput(item)]),
      item.id,
    );
    if (result.status === 'READY' && this.sameTarget(item, result)) {
      return result;
    }
    const reason =
      result.status === 'NEEDS_FIX'
        ? `This row no longer passes the checks. ${errorSummary(result.issues)}`
        : result.operation === 'UPDATE'
          ? 'This row now updates an ad that was imported before. Review and approve it again.'
          : 'The ad this row was going to update is gone, so it now creates a new one. Review and approve it again.';
    await this.saveChecked(item, { ...checkResultData(result), lastError: reason });
    throw conflict(reason);
  }

  private resultFor(results: ReadonlyMap<string, CheckResult>, itemId: string): CheckResult {
    const result = results.get(itemId);
    if (!result) {
      throw new Error(`No check result for import item ${itemId}`);
    }
    return result;
  }

  private toBatchDto(
    batch: ListingImportBatch,
    statusCounts: readonly (readonly [ListingImportItemStatus, number])[],
  ): ListingImportBatchDto {
    const counts: Partial<Record<ListingImportItemStatus, number>> = Object.fromEntries(
      ListingImportItemStatusSchema.options.map((status) => [status, 0]),
    );
    let totalItems = 0;
    for (const [status, count] of statusCounts) {
      counts[status] = (counts[status] ?? 0) + count;
      totalItems += count;
    }
    return {
      id: batch.id,
      name: batch.name,
      origin: batch.origin,
      permission: batch.permission,
      permissionNote: batch.permissionNote,
      staffMayPublish: batch.staffMayPublish,
      status: batch.status,
      totalItems,
      counts,
      createdAt: batch.createdAt.toISOString(),
      updatedAt: batch.updatedAt.toISOString(),
    };
  }

  // --------------------------------------------------------------------------
  // Validation context
  // --------------------------------------------------------------------------

  /** Looks up everything the checks need in a fixed number of queries, then checks each row. */
  private async checkRows(
    batchId: string,
    inputs: readonly CheckInput[],
  ): Promise<Map<string, CheckResult>> {
    if (inputs.length === 0) {
      return new Map();
    }
    const rows = inputs.map((input) => input.row);
    const inputIds = inputs.map((input) => input.id);
    const refs = unique(rows.map((row) => row.externalRef));
    const categoryKeys = unique(rows.map((row) => row.categoryKey));

    const [categories, sellers, places, otherRefs] = await Promise.all([
      this.prisma.category.findMany({
        where: { key: { in: categoryKeys } },
        select: {
          key: true,
          modeKey: true,
          enabled: true,
          schemaJson: true,
          mode: { select: { enabled: true } },
        },
      }),
      this.findSellers(inputs),
      this.findPlaces(inputs),
      this.prisma.listingImportItem.findMany({
        where: {
          batchId,
          externalRef: { in: refs },
          id: { notIn: inputIds },
          status: { notIn: ['REJECTED', 'UNDONE'] },
        },
        select: { externalRef: true },
      }),
    ]);

    const sellerIds = unique([...sellers.values()].map((seller) => seller.sellerId));
    const [targets, similar, medians] = await Promise.all([
      this.findUpdateTargets(sellerIds, refs, inputIds),
      this.findSimilar(sellerIds, rows),
      this.findMedians(
        categoryKeys,
        unique([...places.values()].map((found) => found.place?.district ?? null)),
      ),
    ]);

    const categoryByKey = new Map(categories.map((category) => [category.key, category]));
    const refCount = new Map<string, number>();
    for (const ref of [...rows, ...otherRefs].map((entry) => entry.externalRef)) {
      refCount.set(ref, (refCount.get(ref) ?? 0) + 1);
    }

    return new Map(
      inputs.map((input) => {
        const { row } = input;
        const seller = sellers.get(input.id) ?? { state: 'MISSING_PHONE' as const, sellerId: null };
        const found = places.get(input.id) ?? { location: null, place: null, issue: null };
        const category = categoryByKey.get(row.categoryKey);
        const target =
          seller.sellerId !== null
            ? targets.get(`${seller.sellerId}|${row.externalRef}`)
            : undefined;

        const context: ImportValidationContext = {
          category: category
            ? {
                key: category.key,
                modeKey: category.modeKey,
                enabled: category.enabled && category.mode.enabled,
                schema: category.schemaJson as unknown as CategorySchemaDto,
              }
            : null,
          location: found.location,
          sellerState: seller.state,
          duplicateRefInBatch: (refCount.get(row.externalRef) ?? 0) > 1,
          similarListingExists: similar.some(
            (listing) =>
              listing.seller_id === seller.sellerId &&
              listing.category_key === row.categoryKey &&
              listing.title === row.title.toLowerCase() &&
              listing.id !== target?.listingId,
          ),
          // The stored medians are sale prices for most categories; rent is not comparable.
          medianPriceInr:
            row.listingType === 'SALE' && found.place
              ? (medians.get(`${row.categoryKey}|${found.place.district}`) ?? null)
              : null,
        };

        const unreadable = new Set(
          input.parseIssues
            .filter((issue) => issue.severity === 'ERROR')
            .map((issue) => issue.field),
        );
        const issues: StoredIssue[] = [
          ...input.parseIssues,
          // "Price missing" adds nothing next to "the price could not be read".
          ...validateImportRow(row, context).filter((issue) => !unreadable.has(issue.field)),
          ...(found.issue ? [found.issue] : []),
          ...this.updateIssues(row, target),
        ];
        const result: CheckResult = {
          status: issues.some((issue) => issue.severity === 'ERROR') ? 'NEEDS_FIX' : 'READY',
          issues,
          operation: target ? 'UPDATE' : 'CREATE',
          listingId: target?.listingId ?? null,
          sellerId: seller.sellerId,
          sellerPhone: seller.sellerId !== null ? null : input.sellerPhone,
          location: found.location,
          place: found.place,
        };
        return [input.id, result] as const;
      }),
    );
  }

  private updateIssues(
    row: ListingImportRow,
    target: { categoryKey: string; published: boolean; row: ListingImportRow } | undefined,
  ): ListingImportIssue[] {
    if (!target) {
      return [];
    }
    const issues: ListingImportIssue[] = [];
    if (target.published && target.categoryKey !== row.categoryKey) {
      issues.push({
        field: 'categoryKey',
        code: 'CATEGORY_LOCKED',
        message: `The category of a published ad cannot change; it is ${target.categoryKey}.`,
        severity: 'ERROR',
      });
    }
    if (
      row.locality !== target.row.locality ||
      row.lat !== target.row.lat ||
      row.lng !== target.row.lng
    ) {
      issues.push({
        field: 'locality',
        code: 'LOCATION_NOT_UPDATED',
        message: 'An import does not move the map pin of an existing ad; the seller can do that.',
        severity: 'WARNING',
      });
    }
    return issues;
  }

  private async findSellers(
    inputs: readonly CheckInput[],
  ): Promise<
    Map<string, { state: ImportValidationContext['sellerState']; sellerId: string | null }>
  > {
    const ids = unique(inputs.map((input) => input.sellerId));
    const phones = unique(inputs.map((input) => (input.sellerId ? null : input.sellerPhone)));
    const users = await this.prisma.user.findMany({
      where: { OR: [{ id: { in: ids } }, { phoneE164: { in: phones } }] },
      select: { id: true, phoneE164: true, status: true, deletedAt: true, phoneVerified: true },
    });
    return new Map<
      string,
      { state: ImportValidationContext['sellerState']; sellerId: string | null }
    >(
      inputs.map((input) => {
        if (input.sellerId === null && input.sellerPhone === null) {
          return [input.id, { state: 'MISSING_PHONE', sellerId: null }] as const;
        }
        const user = users.find((candidate) =>
          input.sellerId !== null
            ? candidate.id === input.sellerId
            : candidate.phoneE164 === input.sellerPhone,
        );
        const state = !user
          ? ('NO_ACCOUNT' as const)
          : user.status !== 'ACTIVE' || user.deletedAt
            ? ('INACTIVE' as const)
            : !user.phoneVerified
              ? ('NOT_VERIFIED' as const)
              : ('OK' as const);
        // An account that was matched once stays linked, since its phone is no longer stored here.
        return [
          input.id,
          { state, sellerId: state === 'OK' ? (user?.id ?? null) : input.sellerId },
        ] as const;
      }),
    );
  }

  private async findPlaces(inputs: readonly CheckInput[]): Promise<
    Map<
      string,
      {
        location: { lat: number; lng: number } | null;
        place: Place | null;
        issue: ListingImportIssue | null;
      }
    >
  > {
    const pinned = inputs.flatMap(({ id, row }) =>
      row.lat !== null && row.lng !== null ? [{ id, lat: row.lat, lng: row.lng }] : [],
    );
    const pinnedIds = new Set(pinned.map((pin) => pin.id));
    const names = unique(
      inputs.map(({ id, row }) =>
        pinnedIds.has(id) || !row.locality ? null : row.locality.toLowerCase(),
      ),
    );

    const [localities, nearest] = await Promise.all([
      names.length === 0
        ? []
        : this.prisma.$queryRaw<LocalityRow[]>`
            SELECT id, slug, name_en, name_ml, aliases, district, lat, lng
            FROM public.localities
            WHERE is_service_active = true
              AND (
                lower(slug) = ANY(${names}::text[])
                OR lower(name_en) = ANY(${names}::text[])
                OR lower(name_ml) = ANY(${names}::text[])
                OR EXISTS (
                  SELECT 1 FROM unnest(aliases) AS alias WHERE lower(alias) = ANY(${names}::text[])
                )
              )
            ORDER BY popularity_rank ASC, slug ASC`,
      pinned.length === 0
        ? []
        : this.prisma.$queryRaw<
            Array<{ item_id: string; id: string; name_en: string; district: string }>
          >`
            SELECT pin.item_id, near.id, near.name_en, near.district
            FROM unnest(
              ${pinned.map((pin) => pin.id)}::text[],
              ${pinned.map((pin) => pin.lat)}::double precision[],
              ${pinned.map((pin) => pin.lng)}::double precision[]
            ) AS pin(item_id, lat, lng)
            CROSS JOIN LATERAL (
              SELECT
                l.id,
                l.name_en,
                l.district,
                COALESCE(
                  ST_Contains(l.polygon::geometry, ST_SetSRID(ST_MakePoint(pin.lng, pin.lat), 4326)),
                  false
                ) AS inside,
                ST_Distance(
                  l.centroid,
                  ST_SetSRID(ST_MakePoint(pin.lng, pin.lat), 4326)::geography
                ) AS dist_m
              FROM public.localities l
              WHERE l.is_service_active = true
              ORDER BY inside DESC, dist_m ASC
              LIMIT 1
            ) AS near
            WHERE near.inside OR near.dist_m <= ${NEAREST_LOCALITY_MAX_M}`,
    ]);

    return new Map(
      inputs.map(({ id, row }) => {
        if (row.lat !== null && row.lng !== null) {
          const near = nearest.find((candidate) => candidate.item_id === id);
          return [
            id,
            {
              location: { lat: row.lat, lng: row.lng },
              place: near
                ? { localityId: near.id, localityName: near.name_en, district: near.district }
                : null,
              issue: null,
            },
          ] as const;
        }
        const matches = this.matchLocalities(localities, row.locality);
        const match = matches[0];
        return [
          id,
          {
            location: match ? { lat: match.lat, lng: match.lng } : null,
            place: match
              ? { localityId: match.id, localityName: match.name_en, district: match.district }
              : null,
            issue:
              matches.length > 1
                ? {
                    field: 'locality',
                    code: 'LOCALITY_AMBIGUOUS',
                    message: `More than one place has this name. Use one of: ${matches
                      .map((candidate) => candidate.slug)
                      .join(', ')}.`,
                    severity: 'ERROR' as const,
                  }
                : null,
          },
        ] as const;
      }),
    );
  }

  /** The most specific kind of match wins: slug, then name, then alternate spelling. */
  private matchLocalities(
    localities: readonly LocalityRow[],
    name: string | null,
  ): readonly LocalityRow[] {
    const wanted = name?.toLowerCase();
    if (!wanted) {
      return [];
    }
    const is = (value: string): boolean => value.toLowerCase() === wanted;
    const bySlug = localities.filter((locality) => is(locality.slug));
    if (bySlug.length > 0) {
      return bySlug;
    }
    const byName = localities.filter((locality) => is(locality.name_en) || is(locality.name_ml));
    return byName.length > 0
      ? byName
      : localities.filter((locality) => locality.aliases.some((alias) => is(alias)));
  }

  /** Listings that an earlier import of the same seller and reference wrote, and that still run. */
  private async findUpdateTargets(
    sellerIds: readonly string[],
    refs: readonly string[],
    excludeItemIds: readonly string[],
  ): Promise<
    Map<
      string,
      { listingId: string; categoryKey: string; published: boolean; row: ListingImportRow }
    >
  > {
    const earlier = await this.prisma.listingImportItem.findMany({
      where: {
        sellerId: { in: [...sellerIds] },
        externalRef: { in: [...refs] },
        id: { notIn: [...excludeItemIds] },
        listingId: { not: null },
        status: { in: [...IN_DATABASE] },
      },
      orderBy: { createdAt: 'desc' },
      select: { sellerId: true, externalRef: true, listingId: true, row: true },
    });
    const listings = await this.prisma.listing.findMany({
      where: {
        id: { in: unique(earlier.map((item) => item.listingId)) },
        status: { in: [...UPDATABLE_LISTING] },
        deletedAt: null,
      },
      select: { id: true, sellerId: true, categoryKey: true, publishedAt: true },
    });
    const listingById = new Map(listings.map((listing) => [listing.id, listing]));
    const targets = new Map<
      string,
      { listingId: string; categoryKey: string; published: boolean; row: ListingImportRow }
    >();
    for (const item of earlier) {
      const listing = item.listingId !== null ? listingById.get(item.listingId) : undefined;
      const key = `${item.sellerId}|${item.externalRef}`;
      if (listing && listing.sellerId === item.sellerId && !targets.has(key)) {
        targets.set(key, {
          listingId: listing.id,
          categoryKey: listing.categoryKey,
          published: listing.publishedAt !== null,
          row: readRow(item),
        });
      }
    }
    return targets;
  }

  private async findSimilar(
    sellerIds: readonly string[],
    rows: readonly ListingImportRow[],
  ): Promise<Array<{ id: string; seller_id: string; category_key: string; title: string }>> {
    if (sellerIds.length === 0) {
      return [];
    }
    return this.prisma.$queryRaw`
      SELECT id, seller_id, category_key, lower(title) AS title
      FROM public.listings
      WHERE deleted_at IS NULL
        AND seller_id = ANY(${sellerIds}::uuid[])
        AND category_key = ANY(${unique(rows.map((row) => row.categoryKey))}::text[])
        AND lower(title) = ANY(${unique(rows.map((row) => row.title.toLowerCase()))}::text[])`;
  }

  private async findMedians(
    categoryKeys: readonly string[],
    districts: readonly string[],
  ): Promise<Map<string, number | null>> {
    if (districts.length === 0) {
      return new Map();
    }
    const stats = await this.prisma.marketSegmentStat.findMany({
      where: {
        categoryKey: { in: [...categoryKeys] },
        district: { in: [...districts] },
        localitySlug: null,
      },
      orderBy: { bucketDate: 'desc' },
      distinct: ['categoryKey', 'district'],
      select: { categoryKey: true, district: true, medianInr: true },
    });
    return new Map(stats.map((stat) => [`${stat.categoryKey}|${stat.district}`, stat.medianInr]));
  }
}
