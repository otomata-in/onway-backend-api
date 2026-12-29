import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';
import { WebTopNav } from '../components/WebTopNav';
import { SELLOX_CANONICAL_ORIGIN } from '../lib/seoMetadata';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('sellox_theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}}catch(e){}})();`;

export const metadata: Metadata = {
  metadataBase: new URL(SELLOX_CANONICAL_ORIGIN),
  title: {
    default: 'Sell-Ox — India Map-First Hyperlocal & AI-Connected Marketplace',
    template: '%s',
  },
  description:
    'Discover partner-inspected cars, real estate plots, mobiles, and local deals across all of India with strict approximate-location privacy and MCP AI integration.',
};

const SITE_JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SELLOX_CANONICAL_ORIGIN}/#organization`,
      name: 'Sell-Ox',
      url: SELLOX_CANONICAL_ORIGIN,
      areaServed: 'India',
    },
    {
      '@type': 'WebSite',
      name: 'Sell-Ox',
      url: SELLOX_CANONICAL_ORIGIN,
      publisher: { '@id': `${SELLOX_CANONICAL_ORIGIN}/#organization` },
      potentialAction: {
        '@type': 'SearchAction',
        target: `${SELLOX_CANONICAL_ORIGIN}/explore?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ],
});

export default function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        style={{
          margin: 0,
          fontFamily:
            'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Malayalam", "Noto Sans Tamil", "Noto Sans Kannada", "Noto Sans Devanagari", sans-serif',
          backgroundColor: 'var(--sx-canvas)',
          color: 'var(--sx-ink)',
          minHeight: '100vh',
          display: 'flex',
          flexDirection: 'column',
          lineHeight: 1.5,
        }}
      >
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
        <a href="#main-content" className="sx-skip-link">
          Skip to main content
        </a>

        <header className="sx-site-header">
          <div className="sx-site-header-inner">
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0 }}>
              <Link
                href="/"
                aria-label="Sell-Ox Marketplace Home"
                style={{
                  textDecoration: 'none',
                  color: 'var(--sx-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <img src="/sellox-mark.png" alt="" width={40} height={40} />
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
                      color: 'var(--sx-ink-secondary)',
                      fontWeight: 500,
                    }}
                  >
                    India&apos;s AI &amp; Map Marketplace
                  </span>
                </span>
              </Link>
            </div>

            <WebTopNav />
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
                Sell-Ox Hyperlocal Marketplace · onwaymarket.in
              </div>
              <p style={{ margin: '6px 0 0', color: '#CBD5E1' }}>
                Privacy-first map discovery across India. All public listings
                use 250–600m fuzzed neighbourhood locations by default with zero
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

