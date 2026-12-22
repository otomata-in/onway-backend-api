import { z } from 'zod';
import {
  ApiTokenKindSchema,
  McpScopeSchema,
  QuotaTierSchema,
} from '../enums.js';
import { DEFAULT_PAGE_LIMIT, MAX_PAGE_LIMIT } from '../envelopes.js';
import { ErrorCodeSchema } from '../errors.js';

// ============================================================================
// AI Connect — Personal Access Tokens (`sx_pat_*`), MCP Audit Log & Status DTOs
// (00 §5, 00 §7, 00 §11, 00 §14, 00 D-13..D-14, 04 §2.12, 05 §3, 09 §9)
//
// SECURITY INVARIANT (00 D-20, AGENTS.md §4):
// - Phase 1 MCP is read-only (`listings:read`, `market:read`, `account:read`).
// - `PatTokenSummaryDtoSchema` NEVER includes `plaintextToken` or `tokenHash`;
//   only `CreatedPatTokenResponseSchema` returns `plaintextToken` ONCE upon
//   creation (`POST /v1/me/api-tokens`).
// ============================================================================

export const PHASE1_MCP_READ_SCOPES = [
  'listings:read',
  'market:read',
  'account:read',
] as const;

export const Phase1McpReadScopeSchema = z.enum(PHASE1_MCP_READ_SCOPES);
export type Phase1McpReadScope = z.infer<typeof Phase1McpReadScopeSchema>;
export const Phase1McpReadScope = Phase1McpReadScopeSchema.enum;

export const MCP_HOURLY_CALL_LIMIT_ANON = 30;
export const MCP_DAILY_CALL_LIMIT_FREE = 600;
export const MCP_DAILY_CALL_LIMIT_PRO = 10_000;
export const MCP_DAILY_EXPORT_ROWS_FREE = 2_000;
export const MCP_DAILY_EXPORT_ROWS_PRO = 20_000;
export const MAX_ACTIVE_PATS_PER_USER = 10;
export const MIN_PAT_EXPIRY_DAYS = 7;
export const MAX_PAT_EXPIRY_DAYS = 365;
export const DEFAULT_PAT_EXPIRY_DAYS = 90;

export const ApiTokenIdParamSchema = z.object({
  id: z.string().uuid(),
});
export type ApiTokenIdParam = z.infer<typeof ApiTokenIdParamSchema>;

export const CreatePatTokenBodySchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    scopes: z
      .array(Phase1McpReadScopeSchema)
      .min(1)
      .max(PHASE1_MCP_READ_SCOPES.length),
    expiresInDays: z
      .number()
      .int()
      .min(MIN_PAT_EXPIRY_DAYS)
      .max(MAX_PAT_EXPIRY_DAYS)
      .default(DEFAULT_PAT_EXPIRY_DAYS),
  })
  .superRefine((body, ctx) => {
    if (new Set(body.scopes).size !== body.scopes.length) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['scopes'],
        message: 'scopes must not contain duplicate values',
      });
    }
  });
export type CreatePatTokenBody = z.infer<typeof CreatePatTokenBodySchema>;

export const PatTokenSummaryDtoSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1).max(60),
  tokenPrefix: z.string().startsWith('sx_pat_').min(8),
  kind: ApiTokenKindSchema,
  scopes: z.array(McpScopeSchema).min(1),
  quotaTier: QuotaTierSchema,
  lastUsedAt: z.string().datetime().nullable(),
  expiresAt: z.string().datetime().nullable(),
  createdAt: z.string().datetime(),
});
export type PatTokenSummaryDto = z.infer<typeof PatTokenSummaryDtoSchema>;

export const CreatedPatTokenResponseSchema = PatTokenSummaryDtoSchema.extend({
  plaintextToken: z.string().startsWith('sx_pat_').min(20),
});
export type CreatedPatTokenResponse = z.infer<
  typeof CreatedPatTokenResponseSchema
>;

export const RevokePatTokenResponseSchema = z.object({
  revoked: z.boolean(),
});
export type RevokePatTokenResponse = z.infer<
  typeof RevokePatTokenResponseSchema
>;

export const RevokeAllPatTokensResponseSchema = z.object({
  revokedPatCount: z.number().int().min(0),
  revokedClientCount: z.number().int().min(0).default(0),
});
export type RevokeAllPatTokensResponse = z.infer<
  typeof RevokeAllPatTokensResponseSchema
>;

// ============================================================================
// MCP Audit Activity (`GET /v1/me/mcp-activity` — 04 §2.12)
// ============================================================================

export const McpAuditStatusSchema = z.enum([
  'OK',
  'APPROVAL_REQUIRED',
  'ERROR',
  'QUOTA_EXCEEDED',
  'RATE_LIMITED',
  'FORBIDDEN',
]);
export type McpAuditStatus = z.infer<typeof McpAuditStatusSchema>;
export const McpAuditStatus = McpAuditStatusSchema.enum;

export const McpActivityQuerySchema = z.object({
  tool: z.string().trim().min(1).max(80).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_LIMIT)
    .default(DEFAULT_PAGE_LIMIT),
  cursor: z.string().min(1).max(512).optional(),
});
export type McpActivityQuery = z.infer<typeof McpActivityQuerySchema>;

export const McpAuditEntryDtoSchema = z.object({
  id: z.string().uuid(),
  tool: z.string().min(1),
  clientName: z.string().min(1).nullable(),
  tokenKind: ApiTokenKindSchema.nullable(),
  scopesUsed: z.array(McpScopeSchema),
  durationMs: z.number().int().nonnegative(),
  resultCount: z.number().int().nonnegative().nullable(),
  status: McpAuditStatusSchema,
  errorCode: ErrorCodeSchema.nullable().optional(),
  createdAt: z.string().datetime(),
});
export type McpAuditEntryDto = z.infer<typeof McpAuditEntryDtoSchema>;

// ============================================================================
// MCP Server Status & Quota Meter (`GET /v1/me/mcp-status` — 04 §2.12)
// ============================================================================

export const McpServerHealthSchema = z.enum(['ONLINE', 'DEGRADED', 'OFFLINE']);
export type McpServerHealth = z.infer<typeof McpServerHealthSchema>;
export const McpServerHealth = McpServerHealthSchema.enum;

export const McpQuotaSummaryDtoSchema = z
  .object({
    tier: QuotaTierSchema,
    dailyUsed: z.number().int().min(0),
    dailyLimit: z.number().int().positive(),
    exportsUsedRows: z.number().int().min(0).default(0),
    exportsDailyLimitRows: z
      .number()
      .int()
      .nonnegative()
      .default(MCP_DAILY_EXPORT_ROWS_FREE),
    resetAt: z.string().datetime(),
  })
  .superRefine((quota, ctx) => {
    const expectedMinCap =
      quota.tier === 'PRO'
        ? MCP_DAILY_CALL_LIMIT_PRO
        : MCP_DAILY_CALL_LIMIT_FREE;
    if (quota.dailyLimit !== expectedMinCap) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['dailyLimit'],
        message: `dailyLimit for tier ${quota.tier} must be ${expectedMinCap}`,
      });
    }
  });
export type McpQuotaSummaryDto = z.infer<typeof McpQuotaSummaryDtoSchema>;

export const McpStatusDtoSchema = z.object({
  mcpEndpointUrl: z.string().url(),
  serverStatus: McpServerHealthSchema,
  oauthEnabled: z.boolean(),
  writesEnabled: z.boolean(),
  activePatCount: z.number().int().min(0),
  maxActivePatLimit: z
    .number()
    .int()
    .positive()
    .default(MAX_ACTIVE_PATS_PER_USER)
    .optional(),
  connectedOauthClientsCount: z.number().int().min(0),
  allowedScopes: z.array(McpScopeSchema).optional(),
  quota: McpQuotaSummaryDtoSchema,
});
export type McpStatusDto = z.infer<typeof McpStatusDtoSchema>;
