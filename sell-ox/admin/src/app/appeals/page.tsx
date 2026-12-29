'use client';

import type { AppealStatus, ModerationAppealDto } from '@sellox/contracts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdminApiHttpError,
  createAdminApiClient,
} from '../../lib/apiClient';
import {
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';
import {
  ADMIN_TOKEN_STORAGE_KEY,
  decodeActorFromBearerToken,
} from '../../lib/operatorSession';
import { evaluateAppealDecisionGate } from './appealsModel';

type AppealStatusFilter = 'ALL' | AppealStatus;

const APPEAL_STATUS_FILTERS: readonly {
  readonly value: AppealStatusFilter;
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'All Appeals' },
  { value: 'SUBMITTED', label: 'Submitted' },
  { value: 'IN_REVIEW', label: 'In Review' },
  { value: 'UPHELD', label: 'Upheld' },
  { value: 'OVERTURNED', label: 'Overturned' },
];

const APPEAL_REASON_CODES = [
  { code: 'INVOICE_VERIFIED', label: 'Ownership / invoice evidence verified' },
  { code: 'FALSE_POSITIVE_RESTORE', label: 'False positive auto-quarantine or moderation' },
  { code: 'KYC_CLEARED_BY_ADMIN', label: 'KYC / identity cleared by Admin' },
  { code: 'POLICY_VIOLATION_CONFIRMED', label: 'Original policy violation confirmed' },
  { code: 'SCAM_EVIDENCE_UPHELD', label: 'Fraud / scam indicators upheld' },
] as const;

function formatDateTime(value: string | null | undefined): string {
  if (!value) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function statusBadgeStyle(status: AppealStatus): {
  readonly backgroundColor: string;
  readonly color: string;
  readonly border: string;
} {
  switch (status) {
    case 'OVERTURNED':
      return {
        backgroundColor: '#064E3B',
        color: '#A7F3D0',
        border: '1px solid #059669',
      };
    case 'UPHELD':
      return {
        backgroundColor: '#7F1D1D',
        color: '#FECACA',
        border: '1px solid #DC2626',
      };
    case 'IN_REVIEW':
      return {
        backgroundColor: '#1E3A8A',
        color: '#BFDBFE',
        border: '1px solid #3B82F6',
      };
    case 'SUBMITTED':
      return {
        backgroundColor: '#451A03',
        color: '#FDE68A',
        border: '1px solid #D97706',
      };
  }
}

export interface AppealsWorkbenchViewProps {
  readonly actor?: AdminActorIdentity | null;
  readonly appeals?: readonly ModerationAppealDto[];
  readonly liveFetch?: boolean;
}

export function AppealsWorkbenchView({
  actor,
  appeals: initialAppeals,
  liveFetch = initialAppeals === undefined,
}: AppealsWorkbenchViewProps) {
  const [statusFilter, setStatusFilter] = useState<AppealStatusFilter>('ALL');
  const [appeals, setAppeals] = useState<ModerationAppealDto[]>(
    initialAppeals ? [...initialAppeals] : [],
  );
  const [loading, setLoading] = useState<boolean>(liveFetch);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [accessToken, setAccessToken] = useState<string>('');
  const [tokenInput, setTokenInput] = useState<string>('');
  const [showTokenBar, setShowTokenBar] = useState<boolean>(false);

  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [reasonCodeById, setReasonCodeById] = useState<Record<string, string>>({});

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    const stored = window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) ?? '';
    if (stored.trim().length > 0) {
      setAccessToken(stored.trim());
      setTokenInput(stored.trim());
    }
  }, []);

  const resolvedActor = useMemo<AdminActorIdentity | null>(() => {
    if (actor !== undefined) {
      return actor;
    }
    const decoded = decodeActorFromBearerToken(accessToken);
    if (decoded) {
      return decoded;
    }
    return {
      userId: '00000000-0000-4000-8000-000000000000',
      displayName: 'Operator Session',
      role: 'MODERATOR',
    };
  }, [actor, accessToken]);

  const access = evaluateAdminAccess(resolvedActor);

  const apiClient = useMemo(
    () =>
      createAdminApiClient({
        accessToken: () => accessToken.trim() || null,
      }),
    [accessToken],
  );

  const loadAppeals = useCallback(async () => {
    if (!liveFetch) {
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiClient.getAppeals({
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
        limit: 50,
      });
      setAppeals(result.items);
    } catch (err) {
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(`${err.status} ${err.code}: ${err.message}`);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load moderation appeals.');
      }
    } finally {
      setLoading(false);
    }
  }, [apiClient, statusFilter, liveFetch]);

  useEffect(() => {
    if (liveFetch) {
      void loadAppeals();
    }
  }, [liveFetch, loadAppeals]);

  if (!access.allowed) {
    return (
      <div
        role="alert"
        style={{
          padding: '24px',
          borderRadius: '12px',
          backgroundColor: '#450A0A',
          border: '1px solid #DC2626',
          color: '#FECACA',
        }}
      >
        <strong>
          {access.statusCode} {access.code}:
        </strong>{' '}
        {access.reason}
      </div>
    );
  }

  const visibleAppeals =
    statusFilter === 'ALL'
      ? appeals
      : appeals.filter((item) => item.status === statusFilter);

  const handleSaveToken = () => {
    const trimmed = tokenInput.trim();
    setAccessToken(trimmed);
    if (typeof window !== 'undefined') {
      if (trimmed.length > 0) {
        window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, trimmed);
      } else {
        window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
      }
    }
    setShowTokenBar(false);
    setNoticeMessage(
      trimmed.length > 0
        ? 'Operator bearer token updated. Refreshing appeals...'
        : 'Operator bearer token cleared.',
    );
  };

  const handleDecide = async (
    appeal: ModerationAppealDto,
    decision: 'UPHELD' | 'OVERTURNED',
  ) => {
    setBusyId(appeal.id);
    setErrorMessage(null);
    setNoticeMessage(null);

    const decisionNote = noteById[appeal.id]?.trim() ?? '';
    const defaultReason =
      decision === 'OVERTURNED'
        ? 'FALSE_POSITIVE_RESTORE'
        : 'POLICY_VIOLATION_CONFIRMED';
    const selectedReasonCode = reasonCodeById[appeal.id] ?? defaultReason;

    try {
      const updated = await apiClient.decideAppeal(appeal.id, {
        decision,
        reasonCode: selectedReasonCode,
        decisionNote:
          decisionNote.length > 0
            ? decisionNote
            : decision === 'OVERTURNED'
              ? 'Appeal overturned and target restored.'
              : 'Original moderation action upheld after review.',
        ...(appeal.version !== undefined
          ? { expectedVersion: appeal.version }
          : {}),
      });
      setNoticeMessage(
        `Appeal #${appeal.id.slice(0, 8)} marked ${updated.status} (${selectedReasonCode}).`,
      );
      setNoteById((prev) => {
        const next = { ...prev };
        delete next[appeal.id];
        return next;
      });
      if (liveFetch) {
        await loadAppeals();
      } else {
        setAppeals((prev) =>
          prev.map((row) => (row.id === updated.id ? updated : row)),
        );
      }
    } catch (err) {
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(
          `Appeal decision failed (${err.status} ${err.code}): ${err.message}`,
        );
      } else if (err instanceof Error) {
        setErrorMessage(`Appeal decision failed: ${err.message}`);
      } else {
        setErrorMessage('Failed to submit appeal decision.');
      }
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
            Moderation Appeals Workbench (Strict 4-Eyes Rule)
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
            7-day submission window · Self-adjudication blocked when{' '}
            <code>originalModeratorId === actorId</code> (system auto-quarantines
            have <code>originalModeratorId === null</code> and can be reviewed by
            any moderator/admin) · Tier 4 overturns gated to <code>ADMIN</code>
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => setShowTokenBar((prev) => !prev)}
            style={{
              padding: '8px 12px',
              borderRadius: '8px',
              border: '1px solid #334155',
              backgroundColor: '#0F172A',
              color: '#CBD5E1',
              fontSize: '12px',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            {accessToken ? 'Operator Token Set' : 'Set Operator Token'}
          </button>

          <button
            type="button"
            onClick={() => void loadAppeals()}
            disabled={loading}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #0284C7',
              backgroundColor: '#0369A1',
              color: '#F8FAFC',
              fontSize: '12px',
              fontWeight: 700,
              cursor: loading ? 'wait' : 'pointer',
            }}
          >
            {loading ? 'Refreshing...' : 'Refresh Appeals'}
          </button>
        </div>
      </div>

      {showTokenBar ? (
        <section
          aria-label="Operator API Token Configuration"
          style={{
            padding: '14px 16px',
            borderRadius: '10px',
            backgroundColor: '#1E293B',
            border: '1px solid #334155',
            display: 'flex',
            gap: '10px',
            alignItems: 'center',
            flexWrap: 'wrap',
          }}
        >
          <input
            type="password"
            value={tokenInput}
            onChange={(e) => setTokenInput(e.target.value)}
            placeholder="Paste MODERATOR / ADMIN Bearer JWT..."
            aria-label="Operator Bearer JWT"
            style={{
              flex: '1 1 300px',
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #475569',
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              fontSize: '13px',
            }}
          />
          <button
            type="button"
            onClick={handleSaveToken}
            style={{
              padding: '9px 14px',
              borderRadius: '8px',
              border: 'none',
              backgroundColor: '#0284C7',
              color: '#FFFFFF',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            Save &amp; Reload
          </button>
        </section>
      ) : null}

      <section
        aria-label="Appeals Status Filters"
        style={{
          padding: '14px 16px',
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8' }}>
          STATUS:
        </span>
        {APPEAL_STATUS_FILTERS.map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              style={{
                padding: '7px 12px',
                borderRadius: '8px',
                border: active ? '1px solid #38BDF8' : '1px solid #334155',
                backgroundColor: active ? '#0C4A6E' : '#0F172A',
                color: active ? '#E0F2FE' : '#CBD5E1',
                fontSize: '12px',
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </section>

      {noticeMessage ? (
        <div
          role="status"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: '#064E3B',
            border: '1px solid #059669',
            color: '#A7F3D0',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {noticeMessage}
        </div>
      ) : null}

      {errorMessage ? (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            borderRadius: '10px',
            backgroundColor: '#450A0A',
            border: '1px solid #DC2626',
            color: '#FECACA',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          {errorMessage}
        </div>
      ) : null}

      {loading ? (
        <div
          style={{
            padding: '32px',
            borderRadius: '12px',
            backgroundColor: '#1E293B',
            border: '1px solid #334155',
            color: '#94A3B8',
            fontSize: '14px',
            textAlign: 'center',
          }}
        >
          Loading moderation appeals ({statusFilter})...
        </div>
      ) : visibleAppeals.length === 0 ? (
        <div
          style={{
            padding: '32px',
            borderRadius: '12px',
            backgroundColor: '#1E293B',
            border: '1px solid #334155',
            color: '#94A3B8',
            fontSize: '14px',
            textAlign: 'center',
          }}
        >
          No moderation appeals found
          {statusFilter !== 'ALL' ? ` with status ${statusFilter}` : ''}.
        </div>
      ) : (
        visibleAppeals.map((appeal) => {
          const gate = evaluateAppealDecisionGate(appeal, resolvedActor);
          const isBusy = busyId === appeal.id;
          const badge = statusBadgeStyle(appeal.status);
          const isSystemAutoQuarantine = !appeal.originalModeratorId;

          return (
            <article
              key={appeal.id}
              style={{
                padding: '20px',
                borderRadius: '12px',
                backgroundColor: '#1E293B',
                border: '1px solid #334155',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                  <span style={{ fontWeight: 700, fontSize: '15px' }}>
                    Appeal #{appeal.id.slice(0, 8)} ·{' '}
                    {appeal.actionType ?? 'ACTION'} on{' '}
                    {appeal.targetType ?? 'TARGET'}
                  </span>
                  {appeal.isTier4PermanentBan ? (
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: '#7F1D1D',
                        color: '#FECACA',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      TIER 4 PERMANENT BAN
                    </span>
                  ) : null}
                  {isSystemAutoQuarantine ? (
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        backgroundColor: '#1E3A8A',
                        color: '#BFDBFE',
                        fontSize: '11px',
                        fontWeight: 700,
                      }}
                    >
                      SYSTEM AUTO-QUARANTINE
                    </span>
                  ) : null}
                </div>

                <span
                  style={{
                    padding: '3px 8px',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    ...badge,
                  }}
                >
                  {appeal.status}
                </span>
              </div>

              <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                Target: <code>{appeal.targetId ?? '—'}</code> · Appellant:{' '}
                <code>{appeal.appellantId.slice(0, 8)}</code> · Original Moderator:{' '}
                <code>
                  {appeal.originalModeratorId
                    ? appeal.originalModeratorId.slice(0, 8)
                    : 'SYSTEM (null)'}
                </code>{' '}
                · Submitted: {formatDateTime(appeal.createdAt)} · Evidence:{' '}
                {appeal.evidenceMediaIds.length} file
                {appeal.evidenceMediaIds.length === 1 ? '' : 's'}
              </div>

              <p style={{ margin: 0, fontSize: '13px', color: '#E2E8F0' }}>
                &ldquo;{appeal.reasonText}&rdquo;
              </p>

              {appeal.decisionNote ? (
                <div
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: '#0F172A',
                    border: '1px solid #334155',
                    fontSize: '12px',
                    color: '#CBD5E1',
                  }}
                >
                  <strong>Decision Note:</strong> {appeal.decisionNote}
                  {appeal.decidedAt
                    ? ` · Decided ${formatDateTime(appeal.decidedAt)}`
                    : ''}
                </div>
              ) : null}

              {gate.blockMessage ? (
                <div
                  role="status"
                  style={{
                    padding: '10px 12px',
                    borderRadius: '8px',
                    backgroundColor: gate.isFourEyesBlocked
                      ? '#451A03'
                      : '#312E81',
                    border: `1px solid ${gate.isFourEyesBlocked ? '#F59E0B' : '#6366F1'}`,
                    color: '#FDE68A',
                    fontSize: '12px',
                    fontWeight: 600,
                  }}
                >
                  {gate.blockMessage}
                </div>
              ) : null}

              {appeal.status === 'SUBMITTED' || appeal.status === 'IN_REVIEW' ? (
                <div
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '10px',
                    borderTop: '1px solid #334155',
                    paddingTop: '12px',
                  }}
                >
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    <select
                      value={
                        reasonCodeById[appeal.id] ?? APPEAL_REASON_CODES[0].code
                      }
                      onChange={(e) =>
                        setReasonCodeById((prev) => ({
                          ...prev,
                          [appeal.id]: e.target.value,
                        }))
                      }
                      disabled={gate.controlsDisabled || isBusy}
                      aria-label={`Decision reason code for appeal ${appeal.id}`}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        backgroundColor: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    >
                      {APPEAL_REASON_CODES.map((entry) => (
                        <option key={entry.code} value={entry.code}>
                          {entry.code} — {entry.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="text"
                      value={noteById[appeal.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({
                          ...prev,
                          [appeal.id]: e.target.value,
                        }))
                      }
                      disabled={gate.controlsDisabled || isBusy}
                      placeholder="Decision note (required for audit clarity)..."
                      aria-label={`Decision note for appeal ${appeal.id}`}
                      style={{
                        padding: '8px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        backgroundColor: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: '12px',
                      }}
                    />
                  </div>

                  <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      disabled={!gate.canUphold || isBusy}
                      onClick={() => void handleDecide(appeal, 'UPHELD')}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        backgroundColor:
                          gate.canUphold && !isBusy ? '#334155' : '#0F172A',
                        color:
                          gate.canUphold && !isBusy ? '#F8FAFC' : '#64748B',
                        fontWeight: 600,
                        fontSize: '12px',
                        cursor:
                          gate.canUphold && !isBusy ? 'pointer' : 'not-allowed',
                      }}
                    >
                      {isBusy ? 'Submitting...' : 'Uphold Original Action'}
                    </button>

                    <button
                      type="button"
                      disabled={!gate.canOverturn || isBusy}
                      onClick={() => void handleDecide(appeal, 'OVERTURNED')}
                      style={{
                        padding: '8px 14px',
                        borderRadius: '8px',
                        border: 'none',
                        backgroundColor:
                          gate.canOverturn && !isBusy ? '#059669' : '#0F172A',
                        color:
                          gate.canOverturn && !isBusy ? '#FFFFFF' : '#64748B',
                        fontWeight: 700,
                        fontSize: '12px',
                        cursor:
                          gate.canOverturn && !isBusy
                            ? 'pointer'
                            : 'not-allowed',
                      }}
                    >
                      {isBusy
                        ? 'Submitting...'
                        : 'Overturn (Restore Listing/Account)'}
                    </button>
                  </div>
                </div>
              ) : null}
            </article>
          );
        })
      )}
    </div>
  );
}

export default function AppealsPage() {
  return <AppealsWorkbenchView liveFetch />;
}
