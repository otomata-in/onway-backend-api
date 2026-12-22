import type {
  AdminApiClient,
  McpScrapingAlertDto,
} from '../../lib/apiClient';
import {
  assertModeratorOrAdmin,
  type AdminActorIdentity,
} from '../../lib/authGuard';

// ============================================================================
// MCP Scraping / Abuse Governance & Emergency 1-Click Token Kill Switch
// (`P3-ADM-04`, `01 US-19.03`, `05 §8`, `09 §12.4 #5`, `09 §12.8 #4`)
// ============================================================================

export interface EmergencyRevokeOutcome {
  readonly tokenId: string;
  readonly revoked: boolean;
  readonly actorId: string;
  readonly actorRole: 'MODERATOR' | 'ADMIN';
  readonly elapsedMs: number;
  readonly completedAt: string;
}

export function prioritizeMcpScrapingAlerts(
  alerts: readonly McpScrapingAlertDto[],
): McpScrapingAlertDto[] {
  return alerts
    .slice()
    .sort((a, b) => {
      const aActive = a.revokedAt === null ? 1 : 0;
      const bActive = b.revokedAt === null ? 1 : 0;
      if (bActive !== aActive) {
        return bActive - aActive;
      }
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      return b.callsLast5m - a.callsLast5m;
    });
}

/**
 * Executes an emergency 1-click PAT / OAuth token revocation via
 * `DELETE /v1/admin/api-tokens/:id`, enforcing `MODERATOR | ADMIN` RBAC and
 * measuring end-to-end execution latency (`< 100ms` target).
 */
export async function executeEmergencyMcpTokenRevoke(params: {
  readonly client: AdminApiClient;
  readonly actor: AdminActorIdentity | null | undefined;
  readonly tokenId: string;
  readonly idempotencyKey?: string;
}): Promise<EmergencyRevokeOutcome> {
  const { actorId, actorRole } = assertModeratorOrAdmin(params.actor);

  const startMs = performance.now();
  const result = await params.client.revokeApiToken(
    params.tokenId,
    params.idempotencyKey,
  );
  const elapsedMs = Math.round((performance.now() - startMs) * 100) / 100;

  return {
    tokenId: params.tokenId,
    revoked: result.revoked,
    actorId,
    actorRole,
    elapsedMs,
    completedAt: new Date().toISOString(),
  };
}
