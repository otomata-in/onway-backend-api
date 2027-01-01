import { z } from 'zod';
import {
  ItemConditionSchema,
  ListingStatusSchema,
  ListingTypeSchema,
  MediaStatusSchema,
} from '../enums.js';

// ============================================================================
// Listing Import Portal (docs/16_LISTING_IMPORT_PORTAL.md, DEC-002)
// Staff-only batch intake of listings whose sellers agreed to be on Sell-Ox.
// ============================================================================

export const LISTING_IMPORT_MAX_ROWS = 200;
export const LISTING_IMPORT_MAX_CONTENT_CHARS = 1_000_000;

export const ListingImportFormatSchema = z.enum(['PASTE', 'CSV', 'JSON']);
export type ListingImportFormat = z.infer<typeof ListingImportFormatSchema>;

/** Where the seller first advertised. A label only: the server never fetches it. */
export const ListingImportOriginSchema = z.enum([
  'FACEBOOK_MARKETPLACE',
  'OLX',
  'WHATSAPP',
  'OWN_WEBSITE',
  'OTHER',
]);
export type ListingImportOrigin = z.infer<typeof ListingImportOriginSchema>;

export const ListingImportPermissionSchema = z.enum([
  'SELLER_DIRECT',
  'DEALER_CATALOG',
  'LICENSED_FEED',
]);
export type ListingImportPermission = z.infer<typeof ListingImportPermissionSchema>;

export const ListingImportBatchStatusSchema = z.enum(['OPEN', 'UNDONE']);
export type ListingImportBatchStatus = z.infer<typeof ListingImportBatchStatusSchema>;

export const ListingImportItemStatusSchema = z.enum([
  'NEEDS_FIX',
  'READY',
  'REJECTED',
  'APPROVED',
  'APPLIED',
  'PUBLISHED',
  'UNDONE',
]);
export type ListingImportItemStatus = z.infer<typeof ListingImportItemStatusSchema>;

export const ListingImportOperationSchema = z.enum(['CREATE', 'UPDATE']);
export type ListingImportOperation = z.infer<typeof ListingImportOperationSchema>;

export const ListingImportIssueSchema = z.object({
  field: z.string(),
  code: z.string(),
  message: z.string(),
  severity: z.enum(['ERROR', 'WARNING']),
});
export type ListingImportIssue = z.infer<typeof ListingImportIssueSchema>;

/** One row after parsing. Loose on purpose: bad values are reported as issues, not thrown away. */
export const ListingImportRowSchema = z.object({
  externalRef: z.string().trim().min(1).max(120),
  sourceUrl: z.string().trim().max(2000).nullable(),
  categoryKey: z.string().trim().max(80),
  listingType: ListingTypeSchema,
  title: z.string().trim().max(200),
  description: z.string().trim().max(5000),
  priceInr: z.number().int().min(0).max(2_147_483_647).nullable(),
  negotiable: z.boolean(),
  condition: ItemConditionSchema.nullable(),
  attributes: z.record(z.unknown()),
  locality: z.string().trim().max(120).nullable(),
  lat: z.number().min(-90).max(90).nullable(),
  lng: z.number().min(-180).max(180).nullable(),
});
export type ListingImportRow = z.infer<typeof ListingImportRowSchema>;

const PhoneE164Schema = z.string().regex(/^\+[1-9]\d{7,14}$/);

export const CreateListingImportBodySchema = z.object({
  name: z.string().trim().min(3).max(120),
  origin: ListingImportOriginSchema,
  permission: ListingImportPermissionSchema,
  /** How and when the seller agreed, e.g. "WhatsApp reply, 31 Dec". */
  permissionNote: z.string().trim().min(10).max(1000),
  permissionConfirmed: z.literal(true),
  /** False: staff only prepare drafts and the seller publishes from their own account. */
  staffMayPublish: z.boolean(),
  /** Seller for every row that does not carry its own phone. */
  sellerPhone: PhoneE164Schema.optional(),
  format: ListingImportFormatSchema,
  content: z.string().min(1).max(LISTING_IMPORT_MAX_CONTENT_CHARS),
});
export type CreateListingImportBody = z.infer<typeof CreateListingImportBodySchema>;

export const UpdateListingImportItemBodySchema = z.object({
  expectedVersion: z.number().int().positive(),
  row: ListingImportRowSchema.omit({ externalRef: true }).partial(),
  sellerPhone: PhoneE164Schema.optional(),
});
export type UpdateListingImportItemBody = z.infer<typeof UpdateListingImportItemBodySchema>;

const ItemIdsSchema = z.array(z.string().uuid()).min(1).max(LISTING_IMPORT_MAX_ROWS);

export const DecideListingImportBodySchema = z.object({
  itemIds: ItemIdsSchema,
  decision: z.enum(['APPROVE', 'REJECT']),
  note: z.string().trim().max(500).optional(),
});
export type DecideListingImportBody = z.infer<typeof DecideListingImportBodySchema>;

/** Without `itemIds`, every eligible row in the batch is included. */
export const ListingImportSelectionBodySchema = z.object({ itemIds: ItemIdsSchema.optional() });
export type ListingImportSelectionBody = z.infer<typeof ListingImportSelectionBodySchema>;

export const PublishListingImportBodySchema = ListingImportSelectionBodySchema.extend({
  /** Staff checked that photos are the seller's originals, without another site's watermark. */
  photosConfirmed: z.literal(true),
});
export type PublishListingImportBody = z.infer<typeof PublishListingImportBodySchema>;

export const UndoListingImportBodySchema = ListingImportSelectionBodySchema.extend({
  reason: z.string().trim().min(3).max(500),
  includeListingsWithChats: z.boolean().default(false),
});
export type UndoListingImportBody = z.infer<typeof UndoListingImportBodySchema>;

export const ListingImportPhotoBodySchema = z.object({
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  sizeBytes: z.number().int().positive(),
});
export type ListingImportPhotoBody = z.infer<typeof ListingImportPhotoBodySchema>;

export const ListingImportPhotoUploadDtoSchema = z.object({
  mediaId: z.string().uuid(),
  uploadUrl: z.string().url(),
  requiredHeaders: z.record(z.string()),
});
export type ListingImportPhotoUploadDto = z.infer<typeof ListingImportPhotoUploadDtoSchema>;

export const ListingImportPhotoCompleteDtoSchema = z.object({
  mediaId: z.string().uuid(),
  status: MediaStatusSchema,
});
export type ListingImportPhotoCompleteDto = z.infer<typeof ListingImportPhotoCompleteDtoSchema>;

export const ListingImportBatchDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  origin: ListingImportOriginSchema,
  permission: ListingImportPermissionSchema,
  permissionNote: z.string(),
  staffMayPublish: z.boolean(),
  status: ListingImportBatchStatusSchema,
  totalItems: z.number().int().nonnegative(),
  /** Every item status is present, with 0 when unused. */
  counts: z.record(ListingImportItemStatusSchema, z.number().int().nonnegative()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type ListingImportBatchDto = z.infer<typeof ListingImportBatchDtoSchema>;

export const ListingImportItemDtoSchema = z.object({
  id: z.string().uuid(),
  rowNumber: z.number().int().positive(),
  version: z.number().int().positive(),
  status: ListingImportItemStatusSchema,
  operation: ListingImportOperationSchema,
  row: ListingImportRowSchema,
  seller: z.object({ id: z.string().uuid(), displayName: z.string() }).nullable(),
  /** Masked, and only while no account has been matched. */
  sellerPhoneMasked: z.string().nullable(),
  issues: z.array(ListingImportIssueSchema),
  /** Why the last apply, publish or undo did not work for this row. */
  lastError: z.string().nullable(),
  listing: z
    .object({ id: z.string().uuid(), publicCode: z.string(), status: ListingStatusSchema })
    .nullable(),
  photos: z.array(
    z.object({
      id: z.string().uuid(),
      status: MediaStatusSchema,
      thumbUrl: z.string().nullable(),
    }),
  ),
});
export type ListingImportItemDto = z.infer<typeof ListingImportItemDtoSchema>;

export const ListingImportEventDtoSchema = z.object({
  id: z.string().uuid(),
  action: z.string(),
  actorName: z.string().nullable(),
  details: z.record(z.unknown()),
  createdAt: z.string().datetime(),
});
export type ListingImportEventDto = z.infer<typeof ListingImportEventDtoSchema>;

export const ListingImportDetailDtoSchema = z.object({
  batch: ListingImportBatchDtoSchema,
  items: z.array(ListingImportItemDtoSchema),
  events: z.array(ListingImportEventDtoSchema),
});
export type ListingImportDetailDto = z.infer<typeof ListingImportDetailDtoSchema>;

/** Result of decide, apply, publish, undo and reopen. Rows fail one by one, never all together. */
export const ListingImportActionResultDtoSchema = ListingImportDetailDtoSchema.extend({
  succeededCount: z.number().int().nonnegative(),
  failures: z.array(
    z.object({
      itemId: z.string().uuid(),
      rowNumber: z.number().int().positive(),
      reason: z.string(),
    }),
  ),
});
export type ListingImportActionResultDto = z.infer<typeof ListingImportActionResultDtoSchema>;
