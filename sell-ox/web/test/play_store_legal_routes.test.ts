import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { GET as getAssetLinks } from '../src/app/.well-known/assetlinks.json/route';
import AccountDeletePage from '../src/app/account/delete/page';
import PrivacyPolicyPage, {
  generateMetadata as generatePrivacyMetadata,
} from '../src/app/legal/privacy/page';
import ProhibitedItemsPage, {
  generateMetadata as generateProhibitedMetadata,
} from '../src/app/legal/prohibited-items/page';
import TermsOfUsePage, {
  generateMetadata as generateTermsMetadata,
} from '../src/app/legal/terms/page';

describe('@sellox/web — PS-04 Google Play Legal Pages, Account Deletion & Digital Asset Links', () => {
  const originalPackageName = process.env['ANDROID_APP_PACKAGE_NAME'];
  const originalFingerprints = process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'];

  afterEach(() => {
    if (originalPackageName === undefined) {
      delete process.env['ANDROID_APP_PACKAGE_NAME'];
    } else {
      process.env['ANDROID_APP_PACKAGE_NAME'] = originalPackageName;
    }

    if (originalFingerprints === undefined) {
      delete process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'];
    } else {
      process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'] = originalFingerprints;
    }
  });

  it('serves valid Digital Asset Links v1 JSON with default fallback and single SHA-256 fingerprint', async () => {
    delete process.env['ANDROID_APP_PACKAGE_NAME'];
    delete process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'];

    const defaultRes = await getAssetLinks();
    expect(defaultRes.status).toBe(200);
    expect(defaultRes.headers.get('Cache-Control')).toBe('public, max-age=3600');

    const defaultJson = await defaultRes.json();
    expect(Array.isArray(defaultJson)).toBe(true);
    expect(defaultJson).toHaveLength(1);
    expect(defaultJson[0]).toMatchObject({
      relation: ['delegate_permission/common.handle_all_urls'],
      target: {
        namespace: 'android_app',
        package_name: 'app.sellox.android',
      },
    });
    expect(defaultJson[0]?.target.sha256_cert_fingerprints).toHaveLength(1);

    const singleFp =
      '11:22:33:44:55:66:77:88:99:aa:bb:cc:dd:ee:ff:00:11:22:33:44:55:66:77:88:99:aa:bb:cc:dd:ee:ff:00';
    process.env['ANDROID_APP_PACKAGE_NAME'] = 'app.sellox.android';
    process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'] = singleFp;

    const singleRes = await getAssetLinks();
    const singleJson = await singleRes.json();
    expect(singleJson[0]?.target.package_name).toBe('app.sellox.android');
    expect(singleJson[0]?.target.sha256_cert_fingerprints).toEqual([
      singleFp.toUpperCase(),
    ]);
  });

  it('parses comma-separated multiple SHA-256 fingerprints (Play App Signing + upload key)', async () => {
    const fpPlay =
      'AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99:AA:BB:CC:DD:EE:FF:00:11:22:33:44:55:66:77:88:99';
    const fpUpload =
      '99:88:77:66:55:44:33:22:11:00:FF:EE:DD:CC:BB:AA:99:88:77:66:55:44:33:22:11:00:FF:EE:DD:CC:BB:AA';

    process.env['ANDROID_APP_PACKAGE_NAME'] = 'app.sellox.android.staging';
    process.env['ANDROID_APP_SHA256_CERT_FINGERPRINTS'] = ` ${fpPlay} , ${fpUpload} , ${fpPlay} `;

    const res = await getAssetLinks();
    expect(res.headers.get('Cache-Control')).toBe('public, max-age=3600');
    const json = await res.json();

    expect(json).toEqual([
      {
        relation: ['delegate_permission/common.handle_all_urls'],
        target: {
          namespace: 'android_app',
          package_name: 'app.sellox.android.staging',
          sha256_cert_fingerprints: [fpPlay, fpUpload],
        },
      },
    ]);
  });

  it('renders bilingual (/legal/privacy?lang=en & ?lang=ml) DPDP Act 2023 Privacy Policy & Grievance Officer SLAs', async () => {
    const metaEn = await generatePrivacyMetadata({
      searchParams: Promise.resolve({}),
    });
    expect(metaEn.alternates?.canonical).toBe('https://onwaymarket.in/legal/privacy');

    const metaMl = await generatePrivacyMetadata({
      searchParams: Promise.resolve({ lang: 'ml' }),
    });
    expect(String(metaMl.title)).toContain('സ്വകാര്യതാ നയം');

    const htmlEn = renderToStaticMarkup(
      await PrivacyPolicyPage({ searchParams: Promise.resolve({ lang: 'en' }) }),
    );
    expect(htmlEn).toContain('DPDP Act 2023');
    expect(htmlEn).toContain('app.sellox.android');
    expect(htmlEn).toContain('250–600 m');
    expect(htmlEn).toContain('whileInUse');
    expect(htmlEn).toContain('EXIF');
    expect(htmlEn).toContain('sx_pat_*');
    expect(htmlEn).toContain('Zero Advertising ID');
    expect(htmlEn).toContain('Grievance Officer — Sell-Ox India');
    expect(htmlEn).toContain('grievance@onwaymarket.in');
    expect(htmlEn).toContain('Technopark Campus, Kazhakkoottam, Thiruvananthapuram, Kerala 695581');
    expect(htmlEn).toContain('/account/delete');

    const htmlMl = renderToStaticMarkup(
      await PrivacyPolicyPage({ searchParams: Promise.resolve({ lang: 'ml' }) }),
    );
    expect(htmlMl).toContain('സ്വകാര്യതാ നയം');
    expect(htmlMl).toContain('grievance@onwaymarket.in');
  });

  it('renders bilingual (/legal/terms & /legal/prohibited-items) policies with 18+, HITL, Wildlife Act & NCII rules', async () => {
    const termsMeta = await generateTermsMetadata({
      searchParams: Promise.resolve({ lang: 'en' }),
    });
    expect(termsMeta.alternates?.canonical).toBe('https://onwaymarket.in/legal/terms');

    const termsEnHtml = renderToStaticMarkup(
      await TermsOfUsePage({ searchParams: Promise.resolve({ lang: 'en' }) }),
    );
    expect(termsEnHtml).toContain('18 years of age');
    expect(termsEnHtml).toContain('POST /v1/reports');
    expect(termsEnHtml).toContain('Human-in-the-Loop (HITL)');
    expect(termsEnHtml).toContain('Thiruvananthapuram, Kerala, India');

    const termsMlHtml = renderToStaticMarkup(
      await TermsOfUsePage({ searchParams: Promise.resolve({ lang: 'ml' }) }),
    );
    expect(termsMlHtml).toContain('ഉപയോഗ നിബന്ധനകൾ');
    expect(termsMlHtml).toContain('18 വയസ്സ്');

    const prohibitedMeta = await generateProhibitedMetadata({
      searchParams: Promise.resolve({ lang: 'en' }),
    });
    expect(prohibitedMeta.alternates?.canonical).toBe(
      'https://onwaymarket.in/legal/prohibited-items',
    );

    const prohibitedEnHtml = renderToStaticMarkup(
      await ProhibitedItemsPage({ searchParams: Promise.resolve({ lang: 'en' }) }),
    );
    expect(prohibitedEnHtml).toContain('Wildlife (Protection) Act, 1972');
    expect(prohibitedEnHtml).toContain('&lt; 8 weeks');
    expect(prohibitedEnHtml).toContain('IMEI');
    expect(prohibitedEnHtml).toContain('iCloud-locked');
    expect(prohibitedEnHtml).toContain('NCII');
    expect(prohibitedEnHtml).toContain('QR');

    const prohibitedMlHtml = renderToStaticMarkup(
      await ProhibitedItemsPage({ searchParams: Promise.resolve({ lang: 'ml' }) }),
    );
    expect(prohibitedMlHtml).toContain('വന്യജീവി സംരക്ഷണ നിയമം 1972');
  });

  it('renders Google Play External Web Account Deletion page (/account/delete) with deletion table & OTP + DELETE flow', () => {
    const html = renderToStaticMarkup(createElement(AccountDeletePage));
    expect(html).toContain('app.sellox.android');
    expect(html).toContain('Me -&gt; Settings -&gt; Delete Account');
    expect(html).toContain('Deleted Immediately');
    expect(html).toContain('Purged Within &lt;= 72 Hours');
    expect(html).toContain('Retained Solely for Legal, Tax &amp; Fraud Prevention');
    expect(html).toContain('DELETE /v1/me');
    expect(html).toContain('Send 6-Digit OTP');
  });
});
