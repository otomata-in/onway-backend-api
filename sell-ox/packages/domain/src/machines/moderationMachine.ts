import type {
  AppealStatus,
  ListingStatus,
  ModerationActionType,
  NotificationType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  RiskLevel,
  RiskSignalType,
  UserRole,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import {
  assertAdmin,
  assertActiveUser,
  assertModeratorOrAdmin,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

const MS_PER_DAY = 86_400_000;

export const REPORT_HOURLY_RATE_LIMIT = 10;
export const RISK_AUTO_QUARANTINE_SCORE_THRESHOLD = 80;
export const VERIFIED_REPORTS_AUTO_QUARANTINE_THRESHOLD = 3;
export const SEVERE_REPORTS_AUTO_QUARANTINE_THRESHOLD = 2;
export const STANDARD_REPORTS_AUTO_QUARANTINE_THRESHOLD = 3;
export const APPEAL_SUBMISSION_WINDOW_DAYS = 7;
export const TIER_2_TRUST_SCORE_PENALTY = 15;
export const TIER_3_MIN_SUSPEND_DAYS = 7;
export const TIER_3_MAX_SUSPEND_DAYS = 30;

export const HIGH_SEVERITY_REPORT_REASONS: ReadonlySet<ReportReason> = new Set<ReportReason>([
  'SCAM',
  'PROHIBITED_ITEM',
  'OFFENSIVE',
]);

export interface ReporterWeightInput {
  readonly phoneVerified?: boolean;
  readonly govtIdVerified?: boolean;
  readonly trustScore?: number;
  readonly accountAgeHours?: number;
}

/**
 * Computes anti-brigading reporter trust weight:
 * - `!phoneVerified` => `0`
 * - `phoneVerified && ageHours < 48` => `0.25`
 * - `phoneVerified && ageHours >= 48 && (govtIdVerified || trustScore >= 75)` => `1.5`
 * - `phoneVerified && ageHours >= 48` => `1.0`
 */
export function computeReporterWeight(actor: ReporterWeightInput): number {
  if (!actor.phoneVerified) {
    return 0;
  }
  const ageHours = actor.accountAgeHours ?? 72;
  if (ageHours < 48) {
    return 0.25;
  }
  if (actor.govtIdVerified || (actor.trustScore ?? 50) >= 75) {
    return 1.5;
  }
  return 1.0;
}

export const APPEALABLE_MODERATION_ACTIONS: ReadonlySet<ModerationActionType> =
  new Set<ModerationActionType>(['REJECT', 'REMOVE', 'SUSPEND_USER']);

export const CANONICAL_MODERATION_REASON_CODES = [
  'SCAM_ADVANCE_PAYMENT',
  'SCAM_PAYMENT_QR',
  'SCAM_STOLEN_PHOTO',
  'SCAM_BAIT_PRICING',
  'PROHIBITED_WEAPONS',
  'PROHIBITED_NARCOTICS',
  'PROHIBITED_WILDLIFE',
  'PROHIBITED_MEDICAL',
  'PROHIBITED_STOLEN_GOODS',
  'PROHIBITED_COUNTERFEIT',
  'PROHIBITED_ADULT_NCII',
  'PROHIBITED_DISCRIMINATORY',
  'SPAM_RELIST',
  'SPAM_MASS_MESSAGING',
  'WRONG_CATEGORY',
  'STOCK_PHOTO',
  'HARASSMENT',
  'MCP_SCRAPING_ABUSE',
  'STATUTORY_TAKEDOWN_IT_RULES',
  'FALSE_POSITIVE_CLEAR',
] as const;

export type ModerationReasonCode = (typeof CANONICAL_MODERATION_REASON_CODES)[number];

export type EnforcementTier =
  | 'TIER_1_NUDGE'
  | 'TIER_2_STRIKE'
  | 'TIER_3_TEMP_SUSPEND'
  | 'TIER_4_PERMANENT_BAN'
  | 'COUNTER_ACTION';

export interface ReportSnapshot {
  readonly id: string;
  readonly reporterId: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetOwnerId: string;
  readonly reason: ReportReason;
  readonly notes: string | null;
  readonly status: ReportStatus;
  readonly assignedToId: string | null;
  readonly resolvedById: string | null;
  readonly resolvedAt: Date | null;
  readonly createdAt: Date;
}

export interface RiskSignalSnapshot {
  readonly id: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly signalType: RiskSignalType;
  readonly score: number;
  readonly riskLevel: RiskLevel;
  readonly details: Readonly<Record<string, unknown>>;
  readonly resolvedAt: Date | null;
  readonly createdAt: Date;
}

export interface ModerationActionSnapshot {
  readonly id: string;
  readonly moderatorId: string;
  readonly actionType: ModerationActionType;
  readonly tier: EnforcementTier;
  readonly reasonCode: string;
  readonly notes: string | null;
  readonly targetListingId: string | null;
  readonly targetUserId: string | null;
  readonly durationDays: number | null;
  readonly createdAt: Date;
}

export interface ModerationAppealSnapshot {
  readonly id: string;
  readonly moderationActionId: string;
  readonly appellantUserId: string;
  readonly originalModeratorId: string | null;
  readonly originalActionType: ModerationActionType;
  readonly isTier4PermanentBan: boolean;
  readonly status: AppealStatus;
  readonly reasonText: string;
  readonly reviewerId: string | null;
  readonly decisionNote: string | null;
  readonly decidedAt: Date | null;
  readonly createdAt: Date;
}

export type ModerationSideEffect =
  | {
      readonly kind: 'AUTO_QUARANTINE_LISTING';
      readonly listingId: string;
      readonly aggregateRiskScore: number;
      readonly reason: string;
    }
  | {
      readonly kind: 'CREATE_RISK_SIGNAL';
      readonly targetType: ReportTargetType;
      readonly targetId: string;
      readonly signalType: RiskSignalType;
      readonly riskLevel: RiskLevel;
      readonly score: number;
      readonly reason: string;
    }
  | {
      readonly kind: 'RESOLVE_OPEN_REPORTS';
      readonly targetType: ReportTargetType;
      readonly targetId: string;
      readonly resolution: Extract<ReportStatus, 'ACTIONED' | 'DISMISSED'>;
    }
  | {
      readonly kind: 'RESOLVE_OPEN_RISK_SIGNALS';
      readonly targetId: string;
    }
  | {
      readonly kind: 'APPLY_LISTING_MODERATION';
      readonly listingId: string;
      readonly actionType: Extract<ModerationActionType, 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE'>;
      readonly reasonCode: string;
    }
  | {
      readonly kind: 'APPLY_USER_ENFORCEMENT';
      readonly userId: string;
      readonly actionType: Extract<ModerationActionType, 'WARN_USER' | 'SUSPEND_USER' | 'UNSUSPEND_USER'>;
      readonly durationDays: number | null;
      readonly strikeIncrement: number;
      readonly trustScoreDelta: number;
      readonly retainBannedIdentityHash: boolean;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<
        NotificationType,
        'LISTING_APPROVED' | 'LISTING_REJECTED' | 'SAFETY_ALERT' | 'SYSTEM'
      >;
    };

export interface SubmitReportInput {
  readonly id: string;
  readonly reporterId: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetOwnerId: string;
  readonly reason: ReportReason;
  readonly notes?: string | null;
  readonly alreadyReportedWithin24h?: boolean;
  readonly reportsSubmittedInLastHour?: number;
  /**
   * Legacy count of prior distinct `phoneVerified` reporters (`>= 48h` account age) for
   * severe reports on this target. Used as fallback when 48h severe metrics are omitted.
   */
  readonly priorDistinctVerifiedHighSevReporters24h?: number;
  readonly reporterAccountAgeHours?: number;
  readonly reporterGovtIdVerified?: boolean;
  readonly reporterTrustScore?: number;
  /** Prior distinct verified severe reporters within 48h (excluding current reporter). */
  readonly priorDistinctSevereReporters48h?: number;
  /** Sum of reporter weights for prior severe reporters within 48h (excluding current reporter). */
  readonly priorWeightedSevereTotal48h?: number;
  /** Prior distinct verified standard reporters within 72h (excluding current reporter). */
  readonly priorDistinctStandardReporters72h?: number;
  /** Sum of reporter weights for prior standard reporters within 72h (excluding current reporter). */
  readonly priorWeightedStandardTotal72h?: number;
  /** Listing owner's account age in hours (used for Case B new-seller fast quarantine). */
  readonly sellerAccountAgeHours?: number;
  /** Listing owner's trust score (0..100). */
  readonly sellerTrustScore?: number;
  /** Whether the listing owner has verified government ID. */
  readonly sellerGovtIdVerified?: boolean;
  readonly currentListingStatus?: ListingStatus;
}

export type ReportCommand =
  | { readonly type: 'CLAIM' }
  | { readonly type: 'RESOLVE_ACTIONED' }
  | { readonly type: 'DISMISS' };

export interface ExecuteModerationActionInput {
  readonly id: string;
  readonly actionType: ModerationActionType;
  readonly reasonCode: string;
  readonly notes?: string | null;
  readonly targetListingId?: string | null;
  readonly targetUserId?: string | null;
  readonly targetOwnerId: string;
  readonly targetUserRole?: UserRole;
  /** For `SUSPEND_USER`: `7..30` days (Tier 3) or `null` (Tier 4 permanent ban). */
  readonly durationDays?: number | null;
  /** Set `true` when `UNSUSPEND_USER` targets a Tier-4 permanent ban (`suspendedUntil === null`). */
  readonly isOverturningPermanentBan?: boolean;
  /** Set `true` to accompany `REMOVE`/`REJECT` with a Tier-2 formal strike (`-15` trustScore). */
  readonly issueTier2Strike?: boolean;
}

export type AppealCommand =
  | { readonly type: 'CLAIM' }
  | {
      readonly type: 'DECIDE_UPHELD';
      readonly decisionNote: string;
    }
  | {
      readonly type: 'DECIDE_OVERTURNED';
      readonly counterActionId: string;
      readonly decisionNote: string;
    };

/**
 * Computes aggregate listing risk score (`0..100`) and `RiskLevel` (`11 §6.1`):
 * `ListingRiskScore = min(100, round(max_i(score_i) + 0.35 * sum_{j != i_max}(score_j)))`
 */
export function computeAggregateRiskScore(scores: readonly number[]): {
  readonly riskScore: number;
  readonly riskLevel: RiskLevel;
} {
  const validScores = scores
    .filter((s) => Number.isFinite(s) && s > 0)
    .map((s) => Math.min(100, Math.max(0, s)));

  if (validScores.length === 0) {
    return Object.freeze({ riskScore: 0, riskLevel: 'LOW' });
  }

  const sorted = [...validScores].sort((a, b) => b - a);
  const maxScore = sorted[0] ?? 0;
  let secondarySum = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    secondarySum += sorted[i] ?? 0;
  }

  const riskScore = Math.min(100, Math.round(maxScore + 0.35 * secondarySum));
  const riskLevel: RiskLevel =
    riskScore >= RISK_AUTO_QUARANTINE_SCORE_THRESHOLD
      ? 'HIGH'
      : riskScore >= 40
        ? 'MEDIUM'
        : 'LOW';

  return Object.freeze({ riskScore, riskLevel });
}

/**
 * Pure factory filing a user `Report` (`OPEN`) and evaluating single- vs. multi-reporter
 * inappropriate ad suspension rules (`Case A..D`, anti-brigading weights).
 */
export function evaluateReportSubmission(
  input: SubmitReportInput,
  ctx: MachineContext,
): TransitionResult<ReportSnapshot, ModerationSideEffect> & {
  readonly hideForReporter: boolean;
} {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.reporterId) {
    throw DomainError.forbidden('Authenticated user must match reporterId');
  }

  if (input.reporterId === input.targetOwnerId || input.reporterId === input.targetId) {
    throw DomainError.validation('Users cannot report themselves or their own content', [
      { field: 'targetId', issue: 'self_report', message: 'Self-reporting is not permitted' },
    ]);
  }

  if (input.alreadyReportedWithin24h) {
    throw DomainError.conflict(
      'You have already submitted a report for this target within the last 24 hours',
    );
  }

  if (
    input.reportsSubmittedInLastHour !== undefined &&
    input.reportsSubmittedInLastHour >= REPORT_HOURLY_RATE_LIMIT
  ) {
    throw DomainError.rateLimited(
      `Report submission limit exceeded (max ${REPORT_HOURLY_RATE_LIMIT} reports/hour)`,
    );
  }

  const snapshot: ReportSnapshot = {
    id: input.id,
    reporterId: input.reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    targetOwnerId: input.targetOwnerId,
    reason: input.reason,
    notes: input.notes?.trim() ? input.notes.trim() : null,
    status: 'OPEN',
    assignedToId: null,
    resolvedById: null,
    resolvedAt: null,
    createdAt: ctx.now,
  };

  const events: DomainEvent[] = [
    createDomainEvent(
      'ReportSubmitted',
      {
        reportId: snapshot.id,
        reason: snapshot.reason,
      },
      {
        now: ctx.now,
        aggregateType: 'Report',
        aggregateId: snapshot.id,
        actorId: actor.userId,
        ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
      },
    ),
  ];

  const effects: ModerationSideEffect[] = [];
  const hideForReporter = input.targetType === 'LISTING';
  const isHighSev = HIGH_SEVERITY_REPORT_REASONS.has(input.reason);
  const canQuarantineListing =
    input.targetType === 'LISTING' &&
    (input.currentListingStatus === undefined || input.currentListingStatus === 'ACTIVE');

  const reporterWeight = computeReporterWeight({
    phoneVerified: Boolean(actor.phoneVerified),
    ...(input.reporterGovtIdVerified !== undefined
      ? { govtIdVerified: input.reporterGovtIdVerified }
      : actor.govtIdVerified !== undefined
        ? { govtIdVerified: actor.govtIdVerified }
        : {}),
    ...(input.reporterTrustScore !== undefined
      ? { trustScore: input.reporterTrustScore }
      : actor.trustScore !== undefined
        ? { trustScore: actor.trustScore }
        : {}),
    accountAgeHours: input.reporterAccountAgeHours ?? 72,
  });

  if (reporterWeight > 0) {
    if (isHighSev) {
      const priorDistinctSevere =
        input.priorDistinctSevereReporters48h ??
        input.priorDistinctVerifiedHighSevReporters24h ??
        0;
      const priorWeightedSevere =
        input.priorWeightedSevereTotal48h ??
        input.priorDistinctVerifiedHighSevReporters24h ??
        0;
      const distinctSevereReporters = priorDistinctSevere + 1;
      const weightedSevereTotal = priorWeightedSevere + reporterWeight;

      if (
        distinctSevereReporters >= SEVERE_REPORTS_AUTO_QUARANTINE_THRESHOLD &&
        weightedSevereTotal >= 2.0
      ) {
        // Case C: Multi-reporter severe (48h)
        events.push(
          createDomainEvent(
            'RiskThresholdBreached',
            {
              targetId: input.targetId,
              aggregateScore: 85,
            },
            {
              now: ctx.now,
              aggregateType: 'Report',
              aggregateId: snapshot.id,
              actorId: actor.userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );

        if (canQuarantineListing) {
          effects.push({
            kind: 'AUTO_QUARANTINE_LISTING',
            listingId: input.targetId,
            aggregateRiskScore: 85,
            reason: 'HIGH_VERIFIED_REPORT_VELOCITY',
          });
        }
      } else if (reporterWeight >= 1.0) {
        // Case B: Single severe report from trusted/verified reporter
        const isBrandNewUnverifiedSeller =
          input.sellerAccountAgeHours !== undefined &&
          input.sellerAccountAgeHours < 48 &&
          (input.sellerTrustScore ?? 50) < 50 &&
          !input.sellerGovtIdVerified;

        if (isBrandNewUnverifiedSeller) {
          events.push(
            createDomainEvent(
              'RiskThresholdBreached',
              {
                targetId: input.targetId,
                aggregateScore: 80,
              },
              {
                now: ctx.now,
                aggregateType: 'Report',
                aggregateId: snapshot.id,
                actorId: actor.userId,
                ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
              },
            ),
          );

          if (canQuarantineListing) {
            effects.push({
              kind: 'AUTO_QUARANTINE_LISTING',
              listingId: input.targetId,
              aggregateRiskScore: 80,
              reason: 'SINGLE_SEVERE_REPORT_NEW_SELLER',
            });
          }
        } else {
          effects.push({
            kind: 'CREATE_RISK_SIGNAL',
            targetType: input.targetType,
            targetId: input.targetId,
            signalType: 'HIGH_REPORT_VELOCITY',
            riskLevel: 'MEDIUM',
            score: 45,
            reason: input.reason,
          });
        }
      }
    } else {
      // Standard report reasons
      const priorDistinctStandard = input.priorDistinctStandardReporters72h ?? 0;
      const priorWeightedStandard =
        input.priorWeightedStandardTotal72h ?? priorDistinctStandard;
      const distinctStandardReporters = priorDistinctStandard + 1;
      const weightedStandardTotal = priorWeightedStandard + reporterWeight;

      if (
        distinctStandardReporters >= STANDARD_REPORTS_AUTO_QUARANTINE_THRESHOLD &&
        weightedStandardTotal >= 3.0
      ) {
        // Case D: Multi-reporter standard (72h)
        events.push(
          createDomainEvent(
            'RiskThresholdBreached',
            {
              targetId: input.targetId,
              aggregateScore: 75,
            },
            {
              now: ctx.now,
              aggregateType: 'Report',
              aggregateId: snapshot.id,
              actorId: actor.userId,
              ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
            },
          ),
        );

        if (canQuarantineListing) {
          effects.push({
            kind: 'AUTO_QUARANTINE_LISTING',
            listingId: input.targetId,
            aggregateRiskScore: 75,
            reason: 'MULTI_REPORTER_STANDARD_THRESHOLD',
          });
        }
      }
      // Case A: Single standard report -> stays ACTIVE, hideForReporter: true
    }
  }

  const base = createTransitionResult({
    state: snapshot,
    events,
    effects,
  });

  return Object.freeze({
    ...base,
    hideForReporter,
  });
}

/** Backward-compatible alias for `evaluateReportSubmission`. */
export const submitReport = evaluateReportSubmission;

/**
 * Pure state machine transitioning `ReportSnapshot` (`OPEN -> IN_REVIEW -> ACTIONED | DISMISSED`
 * plus direct `OPEN -> ACTIONED | DISMISSED` per `10 §15.2–15.3`).
 */
export function transitionReport(
  report: ReportSnapshot,
  command: ReportCommand,
  ctx: MachineContext,
): TransitionResult<ReportSnapshot, ModerationSideEffect> {
  assertValidClock(ctx.now);
  const moderator = assertModeratorOrAdmin(ctx);

  switch (command.type) {
    case 'CLAIM': {
      if (report.status !== 'OPEN') {
        throw DomainError.invalidTransition(
          `Only OPEN reports can be claimed (current: ${report.status})`,
        );
      }

      return createTransitionResult({
        state: {
          ...report,
          status: 'IN_REVIEW',
          assignedToId: moderator.userId,
        },
        events: [],
        effects: [],
      });
    }

    case 'RESOLVE_ACTIONED': {
      if (report.status !== 'OPEN' && report.status !== 'IN_REVIEW') {
        throw DomainError.invalidTransition(
          `Report in status ${report.status} is already resolved`,
        );
      }

      return createTransitionResult({
        state: {
          ...report,
          status: 'ACTIONED',
          assignedToId: report.assignedToId ?? moderator.userId,
          resolvedById: moderator.userId,
          resolvedAt: ctx.now,
        },
        events: [],
        effects: [{ kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: report.targetId }],
      });
    }

    case 'DISMISS': {
      if (report.status !== 'OPEN' && report.status !== 'IN_REVIEW') {
        throw DomainError.invalidTransition(
          `Report in status ${report.status} is already resolved`,
        );
      }

      return createTransitionResult({
        state: {
          ...report,
          status: 'DISMISSED',
          assignedToId: report.assignedToId ?? moderator.userId,
          resolvedById: moderator.userId,
          resolvedAt: ctx.now,
        },
        events: [],
        effects: [{ kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: report.targetId }],
      });
    }
  }
}

/**
 * Pure risk-signal evaluator recording a new `RiskSignalSnapshot`, computing aggregate score,
 * and emitting `AUTO_QUARANTINE_LISTING` (`ACTIVE -> PENDING_REVIEW`) when `score >= 80`
 * or `distinctVerifiedReports24h >= 3` (`10 §15.3`, `11 §6.1`).
 */
export function recordRiskSignalAndEvaluateQuarantine(
  input: {
    readonly id: string;
    readonly targetType: ReportTargetType;
    readonly targetId: string;
    readonly signalType: RiskSignalType;
    readonly score: number;
    readonly details?: Readonly<Record<string, unknown>>;
    readonly existingOpenSignalScores?: readonly number[];
    readonly distinctVerifiedReports24h?: number;
    readonly currentListingStatus?: ListingStatus;
    readonly forceAutoHold?: boolean;
  },
  ctx: MachineContext,
): TransitionResult<RiskSignalSnapshot, ModerationSideEffect> & {
  readonly aggregateRiskScore: number;
  readonly aggregateRiskLevel: RiskLevel;
  readonly quarantined: boolean;
} {
  assertValidClock(ctx.now);
  const actor = resolveActor(ctx);
  if (actor.kind !== 'SYSTEM_WORKER' && actor.kind !== 'MODERATOR' && actor.kind !== 'ADMIN') {
    throw DomainError.forbidden('Only SYSTEM_WORKER or moderators can record risk signals');
  }

  if (!Number.isFinite(input.score) || input.score < 0 || input.score > 100) {
    throw DomainError.validation('RiskSignal score must be between 0 and 100');
  }

  const singleLevel: RiskLevel =
    input.score >= RISK_AUTO_QUARANTINE_SCORE_THRESHOLD
      ? 'HIGH'
      : input.score >= 40
        ? 'MEDIUM'
        : 'LOW';

  const snapshot: RiskSignalSnapshot = {
    id: input.id,
    targetType: input.targetType,
    targetId: input.targetId,
    signalType: input.signalType,
    score: Math.round(input.score),
    riskLevel: singleLevel,
    details: Object.freeze({ ...(input.details ?? {}) }),
    resolvedAt: null,
    createdAt: ctx.now,
  };

  const allScores = [...(input.existingOpenSignalScores ?? []), snapshot.score];
  const { riskScore: aggregateRiskScore, riskLevel: aggregateRiskLevel } =
    computeAggregateRiskScore(allScores);

  const events: DomainEvent[] = [
    createDomainEvent(
      'RiskSignalCreated',
      {
        riskSignalId: snapshot.id,
        signalType: snapshot.signalType,
        riskLevel: snapshot.riskLevel,
      },
      {
        now: ctx.now,
        aggregateType: 'RiskSignal',
        aggregateId: snapshot.id,
        ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
      },
    ),
  ];

  const thresholdBreached =
    aggregateRiskScore >= RISK_AUTO_QUARANTINE_SCORE_THRESHOLD ||
    Boolean(input.forceAutoHold) ||
    (input.distinctVerifiedReports24h ?? 0) >= VERIFIED_REPORTS_AUTO_QUARANTINE_THRESHOLD;

  const effects: ModerationSideEffect[] = [];
  let quarantined = false;

  if (thresholdBreached) {
    const effectiveAggregate = Math.max(aggregateRiskScore, RISK_AUTO_QUARANTINE_SCORE_THRESHOLD);
    events.push(
      createDomainEvent(
        'RiskThresholdBreached',
        {
          targetId: input.targetId,
          aggregateScore: effectiveAggregate,
        },
        {
          now: ctx.now,
          aggregateType: 'RiskSignal',
          aggregateId: snapshot.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      ),
    );

    if (
      input.targetType === 'LISTING' &&
      (input.currentListingStatus === undefined || input.currentListingStatus === 'ACTIVE')
    ) {
      quarantined = true;
      effects.push({
        kind: 'AUTO_QUARANTINE_LISTING',
        listingId: input.targetId,
        aggregateRiskScore: effectiveAggregate,
        reason: input.signalType,
      });
    }
  }

  const base = createTransitionResult({
    state: snapshot,
    events,
    effects,
  });

  return Object.freeze({
    ...base,
    aggregateRiskScore,
    aggregateRiskLevel: thresholdBreached ? 'HIGH' : aggregateRiskLevel,
    quarantined,
  });
}

/**
 * Pure Tier 1–4 `ModerationAction` execution machine (`10 §16`, `11 §8.2–8.3`).
 */
export function executeModerationAction(
  input: ExecuteModerationActionInput,
  ctx: MachineContext,
): TransitionResult<ModerationActionSnapshot, ModerationSideEffect> {
  assertValidClock(ctx.now);
  const moderator = assertModeratorOrAdmin(ctx);

  if (moderator.userId === input.targetOwnerId) {
    throw DomainError.forbidden('Moderators cannot execute moderation actions on their own account or listings');
  }

  if (
    (input.targetUserRole === 'MODERATOR' || input.targetUserRole === 'ADMIN') &&
    moderator.role !== 'ADMIN'
  ) {
    throw DomainError.forbidden('Only an ADMIN can moderate a MODERATOR or ADMIN account');
  }

  if (input.actionType === 'UNSUSPEND_USER' && input.isOverturningPermanentBan) {
    assertAdmin(ctx);
  }

  const reasonCode = input.reasonCode.trim();
  if (reasonCode.length === 0) {
    throw DomainError.validation('ModerationAction requires a non-empty reasonCode', [
      { field: 'reasonCode', issue: 'required', message: 'reasonCode is required' },
    ]);
  }

  const hasListingTarget =
    input.targetListingId !== undefined && input.targetListingId !== null;
  const hasUserTarget =
    input.targetUserId !== undefined && input.targetUserId !== null;

  const isListingAction =
    input.actionType === 'APPROVE' ||
    input.actionType === 'REJECT' ||
    input.actionType === 'REMOVE' ||
    input.actionType === 'RESTORE';

  if (isListingAction && !hasListingTarget) {
    throw DomainError.validation(`${input.actionType} requires targetListingId`);
  }
  if (!isListingAction && !hasUserTarget) {
    throw DomainError.validation(`${input.actionType} requires targetUserId`);
  }

  let tier: EnforcementTier = 'COUNTER_ACTION';
  let durationDays: number | null = null;
  const effects: ModerationSideEffect[] = [];

  switch (input.actionType) {
    case 'APPROVE': {
      tier = 'TIER_1_NUDGE';
      const listingId = input.targetListingId!;
      effects.push(
        { kind: 'APPLY_LISTING_MODERATION', listingId, actionType: 'APPROVE', reasonCode },
        { kind: 'RESOLVE_OPEN_REPORTS', targetType: 'LISTING', targetId: listingId, resolution: 'DISMISSED' },
        { kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: listingId },
        { kind: 'ENQUEUE_NOTIFICATION', userId: input.targetOwnerId, notificationType: 'LISTING_APPROVED' },
      );
      break;
    }

    case 'REJECT': {
      tier = input.issueTier2Strike ? 'TIER_2_STRIKE' : 'TIER_1_NUDGE';
      const listingId = input.targetListingId!;
      effects.push(
        { kind: 'APPLY_LISTING_MODERATION', listingId, actionType: 'REJECT', reasonCode },
        { kind: 'RESOLVE_OPEN_REPORTS', targetType: 'LISTING', targetId: listingId, resolution: 'ACTIONED' },
        { kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: listingId },
        { kind: 'ENQUEUE_NOTIFICATION', userId: input.targetOwnerId, notificationType: 'LISTING_REJECTED' },
      );
      if (input.issueTier2Strike) {
        effects.push({
          kind: 'APPLY_USER_ENFORCEMENT',
          userId: input.targetOwnerId,
          actionType: 'WARN_USER',
          durationDays: null,
          strikeIncrement: 1,
          trustScoreDelta: -TIER_2_TRUST_SCORE_PENALTY,
          retainBannedIdentityHash: false,
        });
      }
      break;
    }

    case 'REMOVE': {
      tier = 'TIER_2_STRIKE';
      const listingId = input.targetListingId!;
      const issueStrike = input.issueTier2Strike ?? true;
      effects.push(
        { kind: 'APPLY_LISTING_MODERATION', listingId, actionType: 'REMOVE', reasonCode },
        { kind: 'RESOLVE_OPEN_REPORTS', targetType: 'LISTING', targetId: listingId, resolution: 'ACTIONED' },
        { kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: listingId },
        { kind: 'ENQUEUE_NOTIFICATION', userId: input.targetOwnerId, notificationType: 'LISTING_REJECTED' },
      );
      if (issueStrike) {
        effects.push({
          kind: 'APPLY_USER_ENFORCEMENT',
          userId: input.targetOwnerId,
          actionType: 'WARN_USER',
          durationDays: null,
          strikeIncrement: 1,
          trustScoreDelta: -TIER_2_TRUST_SCORE_PENALTY,
          retainBannedIdentityHash: false,
        });
      }
      break;
    }

    case 'RESTORE': {
      tier = 'COUNTER_ACTION';
      const listingId = input.targetListingId!;
      effects.push(
        { kind: 'APPLY_LISTING_MODERATION', listingId, actionType: 'RESTORE', reasonCode },
        { kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: listingId },
        { kind: 'ENQUEUE_NOTIFICATION', userId: input.targetOwnerId, notificationType: 'LISTING_APPROVED' },
      );
      break;
    }

    case 'WARN_USER': {
      tier = 'TIER_2_STRIKE';
      const userId = input.targetUserId!;
      effects.push(
        {
          kind: 'APPLY_USER_ENFORCEMENT',
          userId,
          actionType: 'WARN_USER',
          durationDays: null,
          strikeIncrement: 1,
          trustScoreDelta: -TIER_2_TRUST_SCORE_PENALTY,
          retainBannedIdentityHash: false,
        },
        { kind: 'RESOLVE_OPEN_REPORTS', targetType: 'USER', targetId: userId, resolution: 'ACTIONED' },
        { kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: userId },
        { kind: 'ENQUEUE_NOTIFICATION', userId, notificationType: 'SYSTEM' },
      );
      break;
    }

    case 'SUSPEND_USER': {
      const userId = input.targetUserId!;
      if (input.durationDays === null || input.durationDays === undefined) {
        // Tier 4 Permanent Ban (`10 §1.1`, `11 §8.2`)
        tier = 'TIER_4_PERMANENT_BAN';
        durationDays = null;
      } else {
        if (
          !Number.isInteger(input.durationDays) ||
          input.durationDays < TIER_3_MIN_SUSPEND_DAYS ||
          input.durationDays > TIER_3_MAX_SUSPEND_DAYS
        ) {
          throw DomainError.validation(
            `Tier-3 temporary suspension durationDays must be ${TIER_3_MIN_SUSPEND_DAYS}..${TIER_3_MAX_SUSPEND_DAYS} days (or null for Tier-4 permanent ban)`,
            [
              {
                field: 'durationDays',
                issue: 'out_of_range',
                message: 'Temporary suspension must be between 7 and 30 days',
              },
            ],
          );
        }
        tier = 'TIER_3_TEMP_SUSPEND';
        durationDays = input.durationDays;
      }

      effects.push(
        {
          kind: 'APPLY_USER_ENFORCEMENT',
          userId,
          actionType: 'SUSPEND_USER',
          durationDays,
          strikeIncrement: 1,
          trustScoreDelta: tier === 'TIER_4_PERMANENT_BAN' ? -100 : -25,
          retainBannedIdentityHash: tier === 'TIER_4_PERMANENT_BAN',
        },
        { kind: 'RESOLVE_OPEN_REPORTS', targetType: 'USER', targetId: userId, resolution: 'ACTIONED' },
        { kind: 'RESOLVE_OPEN_RISK_SIGNALS', targetId: userId },
        { kind: 'ENQUEUE_NOTIFICATION', userId, notificationType: 'SAFETY_ALERT' },
      );
      break;
    }

    case 'UNSUSPEND_USER': {
      tier = 'COUNTER_ACTION';
      const userId = input.targetUserId!;
      effects.push(
        {
          kind: 'APPLY_USER_ENFORCEMENT',
          userId,
          actionType: 'UNSUSPEND_USER',
          durationDays: null,
          strikeIncrement: 0,
          trustScoreDelta: 0,
          retainBannedIdentityHash: false,
        },
        { kind: 'ENQUEUE_NOTIFICATION', userId, notificationType: 'SYSTEM' },
      );
      break;
    }
  }

  const snapshot: ModerationActionSnapshot = {
    id: input.id,
    moderatorId: moderator.userId,
    actionType: input.actionType,
    tier,
    reasonCode,
    notes: input.notes?.trim() ? input.notes.trim() : null,
    targetListingId: input.targetListingId ?? null,
    targetUserId: input.targetUserId ?? null,
    durationDays,
    createdAt: ctx.now,
  };

  const event = createDomainEvent(
    'ModerationActionRecorded',
    {
      moderationActionId: snapshot.id,
      actionType: snapshot.actionType,
    },
    {
      now: ctx.now,
      aggregateType: 'ModerationAction',
      aggregateId: snapshot.id,
      actorId: moderator.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects,
  });
}

/**
 * Pure factory creating a `ModerationAppealSnapshot` (`SUBMITTED`) within the 7-day window.
 * Suspended users (`UserStatus === 'SUSPENDED'`) are explicitly allowed to submit appeals (`10 §16.3`).
 */
export function submitModerationAppeal(
  input: {
    readonly id: string;
    readonly moderationAction: Pick<
      ModerationActionSnapshot,
      'id' | 'moderatorId' | 'actionType' | 'tier' | 'createdAt'
    >;
    readonly affectedOwnerId: string;
    readonly reasonText: string;
    readonly hasExistingAppealForAction?: boolean;
  },
  ctx: MachineContext,
): TransitionResult<ModerationAppealSnapshot, ModerationSideEffect> {
  assertValidClock(ctx.now);
  const actor = resolveActor(ctx);

  // Allow ACTIVE or SUSPENDED owner (block DELETED or unauthenticated/other users)
  if (!actor.userId || actor.userId !== input.affectedOwnerId || actor.userStatus === 'DELETED') {
    throw DomainError.forbidden('Only the affected user can appeal this moderation action');
  }

  if (!APPEALABLE_MODERATION_ACTIONS.has(input.moderationAction.actionType)) {
    throw DomainError.invalidTransition(
      `Moderation action ${input.moderationAction.actionType} is not eligible for appeal`,
    );
  }

  if (input.hasExistingAppealForAction) {
    throw DomainError.conflict('An appeal has already been submitted for this moderation action');
  }

  const windowEndMs =
    input.moderationAction.createdAt.getTime() + APPEAL_SUBMISSION_WINDOW_DAYS * MS_PER_DAY;
  if (ctx.now.getTime() > windowEndMs) {
    throw DomainError.invalidTransition(
      `Appeal window (${APPEAL_SUBMISSION_WINDOW_DAYS} days) has closed`,
    );
  }

  const trimmedReason = input.reasonText.trim();
  if (trimmedReason.length < 10) {
    throw DomainError.validation('Appeal explanation must be at least 10 characters', [
      { field: 'reasonText', issue: 'too_short', message: 'Provide at least 10 characters' },
    ]);
  }

  const snapshot: ModerationAppealSnapshot = {
    id: input.id,
    moderationActionId: input.moderationAction.id,
    appellantUserId: input.affectedOwnerId,
    originalModeratorId: input.moderationAction.moderatorId,
    originalActionType: input.moderationAction.actionType,
    isTier4PermanentBan: input.moderationAction.tier === 'TIER_4_PERMANENT_BAN',
    status: 'SUBMITTED',
    reasonText: trimmedReason,
    reviewerId: null,
    decisionNote: null,
    decidedAt: null,
    createdAt: ctx.now,
  };

  const event = createDomainEvent(
    'ModerationAppealSubmitted',
    {
      appealId: snapshot.id,
      moderationActionId: snapshot.moderationActionId,
    },
    {
      now: ctx.now,
      aggregateType: 'ModerationAction',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [],
  });
}

/**
 * Pure four-eyes `ModerationAppeal` transition machine (`SUBMITTED -> IN_REVIEW -> UPHELD | OVERTURNED`
 * per `10 §16.3–16.4`, `11 §8.4`).
 */
export function transitionModerationAppeal(
  appeal: ModerationAppealSnapshot,
  command: AppealCommand,
  ctx: MachineContext,
): TransitionResult<ModerationAppealSnapshot, ModerationSideEffect> {
  assertValidClock(ctx.now);
  const reviewer = appeal.isTier4PermanentBan
    ? assertAdmin(ctx)
    : assertModeratorOrAdmin(ctx);

  // Strict Four-Eyes Principle (`10 §16.4`, `11 §8.4`)
  if (appeal.originalModeratorId !== null && reviewer.userId === appeal.originalModeratorId) {
    throw DomainError.forbidden(
      'Four-eyes principle: original moderator cannot claim or decide their own moderation appeal',
    );
  }

  switch (command.type) {
    case 'CLAIM': {
      if (appeal.status !== 'SUBMITTED') {
        throw DomainError.invalidTransition(
          `Cannot claim appeal in status ${appeal.status}`,
        );
      }

      return createTransitionResult({
        state: {
          ...appeal,
          status: 'IN_REVIEW',
          reviewerId: reviewer.userId,
        },
        events: [],
        effects: [],
      });
    }

    case 'DECIDE_UPHELD': {
      if (appeal.status !== 'IN_REVIEW' && appeal.status !== 'SUBMITTED') {
        throw DomainError.invalidTransition(
          `Cannot decide appeal in status ${appeal.status}`,
        );
      }

      const note = command.decisionNote.trim();
      if (note.length === 0) {
        throw DomainError.validation('Appeal decision requires a non-empty decisionNote');
      }

      return createTransitionResult({
        state: {
          ...appeal,
          status: 'UPHELD',
          reviewerId: reviewer.userId,
          decisionNote: note,
          decidedAt: ctx.now,
        },
        events: [],
        effects: [
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: appeal.appellantUserId,
            notificationType: 'SYSTEM',
          },
        ],
      });
    }

    case 'DECIDE_OVERTURNED': {
      if (appeal.status !== 'IN_REVIEW' && appeal.status !== 'SUBMITTED') {
        throw DomainError.invalidTransition(
          `Cannot decide appeal in status ${appeal.status}`,
        );
      }

      const note = command.decisionNote.trim();
      if (note.length === 0) {
        throw DomainError.validation('Appeal decision requires a non-empty decisionNote');
      }

      const inverseActionType: ModerationActionType =
        appeal.originalActionType === 'SUSPEND_USER' ? 'UNSUSPEND_USER' : 'RESTORE';

      const event = createDomainEvent(
        'ModerationActionRecorded',
        {
          moderationActionId: command.counterActionId,
          actionType: inverseActionType,
        },
        {
          now: ctx.now,
          aggregateType: 'ModerationAction',
          aggregateId: command.counterActionId,
          actorId: reviewer.userId,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      return createTransitionResult({
        state: {
          ...appeal,
          status: 'OVERTURNED',
          reviewerId: reviewer.userId,
          decisionNote: note,
          decidedAt: ctx.now,
        },
        events: [event],
        effects: [
          {
            kind: 'ENQUEUE_NOTIFICATION',
            userId: appeal.appellantUserId,
            notificationType:
              inverseActionType === 'RESTORE' ? 'LISTING_APPROVED' : 'SYSTEM',
          },
        ],
      });
    }
  }
}

