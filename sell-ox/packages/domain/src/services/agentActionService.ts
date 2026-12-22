import type { AgentActionKind } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import { assertPayloadDigestMatches } from '../guards/agentDigest.js';
import {
  createAgentAction,
  transitionAgentAction,
  type AgentActionSideEffect,
  type AgentActionSnapshot,
} from '../machines/agentActionMachine.js';
import type { MachineContext } from '../machines/types.js';

export interface ProposeAgentActionServiceInput {
  readonly id?: string;
  readonly userId: string;
  readonly kind: AgentActionKind;
  readonly payload: Readonly<Record<string, unknown>>;
  readonly editableFields?: readonly string[];
  readonly expiryHours?: number;
}

export interface EditAgentActionFieldsServiceInput {
  readonly actionId: string;
  readonly patch: Readonly<Record<string, unknown>>;
  readonly expectedVersion?: number;
}

export interface ApproveAndExecuteAgentActionServiceInput {
  readonly actionId: string;
  readonly expectedDigest?: string;
  readonly editablePatch?: Readonly<Record<string, unknown>>;
  readonly expectedVersion?: number;
}

export interface AgentActionIdServiceInput {
  readonly actionId: string;
  readonly expectedVersion?: number;
}

export interface AgentActionServiceResult {
  readonly action: AgentActionSnapshot;
  readonly events: readonly DomainEvent[];
  readonly effects: readonly AgentActionSideEffect[];
}

/**
 * Transactional repository contract for `AgentActionService` (`P2-DOM-02`).
 * Implementations must support atomic CAS updates (`WHERE id = $1 AND version = $2`)
 * and `FOR UPDATE` row locking.
 */
export interface AgentActionTx {
  findActionForUpdate(actionId: string): Promise<AgentActionSnapshot | null>;
  createAction(snapshot: AgentActionSnapshot): Promise<AgentActionSnapshot>;
  updateActionWithCas(
    actionId: string,
    expectedVersion: number,
    next: AgentActionSnapshot,
  ): Promise<AgentActionSnapshot | null>;
}

export interface AgentActionRepository {
  runInTransaction<T>(fn: (tx: AgentActionTx) => Promise<T>): Promise<T>;
}

export interface AgentActionServiceDeps {
  readonly repo: AgentActionRepository;
  readonly generateId?: () => string;
  /**
   * Optional executor invoked after atomic CAS transition `PENDING -> EXECUTING`.
   * When omitted, `approveAndExecute` leaves the action in `EXECUTING` so an async worker
   * can complete or fail it via `completeAction` / `failAction`.
   */
  readonly executeAction?: (action: AgentActionSnapshot, ctx: MachineContext) => Promise<void>;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

function assertVersionMatches(current: AgentActionSnapshot, expectedVersion?: number): void {
  if (expectedVersion !== undefined && current.version !== expectedVersion) {
    throw DomainError.conflict(
      `AgentAction version conflict: expected ${expectedVersion}, found ${current.version}`,
    );
  }
}

/**
 * Transactional HITL `AgentAction` Service (`P2-DOM-02`, `00 §14`).
 *
 * Wraps the pure `agentActionMachine` with atomic CAS `PENDING -> EXECUTING -> EXECUTED`,
 * SHA-256 `payloadDigest` verification (persisting `FAILED` and throwing `DomainError.conflict`
 * on mismatch), editable-field recomputation before execute, rejection, and expiry.
 */
export class AgentActionService {
  private readonly repo: AgentActionRepository;
  private readonly generateId: () => string;
  private readonly executeAction?: (
    action: AgentActionSnapshot,
    ctx: MachineContext,
  ) => Promise<void>;

  constructor(deps: AgentActionServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
    this.executeAction = deps.executeAction;
  }

  public proposeAction(
    input: ProposeAgentActionServiceInput,
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const transition = createAgentAction(
        {
          id: input.id ?? this.generateId(),
          userId: input.userId,
          kind: input.kind,
          payload: input.payload,
          ...(input.editableFields !== undefined ? { editableFields: input.editableFields } : {}),
          ...(input.expiryHours !== undefined ? { expiryHours: input.expiryHours } : {}),
        },
        ctx,
      );

      const saved = await tx.createAction(transition.state);
      return {
        action: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public editEditableFields(
    input: EditAgentActionFieldsServiceInput,
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findActionForUpdate(input.actionId);
      if (!current) {
        throw DomainError.notFound(`AgentAction "${input.actionId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionAgentAction(
        current,
        { type: 'EDIT_FIELDS', patch: input.patch },
        ctx,
      );
      const saved = await tx.updateActionWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict updating AgentAction ${current.id} at version ${current.version}`,
        );
      }

      return {
        action: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  /**
   * Atomically verifies SHA-256 `payloadDigest`, optionally applies & recomputes editable
   * fields prior to execution, performs CAS `PENDING -> EXECUTING`, and (when an executor
   * callback is configured) transitions `EXECUTING -> EXECUTED | FAILED`.
   *
   * On digest mismatch, the `FAILED` state is committed before throwing `DomainError.conflict`.
   */
  public async approveAndExecute(
    input: ApproveAndExecuteAgentActionServiceInput,
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    const beginOutcome = await this.repo.runInTransaction(async (tx) => {
      const current = await tx.findActionForUpdate(input.actionId);
      if (!current) {
        throw DomainError.notFound(`AgentAction "${input.actionId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      let working = current;
      const hasEditablePatch =
        input.editablePatch !== undefined && Object.keys(input.editablePatch).length > 0;

      if (hasEditablePatch) {
        if (input.expectedDigest !== undefined) {
          assertPayloadDigestMatches(input.expectedDigest, working.payloadDigest);
        }
        const editTransition = transitionAgentAction(
          working,
          { type: 'EDIT_FIELDS', patch: input.editablePatch! },
          ctx,
        );
        const edited = await tx.updateActionWithCas(
          working.id,
          working.version,
          editTransition.state,
        );
        if (edited === null) {
          throw DomainError.conflict(
            `Optimistic lock conflict editing AgentAction ${working.id} at version ${working.version}`,
          );
        }
        working = edited;
      }

      const beginTransition = transitionAgentAction(
        working,
        {
          type: 'BEGIN_EXECUTE',
          ...(!hasEditablePatch && input.expectedDigest !== undefined
            ? { expectedDigest: input.expectedDigest }
            : {}),
        },
        ctx,
      );

      const saved = await tx.updateActionWithCas(
        working.id,
        working.version,
        beginTransition.state,
      );
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict transitioning AgentAction ${working.id} at version ${working.version}`,
        );
      }

      return {
        action: saved,
        events: beginTransition.events,
        effects: beginTransition.effects,
        rejection: beginTransition.rejection,
      };
    });

    if (beginOutcome.rejection) {
      throw beginOutcome.rejection;
    }

    if (!this.executeAction) {
      return {
        action: beginOutcome.action,
        events: beginOutcome.events,
        effects: beginOutcome.effects,
      };
    }

    try {
      await this.executeAction(beginOutcome.action, ctx);
    } catch (err) {
      const reason = err instanceof Error && err.message.trim().length > 0
        ? err.message
        : 'EXECUTION_ERROR';
      await this.failAction({ actionId: beginOutcome.action.id, reason }, ctx);
      throw err;
    }

    const completed = await this.completeAction({ actionId: beginOutcome.action.id }, ctx);
    return {
      action: completed.action,
      events: [...beginOutcome.events, ...completed.events],
      effects: [...beginOutcome.effects, ...completed.effects],
    };
  }

  public completeAction(
    input: AgentActionIdServiceInput,
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findActionForUpdate(input.actionId);
      if (!current) {
        throw DomainError.notFound(`AgentAction "${input.actionId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionAgentAction(current, { type: 'COMPLETE' }, ctx);
      const saved = await tx.updateActionWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict completing AgentAction ${current.id} at version ${current.version}`,
        );
      }

      return {
        action: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public failAction(
    input: AgentActionIdServiceInput & { readonly reason: string },
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findActionForUpdate(input.actionId);
      if (!current) {
        throw DomainError.notFound(`AgentAction "${input.actionId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionAgentAction(current, { type: 'FAIL', reason: input.reason }, ctx);
      const saved = await tx.updateActionWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict failing AgentAction ${current.id} at version ${current.version}`,
        );
      }

      return {
        action: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public rejectAction(
    input: AgentActionIdServiceInput,
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findActionForUpdate(input.actionId);
      if (!current) {
        throw DomainError.notFound(`AgentAction "${input.actionId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionAgentAction(current, { type: 'REJECT' }, ctx);
      const saved = await tx.updateActionWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict rejecting AgentAction ${current.id} at version ${current.version}`,
        );
      }

      return {
        action: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }

  public expireAction(
    input: AgentActionIdServiceInput,
    ctx: MachineContext,
  ): Promise<AgentActionServiceResult> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findActionForUpdate(input.actionId);
      if (!current) {
        throw DomainError.notFound(`AgentAction "${input.actionId}" not found`);
      }
      assertVersionMatches(current, input.expectedVersion);

      const transition = transitionAgentAction(current, { type: 'EXPIRE' }, ctx);
      const saved = await tx.updateActionWithCas(current.id, current.version, transition.state);
      if (saved === null) {
        throw DomainError.conflict(
          `Optimistic lock conflict expiring AgentAction ${current.id} at version ${current.version}`,
        );
      }

      return {
        action: saved,
        events: transition.events,
        effects: transition.effects,
      };
    });
  }
}
