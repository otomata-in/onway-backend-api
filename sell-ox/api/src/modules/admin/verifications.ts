import {
  PaginationMetaSchema,
  VerificationStatusSchema,
  VerificationTypeSchema,
  apiSuccessSchema,
  type VerificationStatus,
  type VerificationType,
} from '@sellox/contracts';
import type { Prisma } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

export interface AdminVerificationsRoutesOptions {
  readonly now?: () => Date;
}

const UuidIdParamSchema = z.object({
  id: z.string().uuid(),
});

const AdminVerificationsQuerySchema = z.object({
  status: VerificationStatusSchema.default('PENDING'),
  type: VerificationTypeSchema.optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  cursor: z.string().min(1).optional(),
});

const ApproveVerificationBodySchema = z.object({
  note: z.string().trim().max(500).optional(),
});

const RejectVerificationBodySchema = z.object({
  reason: z.string().trim().min(3).max(500),
});

const AdminVerificationUserSummarySchema = z.object({
  id: z.string().uuid(),
  displayName: z.string(),
  phoneVerified: z.boolean(),
  emailVerified: z.boolean(),
  govtIdVerified: z.boolean(),
  isDealer: z.boolean(),
  trustScore: z.number(),
});

const AdminVerificationItemDtoSchema = z.object({
  id: z.string().uuid(),
  user: AdminVerificationUserSummarySchema,
  type: VerificationTypeSchema,
  status: VerificationStatusSchema,
  maskedTarget: z.string().nullable(),
  metadata: z.record(z.unknown()),
  rejectedReason: z.string().nullable(),
  createdAt: z.string().datetime(),
  verifiedAt: z.string().datetime().nullable(),
});

const PaginatedAdminVerificationsSchema = z.object({
  data: z.array(AdminVerificationItemDtoSchema),
  meta: PaginationMetaSchema.extend({
    requestId: z.string().min(1),
  }),
});

type AdminVerificationItemDto = z.infer<typeof AdminVerificationItemDtoSchema>;

const USER_SUMMARY_SELECT = {
  id: true,
  displayName: true,
  phoneVerified: true,
  emailVerified: true,
  govtIdVerified: true,
  isDealer: true,
  trustScore: true,
} as const;

const VERIFICATION_SELECT = {
  id: true,
  userId: true,
  type: true,
  status: true,
  maskedTarget: true,
  metadata: true,
  rejectedReason: true,
  createdAt: true,
  verifiedAt: true,
  user: {
    select: USER_SUMMARY_SELECT,
  },
} as const;

interface RawVerificationRow {
  id: string;
  userId: string;
  type: VerificationType;
  status: VerificationStatus;
  maskedTarget: string | null;
  metadata: Prisma.JsonValue;
  rejectedReason: string | null;
  createdAt: Date;
  verifiedAt: Date | null;
  user: {
    id: string;
    displayName: string;
    phoneVerified: boolean;
    emailVerified: boolean;
    govtIdVerified: boolean;
    isDealer: boolean;
    trustScore: number;
  };
}

function encodeCursor(createdAt: Date, id: string): string {
  return Buffer.from(
    JSON.stringify({ createdAt: createdAt.toISOString(), id }),
    'utf8',
  ).toString('base64url');
}

function decodeCursor(cursor: string): { createdAt: Date; id: string } | null {
  try {
    const raw = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(raw) as { createdAt?: unknown; id?: unknown };
    if (typeof parsed.createdAt !== 'string' || typeof parsed.id !== 'string') {
      return null;
    }
    const date = new Date(parsed.createdAt);
    if (Number.isNaN(date.getTime())) {
      return null;
    }
    return { createdAt: date, id: parsed.id };
  } catch {
    return null;
  }
}

function scrubValue(val: unknown): unknown {
  if (Array.isArray(val)) {
    return val.map((item) => scrubValue(item));
  }
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, nested] of Object.entries(val as Record<string, unknown>)) {
      if (key === 'codeVerifier' || key === 'code_verifier') {
        continue;
      }
      out[key] = scrubValue(nested);
    }
    return out;
  }
  return val;
}

function scrubMetadata(raw: Prisma.JsonValue): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  return scrubValue(raw) as Record<string, unknown>;
}

function mergeMetadata(
  raw: Prisma.JsonValue,
  extra: Record<string, unknown>,
): Prisma.InputJsonValue {
  const base =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? { ...(raw as Record<string, unknown>) }
      : {};
  return { ...base, ...extra } as Prisma.InputJsonValue;
}

function toAdminVerificationDto(row: RawVerificationRow): AdminVerificationItemDto {
  return {
    id: row.id,
    user: {
      id: row.user.id,
      displayName: row.user.displayName,
      phoneVerified: row.user.phoneVerified,
      emailVerified: row.user.emailVerified,
      govtIdVerified: row.user.govtIdVerified,
      isDealer: row.user.isDealer,
      trustScore: row.user.trustScore,
    },
    type: row.type,
    status: row.status,
    maskedTarget: row.maskedTarget,
    metadata: scrubMetadata(row.metadata),
    rejectedReason: row.rejectedReason,
    createdAt: row.createdAt.toISOString(),
    verifiedAt: row.verifiedAt ? row.verifiedAt.toISOString() : null,
  };
}

function verificationTypeLabels(type: VerificationType): { en: string; ml: string } {
  switch (type) {
    case 'GOVT_ID':
      return { en: 'Government ID', ml: 'ഗവൺമെന്റ് ഐഡി' };
    case 'DEALER_GST':
      return { en: 'Dealer GST', ml: 'ഡീലർ ജിഎസ്ടി' };
    case 'EMAIL':
      return { en: 'Email', ml: 'ഇമെയിൽ' };
    case 'PHONE':
      return { en: 'Phone', ml: 'ഫോൺ' };
  }
}

/**
 * Admin KYC Verification Review Endpoints (`MODERATOR` / `ADMIN` only):
 * - `GET /v1/admin/verifications`
 * - `POST /v1/admin/verifications/:id/approve`
 * - `POST /v1/admin/verifications/:id/reject`
 */
export const adminVerificationsRoutes: FastifyPluginAsync<
  AdminVerificationsRoutesOptions
> = async (
  app: FastifyInstance,
  opts: AdminVerificationsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const requireModerator = app.requireRole('MODERATOR', 'ADMIN');
  const getNow = opts.now ?? (() => new Date());

  typed.route({
    method: 'GET',
    url: '/v1/admin/verifications',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'List KYC verification submissions for admin review (MODERATOR/ADMIN only)',
      querystring: AdminVerificationsQuerySchema,
      response: {
        200: PaginatedAdminVerificationsSchema,
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const { status, type, limit, cursor } = req.query;

      const decoded = cursor ? decodeCursor(cursor) : null;
      if (cursor && !decoded) {
        throw new ApiHttpError('VALIDATION_ERROR', 'Invalid pagination cursor');
      }

      const rows = await app.prisma.verification.findMany({
        where: {
          status,
          ...(type !== undefined ? { type } : {}),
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
        take: limit + 1,
        select: VERIFICATION_SELECT,
      });

      const hasMore = rows.length > limit;
      const pageRows = hasMore ? rows.slice(0, limit) : rows;
      const lastRow = pageRows[pageRows.length - 1];
      const nextCursor =
        hasMore && lastRow ? encodeCursor(lastRow.createdAt, lastRow.id) : null;

      return {
        data: pageRows.map((row) => toAdminVerificationDto(row)),
        meta: {
          requestId: req.requestId,
          cursor: cursor ?? null,
          nextCursor,
          hasMore,
          limit,
        },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/verifications/:id/approve',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Approve a KYC verification submission and update user verification/trust score',
      params: UuidIdParamSchema,
      body: ApproveVerificationBodySchema.optional(),
      response: {
        200: apiSuccessSchema(AdminVerificationItemDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const actorUserId = req.authUser.userId;
      const verificationId = req.params.id;
      const note = req.body?.note;
      const now = getNow();

      const updated = await app.prisma.$transaction(async (tx) => {
        const existing = await tx.verification.findUnique({
          where: { id: verificationId },
          select: VERIFICATION_SELECT,
        });

        if (!existing) {
          throw new ApiHttpError(
            'NOT_FOUND',
            `Verification "${verificationId}" not found`,
          );
        }

        if (existing.status === 'VERIFIED') {
          throw new ApiHttpError(
            'CONFLICT',
            'Verification submission is already verified',
          );
        }

        const userUpdate: Prisma.UserUpdateInput = {};
        if (existing.type === 'GOVT_ID') {
          userUpdate.govtIdVerified = true;
          userUpdate.trustScore = Math.min(100, existing.user.trustScore + 20);
        } else if (existing.type === 'DEALER_GST') {
          userUpdate.isDealer = true;
          userUpdate.trustScore = Math.min(100, existing.user.trustScore + 10);
        } else if (existing.type === 'EMAIL') {
          userUpdate.emailVerified = true;
          userUpdate.trustScore = Math.min(100, existing.user.trustScore + 5);
        } else if (existing.type === 'PHONE') {
          userUpdate.phoneVerified = true;
        }

        if (Object.keys(userUpdate).length > 0) {
          await tx.user.update({
            where: { id: existing.userId },
            data: userUpdate,
          });
        }

        const nextMetadata = mergeMetadata(existing.metadata, {
          reviewedBy: actorUserId,
          reviewedAt: now.toISOString(),
          ...(note !== undefined && note.length > 0 ? { reviewNote: note } : {}),
        });

        return tx.verification.update({
          where: { id: existing.id },
          data: {
            status: 'VERIFIED',
            verifiedAt: now,
            rejectedReason: null,
            metadata: nextMetadata,
            version: { increment: 1 },
          },
          select: VERIFICATION_SELECT,
        });
      });

      const labels = verificationTypeLabels(updated.type);
      await dispatchNotification(
        {
          prisma: app.prisma,
          ...(app.realtimeBroadcaster
            ? { broadcaster: app.realtimeBroadcaster }
            : {}),
          ...(app.queues ? { queues: app.queues } : {}),
          logger: req.log,
        },
        {
          userId: updated.userId,
          type: 'SYSTEM',
          titleEn: `${labels.en} verification approved`,
          titleMl: `${labels.ml} സ്ഥിരീകരണം അംഗീകരിച്ചു`,
          bodyEn: `Your ${labels.en} verification has been approved and your profile badge is now active.`,
          bodyMl: `നിങ്ങളുടെ ${labels.ml} സ്ഥിരീകരണം അംഗീകരിച്ചു. നിങ്ങളുടെ പ്രൊഫൈൽ ബാഡ്ജ് ഇപ്പോൾ സജീവമാണ്.`,
          deepLink: 'sellox://me/verification',
          entityType: 'verification',
          entityId: updated.id,
          data: {
            kind: 'VERIFICATION_APPROVED',
            verificationType: updated.type,
            verificationId: updated.id,
          },
        },
      );

      return {
        data: toAdminVerificationDto(updated),
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/admin/verifications/:id/reject',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preHandler: [requireModerator],
    schema: {
      tags: ['Admin'],
      summary: 'Reject a pending KYC verification or revoke a verified submission',
      params: UuidIdParamSchema,
      body: RejectVerificationBodySchema,
      response: {
        200: apiSuccessSchema(AdminVerificationItemDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const actorUserId = req.authUser.userId;
      const verificationId = req.params.id;
      const { reason } = req.body;
      const now = getNow();

      const { updated, wasVerified } = await app.prisma.$transaction(async (tx) => {
        const existing = await tx.verification.findUnique({
          where: { id: verificationId },
          select: VERIFICATION_SELECT,
        });

        if (!existing) {
          throw new ApiHttpError(
            'NOT_FOUND',
            `Verification "${verificationId}" not found`,
          );
        }

        if (existing.status === 'REJECTED') {
          throw new ApiHttpError(
            'CONFLICT',
            'Verification submission is already rejected',
          );
        }

        const previouslyVerified = existing.status === 'VERIFIED';

        if (previouslyVerified) {
          if (existing.type === 'GOVT_ID') {
            await tx.user.update({
              where: { id: existing.userId },
              data: { govtIdVerified: false },
            });
          } else if (existing.type === 'DEALER_GST') {
            await tx.user.update({
              where: { id: existing.userId },
              data: { isDealer: false },
            });
          }
        }

        const nextMetadata = mergeMetadata(existing.metadata, {
          reviewedBy: actorUserId,
          reviewedAt: now.toISOString(),
        });

        const updatedRow = await tx.verification.update({
          where: { id: existing.id },
          data: {
            status: 'REJECTED',
            rejectedReason: reason,
            verifiedAt: null,
            metadata: nextMetadata,
            version: { increment: 1 },
          },
          select: VERIFICATION_SELECT,
        });

        return { updated: updatedRow, wasVerified: previouslyVerified };
      });

      const labels = verificationTypeLabels(updated.type);
      await dispatchNotification(
        {
          prisma: app.prisma,
          ...(app.realtimeBroadcaster
            ? { broadcaster: app.realtimeBroadcaster }
            : {}),
          ...(app.queues ? { queues: app.queues } : {}),
          logger: req.log,
        },
        {
          userId: updated.userId,
          type: 'SYSTEM',
          titleEn: wasVerified
            ? `${labels.en} verification revoked`
            : `${labels.en} verification rejected`,
          titleMl: wasVerified
            ? `${labels.ml} സ്ഥിരീകരണം റദ്ദാക്കി`
            : `${labels.ml} സ്ഥിരീകരണം നിരസിച്ചു`,
          bodyEn: wasVerified
            ? `Your ${labels.en} verification was revoked. Reason: ${reason}`
            : `Your ${labels.en} verification could not be approved. Reason: ${reason}`,
          bodyMl: wasVerified
            ? `നിങ്ങളുടെ ${labels.ml} സ്ഥിരീകരണം റദ്ദാക്കി. കാരണം: ${reason}`
            : `നിങ്ങളുടെ ${labels.ml} സ്ഥിരീകരണം അംഗീകരിക്കാനായില്ല. കാരണം: ${reason}`,
          deepLink: 'sellox://me/verification',
          entityType: 'verification',
          entityId: updated.id,
          data: {
            kind: wasVerified ? 'VERIFICATION_REVOKED' : 'VERIFICATION_REJECTED',
            verificationType: updated.type,
            verificationId: updated.id,
            reason,
          },
        },
      );

      return {
        data: toAdminVerificationDto(updated),
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default adminVerificationsRoutes;
