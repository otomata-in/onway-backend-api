import type { Logger } from '@sellox/config';
import {
  FORBIDDEN_RAW_GOVT_ID_KEYS,
  type UserStatus,
  type VerificationStatus,
  type VerificationType,
} from '@sellox/contracts';
import { z } from 'zod';
import type { WorkerRedisClientLike } from '../lib/redis.js';

export const KYC_RETENTION_QUEUE_NAME = 'kyc.retention' as const;
export const KYC_DEFAULT_RETENTION_DAYS = 30 as const;
export const KYC_DEFAULT_BATCH_LIMIT = 500 as const;

export const KycRetentionJobPayloadSchema = z.object({
  scheduledAtIso: z.string().datetime().optional(),
  retentionDays: z.number().int().min(1).max(365).default(KYC_DEFAULT_RETENTION_DAYS),
  batchLimit: z.number().int().min(1).max(5000).default(KYC_DEFAULT_BATCH_LIMIT),
  dryRun: z.boolean().default(false),
});

export type KycRetentionJobPayload = z.input<typeof KycRetentionJobPayloadSchema>;
export type ParsedKycRetentionJobPayload = z.output<typeof KycRetentionJobPayloadSchema>;

const RAW_AADHAAR_REGEX = /(?:^|\D)\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:\D|$)/;
const RAW_PAN_REGEX = /(?:^|[^A-Za-z0-9])[A-Z]{5}[0-9]{4}[A-Z](?:$|[^A-Za-z0-9])/i;
const MASK_CHAR_REGEX = /[*X]/;

const FORBIDDEN_GOVT_ID_KEYS_LOWER = new Set(
  FORBIDDEN_RAW_GOVT_ID_KEYS.map((key) => key.toLowerCase()),
);

/**
 * Transient KYC session metadata keys that are only needed while an external DigiLocker /
 * KYC redirect flow is in flight and MUST be purged once expired (`> 30d` or past `expiresAt`).
 */
export const TRANSIENT_KYC_SESSION_METADATA_KEYS = [
  'providerSessionUrl',
  'redirectReturnUrl',
  'callbackToken',
  'oauthState',
  'codeVerifier',
  'digilockerTxnId',
  'sessionSecret',
  'webhookNonce',
  'requestIp',
  'userAgent',
] as const;

export type KycComplianceViolationCode =
  | 'RAW_AADHAAR_IN_PROVIDER_REF'
  | 'RAW_PAN_IN_PROVIDER_REF'
  | 'RAW_AADHAAR_IN_MASKED_TARGET'
  | 'RAW_PAN_IN_MASKED_TARGET'
  | 'UNMASKED_GOVT_ID_TARGET'
  | 'FORBIDDEN_RAW_ID_METADATA_KEY'
  | 'RAW_AADHAAR_IN_METADATA'
  | 'RAW_PAN_IN_METADATA';

export interface KycVerificationRow {
  readonly id: string;
  readonly userId: string;
  readonly userStatus?: UserStatus;
  readonly userDeletedAt?: Date | null;
  readonly type: VerificationType;
  readonly status: VerificationStatus;
  readonly providerRef: string | null;
  readonly maskedTarget: string | null;
  readonly metadata: Readonly<Record<string, unknown>>;
  readonly verifiedAt?: Date | null;
  readonly expiresAt?: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface KycComplianceInspectionResult {
  readonly compliant: boolean;
  readonly violations: readonly KycComplianceViolationCode[];
}

/**
 * Inspects a KYC `Verification` row to guarantee the DPDP security invariant (`04 §2.9`, `10 §12.4`):
 * - Only opaque `providerRef` and masked `maskedTarget` (`*` or `X`) are stored.
 * - Zero raw 12-digit Aadhaar numbers, 10-char PAN numbers, or forbidden raw document keys exist
 *   anywhere in `providerRef`, `maskedTarget`, or `metadata`.
 */
export function inspectKycRecordForRawGovtId(
  record: Pick<KycVerificationRow, 'type' | 'providerRef' | 'maskedTarget' | 'metadata'>,
): KycComplianceInspectionResult {
  const violations = new Set<KycComplianceViolationCode>();

  if (record.providerRef) {
    if (RAW_AADHAAR_REGEX.test(record.providerRef)) {
      violations.add('RAW_AADHAAR_IN_PROVIDER_REF');
    }
    if (RAW_PAN_REGEX.test(record.providerRef)) {
      violations.add('RAW_PAN_IN_PROVIDER_REF');
    }
  }

  if (record.maskedTarget) {
    if (RAW_AADHAAR_REGEX.test(record.maskedTarget)) {
      violations.add('RAW_AADHAAR_IN_MASKED_TARGET');
    }
    if (RAW_PAN_REGEX.test(record.maskedTarget)) {
      violations.add('RAW_PAN_IN_MASKED_TARGET');
    }
    if (record.type === 'GOVT_ID' && !MASK_CHAR_REGEX.test(record.maskedTarget)) {
      violations.add('UNMASKED_GOVT_ID_TARGET');
    }
  }

  const scanMetadataNode = (node: unknown): void => {
    if (node === null || node === undefined) {
      return;
    }
    if (typeof node === 'string') {
      if (RAW_AADHAAR_REGEX.test(node)) {
        violations.add('RAW_AADHAAR_IN_METADATA');
      }
      if (RAW_PAN_REGEX.test(node)) {
        violations.add('RAW_PAN_IN_METADATA');
      }
      return;
    }
    if (Array.isArray(node)) {
      for (const item of node) {
        scanMetadataNode(item);
      }
      return;
    }
    if (typeof node === 'object') {
      for (const [k, v] of Object.entries(node as Record<string, unknown>)) {
        if (FORBIDDEN_GOVT_ID_KEYS_LOWER.has(k.toLowerCase())) {
          violations.add('FORBIDDEN_RAW_ID_METADATA_KEY');
        }
        scanMetadataNode(v);
      }
    }
  };

  scanMetadataNode(record.metadata);

  return {
    compliant: violations.size === 0,
    violations: [...violations],
  };
}

/**
 * Strips transient session tokens/URLs and any forbidden raw-ID fields from KYC `metadata`,
 * retaining only safe non-PII audit summary keys (such as `documentType` or `provider`).
 */
export function buildSanitizedKycMetadata(
  metadata: Readonly<Record<string, unknown>>,
): Record<string, unknown> {
  const transientLower = new Set(
    TRANSIENT_KYC_SESSION_METADATA_KEYS.map((key) => key.toLowerCase()),
  );
  const clean: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(metadata)) {
    const lower = key.toLowerCase();
    if (transientLower.has(lower) || FORBIDDEN_GOVT_ID_KEYS_LOWER.has(lower)) {
      continue;
    }
    if (typeof value === 'string' && (RAW_AADHAAR_REGEX.test(value) || RAW_PAN_REGEX.test(value))) {
      continue;
    }
    if (
      value === null ||
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      clean[key] = value;
    }
  }

  return clean;
}

export interface KycRetentionRepository {
  /**
   * Finds pending/abandoned/rejected KYC verification rows older than `cutoff` (default `> 30d`)
   * or past `expiresAt <= now` whose transient session state must be purged.
   */
  findExpiredTransientKycSessions(params: {
    readonly now: Date;
    readonly cutoff: Date;
    readonly limit: number;
  }): Promise<readonly KycVerificationRow[]>;
  /**
   * Purges an expired/abandoned KYC verification session (deleting unverified `PENDING` session
   * rows or scrubbing transient session metadata on `REJECTED`/`VERIFIED` rows).
   */
  purgeExpiredKycSession(params: {
    readonly verificationId: string;
    readonly status: VerificationStatus;
    readonly sanitizedMetadata: Record<string, unknown>;
    readonly now: Date;
  }): Promise<boolean>;
  /**
   * Finds KYC `Verification` rows belonging to soft-deleted / DPDP-erased accounts
   * (`users.status = 'DELETED'` or `users.deleted_at IS NOT NULL`).
   */
  findDeletedAccountKycVerifications(params: {
    readonly limit: number;
  }): Promise<readonly KycVerificationRow[]>;
  /**
   * Hard-deletes KYC verification rows for deleted accounts.
   */
  deleteKycVerificationsByIds(verificationIds: readonly string[]): Promise<number>;
  /**
   * Lists active/retained `GOVT_ID` / `DEALER_GST` rows for zero-raw-Aadhaar/PAN audit verification.
   */
  listRetainedKycVerificationsForAudit?(params: {
    readonly limit: number;
  }): Promise<readonly KycVerificationRow[]>;
  /**
   * Emergency remediation hook invoked if any retained row fails `inspectKycRecordForRawGovtId`
   * so raw Aadhaar/PAN data never persists at rest.
   */
  scrubNonCompliantKycRecord?(params: {
    readonly verificationId: string;
    readonly violations: readonly KycComplianceViolationCode[];
    readonly sanitizedMetadata: Record<string, unknown>;
    readonly scrubProviderRef: boolean;
    readonly scrubMaskedTarget: boolean;
  }): Promise<boolean>;
}

export interface KycRetentionDeps {
  readonly repo: KycRetentionRepository;
  readonly redis?: WorkerRedisClientLike;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface KycRetentionResult {
  readonly cutoffIso: string;
  readonly retentionDays: number;
  readonly dryRun: boolean;
  readonly expiredSessionsFound: number;
  readonly expiredSessionsPurged: number;
  readonly deletedAccountRecordsFound: number;
  readonly deletedAccountRecordsPurged: number;
  readonly redisKeysDeleted: number;
  readonly complianceScannedCount: number;
  readonly complianceViolationsCount: number;
  readonly complianceScrubbedCount: number;
  readonly zeroRawGovtIdVerified: boolean;
}

function collectKycRedisKeys(rows: readonly KycVerificationRow[]): string[] {
  const keys = new Set<string>();
  for (const row of rows) {
    keys.add(`kyc:session:${row.id}`);
    keys.add(`kyc:user:${row.userId}`);
    if (row.providerRef && !RAW_AADHAAR_REGEX.test(row.providerRef) && !RAW_PAN_REGEX.test(row.providerRef)) {
      keys.add(`kyc:ref:${row.providerRef}`);
    }
  }
  return [...keys];
}

/**
 * BullMQ processor for `kyc.retention` (`P3-WRK-01`, `03 §8.4`, `04 §2.9`, `10 §12.4`).
 *
 * Scheduled daily at `03:30 IST` (`0 22 * * *` UTC):
 * 1. Purges expired transient KYC verification session metadata (`> 30d` pending/abandoned or `expiresAt <= now`).
 * 2. Purges all KYC verification records & Redis session cache keys for deleted accounts.
 * 3. Audits retained KYC records to verify zero raw Aadhaar/PAN exists (`maskedTarget` + `providerRef` only),
 *    immediately scrubbing any anomalous violation when `!dryRun`.
 */
export async function processKycRetentionJob(
  rawPayload: KycRetentionJobPayload = {},
  deps: KycRetentionDeps,
): Promise<KycRetentionResult> {
  const payload = KycRetentionJobPayloadSchema.parse(rawPayload);
  const now = deps.now
    ? deps.now()
    : payload.scheduledAtIso
      ? new Date(payload.scheduledAtIso)
      : new Date();
  const cutoff = new Date(now.getTime() - payload.retentionDays * 86_400_000);

  // 1. Expired / abandoned (> 30d or past expiresAt) transient KYC verification sessions
  const expiredSessions = await deps.repo.findExpiredTransientKycSessions({
    now,
    cutoff,
    limit: payload.batchLimit,
  });

  let expiredSessionsPurged = 0;
  if (!payload.dryRun) {
    for (const session of expiredSessions) {
      const sanitizedMetadata = buildSanitizedKycMetadata(session.metadata);
      const purged = await deps.repo.purgeExpiredKycSession({
        verificationId: session.id,
        status: session.status,
        sanitizedMetadata,
        now,
      });
      if (purged) {
        expiredSessionsPurged += 1;
      }
    }
  }

  // 2. Deleted-account KYC verification purge
  const deletedAccountRows = await deps.repo.findDeletedAccountKycVerifications({
    limit: payload.batchLimit,
  });

  let deletedAccountRecordsPurged = 0;
  if (!payload.dryRun && deletedAccountRows.length > 0) {
    deletedAccountRecordsPurged = await deps.repo.deleteKycVerificationsByIds(
      deletedAccountRows.map((r) => r.id),
    );
  }

  // 3. Clear transient KYC Redis session/callback keys for purged rows
  let redisKeysDeleted = 0;
  if (!payload.dryRun && deps.redis) {
    const redisKeys = collectKycRedisKeys([...expiredSessions, ...deletedAccountRows]);
    if (redisKeys.length > 0) {
      redisKeysDeleted = await deps.redis.del(...redisKeys);
    }
  }

  // 4. Verify zero raw Aadhaar/PAN exists across retained KYC records (`maskedTarget` + `providerRef` only)
  const retainedRows = deps.repo.listRetainedKycVerificationsForAudit
    ? await deps.repo.listRetainedKycVerificationsForAudit({ limit: payload.batchLimit })
    : [];

  let complianceViolationsCount = 0;
  let complianceScrubbedCount = 0;

  for (const row of retainedRows) {
    const inspection = inspectKycRecordForRawGovtId(row);
    if (inspection.compliant) {
      continue;
    }

    complianceViolationsCount += 1;
    // Log violation codes & opaque verificationId ONLY — NEVER log raw providerRef/maskedTarget/metadata!
    deps.logger?.error(
      {
        verificationId: row.id,
        userId: row.userId,
        type: row.type,
        violations: inspection.violations,
      },
      'DPDP KYC compliance audit detected raw Govt ID violation; scrubbing record',
    );

    if (!payload.dryRun && deps.repo.scrubNonCompliantKycRecord) {
      const scrubProviderRef =
        inspection.violations.includes('RAW_AADHAAR_IN_PROVIDER_REF') ||
        inspection.violations.includes('RAW_PAN_IN_PROVIDER_REF');
      const scrubMaskedTarget =
        inspection.violations.includes('RAW_AADHAAR_IN_MASKED_TARGET') ||
        inspection.violations.includes('RAW_PAN_IN_MASKED_TARGET') ||
        inspection.violations.includes('UNMASKED_GOVT_ID_TARGET');

      const scrubbed = await deps.repo.scrubNonCompliantKycRecord({
        verificationId: row.id,
        violations: inspection.violations,
        sanitizedMetadata: buildSanitizedKycMetadata(row.metadata),
        scrubProviderRef,
        scrubMaskedTarget,
      });
      if (scrubbed) {
        complianceScrubbedCount += 1;
      }
    }
  }

  const zeroRawGovtIdVerified =
    complianceViolationsCount === 0 ||
    (!payload.dryRun && complianceScrubbedCount === complianceViolationsCount);

  deps.logger?.info(
    {
      cutoffIso: cutoff.toISOString(),
      retentionDays: payload.retentionDays,
      dryRun: payload.dryRun,
      expiredSessionsFound: expiredSessions.length,
      expiredSessionsPurged,
      deletedAccountRecordsFound: deletedAccountRows.length,
      deletedAccountRecordsPurged,
      redisKeysDeleted,
      complianceScannedCount: retainedRows.length,
      complianceViolationsCount,
      complianceScrubbedCount,
      zeroRawGovtIdVerified,
    },
    'Completed kyc.retention DPDP sweep',
  );

  return {
    cutoffIso: cutoff.toISOString(),
    retentionDays: payload.retentionDays,
    dryRun: payload.dryRun,
    expiredSessionsFound: expiredSessions.length,
    expiredSessionsPurged,
    deletedAccountRecordsFound: deletedAccountRows.length,
    deletedAccountRecordsPurged,
    redisKeysDeleted,
    complianceScannedCount: retainedRows.length,
    complianceViolationsCount,
    complianceScrubbedCount,
    zeroRawGovtIdVerified,
  };
}
