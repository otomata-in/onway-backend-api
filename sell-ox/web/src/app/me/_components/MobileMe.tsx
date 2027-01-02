'use client';

import type {
  GovtIdDocumentType,
  MeReferralsDashboardDto,
  SellerAnalyticsWindow,
  VerificationStatus,
} from '@sellox/contracts';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { useT } from '../../../components/LocaleProvider';
import { SxIcon } from '../../../components/SxIcon';

/**
 * Mobile-only (<=900px) blocks of /me. They mirror the app's Me, My Listings,
 * Verification and Referral screens; `sx-account-only` hides them on desktop.
 */

function Meter({
  ratio,
  tone = 'primary',
  label,
}: {
  readonly ratio: number;
  readonly tone?: string;
  readonly label?: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, ratio)) * 100);
  return (
    <div
      className="sx-account-meter"
      data-tone={tone}
      {...(label
        ? {
            role: 'progressbar',
            'aria-label': label,
            'aria-valuenow': pct,
            'aria-valuemin': 0,
            'aria-valuemax': 100,
          }
        : { 'aria-hidden': true })}
    >
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

function quotaTone(used: number, limit: number): string {
  if (used >= limit) return 'danger';
  return used / Math.max(1, limit) >= 0.9 ? 'warning' : 'primary';
}

export interface MeOverviewProps {
  readonly displayName: string;
  readonly avatarUrl: string | null;
  readonly onAvatarError: () => void;
  readonly phoneMasked: string | null;
  readonly phoneVerified: boolean;
  readonly emailVerified: boolean;
  readonly govtIdVerified: boolean;
  readonly isPro: boolean;
  readonly sellerId: string;
  readonly activeUsed: number;
  readonly activeLimit: number;
  readonly monthlyAdsLimit: number;
  readonly boostCredits: number;
  readonly soldCount: number;
  readonly ratingAvg: number | null;
  readonly avgReply: string;
  readonly analyticsWindow: SellerAnalyticsWindow;
  readonly onAnalyticsWindow: (win: SellerAnalyticsWindow) => void;
  readonly analyticsBusy: boolean;
  readonly funnel: readonly {
    readonly key: string;
    readonly label: string;
    readonly count: number;
    readonly pct: number | null;
  }[];
  readonly onEdit: () => void;
}

const WINDOW_LABEL_KEYS: readonly (readonly [SellerAnalyticsWindow, string])[] = [
  ['7d', 'meFunnelWindow7d'],
  ['30d', 'meFunnelWindow30d'],
  ['90d', 'meFunnelWindow90d'],
];

export function MeOverview(props: MeOverviewProps) {
  const t = useT();
  const quotaFull = props.activeUsed >= props.activeLimit;
  const tone = quotaTone(props.activeUsed, props.activeLimit);
  const maxCount = Math.max(1, ...props.funnel.map((s) => s.count));

  const trustChip = (label: string, verified: boolean, icon: string) => (
    <a
      href="#verification"
      className="sx-account-badge"
      data-tone={verified ? 'success' : 'muted'}
    >
      <SxIcon name={verified ? 'check_circle' : icon} size={14} strokeWidth={2.4} />
      {label}
    </a>
  );

  const tiles: readonly {
    readonly href: string;
    readonly icon: string;
    readonly label: string;
    readonly badge?: string;
  }[] = [
    {
      href: '#my-listings',
      icon: 'inventory',
      label: t('meTileListings'),
      badge: `${props.activeUsed}/${props.activeLimit}`,
    },
    { href: '/me/saved', icon: 'favorite', label: t('meTileSaved') },
    { href: '/me/alerts', icon: 'notifications_active', label: t('meTileAlerts') },
    { href: '/me/ai', icon: 'auto_awesome', label: t('meTileAi') },
    { href: '#verification', icon: 'shield', label: t('meTileVerification') },
    { href: '/notifications', icon: 'notifications', label: t('meTileNotifications') },
    { href: '/assistant', icon: 'assistant', label: t('meTileAssistant') },
    { href: '/inbox/agent-actions', icon: 'fact_check', label: t('meTileAgentApprovals') },
    { href: '/me/settings', icon: 'settings', label: t('meTileSettings') },
  ];

  return (
    <div className="sx-account-only sx-account-overview">
      <section className="sx-account-card">
        <div className="sx-account-row">
          <div className="sx-account-avatar">
            {props.avatarUrl ? (
              <img src={props.avatarUrl} alt="" onError={props.onAvatarError} />
            ) : (
              props.displayName.trim().slice(0, 1).toUpperCase() || 'S'
            )}
          </div>
          <div className="sx-account-grow">
            <h1 className="sx-account-name">{props.displayName}</h1>
            {props.phoneMasked ? (
              <div className="sx-account-sub sx-tabular">{props.phoneMasked}</div>
            ) : null}
          </div>
          <button type="button" className="sx-account-textbtn" onClick={props.onEdit}>
            <SxIcon name="edit" size={18} />
            {t('meEditProfile')}
          </button>
        </div>
        <div className="sx-account-wrap">
          {trustChip(t('mePhoneVerified'), props.phoneVerified, 'smartphone')}
          {trustChip(t('meEmailVerified'), props.emailVerified, 'mail')}
          {props.govtIdVerified ? trustChip(t('meIdVerified'), true, 'shield') : null}
          {props.isPro ? (
            <span className="sx-account-badge" data-tone="warning">
              <SxIcon name="star" size={14} strokeWidth={2.4} />
              {t('meProBadge')}
            </span>
          ) : null}
        </div>
        <Link
          href={`/seller/${encodeURIComponent(props.sellerId)}`}
          className="sx-account-textbtn sx-account-textbtn-start"
        >
          <SxIcon name="visibility" size={18} />
          {t('meViewPublicProfile')}
        </Link>
      </section>

      {!props.phoneVerified ? (
        <a href="#verification" className="sx-account-notice">
          <SxIcon name="warning" size={22} />
          <span className="sx-account-grow">{t('meVerifyPhoneNudge')}</span>
          <SxIcon name="chevron_right" size={22} />
        </a>
      ) : null}

      <a href="#my-listings" className="sx-account-card sx-account-quota" data-tone={tone}>
        <span className="sx-account-quota-label sx-tabular">
          <SxIcon
            name={quotaFull ? 'error' : tone === 'warning' ? 'warning' : 'inventory'}
            size={18}
          />
          {t('meQuotaLabel', { used: props.activeUsed, limit: props.activeLimit })}
        </span>
        <Meter ratio={props.activeUsed / Math.max(1, props.activeLimit)} tone={tone} />
        {quotaFull ? <span className="sx-account-quota-note">{t('meQuotaFull')}</span> : null}
      </a>

      <a href="#referrals" className="sx-account-referral">
        <span className="sx-account-referral-icon">
          <SxIcon name="card_giftcard" size={24} />
        </span>
        <span className="sx-account-grow">
          <strong>{t('meReferralBannerTitle')}</strong>
          <span>
            {t('meReferralBannerSubtitle', {
              monthlyLimit: props.monthlyAdsLimit,
              boostCredits: props.boostCredits,
            })}
          </span>
        </span>
        <SxIcon name="chevron_right" size={24} />
      </a>

      <div className="sx-account-stats">
        {[
          { label: t('meStatActive'), value: String(props.activeUsed) },
          { label: t('meStatSold'), value: String(props.soldCount) },
          {
            label: t('meStatRating'),
            value: props.ratingAvg != null ? `${props.ratingAvg.toFixed(1)}★` : '—',
          },
          { label: t('meStatAvgReply'), value: props.avgReply },
        ].map((stat) => (
          <div key={stat.label} className="sx-account-stat">
            <strong className="sx-tabular">{stat.value}</strong>
            <span>{stat.label}</span>
          </div>
        ))}
      </div>

      <section className="sx-account-card" aria-label={t('meFunnelSemantics')}>
        <div className="sx-account-funnel-head">
          <h2 className="sx-account-title">
            <SxIcon name="insights" size={20} color="var(--sx-mode-primary)" />
            {t('meFunnelTitle')}
          </h2>
          <div className="sx-account-wrap" role="group" aria-label={t('meFunnelTitle')}>
            {WINDOW_LABEL_KEYS.map(([win, key]) => (
              <button
                key={win}
                type="button"
                className="sx-account-chip"
                aria-pressed={props.analyticsWindow === win}
                disabled={props.analyticsBusy}
                onClick={() => props.onAnalyticsWindow(win)}
              >
                {t(key)}
              </button>
            ))}
          </div>
        </div>
        {props.funnel.map((stage) => (
          <div key={stage.key} className="sx-account-stage">
            <div>
              <span>{stage.label}</span>
              <span className="sx-account-stage-value sx-tabular">
                {stage.pct !== null ? (
                  <small>{Math.min(100, Math.max(0, stage.pct)).toFixed(1)}%</small>
                ) : null}
                <strong>{stage.count}</strong>
              </span>
            </div>
            <Meter ratio={stage.count / maxCount} />
          </div>
        ))}
      </section>

      <Link href="/me/ai" className="sx-account-ai">
        <SxIcon name="hub" size={24} color="var(--sx-mode-primary)" />
        <span className="sx-account-grow">{t('meMcpDisconnected')}</span>
        <SxIcon name="chevron_right" size={24} />
      </Link>

      <nav className="sx-account-tiles" aria-label={t('meHubTitle')}>
        {tiles.map((tile) => {
          const body = (
            <>
              <span className="sx-account-tile-top">
                <span className="sx-account-tile-icon">
                  <SxIcon name={tile.icon} size={20} />
                </span>
                {tile.badge ? (
                  <span className="sx-account-tile-badge sx-tabular">{tile.badge}</span>
                ) : null}
              </span>
              <span>{tile.label}</span>
            </>
          );
          return tile.href.startsWith('#') ? (
            <a key={tile.href} href={tile.href} className="sx-account-tile">
              {body}
            </a>
          ) : (
            <Link key={tile.href} href={tile.href} className="sx-account-tile">
              {body}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function MyListingsSummary({
  used,
  limit,
  views,
  chats,
  sold,
}: {
  readonly used: number;
  readonly limit: number;
  readonly views: number;
  readonly chats: number;
  readonly sold: number;
}) {
  const t = useT();
  const tone = quotaTone(used, limit);
  return (
    <div className="sx-account-only sx-account-inventory-summary" data-tone={tone}>
      <span className="sx-account-quota-label sx-tabular">
        {t('meQuotaLabel', { used, limit })}
      </span>
      <Meter ratio={used / Math.max(1, limit)} tone={tone} />
      <div className="sx-account-kpis">
        {[
          { label: t('meStatActive'), value: `${used}/${limit}` },
          { label: t('meStatViews'), value: String(views) },
          { label: t('meStatChats'), value: String(chats) },
          { label: t('meStatSold'), value: String(sold) },
        ].map((kpi) => (
          <div key={kpi.label}>
            <strong className="sx-tabular">{kpi.value}</strong>
            <span>{kpi.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

const STATUS_META: Record<
  VerificationStatus | 'UNVERIFIED',
  { readonly key: string; readonly tone: string; readonly icon: string }
> = {
  VERIFIED: { key: 'verificationStatusVerified', tone: 'success', icon: 'check_circle' },
  PENDING: { key: 'verificationStatusPending', tone: 'warning', icon: 'schedule' },
  REJECTED: { key: 'verificationStatusRejected', tone: 'danger', icon: 'error' },
  UNVERIFIED: { key: 'verificationStatusUnverified', tone: 'muted', icon: 'circle' },
};

export function VerificationStep({
  icon,
  title,
  subtitle,
  status,
  actionLabel,
  onAction,
}: {
  readonly icon: string;
  readonly title: string;
  readonly subtitle: string;
  readonly status: VerificationStatus | 'UNVERIFIED';
  readonly actionLabel?: string | null;
  readonly onAction?: () => void;
}) {
  const t = useT();
  const meta = STATUS_META[status] ?? STATUS_META.UNVERIFIED;
  return (
    <div className="sx-account-only sx-account-step">
      <div className="sx-account-row sx-account-row-top">
        <SxIcon name={icon} size={24} color="var(--sx-mode-primary)" />
        <div className="sx-account-grow">
          <h3 className="sx-account-title">{title}</h3>
          <div className="sx-account-sub">{subtitle}</div>
        </div>
      </div>
      <div className="sx-account-wrap">
        <span className="sx-account-badge" data-tone={meta.tone}>
          <SxIcon name={meta.icon} size={15} strokeWidth={2.4} />
          {t(meta.key)}
        </span>
        {actionLabel && onAction ? (
          <button
            type="button"
            className="sx-account-pill"
            data-kind="primary"
            onClick={onAction}
          >
            {actionLabel}
          </button>
        ) : null}
      </div>
    </div>
  );
}

export function TrustScoreCard({
  score,
  phoneVerified,
}: {
  readonly score: number;
  readonly phoneVerified: boolean;
}) {
  const t = useT();
  return (
    <div className="sx-account-only sx-account-card">
      <div className="sx-account-between">
        <h3 className="sx-account-title">{t('verificationTrustScoreTitle')}</h3>
        <strong className="sx-account-score sx-tabular">{score} / 100</strong>
      </div>
      <Meter ratio={score / 100} label={t('verificationTrustScoreTitle')} />
      <div className="sx-account-caption">{t('verificationUnlockedTitle')}</div>
      <div className="sx-account-sub">
        {t(phoneVerified ? 'verificationUnlockedPhone' : 'verificationUnlockedBasic')}
      </div>
    </div>
  );
}

const GOVT_ID_DOCS: readonly (readonly [GovtIdDocumentType, string, string])[] = [
  ['DIGILOCKER', 'verificationDocDigilocker', 'shield'],
  ['DRIVING_LICENSE', 'verificationDocDrivingLicense', 'badge'],
  ['PASSPORT', 'verificationDocPassport', 'public'],
];

export function GovtIdHeader({ status }: { readonly status: VerificationStatus | 'UNVERIFIED' }) {
  const t = useT();
  const meta = STATUS_META[status] ?? STATUS_META.UNVERIFIED;
  return (
    <div className="sx-account-only sx-account-step">
      <h3 className="sx-account-title">
        <SxIcon name="shield" size={20} color="var(--sx-mode-primary)" />
        {t('verificationGovtIdCardTitle')}
      </h3>
      <div className="sx-account-sub">{t('verificationGovtIdCardPrivacy')}</div>
      {status !== 'UNVERIFIED' ? (
        <div className="sx-account-wrap">
          <span className="sx-account-badge" data-tone={meta.tone}>
            <SxIcon name={meta.icon} size={15} strokeWidth={2.4} />
            {t(meta.key)}
          </span>
        </div>
      ) : null}
    </div>
  );
}

export function GovtIdPicker({
  value,
  busy,
  onChange,
  onVerify,
}: {
  readonly value: GovtIdDocumentType;
  readonly busy: boolean;
  readonly onChange: (doc: GovtIdDocumentType) => void;
  readonly onVerify: () => void;
}) {
  const t = useT();
  const selected = GOVT_ID_DOCS.find(([doc]) => doc === value) ?? GOVT_ID_DOCS[0]!;
  return (
    <div className="sx-account-only sx-account-step">
      <div className="sx-account-wrap" role="group" aria-label={t('verificationGovtIdCardTitle')}>
        {GOVT_ID_DOCS.map(([doc, key, icon]) => (
          <button
            key={doc}
            type="button"
            className="sx-account-chip"
            data-icon="true"
            aria-pressed={doc === value}
            disabled={busy}
            onClick={() => onChange(doc)}
          >
            <SxIcon name={icon} size={18} />
            {t(key)}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="sx-account-pill"
        data-kind="primary"
        data-block="true"
        disabled={busy}
        onClick={onVerify}
      >
        <SxIcon name="open_in_new" size={18} />
        {busy ? t('statusLoading') : t('verificationVerifyViaDoc', { doc: t(selected[1]) })}
      </button>
    </div>
  );
}

export function ReferralHero({
  code,
  codeCopied,
  linkCopied,
  onCopyCode,
  onShareLink,
  whatsappHref,
}: {
  readonly code: string;
  readonly codeCopied: boolean;
  readonly linkCopied: boolean;
  readonly onCopyCode: () => void;
  readonly onShareLink: () => void;
  readonly whatsappHref: string;
}) {
  const t = useT();
  return (
    <div className="sx-account-only sx-account-card">
      <span className="sx-account-gift">
        <SxIcon name="card_giftcard" size={24} />
      </span>
      <h3 className="sx-account-name">{t('meReferralHeroTitle')}</h3>
      <div className="sx-account-sub">{t('meReferralHeroSubtitle')}</div>
      <div className="sx-account-code">
        <div className="sx-account-grow">
          <span>{t('meReferralYourCodeLabel')}</span>
          <strong>{code}</strong>
        </div>
        <button type="button" className="sx-account-textbtn" onClick={onCopyCode}>
          <SxIcon name={codeCopied ? 'check' : 'copy'} size={18} />
          {codeCopied ? t('actionCopied') : t('meReferralCopyCode')}
        </button>
      </div>
      <button
        type="button"
        className="sx-account-pill"
        data-kind="primary"
        data-block="true"
        onClick={onShareLink}
      >
        <SxIcon name={linkCopied ? 'check' : 'share'} size={18} />
        {linkCopied ? t('actionCopied') : t('meReferralShareInviteLink')}
      </button>
      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="sx-account-pill"
        data-block="true"
      >
        <SxIcon name="chat" size={20} color="var(--sx-success)" />
        {t('meReferralShareWhatsApp')}
      </a>
    </div>
  );
}

export function LiveRewards({
  referrals,
  monthlyAdsLimit,
  boostDays,
  boostAvailable,
  boostTotal,
}: {
  readonly referrals: MeReferralsDashboardDto | null;
  readonly monthlyAdsLimit: number;
  readonly boostDays: number;
  readonly boostAvailable: number;
  readonly boostTotal: number;
}) {
  const t = useT();
  const pending = referrals?.pendingReferralsCount ?? 0;
  const row = (tone: string, icon: string, label: string, value: string, sub: ReactNode) => (
    <div className="sx-account-reward" data-tone={tone}>
      <span>
        <SxIcon name={icon} size={20} />
      </span>
      <div className="sx-account-grow">
        <div>
          <span>{label}</span>
          <strong className="sx-tabular">{value}</strong>
        </div>
        <small>{sub}</small>
      </div>
    </div>
  );
  return (
    <div className="sx-account-only sx-account-card">
      <h3 className="sx-account-title">{t('meReferralLiveRewardsTitle')}</h3>
      {row(
        'primary',
        'inventory',
        t('meReferralMonthlyAdLimitLabel'),
        t('meReferralMonthlyAdLimitValue', { limit: monthlyAdsLimit }),
        t('meReferralBaseLimitSubtitle'),
      )}
      {row(
        'gold',
        'rocket_launch',
        t('meReferralFreeBoostCreditsLabel', { days: boostDays }),
        t('meReferralBoostCreditsAvailable', { count: boostAvailable }),
        t('meReferralBoostCreditsTotal', { total: boostTotal }),
      )}
      {row(
        'success',
        'shield',
        t('meReferralVerifiedLabel'),
        t('meReferralJoinedCount', { count: referrals?.qualifiedReferralsCount ?? 0 }),
        pending > 0
          ? t('meReferralPendingVerification', { count: pending })
          : t('meReferralPhoneVerifiedFriends'),
      )}
    </div>
  );
}

export function MilestoneBody({
  tier,
  status,
  title,
  description,
  current,
  required,
  expiresAt,
}: {
  readonly tier: number;
  readonly status: 'UNLOCKED' | 'IN_PROGRESS' | 'LOCKED';
  readonly title: string;
  readonly description: string;
  readonly current: number;
  readonly required: number;
  readonly expiresAt: string | null;
}) {
  const t = useT();
  const tone = status === 'UNLOCKED' ? 'success' : status === 'IN_PROGRESS' ? 'gold' : 'muted';
  return (
    <div className="sx-account-only sx-account-milestone">
      <div className="sx-account-wrap">
        <span className="sx-account-badge" data-tone="primary">
          {t('meReferralMilestoneStep', { tier })}
        </span>
        <span className="sx-account-badge" data-tone={tone}>
          {status === 'UNLOCKED'
            ? t('meReferralMilestoneUnlocked')
            : status === 'IN_PROGRESS'
              ? t('meReferralMilestoneInProgress', { current, requiredCount: required })
              : t('meReferralMilestoneLocked')}
        </span>
      </div>
      <h4 className="sx-account-title">{title}</h4>
      <div className="sx-account-sub">{description}</div>
      {expiresAt ? (
        <div className="sx-account-sub">
          {t('meReferralActiveUntil', {
            expiry: new Date(expiresAt).toLocaleDateString('en-IN'),
          })}
        </div>
      ) : null}
      <Meter ratio={current / Math.max(1, required)} tone={tone} />
    </div>
  );
}
