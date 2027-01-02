'use client';

import type {
  AgentActionDecisionResponse,
  AgentActionDto,
  AgentActionListResponse,
  AgentActionStatus,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '../../../components/LocaleProvider';
import {
  ConsumerApiError,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';
import { MobileLoadingState } from '../../me/saved/MobileLoadingState';
import { MobileSignInState } from '../../me/saved/MobileSignInState';
import { AgentActionsMobileView, type AgentApprovalInput } from './AgentActionsMobileView';

type StatusFilter = 'ALL' | 'PENDING' | 'APPROVED' | 'EXECUTED' | 'REJECTED' | 'FAILED' | 'EXPIRED';

const STATUS_TABS: readonly StatusFilter[] = [
  'PENDING',
  'EXECUTED',
  'REJECTED',
  'FAILED',
  'EXPIRED',
  'ALL',
];

/** The app's chips, then the two filters only the web has. */
const MOBILE_STATUS_TABS: readonly StatusFilter[] = [
  'ALL',
  'PENDING',
  'APPROVED',
  'REJECTED',
  'EXPIRED',
  'EXECUTED',
  'FAILED',
];

interface ActionOverrideDraft {
  readonly priceInr: string;
  readonly amountInr: string;
  readonly note: string;
  readonly rejectReason: string;
}

const ACTION_KIND_META: Readonly<
  Record<string, { readonly icon: string; readonly label: string; readonly danger?: boolean }>
> = {
  PUBLISH_LISTING: { icon: '🚀', label: 'Publish Listing' },
  UPDATE_LISTING: { icon: '✏️', label: 'Update Listing' },
  PAUSE_LISTING: { icon: '⏸️', label: 'Pause Listing' },
  DELETE_LISTING: { icon: '🗑️', label: 'Delete Listing', danger: true },
  MARK_SOLD: { icon: '✅', label: 'Mark Sold' },
  RENEW_LISTING: { icon: '🔄', label: 'Renew Listing' },
  SEND_OFFER: { icon: '💸', label: 'Send Offer' },
  ASK_QUESTION: { icon: '❓', label: 'Ask Seller Question' },
  SEND_MESSAGE: { icon: '💬', label: 'Send Message' },
};

function getActionKindMeta(kind: string): {
  readonly icon: string;
  readonly label: string;
  readonly danger?: boolean;
} {
  return (
    ACTION_KIND_META[kind] ?? {
      icon: '⚡',
      label: kind.replace(/_/g, ' '),
    }
  );
}

function formatCountdown(
  expiresAtIso: string,
  nowMs: number,
  t: (key: string, params?: Readonly<Record<string, string | number | boolean | null | undefined>>) => string,
): {
  readonly label: string;
  readonly expired: boolean;
  readonly urgent: boolean;
} {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { label: t('agentActionsCountdownExpired'), expired: true, urgent: false };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  const label =
    hours > 0
      ? t('agentActionsCountdownHoursMinutes', { hours, minutes })
      : minutes > 0
        ? t('agentActionsCountdownMinutesSeconds', { minutes, seconds })
        : t('agentActionsCountdownSeconds', { seconds });
  return {
    label,
    expired: false,
    urgent: hours < 2,
  };
}

function parseOptionalInr(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0) return undefined;
  return Math.round(num);
}

export default function HitlAgentActionsInboxPage() {
  const t = useT();
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [statusFilter, setStatusFilter] = useState<StatusFilter>('PENDING');
  const [actions, setActions] = useState<AgentActionDto[]>([]);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Ticking clock for 24h expiry countdown
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Per-action editable overrides (priceInr / amountInr / note / rejectReason)
  const [overrides, setOverrides] = useState<Record<string, ActionOverrideDraft>>({});

  // Dedicated 409 Stale-Digest warning map keyed by action ID
  const [staleDigestWarnings, setStaleDigestWarnings] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    // The app opens this inbox on "All"; set before the first load, so nothing flashes.
    if (window.matchMedia('(max-width: 900px)').matches) {
      setStatusFilter('ALL');
    }
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const seedOverridesForItems = useCallback((items: readonly AgentActionDto[]) => {
    setOverrides((prev) => {
      const next = { ...prev };
      for (const item of items) {
        if (!next[item.id]) {
          const origPrice =
            typeof item.payload['priceInr'] === 'number'
              ? String(item.payload['priceInr'])
              : '';
          const origAmount =
            typeof item.payload['amountInr'] === 'number'
              ? String(item.payload['amountInr'])
              : '';
          const origNote =
            typeof item.payload['note'] === 'string' ? item.payload['note'] : '';
          next[item.id] = {
            priceInr: origPrice,
            amountInr: origAmount,
            note: origNote,
            rejectReason: '',
          };
        }
      }
      return next;
    });
  }, []);

  const loadActions = useCallback(
    async (filter: StatusFilter) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const res = await apiFetch<AgentActionListResponse>('/v1/agent-actions', {
          query: {
            limit: 30,
            ...(filter !== 'ALL' ? { status: filter as AgentActionStatus } : {}),
          },
        });
        const items = Array.isArray(res?.items) ? res.items : [];
        setActions(items);
        setPendingCount(res?.pendingCount ?? 0);
        seedOverridesForItems(items);
      } catch (err) {
        setErrorMsg(
          err instanceof ConsumerApiError
            ? err.message
            : 'Failed to load HITL agent action proposals.',
        );
      } finally {
        setLoading(false);
      }
    },
    [seedOverridesForItems],
  );

  useEffect(() => {
    if (session) {
      void loadActions(statusFilter);
    }
  }, [session, statusFilter, loadActions]);

  const updateDraft = (
    actionId: string,
    patch: Partial<ActionOverrideDraft>,
  ) => {
    setOverrides((prev) => {
      const current = prev[actionId] ?? {
        priceInr: '',
        amountInr: '',
        note: '',
        rejectReason: '',
      };
      return {
        ...prev,
        [actionId]: { ...current, ...patch },
      };
    });
  };

  const refreshSingleActionOnConflict = async (actionId: string) => {
    try {
      const fresh = await apiFetch<AgentActionDto>(`/v1/agent-actions/${actionId}`);
      setActions((prev) => prev.map((a) => (a.id === actionId ? fresh : a)));
      setOverrides((prev) => ({
        ...prev,
        [actionId]: {
          priceInr:
            typeof fresh.payload['priceInr'] === 'number'
              ? String(fresh.payload['priceInr'])
              : '',
          amountInr:
            typeof fresh.payload['amountInr'] === 'number'
              ? String(fresh.payload['amountInr'])
              : '',
          note: typeof fresh.payload['note'] === 'string' ? fresh.payload['note'] : '',
          rejectReason: prev[actionId]?.rejectReason ?? '',
        },
      }));
    } catch {
      await loadActions(statusFilter);
    }
  };

  const handleApprove = async (item: AgentActionDto, input?: AgentApprovalInput) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    setStaleDigestWarnings((prev) => {
      const copy = { ...prev };
      delete copy[item.id];
      return copy;
    });

    const draft = input ?? overrides[item.id];
    const parsedPrice = draft ? parseOptionalInr(draft.priceInr) : undefined;
    const parsedAmount = draft ? parseOptionalInr(draft.amountInr) : undefined;
    const origPrice =
      typeof item.payload['priceInr'] === 'number' ? item.payload['priceInr'] : undefined;
    const origAmount =
      typeof item.payload['amountInr'] === 'number' ? item.payload['amountInr'] : undefined;

    const body: Record<string, unknown> = {
      payloadDigest: item.payloadDigest,
    };
    if (parsedPrice !== undefined && parsedPrice !== origPrice) {
      body['priceInr'] = parsedPrice;
    }
    if (parsedAmount !== undefined && parsedAmount !== origAmount) {
      body['amountInr'] = parsedAmount;
    }
    if (draft?.note && draft.note.trim() !== (item.payload['note'] ?? '')) {
      body['note'] = draft.note.trim();
    }

    try {
      const res = await apiFetch<AgentActionDecisionResponse>(
        `/v1/agent-actions/${item.id}/approve`,
        {
          method: 'POST',
          body,
        },
      );
      setSuccessMsg(
        `Approved & executed ${res.action.kind} (${res.action.status}).`,
      );
      await loadActions(statusFilter);
    } catch (err) {
      if (err instanceof ConsumerApiError && err.status === 409) {
        setStaleDigestWarnings((prev) => ({
          ...prev,
          [item.id]: `409 Stale Digest / Concurrent Update (${err.code}): ${err.message}. Reloaded latest payload and SHA-256 digest — please review the updated diff before approving.`,
        }));
        await refreshSingleActionOnConflict(item.id);
      } else {
        setErrorMsg(
          err instanceof ConsumerApiError
            ? err.message
            : 'Could not approve agent action.',
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async (item: AgentActionDto, mobileReason?: string) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    const reason = (mobileReason ?? overrides[item.id]?.rejectReason)?.trim();
    try {
      const res = await apiFetch<AgentActionDecisionResponse>(
        `/v1/agent-actions/${item.id}/reject`,
        {
          method: 'POST',
          body: reason ? { reason } : {},
        },
      );
      setSuccessMsg(`Rejected ${res.action.kind} proposal.`);
      await loadActions(statusFilter);
    } catch (err) {
      if (err instanceof ConsumerApiError && err.status === 409) {
        setStaleDigestWarnings((prev) => ({
          ...prev,
          [item.id]: `409 Conflict (${err.code}): ${err.message}. Refreshed latest action state.`,
        }));
        await refreshSingleActionOnConflict(item.id);
      } else {
        setErrorMsg(
          err instanceof ConsumerApiError
            ? err.message
            : 'Could not reject agent action.',
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  const getStatusTabLabel = (tab: StatusFilter): string => {
    switch (tab) {
      case 'ALL':
        return t('agentActionsAll');
      case 'PENDING':
        return t('agentActionsPending');
      case 'APPROVED':
        return t('agentActionsApproved');
      case 'EXECUTED':
        return t('agentActionStatusExecuted');
      case 'REJECTED':
        return t('agentActionsRejected');
      case 'FAILED':
        return t('assistantToolFailed');
      case 'EXPIRED':
        return t('agentActionsExpired');
    }
  };

  const getActionStatusLabel = (status: string): string => {
    switch (status) {
      case 'PENDING':
        return t('agentActionStatusPending');
      case 'APPROVED':
        return t('agentActionStatusApproved');
      case 'EXECUTED':
        return t('agentActionStatusExecuted');
      case 'REJECTED':
        return t('agentActionStatusRejected');
      case 'EXPIRED':
        return t('agentActionStatusExpired');
      case 'FAILED':
        return t('assistantToolFailed');
      default:
        return status;
    }
  };

  if (!hydrated) {
    return (
      <>
        <MobileLoadingState />
        <div className="sx-desktop-only" style={{ padding: '32px', color: 'var(--sx-ink-secondary)', fontSize: '15px' }}>
          {t('statusLoading')}
        </div>
      </>
    );
  }

  if (!session) {
    return (
      <>
      <MobileSignInState icon="smart_toy" text={t('agentActionHitlNotice')} from="/inbox/agent-actions" />
      <section
        className="sx-desktop-only"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
          color: 'var(--sx-ink)',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
          {t('agentActionsTitle')}
        </h1>
        <p style={{ margin: '0 0 20px', color: 'var(--sx-ink-secondary)', fontSize: '14.5px' }}>
          {t('agentActionHitlNotice')}
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          {t('actionSignIn')}
        </Link>
      </section>
      </>
    );
  }

  return (
    <>
    <AgentActionsMobileView
      actions={actions}
      pendingCount={pendingCount}
      loading={loading}
      error={errorMsg}
      busyId={busyId}
      filters={MOBILE_STATUS_TABS}
      filter={statusFilter}
      staleMessages={Object.values(staleDigestWarnings)}
      filterLabel={getStatusTabLabel}
      statusLabel={getActionStatusLabel}
      countdownFor={(item) => formatCountdown(item.expiresAt, nowMs, t)}
      onFilter={setStatusFilter}
      onRefresh={() => void loadActions(statusFilter)}
      onDismissStale={() => setStaleDigestWarnings({})}
      onApprove={(item, input) => void handleApprove(item, input)}
      onReject={(item, reason) => void handleReject(item, reason)}
    />
    <div className="sx-desktop-only" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '22px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div>
          <div style={{ fontSize: '13px', marginBottom: '4px', color: 'var(--sx-ink-muted)' }}>
            <Link href="/me" style={{ color: 'var(--sx-brand)', textDecoration: 'none', fontWeight: 600 }}>
              ← Account Dashboard
            </Link>
            {' · '}
            <Link href="/me/ai" style={{ color: 'var(--sx-brand)', textDecoration: 'none', fontWeight: 600 }}>
              MCP Approval Policies
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800, color: 'var(--sx-ink)' }}>
            {t('agentActionsAppBarTitle')} ({t('agentActionsPendingBadge', { count: pendingCount })})
          </h1>
          <p style={{ margin: '4px 0 0', color: 'var(--sx-ink-secondary)', fontSize: '13.5px' }}>
            {t('agentActionsSubtitle')}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadActions(statusFilter)}
          style={{
            padding: '9px 14px',
            borderRadius: '8px',
            border: '1px solid var(--sx-border)',
            backgroundColor: 'var(--sx-surface-subtle)',
            color: 'var(--sx-ink)',
            fontSize: '13.5px',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? t('statusLoading') : t('agentActionsRefresh')}
        </button>
      </header>

      {/* Status Filter Tabs */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {STATUS_TABS.map((tab) => {
          const active = statusFilter === tab;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              style={{
                padding: '8px 14px',
                borderRadius: '9px',
                border: active ? '1px solid var(--sx-brand)' : '1px solid var(--sx-border)',
                backgroundColor: active ? 'var(--sx-brand)' : 'var(--sx-surface)',
                color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {getStatusTabLabel(tab)}
              {tab === 'PENDING' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: 'var(--sx-danger-soft)',
            border: '1px solid var(--sx-danger)',
            color: 'var(--sx-danger)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {errorMsg}
        </div>
      )}

      {successMsg && (
        <div
          role="status"
          style={{
            backgroundColor: 'var(--sx-fp-great-deal-soft)',
            border: '1px solid var(--sx-success)',
            color: 'var(--sx-success)',
            borderRadius: '12px',
            padding: '12px 16px',
            fontSize: '14px',
            fontWeight: 600,
          }}
        >
          {successMsg}
        </div>
      )}

      {loading && actions.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
            color: 'var(--sx-ink-secondary)',
          }}
        >
          {t('statusLoading')}
        </div>
      ) : actions.length === 0 ? (
        <div
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700, color: 'var(--sx-ink)' }}>
            {t('agentActionsEmptyState')}
          </h2>
          <p style={{ margin: 0, color: 'var(--sx-ink-muted)', fontSize: '14px' }}>
            {t('agentActionHitlNotice')}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {actions.map((item) => {
            const isPending = item.status === 'PENDING';
            const isBusy = busyId === item.id;
            const countdown = formatCountdown(item.expiresAt, nowMs, t);
            const staleWarning = staleDigestWarnings[item.id];
            const kindMeta = getActionKindMeta(item.kind);
            const draft = overrides[item.id] ?? {
              priceInr: '',
              amountInr: '',
              note: '',
              rejectReason: '',
            };

            const origPrice =
              typeof item.payload['priceInr'] === 'number'
                ? item.payload['priceInr']
                : undefined;
            const origAmount =
              typeof item.payload['amountInr'] === 'number'
                ? item.payload['amountInr']
                : undefined;
            const origNote =
              typeof item.payload['note'] === 'string' ? item.payload['note'] : '';

            const nextPrice = parseOptionalInr(draft.priceInr);
            const nextAmount = parseOptionalInr(draft.amountInr);
            const priceChanged =
              nextPrice !== undefined && nextPrice !== origPrice;
            const amountChanged =
              nextAmount !== undefined && nextAmount !== origAmount;
            const noteChanged =
              draft.note.trim().length > 0 && draft.note.trim() !== origNote;

            return (
              <article
                key={item.id}
                style={{
                  backgroundColor: 'var(--sx-surface)',
                  border: staleWarning
                    ? '2px solid var(--sx-warning)'
                    : isPending
                      ? '2px solid var(--sx-warning)'
                      : '1px solid var(--sx-border)',
                  borderRadius: '16px',
                  padding: '20px 22px',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
                {/* Top Metadata Row */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '10px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        backgroundColor: kindMeta.danger
                          ? 'var(--sx-danger-soft)'
                          : 'var(--sx-brand-soft)',
                        color: kindMeta.danger ? 'var(--sx-danger)' : 'var(--sx-brand)',
                        border: kindMeta.danger
                          ? '1px solid var(--sx-danger)'
                          : '1px solid var(--sx-brand-border)',
                      }}
                    >
                      {kindMeta.icon} {kindMeta.label} ({item.kind})
                    </span>

                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        backgroundColor:
                          item.status === 'EXECUTED'
                            ? 'var(--sx-fp-great-deal-soft)'
                            : item.status === 'PENDING'
                              ? 'var(--sx-fp-slightly-high-soft)'
                              : item.status === 'REJECTED' || item.status === 'FAILED'
                                ? 'var(--sx-danger-soft)'
                                : 'var(--sx-surface-elevated)',
                        color:
                          item.status === 'EXECUTED'
                            ? 'var(--sx-success)'
                            : item.status === 'PENDING'
                              ? 'var(--sx-warning)'
                              : item.status === 'REJECTED' || item.status === 'FAILED'
                                ? 'var(--sx-danger)'
                                : 'var(--sx-ink-secondary)',
                      }}
                    >
                      {getActionStatusLabel(item.status)}
                    </span>

                    {item.clientName && (
                      <span style={{ fontSize: '12.5px', color: 'var(--sx-ink-secondary)', fontWeight: 600 }}>
                        {t('agentActionRequestedBy', { clientName: item.clientName })}
                      </span>
                    )}
                  </div>

                  {/* 24h Expiry Countdown Badge */}
                  <div
                    style={{
                      padding: '4px 10px',
                      borderRadius: '8px',
                      fontSize: '12px',
                      fontWeight: 700,
                      backgroundColor: isPending
                        ? countdown.expired || countdown.urgent
                          ? 'var(--sx-danger-soft)'
                          : 'var(--sx-fp-slightly-high-soft)'
                        : 'var(--sx-surface-subtle)',
                      color: isPending
                        ? countdown.expired || countdown.urgent
                          ? 'var(--sx-danger)'
                          : 'var(--sx-warning)'
                        : 'var(--sx-ink-muted)',
                    }}
                  >
                    {isPending
                      ? `⏱ ${countdown.label}`
                      : `Created ${new Date(item.createdAt).toLocaleString('en-IN')}`}
                  </div>
                </div>

                {/* Summary & Target Links */}
                <div>
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: 'var(--sx-ink)' }}>
                    {item.summary}
                  </h2>
                  <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)', marginTop: '4px' }}>
                    SHA-256 Digest: <code>{item.payloadDigest}</code>
                    {item.targetListingId && (
                      <>
                        {' · '}
                        <Link
                          href={`/listing/${item.targetListingId}`}
                          style={{ color: 'var(--sx-brand)', fontWeight: 700 }}
                        >
                          {t('notifActionViewListing')} →
                        </Link>
                      </>
                    )}
                  </div>
                </div>

                {/* 409 Stale Digest Warning Banner */}
                {staleWarning && (
                  <div
                    role="alert"
                    style={{
                      backgroundColor: 'var(--sx-gold-soft)',
                      border: '2px solid var(--sx-warning)',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      color: 'var(--sx-gold)',
                      fontSize: '13px',
                      fontWeight: 700,
                    }}
                  >
                    ⚠ {staleWarning}
                  </div>
                )}

                {/* Payload & Diff Inspector */}
                <div
                  style={{
                    backgroundColor: '#0F172A',
                    color: '#E2E8F0',
                    borderRadius: '12px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                  }}
                >
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8' }}>
                    {t('agentActionsProposedChanges')}
                  </div>

                  <pre
                    style={{
                      margin: 0,
                      overflowX: 'auto',
                      fontSize: '12.5px',
                      lineHeight: 1.45,
                      fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                    }}
                  >
                    {JSON.stringify(item.payload, null, 2)}
                  </pre>

                  {(priceChanged || amountChanged || noteChanged) && (
                    <div
                      style={{
                        borderTop: '1px solid #334155',
                        paddingTop: '8px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        fontSize: '12.5px',
                        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
                      }}
                    >
                      {priceChanged && (
                        <div>
                          <span style={{ color: '#FCA5A5' }}>
                            - priceInr: {origPrice !== undefined ? formatInr(origPrice) : '(unset)'}
                          </span>
                          {'  →  '}
                          <span style={{ color: '#6EE7B7', fontWeight: 700 }}>
                            + priceInr: {formatInr(nextPrice)}
                          </span>
                        </div>
                      )}
                      {amountChanged && (
                        <div>
                          <span style={{ color: '#FCA5A5' }}>
                            - amountInr: {origAmount !== undefined ? formatInr(origAmount) : '(unset)'}
                          </span>
                          {'  →  '}
                          <span style={{ color: '#6EE7B7', fontWeight: 700 }}>
                            + amountInr: {formatInr(nextAmount)}
                          </span>
                        </div>
                      )}
                      {noteChanged && (
                        <div>
                          <span style={{ color: '#FCA5A5' }}>
                            - note: {origNote || '(empty)'}
                          </span>
                          {'  →  '}
                          <span style={{ color: '#6EE7B7', fontWeight: 700 }}>
                            + note: &quot;{draft.note.trim()}&quot;
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {item.errorMessage && (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--sx-danger-soft)',
                      color: 'var(--sx-danger)',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    Execution Error: {item.errorMessage}
                  </div>
                )}

                {item.resultSummary && (
                  <div style={{ fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                    Outcome: <strong>{item.resultSummary}</strong>
                  </div>
                )}

                {/* Editable Overrides & Approve/Reject Controls for PENDING actions */}
                {isPending && (
                  <div
                    style={{
                      backgroundColor: 'var(--sx-surface-subtle)',
                      border: '1px solid var(--sx-border-subtle)',
                      borderRadius: '12px',
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                    }}
                  >
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
                        gap: '10px',
                      }}
                    >
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                        Override Listing priceInr (₹)
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={draft.priceInr}
                          onChange={(e) =>
                            updateDraft(item.id, { priceInr: e.target.value })
                          }
                          placeholder={
                            origPrice !== undefined ? String(origPrice) : 'Optional INR override'
                          }
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            fontSize: '13.5px',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                          }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                        Override Offer amountInr (₹)
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={draft.amountInr}
                          onChange={(e) =>
                            updateDraft(item.id, { amountInr: e.target.value })
                          }
                          placeholder={
                            origAmount !== undefined
                              ? String(origAmount)
                              : 'Optional offer INR override'
                          }
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            fontSize: '13.5px',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                          }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                        Approval Note (sent on Approve)
                        <input
                          type="text"
                          maxLength={500}
                          value={draft.note}
                          onChange={(e) =>
                            updateDraft(item.id, { note: e.target.value })
                          }
                          placeholder="Optional note attached to approved action"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            fontSize: '13.5px',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                          }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700, color: 'var(--sx-ink)' }}>
                        Reject Reason (sent on Reject)
                        <input
                          type="text"
                          maxLength={500}
                          value={draft.rejectReason}
                          onChange={(e) =>
                            updateDraft(item.id, { rejectReason: e.target.value })
                          }
                          placeholder="Optional reason for rejecting proposal"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid var(--sx-border)',
                            fontSize: '13.5px',
                            backgroundColor: 'var(--sx-surface)',
                            color: 'var(--sx-ink)',
                          }}
                        />
                      </label>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        disabled={isBusy || countdown.expired}
                        onClick={() => void handleApprove(item)}
                        style={{
                          padding: '9px 18px',
                          borderRadius: '9px',
                          border: 'none',
                          backgroundColor: countdown.expired ? 'var(--sx-ink-muted)' : 'var(--sx-success)',
                          color: '#FFFFFF',
                          fontSize: '13.5px',
                          fontWeight: 800,
                          cursor: isBusy || countdown.expired ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isBusy
                          ? t('statusLoading')
                          : priceChanged || amountChanged
                            ? t('agentActionsEditAndApprove')
                            : t('agentActionsApprove')}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReject(item)}
                        style={{
                          padding: '9px 16px',
                          borderRadius: '9px',
                          border: '1px solid var(--sx-danger)',
                          backgroundColor: 'var(--sx-danger-soft)',
                          color: 'var(--sx-danger)',
                          fontSize: '13.5px',
                          fontWeight: 800,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {t('agentActionsReject')}
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
    </>
  );
}
