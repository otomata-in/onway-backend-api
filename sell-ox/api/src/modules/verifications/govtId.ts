import crypto from 'node:crypto';
import type { ApiEnv } from '@sellox/config';
import {
  FORBIDDEN_RAW_GOVT_ID_KEYS,
  type GovtIdDocumentType,
  GovtIdDocumentTypeSchema,
  type GovtIdVerificationStatusDto,
  GovtIdVerificationStatusDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import { type Language, Prisma, type PrismaClient } from '@sellox/db';
import type { FastifyBaseLogger, FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  type NotificationQueueLike,
  type RealtimeBroadcaster,
  dispatchNotification,
} from '../notifications/dispatcher.js';
import {
  type DigiLockerConfigSlice,
  createDigiLockerAuthSession,
  exchangeDigiLockerCode,
  isAllowedKycReturnUrl,
  isDigiLockerConfigured,
  verifyDigiLockerState,
  verifyKycWebhookSignature,
} from './digilockerProvider.js';

const RAW_AADHAAR_REGEX = /(?:^|\D)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:\D|$)/;
const RAW_PAN_REGEX = /(?:^|[^A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?:$|[^A-Za-z0-9])/i;
const MASK_CHAR_REGEX = /[*X]/;
const KYC_SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutes
const DEFAULT_KYC_CALLBACK_REDIRECT = 'https://onwaymarket.in/verification/callback';
const KYC_CONSENT_POLICY_VERSION = '2026-01';
const GOVT_ID_TRUST_SCORE_BONUS = 20;

const FORBIDDEN_KEY_SET = new Set<string>(
  FORBIDDEN_RAW_GOVT_ID_KEYS.map((k) => k.toLowerCase()),
);

/**
 * Strict request schema for `POST /v1/verification/govt-id/init`:
 * - Uses `.strict()` so ANY raw identity field (`aadhaar`, `aadhaarNumber`, `pan`, `documentNumber`, etc.)
 *   is rejected immediately with `400 VALIDATION_ERROR`.
 * - Client-supplied `providerRef` / `maskedTarget` are validated for zero raw PII and stripped server-side
 *   to prevent spoofing.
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
      )
      .refine(
        (val) => isAllowedKycReturnUrl(val),
        'redirectReturnUrl must be an allowed Sell-Ox return URL',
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

const DigiLockerCallbackQuerySchema = z.object({
  code: z.string().min(1).optional(),
  state: z.string().min(1).optional(),
  error: z.string().min(1).optional(),
  error_description: z.string().optional(),
});

const KycWebhookBodySchema = z
  .object({
    verificationId: z.string().uuid().optional(),
    providerRef: z
      .string()
      .trim()
      .min(4)
      .max(128)
      .refine(
        (val) => !RAW_AADHAAR_REGEX.test(val) && !RAW_PAN_REGEX.test(val),
        'providerRef must never contain raw Aadhaar or PAN numbers',
      )
      .optional(),
    status: z.enum(['VERIFIED', 'REJECTED']),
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
        "maskedTarget must be masked with '*' or 'X' characters",
      )
      .optional(),
    rejectedReason: z.string().trim().max(240).optional(),
  })
  .refine((data) => Boolean(data.verificationId || data.providerRef), {
    message: 'Either verificationId or providerRef is required',
  });

const KycWebhookResponseSchema = z.object({
  received: z.literal(true),
  deduplicated: z.boolean(),
  verificationId: z.string().uuid(),
  status: z.enum(['VERIFIED', 'REJECTED']),
});

export interface GovtIdVerificationRoutesOptions {
  readonly kycProviderBaseUrl?: string;
  readonly webhookSecret?: string;
  readonly now?: () => Date;
}

export interface GovtIdInitRequestContext {
  readonly ipAddress?: string;
  readonly userAgent?: string;
  readonly locale?: Language;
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

function asMetadataObject(metadata: unknown): Record<string, unknown> {
  if (metadata && typeof metadata === 'object' && !Array.isArray(metadata)) {
    return { ...(metadata as Record<string, unknown>) };
  }
  return {};
}

function extractDocumentType(metadata: unknown): GovtIdDocumentType | undefined {
  const obj = asMetadataObject(metadata);
  if (typeof obj['documentType'] === 'string') {
    const parsed = GovtIdDocumentTypeSchema.safeParse(obj['documentType']);
    if (parsed.success) {
      return parsed.data;
    }
  }
  return undefined;
}

function extractProviderSessionUrl(metadata: unknown): string | null {
  const obj = asMetadataObject(metadata);
  if (typeof obj['providerSessionUrl'] === 'string' && obj['providerSessionUrl'].length > 0) {
    return obj['providerSessionUrl'];
  }
  return null;
}

function buildScrubbedCompletionMetadata(
  existingMetadata: unknown,
  extras: Record<string, string | boolean | number | null>,
): Prisma.InputJsonObject {
  const prev = asMetadataObject(existingMetadata);
  const clean: Record<string, string | boolean | number | null> = {};

  for (const keepKey of ['documentType', 'reviewMode', 'consentGranted', 'consentRecordedAt'] as const) {
    const val = prev[keepKey];
    if (
      val === null ||
      typeof val === 'string' ||
      typeof val === 'boolean' ||
      typeof val === 'number'
    ) {
      clean[keepKey] = val;
    }
  }

  for (const [k, v] of Object.entries(extras)) {
    clean[k] = v;
  }

  return clean;
}

function buildRedirectWithStatus(baseUrl: string, status: 'verified' | 'failed'): string {
  const safeBase = isAllowedKycReturnUrl(baseUrl) ? baseUrl : DEFAULT_KYC_CALLBACK_REDIRECT;
  const parsed = new URL(safeBase);
  parsed.searchParams.set('status', status);
  return parsed.toString();
}

export class GovtIdVerificationService {
  private readonly prisma: PrismaClient;
  private readonly config: DigiLockerConfigSlice & Pick<ApiEnv, 'KYC_PROVIDER'>;
  private readonly broadcaster?: Pick<RealtimeBroadcaster, 'notificationNew'> | null;
  private readonly queues?: NotificationQueueLike | null;
  private readonly logger?: Pick<FastifyBaseLogger, 'info' | 'warn' | 'error'>;
  private readonly getNow: () => Date;

  constructor(deps: {
    readonly prisma: PrismaClient;
    readonly config: DigiLockerConfigSlice & Pick<ApiEnv, 'KYC_PROVIDER'>;
    readonly broadcaster?: Pick<RealtimeBroadcaster, 'notificationNew'> | null;
    readonly queues?: NotificationQueueLike | null;
    readonly logger?: Pick<FastifyBaseLogger, 'info' | 'warn' | 'error'>;
    readonly now?: () => Date;
  }) {
    this.prisma = deps.prisma;
    this.config = deps.config;
    if (deps.broadcaster !== undefined) {
      this.broadcaster = deps.broadcaster;
    }
    if (deps.queues !== undefined) {
      this.queues = deps.queues;
    }
    if (deps.logger !== undefined) {
      this.logger = deps.logger;
    }
    this.getNow = deps.now ?? (() => new Date());
  }

  public async initVerification(
    userId: string,
    body: GovtIdInitRouteBody,
    ctx: GovtIdInitRequestContext = {},
  ): Promise<GovtIdVerificationStatusDto> {
    assertZeroRawGovtIdPii(body);

    if (!isAllowedKycReturnUrl(body.redirectReturnUrl)) {
      throw new ApiHttpError(
        'VALIDATION_ERROR',
        'redirectReturnUrl is not an allowed Sell-Ox KYC return URL',
        {
          details: [
            {
              field: 'redirectReturnUrl',
              issue: 'disallowed_return_url',
              message:
                'Allowed return URLs: sellox://me/verification*, https://onwaymarket.in/*, https://www.onwaymarket.in/*, or http://localhost:*',
            },
          ],
        },
      );
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        phoneVerified: true,
        govtIdVerified: true,
      },
    });

    if (!user) {
      throw new ApiHttpError('UNAUTHORIZED', 'User account not found');
    }

    if (!user.phoneVerified) {
      throw new ApiHttpError(
        'FORBIDDEN',
        'Phone verification is required before starting government ID verification',
      );
    }

    // Reject duplicate init if GOVT_ID is already VERIFIED — return current verified status cleanly
    const existingVerified = await this.prisma.verification.findFirst({
      where: {
        userId,
        type: 'GOVT_ID',
        status: 'VERIFIED',
      },
      orderBy: { verifiedAt: 'desc' },
    });

    if (existingVerified) {
      const docType = extractDocumentType(existingVerified.metadata);
      return GovtIdVerificationStatusDtoSchema.parse({
        verificationId: existingVerified.id,
        type: 'GOVT_ID',
        ...(docType !== undefined ? { documentType: docType } : {}),
        status: 'VERIFIED',
        providerRef:
          existingVerified.providerRef ?? `kyc_ref_${existingVerified.id.replace(/-/g, '')}`,
        maskedTarget:
          existingVerified.maskedTarget ?? buildDefaultMaskedTarget(docType ?? 'DIGILOCKER'),
        providerSessionUrl: null,
        verifiedAt: existingVerified.verifiedAt
          ? existingVerified.verifiedAt.toISOString()
          : null,
        rejectedReason: null,
        expiresAt: null,
      });
    }

    const now = this.getNow();
    // Always generate server-side opaque providerRef & maskedTarget (strip client-injected spoofing)
    const providerRef = `kyc_${body.documentType.toLowerCase()}_${crypto.randomUUID().replace(/-/g, '')}`;
    const maskedTarget = buildDefaultMaskedTarget(body.documentType);
    const expiresAt = new Date(now.getTime() + KYC_SESSION_TTL_MS);
    const useDigiLocker =
      body.documentType === 'DIGILOCKER' && isDigiLockerConfigured(this.config);

    const { record, providerSessionUrl } = await this.prisma.$transaction(async (tx) => {
      // Record DPDP explicit consent in user_consents
      await tx.userConsentRecord.create({
        data: {
          userId,
          purpose: 'ESSENTIAL_IDENTITY',
          policyVersion: KYC_CONSENT_POLICY_VERSION,
          granted: true,
          locale: ctx.locale ?? 'en',
          ...(ctx.ipAddress ? { ipAddress: ctx.ipAddress } : {}),
          ...(ctx.userAgent ? { userAgent: ctx.userAgent } : {}),
        },
      });

      const existingPending = await tx.verification.findFirst({
        where: {
          userId,
          type: 'GOVT_ID',
          status: 'PENDING',
        },
        orderBy: { createdAt: 'desc' },
      });

      const baseMetadata: Prisma.InputJsonObject = {
        documentType: body.documentType,
        consentGranted: true,
        consentRecordedAt: now.toISOString(),
        reviewMode: useDigiLocker ? 'DIGILOCKER' : 'MANUAL_REVIEW',
      };

      const persisted = existingPending
        ? await tx.verification.update({
            where: { id: existingPending.id },
            data: {
              providerRef,
              maskedTarget,
              metadata: baseMetadata,
              rejectedReason: null,
              expiresAt,
              updatedAt: now,
              version: { increment: 1 },
            },
          })
        : await tx.verification.create({
            data: {
              userId,
              type: 'GOVT_ID',
              status: 'PENDING',
              providerRef,
              maskedTarget,
              metadata: baseMetadata,
              expiresAt,
              createdAt: now,
              updatedAt: now,
            },
          });

      if (!useDigiLocker) {
        return { record: persisted, providerSessionUrl: null };
      }

      const session = createDigiLockerAuthSession({
        verificationId: persisted.id,
        userId,
        returnUrl: body.redirectReturnUrl,
        config: this.config,
        now,
      });

      const updatedWithSession = await tx.verification.update({
        where: { id: persisted.id },
        data: {
          metadata: {
            ...baseMetadata,
            providerSessionUrl: session.authorizeUrl,
            codeVerifier: session.codeVerifier,
            oauthState: session.state,
            redirectReturnUrl: body.redirectReturnUrl,
          },
          updatedAt: now,
        },
      });

      return {
        record: updatedWithSession,
        providerSessionUrl: session.authorizeUrl,
      };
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

  public async handleDigiLockerCallback(query: {
    readonly code?: string | undefined;
    readonly state?: string | undefined;
    readonly error?: string | undefined;
  }): Promise<{ readonly redirectUrl: string }> {
    const now = this.getNow();
    if (!query.state) {
      return { redirectUrl: buildRedirectWithStatus(DEFAULT_KYC_CALLBACK_REDIRECT, 'failed') };
    }

    const verifiedState = verifyDigiLockerState(query.state, this.config, now);
    if (!verifiedState) {
      return { redirectUrl: buildRedirectWithStatus(DEFAULT_KYC_CALLBACK_REDIRECT, 'failed') };
    }

    const record = await this.prisma.verification.findFirst({
      where: {
        id: verifiedState.verificationId,
        userId: verifiedState.userId,
        type: 'GOVT_ID',
      },
    });

    if (!record) {
      return { redirectUrl: buildRedirectWithStatus(DEFAULT_KYC_CALLBACK_REDIRECT, 'failed') };
    }

    const meta = asMetadataObject(record.metadata);
    const storedReturnUrl =
      typeof meta['redirectReturnUrl'] === 'string' && isAllowedKycReturnUrl(meta['redirectReturnUrl'])
        ? meta['redirectReturnUrl']
        : DEFAULT_KYC_CALLBACK_REDIRECT;

    if (query.error || !query.code) {
      return { redirectUrl: buildRedirectWithStatus(storedReturnUrl, 'failed') };
    }

    // Already verified: idempotently redirect as verified
    if (record.status === 'VERIFIED') {
      return { redirectUrl: buildRedirectWithStatus(storedReturnUrl, 'verified') };
    }

    const codeVerifier = typeof meta['codeVerifier'] === 'string' ? meta['codeVerifier'] : null;
    if (!codeVerifier) {
      return { redirectUrl: buildRedirectWithStatus(storedReturnUrl, 'failed') };
    }

    let exchanged: { providerRef: string; maskedTarget: string; maskedName: string | null };
    try {
      exchanged = await exchangeDigiLockerCode({
        code: query.code,
        codeVerifier,
        config: this.config,
      });
    } catch (err) {
      this.logger?.warn(
        {
          verificationId: record.id,
          userId: record.userId,
          reason: err instanceof Error ? err.message : 'exchange_failed',
        },
        'digilocker_callback_exchange_failed',
      );
      return { redirectUrl: buildRedirectWithStatus(storedReturnUrl, 'failed') };
    }

    await this.prisma.$transaction(async (tx) => {
      const currentUser = await tx.user.findUnique({
        where: { id: record.userId },
        select: { govtIdVerified: true, trustScore: true },
      });

      const cleanMetadata = buildScrubbedCompletionMetadata(record.metadata, {
        verifiedVia: 'DIGILOCKER_OAUTH',
        ...(exchanged.maskedName ? { maskedName: exchanged.maskedName } : {}),
      });

      await tx.verification.update({
        where: { id: record.id },
        data: {
          status: 'VERIFIED',
          providerRef: exchanged.providerRef,
          maskedTarget: exchanged.maskedTarget,
          metadata: cleanMetadata,
          verifiedAt: now,
          rejectedReason: null,
          expiresAt: null,
          updatedAt: now,
          version: { increment: 1 },
        },
      });

      const nextTrustScore = currentUser
        ? currentUser.govtIdVerified
          ? currentUser.trustScore
          : Math.min(100, currentUser.trustScore + GOVT_ID_TRUST_SCORE_BONUS)
        : 70;

      await tx.user.update({
        where: { id: record.userId },
        data: {
          govtIdVerified: true,
          trustScore: nextTrustScore,
        },
      });
    });

    await dispatchNotification(
      {
        prisma: this.prisma,
        broadcaster: this.broadcaster ?? null,
        queues: this.queues ?? null,
        logger: this.logger ?? null,
      },
      {
        userId: record.userId,
        type: 'SYSTEM',
        titleEn: 'Government ID Verified',
        titleMl: 'ഗവൺമെന്റ് ഐഡി പരിശോധിച്ചു',
        bodyEn: 'Your government ID verification is complete. You earned +20 trust score.',
        bodyMl: 'നിങ്ങളുടെ ഗവൺമെന്റ് ഐഡി പരിശോധന പൂർത്തിയായി. നിങ്ങൾക്ക് +20 ട്രസ്റ്റ് സ്കോർ ലഭിച്ചു.',
        deepLink: 'sellox://me/verification',
        entityType: 'VERIFICATION',
        entityId: record.id,
        dedupKey: `kyc_verified:${record.id}`,
      },
    );

    return { redirectUrl: buildRedirectWithStatus(storedReturnUrl, 'verified') };
  }

  public async handleKycWebhook(payload: z.infer<typeof KycWebhookBodySchema>): Promise<{
    readonly received: true;
    readonly deduplicated: boolean;
    readonly verificationId: string;
    readonly status: 'VERIFIED' | 'REJECTED';
  }> {
    const now = this.getNow();
    const record = await this.prisma.verification.findFirst({
      where: {
        type: 'GOVT_ID',
        ...(payload.verificationId ? { id: payload.verificationId } : {}),
        ...(payload.providerRef ? { providerRef: payload.providerRef } : {}),
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!record) {
      throw new ApiHttpError('NOT_FOUND', 'KYC verification record not found');
    }

    if (record.status === payload.status) {
      return {
        received: true,
        deduplicated: true,
        verificationId: record.id,
        status: payload.status,
      };
    }

    if (record.status !== 'PENDING') {
      throw new ApiHttpError(
        'INVALID_STATE_TRANSITION',
        `Cannot transition KYC verification from ${record.status} to ${payload.status}`,
      );
    }

    await this.prisma.$transaction(async (tx) => {
      const cleanMetadata = buildScrubbedCompletionMetadata(record.metadata, {
        resolvedVia: 'KYC_WEBHOOK',
      });

      if (payload.status === 'VERIFIED') {
        const currentUser = await tx.user.findUnique({
          where: { id: record.userId },
          select: { govtIdVerified: true, trustScore: true },
        });

        await tx.verification.update({
          where: { id: record.id },
          data: {
            status: 'VERIFIED',
            ...(payload.maskedTarget ? { maskedTarget: payload.maskedTarget } : {}),
            metadata: cleanMetadata,
            verifiedAt: now,
            rejectedReason: null,
            expiresAt: null,
            updatedAt: now,
            version: { increment: 1 },
          },
        });

        const nextTrustScore = currentUser
          ? currentUser.govtIdVerified
            ? currentUser.trustScore
            : Math.min(100, currentUser.trustScore + GOVT_ID_TRUST_SCORE_BONUS)
          : 70;

        await tx.user.update({
          where: { id: record.userId },
          data: {
            govtIdVerified: true,
            trustScore: nextTrustScore,
          },
        });
      } else {
        await tx.verification.update({
          where: { id: record.id },
          data: {
            status: 'REJECTED',
            metadata: cleanMetadata,
            rejectedReason: payload.rejectedReason ?? 'Verification could not be completed',
            expiresAt: null,
            updatedAt: now,
            version: { increment: 1 },
          },
        });
      }
    });

    if (payload.status === 'VERIFIED') {
      await dispatchNotification(
        {
          prisma: this.prisma,
          broadcaster: this.broadcaster ?? null,
          queues: this.queues ?? null,
          logger: this.logger ?? null,
        },
        {
          userId: record.userId,
          type: 'SYSTEM',
          titleEn: 'Government ID Verified',
          titleMl: 'ഗവൺമെന്റ് ഐഡി പരിശോധിച്ചു',
          bodyEn: 'Your government ID verification is complete. You earned +20 trust score.',
          bodyMl: 'നിങ്ങളുടെ ഗവൺമെന്റ് ഐഡി പരിശോധന പൂർത്തിയായി. നിങ്ങൾക്ക് +20 ട്രസ്റ്റ് സ്കോർ ലഭിച്ചു.',
          deepLink: 'sellox://me/verification',
          entityType: 'VERIFICATION',
          entityId: record.id,
          dedupKey: `kyc_verified:${record.id}`,
        },
      );
    } else {
      await dispatchNotification(
        {
          prisma: this.prisma,
          broadcaster: this.broadcaster ?? null,
          queues: this.queues ?? null,
          logger: this.logger ?? null,
        },
        {
          userId: record.userId,
          type: 'SYSTEM',
          titleEn: 'Government ID Verification Rejected',
          titleMl: 'ഗവൺമെന്റ് ഐഡി പരിശോധന നിരസിച്ചു',
          bodyEn:
            payload.rejectedReason ??
            'Your government ID verification could not be approved. Please try again.',
          bodyMl: 'നിങ്ങളുടെ ഗവൺമെന്റ് ഐഡി പരിശോധന അംഗീകരിക്കാനായില്ല. ദയവായി വീണ്ടും ശ്രമിക്കുക.',
          deepLink: 'sellox://me/verification',
          entityType: 'VERIFICATION',
          entityId: record.id,
          dedupKey: `kyc_rejected:${record.id}`,
        },
      );
    }

    return {
      received: true,
      deduplicated: false,
      verificationId: record.id,
      status: payload.status,
    };
  }
}

/**
 * Phase 3 Tokenized `GOVT_ID` KYC Verification Routes (`P3-API-02`, `04 §2.9`, `10 §12.4`):
 * - `POST /v1/verification/govt-id/init`
 * - `GET /v1/verification/govt-id/status`
 * - `GET /v1/verification/govt-id/callback` (DigiLocker OAuth2 PKCE callback)
 * - `POST /v1/webhooks/kyc` (HMAC-SHA256 signed KYC webhook)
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
    config: app.config,
    broadcaster: app.realtimeBroadcaster ?? null,
    queues: app.queues ?? null,
    logger: app.log,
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
        summary:
          'Initialize a tokenized GOVT_ID KYC session (requires verified phone; strictly rejects raw Aadhaar/PAN)',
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
        const rawUa = req.headers['user-agent'];
        const userAgent = Array.isArray(rawUa) ? rawUa[0] : rawUa;
        const data = await service.initVerification(req.authUser.userId, req.body, {
          ipAddress: req.ip || '127.0.0.1',
          ...(typeof userAgent === 'string' && userAgent.length > 0 ? { userAgent } : {}),
          locale: req.locale,
        });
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

  typed.route({
    method: 'GET',
    url: '/v1/verification/govt-id/callback',
    config: { rateLimit: 'RATE_DEFAULT' },
    schema: {
      tags: ['Verification'],
      summary: 'Handle DigiLocker OAuth2 PKCE callback and redirect to returnUrl',
      querystring: DigiLockerCallbackQuerySchema,
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const result = await service.handleDigiLockerCallback(req.query);
      return reply.redirect(result.redirectUrl, 302);
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/webhooks/kyc',
    config: { rateLimit: 'RATE_WRITE' },
    preValidation: async (req) => {
      assertZeroRawGovtIdPii(req.body);
    },
    schema: {
      tags: ['Verification'],
      summary: 'Receive HMAC-SHA256 signed KYC verification status webhook',
      body: KycWebhookBodySchema,
      response: {
        200: apiSuccessSchema(KycWebhookResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const secret = opts.webhookSecret ?? app.config.KYC_WEBHOOK_SECRET;
      const sigHeader = req.headers['x-kyc-signature'];
      const rawBody =
        typeof req.rawBody === 'string' && req.rawBody.length > 0
          ? req.rawBody
          : JSON.stringify(req.body);

      if (!verifyKycWebhookSignature(rawBody, sigHeader, secret)) {
        throw new ApiHttpError('UNAUTHORIZED', 'Invalid or missing X-Kyc-Signature');
      }

      const data = await service.handleKycWebhook(req.body);
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default govtIdVerificationRoutes;
