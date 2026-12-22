import type {
  ModerationActionType,
  ModerationAppealDecision,
  ReportTargetType,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  createModerationAppeal,
  decideModerationAppeal,
  type AppealDecisionCommand,
  type AppealSideEffect,
  type AppealSnapshot,
  type SuspensionTier,
} from '../machines/appealMachine.js';
import type { MachineContext } from '../machines/types.js';

export interface ContestedModerationActionContext {
  readonly id: string;
  readonly moderatorId: string;
  readonly actionType: ModerationActionType;
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly targetListingId: string | null;
  readonly targetUserId: string | null;
  readonly affectedOwnerId: string;
  readonly suspensionTier: SuspensionTier | null;
  readonly isTier4PermanentBan?: boolean;
  readonly createdAt: Date;
}

export interface SubmitAppealServiceInput {
  readonly id?: string;
  readonly moderationActionId: string;
  readonly appellantId: string;
  readonly reasonText: string;
  readonly evidenceMediaIds?: readonly string[];
}

export interface DecideAppealServiceInput {
  readonly appealId: string;
  readonly decision: ModerationAppealDecision;
  readonly reasonCode: string;
  readonly decisionNote?: string | null;
  readonly counterActionId?: string;
  readonly expectedVersion?: number;
}

export interface AppealServiceResult {
  readonly appeal: AppealSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly AppealSideEffect[];
}

export interface DecideAppealServiceResult extends AppealServiceResult {
  readonly listingRestored: boolean;
  readonly suspensionLifted: boolean;
  readonly counterActionId: string | null;
}

/**
 * Unit-of-work transactional repository port for `AppealService` (`P3-DOM-01`, `10 §16`).
 * Implementations execute inside a single DB transaction so overturn decisions atomically
 * persist the appeal state, append the counter `ModerationAction`, and restore the listing
 * or lift the user suspension.
 */
export interface AppealTx {
  findModerationActionById(
    moderationActionId: string,
  ): Promise<ContestedModerationActionContext | null>;
  findAppealByModerationActionId(
    moderationActionId: string,
  ): Promise<AppealSnapshot | null>;
  findAppealForUpdate(appealId: string): Promise<AppealSnapshot | null>;
  createAppeal(snapshot: AppealSnapshot): Promise<AppealSnapshot>;
  updateAppealWithCas(
    appealId: string,
    expectedVersion: number,
    next: AppealSnapshot,
  ): Promise<AppealSnapshot | null>;
  restoreListing(input: {
    readonly listingId: string;
    readonly appealId: string;
    readonly counterActionId: string;
    readonly reviewerId: string;
    readonly reasonCode: string;
    readonly notes: string | null;
    readonly now: Date;
  }): Promise<void>;
  liftUserSuspension(input: {
    readonly userId: string;
    readonly appealId: string;
    readonly counterActionId: string;
    readonly reviewerId: string;
    readonly reasonCode: string;
    readonly notes: string | null;
    readonly clearBannedIdentityHashes: boolean;
    readonly now: Date;
  }): Promise<void>;
  clearFalsePositiveRiskSignals?(
    targetId: string,
    resolvedAt: Date,
  ): Promise<void>;
}

export interface AppealRepository {
  runInTransaction<T>(fn: (tx: AppealTx) => Promise<T>): Promise<T>;
}

export interface AppealServiceDeps {
  readonly repo: AppealRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(
  current: AppealSnapshot,
  expectedVersion?: number,
): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `ModerationAppeal version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

/**
 * Transactional Moderation Appeal & 4-Eyes Adjudication Service (`P3-DOM-01`, `10 §16`).
 *
 * Wraps the pure `appealMachine` inside an injectable unit-of-work transaction port:
 * - `submitAppeal`: validates 7-day window, affected owner (`ACTIVE` or `SUSPENDED`), and 1-appeal-per-action uniqueness.
 * - `decideAppeal`: enforces strict 4-eyes (`reviewerId !== originalModeratorId` and `reviewerId !== appellantId`),
 *   `ADMIN`-only Tier 4 permanent suspension overturn, CAS version locking, and atomic listing restoration /
 *   user suspension lift on `APPROVE_OVERTURN`.
 */
export class AppealService {
  private readonly repo: AppealRepository;
  private readonly generateId: () => string;

  constructor(deps: AppealServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public submitAppeal(
    input: SubmitAppealServiceInput,
    ctx: MachineContext,
  ): Promise<AppealServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const action = await tx.findModerationActionById(
        input.moderationActionId,
      );
      if (!action) {
        throw DomainError.notFound(
          `ModerationAction "${input.moderationActionId}" not found`,
        );
      }

      const existingAppeal = await tx.findAppealByModerationActionId(action.id);

      const transition = createModerationAppeal(
        {
          id: input.id ?? this.generateId(),
          moderationActionId: action.id,
          originalModeratorId: action.moderatorId,
          appellantId: input.appellantId,
          affectedOwnerId: action.affectedOwnerId,
          actionType: action.actionType,
          targetType: action.targetType,
          targetId: action.targetId,
          targetListingId: action.targetListingId,
          targetUserId: action.targetUserId,
          actionCreatedAt: action.createdAt,
          suspensionTier: action.suspensionTier,
          ...(action.isTier4PermanentBan !== undefined
            ? { isTier4PermanentBan: action.isTier4PermanentBan }
            : {}),
          reasonText: input.reasonText,
          ...(input.evidenceMediaIds !== undefined
            ? { evidenceMediaIds: input.evidenceMediaIds }
            : {}),
          hasExistingAppealForAction: existingAppeal !== null,
        },
        ctx,
      );

      const saved = await tx.createAppeal(transition.state);
      return {
        appeal: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public decideAppeal(
    input: DecideAppealServiceInput,
    ctx: MachineContext,
  ): Promise<DecideAppealServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findAppealForUpdate(input.appealId);
      if (!current) {
        throw DomainError.notFound(
          `ModerationAppeal "${input.appealId}" not found`,
        );
      }
      assertVersionMatches(current, input.expectedVersion);

      const generatedCounterActionId =
        input.decision === 'APPROVE_OVERTURN'
          ? (input.counterActionId ?? this.generateId())
          : null;

      const command: AppealDecisionCommand =
        input.decision === 'APPROVE_OVERTURN'
          ? {
              type: 'APPROVE_OVERTURN',
              counterActionId: generatedCounterActionId!,
              reasonCode: input.reasonCode,
              ...(input.decisionNote !== undefined
                ? { decisionNote: input.decisionNote }
                : {}),
            }
          : {
              type: 'REJECT_UPHOLD',
              reasonCode: input.reasonCode,
              ...(input.decisionNote !== undefined
                ? { decisionNote: input.decisionNote }
                : {}),
            };

      const transition = decideModerationAppeal(current, command, ctx);

      const saved = await tx.updateAppealWithCas(
        current.id,
        current.version,
        transition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict deciding ModerationAppeal ${current.id} at version ${current.version}`,
        );
      }

      let listingRestored = false;
      let suspensionLifted = false;

      for (const effect of transition.effects) {
        if (effect.kind === 'RESTORE_MODERATED_LISTING') {
          await tx.restoreListing({
            listingId: effect.listingId,
            appealId: effect.appealId,
            counterActionId: effect.counterActionId,
            reviewerId: effect.reviewerId,
            reasonCode: effect.reasonCode,
            notes: effect.notes,
            now: ctx.now,
          });
          listingRestored = true;
        } else if (effect.kind === 'LIFT_USER_SUSPENSION') {
          await tx.liftUserSuspension({
            userId: effect.userId,
            appealId: effect.appealId,
            counterActionId: effect.counterActionId,
            reviewerId: effect.reviewerId,
            reasonCode: effect.reasonCode,
            notes: effect.notes,
            clearBannedIdentityHashes: effect.clearBannedIdentityHashes,
            now: ctx.now,
          });
          suspensionLifted = true;
        } else if (
          effect.kind === 'CLEAR_FALSE_POSITIVE_RISK_SIGNALS' &&
          tx.clearFalsePositiveRiskSignals
        ) {
          await tx.clearFalsePositiveRiskSignals(effect.targetId, ctx.now);
        }
      }

      return {
        appeal: saved,
        listingRestored,
        suspensionLifted,
        counterActionId: generatedCounterActionId,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}
