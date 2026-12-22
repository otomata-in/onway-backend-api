/**
 * Phase 3 Per-Client & PAT Scope MCP Approval Policy Engine (`P3-MCP-01`, `01 US-14.06`, `05 §3.2`, `05 §6.3`).
 *
 * Pure TypeScript / Node 22 module — zero Fastify or BullMQ imports.
 *
 * Policy Rules (`McpClientApprovalRule`):
 *   - `NEVER_ALLOW`: Reject immediately with `403 FORBIDDEN` / MCP structured forbidden error
 *                    BEFORE creating any `AgentAction` row or mutating via internal bridge.
 *   - `ALWAYS_ASK`:  Force even low-risk write tools (`create_listing_draft`, `create_listing_drafts`,
 *                    `save_search`, `watch_listing`) through HITL `APPROVAL_REQUIRED` `AgentAction`
 *                    (Mode A In-App Approval, disabling inline auto-confirm).
 *   - `ALLOW_LOW_RISK`: Allow direct execution ONLY for low-risk private write tools; public,
 *                    counterparty, or financial actions (`PUBLISH_LISTING`, `UPDATE_LISTING`,
 *                    `MARK_SOLD`, `RENEW_LISTING`, `SEND_OFFER`, `ASK_QUESTION`, `SEND_MESSAGE`)
 *                    remain strictly gated by HITL `APPROVAL_REQUIRED` (`05 §6.3` hard safety ceiling).
 */

import {
  type AgentActionKind,
  AgentActionKindSchema,
  type McpClientApprovalRule,
  McpClientApprovalRuleSchema,
  type McpScope,
} from '@sellox/contracts';
import {
  McpHttpError,
  type McpPrincipal,
  normalizeMcpScopes,
} from './patAuth.js';
import {
  type McpToolCallResult,
  buildMcpToolErrorResult,
} from '../transport/streamableHttp.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DEFAULT_MCP_CLIENT_APPROVAL_RULE: McpClientApprovalRule = 'ALLOW_LOW_RISK';

/**
 * Low-risk private write tools that execute directly under `ALLOW_LOW_RISK`
 * and escalate to HITL `APPROVAL_REQUIRED` under `ALWAYS_ASK`.
 */
export const LOW_RISK_MCP_WRITE_TOOLS = Object.freeze([
  'create_listing_draft',
  'create_listing_drafts',
  'save_search',
  'watch_listing',
] as const);

export type LowRiskMcpWriteTool = (typeof LOW_RISK_MCP_WRITE_TOOLS)[number];

/**
 * Immutable HITL safety ceiling (`05 §6.3`): these public/counterparty/financial action kinds
 * can NEVER execute directly without explicit HITL `AgentAction` approval, even when a client
 * policy is `ALLOW_LOW_RISK`.
 */
export const HARD_HITL_SAFETY_CEILING_KINDS: ReadonlySet<AgentActionKind> = new Set<AgentActionKind>([
  'PUBLISH_LISTING',
  'UPDATE_LISTING',
  'MARK_SOLD',
  'RENEW_LISTING',
  'SEND_OFFER',
  'ASK_QUESTION',
  'SEND_MESSAGE',
]);

export interface EncodedClientPolicyRules {
  readonly defaultRule: McpClientApprovalRule;
  readonly kindOverrides: Partial<Record<AgentActionKind, McpClientApprovalRule>>;
  readonly toolOverrides: Record<string, McpClientApprovalRule>;
}

/**
 * Deterministically serializes `defaultRule`, `kindOverrides`, and optional `toolOverrides`
 * into `OAuthConsent.autoAllowKinds` (`text[]`) without requiring schema migrations.
 */
export function encodeClientPolicyRules(input: {
  readonly defaultRule: McpClientApprovalRule;
  readonly kindOverrides?: Partial<Record<AgentActionKind, McpClientApprovalRule>>;
  readonly toolOverrides?: Readonly<Record<string, McpClientApprovalRule>>;
}): string[] {
  const defaultRule = McpClientApprovalRuleSchema.parse(input.defaultRule);
  const tokens: string[] = [`default:${defaultRule}`];

  if (input.kindOverrides) {
    const sortedKinds = Object.keys(input.kindOverrides).sort();
    for (const rawKind of sortedKinds) {
      const parsedKind = AgentActionKindSchema.safeParse(rawKind);
      const parsedRule = McpClientApprovalRuleSchema.safeParse(
        input.kindOverrides[rawKind as AgentActionKind],
      );
      if (parsedKind.success && parsedRule.success) {
        tokens.push(`kind:${parsedKind.data}:${parsedRule.data}`);
      }
    }
  }

  if (input.toolOverrides) {
    const sortedTools = Object.keys(input.toolOverrides).sort();
    for (const toolName of sortedTools) {
      const trimmedTool = toolName.trim();
      const parsedRule = McpClientApprovalRuleSchema.safeParse(input.toolOverrides[toolName]);
      if (trimmedTool.length > 0 && parsedRule.success) {
        tokens.push(`tool:${trimmedTool}:${parsedRule.data}`);
      }
    }
  }

  return tokens;
}

/**
 * Deserializes `OAuthConsent.autoAllowKinds` (`text[]`) back into typed approval rules,
 * preserving backward compatibility with legacy bare `AgentActionKind` entries.
 */
export function decodeClientPolicyRules(
  autoAllowKinds: readonly string[] | null | undefined,
): EncodedClientPolicyRules {
  let defaultRule: McpClientApprovalRule = DEFAULT_MCP_CLIENT_APPROVAL_RULE;
  const kindOverrides: Partial<Record<AgentActionKind, McpClientApprovalRule>> = {};
  const toolOverrides: Record<string, McpClientApprovalRule> = {};

  if (!autoAllowKinds || autoAllowKinds.length === 0) {
    return { defaultRule, kindOverrides, toolOverrides };
  }

  for (const rawEntry of autoAllowKinds) {
    const entry = rawEntry.trim();
    if (!entry) {
      continue;
    }

    if (entry.startsWith('default:')) {
      const candidate = entry.slice('default:'.length);
      const parsed = McpClientApprovalRuleSchema.safeParse(candidate);
      if (parsed.success) {
        defaultRule = parsed.data;
      }
      continue;
    }

    if (entry.startsWith('kind:')) {
      const parts = entry.split(':');
      if (parts.length === 3) {
        const parsedKind = AgentActionKindSchema.safeParse(parts[1]);
        const parsedRule = McpClientApprovalRuleSchema.safeParse(parts[2]);
        if (parsedKind.success && parsedRule.success) {
          kindOverrides[parsedKind.data] = parsedRule.data;
        }
      }
      continue;
    }

    if (entry.startsWith('tool:')) {
      const parts = entry.split(':');
      if (parts.length === 3 && parts[1]) {
        const parsedRule = McpClientApprovalRuleSchema.safeParse(parts[2]);
        if (parsedRule.success) {
          toolOverrides[parts[1]] = parsedRule.data;
        }
      }
      continue;
    }

    // Legacy bare `AgentActionKind` string (e.g. "RENEW_LISTING")
    const legacyKind = AgentActionKindSchema.safeParse(entry);
    if (legacyKind.success) {
      kindOverrides[legacyKind.data] = 'ALLOW_LOW_RISK';
    }
  }

  return { defaultRule, kindOverrides, toolOverrides };
}

export interface ClientPolicyRecord {
  readonly userId: string;
  readonly clientId: string;
  readonly clientName?: string;
  readonly defaultRule: McpClientApprovalRule;
  readonly kindOverrides?: Partial<Record<AgentActionKind, McpClientApprovalRule>>;
  readonly toolOverrides?: Readonly<Record<string, McpClientApprovalRule>>;
  readonly grantedScopes?: readonly McpScope[];
  readonly revokedAt?: Date | null;
  readonly updatedAt?: Date;
}

export interface ClientPolicyLookupQuery {
  readonly userId: string;
  readonly clientId: string | null;
  readonly tokenId: string | null;
}

export interface ClientPolicyRepository {
  findPolicy(query: ClientPolicyLookupQuery): Promise<ClientPolicyRecord | null>;
}

/**
 * In-memory `ClientPolicyRepository` for unit/integration tests and local overrides.
 * Supports keying by `(userId, clientId)`, `clientId` wildcard (`*:<clientId>`),
 * `(userId, pat:<tokenId>)`, or user-wide default (`<userId>:*`).
 */
export class InMemoryClientPolicyRepository implements ClientPolicyRepository {
  private readonly records = new Map<string, ClientPolicyRecord>();

  public upsertPolicy(record: ClientPolicyRecord): void {
    this.records.set(`${record.userId}:${record.clientId}`, record);
  }

  public setGlobalClientPolicy(
    clientId: string,
    policy: Omit<ClientPolicyRecord, 'userId' | 'clientId'>,
  ): void {
    this.records.set(`*:${clientId}`, {
      userId: '*',
      clientId,
      ...policy,
    });
  }

  public setUserDefaultPolicy(
    userId: string,
    policy: Omit<ClientPolicyRecord, 'userId' | 'clientId'>,
  ): void {
    this.records.set(`${userId}:*`, {
      userId,
      clientId: '*',
      ...policy,
    });
  }

  public clear(): void {
    this.records.clear();
  }

  public async findPolicy(query: ClientPolicyLookupQuery): Promise<ClientPolicyRecord | null> {
    if (query.clientId) {
      const exact = this.records.get(`${query.userId}:${query.clientId}`);
      if (exact) {
        return exact;
      }
      const globalClient = this.records.get(`*:${query.clientId}`);
      if (globalClient) {
        return globalClient;
      }
    }

    if (query.tokenId) {
      const byToken =
        this.records.get(`${query.userId}:pat:${query.tokenId}`) ??
        this.records.get(`*:pat:${query.tokenId}`);
      if (byToken) {
        return byToken;
      }
    }

    return this.records.get(`${query.userId}:*`) ?? this.records.get('*:*') ?? null;
  }
}

export interface PrismaOAuthConsentRowLike {
  readonly userId: string;
  readonly clientId: string;
  readonly grantedScopes: readonly string[];
  readonly autoAllowKinds: readonly string[];
  readonly revokedAt: Date | null;
  readonly updatedAt: Date;
  readonly client: {
    readonly id: string;
    readonly clientId: string;
    readonly name: string;
    readonly revokedAt: Date | null;
  };
}

export interface PrismaOAuthConsentDelegateLike {
  oAuthConsent: {
    findFirst(args: {
      where: Record<string, unknown>;
      orderBy?: Record<string, 'asc' | 'desc'>;
      include: {
        client: {
          select: {
            id: true;
            clientId: true;
            name: true;
            revokedAt: true;
          };
        };
      };
    }): Promise<PrismaOAuthConsentRowLike | null>;
  };
}

/**
 * Prisma-backed `ClientPolicyRepository` reading `OAuthConsent` (`oauth_consents`) + `McpClient`.
 */
export function createPrismaClientPolicyRepository(
  db: PrismaOAuthConsentDelegateLike,
): ClientPolicyRepository {
  return {
    async findPolicy(query: ClientPolicyLookupQuery): Promise<ClientPolicyRecord | null> {
      if (!query.clientId) {
        return null;
      }

      const clientMatchClauses: Record<string, unknown>[] = [
        { client: { clientId: query.clientId } },
      ];
      if (UUID_RE.test(query.clientId)) {
        clientMatchClauses.unshift({ clientId: query.clientId });
      }

      const row = await db.oAuthConsent.findFirst({
        where: {
          userId: query.userId,
          OR: clientMatchClauses,
        },
        orderBy: { updatedAt: 'desc' },
        include: {
          client: {
            select: {
              id: true,
              clientId: true,
              name: true,
              revokedAt: true,
            },
          },
        },
      });

      if (!row) {
        return null;
      }

      const decoded = decodeClientPolicyRules(row.autoAllowKinds);
      const effectiveRevokedAt = row.revokedAt ?? row.client.revokedAt;

      return {
        userId: row.userId,
        clientId: row.client.clientId,
        clientName: row.client.name,
        defaultRule: decoded.defaultRule,
        kindOverrides: decoded.kindOverrides,
        toolOverrides: decoded.toolOverrides,
        grantedScopes: normalizeMcpScopes(row.grantedScopes),
        revokedAt: effectiveRevokedAt,
        updatedAt: row.updatedAt,
      };
    },
  };
}

export interface ResolvedClientPolicy {
  readonly clientId: string | null;
  readonly defaultRule: McpClientApprovalRule;
  readonly kindOverrides: Partial<Record<AgentActionKind, McpClientApprovalRule>>;
  readonly toolOverrides: Readonly<Record<string, McpClientApprovalRule>>;
  readonly grantedScopes: readonly McpScope[] | null;
  readonly revoked: boolean;
  readonly source: 'anonymous' | 'oauth_consent' | 'pat_scope_default';
}

export type ClientPolicyDecision =
  | {
      readonly allowed: false;
      readonly decision: 'DENY_FORBIDDEN';
      readonly statusCode: 403;
      readonly effectiveRule: 'NEVER_ALLOW';
      readonly reason: string;
      readonly errorResult: McpToolCallResult;
    }
  | {
      readonly allowed: true;
      readonly decision: 'REQUIRE_APPROVAL';
      readonly statusCode: 202;
      readonly effectiveRule: 'ALWAYS_ASK' | 'ALLOW_LOW_RISK';
      readonly disableInlineElicitation: boolean;
    }
  | {
      readonly allowed: true;
      readonly decision: 'ALLOW_DIRECT';
      readonly statusCode: 200;
      readonly effectiveRule: 'ALLOW_LOW_RISK';
      readonly disableInlineElicitation: false;
    };

export interface EvaluateToolPolicyParams {
  readonly principal: McpPrincipal;
  readonly toolName: string;
  readonly riskTier: 'LOW_RISK' | 'HIGH_RISK';
  readonly actionKind?: AgentActionKind;
  readonly requiredScopes?: readonly McpScope[];
  readonly requestId: string;
}

export interface ClientPolicyResolverOptions {
  readonly repository?: ClientPolicyRepository;
  readonly fallbackDefaultRule?: McpClientApprovalRule;
}

export class ClientPolicyResolver {
  private readonly repository: ClientPolicyRepository | undefined;
  private readonly fallbackDefaultRule: McpClientApprovalRule;

  constructor(options: ClientPolicyResolverOptions = {}) {
    this.repository = options.repository;
    this.fallbackDefaultRule = options.fallbackDefaultRule ?? DEFAULT_MCP_CLIENT_APPROVAL_RULE;
  }

  public async resolvePolicy(principal: McpPrincipal): Promise<ResolvedClientPolicy> {
    if (principal.kind === 'ANONYMOUS' || !principal.userId) {
      return {
        clientId: null,
        defaultRule: 'NEVER_ALLOW',
        kindOverrides: {},
        toolOverrides: {},
        grantedScopes: [],
        revoked: false,
        source: 'anonymous',
      };
    }

    const record = this.repository
      ? await this.repository.findPolicy({
          userId: principal.userId,
          clientId: principal.clientId,
          tokenId: principal.tokenId,
        })
      : null;

    if (!record) {
      return {
        clientId: principal.clientId,
        defaultRule: this.fallbackDefaultRule,
        kindOverrides: {},
        toolOverrides: {},
        grantedScopes: null,
        revoked: false,
        source: 'pat_scope_default',
      };
    }

    const isRevoked = record.revokedAt !== undefined && record.revokedAt !== null;

    return {
      clientId: record.clientId,
      defaultRule: isRevoked ? 'NEVER_ALLOW' : record.defaultRule,
      kindOverrides: record.kindOverrides ?? {},
      toolOverrides: record.toolOverrides ?? {},
      grantedScopes: record.grantedScopes ?? null,
      revoked: isRevoked,
      source: 'oauth_consent',
    };
  }

  public async evaluateToolCall(params: EvaluateToolPolicyParams): Promise<ClientPolicyDecision> {
    const { principal, toolName, riskTier, actionKind, requiredScopes, requestId } = params;

    // 1. Verify principal PAT/OAuth token carries required scopes
    if (requiredScopes && requiredScopes.length > 0) {
      for (const reqScope of requiredScopes) {
        if (!principal.scopes.includes(reqScope)) {
          const reason = `Tool "${toolName}" is blocked: missing required scope "${reqScope}".`;
          return this.buildForbiddenDecision(reason, toolName, principal.clientId, requestId);
        }
      }
    }

    const policy = await this.resolvePolicy(principal);

    // 2. Immediately block revoked OAuth consents
    if (policy.revoked) {
      const reason = `MCP client "${policy.clientId ?? principal.clientName}" consent has been revoked.`;
      return this.buildForbiddenDecision(reason, toolName, policy.clientId, requestId);
    }

    // 3. Enforce OAuthConsent grantedScopes intersection when present
    if (policy.grantedScopes !== null && requiredScopes && requiredScopes.length > 0) {
      for (const reqScope of requiredScopes) {
        if (!policy.grantedScopes.includes(reqScope)) {
          const reason = `MCP client "${policy.clientId ?? principal.clientName}" does not hold granted consent scope "${reqScope}" for "${toolName}".`;
          return this.buildForbiddenDecision(reason, toolName, policy.clientId, requestId);
        }
      }
    }

    // 4. Resolve effective rule: tool override > actionKind override > client defaultRule
    const toolOverride = policy.toolOverrides[toolName];
    const kindOverride = actionKind ? policy.kindOverrides[actionKind] : undefined;
    const effectiveRule: McpClientApprovalRule =
      toolOverride ?? kindOverride ?? policy.defaultRule;

    // 5. NEVER_ALLOW rejects immediately with 403 FORBIDDEN without creating any AgentAction
    if (effectiveRule === 'NEVER_ALLOW') {
      const clientLabel = policy.clientId ?? principal.clientId ?? principal.clientName;
      const reason = `Tool "${toolName}" is blocked by NEVER_ALLOW approval policy for client "${clientLabel}".`;
      return this.buildForbiddenDecision(reason, toolName, policy.clientId ?? principal.clientId, requestId);
    }

    // 6. ALWAYS_ASK forces even low-risk write tools through Mode A HITL AgentAction
    if (effectiveRule === 'ALWAYS_ASK') {
      return {
        allowed: true,
        decision: 'REQUIRE_APPROVAL',
        statusCode: 202,
        effectiveRule: 'ALWAYS_ASK',
        disableInlineElicitation: true,
      };
    }

    // 7. ALLOW_LOW_RISK: enforce immutable hard safety ceiling on high-risk / public actions
    const isHardHitlCeiling =
      riskTier === 'HIGH_RISK' ||
      (actionKind !== undefined && HARD_HITL_SAFETY_CEILING_KINDS.has(actionKind));

    if (isHardHitlCeiling) {
      return {
        allowed: true,
        decision: 'REQUIRE_APPROVAL',
        statusCode: 202,
        effectiveRule: 'ALLOW_LOW_RISK',
        disableInlineElicitation: false,
      };
    }

    return {
      allowed: true,
      decision: 'ALLOW_DIRECT',
      statusCode: 200,
      effectiveRule: 'ALLOW_LOW_RISK',
      disableInlineElicitation: false,
    };
  }

  /**
   * Throws `McpHttpError('FORBIDDEN', 403, ...)` when the evaluated policy is `NEVER_ALLOW`,
   * otherwise returns the permitted `REQUIRE_APPROVAL` or `ALLOW_DIRECT` decision.
   */
  public async assertToolPolicyOrThrow(
    params: EvaluateToolPolicyParams,
  ): Promise<Exclude<ClientPolicyDecision, { readonly allowed: false }>> {
    const decision = await this.evaluateToolCall(params);
    if (!decision.allowed) {
      throw new McpHttpError('FORBIDDEN', 403, decision.reason);
    }
    return decision;
  }

  private buildForbiddenDecision(
    reason: string,
    toolName: string,
    clientId: string | null,
    requestId: string,
  ): ClientPolicyDecision {
    return {
      allowed: false,
      decision: 'DENY_FORBIDDEN',
      statusCode: 403,
      effectiveRule: 'NEVER_ALLOW',
      reason,
      errorResult: buildMcpToolErrorResult({
        code: 'FORBIDDEN',
        message: reason,
        details: {
          statusCode: 403,
          policyRule: 'NEVER_ALLOW',
          toolName,
          clientId,
        },
        requestId,
      }),
    };
  }
}

export function createClientPolicyResolver(
  options: ClientPolicyResolverOptions = {},
): ClientPolicyResolver {
  return new ClientPolicyResolver(options);
}
