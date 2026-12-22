import { type Logger, TTLS } from '@sellox/config';
import {
  type AgentActionsExpireJobPayload,
  AgentActionsExpireJobPayloadSchema,
} from '@sellox/contracts/core';

/** Canonical `AgentAction` TTL (`24h`, `00 §14`). */
export const AGENT_ACTION_DEFAULT_TTL_HOURS = TTLS.AGENT_ACTION_HOURS;

export interface ExpiringAgentActionRow {
  readonly id: string;
  readonly userId: string;
  readonly kind: string;
  readonly expiresAt: Date;
  readonly createdAt: Date;
}

export interface AgentActionsExpireRepository {
  findPastDuePendingActions(params: {
    readonly now: Date;
    readonly cutoff: Date;
    readonly limit: number;
  }): Promise<readonly ExpiringAgentActionRow[]>;
  /**
   * Transitions a `PENDING` `AgentAction` to `EXPIRED` via optimistic CAS.
   * Returns `true` if transitioned, `false` if already decided/expired.
   */
  expirePendingActionCas(params: {
    readonly actionId: string;
    readonly now: Date;
  }): Promise<boolean>;
}

export interface AgentActionsExpireDeps {
  readonly repo: AgentActionsExpireRepository;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface AgentActionsExpireResult {
  readonly checkedCount: number;
  readonly expiredCount: number;
  readonly skippedCount: number;
  readonly cutoffIso: string;
}

/**
 * BullMQ processor for `agent_actions.expire` (`P2-WRK-05`, `00 §10`, `00 §14`).
 *
 * Sweeps expired `PENDING` `AgentAction` rows (`expiresAt <= now` or older than `24h`)
 * every 15 minutes and transitions them to `EXPIRED` via optimistic CAS.
 */
export async function processAgentActionsExpireJob(
  rawPayload: AgentActionsExpireJobPayload,
  deps: AgentActionsExpireDeps,
): Promise<AgentActionsExpireResult> {
  const payload = AgentActionsExpireJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const cutoff = new Date(now.getTime() - AGENT_ACTION_DEFAULT_TTL_HOURS * 3_600_000);

  const candidates = await deps.repo.findPastDuePendingActions({
    now,
    cutoff,
    limit: payload.batchLimit,
  });

  let expiredCount = 0;
  let skippedCount = 0;

  for (const action of candidates) {
    const transitioned = await deps.repo.expirePendingActionCas({
      actionId: action.id,
      now,
    });
    if (transitioned) {
      expiredCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  deps.logger?.info(
    {
      checkedCount: candidates.length,
      expiredCount,
      skippedCount,
      cutoffIso: cutoff.toISOString(),
    },
    'Completed agent_actions.expire job',
  );

  return {
    checkedCount: candidates.length,
    expiredCount,
    skippedCount,
    cutoffIso: cutoff.toISOString(),
  };
}
