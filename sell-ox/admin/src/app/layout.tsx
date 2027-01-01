import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import {
  FALLBACK_ADMIN_METRICS,
  evaluateModerationSlaTicker,
} from '../lib/kpiModel';

export const metadata: Metadata = {
  title: 'Sell-Ox Trust & Safety Admin Console',
  description:
    'Sell-Ox Phase 3 Next.js 15 Admin & Moderation Workbench (RBAC MODERATOR / ADMIN, 4-eyes appeals, Kochi geography, live schemas, MCP governance)',
};

const NAV_LINKS = [
  { href: '/', label: 'KPI Overview', badge: null },
  { href: '/queue', label: 'Moderation Queue', badge: 'Q10a / pHash' },
  { href: '/imports', label: 'Listing Imports', badge: null },
  { href: '/verifications', label: 'Verifications', badge: 'KYC / GST' },
  { href: '/appeals', label: 'Appeals (4-Eyes)', badge: '7d Window' },
  { href: '/geography', label: 'Geography & Boundaries', badge: 'ADMIN' },
  { href: '/schemas', label: 'Category Schemas', badge: 'P3 Modes' },
  { href: '/mcp', label: 'MCP Governance', badge: 'Kill Switch' },
  { href: '/login', label: 'Operator Session', badge: null },
] as const;

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  const defaultSla = evaluateModerationSlaTicker(
    FALLBACK_ADMIN_METRICS.medianModerationSlaMinutes,
  );

  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          minHeight: '100vh',
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: '260px 1fr',
            minHeight: '100vh',
          }}
        >
          <aside
            aria-label="Admin Console Primary Navigation"
            style={{
              backgroundColor: '#020617',
              borderRight: '1px solid #1E293B',
              padding: '20px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '20px',
            }}
          >
            <div>
              <div
                style={{
                  fontSize: '18px',
                  fontWeight: 700,
                  letterSpacing: '-0.02em',
                  color: '#38BDF8',
                }}
              >
                Sell-Ox Admin
              </div>
              <div
                style={{
                  fontSize: '12px',
                  color: '#94A3B8',
                  marginTop: '4px',
                }}
              >
                Trust, Safety &amp; Governance · :4300
              </div>
            </div>

            <nav aria-label="Workbench Sections">
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                {NAV_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        color: '#E2E8F0',
                        textDecoration: 'none',
                        backgroundColor: '#0F172A',
                        border: '1px solid #1E293B',
                        fontSize: '13px',
                        fontWeight: 500,
                      }}
                    >
                      <span>{item.label}</span>
                      {item.badge ? (
                        <span
                          style={{
                            fontSize: '10px',
                            padding: '2px 6px',
                            borderRadius: '999px',
                            backgroundColor: '#1E293B',
                            color: '#38BDF8',
                            fontWeight: 600,
                          }}
                        >
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div
              style={{
                marginTop: 'auto',
                padding: '12px',
                borderRadius: '8px',
                backgroundColor: '#0F172A',
                border: '1px solid #1E293B',
                fontSize: '12px',
                color: '#94A3B8',
              }}
            >
              <div style={{ fontWeight: 600, color: '#E2E8F0' }}>
                Immutable Audit Active
              </div>
              <div style={{ marginTop: '4px' }}>
                Every state-changing call appends an immutable{' '}
                <code>ModerationAction</code> via <code>/v1/admin/*</code>.
              </div>
            </div>
          </aside>

          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <header
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '14px 28px',
                borderBottom: '1px solid #1E293B',
                backgroundColor: '#020617',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: 700,
                    padding: '4px 10px',
                    borderRadius: '999px',
                    backgroundColor: '#065F46',
                    color: '#A7F3D0',
                  }}
                >
                  LIVE SLA TICKER: {defaultSla.formattedDuration} / &lt; 4h Target
                </span>
                <span style={{ fontSize: '12px', color: '#94A3B8' }}>
                  {defaultSla.statusLabel}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  fontSize: '12px',
                }}
              >
                <span style={{ color: '#94A3B8' }}>RBAC Gate:</span>
                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    backgroundColor: '#1E3A8A',
                    color: '#BFDBFE',
                    fontWeight: 600,
                  }}
                >
                  MODERATOR | ADMIN
                </span>
              </div>
            </header>

            <main style={{ padding: '28px', flex: 1 }}>{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
