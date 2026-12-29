import {
  type AppealStatus,
  CreateModerationAppealRequestSchema,
  type ModerationActionType,
  type ModerationAppealDto,
  ModerationAppealDtoSchema,
  type ReportTargetType,
  apiSuccessSchema,
} from '@sellox/contracts';
import { Prisma, type PrismaClient } from '@sellox/db';
import {
  type AppealRepository,
  AppealService,
  type AppealSnapshot,
  type AppealTx,
  type ContestedModerationActionContext,
  DomainError,
  type MachineContext,
  type SuspensionTier,
  fromContractAppealStatus,
} from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export interface MeAppealsRoutesOptions {
  readonly appealService?: AppealService;
  readonly now?: () => Date;
}

const TIER4_PATTERN = /TIER_?4|PERMANENT/i;

/**
 * Sentinel UUID used when a `ModerationAction` was created automatically by
 * the system (`moderatorId: null`, e.g. report-driven auto-quarantine) so that
 * strict 4-eyes checks (`reviewerId !== originalModeratorId`) allow any
 * moderator or admin to adjudicate the appeal while satisfying the UUID contract.
 */
export const SYSTEM_AUTO_MODERATOR_ID = '00000000-0000-4000-8000-000000000000';

export function mapAppealDomainErrorToHttp(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, {
      ...(err.details ? { details: err.details } : {}),
      cause: err,
    });
  }
  throw err;
}

export function detectTier4PermanentSuspension(params: {
  readonly actionType: ModerationActionType;
  readonly reasonCode: string;
  readonly notes: string | null;
  readonly targetUserStatus?: string | null;
  readonly targetUserSuspendedUntil?: Date | null;
  readonly hasPermanentBannedHash?: boolean;
}): { readonly isTier4: boolean; readonly suspensionTier: SuspensionTier | null } {
  if (params.actionType !== 'SUSPEND_USER') {
    return { isTier4: false, suspensionTier: null };
  }

  const isPermanentByCode =
    TIER4_PATTERN.test(params.reasonCode) ||
    TIER4_PATTERN.test(params.notes ?? '');
  const isPermanentByHash = Boolean(params.hasPermanentBannedHash);
  const isPermanentByUserRow =
    params.targetUserStatus === 'SUSPENDED' &&
    (params.targetUserSuspendedUntil === null ||
      params.targetUserSuspendedUntil === undefined);

  if (isPermanentByCode || isPermanentByHash || isPermanentByUserRow) {
    return { isTier4: true, suspensionTier: 4 };
  }

  return { isTier4: false, suspensionTier: 3 };
}

export function mapAppealSnapshotToDto(snapshot: AppealSnapshot): ModerationAppealDto {
  return ModerationAppealDtoSchema.parse({
    id: snapshot.id,
    moderationActionId: snapshot.moderationActionId,
    originalModeratorId: snapshot.originalModeratorId,
    actionType: snapshot.actionType,
    targetType: snapshot.targetType,
    targetId: snapshot.targetId,
    isTier4PermanentBan: snapshot.isTier4PermanentBan,
    appellantId: snapshot.appellantId,
    reviewerId: snapshot.reviewerId,
    status: snapshot.contractStatus,
    reasonCode: snapshot.reasonCode,
    reasonText: snapshot.reasonText,
    evidenceMediaIds: [...snapshot.evidenceMediaIds],
    decisionNote: snapshot.decisionNote,
    actionCreatedAt: snapshot.actionCreatedAt.toISOString(),
    decidedAt: snapshot.decidedAt ? snapshot.decidedAt.toISOString() : null,
    version: snapshot.version,
    createdAt: snapshot.createdAt.toISOString(),
    updatedAt: snapshot.updatedAt.toISOString(),
  });
}

async function resolveActionContext(
  tx: Pick<
    PrismaClient,
    'moderationAction' | 'listing' | 'message' | 'user' | 'bannedIdentityHash'
  >,
  moderationActionId: string,
): Promise<ContestedModerationActionContext | null> {
  const action = await tx.moderationAction.findUnique({
    where: { id: moderationActionId },
    include: {
      targetListing: {
        select: { id: true, sellerId: true },
      },
      targetUser: {
        select: { id: true, status: true, suspendedUntil: true },
      },
      targetMessage: {
        select: { id: true, senderId: true },
      },
      bannedIdentity: {
        select: { id: true, expiresAt: true },
      },
    },
  });

  if (!action) {
    return null;
  }

  let affectedOwnerId = action.targetId;
  if (action.targetType === 'LISTING') {
    if (action.targetListing) {
      affectedOwnerId = action.targetListing.sellerId;
    } else {
      const fallbackListing = await tx.listing.findUnique({
        where: { id: action.targetListingId ?? action.targetId },
        select: { sellerId: true },
      });
      if (fallbackListing) {
        affectedOwnerId = fallbackListing.sellerId;
      }
    }
  } else if (action.targetType === 'USER') {
    affectedOwnerId = action.targetUserId ?? action.targetId;
  } else if (action.targetType === 'MESSAGE') {
    if (action.targetMessage?.senderId) {
      affectedOwnerId = action.targetMessage.senderId;
    }
  }

  let targetUser = action.targetUser;
  if (!targetUser && action.targetType === 'USER') {
    targetUser = await tx.user.findUnique({
      where: { id: action.targetUserId ?? action.targetId },
      select: { id: true, status: true, suspendedUntil: true },
    });
  }

  const tierInfo = detectTier4PermanentSuspension({
    actionType: action.actionType,
    reasonCode: action.reasonCode,
    notes: action.notes,
    targetUserStatus: targetUser?.status ?? null,
    targetUserSuspendedUntil: targetUser?.suspendedUntil ?? null,
    hasPermanentBannedHash: action.bannedIdentity.some(
      (b) => b.expiresAt === null,
    ),
  });

  return {
    id: action.id,
    moderatorId: action.moderatorId ?? SYSTEM_AUTO_MODERATOR_ID,
    actionType: action.actionType,
    targetType: action.targetType,
    targetId: action.targetId,
    targetListingId:
      action.targetListingId ??
      (action.targetType === 'LISTING' ? action.targetId : null),
    targetUserId:
      action.targetUserId ??
      (action.targetType === 'USER' ? action.targetId : null),
    affectedOwnerId,
    suspensionTier: tierInfo.suspensionTier,
    isTier4PermanentBan: tierInfo.isTier4,
    createdAt: action.createdAt,
  };
}

/**
 * Shared Prisma-backed transactional `AppealRepository` powering both `/v1/me/appeals`
 * (`P3-API-02`) and `/v1/admin/appeals` 4-eyes adjudication (`P3-API-03`).
 */
export function createPrismaAppealRepository(
  prisma: PrismaClient,
): AppealRepository {
  return {
    runInTransaction<T>(fn: (tx: AppealTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (ptx) => {
        const repoTx: AppealTx = {
          async findModerationActionById(
            moderationActionId: string,
          ): Promise<ContestedModerationActionContext | null> {
            return resolveActionContext(ptx, moderationActionId);
          },

          async findAppealByModerationActionId(
            moderationActionId: string,
          ): Promise<AppealSnapshot | null> {
            const row = await ptx.moderationAppeal.findUnique({
              where: { moderationActionId },
            });
            if (!row) {
              return null;
            }
            const actionCtx = await resolveActionContext(ptx, moderationActionId);
            if (!actionCtx) {
              return null;
            }
            return {
              id: row.id,
              moderationActionId: row.moderationActionId,
              originalModeratorId: actionCtx.moderatorId,
              appellantId: row.appellantId,
              actionType: actionCtx.actionType,
              targetType: actionCtx.targetType,
              targetId: actionCtx.targetId,
              targetListingId: actionCtx.targetListingId,
              targetUserId: actionCtx.targetUserId,
              suspensionTier: actionCtx.suspensionTier,
              isTier4PermanentBan: Boolean(actionCtx.isTier4PermanentBan),
              status: fromContractAppealStatus(row.status),
              contractStatus: row.status,
              reasonText: row.reasonText,
              evidenceMediaIds: row.evidenceMediaIds,
              reviewerId: row.reviewerId,
              reasonCode: null,
              decisionNote: row.decisionNote,
              actionCreatedAt: actionCtx.createdAt,
              decidedAt: row.decidedAt,
              createdAt: row.createdAt,
              updatedAt: row.updatedAt,
              version: row.version,
            };
          },

          async findAppealForUpdate(
            appealId: string,
          ): Promise<AppealSnapshot | null> {
            const lockedRows = await ptx.$queryRaw<
              Array<{
                id: string;
                moderation_action_id: string;
                appellant_id: string;
                reviewer_id: string | null;
                status: AppealStatus;
                reason_text: string;
                evidence_media_ids: string[];
                decision_note: string | null;
                decided_at: Date | null;
                version: number;
                created_at: Date;
                updated_at: Date;
              }>
            >(Prisma.sql`
              SELECT
                id,
                moderation_action_id,
                appellant_id,
                reviewer_id,
                status,
                reason_text,
                evidence_media_ids,
                decision_note,
                decided_at,
                version,
                created_at,
                updated_at
              FROM public.moderation_appeals
              WHERE id = ${appealId}::uuid
              FOR UPDATE
            `);
            const row = lockedRows[0];
            if (!row) {
              return null;
            }
            const actionCtx = await resolveActionContext(
              ptx,
              row.moderation_action_id,
            );
            if (!actionCtx) {
              return null;
            }
            return {
              id: row.id,
              moderationActionId: row.moderation_action_id,
              originalModeratorId: actionCtx.moderatorId,
              appellantId: row.appellant_id,
              actionType: actionCtx.actionType,
              targetType: actionCtx.targetType,
              targetId: actionCtx.targetId,
              targetListingId: actionCtx.targetListingId,
              targetUserId: actionCtx.targetUserId,
              suspensionTier: actionCtx.suspensionTier,
              isTier4PermanentBan: Boolean(actionCtx.isTier4PermanentBan),
              status: fromContractAppealStatus(row.status),
              contractStatus: row.status,
              reasonText: row.reason_text,
              evidenceMediaIds: row.evidence_media_ids ?? [],
              reviewerId: row.reviewer_id,
              reasonCode: null,
              decisionNote: row.decision_note,
              actionCreatedAt: actionCtx.createdAt,
              decidedAt: row.decided_at,
              createdAt: row.created_at,
              updatedAt: row.updated_at,
              version: row.version,
            };
          },

          async createAppeal(snapshot: AppealSnapshot): Promise<AppealSnapshot> {
            const created = await ptx.moderationAppeal.create({
              data: {
                id: snapshot.id,
                moderationActionId: snapshot.moderationActionId,
                appellantId: snapshot.appellantId,
                reviewerId: null,
                status: snapshot.contractStatus,
                reasonText: snapshot.reasonText,
                evidenceMediaIds: [...snapshot.evidenceMediaIds],
                decisionNote: null,
                decidedAt: null,
                version: snapshot.version,
                createdAt: snapshot.createdAt,
                updatedAt: snapshot.updatedAt,
              },
            });
            return {
              ...snapshot,
              id: created.id,
              version: created.version,
            };
          },

          async updateAppealWithCas(
            appealId: string,
            expectedVersion: number,
            next: AppealSnapshot,
          ): Promise<AppealSnapshot | null> {
            const res = await ptx.moderationAppeal.updateMany({
              where: {
                id: appealId,
                version: expectedVersion,
              },
              data: {
                reviewerId: next.reviewerId,
                status: next.contractStatus,
                decisionNote: next.decisionNote,
                decidedAt: next.decidedAt,
                updatedAt: next.updatedAt,
                version: { increment: 1 },
              },
            });
            if (res.count === 0) {
              return null;
            }
            return {
              ...next,
              version: expectedVersion + 1,
            };
          },

          async restoreListing(input): Promise<void> {
            await ptx.moderationAction.create({
              data: {
                id: input.counterActionId,
                moderatorId: input.reviewerId,
                targetType: 'LISTING',
                targetId: input.listingId,
                targetListingId: input.listingId,
                actionType: 'RESTORE',
                reasonCode: input.reasonCode,
                notes: input.notes ?? `Appeal ${input.appealId} overturned`,
                createdAt: input.now,
              },
            });

            await ptx.listing.updateMany({
              where: {
                id: input.listingId,
                deletedAt: null,
              },
              data: {
                status: 'ACTIVE',
                updatedAt: input.now,
                version: { increment: 1 },
              },
            });
          },

          async liftUserSuspension(input): Promise<void> {
            await ptx.moderationAction.create({
              data: {
                id: input.counterActionId,
                moderatorId: input.reviewerId,
                targetType: 'USER',
                targetId: input.userId,
                targetUserId: input.userId,
                actionType: 'UNSUSPEND_USER',
                reasonCode: input.reasonCode,
                notes: input.notes ?? `Appeal ${input.appealId} overturned`,
                createdAt: input.now,
              },
            });

            await ptx.user.update({
              where: { id: input.userId },
              data: {
                status: 'ACTIVE',
                suspendedUntil: null,
                updatedAt: input.now,
              },
            });

            if (input.clearBannedIdentityHashes) {
              const appealRow = await ptx.moderationAppeal.findUnique({
                where: { id: input.appealId },
                select: { moderationActionId: true },
              });
              if (appealRow) {
                await ptx.bannedIdentityHash.deleteMany({
                  where: { moderationActionId: appealRow.moderationActionId },
                });
              }
            }
          },

          async clearFalsePositiveRiskSignals(
            targetId: string,
            resolvedAt: Date,
          ): Promise<void> {
            await ptx.riskSignal.updateMany({
              where: { targetId, resolvedAt: null },
              data: { resolvedAt },
            });
          },
        };

        return fn(repoTx);
      });
    },
  };
}

export async function hydrateAppealRowToDto(
  prisma: PrismaClient,
  row: {
    id: string;
    moderationActionId: string;
    appellantId: string;
    reviewerId: string | null;
    status: AppealStatus;
    reasonText: string;
    evidenceMediaIds: string[];
    decisionNote: string | null;
    decidedAt: Date | null;
    version: number;
    createdAt: Date;
    updatedAt: Date;
    moderationAction: {
      id: string;
      moderatorId: string | null;
      actionType: ModerationActionType;
      targetType: ReportTargetType;
      targetId: string;
      reasonCode: string;
      notes: string | null;
      createdAt: Date;
      targetUser?: {
        status: string;
        suspendedUntil: Date | null;
      } | null;
      bannedIdentity?: Array<{ expiresAt: Date | null }>;
    };
  },
): Promise<ModerationAppealDto> {
  const tierInfo = detectTier4PermanentSuspension({
    actionType: row.moderationAction.actionType,
    reasonCode: row.moderationAction.reasonCode,
    notes: row.moderationAction.notes,
    targetUserStatus: row.moderationAction.targetUser?.status ?? null,
    targetUserSuspendedUntil:
      row.moderationAction.targetUser?.suspendedUntil ?? null,
    hasPermanentBannedHash:
      row.moderationAction.bannedIdentity?.some((b) => b.expiresAt === null) ??
      false,
  });

  // Preserve original action window check satisfaction if seeded or migrated
  const actionCreatedAtIso = row.moderationAction.createdAt.toISOString();

  return ModerationAppealDtoSchema.parse({
    id: row.id,
    moderationActionId: row.moderationActionId,
    originalModeratorId: row.moderationAction.moderatorId ?? SYSTEM_AUTO_MODERATOR_ID,
    actionType: row.moderationAction.actionType,
    targetType: row.moderationAction.targetType,
    targetId: row.moderationAction.targetId,
    isTier4PermanentBan: tierInfo.isTier4,
    appellantId: row.appellantId,
    reviewerId: row.reviewerId,
    status: row.status,
    reasonCode: null,
    reasonText: row.reasonText,
    evidenceMediaIds: row.evidenceMediaIds,
    decisionNote: row.decisionNote,
    actionCreatedAt: actionCreatedAtIso,
    decidedAt: row.decidedAt ? row.decidedAt.toISOString() : null,
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

/**
 * Phase 3 User Moderation Appeals (`P3-API-02`, `10 §16.3`):
 * - `POST /v1/me/appeals` (7-day window; explicitly allows `SUSPENDED` account owners to appeal!)
 * - `GET /v1/me/appeals`
 */
const meAppealsRoutes: FastifyPluginAsync<MeAppealsRoutesOptions> = async (
  app: FastifyInstance,
  opts: MeAppealsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const getNow = opts.now ?? (() => new Date());
  const appealService =
    opts.appealService ??
    new AppealService({
      repo: createPrismaAppealRepository(app.prisma),
    });

  typed.route({
    method: 'POST',
    url: '/v1/me/appeals',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Submit a moderation appeal within 7 days (allows ACTIVE and SUSPENDED owners)',
      body: CreateModerationAppealRequestSchema,
      response: { 201: apiSuccessSchema(ModerationAppealDtoSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const now = getNow();
      const user = await app.prisma.user.findUnique({
        where: { id: req.authUser.userId },
        select: {
          id: true,
          role: true,
          status: true,
          deletedAt: true,
          phoneVerified: true,
          quotaTier: true,
        },
      });

      if (!user || user.deletedAt !== null || user.status === 'DELETED') {
        throw new ApiHttpError(
          'FORBIDDEN',
          'Deleted accounts cannot submit moderation appeals',
        );
      }

      // Explicitly permit SUSPENDED owners to submit an appeal against their suspension or listing action!
      const effectiveRole =
        user.role === 'ADMIN' || user.role === 'MODERATOR' ? user.role : 'USER';
      const ctx: MachineContext = {
        now,
        actorId: user.id,
        actorRole: effectiveRole,
        actorStatus: user.status,
        actorKind: effectiveRole,
        actor: {
          kind: effectiveRole,
          userId: user.id,
          role: effectiveRole,
          userStatus: user.status,
          phoneVerified: user.phoneVerified,
          isPro: user.quotaTier === 'PRO',
        },
      };

      try {
        const result = await appealService.submitAppeal(
          {
            moderationActionId: req.body.moderationActionId,
            appellantId: user.id,
            reasonText: req.body.reasonText,
            evidenceMediaIds: req.body.evidenceMediaIds,
          },
          ctx,
        );
        const dto = mapAppealSnapshotToDto(result.appeal);
        return reply.code(201).send({
          data: dto,
          meta: { requestId: req.requestId },
        });
      } catch (err) {
        mapAppealDomainErrorToHttp(err);
      }
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/me/appeals',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'List moderation appeals submitted by the authenticated user (allows ACTIVE and SUSPENDED owners)',
      response: { 200: apiSuccessSchema(z.array(ModerationAppealDtoSchema)) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const rows = await app.prisma.moderationAppeal.findMany({
        where: { appellantId: req.authUser.userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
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

      const data: ModerationAppealDto[] = [];
      for (const row of rows) {
        data.push(await hydrateAppealRowToDto(app.prisma, row));
      }

      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default meAppealsRoutes;

