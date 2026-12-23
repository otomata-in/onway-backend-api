import crypto from 'node:crypto';
import {
  FORBIDDEN_RAW_GOVT_ID_KEYS,
  type GovtIdDocumentType,
  GovtIdDocumentTypeSchema,
  type GovtIdVerificationStatusDto,
  GovtIdVerificationStatusDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import { Prisma, type PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const RAW_AADHAAR_REGEX = /(?:^|\D)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:\D|$)/;
const RAW_PAN_REGEX = /(?:^|[^A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?:$|[^A-Za-z0-9])/i;
const MASK_CHAR_REGEX = /[*X]/;
const KYC_SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes

const FORBIDDEN_KEY_SET = new Set<string>(
  FORBIDDEN_RAW_GOVT_ID_KEYS.map((k) => k.toLowerCase()),
);

/**
 * Strict request schema for `POST /v1/verification/govt-id/init`:
 * - Uses `.strict()` so ANY raw identity field (`aadhaar`, `aadhaarNumber`, `pan`, `documentNumber`, etc.)
 *   is rejected immediately with `400 VALIDATION_ERROR`.
 * - Optionally accepts an opaque tokenized `providerRef` and masked `maskedTarget` (never raw Aadhaar/PAN).
 */
export const GovtIdInitRouteBodySchema = z
  .object({
    documentType: GovtIdDocumentTypeSchema,
    redirectReturnUrl: z
      .string()
      .url()
      .refine(
        (val) => !RAW_AADHAAR_REGEX.test(val) && !RAW_PAN_REGEX.test(val),
        'redirectReturnUrl must not contain raw Aadhaar or PAN numbers',
      ),
    consentGranted: z.literal(true).default(true).optional(),
    providerRef: z
      .string()
      .trim()
      .min(4)
      .max(128)
      .refine(
        (val) => !RAW_AADHAAR_REGEX.test(val) && !RAW_PAN_REGEX.test(val),
        'providerRef must be an opaque KYC session/reference token and must never contain raw Aadhaar or PAN numbers',
      )
      .optional(),
    maskedTarget: z
      .string()
      .trim()
      .min(4)
      .max(64)
      .refine(
        (val) => !RAW_AADHAAR_REGEX.test(val) && !RAW_PAN_REGEX.test(val),
        'maskedTarget must never contain unmasked Aadhaar or PAN numbers',
      )
      .refine(
        (val) => MASK_CHAR_REGEX.test(val),
        "maskedTarget must be masked with '*' or 'X' characters (e.g. 'XXXX-XXXX-4210')",
      )
      .optional(),
  })
  .strict();

export type GovtIdInitRouteBody = z.infer<typeof GovtIdInitRouteBodySchema>;

export interface GovtIdVerificationRoutesOptions {
  readonly kycProviderBaseUrl?: string;
  readonly now?: () => Date;
}

function assertZeroRawGovtIdPii(rawPayload: unknown): void {
  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    return;
  }
  for (const [key, val] of Object.entries(rawPayload as Record<string, unknown>)) {
    if (FORBIDDEN_KEY_SET.has(key.toLowerCase())) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        `Raw government ID field "${key}" is strictly prohibited; Sell-Ox accepts only tokenized KYC provider references`,
        {
          details: [
            {
              field: key,
              issue: 'forbidden_raw_govt_id_field',
              message: 'Raw Aadhaar, PAN, or government ID numbers are never accepted',
            },
          ],
        },
      );
    }
    if (typeof val === 'string') {
      if (RAW_AADHAAR_REGEX.test(val) || RAW_PAN_REGEX.test(val)) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `Field "${key}" contains a raw Aadhaar or PAN pattern, which is strictly forbidden`,
          {
            details: [
              {
                field: key,
                issue: 'raw_govt_id_detected',
                message: 'Raw Aadhaar or PAN numbers are never accepted or stored',
              },
            ],
          },
        );
      }
    }
  }
}

function buildDefaultMaskedTarget(docType: GovtIdDocumentType): string {
  switch (docType) {
    case 'DIGILOCKER':
      return 'DIGILOCKER-XXXX-****';
    case 'DRIVING_LICENSE':
      return 'DL-XXXX-XXXX-****';
    case 'PASSPORT':
      return 'PASSPORT-XXXX-****';
  }
}

function extractDocumentType(metadata: unknown): GovtIdDocumentType | undefined {
  if (
    metadata &&
    typeof metadata === 'object' &&
    !Array.isArray(metadata) &&
    typeof (metadata as Record<string, unknown>)['documentType'] === 'string'
  ) {
    const parsed = GovtIdDocumentTypeSchema.safeParse(
      (metadata as Record<string, unknown>)['documentType'],
    );
    if (parsed.success) {
      return parsed.data;
    }
  }
  return undefined;
}

function extractProviderSessionUrl(metadata: unknown): string | null {
  if (
    metadata &&
    typeof metadata === 'object' &&
    !Array.isArray(metadata) &&
    typeof (metadata as Record<string, unknown>)['providerSessionUrl'] === 'string'
  ) {
    return (metadata as Record<string, unknown>)['providerSessionUrl'] as string;
  }
  return null;
}

export class GovtIdVerificationService {
  private readonly prisma: PrismaClient;
  private readonly kycBaseUrl: string;
  private readonly getNow: () => Date;

  constructor(deps: {
    readonly prisma: PrismaClient;
    readonly kycProviderBaseUrl?: string;
    readonly now?: () => Date;
  }) {
    this.prisma = deps.prisma;
    this.kycBaseUrl = (
      deps.kycProviderBaseUrl ?? 'https://kyc-sandbox.sellox.in/digilocker/session'
    ).replace(/\/+$/, '');
    this.getNow = deps.now ?? (() => new Date());
  }

  public async initVerification(
    userId: string,
    body: GovtIdInitRouteBody,
  ): Promise<GovtIdVerificationStatusDto> {
    assertZeroRawGovtIdPii(body);

    const now = this.getNow();
    const providerRef =
      body.providerRef?.trim() ||
      `kyc_${body.documentType.toLowerCase()}_${crypto.randomUUID().replace(/-/g, '')}`;
    const maskedTarget =
      body.maskedTarget?.trim() || buildDefaultMaskedTarget(body.documentType);
    const expiresAt = new Date(now.getTime() + KYC_SESSION_TTL_MS);
    const providerSessionUrl = `${this.kycBaseUrl}/${encodeURIComponent(providerRef)}?return_url=${encodeURIComponent(body.redirectReturnUrl)}`;

    const record = await this.prisma.$transaction(async (tx) => {
      // Serialize concurrent init calls sharing the same providerRef via transactional advisory lock
      await tx.$executeRaw(
        Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${`govt_id_ref:${providerRef}`}))`,
      );

      const duplicateAcrossUsers = await tx.verification.findFirst({
        where: {
          type: 'GOVT_ID',
          providerRef,
          userId: { not: userId },
        },
        select: { id: true },
      });

      if (duplicateAcrossUsers) {
        throw new ApiHttpError(
          'CONFLICT',
          'This KYC providerRef is already associated with another user account',
        );
      }

      const existingOwn = await tx.verification.findFirst({
        where: {
          userId,
          type: 'GOVT_ID',
          status: 'PENDING',
        },
        orderBy: { createdAt: 'desc' },
      });

      const safeMetadata: Prisma.InputJsonObject = {
        documentType: body.documentType,
        providerSessionUrl,
        consentGranted: true,
      };

      if (existingOwn) {
        return tx.verification.update({
          where: { id: existingOwn.id },
          data: {
            providerRef,
            maskedTarget,
            metadata: safeMetadata,
            rejectedReason: null,
            expiresAt,
            updatedAt: now,
            version: { increment: 1 },
          },
        });
      }

      return tx.verification.create({
        data: {
          userId,
          type: 'GOVT_ID',
          status: 'PENDING',
          providerRef,
          maskedTarget,
          metadata: safeMetadata,
          expiresAt,
          createdAt: now,
          updatedAt: now,
        },
      });
    });

    return GovtIdVerificationStatusDtoSchema.parse({
      verificationId: record.id,
      type: 'GOVT_ID',
      documentType: body.documentType,
      status: record.status,
      providerRef: record.providerRef ?? providerRef,
      maskedTarget: record.maskedTarget ?? maskedTarget,
      providerSessionUrl,
      verifiedAt: record.verifiedAt ? record.verifiedAt.toISOString() : null,
      rejectedReason: record.rejectedReason,
      expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
    });
  }

  public async getVerificationStatus(
    userId: string,
  ): Promise<GovtIdVerificationStatusDto> {
    const record = await this.prisma.verification.findFirst({
      where: {
        userId,
        type: 'GOVT_ID',
      },
      orderBy: [{ verifiedAt: 'desc' }, { updatedAt: 'desc' }],
    });

    if (!record) {
      throw new ApiHttpError(
        'NOT_FOUND',
        'No GOVT_ID verification session found for the current user',
      );
    }

    const docType = extractDocumentType(record.metadata);
    const sessionUrl =
      record.status === 'PENDING'
        ? extractProviderSessionUrl(record.metadata)
        : null;

    return GovtIdVerificationStatusDtoSchema.parse({
      verificationId: record.id,
      type: 'GOVT_ID',
      ...(docType !== undefined ? { documentType: docType } : {}),
      status: record.status,
      providerRef: record.providerRef ?? `kyc_ref_${record.id.replace(/-/g, '')}`,
      maskedTarget:
        record.maskedTarget ?? buildDefaultMaskedTarget(docType ?? 'DIGILOCKER'),
      providerSessionUrl: sessionUrl,
      verifiedAt: record.verifiedAt ? record.verifiedAt.toISOString() : null,
      rejectedReason: record.rejectedReason,
      expiresAt: record.expiresAt ? record.expiresAt.toISOString() : null,
    });
  }
}

/**
 * Phase 3 Tokenized `GOVT_ID` KYC Verification Routes (`P3-API-02`, `04 §2.9`, `10 §12.4`):
 * - `POST /v1/verification/govt-id/init`
 * - `GET /v1/verification/govt-id/status`
 *
 * Security Invariant: NEVER accepts, stores, logs, or returns raw Aadhaar/PAN numbers.
 */
const govtIdVerificationRoutes: FastifyPluginAsync<
  GovtIdVerificationRoutesOptions
> = async (
  app: FastifyInstance,
  opts: GovtIdVerificationRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new GovtIdVerificationService({
    prisma: app.prisma,
    ...(opts.kycProviderBaseUrl !== undefined
      ? { kycProviderBaseUrl: opts.kycProviderBaseUrl }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  for (const initUrl of ['/v1/verification/govt-id/init', '/v1/verification/govt-id'] as const) {
    typed.route({
      method: 'POST',
      url: initUrl,
      config: { rateLimit: 'RATE_WRITE', idempotency: true },
      preHandler: [app.authenticate],
      preValidation: async (req) => {
        assertZeroRawGovtIdPii(req.body);
      },
      schema: {
        tags: ['Verification'],
        summary: 'Initialize a tokenized GOVT_ID KYC session (strictly rejects raw Aadhaar/PAN; 409 on duplicate providerRef across users)',
        body: GovtIdInitRouteBodySchema,
        response: {
          200: apiSuccessSchema(GovtIdVerificationStatusDtoSchema),
        },
      },
      handler: async (req, reply) => {
        reply.header('Cache-Control', 'no-store');
        if (!req.authUser) {
          throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
        }
        const data = await service.initVerification(req.authUser.userId, req.body);
        return {
          data,
          meta: { requestId: req.requestId },
        };
      },
    });
  }

  typed.route({
    method: 'GET',
    url: '/v1/verification/govt-id/status',
    config: { rateLimit: 'RATE_DEFAULT' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Verification'],
      summary: 'Fetch tokenized GOVT_ID KYC verification status (maskedTarget + providerRef only)',
      response: {
        200: apiSuccessSchema(GovtIdVerificationStatusDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getVerificationStatus(req.authUser.userId);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default govtIdVerificationRoutes;

