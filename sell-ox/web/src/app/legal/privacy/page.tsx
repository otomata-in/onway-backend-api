import type { Metadata } from 'next';
import Link from 'next/link';
import { MobileBarTitle } from '../../../components/MobileBarSlot';
import { SELLOX_CANONICAL_ORIGIN } from '../../../lib/seoMetadata';

type LegalLang = 'en' | 'ml';

function resolveLegalLang(
  raw: string | string[] | undefined,
): LegalLang {
  const first = Array.isArray(raw) ? raw[0] : raw;
  return first?.trim().toLowerCase() === 'ml' ? 'ml' : 'en';
}

export async function generateMetadata({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const sp = await searchParams;
  const lang = resolveLegalLang(sp['lang']);
  const title =
    lang === 'ml'
      ? 'സ്വകാര്യതാ നയം (DPDP ആക്ട് 2023) — Sell-Ox'
      : 'Privacy Policy (DPDP Act 2023 & Google Play Data Safety) — Sell-Ox';
  const description =
    lang === 'ml'
      ? 'Sell-Ox (app.sellox.android / onwaymarket.in) സ്വകാര്യതാ നയം: DPDP ആക്ട് 2023, 250–600 മീറ്റർ ഏകദേശ ലൊക്കേഷൻ സുരക്ഷ, EXIF നീക്കംചെയ്യൽ, അക്കൗണ്ട് ഡിലീഷൻ, ഗ്രീവൻസ് ഓഫീസർ വിവരങ്ങൾ.'
      : 'Official Privacy Policy for Sell-Ox (app.sellox.android / onwaymarket.in) compliant with India DPDP Act 2023, IT Rules 2021, and Google Play Data Safety.';

  return {
    title,
    description,
    alternates: {
      canonical: `${SELLOX_CANONICAL_ORIGIN}/legal/privacy`,
      languages: {
        'en-IN': `${SELLOX_CANONICAL_ORIGIN}/legal/privacy?lang=en`,
        'ml-IN': `${SELLOX_CANONICAL_ORIGIN}/legal/privacy?lang=ml`,
        'x-default': `${SELLOX_CANONICAL_ORIGIN}/legal/privacy`,
      },
    },
  };
}

interface DataSafetyRow {
  readonly category: string;
  readonly collected: string;
  readonly purpose: string;
  readonly sharing: string;
}

const DATA_SAFETY_ROWS_EN: readonly DataSafetyRow[] = [
  {
    category: 'Phone Number & Email Address',
    collected: 'Yes (account sign-in & verification)',
    purpose:
      '6-digit SMS OTP & Google authentication, account recovery, and anti-fraud security. Never displayed publicly on listings/profiles and never exposed to AI/MCP tools.',
    sharing: 'Never sold or shared publicly',
  },
  {
    category: 'Location (whileInUse Foreground Only)',
    collected: 'Optional (foreground only; NEVER background location)',
    purpose:
      'Hyperlocal map search and listing placement. Public listing pins are deterministically fuzzed by 250–600 m via HMAC-SHA256. Plot boundaries/exact coordinates appear only when a seller explicitly selects EXACT precision.',
    sharing: 'Exact coordinates never shared unless seller chooses EXACT',
  },
  {
    category: 'Photos & Videos (Listings & Avatar)',
    collected: 'Yes (user-uploaded media)',
    purpose:
      'Displaying marketplace listings. All GPS, EXIF, XMP, and camera device metadata is stripped server-side before CDN object storage.',
    sharing: 'Public listing images only (EXIF-stripped)',
  },
  {
    category: 'In-App Messages & Offers',
    collected: 'Yes (buyer–seller chat)',
    purpose:
      'Structured buyer–seller negotiation, visit scheduling, and automated Scam Shield safety scanning against QR/advance-fee fraud.',
    sharing: 'Visible only to conversation participants & safety moderation on report',
  },
  {
    category: 'Crash & Diagnostics Telemetry',
    collected: 'Yes (pseudonymized error/performance logs)',
    purpose:
      'Maintaining >= 99.5% crash-free app reliability and diagnosing latency issues (encrypted via TLS 1.3).',
    sharing: 'Infrastructure processor only (Sentry); zero ad tracking',
  },
  {
    category: 'Push Notification Tokens (FCM / APNs)',
    collected: 'Optional (when notifications enabled)',
    purpose:
      'Delivering chat replies, offer updates, and saved-search price/match alerts.',
    sharing: 'Delivery processor only (Firebase Cloud Messaging / APNs)',
  },
  {
    category: 'MCP Personal Access Tokens (sx_pat_*)',
    collected: 'Optional (user-generated AI credentials)',
    purpose:
      'Authenticating user-authorized external AI assistants via Model Context Protocol. Raw tokens are shown once and stored solely as SHA-256 hashes (sx_pat_*).',
    sharing: 'Never shared; revocable immediately by user',
  },
  {
    category: 'Advertising ID / Cross-App Tracking',
    collected: 'NO (Zero AD_ID collected)',
    purpose:
      'Sell-Ox embeds zero third-party ad SDKs, performs zero cross-app tracking, and never sells personal data.',
    sharing: 'None',
  },
];

const DATA_SAFETY_ROWS_ML: readonly DataSafetyRow[] = [
  {
    category: 'ഫോൺ നമ്പറും ഇമെയിൽ വിലാസവും',
    collected: 'അതെ (ലോഗിൻ & സ്ഥിരീകരണത്തിന്)',
    purpose:
      'OTP / Google ലോഗിൻ, അക്കൗണ്ട് സുരക്ഷ എന്നിവയ്ക്ക് മാത്രം. പരസ്യങ്ങളിലോ പ്രൊഫൈലുകളിലോ AI/MCP ടൂളുകളിലോ ഒരിക്കലും പരസ്യമായി കാണിക്കില്ല.',
    sharing: 'മൂന്നാം കക്ഷികൾക്ക് വിൽക്കുകയോ പരസ്യപ്പെടുത്തുകയോ ഇല്ല',
  },
  {
    category: 'ലൊക്കേഷൻ (ആപ്പ് ഉപയോഗിക്കുമ്പോൾ മാത്രം — whileInUse)',
    collected: 'ഐച്ഛികം (ബാക്ക്ഗ്രൗണ്ട് ലൊക്കേഷൻ ഒരിക്കലും ശേഖരിക്കില്ല)',
    purpose:
      'സമീപത്തുള്ള പരസ്യങ്ങൾ കാണാനും വിൽപ്പനയ്ക്ക് സ്ഥലം തിരഞ്ഞെടുക്കാനും. പൊതു മാപ്പിലെ പിന്നുകൾ HMAC വഴി 250–600 മീറ്റർ ഫസ്സ് (fuzz) ചെയ്തിരിക്കും. വിൽപ്പനക്കാരൻ സ്വമേധയാ EXACT തിരഞ്ഞെടുക്കുമ്പോൾ മാത്രമേ പ്ലോട്ട് അതിരുകൾ കാണിക്കൂ.',
    sharing: 'EXACT തിരഞ്ഞെടുക്കാതെ കൃത്യമായ ലൊക്കേഷൻ പങ്കിടില്ല',
  },
  {
    category: 'ഫോട്ടോകളും വീഡിയോകളും',
    collected: 'അതെ (ഉപയോക്താവ് അപ്‌ലോഡ് ചെയ്യുന്നവ)',
    purpose:
      'പരസ്യങ്ങൾ പ്രദർശിപ്പിക്കാൻ. CDN സ്റ്റോറേജിന് മുമ്പായി സെർവറിൽ വെച്ച് എല്ലാ GPS / EXIF / XMP ക്യാമറ മെറ്റാഡാറ്റയും പൂർണ്ണമായി നീക്കം ചെയ്യുന്നു.',
    sharing: 'EXIF നീക്കം ചെയ്ത പരസ്യ ചിത്രങ്ങൾ മാത്രം',
  },
  {
    category: 'ഇൻ-ആപ്പ് ചാറ്റും സ്കാം ഷീൽഡും',
    collected: 'അതെ (വാങ്ങുന്നവരും വിൽക്കുന്നവരും തമ്മിലുള്ള സന്ദേശങ്ങൾ)',
    purpose:
      'സുരക്ഷിതമായ വിലപേശലിനും QR കോഡ് / അഡ്വാൻസ് തട്ടിപ്പുകൾ തടയുന്ന Scam Shield സുരക്ഷാ പരിശോധനയ്ക്കും.',
    sharing: 'ചാറ്റിലെ ഇരു കക്ഷികൾക്കും റിപ്പോർട്ട് ചെയ്താൽ മോഡറേഷൻ ടീമിനും മാത്രം',
  },
  {
    category: 'ക്രാഷ് & ഡയഗ്നോസ്റ്റിക്സ് വിവരങ്ങൾ',
    collected: 'അതെ (വ്യക്തിഗത വിവരങ്ങളില്ലാത്ത സാങ്കേതിക ലോഗുകൾ)',
    purpose:
      'ആപ്പിന്റെ സ്ഥിരതയും വേഗതയും ഉറപ്പാക്കാൻ മാത്രം.',
    sharing: 'സാങ്കേതിക പ്രോസസ്സർ (Sentry) മാത്രം',
  },
  {
    category: 'പുഷ് നോട്ടിഫിക്കേഷൻ ടോക്കണുകൾ (FCM)',
    collected: 'ഐച്ഛികം',
    purpose:
      'ചാറ്റ് മറുപടികളും സേവ് ചെയ്ത തിരച്ചിൽ അലേർട്ടുകളും അയക്കാൻ.',
    sharing: 'Firebase Cloud Messaging (FCM) ഡെലിവറിക്ക് മാത്രം',
  },
  {
    category: 'MCP പേഴ്സണൽ ആക്സസ് ടോക്കണുകൾ (sx_pat_*)',
    collected: 'ഐച്ഛികം (ഉപയോക്താവ് സൃഷ്ടിക്കുമ്പോൾ മാത്രം)',
    purpose:
      'നിങ്ങളുടെ AI അസിസ്റ്റന്റിനെ ബന്ധിപ്പിക്കാൻ. sx_pat_* ടോക്കണുകൾ SHA-256 ഹാഷ് ആയി മാത്രമേ സൂക്ഷിക്കൂ.',
    sharing: 'ആരുമായും പങ്കിടില്ല; എപ്പോൾ വേണമെങ്കിലും റദ്ദാക്കാം',
  },
  {
    category: 'പരസ്യ ഐഡി (Advertising ID) / ട്രാക്കിംഗ്',
    collected: 'ഇല്ല (പൂജ്യം ശേഖരണം)',
    purpose:
      'പരസ്യ ട്രാക്കിംഗ് SDK-കളോ ക്രോസ്-ആപ്പ് ട്രാക്കിംഗോ വ്യക്തിഗത ഡാറ്റ വിൽപ്പനയോ Sell-Ox-ൽ ഇല്ല.',
    sharing: 'ഇല്ല',
  },
];

export default async function PrivacyPolicyPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lang = resolveLegalLang(sp['lang']);
  const isMl = lang === 'ml';
  const rows = isMl ? DATA_SAFETY_ROWS_ML : DATA_SAFETY_ROWS_EN;

  return (
    <article
      lang={isMl ? 'ml' : 'en'}
      className="sx-info-page sx-info-legal"
      style={{
        maxWidth: '960px',
        margin: '0 auto',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
      }}
    >
      <MobileBarTitle title={isMl ? 'സ്വകാര്യതാ നയം' : 'Privacy Policy'} />
      {/* Top Language Toggle & Policy Nav */}
      <div
        className="sx-info-legal-nav"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '12px',
          padding: '12px 16px',
        }}
      >
        <nav
          aria-label="Legal policies navigation"
          className="sx-info-tabs"
          style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', fontSize: '13.5px' }}
        >
          <Link
            href={`/legal/privacy?lang=${lang}`}
            aria-current="page"
            style={{ color: 'var(--sx-brand-hover)', fontWeight: 800, textDecoration: 'underline' }}
          >
            {isMl ? 'സ്വകാര്യതാ നയം' : 'Privacy Policy'}
          </Link>
          <Link
            href={`/legal/terms?lang=${lang}`}
            style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
          >
            {isMl ? 'ഉപയോഗ നിബന്ധനകൾ' : 'Terms of Use'}
          </Link>
          <Link
            href={`/legal/prohibited-items?lang=${lang}`}
            style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
          >
            {isMl ? 'നിരോധിത ഉൽപ്പന്നങ്ങൾ' : 'Prohibited Items'}
          </Link>
          <Link
            href="/account/delete"
            style={{ color: 'var(--sx-info-red)', fontWeight: 700, textDecoration: 'none' }}
          >
            {isMl ? 'അക്കൗണ്ട് ഇല്ലാതാക്കുക' : 'Account Deletion'}
          </Link>
        </nav>

        <div
          role="group"
          aria-label="Language toggle"
          style={{ display: 'inline-flex', gap: '6px' }}
        >
          <Link
            href="/legal/privacy?lang=en"
            aria-current={!isMl ? 'page' : undefined}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              backgroundColor: !isMl ? '#7459D9' : 'var(--sx-surface-elevated)',
              color: !isMl ? '#FFFFFF' : 'var(--sx-ink-secondary)',
              border: !isMl ? '1px solid #7459D9' : '1px solid var(--sx-border)',
            }}
          >
            English
          </Link>
          <Link
            href="/legal/privacy?lang=ml"
            aria-current={isMl ? 'page' : undefined}
            style={{
              padding: '6px 12px',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
              backgroundColor: isMl ? '#7459D9' : 'var(--sx-surface-elevated)',
              color: isMl ? '#FFFFFF' : 'var(--sx-ink-secondary)',
              border: isMl ? '1px solid #7459D9' : '1px solid var(--sx-border)',
            }}
          >
            മലയാളം
          </Link>
        </div>
      </div>

      {/* Hero Header */}
      <header
        className="sx-info-legal-intro"
        style={{
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: '28px',
          border: '1px solid #1E293B',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: '#7459D9',
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '10px',
          }}
        >
          DPDP Act 2023 (India) · IT Rules 2021 · Google Play Data Safety
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: '28px', fontWeight: 800 }}>
          {isMl
            ? 'Sell-Ox സ്വകാര്യതാ നയം (Privacy Policy)'
            : 'Sell-Ox Privacy Policy & Data Safety Notice'}
        </h1>
        <p style={{ margin: 0, fontSize: '14.5px', color: '#CBD5E1' }}>
          {isMl
            ? 'ബാധകമായ ആപ്പും വെബ്സൈറ്റും: Sell-Ox Android ആപ്പ് (app.sellox.android), iOS ആപ്പ്, വെബ് മാർക്കറ്റ്പ്ലേസ് (https://onwaymarket.in). പ്രാബല്യത്തീയതി: 23 ഡിസംബർ 2026 · പോളിസി പതിപ്പ്: v1.0.'
            : 'Applies to Sell-Ox Android App (package: app.sellox.android), iOS App, Public Web Marketplace (https://onwaymarket.in), and MCP AI Connectors. Effective Date: 23 December 2026 · Policy Version: v1.0.'}
        </p>
      </header>

      {/* 1. Data Fiduciary & Zero-Tracking Commitment */}
      <section
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2 style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 800 }}>
          {isMl
            ? '1. ഡാറ്റാ ഫിഡ്യൂഷ്യറിയും പൂജ്യം പരസ്യ ട്രാക്കിംഗ് ഉറപ്പും'
            : '1. Data Fiduciary Notice & Zero-Tracking Commitment'}
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: '14.5px', color: 'var(--sx-ink-secondary)' }}>
          {isMl
            ? 'ഇന്ത്യയിലെ ഡിജിറ്റൽ പേഴ്സണൽ ഡാറ്റ പ്രൊട്ടക്ഷൻ ആക്ട്, 2023 (DPDP Act 2023) പ്രകാരം Sell-Ox ("ഡാറ്റാ ഫിഡ്യൂഷ്യറി") നിങ്ങളുടെ വ്യക്തിഗത വിവരങ്ങൾ വ്യക്തമായ ആവശ്യങ്ങൾക്ക് മാത്രമായി സുരക്ഷിതമായി കൈകാര്യം ചെയ്യുന്നു.'
            : 'Under the Digital Personal Data Protection Act, 2023 (DPDP Act 2023, India), Sell-Ox operates as a Data Fiduciary for personal data processed across onwaymarket.in and the Sell-Ox mobile application (app.sellox.android). We practice strict data minimization and privacy-by-default engineering:'}
        </p>
        <ul
          style={{
            margin: 0,
            paddingLeft: '20px',
            color: 'var(--sx-info-body)',
            fontSize: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <li>
            <strong>
              {isMl
                ? 'പരസ്യ ഐഡിയോ ഡാറ്റാ വിൽപ്പനയോ ഇല്ല:'
                : 'Zero Advertising ID, Zero Cross-App Tracking, Zero Data Sale:'}
            </strong>{' '}
            {isMl
              ? 'ഞങ്ങൾ Google Advertising ID (AD_ID) അല്ലെങ്കിൽ Apple IDFA ശേഖരിക്കുന്നില്ല, മറ്റ് ആപ്പുകളിലുടനീളം നിങ്ങളെ ട്രാക്ക് ചെയ്യുന്നില്ല, വ്യക്തിഗത ഡാറ്റ ഒരിക്കലും വിൽക്കുന്നില്ല.'
              : 'Sell-Ox never accesses Google Advertising ID (AD_ID) or Apple IDFA, embeds zero behavioral ad-network SDKs, conducts zero cross-app tracking, and never sells or rents personal data to third parties.'}
          </li>
          <li>
            <strong>
              {isMl
                ? 'ഫോൺ നമ്പറും ഇമെയിലും പരസ്യമായി വെളിപ്പെടുത്തില്ല:'
                : 'Strict Contact PII Redaction Across Web, API & MCP:'}
            </strong>{' '}
            {isMl
              ? 'വിൽപ്പനക്കാരുടെയോ വാങ്ങുന്നവരുടെയോ ഫോൺ നമ്പറും ഇമെയിലും പരസ്യ പേജുകളിലോ AI/MCP ടൂളുകളിലോ ഒരിക്കലും പ്രദർശിപ്പിക്കില്ല.'
              : 'Your phone number and email address are used strictly for authentication and security. They are never rendered on public listings or seller profiles and are unconditionally redacted from OpenAPI and AI/MCP responses.'}
          </li>
          <li>
            <strong>
              {isMl
                ? 'എൻക്രിപ്ഷൻ:'
                : 'Encryption in Transit & At Rest:'}
            </strong>{' '}
            {isMl
              ? 'എല്ലാ ഡാറ്റാ കൈമാറ്റങ്ങളും TLS 1.3 വഴിയും ഡാറ്റാബേസ് / ഒബ്ജക്റ്റ് സ്റ്റോറേജ് AES-256 വഴിയും സുരക്ഷിതമാക്കിയിരിക്കുന്നു.'
              : 'All client-server traffic is encrypted in transit using HTTPS / TLS 1.3, and database volumes, backups, and media storage are encrypted at rest (AES-256).'}
          </li>
        </ul>
      </section>

      {/* 2. Exact Data Categories & Purpose Limitation Table */}
      <section
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2 style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 800 }}>
          {isMl
            ? '2. ശേഖരിക്കുന്ന വിവരങ്ങളും ഉപയോഗ ലക്ഷ്യവും (Google Play Data Safety)'
            : '2. Categories of Personal Data Collected & Purpose Limitation'}
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13.5px',
              textAlign: 'left',
            }}
          >
            <thead>
              <tr
                style={{
                  backgroundColor: 'var(--sx-surface-elevated)',
                  borderBottom: '2px solid var(--sx-border)',
                }}
              >
                <th style={{ padding: '10px 12px' }}>
                  {isMl ? 'ഡാറ്റാ വിഭാഗം' : 'Data Category'}
                </th>
                <th style={{ padding: '10px 12px' }}>
                  {isMl ? 'ശേഖരണം' : 'Collection Scope'}
                </th>
                <th style={{ padding: '10px 12px' }}>
                  {isMl ? 'ഉപയോഗ ലക്ഷ്യം' : 'Strict Purpose & Privacy Safeguards'}
                </th>
                <th style={{ padding: '10px 12px' }}>
                  {isMl ? 'പങ്കിടൽ' : 'Third-Party Sharing'}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr
                  key={row.category}
                  style={{ borderBottom: '1px solid var(--sx-border-subtle)', verticalAlign: 'top' }}
                >
                  <td style={{ padding: '10px 12px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                    {row.category}
                  </td>
                  <td style={{ padding: '10px 12px', color: 'var(--sx-ink-secondary)' }}>{row.collected}</td>
                  <td style={{ padding: '10px 12px', color: 'var(--sx-ink-secondary)' }}>{row.purpose}</td>
                  <td style={{ padding: '10px 12px', color: 'var(--sx-info-green)', fontWeight: 600 }}>
                    {row.sharing}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 3. Location Fuzzing, EXIF Stripping & MCP PAT Security */}
      <section
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2 style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 800 }}>
          {isMl
            ? '3. ലൊക്കേഷൻ സുരക്ഷ (whileInUse), EXIF നീക്കംചെയ്യൽ & AI ടോക്കൺ സുരക്ഷ'
            : '3. Technical Privacy Controls: Location Fuzzing, EXIF Scrubbing & MCP Tokens'}
        </h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '14px',
          }}
        >
          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-info-lilac-soft)',
              border: '1px solid var(--sx-info-lilac-border)',
            }}
          >
            <strong style={{ display: 'block', color: 'var(--sx-brand-hover)', marginBottom: '6px' }}>
              {isMl
                ? '250–600 മീറ്റർ ഏകദേശ ലൊക്കേഷൻ മാത്രം'
                : 'Foreground whileInUse & 250–600 m Pin Fuzzing'}
            </strong>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sx-info-body)' }}>
              {isMl
                ? 'Sell-Ox ഒരിക്കലും ബാക്ക്ഗ്രൗണ്ട് ലൊക്കേഷൻ ആവശ്യപ്പെടില്ല. പരസ്യങ്ങളുടെ പൊതു ലൊക്കേഷൻ HMAC വഴി 250–600 മീറ്റർ മാറ്റി സുരക്ഷിതമാക്കുന്നു. റിയൽ എസ്റ്റേറ്റ് പ്ലോട്ടുകൾക്ക് വിൽപ്പനക്കാരൻ EXACT തിരഞ്ഞെടുക്കുമ്പോൾ മാത്രമേ അതിരുകൾ കാണിക്കൂ.'
                : 'Sell-Ox requests foreground location (whileInUse) only when browsing nearby map listings or placing an item—never background location. Every public pin is deterministically offset by 250–600 m via keyed HMAC; plot boundaries are published only if a seller explicitly chooses EXACT precision.'}
            </p>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-fp-great-deal-soft)',
              border: '1px solid var(--sx-info-green-border)',
            }}
          >
            <strong style={{ display: 'block', color: 'var(--sx-info-green)', marginBottom: '6px' }}>
              {isMl
                ? 'ഫോട്ടോ GPS / EXIF മെറ്റാഡാറ്റ നീക്കംചെയ്യൽ'
                : 'Unconditional Server-Side EXIF/GPS Stripping'}
            </strong>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sx-info-body)' }}>
              {isMl
                ? 'അപ്‌ലോഡ് ചെയ്യുന്ന എല്ലാ ചിത്രങ്ങളിലെയും വീഡിയോകളിലെയും GPS കോർഡിനേറ്റുകൾ, EXIF, XMP, ക്യാമറ സീരിയൽ വിവരങ്ങൾ എന്നിവ പബ്ലിക് CDN-ൽ എത്തുന്നതിന് മുമ്പ് സെർവർ നീക്കം ചെയ്യുന്നു.'
                : 'Before any uploaded listing photo or avatar reaches public CDN storage, our media processing pipeline re-encodes images and strips 100% of embedded GPS coordinates, EXIF, XMP, and device serial metadata.'}
            </p>
          </div>

          <div
            style={{
              padding: '16px',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border)',
            }}
          >
            <strong style={{ display: 'block', color: 'var(--sx-ink)', marginBottom: '6px' }}>
              {isMl
                ? 'SHA-256 ഹാഷ് ചെയ്ത MCP ടോക്കണുകൾ (sx_pat_*)'
                : 'SHA-256 Hashed MCP Personal Access Tokens'}
            </strong>
            <p style={{ margin: 0, fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
              {isMl
                ? 'AI അസിസ്റ്റന്റുകൾക്കായുള്ള sx_pat_* ടോക്കണുകൾ സൃഷ്ടിക്കുമ്പോൾ ഒരു തവണ മാത്രമേ കാണിക്കൂ; ഡാറ്റാബേസിൽ SHA-256 ഹാഷ് മാത്രമേ സൂക്ഷിക്കൂ.'
                : 'Personal Access Tokens (sx_pat_*) created under Connect Your AI are displayed once at issuance and persisted solely as one-way SHA-256 digests, with instant revocation and Human-in-the-Loop write confirmation.'}
            </p>
          </div>
        </div>
      </section>

      {/* 4. Retention, Data Principal Rights & Account Deletion */}
      <section
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2 style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 800 }}>
          {isMl
            ? '4. ഡാറ്റാ സംരക്ഷണ കാലാവധിയും അക്കൗണ്ട് ഡിലീഷൻ അവകാശങ്ങളും'
            : '4. Data Retention, DPDP Principal Rights & Account Deletion'}
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: '14.5px', color: 'var(--sx-ink-secondary)' }}>
          {isMl
            ? 'DPDP ആക്ട് 2023 പ്രകാരം നിങ്ങളുടെ ഡാറ്റ പകർപ്പ് ഡൗൺലോഡ് ചെയ്യാനും (POST /v1/me/export), തിരുത്താനും, അനുമതി പിൻവലിക്കാനും, അക്കൗണ്ട് പൂർണ്ണമായി ഇല്ലാതാക്കാനും നിങ്ങൾക്ക് അവകാശമുണ്ട്:'
            : 'As a Data Principal under the DPDP Act 2023, you have the right to export a machine-readable archive of your account data (POST /v1/me/export), update inaccurate profile details, withdraw optional consents, and request full account erasure at any time:'}
        </p>
        <ul
          style={{
            margin: '0 0 14px',
            paddingLeft: '20px',
            fontSize: '14px',
            color: 'var(--sx-info-body)',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          <li>
            <strong>{isMl ? 'ആപ്പിനുള്ളിൽ:' : 'In the Sell-Ox App:'}</strong>{' '}
            <code>Me -&gt; Settings -&gt; Delete Account</code> (<code>DELETE /v1/me</code>)
          </li>
          <li>
            <strong>{isMl ? 'വെബ് വഴി:' : 'On the Web (Google Play External Deletion URL):'}</strong>{' '}
            <Link
              href="/account/delete"
              style={{ color: 'var(--sx-brand-hover)', fontWeight: 700, textDecoration: 'underline' }}
            >
              https://onwaymarket.in/account/delete
            </Link>
          </li>
          <li>
            <strong>{isMl ? 'ഇല്ലാതാക്കൽ സമയപരിധി:' : 'Erasure SLAs:'}</strong>{' '}
            {isMl
              ? 'പ്രൊഫൈൽ വ്യക്തിഗത വിവരങ്ങളും സെഷനുകളും sx_pat_* ടോക്കണുകളും ഉടനടി നീക്കം ചെയ്യപ്പെടും; അപ്‌ലോഡ് ചെയ്ത ചിത്രങ്ങളും കാഷെയും <= 72 മണിക്കൂറിനുള്ളിൽ ഒബ്ജക്റ്റ് സ്റ്റോറേജിൽ നിന്ന് മായ്ക്കും.'
              : 'Profile PII, active sessions, refresh tokens, push tokens, and sx_pat_* credentials are scrubbed immediately upon confirmation; uploaded media objects and CDN/Redis caches are permanently purged within <= 72 hours. Anonymized moderation audit logs and statutory GST tax records (if applicable) are retained solely as mandated by Indian law.'}
          </li>
        </ul>
      </section>

      {/* 5. IT Rules 2021 Grievance Officer */}
      <section
        aria-labelledby="grievance-officer-heading"
        style={{
          backgroundColor: 'var(--sx-fp-slightly-high-soft)',
          border: '1px solid #F59E0B',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="grievance-officer-heading"
          style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 800, color: 'var(--sx-info-amber)' }}
        >
          {isMl
            ? '5. ഗ്രീവൻസ് ഓഫീസർ — ഇന്ത്യ (IT Rules 2021 & DPDP Act 2023)'
            : '5. Statutory Grievance Officer (IT Rules 2021 & DPDP Act 2023)'}
        </h2>
        <p style={{ margin: '0 0 12px', fontSize: '14px', color: 'var(--sx-info-amber)' }}>
          {isMl
            ? 'ഇൻഫർമേഷൻ ടെക്നോളജി (ഇന്റർമീഡിയറി ഗൈഡ്‌ലൈൻസ് ആൻഡ് ഡിജിറ്റൽ മീഡിയ എത്തിക്സ് കോഡ്) റൂൾസ്, 2021 പ്രകാരമുള്ള ഗ്രീവൻസ് ഓഫീസർ വിവരങ്ങൾ:'
            : 'In accordance with the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021 and the Digital Personal Data Protection Act, 2023, privacy complaints, content takedown requests, or data rights inquiries may be addressed to:'}
        </p>
        <div
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-gold-border)',
            borderRadius: '12px',
            padding: '16px',
            fontSize: '14px',
            color: 'var(--sx-ink)',
            display: 'grid',
            gap: '6px',
          }}
        >
          <div>
            <strong>{isMl ? 'പദവി:' : 'Designation:'}</strong> Grievance Officer — Sell-Ox India
          </div>
          <div>
            <strong>{isMl ? 'ഇമെയിൽ:' : 'Email:'}</strong>{' '}
            <a
              href="mailto:wavelet.in@gmail.com"
              style={{ color: 'var(--sx-brand-hover)', fontWeight: 700 }}
            >
              wavelet.in@gmail.com
            </a>{' '}
            ({isMl ? 'അല്ലെങ്കിൽ ആപ്പിലെ POST /v1/grievances' : 'or in-app Grievance Ticket via POST /v1/grievances'})
          </div>
          <div>
            <strong>{isMl ? 'തപാൽ വിലാസം:' : 'Postal Address:'}</strong> Sell-Ox Trust &amp; Legal Operations, Technopark Campus, Kazhakkoottam, Thiruvananthapuram, Kerala 695581, India
          </div>
          <div style={{ marginTop: '6px', paddingTop: '8px', borderTop: '1px solid var(--sx-border-subtle)' }}>
            <strong>{isMl ? 'പരിഹാര സമയപരിധി (SLAs):' : 'Statutory Response & Resolution SLAs:'}</strong>
            <ul style={{ margin: '6px 0 0', paddingLeft: '20px' }}>
              <li>
                <strong>&lt;= 24 hours:</strong>{' '}
                {isMl
                  ? 'പരാതി ലഭിച്ചതായി രജിസ്ട്രേഷൻ നമ്പർ സഹിതം സ്ഥിരീകരണം'
                  : 'Ticket acknowledgement with unique tracking reference'}
              </li>
              <li>
                <strong>&lt;= 15 days:</strong>{' '}
                {isMl
                  ? 'പരാതിയിന്മേൽ അന്തിമ തീർപ്പാക്കൽ'
                  : 'Final grievance resolution and written disposition'}
              </li>
              <li>
                <strong>&lt;= 24 hours:</strong>{' '}
                {isMl
                  ? 'NCII / CSAM / ഗുരുതര സുരക്ഷാ ലംഘനങ്ങൾ അടിയന്തരമായി നീക്കംചെയ്യൽ'
                  : 'Emergency takedown for non-consensual intimate imagery (NCII), CSAM, or severe safety threats'}
              </li>
            </ul>
          </div>
        </div>
      </section>
    </article>
  );
}
