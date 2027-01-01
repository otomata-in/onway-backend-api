import {
  CreateListingImportBodySchema,
  LISTING_IMPORT_MAX_CONTENT_CHARS,
  UpdateListingImportItemBodySchema,
  type CreateListingImportBody,
  type ItemCondition,
  type ListingImportActionResultDto,
  type ListingImportDetailDto,
  type ListingImportEventDto,
  type ListingImportFormat,
  type ListingImportItemDto,
  type ListingImportItemStatus,
  type ListingImportOrigin,
  type ListingImportPermission,
  type ListingImportPhotoBody,
  type ListingImportRow,
  type ListingStatus,
  type ListingType,
  type MediaStatus,
  type UpdateListingImportItemBody,
} from '@sellox/contracts';
import { AdminApiHttpError } from '../../lib/apiClient';

// Pure logic for the Listing Import Portal (docs/16_LISTING_IMPORT_PORTAL.md).
// No React, no network, no browser globals.

// ---------------------------------------------------------------------------
// Labels
// ---------------------------------------------------------------------------

export const ITEM_STATUSES: readonly ListingImportItemStatus[] = [
  'NEEDS_FIX',
  'READY',
  'APPROVED',
  'APPLIED',
  'PUBLISHED',
  'REJECTED',
  'UNDONE',
];

export const ITEM_STATUS_LABELS: Record<ListingImportItemStatus, string> = {
  NEEDS_FIX: 'Needs fixing',
  READY: 'Ready to approve',
  APPROVED: 'Approved',
  APPLIED: 'Written to database',
  PUBLISHED: 'Published',
  REJECTED: 'Rejected',
  UNDONE: 'Undone',
};

export const ORIGIN_LABELS: Record<ListingImportOrigin, string> = {
  FACEBOOK_MARKETPLACE: 'Facebook Marketplace',
  OLX: 'OLX',
  WHATSAPP: 'WhatsApp',
  OWN_WEBSITE: "Seller's own website",
  OTHER: 'Somewhere else',
};

export const PERMISSION_LABELS: Record<ListingImportPermission, string> = {
  SELLER_DIRECT: 'The seller told us directly',
  DEALER_CATALOG: 'A dealer gave us their stock list',
  LICENSED_FEED: 'A partner feed we have a licence for',
};

export const LISTING_TYPE_LABELS: Record<ListingType, string> = {
  SALE: 'For sale',
  RENT: 'For rent',
  GIVEAWAY: 'Free',
};

export const CONDITION_LABELS: Record<ItemCondition, string> = {
  NEW: 'New',
  LIKE_NEW: 'Like new',
  GOOD: 'Good',
  FAIR: 'Fair',
  FOR_PARTS: 'For parts',
};

export const LISTING_STATUS_LABELS: Record<ListingStatus, string> = {
  DRAFT: 'Private draft',
  PENDING_REVIEW: 'Waiting for review',
  ACTIVE: 'Live',
  PAUSED: 'Paused',
  RESERVED: 'Reserved',
  SOLD: 'Sold',
  EXPIRED: 'Expired',
  REMOVED: 'Removed',
  REJECTED: 'Rejected by moderation',
};

export const PHOTO_STATUS_LABELS: Record<MediaStatus, string> = {
  UPLOADING: 'Upload not finished',
  PROCESSING: 'Processing',
  READY: 'Ready',
  FAILED: 'Failed',
  REJECTED: 'Rejected',
};

const EVENT_LABELS: Readonly<Record<string, string>> = {
  CREATED: 'Import created',
  EDITED: 'Row edited',
  REVALIDATED: 'Rows re-checked',
  APPROVED: 'Rows approved',
  REJECTED: 'Rows rejected',
  APPLIED: 'Rows written to database',
  PHOTO_ADDED: 'Photo added',
  PUBLISHED: 'Rows published',
  UNDONE: 'Rows undone',
  REOPENED: 'Rows reopened',
};

export function formatRows(count: number): string {
  return `${count} ${count === 1 ? 'row' : 'rows'}`;
}

export function formatIst(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return `${date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })} IST`;
}

export function formatPrice(
  row: Pick<ListingImportRow, 'priceInr' | 'listingType'>,
): string {
  if (row.listingType === 'GIVEAWAY') {
    return 'Free';
  }
  return row.priceInr === null
    ? 'No price'
    : `₹${row.priceInr.toLocaleString('en-IN')}`;
}

/** Only http(s) links are safe to make clickable; the value comes from pasted text. */
export function safeExternalUrl(value: string | null): string | null {
  if (!value) {
    return null;
  }
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:'
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function describeEvent(event: ListingImportEventDto): string {
  const label =
    EVENT_LABELS[event.action] ??
    event.action
      .toLowerCase()
      .replace(/_/g, ' ')
      .replace(/^./, (c) => c.toUpperCase());
  const parts: string[] = [];
  const { details } = event;
  if (typeof details['rowNumber'] === 'number') {
    parts.push(`row ${details['rowNumber']}`);
  }
  if (typeof details['rowCount'] === 'number') {
    parts.push(formatRows(details['rowCount']));
  }
  if (typeof details['succeededCount'] === 'number') {
    parts.push(`${details['succeededCount']} done`);
  } else if (typeof details['selectedCount'] === 'number') {
    parts.push(`started for ${formatRows(details['selectedCount'])}`);
  }
  const failed = details['failedCount'];
  if (typeof failed === 'number' && failed > 0) {
    parts.push(`${failed} failed`);
  }
  const reason = details['reason'] ?? details['note'];
  if (typeof reason === 'string' && reason.trim().length > 0) {
    parts.push(reason.trim());
  }
  return parts.length > 0 ? `${label}: ${parts.join(', ')}` : label;
}

/** Plain-language text for any error thrown while calling the API. */
export function describeError(error: unknown): string {
  if (error instanceof AdminApiHttpError) {
    if (error.status === 401) {
      return 'Your session has ended or is missing. Set your operator token again.';
    }
    const extra = error.details
      .map((detail) => detail.message)
      .filter((message) => message !== error.message);
    return [error.message, ...extra].join(' ');
  }
  if (error instanceof Error && error.name === 'ZodError') {
    return 'The server sent an answer this page could not read. Reload the page to see the current state.';
  }
  if (error instanceof TypeError) {
    return 'Could not reach the server. Check your connection and try again.';
  }
  return error instanceof Error ? error.message : 'Something went wrong.';
}

// ---------------------------------------------------------------------------
// Batch actions: who may run them and on which rows
// ---------------------------------------------------------------------------

export const IMPORT_ACTIONS = [
  'RECHECK',
  'APPROVE',
  'REJECT',
  'APPLY',
  'PUBLISH',
  'UNDO',
  'REOPEN',
] as const;
export type ImportAction = (typeof IMPORT_ACTIONS)[number];

interface ActionRule {
  readonly label: string;
  readonly doneLabel: string;
  readonly from: readonly ListingImportItemStatus[];
  readonly adminOnly: boolean;
  readonly noneReason: string;
}

export const ACTION_RULES: Record<ImportAction, ActionRule> = {
  RECHECK: {
    label: 'Re-check all',
    doneLabel: 're-checked',
    from: ['NEEDS_FIX', 'READY', 'APPROVED'],
    adminOnly: false,
    noneReason: 'No rows are waiting for checks.',
  },
  APPROVE: {
    label: 'Approve',
    doneLabel: 'approved',
    from: ['READY'],
    adminOnly: false,
    noneReason: 'No rows here are ready to approve.',
  },
  REJECT: {
    label: 'Reject',
    doneLabel: 'rejected',
    from: ['NEEDS_FIX', 'READY', 'APPROVED'],
    adminOnly: false,
    noneReason: 'No rows here can be rejected.',
  },
  APPLY: {
    label: 'Write to database',
    doneLabel: 'written to the database',
    from: ['APPROVED'],
    adminOnly: true,
    noneReason: 'No rows here are approved.',
  },
  PUBLISH: {
    label: 'Publish',
    doneLabel: 'published',
    from: ['APPLIED'],
    adminOnly: true,
    noneReason: 'No new ads here are waiting to be published.',
  },
  UNDO: {
    label: 'Undo',
    doneLabel: 'undone',
    from: ['APPLIED', 'PUBLISHED'],
    adminOnly: true,
    noneReason: 'No rows here have been written.',
  },
  REOPEN: {
    label: 'Reopen',
    doneLabel: 'reopened',
    from: ['REJECTED', 'UNDONE'],
    adminOnly: false,
    noneReason: 'No rows here are rejected or undone.',
  },
};

export interface ActionPlan {
  readonly action: ImportAction;
  readonly targets: readonly ListingImportItemDto[];
  readonly count: number;
  /** ALL: nothing is ticked, so every eligible row in the batch is included. */
  readonly scope: 'SELECTED' | 'ALL';
  /** Null when the action can run. */
  readonly blockedReason: string | null;
}

export function planAction(
  action: ImportAction,
  items: readonly ListingImportItemDto[],
  selectedIds: ReadonlySet<string>,
  context: { readonly role: string | null; readonly staffMayPublish: boolean },
): ActionPlan {
  const rule = ACTION_RULES[action];
  // The re-check route always covers the whole batch.
  const scope =
    selectedIds.size === 0 || action === 'RECHECK' ? 'ALL' : 'SELECTED';
  const targets = items.filter(
    (item) =>
      rule.from.includes(item.status) &&
      // An update changed an ad that is already public, so there is nothing to publish.
      (action !== 'PUBLISH' || item.operation === 'CREATE') &&
      (scope === 'ALL' || selectedIds.has(item.id)),
  );

  let blockedReason: string | null = null;
  if (context.role !== 'ADMIN' && context.role !== 'MODERATOR') {
    blockedReason = 'Needs a staff account.';
  } else if (rule.adminOnly && context.role !== 'ADMIN') {
    blockedReason = 'Needs an admin.';
  } else if (action === 'PUBLISH' && !context.staffMayPublish) {
    blockedReason = 'The seller publishes these from their own account.';
  } else if (targets.length === 0) {
    blockedReason = rule.noneReason;
  }
  return { action, targets, count: targets.length, scope, blockedReason };
}

/**
 * Rows to send. "Undo" with nothing ticked means the whole batch, so the ids are left out and the
 * server also covers rows written after this page loaded. Every other action sends exactly the rows
 * that were counted on screen.
 */
export function selectionBody(plan: ActionPlan): { itemIds?: string[] } {
  return plan.action === 'UNDO' && plan.scope === 'ALL'
    ? {}
    : { itemIds: plan.targets.map((item) => item.id) };
}

export function countWithoutReadyPhoto(
  items: readonly ListingImportItemDto[],
): number {
  return items.filter(
    (item) => !item.photos.some((photo) => photo.status === 'READY'),
  ).length;
}

export interface ActionOutcome {
  readonly message: string;
  readonly failures: readonly {
    readonly itemId: string;
    readonly rowNumber: number;
    readonly title: string;
    readonly reason: string;
  }[];
}

export function summarizeResult(
  action: Exclude<ImportAction, 'RECHECK'>,
  result: ListingImportActionResultDto,
): ActionOutcome {
  const titles = new Map(result.items.map((item) => [item.id, item.row.title]));
  const failed = result.failures.length;
  return {
    message:
      `${formatRows(result.succeededCount)} ${ACTION_RULES[action].doneLabel}.` +
      (failed > 0 ? ` ${formatRows(failed)} failed.` : ''),
    failures: result.failures.map((failure) => ({
      ...failure,
      title: titles.get(failure.itemId) || 'Untitled',
    })),
  };
}

export function summarizeRecheck(
  detail: ListingImportDetailDto,
  checked: number,
): ActionOutcome {
  const count = (status: ListingImportItemStatus) =>
    detail.items.filter((item) => item.status === status).length;
  return {
    message: `${formatRows(checked)} re-checked. ${count('NEEDS_FIX')} need fixing, ${count('READY')} ready to approve.`,
    failures: [],
  };
}

export function hasProcessingPhotos(
  detail: ListingImportDetailDto | null,
): boolean {
  return (
    detail?.items.some((item) =>
      item.photos.some((photo) => photo.status === 'PROCESSING'),
    ) ?? false
  );
}

// ---------------------------------------------------------------------------
// New import form
// ---------------------------------------------------------------------------

/**
 * Accepts the ways Indian numbers are usually typed and returns E.164, or null if it is not a
 * phone number.
 */
export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s().-]/g, '');
  const local = /^(?:\+?91|0)?([6-9]\d{9})$/.exec(compact);
  if (local) {
    return `+91${local[1]}`;
  }
  return /^\+[1-9]\d{7,14}$/.test(compact) ? compact : null;
}

export interface NewImportDraft {
  readonly name: string;
  readonly origin: ListingImportOrigin;
  readonly permission: ListingImportPermission;
  readonly permissionNote: string;
  readonly permissionConfirmed: boolean;
  readonly staffMayPublish: boolean;
  readonly sellerPhone: string;
  readonly format: ListingImportFormat;
  /** Kept per format, so switching tabs does not lose text. */
  readonly content: Readonly<Record<ListingImportFormat, string>>;
}

export const EMPTY_IMPORT_DRAFT: NewImportDraft = {
  name: '',
  origin: 'FACEBOOK_MARKETPLACE',
  permission: 'SELLER_DIRECT',
  permissionNote: '',
  permissionConfirmed: false,
  staffMayPublish: false,
  sellerPhone: '',
  format: 'PASTE',
  content: { PASTE: '', CSV: '', JSON: '' },
};

export type FieldErrors = Readonly<Record<string, string>>;

export type BuildResult<T> =
  | { readonly ok: true; readonly body: T }
  | { readonly ok: false; readonly errors: FieldErrors };

const CREATE_ERRORS: FieldErrors = {
  name: 'Give the import a name of 3 to 120 characters.',
  permissionNote:
    'Write how and when the seller agreed, in 10 to 1,000 characters.',
  permissionConfirmed: 'The seller must agree before their ads are imported.',
  content: `Add the ads. The limit is ${LISTING_IMPORT_MAX_CONTENT_CHARS.toLocaleString('en-IN')} characters.`,
};

const PHONE_ERROR =
  'Enter a 10-digit mobile number, or a full number starting with + and the country code.';

export function buildCreateBody(
  draft: NewImportDraft,
): BuildResult<CreateListingImportBody> {
  const errors: Record<string, string> = {};
  const phoneText = draft.sellerPhone.trim();
  const phone = phoneText ? normalizePhone(phoneText) : null;
  if (phoneText && !phone) {
    errors['sellerPhone'] = PHONE_ERROR;
  }
  const content = draft.content[draft.format];
  const parsed = CreateListingImportBodySchema.safeParse({
    name: draft.name,
    origin: draft.origin,
    permission: draft.permission,
    permissionNote: draft.permissionNote,
    permissionConfirmed: draft.permissionConfirmed,
    staffMayPublish: draft.staffMayPublish,
    ...(phone ? { sellerPhone: phone } : {}),
    format: draft.format,
    content: content.trim() ? content : '',
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const field = String(issue.path[0]);
      errors[field] ??= CREATE_ERRORS[field] ?? issue.message;
    }
  }
  return parsed.success && Object.keys(errors).length === 0
    ? { ok: true, body: parsed.data }
    : { ok: false, errors };
}

const CSV_TEMPLATE: readonly (readonly [string, string])[] = [
  ['ref', 'EXAMPLE-1'],
  ['category', 'appliances.washing_machine'],
  ['type', 'SALE'],
  ['title', 'Example: LG 7 kg washing machine'],
  [
    'description',
    'Replace this row. Front load, used for two years, working well.',
  ],
  ['price', '12500'],
  ['negotiable', 'yes'],
  ['condition', 'GOOD'],
  ['locality', 'Pattom'],
  ['phone', ''],
  ['url', ''],
  ['attr.brand', 'LG'],
  ['attr.capacity_value', '7'],
  ['attr.capacity_unit', 'kg'],
  ['attr.age_years', '2'],
  ['attr.pickup_size', 'large'],
];

export function buildCsvTemplate(): string {
  const line = (cells: readonly string[]) =>
    cells
      .map((cell) =>
        /[",\r\n]/.test(cell) ? `"${cell.replace(/"/g, '""')}"` : cell,
      )
      .join(',');
  return `${line(CSV_TEMPLATE.map(([name]) => name))}\r\n${line(
    CSV_TEMPLATE.map(([, example]) => example),
  )}\r\n`;
}

// ---------------------------------------------------------------------------
// Editing one row
// ---------------------------------------------------------------------------

const EDITABLE_STATUSES: readonly ListingImportItemStatus[] = [
  'NEEDS_FIX',
  'READY',
  'APPROVED',
  'REJECTED',
];

export function canEditItem(item: ListingImportItemDto): boolean {
  return EDITABLE_STATUSES.includes(item.status);
}

/** Photos attach to the listing, so the row has to be written first. */
export function canAddPhotos(item: ListingImportItemDto): boolean {
  return (
    item.listing !== null &&
    (item.status === 'APPLIED' || item.status === 'PUBLISHED')
  );
}

export interface ItemDraft {
  readonly categoryKey: string;
  readonly listingType: ListingType;
  readonly title: string;
  readonly description: string;
  readonly priceInr: string;
  readonly negotiable: boolean;
  readonly condition: ItemCondition | '';
  readonly locality: string;
  readonly lat: string;
  readonly lng: string;
  readonly sourceUrl: string;
  readonly attributes: string;
  /** Empty means "leave the seller as it is". */
  readonly sellerPhone: string;
}

export const ITEM_FIELD_LABELS: Record<keyof ItemDraft, string> = {
  categoryKey: 'Category',
  listingType: 'Type',
  title: 'Title',
  description: 'Description',
  priceInr: 'Price in rupees',
  negotiable: 'Price is negotiable',
  condition: 'Condition',
  locality: 'Locality',
  lat: 'Latitude',
  lng: 'Longitude',
  sourceUrl: 'Link to the original ad',
  attributes: 'Other details',
  sellerPhone: 'Seller phone',
};

export function describeIssueField(field: string): string {
  const key = field.replace(/^row\./, '');
  if (key in ITEM_FIELD_LABELS) {
    return ITEM_FIELD_LABELS[key as keyof ItemDraft];
  }
  if (key.startsWith('attributes.')) {
    return ITEM_FIELD_LABELS.attributes;
  }
  return key
    .replace(/[_.]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());
}

export function draftFromRow(row: ListingImportRow): ItemDraft {
  return {
    categoryKey: row.categoryKey,
    listingType: row.listingType,
    title: row.title,
    description: row.description,
    priceInr: row.priceInr === null ? '' : String(row.priceInr),
    negotiable: row.negotiable,
    condition: row.condition ?? '',
    locality: row.locality ?? '',
    lat: row.lat === null ? '' : String(row.lat),
    lng: row.lng === null ? '' : String(row.lng),
    sourceUrl: row.sourceUrl ?? '',
    attributes: JSON.stringify(row.attributes, null, 2),
    sellerPhone: '',
  };
}

/** Moves unsaved edits onto a newer copy of the row. `conflicts` were changed on both sides. */
export function rebaseDraft(
  draft: ItemDraft,
  base: ListingImportRow,
  latest: ListingImportRow,
): { readonly draft: ItemDraft; readonly conflicts: readonly string[] } {
  const before = draftFromRow(base);
  const after = draftFromRow(latest);
  const conflicts: string[] = [];
  const merged: Record<string, string | boolean> = { ...after };
  for (const key of Object.keys(before) as (keyof ItemDraft)[]) {
    if (draft[key] === before[key]) {
      continue;
    }
    merged[key] = draft[key];
    if (after[key] !== before[key] && after[key] !== draft[key]) {
      conflicts.push(ITEM_FIELD_LABELS[key]);
    }
  }
  return { draft: merged as unknown as ItemDraft, conflicts };
}

function parseCoordinate(text: string, limit: number): number | null {
  const value = Number(text);
  return Number.isFinite(value) && Math.abs(value) <= limit ? value : null;
}

/** Builds the PATCH body with only the fields that changed. */
export function buildItemPatch(
  base: Pick<ListingImportItemDto, 'version' | 'row'>,
  draft: ItemDraft,
): BuildResult<UpdateListingImportItemBody> {
  const errors: Record<string, string> = {};
  const next: Record<string, unknown> = {
    categoryKey: draft.categoryKey.trim(),
    listingType: draft.listingType,
    title: draft.title.trim(),
    description: draft.description.trim(),
    negotiable: draft.negotiable,
    condition: draft.condition || null,
    locality: draft.locality.trim() || null,
    sourceUrl: draft.sourceUrl.trim() || null,
  };

  const price = draft.priceInr.replace(/[₹,\s]/g, '');
  if (price && !/^\d+$/.test(price)) {
    errors['priceInr'] = 'Enter whole rupees using digits only, for example 12500.';
  } else {
    next['priceInr'] = price ? Number(price) : null;
  }

  const latText = draft.lat.trim();
  const lngText = draft.lng.trim();
  if (Boolean(latText) !== Boolean(lngText)) {
    errors[latText ? 'lng' : 'lat'] =
      'Fill in both latitude and longitude, or leave both empty.';
  } else {
    next['lat'] = latText ? parseCoordinate(latText, 90) : null;
    next['lng'] = lngText ? parseCoordinate(lngText, 180) : null;
    if (latText && next['lat'] === null) {
      errors['lat'] = 'Latitude must be a number from -90 to 90.';
    }
    if (lngText && next['lng'] === null) {
      errors['lng'] = 'Longitude must be a number from -180 to 180.';
    }
  }

  try {
    const attributes: unknown = JSON.parse(draft.attributes.trim() || '{}');
    if (
      attributes === null ||
      typeof attributes !== 'object' ||
      Array.isArray(attributes)
    ) {
      throw new Error('not an object');
    }
    next['attributes'] = attributes;
  } catch {
    errors['attributes'] =
      'This must be valid JSON in curly brackets, for example {"brand": "LG"}.';
  }

  const phoneText = draft.sellerPhone.trim();
  const phone = phoneText ? normalizePhone(phoneText) : null;
  if (phoneText && !phone) {
    errors['sellerPhone'] = PHONE_ERROR;
  }

  if (Object.keys(errors).length > 0) {
    return { ok: false, errors };
  }

  const current = base.row as unknown as Record<string, unknown>;
  const changed = Object.fromEntries(
    Object.entries(next).filter(
      ([key, value]) => JSON.stringify(value) !== JSON.stringify(current[key]),
    ),
  );
  if (Object.keys(changed).length === 0 && !phone) {
    return { ok: false, errors: { form: 'Nothing has changed.' } };
  }

  const parsed = UpdateListingImportItemBodySchema.safeParse({
    expectedVersion: base.version,
    row: changed,
    ...(phone ? { sellerPhone: phone } : {}),
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      errors[String(issue.path[1] ?? issue.path[0])] ??= issue.message;
    }
    return { ok: false, errors };
  }
  return { ok: true, body: parsed.data };
}

// ---------------------------------------------------------------------------
// Photos
// ---------------------------------------------------------------------------

export const PHOTO_MIME_TYPES: readonly ListingImportPhotoBody['mimeType'][] = [
  'image/jpeg',
  'image/png',
  'image/webp',
];
export const MAX_PHOTO_BYTES = 15 * 1024 * 1024;

export function checkPhotoFile(file: {
  readonly type: string;
  readonly size: number;
}): BuildResult<ListingImportPhotoBody> {
  const mimeType = PHOTO_MIME_TYPES.find((type) => type === file.type);
  if (!mimeType) {
    return { ok: false, errors: { file: 'Use a JPG, PNG or WebP photo.' } };
  }
  if (file.size === 0) {
    return { ok: false, errors: { file: 'The file is empty.' } };
  }
  if (file.size > MAX_PHOTO_BYTES) {
    return { ok: false, errors: { file: 'The photo is larger than 15 MB.' } };
  }
  return { ok: true, body: { mimeType, sizeBytes: file.size } };
}

/** Browsers set Content-Length and Host themselves and reject attempts to set them. */
export function browserUploadHeaders(
  requiredHeaders: Readonly<Record<string, string>>,
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(requiredHeaders).filter(
      ([name]) => !['content-length', 'host'].includes(name.toLowerCase()),
    ),
  );
}
