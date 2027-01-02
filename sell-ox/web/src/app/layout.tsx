import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import Link from 'next/link';
import type { ReactNode } from 'react';
import './globals.css';
import '../styles/mobile-home.css';
import '../styles/mobile-explore.css';
import '../styles/mobile-listing.css';
import '../styles/mobile-lists.css';
import '../styles/mobile-sell.css';
import '../styles/mobile-chat.css';
import '../styles/mobile-account.css';
import '../styles/mobile-info.css';
import { LocaleProvider } from '../components/LocaleProvider';
import { MobileBottomNav } from '../components/MobileBottomNav';
import { WebTopNav } from '../components/WebTopNav';
import {
  SELLOX_CANONICAL_ORIGIN,
  WEB_LOCALE_METADATA,
  normalizeAvailableWebLocale,
} from '../lib/seoMetadata';

const GOOGLE_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600;700&family=Noto+Sans+Malayalam:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('sellox_theme');if(t==='dark'||t==='light'){document.documentElement.dataset.theme=t;}else{var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light';}}catch(e){}})();`;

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

export default async function RootLayout({
  children,
}: {
  readonly children: ReactNode;
}) {
  const cookieStore = await cookies();
  const initialLocale = normalizeAvailableWebLocale(
    cookieStore.get('sellox_lang')?.value,
  );
  const initialDir = WEB_LOCALE_METADATA[initialLocale].dir;
  return (
    <html lang={initialLocale} dir={initialDir} suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="stylesheet" href={GOOGLE_FONTS_HREF} />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body
        style={{
          margin: 0,
          fontFamily:
            "'Plus Jakarta Sans', 'Noto Sans Malayalam', system-ui, -apple-system, sans-serif",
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

        <LocaleProvider initialLocale={initialLocale}>
          <header className="sx-site-header">
          <div className="sx-site-header-inner">
            <div
              className="sx-brand-link"
              style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}
            >
              <Link
                href="/"
                aria-label="Sell-Ox Marketplace Home"
                style={{
                  textDecoration: 'none',
                  color: 'var(--sx-ink)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '9px',
                }}
              >
                <img src="/sellox-mark.png" alt="" width={34} height={34} />
                <span>
                  <strong
                    className="sx-brand-title"
                    style={{
                      fontSize: '18px',
                      letterSpacing: '-0.025em',
                      display: 'block',
                      lineHeight: 1.15,
                    }}
                  >
                    Sell-Ox
                  </strong>
                  <span
                    className="sx-brand-subtitle"
                    style={{
                      fontSize: '11.5px',
                      color: 'var(--sx-ink-secondary)',
                      fontWeight: 500,
                      display: 'block',
                    }}
                  >
                    India&apos;s AI &amp; Map Marketplace
                  </span>
                </span>
              </Link>
            </div>

            {/*
              * No Suspense here: a boundary hydrates later than the page, and could
              * then meet the loaded translation instead of the server's English text.
              */}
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

        <MobileBottomNav />

        <footer
          className="sx-site-footer"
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
                  gap: '14px 18px',
                  flexWrap: 'wrap',
                  maxWidth: '560px',
                }}
              >
                <li>
                  <Link
                    href="/"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Marketplace
                  </Link>
                </li>
                <li>
                  <Link
                    href="/explore"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Explore Map
                  </Link>
                </li>
                <li>
                  <Link
                    href="/partners"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Partners
                  </Link>
                </li>
                <li>
                  <Link
                    href="/developers"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Developers (OpenAPI &amp; MCP)
                  </Link>
                </li>
                <li>
                  <Link
                    href="/me/settings"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Settings
                  </Link>
                </li>
                <li>
                  <Link
                    href="/help"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Help &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link
                    href="/legal/privacy"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link
                    href="/legal/terms"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Terms of Service
                  </Link>
                </li>
                <li>
                  <Link
                    href="/legal/prohibited-items"
                    style={{ color: '#93C5FD', textDecoration: 'underline' }}
                  >
                    Prohibited Items
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </footer>
        </LocaleProvider>
      </body>
    </html>
  );
}
