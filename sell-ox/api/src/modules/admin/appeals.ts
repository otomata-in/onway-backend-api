import {
  AdminAppealsListQuerySchema,
  type AdminAppealsListResponse,
  AdminAppealsListResponseSchema,
  DecideModerationAppealRequestSchema,
  type ModerationAppealDto,
  ModerationAppealDtoSchema,
  ModerationAppealIdParamSchema,
  type UserRole,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import { AppealService, type MachineContext } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  createPrismaAppealRepository,
  hydrateAppealRowToDto,
  mapAppealDomainErrorToHttp,
  mapAppealSnapshotToDto,
} from '../me/appeals.js';

export interface AdminAppealsRoutesOptions {
  readonly appealService?: AppealService;
  readonly now?: () => Date;
}

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ t: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const parsed = JSON.parse(
      Buffer.from(cursor, 'base64url').toString('utf8'),
    ) as { t?: unknown; id?: unknown };
    if (typeof parsed.t !== 'string' || typeof parsed.id !== 'string') {
      return null;
    }
    const createdAt = new Date(parsed.t);
    if (Number.isNaN(createdAt.getTime())) {
      return null;
    }
    return { createdAt, id: parsed.id };
  } catch {
    return null;
  }
}

function buildModeratorContext(
  userId: string,
  role: UserRole,
  now: Date,
): MachineContext {
  return {
    now,
    actorId: userId,
    actorRole: role,
    actorStatus: 'ACTIVE',
    actorKind: role,
    actor: {
      kind: role,
      userId,
      role,
      userStatus: 'ACTIVE',
      phoneVerified: true,
      isPro: false,
    },
  };
}

export class AdminAppealsApiService {
  private readonly prisma: PrismaClient;
  private readonly appealService: AppealService;
  private readonly getNow: () => Date;

  constructor(deps: {
    readonly prisma: PrismaClient;
    readonly appealService?: AppealService;
    readonly now?: () => Date;
  }) {
    this.prisma = deps.prisma;
    this.appealService =
      deps.appealService ??
      new AppealService({
        repo: createPrismaAppealRepository(deps.prisma),
      });
    this.getNow = deps.now ?? (() => new Date());
  }

  public async listAppeals(query: {
    readonly status?: ModerationAppealDto['status'];
    readonly targetType?: ModerationAppealDto['targetType'];
    readonly excludeModeratorId?: string;
    readonly limit: number;
    readonly cursor?: string;
  }): Promise<AdminAppealsListResponse> {
    const decoded = query.cursor ? decodeCursor(query.cursor) : null;
    if (query.cursor && !decoded) {
      throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
    }

    const actionWhere = {
      ...(query.targetType ? { targetType: query.targetType } : {}),
      ...(query.excludeModeratorId
        ? {
            OR: [
              { moderatorId: null },
              { moderatorId: { not: query.excludeModeratorId } },
            ],
          }
        : {}),
    };

    const rows = await this.prisma.moderationAppeal.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
        ...(Object.keys(actionWhere).length > 0
          ? { moderationAction: actionWhere }
          : {}),
        ...(decoded
          ? {
              OR: [
                { createdAt: { lt: decoded.createdAt } },
                { createdAt: decoded.createdAt, id: { lt: decoded.id } },
              ],
            }
          : {}),
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: query.limit + 1,
      include: {
        moderationAction: {
          select: {
            id: true,
            moderatorId: true,
            actionType: true,
            targetType: true,
            targetId: true,
            reasonCode: true,
            notes: true,
            createdAt: true,
            targetUser: {
              select: {
                status: true,
                suspendedUntil: true,
              },
            },
            bannedIdentity: {
              select: {
                expiresAt: true,
              },
            },
          },
        },
      },
    });

    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const last = pageRows[pageRows.length - 1];
    const nextCursor =
      hasMore && last ? encodeCursor(last.createdAt, last.id) : null;

    const items: ModerationAppealDto[] = [];
    for (const row of pageRows) {
      items.push(await hydrateAppealRowToDto(this.prisma, row));
    }

    return AdminAppealsListResponseSchema.parse({
      items,
      pagination: {
        cursor: query.cursor ?? null,
        nextCursor,
        hasMore,
        limit: query.limit,
      },
    });
  }

  public async decideAppeal(input: {
    readonly appealId: string;
    readonly actorUserId: string;
    readonly actorRole: UserRole;
    readonly decision: 'APPROVE_OVERTURN' | 'REJECT_UPHOLD';
    readonly reasonCode: string;
    readonly decisionNote?: string;
    readonly expectedVersion?: number;
  }): Promise<ModerationAppealDto> {
    const now = this.getNow();
    const ctx = buildModeratorContext(input.actorUserId, input.actorRole, now);

    try {
      const result = await this.appealService.decideAppeal(
        {
          appealId: input.appealId,
          decision: input.decision,
          reasonCode: input.reasonCode,
          ...(input.decisionNote !== undefined
            ? { decisionNote: input.decisionNote }
            : {}),
          ...(input.expectedVersion !== undefined
            ? { expectedVersion: input.expectedVersion }
            : {}),
        },
        ctx,
      );
      return mapAppealSnapshotToDto(result.appeal);
    } catch (err) {
      mapAppealDomainErrorToHttp(err);
    }
  }
}

/**
 * Phase 3 Admin Moderation Appeals & 4-Eyes Adjudication (`P3-API-03`, `09 §12.4`, `10 §16.4`):
 * - `GET /v1/admin/appeals` (`MODERATOR` / `ADMIN`)
 * - `POST /v1/admin/appeals/:id/decide` (`MODERATOR` / `ADMIN`; strict 4-eyes `reviewerId !== originalModeratorId` & `ADMIN`-only Tier 4 overturn)
 */
const adminAppealsRoutes: FastifyPluginAsync<AdminAppealsRoutesOptions> = async (
  app: FastifyInstance,
  opts: AdminAppealsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const requireModerator = app.requireRole('MODERATOR', 'ADMIN');
  const service = new AdminAppealsApiService({
    prisma: app.prisma,
    ...(opts.appealService !== undefined
      ? { appealService: opts.appealService }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  typed.route({
    method: 'GET',
    url: '/v1/admin/appeals',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'List moderation appeals for 4-eyes adjudication (MODERATOR/ADMIN only)',
      querystring: AdminAppealsListQuerySchema,
      response: {
        200: apiSuccessSchema(AdminAppealsListResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const data = await service.listAppeals({
        ...(req.query.status !== undefined ? { status: req.query.status } : {}),
        ...(req.query.targetType !== undefined
          ? { targetType: req.query.targetType }
          : {}),
        ...(req.query.excludeModeratorId !== undefined
          ? { excludeModeratorId: req.query.excludeModeratorId }
          : {}),
        limit: req.query.limit,
        ...(req.query.cursor !== undefined ? { cursor: req.query.cursor } : {}),
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/appeals/:id/decide',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Decide a moderation appeal (enforces strict 4-eyes rule and ADMIN-only Tier 4 overturn)',
      params: ModerationAppealIdParamSchema,
      body: DecideModerationAppealRequestSchema,
      response: {
        200: apiSuccessSchema(ModerationAppealDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.decideAppeal({
        appealId: req.params.id,
        actorUserId: req.authUser.userId,
        actorRole: req.authUser.role,
        decision: req.body.decision,
        reasonCode: req.body.reasonCode,
        ...(req.body.decisionNote !== undefined
          ? { decisionNote: req.body.decisionNote }
          : {}),
        ...(req.body.expectedVersion !== undefined
          ? { expectedVersion: req.body.expectedVersion }
          : {}),
      });
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default adminAppealsRoutes;

