import type { Metadata } from 'next';
import Link from 'next/link';
import { MobileBarTitle } from '../../../components/MobileBarSlot';
import { SELLOX_CANONICAL_ORIGIN } from '../../../lib/seoMetadata';

type LegalLang = 'en' | 'ml';

function resolveLegalLang(raw: string | string[] | undefined): LegalLang {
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
      ? 'ഉപയോഗ നിബന്ധനകൾ (Terms of Use) — Sell-Ox'
      : 'Terms of Use — Sell-Ox Hyperlocal Marketplace';
  const description =
    lang === 'ml'
      ? 'Sell-Ox (app.sellox.android / onwaymarket.in) ഉപയോഗ നിബന്ധനകൾ: 18+ യോഗ്യത, P2P ക്ലാസിഫൈഡ്സ് നിയമങ്ങൾ, UGC മോഡറേഷൻ, MCP AI HITL ഉത്തരവാദിത്തം, തിരുവനന്തപുരം അധികാരപരിധി.'
      : 'Terms of Use for Sell-Ox (app.sellox.android / onwaymarket.in): 18+ eligibility, peer-to-peer classifieds intermediary terms, UGC moderation, MCP AI HITL rules, and Thiruvananthapuram jurisdiction.';

  return {
    title,
    description,
    alternates: {
      canonical: `${SELLOX_CANONICAL_ORIGIN}/legal/terms`,
      languages: {
        'en-IN': `${SELLOX_CANONICAL_ORIGIN}/legal/terms?lang=en`,
        'ml-IN': `${SELLOX_CANONICAL_ORIGIN}/legal/terms?lang=ml`,
        'x-default': `${SELLOX_CANONICAL_ORIGIN}/legal/terms`,
      },
    },
  };
}

interface TermsSection {
  readonly id: string;
  readonly heading: string;
  readonly body: readonly string[];
}

const SECTIONS_EN: readonly TermsSection[] = [
  {
    id: 'eligibility',
    heading: '1. Eligibility (18+ Contract Capacity)',
    body: [
      'You must be at least 18 years of age and competent to contract under the Indian Contract Act, 1872 to register a Sell-Ox account, publish listings, make purchase offers, or enter binding peer-to-peer sale/purchase agreements.',
      'You agree to maintain accurate verification credentials (6-digit OTP verified mobile number or verified email) and not share your account or recreate accounts to evade moderation suspensions.',
    ],
  },
  {
    id: 'intermediary',
    heading: '2. Peer-to-Peer Classifieds Intermediary Nature',
    body: [
      'Sell-Ox (onwaymarket.in / app.sellox.android) operates solely as an online hyperlocal classifieds discovery venue and intermediary within the meaning of Section 79 of the Information Technology Act, 2000 (India).',
      'Unless explicitly stated in a separate partner service order, Sell-Ox does not own, warehouse, take title to, price, or ship listed items, and is not a party to negotiations or offline sale agreements between buyers and sellers. Users must inspect goods in person at safe, well-lit public locations before transferring funds.',
    ],
  },
  {
    id: 'ugc-moderation',
    heading: '3. User-Generated Content (UGC), Moderation & Reporting',
    body: [
      'By posting listings, photos, descriptions, or chat messages, you represent that you own or have lawful authority to sell the item, that all descriptions are truthful, and that the item complies with the Sell-Ox Prohibited Items Policy (/legal/prohibited-items).',
      'Sell-Ox enforces automated Scam Shield screening, PENDING_REVIEW safety holds, and human MODERATOR triage. Any user may report abusive, fraudulent, or illegal listings or users via POST /v1/reports (in-app "Report" action) and block unwanted contacts via POST /v1/me/blocks. Sell-Ox reserves the right to unpublish violating content and suspend or terminate repeat offenders without refund.',
    ],
  },
  {
    id: 'mcp-hitl',
    heading: '4. MCP & AI Assistant Human-in-the-Loop (HITL) Responsibility',
    body: [
      'Sell-Ox allows users to connect personal AI assistants using Model Context Protocol (MCP) via SHA-256 hashed Personal Access Tokens (sx_pat_*) or OAuth 2.1.',
      'All state-mutating AI actions—including creating, editing, pausing, or deleting listings, sending offers, or initiating chat replies—require explicit Human-in-the-Loop (HITL) confirmation by you. You remain fully accountable for every action executed under your sx_pat_* credentials, must never expose raw tokens publicly, and must comply with published API/MCP rate limits (no automated scraping or bulk unsolicited messaging).',
    ],
  },
  {
    id: 'fees-boosts',
    heading: '5. Listing Quotas, Paid Boosts & Partner Services',
    body: [
      'Standard consumer browsing and baseline neighbourhood listing quotas are provided free of charge during Phase 1. Optional paid visibility boosts (/v1/boosts/*) and optional third-party partner services (such as 140-point vehicle inspections, property legal document checks, or movers) display upfront INR pricing inclusive/exclusive of applicable GST prior to checkout.',
      'Boost fees purchase temporary promotional placement only, do not exempt listings from community moderation rules, and are non-refundable if a listing is removed for violating the Prohibited Items Policy. Protected reservation holds remain disabled unless explicitly activated under compliant RBI Payment Aggregator / nodal terms.',
    ],
  },
  {
    id: 'termination-law',
    heading: '6. Account Deletion, Governing Law & Exclusive Jurisdiction',
    body: [
      'You may terminate your agreement and delete your Sell-Ox account at any time via Me -> Settings -> Delete Account in the mobile app or on the web at https://onwaymarket.in/account/delete.',
      'These Terms of Use are governed by and construed in accordance with the laws of the Republic of India. Subject to applicable statutory consumer protections, the courts at Thiruvananthapuram, Kerala, India shall have exclusive jurisdiction over all disputes arising out of or relating to Sell-Ox.',
    ],
  },
];

const SECTIONS_ML: readonly TermsSection[] = [
  {
    id: 'eligibility',
    heading: '1. പ്രായപരിധിയും യോഗ്യതയും (18+ വയസ്സ്)',
    body: [
      'Sell-Ox അക്കൗണ്ട് തുടങ്ങാനും പരസ്യങ്ങൾ നൽകാനും വാങ്ങൽ-വിൽപ്പന കരാറുകളിൽ ഏർപ്പെടാനും ഇന്ത്യൻ കോൺട്രാക്ട് ആക്ട്, 1872 പ്രകാരം നിങ്ങൾക്ക് കുറഞ്ഞത് 18 വയസ്സ് പൂർത്തിയായിരിക്കണം.',
      'നിങ്ങളുടെ OTP സ്ഥിരീകരിച്ച ഫോൺ നമ്പറും അക്കൗണ്ട് വിവരങ്ങളും സുരക്ഷിതമായി സൂക്ഷിക്കേണ്ടതും മോഡറേഷൻ വിലക്കുകൾ മറികടക്കാൻ വ്യാജ അക്കൗണ്ടുകൾ ഉണ്ടാക്കാതിരിക്കേണ്ടതും നിങ്ങളുടെ ഉത്തരവാദിത്തമാണ്.',
    ],
  },
  {
    id: 'intermediary',
    heading: '2. പിയർ-ടു-പിയർ (P2P) ക്ലാസിഫൈഡ്സ് പ്ലാറ്റ്‌ഫോം സ്വഭാവം',
    body: [
      'ഇൻഫർമേഷൻ ടെക്നോളജി ആക്ട്, 2000 സെക്ഷൻ 79 പ്രകാരം വാങ്ങുന്നവരെയും വിൽക്കുന്നവരെയും തമ്മിൽ ബന്ധിപ്പിക്കുന്ന ഒരു ഓൺലൈൻ ഹൈപ്പർലോക്കൽ ക്ലാസിഫൈഡ്സ് ഇന്റർമീഡിയറിയായി മാത്രമാണ് Sell-Ox (onwaymarket.in / app.sellox.android) പ്രവർത്തിക്കുന്നത്.',
      'ലിസ്റ്റ് ചെയ്തിട്ടുള്ള സാധനങ്ങളുടെ ഉടമസ്ഥാവകാശമോ നേരിട്ടുള്ള വിൽപ്പനയോ Sell-Ox ഏറ്റെടുക്കുന്നില്ല. പണം കൈമാറുന്നതിന് മുമ്പ് സുരക്ഷിതമായ പൊതുസ്ഥലത്ത് വെച്ച് സാധനങ്ങൾ നേരിട്ട് പരിശോധിച്ച് ഉറപ്പുവരുത്തുക.',
    ],
  },
  {
    id: 'ugc-moderation',
    heading: '3. ഉപയോക്തൃ ഉള്ളടക്കം (UGC), മോഡറേഷൻ & റിപ്പോർട്ടിംഗ്',
    body: [
      'നിങ്ങൾ പോസ്റ്റ് ചെയ്യുന്ന പരസ്യങ്ങളും ചിത്രങ്ങളും സത്യസന്ധമാണെന്നും Sell-Ox നിരോധിത ഉൽപ്പന്ന നയത്തിന് (/legal/prohibited-items) വിധേയമാണെന്നും നിങ്ങൾ ഉറപ്പുനൽകുന്നു.',
      'നിയമവിരുദ്ധമോ വ്യാജമോ ആയ പരസ്യങ്ങളോ ഉപയോക്താക്കളെയോ ആപ്പിലെ Report ബട്ടൺ (POST /v1/reports) വഴി റിപ്പോർട്ട് ചെയ്യാനും POST /v1/me/blocks വഴി ബ്ലോക്ക് ചെയ്യാനും സാധിക്കും. നിയമലംഘനം നടത്തുന്ന പരസ്യങ്ങൾ നീക്കം ചെയ്യാനും അക്കൗണ്ടുകൾ സസ്പെൻഡ് ചെയ്യാനും Sell-Ox-ന് അധികാരമുണ്ട്.',
    ],
  },
  {
    id: 'mcp-hitl',
    heading: '4. MCP / AI അസിസ്റ്റന്റ് Human-in-the-Loop (HITL) ഉത്തരവാദിത്തം',
    body: [
      'sx_pat_* പേഴ്സണൽ ആക്സസ് ടോക്കണുകൾ ഉപയോഗിച്ച് AI അസിസ്റ്റന്റുകളെ Sell-Ox അക്കൗണ്ടുമായി ബന്ധിപ്പിക്കുമ്പോൾ, പരസ്യം പ്രസിദ്ധീകരിക്കൽ, ഓഫർ അയക്കൽ, വില മാറ്റൽ, ഡിലീറ്റ് ചെയ്യൽ തുടങ്ങിയ എല്ലാ മാറ്റങ്ങൾക്കും നിങ്ങളുടെ നേരിട്ടുള്ള Human-in-the-Loop (HITL) അനുമതി നിർബന്ധമാണ്.',
      'നിങ്ങളുടെ അക്കൗണ്ടിലൂടെ AI നടത്തുന്ന എല്ലാ പ്രവർത്തനങ്ങൾക്കും നിങ്ങൾ ഉത്തരവാദിയാണ്. ഓട്ടോമേറ്റഡ് ഡാറ്റാ സ്ക്രാപ്പിംഗും സ്പാം സന്ദേശങ്ങളും കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
    ],
  },
  {
    id: 'fees-boosts',
    heading: '5. ഫീസുകളും പെയ്ഡ് ബൂസ്റ്റുകളും പാർട്ണർ സേവനങ്ങളും',
    body: [
      'സാധാരണ തിരച്ചിലിനും അടിസ്ഥാന പരസ്യ പരിധിക്കും Phase 1-ൽ ഫീസ് ഈടാക്കുന്നില്ല. ഐച്ഛികമായ പെയ്ഡ് ബൂസ്റ്റുകൾക്കും (/v1/boosts/*) വാഹന പരിശോധന / പ്രോപ്പർട്ടി ലീഗൽ ചെക്ക് പോലുള്ള പാർട്ണർ സേവനങ്ങൾക്കും നികുതി (GST) ഉൾപ്പെടെയുള്ള നിരക്കുകൾ മുൻകൂട്ടി കാണിക്കുന്നതാണ്.',
      'നിരോധിത ഉൽപ്പന്നങ്ങൾ പോസ്റ്റ് ചെയ്തതിനാൽ നീക്കം ചെയ്യപ്പെടുന്ന പരസ്യങ്ങളുടെ ബൂസ്റ്റ് ഫീസ് തിരികെ ലഭിക്കുന്നതല്ല.',
    ],
  },
  {
    id: 'termination-law',
    heading: '6. അക്കൗണ്ട് അവസാനിപ്പിക്കലും നിയമ അധികാരപരിധിയും',
    body: [
      'നിങ്ങൾക്ക് എപ്പോൾ വേണമെങ്കിലും ആപ്പിലെ Me -> Settings -> Delete Account വഴിയോ https://onwaymarket.in/account/delete എന്ന വെബ് പേജ് വഴിയോ അക്കൗണ്ട് ഇല്ലാതാക്കാം.',
      'ഈ നിബന്ധനകൾ ഇന്ത്യൻ നിയമങ്ങൾക്ക് വിധേയമാണ്. ഇതുമായി ബന്ധപ്പെട്ട എല്ലാ നിയമ തർക്കങ്ങളും കേരളത്തിലെ തിരുവനന്തപുരം (Thiruvananthapuram, Kerala, India) കോടതികളുടെ തനതായ അധികാരപരിധിയിൽ മാത്രമായിരിക്കും.',
    ],
  },
];

export default async function TermsOfUsePage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lang = resolveLegalLang(sp['lang']);
  const isMl = lang === 'ml';
  const sections = isMl ? SECTIONS_ML : SECTIONS_EN;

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
      <MobileBarTitle title={isMl ? 'ഉപയോഗ നിബന്ധനകൾ' : 'Terms of Use'} />
      {/* Top Nav & Language Toggle */}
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
            style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
          >
            {isMl ? 'സ്വകാര്യതാ നയം' : 'Privacy Policy'}
          </Link>
          <Link
            href={`/legal/terms?lang=${lang}`}
            aria-current="page"
            style={{ color: 'var(--sx-brand-hover)', fontWeight: 800, textDecoration: 'underline' }}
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
            href="/legal/terms?lang=en"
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
            href="/legal/terms?lang=ml"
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
          Sell-Ox Marketplace Agreement · IT Act 2000 &amp; Indian Contract Act 1872
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: '28px', fontWeight: 800 }}>
          {isMl ? 'Sell-Ox ഉപയോഗ നിബന്ധനകൾ (Terms of Use)' : 'Sell-Ox Terms of Use'}
        </h1>
        <p style={{ margin: 0, fontSize: '14.5px', color: '#CBD5E1' }}>
          {isMl
            ? 'Sell-Ox ആപ്പ് (app.sellox.android), വെബ്സൈറ്റ് (https://onwaymarket.in), MCP AI കണക്ടറുകൾ എന്നിവയുടെ ഉപയോഗത്തിന് ബാധകം. പ്രാബല്യത്തീയതി: 23 ഡിസംബർ 2026.'
            : 'Governing access to Sell-Ox Android (app.sellox.android), iOS, Web (https://onwaymarket.in), Public APIs, and MCP AI Connectors. Effective Date: 23 December 2026.'}
        </p>
      </header>

      {sections.map((sec) => (
        <section
          key={sec.id}
          id={sec.id}
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2 style={{ margin: '0 0 12px', fontSize: '20px', fontWeight: 800 }}>
            {sec.heading}
          </h2>
          {sec.body.map((paragraph, idx) => (
            <p
              key={idx}
              style={{
                margin: idx === sec.body.length - 1 ? 0 : '0 0 12px',
                fontSize: '14.5px',
                color: 'var(--sx-ink-secondary)',
              }}
            >
              {paragraph}
            </p>
          ))}
        </section>
      ))}

      <section
        style={{
          backgroundColor: 'var(--sx-surface-subtle)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '20px 24px',
          fontSize: '13.5px',
          color: 'var(--sx-ink-secondary)',
        }}
      >
        <strong>
          {isMl ? 'ഗ്രീവൻസ് & നിയമ ബന്ധപ്പെടൽ:' : 'Grievance & Legal Notices:'}
        </strong>{' '}
        Grievance Officer — Sell-Ox India ·{' '}
        <a href="mailto:wavelet.in@gmail.com" style={{ color: 'var(--sx-brand-hover)', fontWeight: 700 }}>
          wavelet.in@gmail.com
        </a>{' '}
        · Sell-Ox Trust &amp; Legal Operations, Technopark Campus, Kazhakkoottam,
        Thiruvananthapuram, Kerala 695581.
      </section>
    </article>
  );
}
