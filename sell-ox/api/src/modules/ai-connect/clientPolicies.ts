import {
  type AgentActionKind,
  AgentActionKindSchema,
  type McpClientApprovalRule,
  McpClientApprovalRuleSchema,
  type McpClientPolicyDto,
  McpClientPolicyDtoSchema,
  type McpScope,
  type UpsertMcpClientPolicyRequest,
  UpsertMcpClientPolicyRequestSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { PRISMA_TO_CONTRACT_MCP_SCOPE } from './service.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const DEFAULT_CLIENT_APPROVAL_RULE: McpClientApprovalRule = 'ALLOW_LOW_RISK';

const ClientIdParamSchema = z.object({
  clientId: z.string().trim().min(4).max(128),
});

export const McpClientPoliciesListResponseSchema = z.object({
  policies: z.array(McpClientPolicyDtoSchema),
});

export type McpClientPoliciesListResponse = z.infer<
  typeof McpClientPoliciesListResponseSchema
>;

function mapScope(scope: string): McpScope {
  return PRISMA_TO_CONTRACT_MCP_SCOPE[scope] ?? 'listings:read';
}

/**
 * Serializes `defaultRule` and `kindOverrides` into `OAuthConsent.autoAllowKinds` (`text[]`),
 * matching `@sellox/mcp`'s `encodeClientPolicyRules` wire format.
 */
export function serializeClientPolicyToAutoAllowKinds(
  input: UpsertMcpClientPolicyRequest,
): string[] {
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

  return tokens;
}

/**
 * Deserializes `OAuthConsent.autoAllowKinds` (`text[]`) into `{ defaultRule, kindOverrides }`,
 * matching `@sellox/mcp`'s `decodeClientPolicyRules` wire format.
 */
export function parseClientPolicyFromAutoAllowKinds(
  autoAllowKinds: readonly string[] | null | undefined,
): {
  readonly defaultRule: McpClientApprovalRule;
  readonly kindOverrides: Partial<Record<AgentActionKind, McpClientApprovalRule>>;
} {
  let defaultRule: McpClientApprovalRule = DEFAULT_CLIENT_APPROVAL_RULE;
  const kindOverrides: Partial<Record<AgentActionKind, McpClientApprovalRule>> = {};

  if (!autoAllowKinds || autoAllowKinds.length === 0) {
    return { defaultRule, kindOverrides };
  }

  for (const rawEntry of autoAllowKinds) {
    const entry = rawEntry.trim();
    if (!entry) {
      continue;
    }

    if (entry.startsWith('default:')) {
      const parsed = McpClientApprovalRuleSchema.safeParse(entry.slice('default:'.length));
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

    const legacyKind = AgentActionKindSchema.safeParse(entry);
    if (legacyKind.success) {
      kindOverrides[legacyKind.data] = 'ALLOW_LOW_RISK';
    }
  }

  return { defaultRule, kindOverrides };
}

export interface McpClientPoliciesServiceDeps {
  readonly prisma: PrismaClient;
  readonly now?: () => Date;
}

export class McpClientPoliciesService {
  private readonly prisma: PrismaClient;
  private readonly getNow: () => Date;

  constructor(deps: McpClientPoliciesServiceDeps) {
    this.prisma = deps.prisma;
    this.getNow = deps.now ?? (() => new Date());
  }

  /**
   * Lists per-client MCP approval policies (`OAuthConsent`) for the authenticated user.
   */
  public async listClientPolicies(userId: string): Promise<McpClientPoliciesListResponse> {
    const consents = await this.prisma.oAuthConsent.findMany({
      where: {
        userId,
        revokedAt: null,
        client: {
          revokedAt: null,
        },
      },
      orderBy: { updatedAt: 'desc' },
      include: {
        client: {
          select: {
            id: true,
            clientId: true,
            name: true,
          },
        },
      },
    });

    const policies: McpClientPolicyDto[] = consents.map((consent) => {
      const parsed = parseClientPolicyFromAutoAllowKinds(consent.autoAllowKinds);
      return {
        clientId: consent.client.clientId,
        clientName: consent.client.name,
        defaultRule: parsed.defaultRule,
        kindOverrides: parsed.kindOverrides,
        grantedScopes: consent.grantedScopes.map(mapScope),
        updatedAt: consent.updatedAt.toISOString(),
      };
    });

    return { policies };
  }

  /**
   * Persists or updates the per-client `OAuthConsent` approval policy (`ALWAYS_ASK`,
   * `ALLOW_LOW_RISK`, or `NEVER_ALLOW` + optional per-`AgentActionKind` overrides)
   * for the authenticated user.
   */
  public async upsertClientPolicy(
    userId: string,
    clientIdOrUuid: string,
    body: UpsertMcpClientPolicyRequest,
  ): Promise<McpClientPolicyDto> {
    const now = this.getNow();

    const client = await this.prisma.mcpClient.findFirst({
      where: {
        revokedAt: null,
        ...(UUID_RE.test(clientIdOrUuid)
          ? { OR: [{ clientId: clientIdOrUuid }, { id: clientIdOrUuid }] }
          : { clientId: clientIdOrUuid }),
      },
      select: {
        id: true,
        clientId: true,
        name: true,
        allowedScopes: true,
      },
    });

    if (!client) {
      throw new ApiHttpError('NOT_FOUND', 'MCP client not found');
    }

    const existingConsent = await this.prisma.oAuthConsent.findUnique({
      where: {
        userId_clientId: {
          userId,
          clientId: client.id,
        },
      },
      select: {
        id: true,
        revokedAt: true,
      },
    });

    if (existingConsent && existingConsent.revokedAt !== null) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Cannot update approval policy for a disconnected/revoked MCP client consent',
      );
    }

    const serializedRules = serializeClientPolicyToAutoAllowKinds(body);

    const saved = existingConsent
      ? await this.prisma.oAuthConsent.update({
          where: { id: existingConsent.id },
          data: {
            autoAllowKinds: serializedRules,
            updatedAt: now,
          },
        })
      : await this.prisma.oAuthConsent.create({
          data: {
            userId,
            clientId: client.id,
            grantedScopes: client.allowedScopes,
            autoAllowKinds: serializedRules,
            createdAt: now,
            updatedAt: now,
          },
        });

    const parsed = parseClientPolicyFromAutoAllowKinds(saved.autoAllowKinds);

    return {
      clientId: client.clientId,
      clientName: client.name,
      defaultRule: parsed.defaultRule,
      kindOverrides: parsed.kindOverrides,
      grantedScopes: saved.grantedScopes.map(mapScope),
      updatedAt: saved.updatedAt.toISOString(),
    };
  }
}

export interface McpClientPoliciesRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Fastify routes plugin for Phase 3 Per-Client MCP Approval Policies (`P3-MCP-01`):
 * - `GET /v1/me/mcp-client-policies`
 * - `PUT /v1/me/mcp-client-policies/:clientId`
 */
export const clientPoliciesRoutes: FastifyPluginAsync<
  McpClientPoliciesRoutesOptions
> = async (
  app: FastifyInstance,
  opts: McpClientPoliciesRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new McpClientPoliciesService({
    prisma: app.prisma,
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/mcp-client-policies',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['AI Connect'],
      summary: 'List per-client MCP approval policies for the authenticated user',
      response: {
        200: apiSuccessSchema(McpClientPoliciesListResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.listClientPolicies(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  for (const putPolicyUrl of [
    '/v1/me/mcp-client-policies/:clientId',
    '/v1/me/mcp-clients/:clientId/policy',
  ] as const) {
    typed.route({
      method: 'PUT',
      url: putPolicyUrl,
      config: { rateLimit: 'RATE_WRITE' },
      preHandler: [app.authenticate],
      schema: {
        tags: ['AI Connect'],
        summary: 'Create or update per-client MCP approval policy (ALWAYS_ASK | ALLOW_LOW_RISK | NEVER_ALLOW)',
        params: ClientIdParamSchema,
        body: UpsertMcpClientPolicyRequestSchema,
        response: {
          200: apiSuccessSchema(McpClientPolicyDtoSchema),
        },
      },
      handler: async (req, reply) => {
        reply.header('Cache-Control', 'no-store');
        if (!req.authUser) {
          throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
        }
        const data = await service.upsertClientPolicy(
          req.authUser.userId,
          req.params.clientId,
          req.body,
        );
        return {
          data,
          meta: { requestId: req.requestId },
        };
      },
    });
  }
};

export default clientPoliciesRoutes;
