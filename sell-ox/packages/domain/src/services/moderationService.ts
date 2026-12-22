import type {
  ListingStatus,
  ModerationActionType,
  ReportReason,
  ReportStatus,
  ReportTargetType,
  UserRole,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  executeModerationAction,
  submitReport,
  transitionReport,
  type ModerationActionSnapshot,
  type ModerationSideEffect,
  type ReportSnapshot,
} from '../machines/moderationMachine.js';
import type { MachineContext } from '../machines/types.js';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export interface SubmitReportServiceInput {
  readonly id?: string;
  readonly reporterId: string;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetOwnerId: string;
  readonly reason: ReportReason;
  readonly notes?: string | null;
  readonly reporterAccountAgeHours?: number;
  readonly currentListingStatus?: ListingStatus;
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
  quarantineListing(listingId: string, riskScore: number, now: Date): Promise<void>;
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
  ): Promise<{
    readonly report: ReportSnapshot;
    readonly quarantined: boolean;
    readonly events: readonly DomainEvent[];
    readonly effects: readonly ModerationSideEffect[];
  }> {
    return this.repo.runInTransaction(async (tx) => {
      const dayAgo = new Date(ctx.now.getTime() - MS_PER_DAY);
      const hourAgo = new Date(ctx.now.getTime() - MS_PER_HOUR);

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
      const priorDistinctVerifiedHighSevReporters24h =
        await tx.countDistinctVerifiedHighSevReportersSince(
          input.targetType,
          input.targetId,
          dayAgo,
        );

      const transition = submitReport(
        {
          id: input.id ?? this.generateId(),
          reporterId: input.reporterId,
          targetType: input.targetType,
          targetId: input.targetId,
          targetOwnerId: input.targetOwnerId,
          reason: input.reason,
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          alreadyReportedWithin24h,
          reportsSubmittedInLastHour,
          priorDistinctVerifiedHighSevReporters24h,
          ...(input.reporterAccountAgeHours !== undefined
            ? { reporterAccountAgeHours: input.reporterAccountAgeHours }
            : {}),
          ...(input.currentListingStatus !== undefined
            ? { currentListingStatus: input.currentListingStatus }
            : {}),
        },
        ctx,
      );

      const saved = await tx.createReport(transition.state);
      let quarantined = false;
      for (const effect of transition.effects) {
        if (effect.kind === 'AUTO_QUARANTINE_LISTING') {
          await tx.quarantineListing(effect.listingId, effect.aggregateRiskScore, ctx.now);
          quarantined = true;
        }
      }

      return {
        report: saved,
        quarantined,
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
                reason: { in: ['SCAM', 'PROHIBITED_ITEM'] },
                createdAt: { gte: since },
                reporter: { phoneVerified: true },
              },
              distinct: ['reporterId'],
              select: { reporterId: true },
            });
            return rows.length;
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

          async quarantineListing(listingId, riskScore, now) {
            await trx.listing.updateMany({
              where: { id: listingId, status: 'ACTIVE' },
              data: {
                status: 'PENDING_REVIEW',
                riskScore,
                riskLevel: 'HIGH',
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
