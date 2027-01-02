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
      ? 'നിരോധിത ഉൽപ്പന്നങ്ങളും സുരക്ഷാ നയവും — Sell-Ox'
      : 'Prohibited Items & Community Safety Policy — Sell-Ox';
  const description =
    lang === 'ml'
      ? 'Sell-Ox-ൽ വിൽപ്പനയ്ക്ക് നിരോധിച്ചിട്ടുള്ള ഉൽപ്പന്നങ്ങളുടെയും വന്യജീവി സംരക്ഷണ / സ്കാം പ്രതിരോധ നിയമങ്ങളുടെയും പൂർണ്ണ പട്ടിക.'
      : 'Mandatory Prohibited Items & Community Safety Policy for Sell-Ox (app.sellox.android / onwaymarket.in) covering weapons, narcotics, Wildlife Protection Act 1972 species, prescription drugs, stolen/IMEI-tampered devices, NCII, hazardous chemicals, and QR scams.';

  return {
    title,
    description,
    alternates: {
      canonical: `${SELLOX_CANONICAL_ORIGIN}/legal/prohibited-items`,
      languages: {
        'en-IN': `${SELLOX_CANONICAL_ORIGIN}/legal/prohibited-items?lang=en`,
        'ml-IN': `${SELLOX_CANONICAL_ORIGIN}/legal/prohibited-items?lang=ml`,
        'x-default': `${SELLOX_CANONICAL_ORIGIN}/legal/prohibited-items`,
      },
    },
  };
}

interface ProhibitedCategory {
  readonly code: string;
  readonly title: string;
  readonly details: string;
}

const PROHIBITED_EN: readonly ProhibitedCategory[] = [
  {
    code: '01 · Weapons & Explosives',
    title: 'Weapons, Firearms, Ammunition & Explosives',
    details:
      'Firearms, replica/air guns exceeding statutory muzzle-energy limits, ammunition, gun parts, fireworks, crackers, explosives, switchblades, brass knuckles, tasers, and military/police ordnance restricted under the Arms Act, 1959 and Explosives Act, 1884.',
  },
  {
    code: '02 · Narcotics, Alcohol, Tobacco & Vapes',
    title: 'Narcotics, Psychotropic Substances, Alcohol, Tobacco & Vapes',
    details:
      'Illicit drugs and controlled substances (NDPS Act, 1985), drug paraphernalia, alcoholic beverages/liquor, cigarettes, gutkha, hookahs, tobacco products, and all electronic cigarettes/vapes/ENDS banned under the Prohibition of Electronic Cigarettes Act, 2019.',
  },
  {
    code: '03 · Protected Wildlife & Underage Pets',
    title: 'Indian Wildlife Protection Act 1972 (Schedules I–IV) & Underage (< 8 Weeks) Pets',
    details:
      'Any wild animal, bird, reptile, marine species, protected plant, ivory, skin, horn, shell, or derivative listed under Schedules I–IV of the Indian Wildlife (Protection) Act, 1972; unpermitted exotic wildlife; animal fighting; unlicensed commercial breeding mills; and puppies or kittens younger than 8 weeks (< 8 weeks old) separated prematurely from their mother.',
  },
  {
    code: '04 · Prescription Drugs & Medical Devices',
    title: 'Prescription Pharmaceuticals, Human Tissue & Restricted Medical Devices',
    details:
      'Schedule H, H1, and X prescription drugs, antibiotics, steroids, unapproved medical claims, human blood, organs, body fluids, surrogacy advertisements, and regulated clinical/diagnostic medical devices restricted under the Drugs and Cosmetics Act, 1940.',
  },
  {
    code: '05 · Stolen, IMEI-Tampered, iCloud-Locked & Counterfeit Goods',
    title: 'Stolen Property, IMEI-Tampered / iCloud-Locked Devices & Counterfeits',
    details:
      'Stolen goods, vehicles without valid RC/ownership transfer eligibility or with tampered odometers, phones/laptops with altered, cloned, or missing IMEI/serial numbers, Activation-Locked / iCloud-locked / FRP-locked devices without verifiable proof of purchase, pirated software/media, and counterfeit, replica, or knockoff branded merchandise.',
  },
  {
    code: '06 · Adult Content, Exploitation & NCII',
    title: 'Adult Sexual Content, Escort Services & Non-Consensual Intimate Imagery (NCII / CSAM)',
    details:
      'Zero tolerance for pornography, sexually explicit material, escort/prostitution services, non-consensual intimate imagery (NCII), or child sexual abuse material (CSAM). Violations trigger immediate takedown (<= 24 hours), permanent account ban, and mandatory reporting to law enforcement.',
  },
  {
    code: '07 · Hazardous & Restricted Chemicals',
    title: 'Hazardous Chemicals, Toxic Substances & Unsafe Cylinders',
    details:
      'Concentrated corrosive acids (regulated poison sale rules), banned agricultural pesticides, radioactive materials, subsidized domestic LPG cylinders, recalled/swollen lithium batteries, and hazardous industrial waste.',
  },
  {
    code: '08 · Advance-Fee, QR-Code & Identity Scams',
    title: 'Advance-Fee Frauds, UPI QR-Code Traps & Government ID Trading',
    details:
      'Deceptive "scan this UPI QR code or enter your PIN to receive money" scams, fake courier/customs/transfer advance-fee demands, forged payment screenshots, job-fee or MLM/ponzi schemes, SIM cards, Aadhaar/PAN/voter IDs, bank accounts, and external phishing links.',
  },
];

const PROHIBITED_ML: readonly ProhibitedCategory[] = [
  {
    code: '01 · ആയുധങ്ങളും സ്ഫോടകവസ്തുക്കളും',
    title: 'തോക്കുകൾ, വെടിക്കോപ്പുകൾ, സ്ഫോടകവസ്തുക്കൾ',
    details:
      'തോക്കുകൾ, വെടിയുണ്ടകൾ, പടക്കങ്ങൾ, സ്ഫോടകവസ്തുക്കൾ, മാരകായുധങ്ങൾ, ടേസറുകൾ, പോലീസ്/സൈനിക ഉപകരണങ്ങൾ (Arms Act 1959 & Explosives Act 1884 പ്രകാരം നിരോധിച്ചവ).',
  },
  {
    code: '02 · ലഹരിവസ്തുക്കൾ, മദ്യം, പുകയില & വെയ്പ്പുകൾ',
    title: 'മയക്കുമരുന്ന്, മദ്യം, പുകയില ഉൽപ്പന്നങ്ങൾ, ഇ-സിഗരറ്റുകൾ (Vapes)',
    details:
      'NDPS Act 1985 പ്രകാരം നിരോധിച്ച ലഹരിവസ്തുക്കൾ, മദ്യം, സിഗരറ്റ്, പുകയില ഉൽപ്പന്നങ്ങൾ, ഇന്ത്യയിൽ നിരോധിച്ചിട്ടുള്ള ഇ-സിഗരറ്റുകൾ / വെയ്പ്പുകൾ (PECA 2019).',
  },
  {
    code: '03 · സംരക്ഷിത വന്യജീവികളും 8 ആഴ്ചയിൽ താഴെയുള്ള വളർത്തുമൃഗങ്ങളും',
    title: 'ഇന്ത്യൻ വന്യജീവി സംരക്ഷണ നിയമം 1972 (Schedule I–IV) & < 8 ആഴ്ച പ്രായമുള്ള കുഞ്ഞുങ്ങൾ',
    details:
      '1972-ലെ ഇന്ത്യൻ വന്യജീവി സംരക്ഷണ നിയമത്തിലെ ഷെഡ്യൂൾ I മുതൽ IV വരെയുള്ള മൃഗങ്ങൾ, പക്ഷികൾ, ഉരഗങ്ങൾ, സസ്യങ്ങൾ, ആനക്കൊമ്പ്/തോൽ എന്നിവയും, 8 ആഴ്ചയിൽ താഴെ (< 8 weeks) പ്രായമുള്ള നായ്ക്കുട്ടികളും പൂച്ചക്കുട്ടികളും, അനധികൃത ബ്രീഡിംഗും കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    code: '04 · കുറിപ്പടി മരുന്നുകളും മെഡിക്കൽ ഉപകരണങ്ങളും',
    title: 'ഡോക്ടറുടെ കുറിപ്പടി ആവശ്യമുള്ള മരുന്നുകളും ശരീരാവയവങ്ങളും',
    details:
      'Schedule H / H1 / X മരുന്നുകൾ, സ്റ്റിറോയിഡുകൾ, രക്തം, മനുഷ്യ അവയവങ്ങൾ, അനുമതിയില്ലാത്ത ചികിത്സാ ഉപകരണങ്ങൾ (Drugs and Cosmetics Act 1940).',
  },
  {
    code: '05 · മോഷ്ടിച്ചവ, IMEI മാറ്റിയവ, iCloud-ലോക്ക് ചെയ്തവ & വ്യാജ ഉൽപ്പന്നങ്ങൾ',
    title: 'മോഷ്ടിച്ച സാധനങ്ങൾ, IMEI തിരുത്തിയ / iCloud-ലോക്ക് ഫോണുകൾ, വ്യാജ ബ്രാൻഡുകൾ',
    details:
      'മോഷ്ടിച്ച വസ്തുക്കൾ, IMEI നമ്പർ തിരുത്തിയതോ ക്ലോൺ ചെയ്തതോ ആയ ഫോണുകൾ, ഉടമസ്ഥാവകാശ രേഖയില്ലാതെ iCloud / Activation Lock / Google FRP ലോക്കുള്ള ഉപകരണങ്ങൾ, ഓഡോമീറ്റർ തിരുത്തിയ വാഹനങ്ങൾ, വ്യാജ (counterfeit/first-copy) ബ്രാൻഡഡ് ഉൽപ്പന്നങ്ങൾ.',
  },
  {
    code: '06 · അശ്ലീല ഉള്ളടക്കവും NCII / CSAM ലംഘനങ്ങളും',
    title: 'അശ്ലീല ഉള്ളടക്കം, ലൈംഗിക സേവനങ്ങൾ & NCII / CSAM',
    details:
      'അശ്ലീല ചിത്രങ്ങൾ/വീഡിയോകൾ, എസ്കോർട്ട് സേവനങ്ങൾ, അനുമതിയില്ലാതെയുള്ള സ്വകാര്യ ചിത്രങ്ങൾ (NCII), കുട്ടികൾക്കെതിരായ ലൈംഗിക അതിക്രമ ഉള്ളടക്കം (CSAM) എന്നിവയ്ക്ക് പൂജ്യം വിട്ടുവീഴ്ച — <= 24 മണിക്കൂറിനുള്ളിൽ നീക്കം ചെയ്യുകയും അക്കൗണ്ട് സ്ഥിരമായി വിലക്കി നിയമനടപടി സ്വീകരിക്കുകയും ചെയ്യും.',
  },
  {
    code: '07 · അപകടകരമായ രാസവസ്തുക്കൾ',
    title: 'വിഷാംശമുള്ള രാസവസ്തുക്കളും സുരക്ഷിതമല്ലാത്ത സിലിണ്ടറുകളും',
    details:
      'ആസിഡുകൾ, നിരോധിത കീടനാശിനികൾ, റേഡിയോ ആക്ടീവ് വസ്തുക്കൾ, ഗാർഹിക സബ്സിഡി LPG സിലിണ്ടറുകൾ, കേടായ ലിഥിയം ബാറ്ററികൾ.',
  },
  {
    code: '08 · അഡ്വാൻസ് ഫീസ് & UPI QR കോഡ് തട്ടിപ്പുകൾ',
    title: 'UPI QR കോഡ് / അഡ്വാൻസ് പണത്തട്ടിപ്പുകളും തിരിച്ചറിയൽ രേഖ വിൽപ്പനയും',
    details:
      '"പണം ലഭിക്കാൻ QR കോഡ് സ്കാൻ ചെയ്ത് UPI PIN അടിക്കുക" എന്ന തട്ടിപ്പുകൾ, കൊറിയർ/ആർമി ട്രാൻസ്ഫർ അഡ്വാൻസ് തട്ടിപ്പുകൾ, വ്യാജ പേയ്മെന്റ് സ്ക്രീൻഷോട്ടുകൾ, ആധാർ/പാൻ/ബാങ്ക് അക്കൗണ്ട്/സിം കാർഡ് വിൽപ്പന, ഫിഷിംഗ് ലിങ്കുകൾ.',
  },
];

export default async function ProhibitedItemsPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const lang = resolveLegalLang(sp['lang']);
  const isMl = lang === 'ml';
  const categories = isMl ? PROHIBITED_ML : PROHIBITED_EN;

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
      <MobileBarTitle title={isMl ? 'നിരോധിത ഉൽപ്പന്നങ്ങൾ' : 'Prohibited Items'} />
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
            style={{ color: 'var(--sx-ink-secondary)', fontWeight: 600, textDecoration: 'none' }}
          >
            {isMl ? 'ഉപയോഗ നിബന്ധനകൾ' : 'Terms of Use'}
          </Link>
          <Link
            href={`/legal/prohibited-items?lang=${lang}`}
            aria-current="page"
            style={{ color: 'var(--sx-brand-hover)', fontWeight: 800, textDecoration: 'underline' }}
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
            href="/legal/prohibited-items?lang=en"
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
            href="/legal/prohibited-items?lang=ml"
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
          backgroundColor: '#7F1D1D',
          color: '#FEF2F2',
          borderRadius: '16px',
          padding: '28px',
          border: '1px solid #991B1B',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: '#991B1B',
            color: '#FECACA',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '10px',
          }}
        >
          Google Play UGC Policy · Indian Statutory Compliance · Scam Shield
        </div>
        <h1 style={{ margin: '0 0 10px', fontSize: '28px', fontWeight: 800 }}>
          {isMl
            ? 'നിരോധിത ഉൽപ്പന്നങ്ങളും കമ്മ്യൂണിറ്റി സുരക്ഷാ നയവും'
            : 'Prohibited Items & Community Safety Policy'}
        </h1>
        <p style={{ margin: 0, fontSize: '14.5px', color: '#FECACA' }}>
          {isMl
            ? 'Sell-Ox (app.sellox.android / onwaymarket.in) സുരക്ഷിതമായി നിലനിർത്തുന്നതിന് താഴെ പറയുന്ന ഉൽപ്പന്നങ്ങളും സേവനങ്ങളും ലിസ്റ്റ് ചെയ്യുന്നതോ ചാറ്റ് വഴി ആവശ്യപ്പെടുന്നതോ കർശനമായി നിരോധിച്ചിരിക്കുന്നു.'
            : 'To keep neighbours across India safe, listing, soliciting, or trading any item or scheme below on Sell-Ox (app.sellox.android / onwaymarket.in) is strictly prohibited.'}
        </p>
      </header>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))',
          gap: '16px',
        }}
      >
        {categories.map((cat) => (
          <section
            key={cat.code}
            style={{
              backgroundColor: 'var(--sx-surface)',
              border: '1px solid var(--sx-border)',
              borderRadius: '16px',
              padding: '22px',
            }}
          >
            <div
              style={{
                fontSize: '12px',
                fontWeight: 800,
                color: 'var(--sx-info-red)',
                textTransform: 'uppercase',
                letterSpacing: '0.03em',
                marginBottom: '6px',
              }}
            >
              {cat.code}
            </div>
            <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              {cat.title}
            </h2>
            <p style={{ margin: 0, fontSize: '14px', color: 'var(--sx-ink-secondary)' }}>
              {cat.details}
            </p>
          </section>
        ))}
      </div>

      {/* Reporting & Enforcement */}
      <section
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2 style={{ margin: '0 0 10px', fontSize: '20px', fontWeight: 800 }}>
          {isMl
            ? 'ലംഘനങ്ങൾ എങ്ങനെ റിപ്പോർട്ട് ചെയ്യാം?'
            : 'How to Report a Prohibited Listing or Safety Threat'}
        </h2>
        <p style={{ margin: 0, fontSize: '14.5px', color: 'var(--sx-ink-secondary)' }}>
          {isMl
            ? 'ഏതൊരു പരസ്യത്തിലെയും അല്ലെങ്കിൽ ചാറ്റിലെയും "Report" ബട്ടൺ (POST /v1/reports) ഉപയോഗിച്ച് ഉടനടി റിപ്പോർട്ട് ചെയ്യുക, അല്ലെങ്കിൽ wavelet.in@gmail.com എന്ന വിലാസത്തിൽ ഗ്രീവൻസ് ഓഫീസറെ അറിയിക്കുക. NCII / CSAM / ഗുരുതര സുരക്ഷാ പരാതികളിൽ <= 24 മണിക്കൂറിനുള്ളിൽ നടപടി സ്വീകരിക്കും.'
            : 'Tap "Report" on any listing, profile, or chat thread (POST /v1/reports) to route the item immediately to our MODERATOR triage queue, block the user (POST /v1/me/blocks), or email our Grievance Officer at wavelet.in@gmail.com. Severe violations and NCII/CSAM reports are removed within <= 24 hours.'}
        </p>
      </section>
    </article>
  );
}
