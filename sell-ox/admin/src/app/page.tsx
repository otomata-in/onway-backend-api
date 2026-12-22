import type { AdminMetricsDto } from '@sellox/contracts';
import Link from 'next/link';
import { createAdminApiClient } from '../lib/apiClient';
import {
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../lib/authGuard';
import {
  FALLBACK_ADMIN_METRICS,
  buildModeSupplyBreakdown,
  evaluateModerationSlaTicker,
} from '../lib/kpiModel';

export interface PlatformKpiOverviewViewProps {
  readonly actor?: AdminActorIdentity | null;
  readonly metrics?: AdminMetricsDto;
}

const DEFAULT_DEMO_ACTOR: AdminActorIdentity = {
  userId: '11111111-1111-4111-8111-111111111111',
  displayName: 'Kerala T&S Lead',
  role: 'ADMIN',
};

export function PlatformKpiOverviewView({
  actor = DEFAULT_DEMO_ACTOR,
  metrics = FALLBACK_ADMIN_METRICS,
}: PlatformKpiOverviewViewProps) {
  const access = evaluateAdminAccess(actor);

  if (!access.allowed) {
    return (
      <section
        role="alert"
        aria-labelledby="rbac-denied-heading"
        style={{
          padding: '28px',
          borderRadius: '12px',
          backgroundColor: '#450A0A',
          border: '1px solid #DC2626',
          maxWidth: '640px',
        }}
      >
        <h1
          id="rbac-denied-heading"
          style={{ margin: '0 0 8px', fontSize: '20px', color: '#FCA5A5' }}
        >
          {access.statusCode} {access.code}
        </h1>
        <p style={{ margin: '0 0 16px', color: '#FECACA', fontSize: '14px' }}>
          {access.reason}
        </p>
        {access.redirectTo ? (
          <Link
            href={access.redirectTo}
            style={{
              display: 'inline-block',
              padding: '8px 14px',
              borderRadius: '8px',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: '13px',
            }}
          >
            Sign in at {access.redirectTo}
          </Link>
        ) : null}
      </section>
    );
  }

  const sla = evaluateModerationSlaTicker(metrics.medianModerationSlaMinutes);
  const modeBreakdown = buildModeSupplyBreakdown(metrics.activeListingsByMode);

  const kpiCards = [
    {
      title: 'Open Reports',
      value: metrics.openReports.toLocaleString('en-IN'),
      subtitle: 'Awaiting moderator triage',
      accent: metrics.openReports > 25 ? '#F87171' : '#38BDF8',
    },
    {
      title: 'Pending Review Listings',
      value: metrics.pendingReviewListings.toLocaleString('en-IN'),
      subtitle: 'Pre-publish risk & wildlife holds',
      accent: '#FBBF24',
    },
    {
      title: 'High-Risk Signals (24h)',
      value: metrics.highRiskListingsLast24h.toLocaleString('en-IN'),
      subtitle: 'pHash dupes, scam QR & velocity flags',
      accent: '#FB7185',
    },
    {
      title: 'Median Moderation SLA',
      value: sla.formattedDuration,
      subtitle: sla.statusLabel,
      accent:
        sla.band === 'BREACHED'
          ? '#EF4444'
          : sla.band === 'WARNING'
            ? '#F59E0B'
            : '#34D399',
    },
    {
      title: 'New Users (24h)',
      value: metrics.newUsersLast24h.toLocaleString('en-IN'),
      subtitle: 'Verified Thiruvananthapuram & Kochi growth',
      accent: '#60A5FA',
    },
    {
      title: 'MCP Tool Calls (24h)',
      value: metrics.mcpCallsLast24h.toLocaleString('en-IN'),
      subtitle: 'PAT + OAuth 2.1 AI assistant traffic',
      accent: '#A78BFA',
    },
  ] as const;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
            Platform KPI &amp; Moderation SLA Overview
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
            Signed in as <strong>{actor?.displayName ?? access.actorId}</strong>{' '}
            (<code>{access.actorRole}</code>) · Target Moderation SLA:{' '}
            <strong>&lt; 4h (240m)</strong>
          </p>
        </div>

        <div
          data-testid="live-sla-ticker"
          style={{
            padding: '10px 16px',
            borderRadius: '10px',
            backgroundColor: sla.withinTarget ? '#064E3B' : '#7F1D1D',
            border: `1px solid ${sla.withinTarget ? '#10B981' : '#EF4444'}`,
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          SLA Band: {sla.band} · {sla.statusLabel}
        </div>
      </div>

      <section aria-label="Operational KPI Cards">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '16px',
          }}
        >
          {kpiCards.map((card) => (
            <article
              key={card.title}
              style={{
                padding: '18px',
                borderRadius: '12px',
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
              }}
            >
              <div style={{ fontSize: '12px', color: '#94A3B8', fontWeight: 600 }}>
                {card.title}
              </div>
              <div
                style={{
                  fontSize: '28px',
                  fontWeight: 700,
                  marginTop: '8px',
                  color: card.accent,
                }}
              >
                {card.value}
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#CBD5E1',
                  marginTop: '6px',
                }}
              >
                {card.subtitle}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="mode-supply-heading"
        style={{
          padding: '22px',
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
        }}
      >
        <h2
          id="mode-supply-heading"
          style={{ margin: '0 0 16px', fontSize: '18px', fontWeight: 600 }}
        >
          Active Supply Breakdown by Mode (MVP + Phase 3 Modes)
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {modeBreakdown.map((row) => (
            <div
              key={row.modeKey}
              style={{
                display: 'grid',
                gridTemplateColumns: '210px 1fr 120px',
                alignItems: 'center',
                gap: '14px',
                fontSize: '13px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontWeight: 600 }}>{row.label}</span>
                {row.isPhase3Mode ? (
                  <span
                    style={{
                      fontSize: '10px',
                      padding: '2px 6px',
                      borderRadius: '999px',
                      backgroundColor: '#312E81',
                      color: '#C7D2FE',
                      fontWeight: 700,
                    }}
                  >
                    P3
                  </span>
                ) : null}
              </div>

              <div
                style={{
                  height: '10px',
                  borderRadius: '999px',
                  backgroundColor: '#0F172A',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, Math.max(2, row.sharePct))}%`,
                    height: '100%',
                    backgroundColor: row.isPhase3Mode ? '#818CF8' : '#38BDF8',
                  }}
                />
              </div>

              <div style={{ textAlign: 'right', color: '#CBD5E1' }}>
                <strong>{row.activeListings.toLocaleString('en-IN')}</strong> (
                {row.sharePct}%)
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default async function AdminHomePage() {
  let metrics = FALLBACK_ADMIN_METRICS;
  const envToken = process.env['SELLOX_ADMIN_ACCESS_TOKEN'];
  if (envToken) {
    try {
      const client = createAdminApiClient({ accessToken: envToken });
      metrics = await client.getMetrics();
    } catch {
      metrics = FALLBACK_ADMIN_METRICS;
    }
  }
  return <PlatformKpiOverviewView metrics={metrics} />;
}
