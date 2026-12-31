import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Help & FAQ — Sell-Ox',
  description:
    'Frequently asked questions about Sell-Ox map privacy, AI photo drafts, offers, SafeMeetSpot visits, verification, referral boosts, account deletion, and grievance support.',
};

interface FaqItem {
  readonly id: string;
  readonly question: string;
  readonly answer: string;
}

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    id: 'map-privacy',
    question: 'How do map pins and the 3 km privacy offset work?',
    answer:
      'Every public listing defaults to an approximate neighbourhood location rather than your exact doorstep. Pins are fuzzed within a privacy radius (typically 250–600 m in dense areas and up to a 3 km offset depending on locality density and your privacy setting) so buyers can browse nearby deals on the map without exposing your home address or phone number.',
  },
  {
    id: 'ai-photo-draft',
    question: 'How do I post an ad using AI photo draft?',
    answer:
      'Go to Post Ad and upload one or more clear photos of your item. Sell-Ox automatically analyses the photos to draft a suggested title, category, key attributes, and price range. You can review and edit every field before choosing your location precision and publishing.',
  },
  {
    id: 'chat-offers-visits',
    question: 'How do chat, offers, and SafeMeetSpot visits work?',
    answer:
      'Once you find an item you like, start an in-app chat with the seller without sharing your personal phone number. You can send structured offers and counter-offers directly in the conversation, and once agreed, schedule an in-person inspection at a suggested public SafeMeetSpot.',
  },
  {
    id: 'verification',
    question: 'How do Phone, DigiLocker, and Dealer verification work?',
    answer:
      'Sell-Ox offers layered trust badges: Phone verification confirms an active mobile number via OTP, Govt ID verification uses DigiLocker with your explicit consent, and Dealer verification checks business details such as GSTIN or RERA registration. Verified badges appear on your profile and listings to help build buyer confidence.',
  },
  {
    id: 'report-block',
    question: 'How do I report or block inappropriate ads and users?',
    answer:
      'Open any listing or user profile and choose Report to flag scams, prohibited items, misleading prices, offensive content, or already-sold ads. Reports are queued for moderation review and severe items may be quarantined automatically. You can also block a user so they can no longer message you or send offers, and manage blocked accounts anytime in Settings.',
  },
  {
    id: 'referral-boosts',
    question: 'How do boosting and referral credits work?',
    answer:
      'Every account receives a monthly posting quota (5 ads/month by default), plus bonus posting capacity when friends join using your invite code. Referral credits can be redeemed for free 5-day ad boosts to give your listings higher visibility in search and map results. Check your invite link and credit balance in your Account dashboard.',
  },
  {
    id: 'delete-account',
    question: 'How do I delete my account and personal data?',
    answer:
      'In line with India’s DPDP Act 2023, you can permanently delete your Sell-Ox account from Settings → Delete Account (/account/delete). Once confirmed, your active listings are removed, sessions are revoked across all devices, and personal data is queued for erasure subject to mandatory legal retention requirements.',
  },
  {
    id: 'language-switching',
    question: 'How do I switch languages on Sell-Ox?',
    answer:
      'Use the language selector in the top navigation bar or inside Settings (/me/settings) to choose from our supported Indian languages. Your selection applies immediately across the web app and syncs to your account for notifications when signed in.',
  },
  {
    id: 'broker-workspace',
    question: 'What is the Broker & Dealer /broker workspace?',
    answer:
      'High-volume sellers, car dealers, and real estate brokers can use the /broker workspace to manage inventory in bulk (publish, pause, renew, adjust prices, mark sold), track buyer leads by stage, review seller funnel analytics, and sync authorized dealer catalogs.',
  },
  {
    id: 'grievance-officer',
    question: 'How do I contact the Grievance Officer?',
    answer:
      'For formal complaints, DPDP data requests, moderation appeals, or safety escalations, email grievance@onwaymarket.in with your listing code or account details. You can also review our full Privacy Policy for response timelines and statutory grievance procedures.',
  },
];

export default function HelpPage() {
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
              ← Back to Marketplace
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
            Help &amp; Frequently Asked Questions
          </h1>
          <p
            style={{
              margin: '6px 0 0',
              fontSize: '14.5px',
              color: 'var(--sx-ink-secondary)',
            }}
          >
            Everything you need to know about privacy-first map discovery, posting with AI drafts,
            trust verification, boosts, and safety on Sell-Ox.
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
          Send Feedback →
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
          Common Questions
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
              {item.question}
            </summary>
            <p
              style={{
                margin: '10px 0 0',
                fontSize: '14px',
                lineHeight: 1.6,
                color: 'var(--sx-ink-secondary)',
              }}
            >
              {item.answer}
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
            Still need help?
          </h2>
          <p
            style={{
              margin: '4px 0 0',
              fontSize: '13.5px',
              color: 'var(--sx-ink-secondary)',
            }}
          >
            Share a bug report or feature idea from{' '}
            <Link
              href="/me/settings"
              style={{ color: 'var(--sx-brand)', fontWeight: 700, textDecoration: 'underline' }}
            >
              Settings &amp; Support
            </Link>
            , or email our Grievance Officer at{' '}
            <a
              href="mailto:grievance@onwaymarket.in"
              style={{ color: 'var(--sx-brand)', fontWeight: 700, textDecoration: 'underline' }}
            >
              grievance@onwaymarket.in
            </a>
            .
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
            Go to Settings &amp; Feedback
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
