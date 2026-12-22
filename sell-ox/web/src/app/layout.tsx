import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SELLOX_CANONICAL_ORIGIN } from '../lib/seoMetadata';

export const metadata: Metadata = {
  metadataBase: new URL(SELLOX_CANONICAL_ORIGIN),
  title: {
    default: 'Sell-Ox — Kerala & South India Map-First Hyperlocal Marketplace',
    template: '%s',
  },
  description:
    'Discover partner-inspected cars, homes, mobiles, and local deals across Thiruvananthapuram, Kochi, Kozhikode, Thrissur, Coimbatore, and Bengaluru with strict approximate-location privacy.',
};

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Malayalam", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Devanagari", sans-serif',
          backgroundColor: '#F8FAFC',
          color: '#0F172A',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          lineHeight: 1.5,
        }}
      >
        <a
          href="#main-content"
          style={{
            position: 'absolute',
            left: '-9999px',
            top: '8px',
            backgroundColor: '#1E3A8A',
            color: '#FFFFFF',
            padding: '8px 14px',
            borderRadius: '6px',
            fontWeight: 700,
            zIndex: 100,
          }}
        >
          Skip to main content
        </a>

        <header
          style={{
            backgroundColor: '#FFFFFF',
            borderBottom: '1px solid #CBD5E1',
            padding: '14px 24px',
          }}
        >
          <div
            style={{
              maxWidth: '1240px',
              margin: '0 auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '16px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <Link
                href="/"
                aria-label="Sell-Ox Marketplace Home"
                style={{
                  textDecoration: 'none',
                  color: '#0F172A',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span
                  aria-hidden="true"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: '36px',
                    height: '36px',
                    borderRadius: '10px',
                    backgroundColor: '#1E3A8A',
                    color: '#FFFFFF',
                    fontWeight: 800,
                    fontSize: '16px',
                  }}
                >
                  SX
                </span>
                <span>
                  <strong
                    style={{
                      fontSize: '19px',
                      letterSpacing: '-0.02em',
                      display: 'block',
                      lineHeight: 1.15,
                    }}
                  >
                    Sell-Ox
                  </strong>
                  <span
                    style={{
                      fontSize: '12px',
                      color: '#334155',
                      fontWeight: 500,
                    }}
                  >
                    Kerala &amp; South India Hyperlocal
                  </span>
                </span>
              </Link>
            </div>

            <nav aria-label="Primary Marketplace Navigation">
              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '10px',
                }}
              >
                <li>
                  <Link
                    href="/"
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      color: '#0F172A',
                      backgroundColor: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  >
                    Explore Marketplace
                  </Link>
                </li>
                <li>
                  <Link
                    href="/?view=map"
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      color: '#0F172A',
                      backgroundColor: '#F1F5F9',
                      border: '1px solid #CBD5E1',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  >
                    Neighbourhood Map
                  </Link>
                </li>
                <li>
                  <Link
                    href="/developers"
                    style={{
                      padding: '8px 14px',
                      borderRadius: '8px',
                      textDecoration: 'none',
                      color: '#FFFFFF',
                      backgroundColor: '#1E3A8A',
                      fontSize: '14px',
                      fontWeight: 600,
                    }}
                  >
                    Developers &amp; Public API
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        <main
          id="main-content"
          style={{
            flex: 1,
            width: '100%',
            maxWidth: '1240px',
            margin: '0 auto',
            padding: '24px',
            boxSizing: 'border-box',
          }}
        >
          {children}
        </main>

        <footer
          style={{
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            borderTop: '1px solid #1E293B',
            padding: '28px 24px',
            marginTop: '36px',
          }}
        >
          <div
            style={{
              maxWidth: '1240px',
              margin: '0 auto',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              flexWrap: 'wrap',
              gap: '20px',
              fontSize: '13px',
            }}
          >
            <div style={{ maxWidth: '560px' }}>
              <div style={{ fontWeight: 700, fontSize: '15px' }}>
                Sell-Ox Hyperlocal Marketplace · sellox.app
              </div>
              <p style={{ margin: '6px 0 0', color: '#CBD5E1' }}>
                Privacy-first discovery across Thiruvananthapuram, Kochi,
                Kozhikode, Thrissur, Coimbatore, and Bengaluru. All public
                listings use 250–600m fuzzed neighbourhood locations with zero
                exposed phone numbers or private addresses.
              </p>
            </div>

            <nav aria-label="Footer Legal and Developer Links">
              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'flex',
                  gap: '16px',
                  flexWrap: 'wrap',
                }}
              >
                <li>
                  <Link
                    href="/"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Consumer Marketplace
                  </Link>
                </li>
                <li>
                  <Link
                    href="/developers"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Developer Portal (OpenAPI 3.1 &amp; MCP)
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}

