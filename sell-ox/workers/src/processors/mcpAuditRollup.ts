import type { Logger } from '@sellox/config';
import {
  type McpAuditRollupJobPayload,
  McpAuditRollupJobPayloadSchema,
} from '@sellox/contracts/core';

export interface McpAuditDailyAggregateRow {
  readonly utcDate: string;
  readonly toolName: string;
  readonly userId: string | null;
  readonly apiTokenId: string | null;
  readonly totalCalls: number;
  readonly errorCalls: number;
  readonly quotaExceededCalls: number;
  readonly avgDurationMs: number;
  readonly totalResultCount: number;
}

export interface McpAuditRollupRepository {
  aggregateLogsForUtcDate(params: {
    readonly utcDate: string;
    readonly dayStart: Date;
    readonly dayEnd: Date;
  }): Promise<readonly McpAuditDailyAggregateRow[]>;
  upsertDailyRollupRows(rows: readonly McpAuditDailyAggregateRow[]): Promise<number>;
  deleteExpiredRawLogs(olderThan: Date): Promise<number>;
}

export interface McpAuditRollupDeps {
  readonly repo: McpAuditRollupRepository;
  readonly logger?: Logger;
}

export interface McpAuditRollupResult {
  readonly utcDate: string;
  readonly retentionDays: number;
  readonly pruneCutoffIso: string;
  readonly aggregateRowsCount: number;
  readonly upsertedRowsCount: number;
  readonly prunedRawLogsCount: number;
}

/**
 * BullMQ processor for `mcp.audit_rollup` (`03 §8.4`, `04 §5.2`, `04 §8`).
 *
 * Runs daily at `00:05 UTC`:
 * 1. Aggregates raw `mcp_audit_logs` rows for `utcDate` into daily rollup rows.
 * 2. Upserts rollups idempotently.
 * 3. Prunes raw audit logs older than `retentionDays` (default `180`).
 */
export async function processMcpAuditRollupJob(
  rawPayload: McpAuditRollupJobPayload,
  deps: McpAuditRollupDeps,
): Promise<McpAuditRollupResult> {
  const payload = McpAuditRollupJobPayloadSchema.parse(rawPayload);
  const dayStart = new Date(`${payload.utcDate}T00:00:00.000Z`);
  const dayEnd = new Date(dayStart.getTime() + 86_400_000);
  const pruneCutoff = new Date(dayStart.getTime() - payload.retentionDays * 86_400_000);

  const aggregates = await deps.repo.aggregateLogsForUtcDate({
    utcDate: payload.utcDate,
    dayStart,
    dayEnd,
  });

  const upsertedRowsCount =
    aggregates.length > 0 ? await deps.repo.upsertDailyRollupRows(aggregates) : 0;

  const prunedRawLogsCount = await deps.repo.deleteExpiredRawLogs(pruneCutoff);

  deps.logger?.info(
    {
      utcDate: payload.utcDate,
      retentionDays: payload.retentionDays,
      pruneCutoffIso: pruneCutoff.toISOString(),
      aggregateRowsCount: aggregates.length,
      upsertedRowsCount,
      prunedRawLogsCount,
    },
    'Completed mcp.audit_rollup daily aggregation and retention sweep',
  );

  return {
    utcDate: payload.utcDate,
    retentionDays: payload.retentionDays,
    pruneCutoffIso: pruneCutoff.toISOString(),
    aggregateRowsCount: aggregates.length,
    upsertedRowsCount,
    prunedRawLogsCount,
  };
}
