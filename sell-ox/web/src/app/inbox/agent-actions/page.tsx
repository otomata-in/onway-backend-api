'use client';

import type {
  AgentActionDecisionResponse,
  AgentActionDto,
  AgentActionListResponse,
  AgentActionStatus,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ConsumerApiError,
  apiFetch,
  formatInr,
  readWebSession,
  subscribeWebSession,
  type WebAuthSession,
} from '../../../lib/consumerApi';

type StatusFilter = 'ALL' | 'PENDING' | 'EXECUTED' | 'REJECTED' | 'FAILED' | 'EXPIRED';

const STATUS_TABS: readonly StatusFilter[] = [
  'PENDING',
  'EXECUTED',
  'REJECTED',
  'FAILED',
  'EXPIRED',
  'ALL',
];

interface ActionOverrideDraft {
  readonly priceInr: string;
  readonly amountInr: string;
  readonly note: string;
  readonly rejectReason: string;
}

function formatCountdown(expiresAtIso: string, nowMs: number): {
  readonly label: string;
  readonly expired: boolean;
  readonly urgent: boolean;
} {
  const diffMs = new Date(expiresAtIso).getTime() - nowMs;
  if (Number.isNaN(diffMs) || diffMs <= 0) {
    return { label: 'Expired (24h window elapsed)', expired: true, urgent: false };
  }
  const totalSec = Math.floor(diffMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return {
    label: `${hours}h ${String(minutes).padStart(2, '0')}m ${String(seconds).padStart(2, '0')}s remaining`,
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

  const handleApprove = async (item: AgentActionDto) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    setStaleDigestWarnings((prev) => {
      const copy = { ...prev };
      delete copy[item.id];
      return copy;
    });

    const draft = overrides[item.id];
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

  const handleReject = async (item: AgentActionDto) => {
    setBusyId(item.id);
    setErrorMsg(null);
    setSuccessMsg(null);
    const reason = overrides[item.id]?.rejectReason?.trim();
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

  if (!hydrated) {
    return (
      <div style={{ padding: '32px', color: '#475569', fontSize: '15px' }}>
        Loading HITL Agent Action Inbox…
      </div>
    );
  }

  if (!session) {
    return (
      <section
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '32px',
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: '0 0 8px', fontSize: '24px', fontWeight: 800 }}>
          Sign in to review Human-in-the-Loop AI Proposals
        </h1>
        <p style={{ margin: '0 0 20px', color: '#475569', fontSize: '14.5px' }}>
          No AI agent can publish listings, change prices, or send offers without your explicit SHA-256 digest-verified approval.
        </p>
        <Link
          href="/login"
          style={{
            display: 'inline-flex',
            padding: '10px 20px',
            borderRadius: '10px',
            backgroundColor: '#7459D9',
            color: '#FFFFFF',
            fontWeight: 700,
            textDecoration: 'none',
          }}
        >
          Sign In
        </Link>
      </section>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <header
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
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
          <div style={{ fontSize: '13px', marginBottom: '4px' }}>
            <Link href="/me" style={{ color: '#5B3FC0', textDecoration: 'none', fontWeight: 600 }}>
              ← Account Dashboard
            </Link>
            {' · '}
            <Link href="/me/ai" style={{ color: '#5B3FC0', textDecoration: 'none', fontWeight: 600 }}>
              MCP Approval Policies
            </Link>
          </div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
            HITL Agent Action Inbox ({pendingCount} Pending)
          </h1>
          <p style={{ margin: '4px 0 0', color: '#475569', fontSize: '13.5px' }}>
            Inspect proposed MCP &amp; assistant writes, override INR prices/amounts before execution, or reject proposals within their 24h TTL.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={() => void loadActions(statusFilter)}
          style={{
            padding: '9px 14px',
            borderRadius: '8px',
            border: '1px solid #CBD5E1',
            backgroundColor: '#F8FAFC',
            color: '#0F172A',
            fontSize: '13.5px',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
          }}
        >
          {loading ? 'Refreshing…' : 'Refresh Inbox'}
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
                border: active ? '1px solid #7459D9' : '1px solid #CBD5E1',
                backgroundColor: active ? '#7459D9' : '#FFFFFF',
                color: active ? '#FFFFFF' : '#334155',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {tab}
              {tab === 'PENDING' && pendingCount > 0 ? ` (${pendingCount})` : ''}
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div
          role="alert"
          style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #FCA5A5',
            color: '#991B1B',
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
            backgroundColor: '#ECFDF5',
            border: '1px solid #6EE7B7',
            color: '#065F46',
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
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
            color: '#475569',
          }}
        >
          Loading HITL proposals…
        </div>
      ) : actions.length === 0 ? (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '36px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '18px', fontWeight: 700 }}>
            No {statusFilter !== 'ALL' ? statusFilter.toLowerCase() : ''} agent actions
          </h2>
          <p style={{ margin: 0, color: '#64748B', fontSize: '14px' }}>
            When an MCP client or the In-App AI Assistant proposes a write action, it appears here for your review.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {actions.map((item) => {
            const isPending = item.status === 'PENDING';
            const isBusy = busyId === item.id;
            const countdown = formatCountdown(item.expiresAt, nowMs);
            const staleWarning = staleDigestWarnings[item.id];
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
                  backgroundColor: '#FFFFFF',
                  border:
                    staleWarning
                      ? '2px solid #D97706'
                      : isPending
                        ? '2px solid #F59E0B'
                        : '1px solid #CBD5E1',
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
                        backgroundColor: '#F3EFFF',
                        color: '#5B3FC0',
                        border: '1px solid #C4B5FD',
                      }}
                    >
                      {item.kind}
                    </span>

                    <span
                      style={{
                        padding: '3px 10px',
                        borderRadius: '999px',
                        fontSize: '11.5px',
                        fontWeight: 800,
                        backgroundColor:
                          item.status === 'EXECUTED'
                            ? '#ECFDF5'
                            : item.status === 'PENDING'
                              ? '#FFFBEB'
                              : item.status === 'REJECTED' || item.status === 'FAILED'
                                ? '#FEF2F2'
                                : '#F1F5F9',
                        color:
                          item.status === 'EXECUTED'
                            ? '#047857'
                            : item.status === 'PENDING'
                              ? '#B45309'
                              : item.status === 'REJECTED' || item.status === 'FAILED'
                                ? '#B91C1C'
                                : '#475569',
                      }}
                    >
                      {item.status}
                    </span>

                    {item.clientName && (
                      <span style={{ fontSize: '12.5px', color: '#475569', fontWeight: 600 }}>
                        via <strong>{item.clientName}</strong>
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
                          ? '#FEF2F2'
                          : '#FFFBEB'
                        : '#F8FAFC',
                      color: isPending
                        ? countdown.expired || countdown.urgent
                          ? '#B91C1C'
                          : '#92400E'
                        : '#64748B',
                    }}
                  >
                    {isPending
                      ? `⏱ ${countdown.label}`
                      : `Created ${new Date(item.createdAt).toLocaleString('en-IN')}`}
                  </div>
                </div>

                {/* Summary & Target Links */}
                <div>
                  <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 800, color: '#0F172A' }}>
                    {item.summary}
                  </h2>
                  <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                    SHA-256 Digest: <code>{item.payloadDigest}</code>
                    {item.targetListingId && (
                      <>
                        {' · '}
                        <Link
                          href={`/listing/${item.targetListingId}`}
                          style={{ color: '#5B3FC0', fontWeight: 700 }}
                        >
                          Target Listing →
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
                      backgroundColor: '#FFFBEB',
                      border: '2px solid #D97706',
                      borderRadius: '10px',
                      padding: '12px 14px',
                      color: '#78350F',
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
                    Proposed Payload &amp; Live Override Diff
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
                      backgroundColor: '#FEF2F2',
                      color: '#B91C1C',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    Execution Error: {item.errorMessage}
                  </div>
                )}

                {item.resultSummary && (
                  <div style={{ fontSize: '13px', color: '#334155' }}>
                    Outcome: <strong>{item.resultSummary}</strong>
                  </div>
                )}

                {/* Editable Overrides & Approve/Reject Controls for PENDING actions */}
                {isPending && (
                  <div
                    style={{
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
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
                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700 }}>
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
                            border: '1px solid #CBD5E1',
                            fontSize: '13.5px',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700 }}>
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
                            border: '1px solid #CBD5E1',
                            fontSize: '13.5px',
                            backgroundColor: '#FFFFFF',
                          }}
                        />
                      </label>

                      <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700 }}>
                        Approval Note / Reject Reason
                        <input
                          type="text"
                          maxLength={500}
                          value={draft.note || draft.rejectReason}
                          onChange={(e) =>
                            updateDraft(item.id, {
                              note: e.target.value,
                              rejectReason: e.target.value,
                            })
                          }
                          placeholder="Optional note or rejection reason"
                          style={{
                            padding: '8px 10px',
                            borderRadius: '8px',
                            border: '1px solid #CBD5E1',
                            fontSize: '13.5px',
                            backgroundColor: '#FFFFFF',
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
                          backgroundColor: countdown.expired ? '#94A3B8' : '#047857',
                          color: '#FFFFFF',
                          fontSize: '13.5px',
                          fontWeight: 800,
                          cursor: isBusy || countdown.expired ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isBusy
                          ? 'Executing…'
                          : priceChanged || amountChanged
                            ? 'Approve with Override & Execute'
                            : 'Approve & Execute'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleReject(item)}
                        style={{
                          padding: '9px 16px',
                          borderRadius: '9px',
                          border: '1px solid #FCA5A5',
                          backgroundColor: '#FEF2F2',
                          color: '#B91C1C',
                          fontSize: '13.5px',
                          fontWeight: 800,
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        Reject Proposal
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
  );
}
