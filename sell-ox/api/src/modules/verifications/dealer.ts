import { VerificationStatusSchema, apiSuccessSchema } from '@sellox/contracts';
import type { Prisma } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

const INDIAN_GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;

export const DealerVerificationSubmitBodySchema = z
  .object({
    businessName: z.string().trim().min(2).max(120),
    gstin: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => INDIAN_GSTIN_REGEX.test(v), 'Invalid 15-character Indian GSTIN format')
      .optional(),
    reraNumber: z.string().trim().min(3).max(60).optional(),
    documentMediaId: z.string().uuid().optional(),
  })
  .refine((data) => Boolean(data.gstin || data.reraNumber), {
    message: 'At least one of gstin or reraNumber is required',
  });

export type DealerVerificationSubmitBody = z.infer<typeof DealerVerificationSubmitBodySchema>;

export const DealerVerificationStatusDtoSchema = z.object({
  id: z.string().uuid().nullable(),
  type: z.literal('DEALER_GST'),
  status: VerificationStatusSchema.nullable(),
  maskedTarget: z.string().nullable(),
  rejectedReason: z.string().nullable(),
  verifiedAt: z.string().datetime().nullable(),
  businessName: z.string().nullable(),
  reraNumber: z.string().nullable(),
});

export type DealerVerificationStatusDto = z.infer<typeof DealerVerificationStatusDtoSchema>;

export interface DealerVerificationRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Masks a 15-character Indian GSTIN so the embedded 10-character PAN (positions 2..12)
 * is never persisted in plaintext (e.g. `29ABCDE1234F1Z5` -> `29**********1Z5`).
 */
export function maskGstin(gstin: string): string {
  const normalized = gstin.trim().toUpperCase();
  if (normalized.length !== 15) {
    return '***************';
  }
  return `${normalized.slice(0, 2)}**********${normalized.slice(-3)}`;
}

/**
 * Masks a RERA registration number for safe display.
 */
export function maskReraNumber(reraNumber: string): string {
  const trimmed = reraNumber.trim();
  if (trimmed.length <= 6) {
    return `${trimmed.slice(0, 1)}***${trimmed.slice(-2)}`;
  }
  return `${trimmed.slice(0, 3)}***${trimmed.slice(-3)}`;
}

function readMetadataString(metadata: unknown, key: string): string | null {
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    const val = (metadata as Record<string, unknown>)[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val;
    }
  }
  return null;
}

/**
 * Dealer GST / RERA Verification Routes:
 * - `POST /v1/verification/dealer/submit`
 * - `GET /v1/verification/dealer/status`
 */
export const dealerVerificationRoutes: FastifyPluginAsync<
  DealerVerificationRoutesOptions
> = async (
  app: FastifyInstance,
  opts: DealerVerificationRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const getNow = opts.now ?? (() => new Date());

  typed.route({
    method: 'POST',
    url: '/v1/verification/dealer/submit',
    config: {
      rateLimit: 'RATE_WRITE',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Submit dealer GSTIN and/or RERA registration for verification',
      body: DealerVerificationSubmitBodySchema,
      response: {
        200: apiSuccessSchema(DealerVerificationStatusDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const now = getNow();

      const user = await app.prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, phoneVerified: true },
      });

      if (!user) {
        throw new ApiHttpError('UNAUTHORIZED', 'User account not found');
      }

      if (!user.phoneVerified) {
        throw new ApiHttpError(
          'FORBIDDEN',
          'Phone verification is required before submitting dealer credentials',
        );
      }

      const existingVerified = await app.prisma.verification.findFirst({
        where: {
          userId,
          type: 'DEALER_GST',
          status: 'VERIFIED',
        },
        orderBy: { verifiedAt: 'desc' },
      });

      if (existingVerified) {
        return {
          data: {
            id: existingVerified.id,
            type: 'DEALER_GST' as const,
            status: 'VERIFIED' as const,
            maskedTarget: existingVerified.maskedTarget,
            rejectedReason: null,
            verifiedAt: existingVerified.verifiedAt
              ? existingVerified.verifiedAt.toISOString()
              : null,
            businessName: readMetadataString(existingVerified.metadata, 'businessName'),
            reraNumber: readMetadataString(existingVerified.metadata, 'reraNumber'),
          },
          meta: { requestId: req.requestId },
        };
      }

      const gstinMasked = req.body.gstin ? maskGstin(req.body.gstin) : null;
      const maskedTarget = gstinMasked ?? maskReraNumber(req.body.reraNumber!);

      const metadata: Prisma.InputJsonObject = {
        businessName: req.body.businessName,
        ...(gstinMasked !== null ? { gstinMasked } : {}),
        ...(req.body.reraNumber !== undefined ? { reraNumber: req.body.reraNumber } : {}),
        ...(req.body.documentMediaId !== undefined
          ? { documentMediaId: req.body.documentMediaId }
          : {}),
      };

      const existing = await app.prisma.verification.findFirst({
        where: {
          userId,
          type: 'DEALER_GST',
        },
        orderBy: { createdAt: 'desc' },
      });

      const record = existing
        ? await app.prisma.verification.update({
            where: { id: existing.id },
            data: {
              status: 'PENDING',
              maskedTarget,
              metadata,
              rejectedReason: null,
              verifiedAt: null,
              updatedAt: now,
              version: { increment: 1 },
            },
          })
        : await app.prisma.verification.create({
            data: {
              userId,
              type: 'DEALER_GST',
              status: 'PENDING',
              maskedTarget,
              metadata,
              createdAt: now,
              updatedAt: now,
            },
          });

      await dispatchNotification(
        {
          prisma: app.prisma,
          broadcaster: app.realtimeBroadcaster ?? null,
          queues: app.queues ?? null,
          logger: app.log,
        },
        {
          userId,
          type: 'SYSTEM',
          titleEn: 'Dealer Verification Submitted',
          titleMl: 'ഡീലർ പരിശോധന സമർപ്പിച്ചു',
          bodyEn: `Your dealer verification for ${req.body.businessName} has been submitted for review.`,
          bodyMl: `${req.body.businessName} എന്നതിനായുള്ള നിങ്ങളുടെ ഡീലർ പരിശോധന അവലോകനത്തിനായി സമർപ്പിച്ചു.`,
          deepLink: 'sellox://me/verification',
          entityType: 'VERIFICATION',
          entityId: record.id,
        },
      );

      return {
        data: {
          id: record.id,
          type: 'DEALER_GST' as const,
          status: record.status,
          maskedTarget: record.maskedTarget,
          rejectedReason: record.rejectedReason,
          verifiedAt: record.verifiedAt ? record.verifiedAt.toISOString() : null,
          businessName: req.body.businessName,
          reraNumber: req.body.reraNumber ?? null,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/verification/dealer/status',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Fetch current dealer GST/RERA verification status',
      response: {
        200: apiSuccessSchema(DealerVerificationStatusDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const record = await app.prisma.verification.findFirst({
        where: {
          userId: req.authUser.userId,
          type: 'DEALER_GST',
        },
        orderBy: [{ verifiedAt: 'desc' }, { updatedAt: 'desc' }],
      });

      if (!record) {
        return {
          data: {
            id: null,
            type: 'DEALER_GST' as const,
            status: null,
            maskedTarget: null,
            rejectedReason: null,
            verifiedAt: null,
            businessName: null,
            reraNumber: null,
          },
          meta: {
            requestId: req.requestId,
          },
        };
      }

      return {
        data: {
          id: record.id,
          type: 'DEALER_GST' as const,
          status: record.status,
          maskedTarget: record.maskedTarget,
          rejectedReason: record.rejectedReason,
          verifiedAt: record.verifiedAt ? record.verifiedAt.toISOString() : null,
          businessName: readMetadataString(record.metadata, 'businessName'),
          reraNumber: readMetadataString(record.metadata, 'reraNumber'),
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default dealerVerificationRoutes;
