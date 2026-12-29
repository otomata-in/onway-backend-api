import type {
  ListingStatus,
  ModerationActionType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  RiskLevel,
  RiskSignalType,
  UserRole,
} from '@sellox/contracts';
import type { Prisma, PrismaClient } from '@sellox/db';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  computeReporterWeight,
  evaluateReportSubmission,
  executeModerationAction,
  HIGH_SEVERITY_REPORT_REASONS,
  transitionReport,
  type ModerationActionSnapshot,
  type ModerationSideEffect,
  type ReportSnapshot,
} from '../machines/moderationMachine.js';
import type { MachineContext } from '../machines/types.js';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;
const SEVERE_REPORT_WINDOW_HOURS = 48;
const STANDARD_REPORT_WINDOW_HOURS = 72;
const STRIKE_EXPIRY_DAYS = 60;
const AUTO_SUSPEND_STRIKE_THRESHOLD = 3;

export interface SubmitReportServiceInput {
  readonly id?: string;
  readonly reporterId: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetOwnerId: string;
  readonly reason: ReportReason;
  readonly notes?: string | null;
  readonly reporterAccountAgeHours?: number;
  readonly reporterGovtIdVerified?: boolean;
  readonly reporterTrustScore?: number;
  readonly currentListingStatus?: ListingStatus;
}

export interface SubmitReportServiceResult {
  readonly report: ReportSnapshot;
  readonly hiddenForReporter: boolean;
  readonly quarantined: boolean;
  readonly quarantineReason: string | null;
  readonly moderationActionId: string | null;
  readonly listingOwnerId: string | null;
  readonly listingTitle: string | null;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly ModerationSideEffect[];
}

export interface ReporterTrustProfile {
  readonly phoneVerified: boolean;
  readonly govtIdVerified: boolean;
  readonly trustScore: number;
  readonly createdAt: Date;
}

export interface PriorReporterRecord extends ReporterTrustProfile {
  readonly reporterId: string;
}

export interface ListingModerationContext {
  readonly sellerId: string;
  readonly title: string;
  readonly status: ListingStatus;
  readonly sellerCreatedAt: Date;
  readonly sellerTrustScore: number;
  readonly sellerGovtIdVerified: boolean;
}

export interface ExecuteModerationActionServiceInput {
  readonly id?: string;
  readonly reportId?: string | null;
  readonly actionType: ModerationActionType;
  readonly reasonCode: string;
  readonly notes?: string | null;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetListingId?: string | null;
  readonly targetUserId?: string | null;
  readonly targetOwnerId: string;
  readonly targetUserRole?: UserRole;
  readonly durationDays?: number | null;
  readonly isOverturningPermanentBan?: boolean;
  readonly issueTier2Strike?: boolean;
}

export interface ModerationActionServiceResult {
  readonly action: ModerationActionSnapshot;
  readonly resolvedReportsCount: number;
  readonly resolvedReport: ReportSnapshot | null;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly ModerationSideEffect[];
}

export interface ModerationTx {
  hasRecentReportByUser(
    reporterId: string,
    targetType: ReportTargetType,
    targetId: string,
    since: Date,
  ): Promise<boolean>;
  countReportsSubmittedSince(reporterId: string, since: Date): Promise<number>;
  countDistinctVerifiedHighSevReportersSince(
    targetType: ReportTargetType,
    targetId: string,
    since: Date,
  ): Promise<number>;
  createReport(snapshot: ReportSnapshot): Promise<ReportSnapshot>;
  findReportById(reportId: string): Promise<ReportSnapshot | null>;
  updateReport(snapshot: ReportSnapshot): Promise<ReportSnapshot>;
  createModerationActionAudit(
    action: ModerationActionSnapshot,
    meta: {
      readonly reportId: string | null;
      readonly targetType: ReportTargetType;
      readonly targetId: string;
    },
  ): Promise<ModerationActionSnapshot>;
  resolveOpenReportsForTarget(
    targetType: ReportTargetType,
    targetId: string,
    resolution: Extract<ReportStatus, 'ACTIONED' | 'DISMISSED'>,
    resolvedById: string,
    resolvedAt: Date,
  ): Promise<number>;
  resolveOpenRiskSignalsForTarget(targetId: string, resolvedAt: Date): Promise<void>;
  quarantineListing(
    listingId: string,
    riskScore: number,
    now: Date,
    reason?: string,
  ): Promise<void>;
  applyListingModerationStatus(
    listingId: string,
    actionType: Extract<ModerationActionType, 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE'>,
    now: Date,
  ): Promise<void>;
  applyUserEnforcement(input: {
    readonly userId: string;
    readonly actionType: Extract<ModerationActionType, 'WARN_USER' | 'SUSPEND_USER' | 'UNSUSPEND_USER'>;
    readonly durationDays: number | null;
    readonly strikeIncrement: number;
    readonly trustScoreDelta: number;
    readonly now: Date;
  }): Promise<void>;
  hideListingForUser?(
    userId: string,
    listingId: string,
    reason: string,
    now: Date,
  ): Promise<void>;
  getReporterProfile?(reporterId: string): Promise<ReporterTrustProfile | null>;
  getListingModerationContext?(listingId: string): Promise<ListingModerationContext | null>;
  getPriorDistinctReportersSince?(
    targetType: ReportTargetType,
    targetId: string,
    excludeReporterId: string,
    reasons: readonly ReportReason[] | 'STANDARD',
    since: Date,
  ): Promise<readonly PriorReporterRecord[]>;
  createRiskSignal?(input: {
    readonly targetType: ReportTargetType;
    readonly targetId: string;
    readonly signalType: RiskSignalType;
    readonly riskLevel: RiskLevel;
    readonly score: number;
    readonly details: Readonly<Record<string, unknown>>;
    readonly now: Date;
  }): Promise<void>;
  createSystemModerationAction?(input: {
    readonly id: string;
    readonly reportId: string | null;
    readonly targetType: ReportTargetType;
    readonly targetId: string;
    readonly targetListingId?: string | null;
    readonly targetUserId?: string | null;
    readonly actionType: ModerationActionType;
    readonly reasonCode: string;
    readonly notes: string;
    readonly now: Date;
  }): Promise<string>;
  createUserStrike?(input: {
    readonly userId: string;
    readonly listingId: string | null;
    readonly moderationActionId: string;
    readonly reasonCode: string;
    readonly severity?: string;
    readonly expiresAt: Date;
    readonly now: Date;
  }): Promise<void>;
  countActiveUserStrikes?(userId: string, now: Date): Promise<number>;
  autoSuspendUserForStrikes?(input: {
    readonly userId: string;
    readonly reason: string;
    readonly moderationActionId: string;
    readonly reportId: string | null;
    readonly now: Date;
  }): Promise<void>;
}

export interface ModerationRepository {
  runInTransaction<T>(fn: (tx: ModerationTx) => Promise<T>): Promise<T>;
}

export interface ModerationServiceDeps {
  readonly repo: ModerationRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

/**
 * Atomic Trust, Safety & Moderation Service (`P1-DOM-03`, `10 §15–16`).
 *
 * Writes `ModerationAction` audit records, transitions `Report` status, resolves open
 * `RiskSignal`s, and applies listing/user enforcement atomically in a single transaction.
 */
export class ModerationService {
  private readonly repo: ModerationRepository;
  private readonly generateId: () => string;

  constructor(deps: ModerationServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public submitUserReport(
    input: SubmitReportServiceInput,
    ctx: MachineContext,
  ): Promise<SubmitReportServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const dayAgo = new Date(ctx.now.getTime() - MS_PER_DAY);
      const hourAgo = new Date(ctx.now.getTime() - MS_PER_HOUR);
      const severeWindowStart = new Date(
        ctx.now.getTime() - SEVERE_REPORT_WINDOW_HOURS * MS_PER_HOUR,
      );
      const standardWindowStart = new Date(
        ctx.now.getTime() - STANDARD_REPORT_WINDOW_HOURS * MS_PER_HOUR,
      );

      const alreadyReportedWithin24h = await tx.hasRecentReportByUser(
        input.reporterId,
        input.targetType,
        input.targetId,
        dayAgo,
      );
      const reportsSubmittedInLastHour = await tx.countReportsSubmittedSince(
        input.reporterId,
        hourAgo,
      );

      const reporterProfile = tx.getReporterProfile
        ? await tx.getReporterProfile(input.reporterId)
        : null;

      const listingContext =
        input.targetType === 'LISTING' && tx.getListingModerationContext
          ? await tx.getListingModerationContext(input.targetId)
          : null;

      let priorDistinctVerifiedHighSevReporters24h: number | undefined;
      let priorDistinctSevereReporters48h: number | undefined;
      let priorWeightedSevereTotal48h: number | undefined;
      let priorDistinctStandardReporters72h: number | undefined;
      let priorWeightedStandardTotal72h: number | undefined;

      if (tx.getPriorDistinctReportersSince) {
        const severeReporters = await tx.getPriorDistinctReportersSince(
          input.targetType,
          input.targetId,
          input.reporterId,
          [...HIGH_SEVERITY_REPORT_REASONS],
          severeWindowStart,
        );
        let severeDistinct = 0;
        let severeWeight = 0;
        for (const r of severeReporters) {
          const ageHours = Math.max(0, (ctx.now.getTime() - r.createdAt.getTime()) / MS_PER_HOUR);
          const w = computeReporterWeight({
            phoneVerified: r.phoneVerified,
            govtIdVerified: r.govtIdVerified,
            trustScore: r.trustScore,
            accountAgeHours: ageHours,
          });
          if (w > 0) {
            severeDistinct += 1;
            severeWeight += w;
          }
        }
        priorDistinctSevereReporters48h = severeDistinct;
        priorWeightedSevereTotal48h = severeWeight;

        const standardReporters = await tx.getPriorDistinctReportersSince(
          input.targetType,
          input.targetId,
          input.reporterId,
          'STANDARD',
          standardWindowStart,
        );
        let standardDistinct = 0;
        let standardWeight = 0;
        for (const r of standardReporters) {
          const ageHours = Math.max(0, (ctx.now.getTime() - r.createdAt.getTime()) / MS_PER_HOUR);
          const w = computeReporterWeight({
            phoneVerified: r.phoneVerified,
            govtIdVerified: r.govtIdVerified,
            trustScore: r.trustScore,
            accountAgeHours: ageHours,
          });
          if (w > 0) {
            standardDistinct += 1;
            standardWeight += w;
          }
        }
        priorDistinctStandardReporters72h = standardDistinct;
        priorWeightedStandardTotal72h = standardWeight;
      } else {
        priorDistinctVerifiedHighSevReporters24h =
          await tx.countDistinctVerifiedHighSevReportersSince(
            input.targetType,
            input.targetId,
            dayAgo,
          );
      }

      const reporterAccountAgeHours =
        input.reporterAccountAgeHours ??
        (reporterProfile
          ? Math.max(
              0,
              (ctx.now.getTime() - reporterProfile.createdAt.getTime()) / MS_PER_HOUR,
            )
          : undefined);
      const reporterGovtIdVerified =
        input.reporterGovtIdVerified ?? reporterProfile?.govtIdVerified;
      const reporterTrustScore = input.reporterTrustScore ?? reporterProfile?.trustScore;

      const sellerAccountAgeHours = listingContext
        ? Math.max(
            0,
            (ctx.now.getTime() - listingContext.sellerCreatedAt.getTime()) / MS_PER_HOUR,
          )
        : undefined;
      const currentListingStatus = input.currentListingStatus ?? listingContext?.status;

      const effectiveCtx: MachineContext =
        reporterProfile && ctx.actor && ctx.actor.phoneVerified === undefined
          ? {
              ...ctx,
              actor: {
                ...ctx.actor,
                phoneVerified: reporterProfile.phoneVerified,
                govtIdVerified: reporterProfile.govtIdVerified,
                trustScore: reporterProfile.trustScore,
              },
            }
          : ctx;

      const transition = evaluateReportSubmission(
        {
          id: input.id ?? this.generateId(),
          reporterId: input.reporterId,
          targetType: input.targetType,
          targetId: input.targetId,
          targetOwnerId: listingContext?.sellerId ?? input.targetOwnerId,
          reason: input.reason,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          alreadyReportedWithin24h,
          reportsSubmittedInLastHour,
          ...(priorDistinctVerifiedHighSevReporters24h !== undefined
            ? { priorDistinctVerifiedHighSevReporters24h }
            : {}),
          ...(priorDistinctSevereReporters48h !== undefined
            ? { priorDistinctSevereReporters48h }
            : {}),
          ...(priorWeightedSevereTotal48h !== undefined
            ? { priorWeightedSevereTotal48h }
            : {}),
          ...(priorDistinctStandardReporters72h !== undefined
            ? { priorDistinctStandardReporters72h }
            : {}),
          ...(priorWeightedStandardTotal72h !== undefined
            ? { priorWeightedStandardTotal72h }
            : {}),
          ...(reporterAccountAgeHours !== undefined ? { reporterAccountAgeHours } : {}),
          ...(reporterGovtIdVerified !== undefined ? { reporterGovtIdVerified } : {}),
          ...(reporterTrustScore !== undefined ? { reporterTrustScore } : {}),
          ...(sellerAccountAgeHours !== undefined ? { sellerAccountAgeHours } : {}),
          ...(listingContext !== null
            ? {
                sellerTrustScore: listingContext.sellerTrustScore,
                sellerGovtIdVerified: listingContext.sellerGovtIdVerified,
              }
            : {}),
          ...(currentListingStatus !== undefined ? { currentListingStatus } : {}),
        },
        effectiveCtx,
      );

      const saved = await tx.createReport(transition.state);

      let hiddenForReporter = false;
      if (input.targetType === 'LISTING' && transition.hideForReporter) {
        if (tx.hideListingForUser) {
          await tx.hideListingForUser(input.reporterId, input.targetId, input.reason, ctx.now);
        }
        hiddenForReporter = true;
      }

      let quarantined = false;
      let quarantineReason: string | null = null;
      let moderationActionId: string | null = null;

      for (const effect of transition.effects) {
        if (effect.kind === 'AUTO_QUARANTINE_LISTING') {
          await tx.quarantineListing(
            effect.listingId,
            effect.aggregateRiskScore,
            ctx.now,
            effect.reason,
          );
          if (tx.createRiskSignal) {
            await tx.createRiskSignal({
              targetType: 'LISTING',
              targetId: effect.listingId,
              signalType: 'HIGH_REPORT_VELOCITY',
              riskLevel: 'HIGH',
              score: effect.aggregateRiskScore,
              details: { reason: effect.reason, reportId: saved.id },
              now: ctx.now,
            });
          }
          if (tx.createSystemModerationAction) {
            moderationActionId = await tx.createSystemModerationAction({
              id: this.generateId(),
              reportId: saved.id,
              targetType: 'LISTING',
              targetId: effect.listingId,
              targetListingId: effect.listingId,
              actionType: 'REJECT',
              reasonCode: effect.reason,
              notes: 'Auto-suspended pending moderation review due to user reports',
              now: ctx.now,
            });
          }
          quarantined = true;
          quarantineReason = effect.reason;
        } else if (effect.kind === 'CREATE_RISK_SIGNAL') {
          if (tx.createRiskSignal) {
            await tx.createRiskSignal({
              targetType: effect.targetType,
              targetId: effect.targetId,
              signalType: effect.signalType,
              riskLevel: effect.riskLevel,
              score: effect.score,
              details: { reason: effect.reason, reportId: saved.id },
              now: ctx.now,
            });
          }
        }
      }

      return {
        report: saved,
        hiddenForReporter,
        quarantined,
        quarantineReason,
        moderationActionId,
        listingOwnerId:
          input.targetType === 'LISTING'
            ? (listingContext?.sellerId ?? input.targetOwnerId)
            : null,
        listingTitle: listingContext?.title ?? null,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public claimReport(reportId: string, ctx: MachineContext): Promise<ReportSnapshot> {
    return this.repo.runInTransaction(async (tx) => {
      const report = await tx.findReportById(reportId);
      if (!report) {
        throw DomainError.notFound(`Report "${reportId}" not found`);
      }
      const transition = transitionReport(report, { type: 'CLAIM' }, ctx);
      return tx.updateReport(transition.state);
    });
  }

  public applyModerationAction(
    input: ExecuteModerationActionServiceInput,
    ctx: MachineContext,
  ): Promise<ModerationActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const transition = executeModerationAction(
        {
          id: input.id ?? this.generateId(),
          actionType: input.actionType,
          reasonCode: input.reasonCode,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.targetListingId !== undefined
            ? { targetListingId: input.targetListingId }
            : {}),
          ...(input.targetUserId !== undefined ? { targetUserId: input.targetUserId } : {}),
          targetOwnerId: input.targetOwnerId,
          ...(input.targetUserRole !== undefined ? { targetUserRole: input.targetUserRole } : {}),
          ...(input.durationDays !== undefined ? { durationDays: input.durationDays } : {}),
          ...(input.isOverturningPermanentBan !== undefined
            ? { isOverturningPermanentBan: input.isOverturningPermanentBan }
            : {}),
          ...(input.issueTier2Strike !== undefined
            ? { issueTier2Strike: input.issueTier2Strike }
            : {}),
        },
        ctx,
      );

      let resolvedReport: ReportSnapshot | null = null;
      if (input.reportId) {
        const existingReport = await tx.findReportById(input.reportId);
        if (!existingReport) {
          throw DomainError.notFound(`Report "${input.reportId}" not found`);
        }
        const reportCmd = input.actionType === 'APPROVE' ? 'DISMISS' : 'RESOLVE_ACTIONED';
        const reportTransition = transitionReport(existingReport, { type: reportCmd }, ctx);
        resolvedReport = await tx.updateReport(reportTransition.state);
      }

      const savedAction = await tx.createModerationActionAudit(transition.state, {
        reportId: input.reportId ?? null,
        targetType: input.targetType,
        targetId: input.targetId,
      });

      let resolvedReportsCount = resolvedReport ? 1 : 0;
      for (const effect of transition.effects) {
        if (effect.kind === 'APPLY_LISTING_MODERATION') {
          await tx.applyListingModerationStatus(
            effect.listingId,
            effect.actionType,
            ctx.now,
          );
        } else if (effect.kind === 'APPLY_USER_ENFORCEMENT') {
          await tx.applyUserEnforcement({
            userId: effect.userId,
            actionType: effect.actionType,
            durationDays: effect.durationDays,
            strikeIncrement: effect.strikeIncrement,
            trustScoreDelta: effect.trustScoreDelta,
            now: ctx.now,
          });
        } else if (effect.kind === 'RESOLVE_OPEN_REPORTS') {
          resolvedReportsCount += await tx.resolveOpenReportsForTarget(
            effect.targetType,
            effect.targetId,
            effect.resolution,
            transition.state.moderatorId,
            ctx.now,
          );
        } else if (effect.kind === 'RESOLVE_OPEN_RISK_SIGNALS') {
          await tx.resolveOpenRiskSignalsForTarget(effect.targetId, ctx.now);
        }
      }

      // Repeat-offender 3-strike policy on confirmed listing REMOVE:
      if (input.actionType === 'REMOVE' && input.targetType === 'LISTING') {
        if (tx.createUserStrike) {
          const expiresAt = new Date(ctx.now.getTime() + STRIKE_EXPIRY_DAYS * MS_PER_DAY);
          await tx.createUserStrike({
            userId: input.targetOwnerId,
            listingId: input.targetListingId ?? input.targetId,
            moderationActionId: savedAction.id,
            reasonCode: transition.state.reasonCode,
            severity: 'STANDARD',
            expiresAt,
            now: ctx.now,
          });
        }
        if (tx.countActiveUserStrikes && tx.autoSuspendUserForStrikes) {
          const activeStrikes = await tx.countActiveUserStrikes(input.targetOwnerId, ctx.now);
          if (activeStrikes >= AUTO_SUSPEND_STRIKE_THRESHOLD) {
            await tx.autoSuspendUserForStrikes({
              userId: input.targetOwnerId,
              reason: '3 confirmed policy strikes within 60 days',
              moderationActionId: this.generateId(),
              reportId: input.reportId ?? null,
              now: ctx.now,
            });
          }
        }
      }

      return {
        action: savedAction,
        resolvedReportsCount,
        resolvedReport,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}

export function createPrismaModerationRepository(
  prisma: PrismaClient,
): ModerationRepository {
  return {
    async runInTransaction<T>(fn: (tx: ModerationTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (trx) => {
        const txAdapter: ModerationTx = {
          async hasRecentReportByUser(reporterId, targetType, targetId, since) {
            const count = await trx.report.count({
              where: {
                reporterId,
                targetType,
                targetId,
                createdAt: { gte: since },
              },
            });
            return count > 0;
          },

          countReportsSubmittedSince(reporterId, since) {
            return trx.report.count({
              where: { reporterId, createdAt: { gte: since } },
            });
          },

          async countDistinctVerifiedHighSevReportersSince(targetType, targetId, since) {
            const rows = await trx.report.findMany({
              where: {
                targetType,
                targetId,
                reason: { in: [...HIGH_SEVERITY_REPORT_REASONS] },
                createdAt: { gte: since },
                reporter: { phoneVerified: true },
              },
              distinct: ['reporterId'],
              select: { reporterId: true },
            });
            return rows.length;
          },

          async hideListingForUser(userId, listingId, reason, now) {
            await trx.hiddenListing.upsert({
              where: { userId_listingId: { userId, listingId } },
              create: {
                userId,
                listingId,
                reason,
                createdAt: now,
              },
              update: {
                reason,
              },
            });
          },

          async getReporterProfile(reporterId) {
            return trx.user.findUnique({
              where: { id: reporterId },
              select: {
                phoneVerified: true,
                govtIdVerified: true,
                trustScore: true,
                createdAt: true,
              },
            });
          },

          async getListingModerationContext(listingId) {
            const row = await trx.listing.findUnique({
              where: { id: listingId },
              select: {
                sellerId: true,
                title: true,
                status: true,
                seller: {
                  select: {
                    createdAt: true,
                    trustScore: true,
                    govtIdVerified: true,
                  },
                },
              },
            });
            if (!row) return null;
            return {
              sellerId: row.sellerId,
              title: row.title,
              status: row.status,
              sellerCreatedAt: row.seller.createdAt,
              sellerTrustScore: row.seller.trustScore,
              sellerGovtIdVerified: row.seller.govtIdVerified,
            };
          },

          async getPriorDistinctReportersSince(
            targetType,
            targetId,
            excludeReporterId,
            reasons,
            since,
          ) {
            const rows = await trx.report.findMany({
              where: {
                targetType,
                targetId,
                reporterId: { not: excludeReporterId },
                createdAt: { gte: since },
                reason:
                  reasons === 'STANDARD'
                    ? { notIn: [...HIGH_SEVERITY_REPORT_REASONS] }
                    : { in: [...reasons] },
              },
              distinct: ['reporterId'],
              select: {
                reporterId: true,
                reporter: {
                  select: {
                    phoneVerified: true,
                    govtIdVerified: true,
                    trustScore: true,
                    createdAt: true,
                  },
                },
              },
            });
            return rows.map((row) => ({
              reporterId: row.reporterId,
              phoneVerified: row.reporter.phoneVerified,
              govtIdVerified: row.reporter.govtIdVerified,
              trustScore: row.reporter.trustScore,
              createdAt: row.reporter.createdAt,
            }));
          },

          async createRiskSignal(input) {
            await trx.riskSignal.create({
              data: {
                targetType: input.targetType,
                targetId: input.targetId,
                ...(input.targetType === 'LISTING' ? { listingId: input.targetId } : {}),
                ...(input.targetType === 'USER' ? { userId: input.targetId } : {}),
                ...(input.targetType === 'MESSAGE' ? { messageId: input.targetId } : {}),
                signalType: input.signalType,
                riskLevel: input.riskLevel,
                score: input.score,
                details: input.details as Prisma.InputJsonValue,
                createdAt: input.now,
              },
            });
          },

          async createSystemModerationAction(input) {
            const row = await trx.moderationAction.create({
              data: {
                id: input.id,
                moderatorId: null,
                reportId: input.reportId,
                targetType: input.targetType,
                targetId: input.targetId,
                targetListingId: input.targetListingId ?? null,
                targetUserId: input.targetUserId ?? null,
                actionType: input.actionType,
                reasonCode: input.reasonCode,
                notes: input.notes,
                createdAt: input.now,
              },
            });
            return row.id;
          },

          async createUserStrike(input) {
            await trx.userStrike.create({
              data: {
                userId: input.userId,
                listingId: input.listingId,
                moderationActionId: input.moderationActionId,
                reasonCode: input.reasonCode,
                severity: input.severity ?? 'STANDARD',
                expiresAt: input.expiresAt,
                createdAt: input.now,
              },
            });
          },

          async countActiveUserStrikes(userId, now) {
            return trx.userStrike.count({
              where: {
                userId,
                expiresAt: { gt: now },
              },
            });
          },

          async autoSuspendUserForStrikes(input) {
            await trx.user.update({
              where: { id: input.userId },
              data: {
                status: 'SUSPENDED',
                suspendedReason: input.reason,
                suspendedUntil: null,
              },
            });
            await trx.listing.updateMany({
              where: {
                sellerId: input.userId,
                status: 'ACTIVE',
              },
              data: {
                status: 'REMOVED',
                version: { increment: 1 },
                updatedAt: input.now,
              },
            });
            await trx.moderationAction.create({
              data: {
                id: input.moderationActionId,
                moderatorId: null,
                reportId: input.reportId,
                targetType: 'USER',
                targetId: input.userId,
                targetUserId: input.userId,
                actionType: 'SUSPEND_USER',
                reasonCode: 'THREE_STRIKES_AUTO_SUSPEND',
                notes: input.reason,
                createdAt: input.now,
              },
            });
          },

          async createReport(snapshot) {
            const row = await trx.report.create({
              data: {
                id: snapshot.id,
                reporterId: snapshot.reporterId,
                targetType: snapshot.targetType,
                targetId: snapshot.targetId,
                ...(snapshot.targetType === 'LISTING' ? { targetListingId: snapshot.targetId } : {}),
                ...(snapshot.targetType === 'USER' ? { targetUserId: snapshot.targetId } : {}),
                ...(snapshot.targetType === 'MESSAGE' ? { targetMessageId: snapshot.targetId } : {}),
                reason: snapshot.reason,
                details: snapshot.notes,
                status: snapshot.status,
                createdAt: snapshot.createdAt,
              },
            });
            return { ...snapshot, id: row.id };
          },

          async findReportById(reportId) {
            const row = await trx.report.findUnique({
              where: { id: reportId },
              include: {
                targetListing: { select: { sellerId: true } },
              },
            });
            if (!row) return null;
            return {
              id: row.id,
              reporterId: row.reporterId,
              targetType: row.targetType,
              targetId: row.targetId,
              targetOwnerId: row.targetListing?.sellerId ?? row.targetUserId ?? row.targetId,
              reason: row.reason,
              notes: row.details,
              status: row.status,
              assignedToId: row.assignedToId,
              resolvedById: row.assignedToId,
              resolvedAt: row.resolvedAt,
              createdAt: row.createdAt,
            };
          },

          async updateReport(snapshot) {
            await trx.report.update({
              where: { id: snapshot.id },
              data: {
                status: snapshot.status,
                assignedToId: snapshot.assignedToId,
                resolvedAt: snapshot.resolvedAt,
                version: { increment: 1 },
              },
            });
            return snapshot;
          },

          async createModerationActionAudit(action, meta) {
            await trx.moderationAction.create({
              data: {
                id: action.id,
                moderatorId: action.moderatorId,
                reportId: meta.reportId,
                targetType: meta.targetType,
                targetId: meta.targetId,
                targetListingId: action.targetListingId,
                targetUserId: action.targetUserId,
                actionType: action.actionType,
                reasonCode: action.reasonCode,
                notes: action.notes,
                createdAt: action.createdAt,
              },
            });
            return action;
          },

          async resolveOpenReportsForTarget(targetType, targetId, resolution, resolvedById, resolvedAt) {
            const res = await trx.report.updateMany({
              where: {
                targetType,
                targetId,
                status: { in: ['OPEN', 'IN_REVIEW'] },
              },
              data: {
                status: resolution,
                assignedToId: resolvedById,
                resolvedAt,
                version: { increment: 1 },
              },
            });
            return res.count;
          },

          async resolveOpenRiskSignalsForTarget(targetId, resolvedAt) {
            await trx.riskSignal.updateMany({
              where: { targetId, resolvedAt: null },
              data: { resolvedAt },
            });
          },

          async quarantineListing(listingId, riskScore, now, reason) {
            await trx.listing.updateMany({
              where: { id: listingId, status: 'ACTIVE' },
              data: {
                status: 'PENDING_REVIEW',
                riskScore,
                riskLevel: 'HIGH',
                quarantinedAt: now,
                ...(reason !== undefined ? { quarantineReason: reason } : {}),
                version: { increment: 1 },
                updatedAt: now,
              },
            });
          },

          async applyListingModerationStatus(listingId, actionType, now) {
            const statusMap: Record<
              Extract<ModerationActionType, 'APPROVE' | 'REJECT' | 'REMOVE' | 'RESTORE'>,
              ListingStatus
            > = {
              APPROVE: 'ACTIVE',
              REJECT: 'REJECTED',
              REMOVE: 'REMOVED',
              RESTORE: 'ACTIVE',
            };
            await trx.listing.update({
              where: { id: listingId },
              data: {
                status: statusMap[actionType],
                version: { increment: 1 },
                updatedAt: now,
              },
            });
          },

          async applyUserEnforcement(input) {
            if (input.actionType === 'SUSPEND_USER') {
              const suspendedUntil =
                input.durationDays !== null
                  ? new Date(input.now.getTime() + input.durationDays * MS_PER_DAY)
                  : null;
              await trx.user.update({
                where: { id: input.userId },
                data: {
                  status: 'SUSPENDED',
                  suspendedUntil,
                  trustScore: { increment: input.trustScoreDelta },
                },
              });
            } else if (input.actionType === 'UNSUSPEND_USER') {
              await trx.user.update({
                where: { id: input.userId },
                data: {
                  status: 'ACTIVE',
                  suspendedUntil: null,
                },
              });
            } else if (input.actionType === 'WARN_USER') {
              await trx.user.update({
                where: { id: input.userId },
                data: {
                  trustScore: { increment: input.trustScoreDelta },
                },
              });
            }
          },
        };

        return fn(txAdapter);
      });
    },
  };
}
