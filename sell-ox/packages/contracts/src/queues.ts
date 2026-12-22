import { z } from 'zod';
import {
  LanguageSchema,
  MediaKindSchema,
  MediaPurposeSchema,
  ModeKeySchema,
  NotificationTypeSchema,
} from './enums.js';
import { InrAmountSchema } from './envelopes.js';

// ============================================================================
// Canonical BullMQ Queue Names (00 §10 + DEC-001 PCC-10-Queues, 04 §5.2–5.3)
// ============================================================================

export const QUEUE_NAMES = {
  // 11 Canonical 00 §10 queues
  MEDIA_PROCESS: 'media.process',
  LISTING_EMBED: 'listing.embed',
  LISTING_RISK_SCAN: 'listing.risk_scan',
  LISTING_EXPIRE: 'listing.expire',
  ALERTS_MATCH: 'alerts.match',
  ALERTS_DIGEST: 'alerts.digest',
  NOTIFICATIONS_PUSH: 'notifications.push',
  AI_LISTING_DRAFT: 'ai.listing_draft',
  INTEL_AGGREGATE: 'intel.aggregate',
  AGENT_ACTIONS_EXPIRE: 'agent_actions.expire',
  CHAT_RISK_SCAN: 'chat.risk_scan',

  // 6 DEC-001 ratified PCC-10-Queues extensions
  MEDIA_GC: 'media.gc',
  MEDIA_PURGE: 'media.purge',
  LISTING_PRICE_EVAL: 'listing.price_eval',
  OFFER_EXPIRE: 'offer.expire',
  MCP_AUDIT_ROLLUP: 'mcp.audit_rollup',
  DPDP_EXPORT: 'dpdp.export',
} as const;

export const QUEUE_NAME_VALUES = [
  QUEUE_NAMES.MEDIA_PROCESS,
  QUEUE_NAMES.LISTING_EMBED,
  QUEUE_NAMES.LISTING_RISK_SCAN,
  QUEUE_NAMES.LISTING_EXPIRE,
  QUEUE_NAMES.ALERTS_MATCH,
  QUEUE_NAMES.ALERTS_DIGEST,
  QUEUE_NAMES.NOTIFICATIONS_PUSH,
  QUEUE_NAMES.AI_LISTING_DRAFT,
  QUEUE_NAMES.INTEL_AGGREGATE,
  QUEUE_NAMES.AGENT_ACTIONS_EXPIRE,
  QUEUE_NAMES.CHAT_RISK_SCAN,
  QUEUE_NAMES.MEDIA_GC,
  QUEUE_NAMES.MEDIA_PURGE,
  QUEUE_NAMES.LISTING_PRICE_EVAL,
  QUEUE_NAMES.OFFER_EXPIRE,
  QUEUE_NAMES.MCP_AUDIT_ROLLUP,
  QUEUE_NAMES.DPDP_EXPORT,
] as const;

export const QueueNameSchema = z.enum(QUEUE_NAME_VALUES);
export type QueueName = z.infer<typeof QueueNameSchema>;

// ============================================================================
// Typed BullMQ Job Payload Schemas (04 §5.3 + 03 §8.4 + 11 §10.3)
// ============================================================================

export const MediaProcessJobPayloadSchema = z.object({
  mediaId: z.string().uuid(),
  listingId: z.string().uuid().nullable(),
  userId: z.string().uuid(),
  purpose: MediaPurposeSchema,
  objectKey: z.string().min(1),
  type: MediaKindSchema,
});
export type MediaProcessJobPayload = z.infer<
  typeof MediaProcessJobPayloadSchema
>;

export const MediaGcJobPayloadSchema = z.object({
  scheduledAtIso: z.string().datetime(),
  batchLimit: z.number().int().min(1).max(5000).default(500),
  dryRun: z.boolean().default(false),
});
export type MediaGcJobPayload = z.infer<typeof MediaGcJobPayloadSchema>;

export const MediaPurgeJobPayloadSchema = z.object({
  userId: z.string().uuid().optional(),
  listingId: z.string().uuid().optional(),
  objectKeys: z.array(z.string().min(1)).min(1),
  reason: z.enum([
    'ACCOUNT_DELETED',
    'LISTING_REMOVED',
    'MODERATION_TAKEDOWN',
  ]),
  preserveAuditHashes: z.boolean().default(false),
});
export type MediaPurgeJobPayload = z.infer<typeof MediaPurgeJobPayloadSchema>;

export const ListingEmbedJobPayloadSchema = z.object({
  listingId: z.string().uuid(),
  triggeredBy: z.enum(['PUBLISH', 'UPDATE', 'BACKFILL']),
});
export type ListingEmbedJobPayload = z.infer<
  typeof ListingEmbedJobPayloadSchema
>;

export const ListingPriceEvalJobPayloadSchema = z.object({
  listingId: z.string().uuid(),
  triggeredBy: z
    .enum(['PUBLISH', 'PRICE_UPDATE', 'ATTR_UPDATE', 'RECOMPUTE'])
    .optional(),
});
export type ListingPriceEvalJobPayload = z.infer<
  typeof ListingPriceEvalJobPayloadSchema
>;

export const ListingRiskScanJobPayloadSchema = z.object({
  listingId: z.string().uuid(),
  trigger: z.enum(['PUBLISH', 'UPDATE', 'MEDIA_READY']),
  mediaId: z.string().uuid().optional(),
});
export type ListingRiskScanJobPayload = z.infer<
  typeof ListingRiskScanJobPayloadSchema
>;

export const ListingExpireJobPayloadSchema = z.object({
  scheduledAtIso: z.string().datetime(),
  reminderLeadDays: z.number().int().min(1).max(14).default(3),
  batchLimit: z.number().int().min(1).max(5000).default(500),
});
export type ListingExpireJobPayload = z.infer<
  typeof ListingExpireJobPayloadSchema
>;

export const AlertsMatchJobPayloadSchema = z
  .object({
    listingId: z.string().uuid(),
    event: z.enum(['NEW_ACTIVE', 'PRICE_DROP']),
    oldPriceInr: InrAmountSchema.optional(),
    newPriceInr: InrAmountSchema.optional(),
  })
  .superRefine((payload, ctx) => {
    if (
      payload.event === 'PRICE_DROP' &&
      payload.oldPriceInr !== undefined &&
      payload.newPriceInr !== undefined &&
      payload.newPriceInr >= payload.oldPriceInr
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['newPriceInr'],
        message: 'PRICE_DROP requires newPriceInr < oldPriceInr',
      });
    }
  });
export type AlertsMatchJobPayload = z.infer<typeof AlertsMatchJobPayloadSchema>;

export const AlertsDigestJobPayloadSchema = z.object({
  frequency: z.enum(['DAILY', 'WEEKLY']),
  windowStartIso: z.string().datetime(),
  windowEndIso: z.string().datetime(),
});
export type AlertsDigestJobPayload = z.infer<
  typeof AlertsDigestJobPayloadSchema
>;

export const NotificationPushJobPayloadSchema = z.object({
  notificationId: z.string().uuid(),
  userId: z.string().uuid(),
  type: NotificationTypeSchema,
  templateVars: z.record(z.string(), z.union([z.string(), z.number()])),
  deepLink: z.string().startsWith('sellox://'),
  collapseKey: z.string().min(1).optional(),
  bypassQuietHours: z.boolean().default(false),
});
export type NotificationPushJobPayload = z.infer<
  typeof NotificationPushJobPayloadSchema
>;
export const NotificationsPushJobPayloadSchema =
  NotificationPushJobPayloadSchema;
export type NotificationsPushJobPayload = NotificationPushJobPayload;

export const AiListingDraftJobPayloadSchema = z.object({
  aiJobId: z.string().uuid(),
  userId: z.string().uuid(),
  mediaIds: z.array(z.string().uuid()).min(1).max(15),
  modeHint: ModeKeySchema.optional(),
  voiceTranscript: z.string().max(4000).optional(),
  language: LanguageSchema,
});
export type AiListingDraftJobPayload = z.infer<
  typeof AiListingDraftJobPayloadSchema
>;

export const IntelAggregateJobPayloadSchema = z.object({
  targetDateIso: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  modes: z.array(ModeKeySchema).optional(),
  rebuildHeatmaps: z.boolean().default(true),
});
export type IntelAggregateJobPayload = z.infer<
  typeof IntelAggregateJobPayloadSchema
>;

export const AgentActionsExpireJobPayloadSchema = z.object({
  scheduledAtIso: z.string().datetime(),
  batchLimit: z.number().int().min(1).max(5000).default(500),
});
export type AgentActionsExpireJobPayload = z.infer<
  typeof AgentActionsExpireJobPayloadSchema
>;

export const ChatRiskScanJobPayloadSchema = z.object({
  messageId: z.string().uuid(),
  conversationId: z.string().uuid(),
  senderId: z.string().uuid(),
});
export type ChatRiskScanJobPayload = z.infer<
  typeof ChatRiskScanJobPayloadSchema
>;

export const OfferExpireJobPayloadSchema = z
  .object({
    offerId: z.string().uuid().optional(),
    sweepScheduledAtIso: z.string().datetime().optional(),
  })
  .superRefine((payload, ctx) => {
    if (
      payload.offerId === undefined &&
      payload.sweepScheduledAtIso === undefined
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['offerId'],
        message:
          'OfferExpireJobPayload requires either offerId (delayed single-offer job) or sweepScheduledAtIso (periodic sweep)',
      });
    }
  });
export type OfferExpireJobPayload = z.infer<typeof OfferExpireJobPayloadSchema>;

export const McpAuditRollupJobPayloadSchema = z.object({
  utcDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  retentionDays: z.number().int().min(30).max(3650).default(180),
});
export type McpAuditRollupJobPayload = z.infer<
  typeof McpAuditRollupJobPayloadSchema
>;

export const DpdpExportJobPayloadSchema = z.object({
  exportJobId: z.string().uuid(),
  userId: z.string().uuid(),
  requestedAtIso: z.string().datetime(),
  language: LanguageSchema.default('en'),
});
export type DpdpExportJobPayload = z.infer<typeof DpdpExportJobPayloadSchema>;

// ============================================================================
// Queue -> Payload Schema Registry & Helper
// ============================================================================

export const QUEUE_PAYLOAD_SCHEMAS = {
  [QUEUE_NAMES.MEDIA_PROCESS]: MediaProcessJobPayloadSchema,
  [QUEUE_NAMES.MEDIA_GC]: MediaGcJobPayloadSchema,
  [QUEUE_NAMES.MEDIA_PURGE]: MediaPurgeJobPayloadSchema,
  [QUEUE_NAMES.LISTING_EMBED]: ListingEmbedJobPayloadSchema,
  [QUEUE_NAMES.LISTING_PRICE_EVAL]: ListingPriceEvalJobPayloadSchema,
  [QUEUE_NAMES.LISTING_RISK_SCAN]: ListingRiskScanJobPayloadSchema,
  [QUEUE_NAMES.LISTING_EXPIRE]: ListingExpireJobPayloadSchema,
  [QUEUE_NAMES.ALERTS_MATCH]: AlertsMatchJobPayloadSchema,
  [QUEUE_NAMES.ALERTS_DIGEST]: AlertsDigestJobPayloadSchema,
  [QUEUE_NAMES.NOTIFICATIONS_PUSH]: NotificationPushJobPayloadSchema,
  [QUEUE_NAMES.AI_LISTING_DRAFT]: AiListingDraftJobPayloadSchema,
  [QUEUE_NAMES.INTEL_AGGREGATE]: IntelAggregateJobPayloadSchema,
  [QUEUE_NAMES.AGENT_ACTIONS_EXPIRE]: AgentActionsExpireJobPayloadSchema,
  [QUEUE_NAMES.CHAT_RISK_SCAN]: ChatRiskScanJobPayloadSchema,
  [QUEUE_NAMES.OFFER_EXPIRE]: OfferExpireJobPayloadSchema,
  [QUEUE_NAMES.MCP_AUDIT_ROLLUP]: McpAuditRollupJobPayloadSchema,
  [QUEUE_NAMES.DPDP_EXPORT]: DpdpExportJobPayloadSchema,
} as const;

export type QueuePayloadMap = {
  [K in QueueName]: z.infer<(typeof QUEUE_PAYLOAD_SCHEMAS)[K]>;
};

export function parseQueueJobPayload<K extends QueueName>(
  queue: K,
  payload: unknown,
): QueuePayloadMap[K] {
  return QUEUE_PAYLOAD_SCHEMAS[queue].parse(payload) as QueuePayloadMap[K];
}
