import { z } from 'zod';
import {
  AgentActionKindSchema,
  AgentActionStatusSchema,
  McpScopeSchema,
} from '../enums.js';
import {
  DEFAULT_PAGE_LIMIT,
  InrAmountSchema,
  MAX_PAGE_LIMIT,
  PaginationMetaSchema,
} from '../envelopes.js';

// ============================================================================
// Human-in-the-Loop (HITL) Agent Action Inbox & Internal MCP Write Envelopes
// (Phase 2)
// ============================================================================

export const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/i;

export const PayloadDigestSchema = z
  .string()
  .regex(SHA256_HEX_REGEX, 'payloadDigest must be a 64-character SHA-256 hex digest');
export type PayloadDigest = z.infer<typeof PayloadDigestSchema>;

export const AgentActionIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type AgentActionIdParam = z.infer<typeof AgentActionIdParamSchema>;

export const AgentActionDtoSchema = z.object({
  id: z.string().uuid(),
  userId: z.string().uuid(),
  kind: AgentActionKindSchema,
  status: AgentActionStatusSchema,
  clientName: z.string().min(1).max(100).nullable(),
  tokenId: z.string().uuid().nullable().optional(),
  targetListingId: z.string().uuid().nullable().optional(),
  targetConversationId: z.string().uuid().nullable().optional(),
  summary: z.string().min(1).max(500),
  payload: z.record(z.string(), z.unknown()),
  payloadDigest: PayloadDigestSchema,
  resultSummary: z.string().max(500).nullable().optional(),
  errorMessage: z.string().max(500).nullable().optional(),
  expiresAt: z.string().datetime(),
  decidedAt: z.string().datetime().nullable().optional(),
  executedAt: z.string().datetime().nullable().optional(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});
export type AgentActionDto = z.infer<typeof AgentActionDtoSchema>;

export const AgentActionListQuerySchema = z.object({
  status: AgentActionStatusSchema.optional(),
  kind: AgentActionKindSchema.optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type AgentActionListQuery = z.infer<typeof AgentActionListQuerySchema>;

export const AgentActionListResponseSchema = z.object({
  items: z.array(AgentActionDtoSchema),
  pendingCount: z.number().int().min(0),
  pagination: PaginationMetaSchema,
});
export type AgentActionListResponse = z.infer<
  typeof AgentActionListResponseSchema
>;

export const ApproveAgentActionRequestSchema = z.object({
  amountInr: InrAmountSchema.optional(),
  priceInr: InrAmountSchema.optional(),
  payloadDigest: PayloadDigestSchema.optional(),
  note: z.string().trim().max(500).optional(),
});
export type ApproveAgentActionRequest = z.infer<
  typeof ApproveAgentActionRequestSchema
>;

export const RejectAgentActionRequestSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});
export type RejectAgentActionRequest = z.infer<
  typeof RejectAgentActionRequestSchema
>;

export const AgentActionDecisionResponseSchema = z.object({
  action: AgentActionDtoSchema,
});
export type AgentActionDecisionResponse = z.infer<
  typeof AgentActionDecisionResponseSchema
>;

// ============================================================================
// Internal Service-to-Service MCP Write Proposal Envelope
// ============================================================================

export const InternalMcpWriteRequestSchema = z.object({
  userId: z.string().uuid(),
  tokenId: z.string().uuid(),
  clientName: z.string().min(1).max(100),
  scopes: z.array(McpScopeSchema).min(1),
  kind: AgentActionKindSchema,
  idempotencyKey: z.string().min(8).max(128),
  summary: z.string().min(1).max(500),
  payload: z.record(z.string(), z.unknown()),
  payloadDigest: PayloadDigestSchema,
  targetListingId: z.string().uuid().nullable().optional(),
  targetConversationId: z.string().uuid().nullable().optional(),
  expiresInMinutes: z.number().int().min(1).max(10_080).default(1440),
});
export type InternalMcpWriteRequest = z.infer<
  typeof InternalMcpWriteRequestSchema
>;

export const InternalMcpWriteResponseSchema = z.object({
  actionId: z.string().uuid(),
  status: AgentActionStatusSchema,
  payloadDigest: PayloadDigestSchema,
  expiresAt: z.string().datetime(),
});
export type InternalMcpWriteResponse = z.infer<
  typeof InternalMcpWriteResponseSchema
>;
