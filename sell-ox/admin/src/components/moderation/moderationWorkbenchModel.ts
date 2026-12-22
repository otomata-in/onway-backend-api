import {
  ModerateListingBodySchema,
  SuspendUserBodySchema,
  type ListingModerationAction,
  type ModeKey,
  type ModerateListingBody,
  type ModerationQueueFilterKind,
  type ModerationQueueItemDto,
  type SuspendUserBody,
} from '@sellox/contracts';
import {
  AdminRbacError,
  assertAdminOnly,
  assertModeratorOrAdmin,
  type AdminActorIdentity,
} from '../../lib/authGuard';

// ============================================================================
// Priority Moderation Queue (`Q10a`), 64-bit `pHash` Hamming `<= 8` Cluster
// Workbench (`Q10b`) & Tier 1–4 Enforcement Helpers (`P3-ADM-02`, `09 §12.4`)
// ============================================================================

export const PHASH_DUPLICATE_MAX_HAMMING_BITS = 8;
const HEX_64BIT_REGEX = /^[0-9a-fA-F]{16}$/;

const NIBBLE_POPCOUNT: readonly number[] = [
  0, 1, 1, 2, 1, 2, 2, 3, 1, 2, 2, 3, 2, 3, 3, 4,
];

export const MODERATION_REASON_TEMPLATES = [
  {
    code: 'POLICY_COMPLIANT',
    label: 'Verified compliant listing (clear false-positive risk signal)',
    defaultAction: 'APPROVE',
  },
  {
    code: 'DUPLICATE_SPAM',
    label: 'Cross-seller duplicate / stolen photo cluster (pHash <= 8 bits)',
    defaultAction: 'REJECT',
  },
  {
    code: 'SCAM_CONFIRMED',
    label: 'Confirmed advance-payment / QR / OTP fraud attempt',
    defaultAction: 'REMOVE',
  },
  {
    code: 'PROHIBITED_WILDLIFE',
    label: 'Protected species (Wildlife Act 1972) or < 8-week pet violation',
    defaultAction: 'REMOVE',
  },
  {
    code: 'FALSE_POSITIVE_RESTORE',
    label: 'Restored after verified ownership evidence',
    defaultAction: 'RESTORE',
  },
] as const;

export interface PhashListingCandidate {
  readonly listingId: string;
  readonly publicCode: string;
  readonly title: string;
  readonly sellerId: string;
  readonly sellerDisplayName: string;
  readonly status: string;
  readonly pHashHex: string;
  readonly thumbnailUrl: string | null;
  readonly createdAt: string;
}

export interface DuplicatePhotoDiffMatch {
  readonly sourceListingId: string;
  readonly matchedListingId: string;
  readonly matchedPublicCode: string;
  readonly matchedTitle: string;
  readonly matchedSellerId: string;
  readonly matchedSellerDisplayName: string;
  readonly matchedStatus: string;
  readonly sourcePhashHex: string;
  readonly matchedPhashHex: string;
  readonly hammingDistanceBits: number;
  readonly similarityPct: number;
  readonly matchedThumbnailUrl: string | null;
  readonly matchedCreatedAt: string;
}

/**
 * Computes exact bit-level Hamming distance (`0..64`) between two 16-hex-char
 * 64-bit perceptual hashes (`Q10b`).
 */
export function computePhashHammingDistance(
  hashA: string,
  hashB: string,
): number {
  const cleanA = hashA.trim().replace(/^0x/i, '');
  const cleanB = hashB.trim().replace(/^0x/i, '');
  if (!HEX_64BIT_REGEX.test(cleanA) || !HEX_64BIT_REGEX.test(cleanB)) {
    throw new Error(
      'pHash values must be 16-character hexadecimal strings (64-bit perceptual hash)',
    );
  }

  let distance = 0;
  for (let i = 0; i < 16; i += 1) {
    const nibA = Number.parseInt(cleanA[i] ?? '0', 16);
    const nibB = Number.parseInt(cleanB[i] ?? '0', 16);
    distance += NIBBLE_POPCOUNT[nibA ^ nibB] ?? 0;
  }
  return distance;
}

/**
 * Computes canonical `Q10a` deterministic moderation priority score:
 * `highestRiskScore * 2 + openReportCount * 25 + LEAST(ageHours * 3, 120)` (`09 §12.4 #1`).
 */
export function computeQ10aPriorityScore(params: {
  readonly highestRiskScore: number;
  readonly openReportCount: number;
  readonly queuedSinceIso: string;
  readonly nowMs?: number;
}): number {
  const nowMs = params.nowMs ?? Date.now();
  const queuedMs = Date.parse(params.queuedSinceIso);
  const ageHours = Number.isFinite(queuedMs)
    ? Math.max(0, (nowMs - queuedMs) / (1000 * 60 * 60))
    : 0;
  const ageBoost = Math.min(ageHours * 3, 120);
  return (
    Math.round(
      (params.highestRiskScore * 2 + params.openReportCount * 25 + ageBoost) *
        100,
    ) / 100
  );
}

export function prioritizeModerationQueue(
  items: readonly ModerationQueueItemDto[],
  filter: {
    readonly kind?: ModerationQueueFilterKind;
    readonly mode?: ModeKey;
  } = {},
): ModerationQueueItemDto[] {
  const kind = filter.kind ?? 'ALL';

  return items
    .filter((item) => {
      if (filter.mode && filter.mode !== 'all' && item.listing.modeKey !== filter.mode) {
        return false;
      }
      switch (kind) {
        case 'REPORTED':
          return item.openReportCount > 0;
        case 'PENDING_REVIEW':
          return item.listing.status === 'PENDING_REVIEW';
        case 'HIGH_RISK':
          return item.riskLevel === 'HIGH' || item.highestRiskScore >= 70;
        case 'ALL':
          return true;
      }
    })
    .slice()
    .sort((a, b) => {
      if (b.priorityScore !== a.priorityScore) {
        return b.priorityScore - a.priorityScore;
      }
      if (b.highestRiskScore !== a.highestRiskScore) {
        return b.highestRiskScore - a.highestRiskScore;
      }
      return Date.parse(a.queuedSince) - Date.parse(b.queuedSince);
    });
}

/**
 * Builds side-by-side cross-seller `pHash` duplicate cluster matches (`Hamming <= 8`).
 * Filters out same-seller relists so moderators focus on cross-seller photo theft.
 */
export function buildDuplicatePhotoClusterDiffs(params: {
  readonly sourceListingId: string;
  readonly sourceSellerId: string;
  readonly sourcePhashHex: string;
  readonly candidates: readonly PhashListingCandidate[];
  readonly maxHammingBits?: number;
}): DuplicatePhotoDiffMatch[] {
  const maxBits = params.maxHammingBits ?? PHASH_DUPLICATE_MAX_HAMMING_BITS;
  const matches: DuplicatePhotoDiffMatch[] = [];

  for (const candidate of params.candidates) {
    if (
      candidate.listingId === params.sourceListingId ||
      candidate.sellerId === params.sourceSellerId
    ) {
      continue;
    }

    const distance = computePhashHammingDistance(
      params.sourcePhashHex,
      candidate.pHashHex,
    );
    if (distance <= maxBits) {
      const similarityPct = Math.round(((64 - distance) / 64) * 1000) / 10;
      matches.push({
        sourceListingId: params.sourceListingId,
        matchedListingId: candidate.listingId,
        matchedPublicCode: candidate.publicCode,
        matchedTitle: candidate.title,
        matchedSellerId: candidate.sellerId,
        matchedSellerDisplayName: candidate.sellerDisplayName,
        matchedStatus: candidate.status,
        sourcePhashHex: params.sourcePhashHex,
        matchedPhashHex: candidate.pHashHex,
        hammingDistanceBits: distance,
        similarityPct,
        matchedThumbnailUrl: candidate.thumbnailUrl,
        matchedCreatedAt: candidate.createdAt,
      });
    }
  }

  return matches.sort(
    (a, b) =>
      a.hammingDistanceBits - b.hammingDistanceBits ||
      Date.parse(a.matchedCreatedAt) - Date.parse(b.matchedCreatedAt),
  );
}

export function buildListingModerationPayload(params: {
  readonly actor: AdminActorIdentity | null | undefined;
  readonly action: ListingModerationAction;
  readonly reasonCode: string;
  readonly note?: string;
  readonly resolveReportIds?: readonly string[];
}): ModerateListingBody {
  assertModeratorOrAdmin(params.actor);

  return ModerateListingBodySchema.parse({
    action: params.action,
    reasonCode: params.reasonCode,
    ...(params.note !== undefined && params.note.trim().length > 0
      ? { note: params.note.trim() }
      : {}),
    ...(params.resolveReportIds !== undefined &&
    params.resolveReportIds.length > 0
      ? { resolveReportIds: [...params.resolveReportIds] }
      : {}),
  });
}

export type EnforcementTier =
  | 'TIER_1_NUDGE'
  | 'TIER_2_WARN'
  | 'TIER_3_TEMP_SUSPEND'
  | 'TIER_4_PERMANENT_BAN';

export function buildTierEnforcementSuspendPayload(params: {
  readonly actor: AdminActorIdentity | null | undefined;
  readonly tier: Exclude<EnforcementTier, 'TIER_1_NUDGE'>;
  readonly targetIsModerator?: boolean;
  readonly reason: string;
  readonly reasonCode: string;
  readonly durationDays?: number;
}): SuspendUserBody {
  if (params.targetIsModerator) {
    assertAdminOnly(params.actor);
  } else {
    assertModeratorOrAdmin(params.actor);
  }

  switch (params.tier) {
    case 'TIER_2_WARN':
      return SuspendUserBodySchema.parse({
        action: 'WARN_USER',
        reason: params.reason,
        reasonCode: params.reasonCode,
      });

    case 'TIER_3_TEMP_SUSPEND': {
      const days = params.durationDays ?? 14;
      if (days < 7 || days > 30) {
        throw new AdminRbacError({
          statusCode: 403,
          code: 'FORBIDDEN',
          message:
            'Tier 3 temporary suspensions require durationDays between 7 and 30 days',
        });
      }
      return SuspendUserBodySchema.parse({
        action: 'SUSPEND_USER',
        reason: params.reason,
        reasonCode: params.reasonCode,
        durationDays: days,
      });
    }

    case 'TIER_4_PERMANENT_BAN':
      return SuspendUserBodySchema.parse({
        action: 'SUSPEND_USER',
        reason: params.reason,
        reasonCode: params.reasonCode,
        durationDays: null,
      });
  }
}
