'use client';

import Link from 'next/link';
import { useT } from '../../components/LocaleProvider';

interface FaqItem {
  readonly id: string;
  readonly questionKey: string;
  readonly answerKey: string;
  readonly params?: Readonly<Record<string, string>>;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  { id: 'map-privacy', questionKey: 'settingsFaq1Q', answerKey: 'settingsFaq1A' },
  { id: 'ai-photo-draft', questionKey: 'settingsFaq2Q', answerKey: 'settingsFaq2A' },
  { id: 'chat-offers-visits', questionKey: 'settingsFaq3Q', answerKey: 'settingsFaq3A' },
  { id: 'verification', questionKey: 'settingsFaq4Q', answerKey: 'settingsFaq4A' },
  { id: 'report-block', questionKey: 'settingsFaq5Q', answerKey: 'settingsFaq5A' },
  { id: 'referral-boosts', questionKey: 'settingsFaq6Q', answerKey: 'settingsFaq6A' },
  { id: 'delete-account', questionKey: 'settingsFaq7Q', answerKey: 'settingsFaq7A' },
  { id: 'language-switching', questionKey: 'settingsFaq8Q', answerKey: 'settingsFaq8A' },
  { id: 'broker-workspace', questionKey: 'settingsFaq9Q', answerKey: 'settingsFaq9A' },
  {
    id: 'grievance-officer',
    questionKey: 'settingsFaq10Q',
    answerKey: 'settingsFaq10A',
    params: { email: 'grievance@onwaymarket.in' },
  },
];

export default function HelpPage() {
  const t = useT();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Header */}
      <header
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ maxWidth: '680px' }}>
          <div style={{ fontSize: '13px', marginBottom: '6px' }}>
            <Link
              href="/"
              style={{ color: 'var(--sx-brand)', textDecoration: 'none', fontWeight: 700 }}
            >
              ← {t('actionBack')}
            </Link>
          </div>
          <h1
            style={{
              margin: 0,
              fontSize: '26px',
              fontWeight: 800,
              color: 'var(--sx-ink)',
              letterSpacing: '-0.02em',
            }}
          >
            {t('settingsHelpFaqTitle')}
          </h1>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: '14.5px',
              color: 'var(--sx-ink-secondary)',
            }}
          >
            {t('settingsHelpFaqSubtitle')}
          </p>
        </div>

        <Link
          href="/me/settings#support-about"
          style={{
            padding: '10px 16px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            fontSize: '13.5px',
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {t('settingsSendFeedbackTitle')} →
        </Link>
      </header>

      {/* FAQ Accordion */}
      <section
        aria-labelledby="faq-list-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <h2
          id="faq-list-heading"
          style={{
            margin: '0 0 4px',
            fontSize: '18px',
            fontWeight: 800,
            color: 'var(--sx-ink)',
          }}
        >
          {t('settingsHelpFaqTitle')}
        </h2>

        {FAQ_ITEMS.map((item, idx) => (
          <details
            key={item.id}
            id={item.id}
            open={idx === 0}
            style={{
              border: '1px solid var(--sx-border-subtle)',
              borderRadius: '12px',
              backgroundColor: 'var(--sx-surface-subtle)',
              padding: '14px 16px',
            }}
          >
            <summary
              style={{
                cursor: 'pointer',
                fontSize: '15px',
                fontWeight: 700,
                color: 'var(--sx-ink)',
                listStylePosition: 'outside',
              }}
            >
              {t(item.questionKey)}
            </summary>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '14px',
                lineHeight: 1.6,
                color: 'var(--sx-ink-secondary)',
              }}
            >
              {t(item.answerKey, item.params)}
            </p>
          </details>
        ))}
      </section>

      {/* Support & Grievance Footer */}
      <footer
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ maxWidth: '620px' }}>
          <h2
            style={{
              margin: 0,
              fontSize: '17px',
              fontWeight: 800,
              color: 'var(--sx-ink)',
            }}
          >
            {t('settingsHelpFooterPrompt')}
          </h2>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '13.5px',
              color: 'var(--sx-ink-secondary)',
            }}
          >
            <Link
              href="/me/settings"
              style={{ color: 'var(--sx-brand)', fontWeight: 700, textDecoration: 'underline' }}
            >
              {t('settingsSectionSupportAbout')}
            </Link>
            {' · '}
            {t('settingsHelpGrievanceLabel')}:{' '}
            <a
              href="mailto:grievance@onwaymarket.in"
              style={{ color: 'var(--sx-brand)', fontWeight: 700, textDecoration: 'underline' }}
            >
              grievance@onwaymarket.in
            </a>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', fontSize: '13px' }}>
          <Link
            href="/me/settings"
            style={{
              padding: '9px 14px',
              borderRadius: '9px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            {t('settingsHelpFooterButton')}
          </Link>
          <Link
            href="/legal/privacy"
            style={{
              padding: '9px 14px',
              borderRadius: '9px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Privacy Policy
          </Link>
          <Link
            href="/legal/terms"
            style={{
              padding: '9px 14px',
              borderRadius: '9px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-subtle)',
              color: 'var(--sx-ink)',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Terms of Service
          </Link>
        </div>
      </footer>
    </div>
  );
}
