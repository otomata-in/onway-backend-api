import type {
  AdminMcpUsageDto,
  McpScrapingAlertDto,
} from '../../lib/apiClient';
import {
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';
import { prioritizeMcpScrapingAlerts } from './mcpGovernanceModel';

const DEMO_ADMIN_ACTOR: AdminActorIdentity = {
  userId: '11111111-1111-4111-8111-111111111111',
  displayName: 'Kerala T&S Lead',
  role: 'ADMIN',
};

const SAMPLE_MCP_USAGE: AdminMcpUsageDto = {
  totalCalls24h: 12840,
  totalExportRows24h: 34200,
  rateLimitedCalls24h: 186,
  generatedAt: '2026-12-22T15:55:00.000Z',
  suspiciousAlerts: [
    {
      signalId: 'c1111111-1111-4111-8111-111111111111',
      signalType: 'SUSPICIOUS_MCP_SCRAPING',
      riskLevel: 'HIGH',
      score: 94,
      pattern: 'GRID_SWEEPING',
      tokenId: 'd1111111-1111-4111-8111-111111111111',
      tokenPrefix: 'sx_pat_9f31a2',
      tokenKind: 'PAT',
      userId: 'e1111111-1111-4111-8111-111111111111',
      clientName: 'unauthorized-bbox-crawler/0.2',
      callsLast5m: 64,
      callsLast24h: 598,
      exportRowsLast24h: 1980,
      notFoundRatePct: 4.2,
      revokedAt: null,
      detectedAt: '2026-12-22T15:50:00.000Z',
    },
    {
      signalId: 'c2222222-2222-4222-8222-222222222222',
      signalType: 'SUSPICIOUS_MCP_SCRAPING',
      riskLevel: 'HIGH',
      score: 88,
      pattern: 'ID_ENUMERATION',
      tokenId: 'd2222222-2222-4222-8222-222222222222',
      tokenPrefix: 'sx_pat_77bc10',
      tokenKind: 'OAUTH_ACCESS',
      userId: 'e2222222-2222-4222-8222-222222222222',
      clientName: 'bulk-listing-prober',
      callsLast5m: 49,
      callsLast24h: 412,
      exportRowsLast24h: 620,
      notFoundRatePct: 46.5,
      revokedAt: null,
      detectedAt: '2026-12-22T15:42:00.000Z',
    },
  ],
  topTokens: [
    {
      tokenId: 'd3333333-3333-4333-8333-333333333333',
      tokenPrefix: 'sx_pat_claude1',
      tokenKind: 'OAUTH_ACCESS',
      clientName: 'Claude Desktop (Verified)',
      userId: 'e3333333-3333-4333-8333-333333333333',
      quotaTier: 'PRO',
      callsLast24h: 1420,
      exportRowsLast24h: 3100,
      errorRatePct: 0.4,
      rateLimitedCount24h: 0,
      revokedAt: null,
      lastUsedAt: '2026-12-22T15:54:00.000Z',
    },
  ],
};

export interface McpGovernanceViewProps {
  readonly actor?: AdminActorIdentity | null;
  readonly usage?: AdminMcpUsageDto;
}

export function McpGovernanceView({
  actor = DEMO_ADMIN_ACTOR,
  usage = SAMPLE_MCP_USAGE,
}: McpGovernanceViewProps) {
  const access = evaluateAdminAccess(actor);
  if (!access.allowed) {
    return (
      <div
        role="alert"
        style={{
          padding: '24px',
          borderRadius: '12px',
          backgroundColor: '#450A0A',
          border: '1px solid #DC2626',
          color: '#FECACA',
        }}
      >
        <strong>
          {access.statusCode} {access.code}:
        </strong>{' '}
        {access.reason}
      </div>
    );
  }

  const rankedAlerts: readonly McpScrapingAlertDto[] =
    prioritizeMcpScrapingAlerts(usage.suspiciousAlerts);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
          MCP Abuse Monitor &amp; Emergency Token Kill Switch
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
          Real-time <code>SUSPICIOUS_MCP_SCRAPING</code> anomaly triage ·
          1-click <code>DELETE /v1/admin/api-tokens/:id</code> immediately
          purges <code>auth:pat:*</code>
        </p>
      </div>

      <section
        aria-labelledby="mcp-alerts-heading"
        style={{
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #334155',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <h2
            id="mcp-alerts-heading"
            style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}
          >
            Active SUSPICIOUS_MCP_SCRAPING Signals ({rankedAlerts.length})
          </h2>
          <span style={{ fontSize: '12px', color: '#94A3B8' }}>
            24h Calls: {usage.totalCalls24h.toLocaleString('en-IN')} · 429s:{' '}
            {usage.rateLimitedCalls24h}
          </span>
        </div>

        <table
          style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: '#0F172A',
                textAlign: 'left',
                color: '#94A3B8',
              }}
            >
              <th style={{ padding: '12px 16px' }}>Signal / Pattern</th>
              <th style={{ padding: '12px 16px' }}>Token Prefix</th>
              <th style={{ padding: '12px 16px' }}>Client</th>
              <th style={{ padding: '12px 16px' }}>5m / 24h Velocity</th>
              <th style={{ padding: '12px 16px' }}>404 Rate</th>
              <th style={{ padding: '12px 16px' }}>Emergency Action</th>
            </tr>
          </thead>
          <tbody>
            {rankedAlerts.map((alert) => (
              <tr key={alert.signalId} style={{ borderTop: '1px solid #334155' }}>
                <td style={{ padding: '12px 16px' }}>
                  <div style={{ fontWeight: 700, color: '#FCA5A5' }}>
                    {alert.signalType} ({alert.score})
                  </div>
                  <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                    {alert.pattern}
                  </div>
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <code>{alert.tokenPrefix}…</code> ({alert.tokenKind})
                </td>
                <td style={{ padding: '12px 16px' }}>
                  {alert.clientName ?? 'Unknown Client'}
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <strong>{alert.callsLast5m}</strong> / 5m ·{' '}
                  {alert.callsLast24h} / 24h ({alert.exportRowsLast24h} rows)
                </td>
                <td style={{ padding: '12px 16px' }}>
                  {alert.notFoundRatePct.toFixed(1)}%
                </td>
                <td style={{ padding: '12px 16px' }}>
                  <button
                    type="button"
                    data-testid={`emergency-revoke-${alert.tokenId}`}
                    disabled={alert.revokedAt !== null}
                    style={{
                      padding: '7px 12px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor:
                        alert.revokedAt === null ? '#DC2626' : '#334155',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor:
                        alert.revokedAt === null ? 'pointer' : 'not-allowed',
                    }}
                  >
                    {alert.revokedAt === null
                      ? 'Emergency Revoke Token'
                      : 'Revoked'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default function McpGovernancePage() {
  return <McpGovernanceView />;
}
