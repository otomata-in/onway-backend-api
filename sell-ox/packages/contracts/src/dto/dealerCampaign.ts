import { z } from 'zod';
import { PaginationMetaSchema } from '../envelopes.js';
import { E164_PHONE_REGEX } from './auth.js';

// ============================================================================
// Dealer Invite Campaign Portal (docs/17_DEALER_CAMPAIGN_PORTAL.md, DEC-003)
// The marketing team imports dealer sheets, calls dealers and collects catalogs.
// ============================================================================

export const DEALER_IMPORT_MAX_ROWS = 2000;
export const DEALER_FILE_MAX_BYTES = 50 * 1024 * 1024;

/** File types a dealer may send. HTML and SVG are left out because browsers run scripts in them. */
export const DEALER_FILE_CONTENT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/heic',
  'text/csv',
  'text/plain',
  'application/zip',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.oasis.opendocument.spreadsheet',
  'video/mp4',
] as const;

/** Same values as `DealerLeadStage` in the database. */
export const DealerStageSchema = z.enum([
  'DISCOVERED', // New, nobody has called yet
  'NO_ANSWER', // Called, not connected
  'CONTACTED', // Called and spoke
  'CALLBACK_WAITING', // Dealer asked us to call back, or will call us
  'IN_PROGRESS', // Discussing the deal
  'CONSENTED', // Deal done: dealer agreed to put the catalog on Sell-Ox
  'LIVE_SYNCING', // Catalog is live on Sell-Ox
  'REJECTED', // Not interested
  'WRONG_NUMBER',
]);
export type DealerStage = z.infer<typeof DealerStageSchema>;

export const DealerCatalogStatusSchema = z.enum(['NOT_ASKED', 'ASKED', 'RECEIVED']);
export type DealerCatalogStatus = z.infer<typeof DealerCatalogStatusSchema>;

export const DealerSourceSchema = z.enum(['OSM', 'GOOGLE_PLACES', 'MANUAL', 'SHEET']);
export type DealerSource = z.infer<typeof DealerSourceSchema>;

/** What a person logs by hand. */
export const DealerContactKindSchema = z.enum(['CALL', 'WHATSAPP', 'EMAIL', 'VISIT', 'NOTE']);
export type DealerContactKind = z.infer<typeof DealerContactKindSchema>;

export const DealerActivityKindSchema = z.enum([
  ...DealerContactKindSchema.options,
  'CREATED',
  'IMPORTED',
  'EDITED',
  'ASSIGNED',
  'FILE_ADDED',
  'FILE_REMOVED',
]);
export type DealerActivityKind = z.infer<typeof DealerActivityKindSchema>;

export const DealerTeamMemberDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  /** Only admins see phone numbers of the team. */
  phone: z.string().nullable(),
  active: z.boolean(),
});
export type DealerTeamMemberDto = z.infer<typeof DealerTeamMemberDtoSchema>;

export const DealerPortalMeDtoSchema = z.object({
  name: z.string(),
  /** The caller's own team entry; null for staff who are not on the calling team. */
  memberId: z.string().uuid().nullable(),
  canManageTeam: z.boolean(),
});
export type DealerPortalMeDto = z.infer<typeof DealerPortalMeDtoSchema>;

export const DealerDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  district: z.string(),
  /** Town or area used by the place filter, taken from the end of the address. */
  locality: z.string().nullable(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  altPhones: z.array(z.string()),
  whatsapp: z.string().nullable(),
  email: z.string().nullable(),
  websiteUrl: z.string().nullable(),
  source: DealerSourceSchema,
  stage: DealerStageSchema,
  catalogStatus: DealerCatalogStatusSchema,
  callbackAt: z.string().datetime().nullable(),
  lastContactedAt: z.string().datetime().nullable(),
  assignee: z.object({ id: z.string().uuid(), name: z.string() }).nullable(),
  notes: z.string().nullable(),
  fileCount: z.number().int().nonnegative(),
  version: z.number().int().positive(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type DealerDto = z.infer<typeof DealerDtoSchema>;

export const DealerActivityDtoSchema = z.object({
  id: z.string().uuid(),
  kind: DealerActivityKindSchema,
  fromStage: DealerStageSchema.nullable(),
  toStage: DealerStageSchema.nullable(),
  note: z.string().nullable(),
  actorName: z.string(),
  createdAt: z.string().datetime(),
});
export type DealerActivityDto = z.infer<typeof DealerActivityDtoSchema>;

export const DealerFileDtoSchema = z.object({
  id: z.string().uuid(),
  isCatalog: z.boolean(),
  name: z.string(),
  /** Set for links (Google Sheet, Drive, website); uploaded files use `/url` to download. */
  linkUrl: z.string().nullable(),
  contentType: z.string().nullable(),
  sizeBytes: z.number().int().nonnegative().nullable(),
  addedByName: z.string(),
  createdAt: z.string().datetime(),
});
export type DealerFileDto = z.infer<typeof DealerFileDtoSchema>;

export const DealerDetailDtoSchema = DealerDtoSchema.extend({
  /** Sheet columns that have no field of their own, kept as they were. */
  sheetData: z.record(z.string()).nullable(),
  activities: z.array(DealerActivityDtoSchema),
  files: z.array(DealerFileDtoSchema),
});
export type DealerDetailDto = z.infer<typeof DealerDetailDtoSchema>;

const booleanParam = z.enum(['true', 'false']).transform((value) => value === 'true');

export const DealerFilterQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  district: z.string().trim().max(80).optional(),
  locality: z.string().trim().max(120).optional(),
  stage: DealerStageSchema.optional(),
  catalogStatus: DealerCatalogStatusSchema.optional(),
  /** A team member, or `none` for dealers nobody is assigned to. */
  assigneeId: z.union([z.string().uuid(), z.literal('none')]).optional(),
  importId: z.string().uuid().optional(),
  /** Callback time has passed, or is later today (India time). */
  callbackDue: booleanParam.optional(),
  /** Dealers found on the map are left out unless asked for: most have no phone number. */
  includeMapFinds: booleanParam.optional(),
});
export type DealerFilterQuery = z.infer<typeof DealerFilterQuerySchema>;

export const ListDealersQuerySchema = DealerFilterQuerySchema.extend({
  sort: z.enum(['name', 'recent', 'callback']).default('name'),
  limit: z.coerce.number().int().min(1).max(50).default(50),
  cursor: z.string().min(1).max(64).optional(),
});
export type ListDealersQuery = z.input<typeof ListDealersQuerySchema>;

export const PaginatedDealersSchema = z.object({
  data: z.array(DealerDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
    total: z.number().int().nonnegative(),
  }),
});

const FacetSchema = z.array(
  z.object({ value: z.string(), count: z.number().int().nonnegative() }),
);

/** Counts for the filter bar. Each group ignores its own filter, so other choices stay visible. */
export const DealerFacetsDtoSchema = z.object({
  stages: z.record(DealerStageSchema, z.number().int().nonnegative()),
  districts: FacetSchema,
  localities: FacetSchema,
  catalogStatuses: z.record(DealerCatalogStatusSchema, z.number().int().nonnegative()),
  callbackDue: z.number().int().nonnegative(),
  mapFinds: z.number().int().nonnegative(),
});
export type DealerFacetsDto = z.infer<typeof DealerFacetsDtoSchema>;

const phone = z
  .string()
  .trim()
  .regex(E164_PHONE_REGEX, 'Use the full number with country code, for example +919876543210');
const optionalText = (max: number) => z.string().trim().min(1).max(max).nullable();

/** Accepts http(s) only, so a saved link can never run a script when it is clicked. */
const webUrl = z
  .string()
  .trim()
  .url()
  .max(2000)
  .refine((value) => /^https?:\/\//i.test(value), 'Link must start with http:// or https://');

const DealerFieldsSchema = z.object({
  name: z.string().trim().min(2).max(160),
  district: z.string().trim().min(2).max(80),
  locality: optionalText(120),
  address: optionalText(400),
  phone: phone.nullable(),
  altPhones: z.array(phone).max(10),
  whatsapp: phone.nullable(),
  email: z.string().trim().email().max(200).nullable(),
  websiteUrl: webUrl.nullable(),
  notes: optionalText(4000),
  assigneeId: z.string().uuid().nullable(),
});

export const CreateDealerBodySchema = DealerFieldsSchema.partial().required({
  name: true,
  district: true,
});
export type CreateDealerBody = z.infer<typeof CreateDealerBodySchema>;

export const UpdateDealerBodySchema = DealerFieldsSchema.partial().extend({
  version: z.number().int().positive(),
});
export type UpdateDealerBody = z.infer<typeof UpdateDealerBodySchema>;

/** One call, message, visit or note, with the status change that came out of it. */
export const LogDealerContactBodySchema = z
  .object({
    kind: DealerContactKindSchema,
    stage: DealerStageSchema.optional(),
    catalogStatus: DealerCatalogStatusSchema.optional(),
    callbackAt: z.string().datetime({ offset: true }).nullable().optional(),
    note: z.string().trim().min(1).max(2000).optional(),
    version: z.number().int().positive(),
  })
  .refine((body) => body.kind !== 'NOTE' || body.note || body.stage || body.catalogStatus, {
    message: 'Write a note or change the status',
    path: ['note'],
  });
export type LogDealerContactBody = z.infer<typeof LogDealerContactBodySchema>;

export const AssignDealersBodySchema = z.object({
  dealerIds: z.array(z.string().uuid()).min(1).max(200),
  assigneeId: z.string().uuid().nullable(),
});
export type AssignDealersBody = z.infer<typeof AssignDealersBodySchema>;

export const AssignDealersResultDtoSchema = z.object({
  updated: z.number().int().nonnegative(),
});

// ---------------------------------------------------------------------------
// Files and links
// ---------------------------------------------------------------------------

export const CreateDealerFileBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  contentType: z.enum(DEALER_FILE_CONTENT_TYPES),
  sizeBytes: z.number().int().positive().max(DEALER_FILE_MAX_BYTES),
  isCatalog: z.boolean(),
});
export type CreateDealerFileBody = z.infer<typeof CreateDealerFileBodySchema>;

/** PUT the file to `uploadUrl` with these headers, then call `/complete`. */
export const DealerFileUploadDtoSchema = z.object({
  fileId: z.string().uuid(),
  uploadUrl: z.string().url(),
  headers: z.record(z.string()),
});
export type DealerFileUploadDto = z.infer<typeof DealerFileUploadDtoSchema>;

export const AddDealerLinkBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  linkUrl: webUrl,
  isCatalog: z.boolean(),
});
export type AddDealerLinkBody = z.infer<typeof AddDealerLinkBodySchema>;

export const DealerFileUrlDtoSchema = z.object({ url: z.string().url() });
export type DealerFileUrlDto = z.infer<typeof DealerFileUrlDtoSchema>;

// ---------------------------------------------------------------------------
// Sheet import
// ---------------------------------------------------------------------------

const cell = z.string().max(1000).optional();

/** One sheet row after the portal matched its columns. Values are still as typed in the sheet. */
export const DealerImportRowSchema = z.object({
  rowNumber: z.number().int().positive(),
  name: cell,
  district: cell,
  address: cell,
  phone: cell,
  altPhone: cell,
  whatsapp: cell,
  email: cell,
  websiteUrl: cell,
  notes: cell,
  /** Columns without a match, kept with the dealer. */
  extra: z.record(z.string().max(1000)).optional(),
});
export type DealerImportRow = z.infer<typeof DealerImportRowSchema>;

export const ImportDealersBodySchema = z.object({
  fileName: z.string().trim().min(1).max(200),
  rows: z.array(DealerImportRowSchema).min(1).max(DEALER_IMPORT_MAX_ROWS),
});
export type ImportDealersBody = z.infer<typeof ImportDealersBodySchema>;

/**
 * NEW: will be added. UPDATE: already in the list, blanks get filled, nothing is overwritten.
 * SAME: already in the list, nothing to add. DUPLICATE: repeats an earlier row of this sheet.
 * INVALID: cannot be added until the sheet is fixed.
 */
export const DealerImportOutcomeSchema = z.enum(['NEW', 'UPDATE', 'SAME', 'DUPLICATE', 'INVALID']);
export type DealerImportOutcome = z.infer<typeof DealerImportOutcomeSchema>;

export const DealerImportRowResultSchema = z.object({
  rowNumber: z.number().int().positive(),
  outcome: DealerImportOutcomeSchema,
  name: z.string(),
  district: z.string().nullable(),
  locality: z.string().nullable(),
  phone: z.string().nullable(),
  /** Plain sentences: why a row is invalid, or what to check on one that is fine to add. */
  messages: z.array(z.string()),
});
export type DealerImportRowResult = z.infer<typeof DealerImportRowResultSchema>;

export const DealerImportPreviewDtoSchema = z.object({
  counts: z.record(DealerImportOutcomeSchema, z.number().int().nonnegative()),
  rows: z.array(DealerImportRowResultSchema),
});
export type DealerImportPreviewDto = z.infer<typeof DealerImportPreviewDtoSchema>;

export const DealerImportDtoSchema = z.object({
  id: z.string().uuid(),
  fileName: z.string(),
  createdByName: z.string(),
  createdAt: z.string().datetime(),
  createdCount: z.number().int().nonnegative(),
  updatedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  undoneAt: z.string().datetime().nullable(),
});
export type DealerImportDto = z.infer<typeof DealerImportDtoSchema>;

/** Undo removes dealers this import added, except those somebody has already worked on. */
export const UndoDealerImportResultDtoSchema = z.object({
  import: DealerImportDtoSchema,
  removed: z.number().int().nonnegative(),
  kept: z.number().int().nonnegative(),
});
export type UndoDealerImportResultDto = z.infer<typeof UndoDealerImportResultDtoSchema>;

// ---------------------------------------------------------------------------
// Team
// ---------------------------------------------------------------------------

export const CreateDealerTeamMemberBodySchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone,
});
export type CreateDealerTeamMemberBody = z.infer<typeof CreateDealerTeamMemberBodySchema>;

export const UpdateDealerTeamMemberBodySchema = z
  .object({ name: z.string().trim().min(2).max(80), active: z.boolean() })
  .partial();
export type UpdateDealerTeamMemberBody = z.infer<typeof UpdateDealerTeamMemberBodySchema>;
