'use client';

import type {
  ListingModerationAction,
  ModeKey,
  ModerationQueueFilterKind,
  ModerationQueueItemDto,
} from '@sellox/contracts';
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
import { DuplicatePhotoClusterViewer } from './DuplicatePhotoClusterViewer';
import {
  MODERATION_REASON_TEMPLATES,
  prioritizeModerationQueue,
  type DuplicatePhotoDiffMatch,
} from './moderationWorkbenchModel';

const QUEUE_FILTER_TABS: readonly {
  readonly value: ModerationQueueFilterKind;
  readonly label: string;
}[] = [
  { value: 'ALL', label: 'All Queued' },
  { value: 'REPORTED', label: 'Reported' },
  { value: 'PENDING_REVIEW', label: 'Pending Review' },
  { value: 'HIGH_RISK', label: 'High Risk' },
];

const MODE_OPTIONS: readonly { readonly value: ModeKey; readonly label: string }[] = [
  { value: 'all', label: 'All Modes' },
  { value: 'real_estate', label: 'Real Estate' },
  { value: 'motors', label: 'Motors' },
  { value: 'gadgets', label: 'Gadgets' },
  { value: 'appliances', label: 'Appliances' },
  { value: 'furniture', label: 'Furniture' },
  { value: 'fashion', label: 'Fashion' },
  { value: 'hobbies', label: 'Hobbies' },
  { value: 'pets', label: 'Pets' },
  { value: 'commercial', label: 'Commercial' },
  { value: 'free', label: 'Free' },
];

const SUSPEND_DURATION_OPTIONS: readonly {
  readonly value: string;
  readonly label: string;
  readonly days: number | null;
}[] = [
  { value: '7', label: '7 days (Tier 3 Temp)', days: 7 },
  { value: '14', label: '14 days (Tier 3 Temp)', days: 14 },
  { value: '30', label: '30 days (Tier 3 Temp)', days: 30 },
  { value: 'permanent', label: 'Permanent Ban (Tier 4)', days: null },
];

function extractSourcePhashHex(item: ModerationQueueItemDto | undefined): string {
  if (!item) {
    return '0000000000000000';
  }
  for (const sig of item.riskSignals) {
    const candidate = sig.details['pHashHex'];
    if (typeof candidate === 'string' && /^[0-9a-fA-F]{16}$/.test(candidate)) {
      return candidate;
    }
  }
  return '0000000000000000';
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return '—';
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return iso;
  }
  return parsed.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export interface ModerationQueueWorkbenchProps {
  readonly actor?: AdminActorIdentity | null;
  readonly items?: readonly ModerationQueueItemDto[];
  readonly selectedListingPhashHex?: string;
  readonly duplicateMatches?: readonly DuplicatePhotoDiffMatch[];
  readonly liveFetch?: boolean;
}

export function ModerationQueueWorkbench({
  actor,
  items: initialItems,
  selectedListingPhashHex,
  duplicateMatches = [],
  liveFetch = initialItems === undefined,
}: ModerationQueueWorkbenchProps) {
  const [filterKind, setFilterKind] = useState<ModerationQueueFilterKind>('ALL');
  const [modeFilter, setModeFilter] = useState<ModeKey | 'all'>('all');
  const [queueItems, setQueueItems] = useState<ModerationQueueItemDto[]>(
    initialItems ? [...initialItems] : [],
  );
  const [selectedListingId, setSelectedListingId] = useState<string | null>(
    initialItems?.[0]?.listing.id ?? null,
  );
  const [loading, setLoading] = useState<boolean>(liveFetch);
  const [submittingAction, setSubmittingAction] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [accessToken, setAccessToken] = useState<string>('');
  const [tokenInput, setTokenInput] = useState<string>('');
  const [showTokenBar, setShowTokenBar] = useState<boolean>(false);

  const [reasonCode, setReasonCode] = useState<string>(
    MODERATION_REASON_TEMPLATES[0].code,
  );
  const [moderatorNote, setModeratorNote] = useState<string>('');
  const [suspendDuration, setSuspendDuration] = useState<string>('14');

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
    // Live mode relies on the API bearer token for RBAC; keep UI accessible
    // so operators can paste their Bearer token and load the live queue.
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

  const loadQueue = useCallback(async () => {
    if (!liveFetch) {
      return;
    }
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiClient.getModerationQueue({
        filter: filterKind,
        ...(modeFilter !== 'all' ? { mode: modeFilter } : {}),
        limit: 50,
      });
      setQueueItems(result.items);
      setSelectedListingId((prev) => {
        if (prev && result.items.some((item) => item.listing.id === prev)) {
          return prev;
        }
        return result.items[0]?.listing.id ?? null;
      });
    } catch (err) {
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(`${err.status} ${err.code}: ${err.message}`);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load moderation queue.');
      }
    } finally {
      setLoading(false);
    }
  }, [apiClient, filterKind, modeFilter, liveFetch]);

  useEffect(() => {
    if (liveFetch) {
      void loadQueue();
    }
  }, [liveFetch, loadQueue]);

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

  const ranked = prioritizeModerationQueue(queueItems, {
    kind: filterKind,
    ...(modeFilter !== 'all' ? { mode: modeFilter } : {}),
  });
  const activeCase =
    ranked.find((item) => item.listing.id === selectedListingId) ?? ranked[0];
  const activePhashHex =
    selectedListingPhashHex ?? extractSourcePhashHex(activeCase);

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
        ? 'Operator bearer token updated. Refreshing moderation queue...'
        : 'Operator bearer token cleared.',
    );
  };

  const handleModerateListing = async (action: ListingModerationAction) => {
    if (!activeCase) {
      return;
    }
    setSubmittingAction(action);
    setErrorMessage(null);
    setNoticeMessage(null);

    const trimmedNote = moderatorNote.trim();
    const resolveReportIds = activeCase.openReports.map((r) => r.id);

    try {
      const response = await apiClient.moderateListing(activeCase.listing.id, {
        action,
        reasonCode,
        ...(trimmedNote.length > 0 ? { note: trimmedNote } : {}),
        ...(resolveReportIds.length > 0 ? { resolveReportIds } : {}),
      });
      setNoticeMessage(
        `${action} applied to ${activeCase.listing.publicCode} → status ${response.newStatus} (Audit #${response.moderationActionId.slice(0, 8)}).`,
      );
      setModeratorNote('');
      if (liveFetch) {
        await loadQueue();
      }
    } catch (err) {
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(
          `Moderation action ${action} failed (${err.status} ${err.code}): ${err.message}`,
        );
      } else if (err instanceof Error) {
        setErrorMessage(`Moderation action ${action} failed: ${err.message}`);
      } else {
        setErrorMessage(`Moderation action ${action} failed.`);
      }
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleUserEnforcement = async (
    action: 'WARN_USER' | 'SUSPEND_USER' | 'UNSUSPEND_USER',
  ) => {
    if (!activeCase) {
      return;
    }
    setSubmittingAction(action);
    setErrorMessage(null);
    setNoticeMessage(null);

    const selectedDuration = SUSPEND_DURATION_OPTIONS.find(
      (opt) => opt.value === suspendDuration,
    );
    const trimmedNote = moderatorNote.trim();
    const templateLabel =
      MODERATION_REASON_TEMPLATES.find((t) => t.code === reasonCode)?.label ??
      reasonCode;
    const reasonText =
      trimmedNote.length >= 3 ? trimmedNote : `${reasonCode}: ${templateLabel}`;

    try {
      const response = await apiClient.suspendUser(activeCase.seller.id, {
        action,
        reason: reasonText,
        reasonCode,
        ...(action === 'SUSPEND_USER'
          ? { durationDays: selectedDuration ? selectedDuration.days : 14 }
          : {}),
      });
      setNoticeMessage(
        `${action} applied to seller ${activeCase.seller.displayName} → status ${response.status} (Audit #${response.moderationActionId.slice(0, 8)}).`,
      );
      setModeratorNote('');
      if (liveFetch) {
        await loadQueue();
      }
    } catch (err) {
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(
          `User enforcement ${action} failed (${err.status} ${err.code}): ${err.message}`,
        );
      } else if (err instanceof Error) {
        setErrorMessage(`User enforcement ${action} failed: ${err.message}`);
      } else {
        setErrorMessage(`User enforcement ${action} failed.`);
      }
    } finally {
      setSubmittingAction(null);
    }
  };

  const primaryApproveAction: ListingModerationAction =
    activeCase &&
    (activeCase.listing.status === 'REMOVED' ||
      activeCase.listing.status === 'REJECTED')
      ? 'RESTORE'
      : 'APPROVE';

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
            Priority Moderation Queue &amp; Case Inspector
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
            Ranked deterministically by <code>Q10a</code>:{' '}
            <code>riskScore*2 + openReports*25 + LEAST(ageHours*3, 120)</code>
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
            onClick={() => void loadQueue()}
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
            {loading ? 'Refreshing...' : 'Refresh Queue'}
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
        aria-label="Moderation Queue Filters"
        style={{
          padding: '14px 16px',
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8' }}>
            FILTER:
          </span>
          {QUEUE_FILTER_TABS.map((tab) => {
            const active = filterKind === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilterKind(tab.value)}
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
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '12px',
            color: '#94A3B8',
            fontWeight: 700,
          }}
        >
          <span>MODE:</span>
          <select
            value={modeFilter}
            onChange={(e) => setModeFilter(e.target.value as ModeKey | 'all')}
            aria-label="Filter queue by mode"
            style={{
              padding: '7px 10px',
              borderRadius: '8px',
              border: '1px solid #334155',
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              fontSize: '12px',
            }}
          >
            {MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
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
          Loading live moderation queue ({filterKind})...
        </div>
      ) : ranked.length === 0 ? (
        <div
          style={{
            padding: '24px',
            borderRadius: '12px',
            backgroundColor: '#064E3B',
            border: '1px solid #10B981',
            color: '#D1FAE5',
            fontWeight: 600,
          }}
        >
          Inbox Zero — All reports &amp; risk flags reviewed!
        </div>
      ) : (
        <>
          <section
            aria-label="Prioritized Moderation Queue Table"
            style={{
              borderRadius: '12px',
              backgroundColor: '#1E293B',
              border: '1px solid #334155',
              overflowX: 'auto',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: '#0F172A',
                    textAlign: 'left',
                    color: '#94A3B8',
                  }}
                >
                  <th style={{ padding: '12px 16px' }}>Priority &amp; Risk</th>
                  <th style={{ padding: '12px 16px' }}>Listing</th>
                  <th style={{ padding: '12px 16px' }}>Mode / Locality</th>
                  <th style={{ padding: '12px 16px' }}>Risk Signals</th>
                  <th style={{ padding: '12px 16px' }}>Reports</th>
                  <th style={{ padding: '12px 16px' }}>Seller Trust &amp; Strikes</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((item) => {
                  const isSelected = activeCase?.listing.id === item.listing.id;
                  return (
                    <tr
                      key={item.listing.id}
                      onClick={() => setSelectedListingId(item.listing.id)}
                      style={{
                        borderTop: '1px solid #334155',
                        backgroundColor: isSelected ? '#0F172A' : 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 'fit-content',
                              padding: '3px 8px',
                              borderRadius: '6px',
                              backgroundColor:
                                item.riskLevel === 'HIGH'
                                  ? '#7F1D1D'
                                  : item.riskLevel === 'MEDIUM'
                                    ? '#78350F'
                                    : '#1E3A8A',
                              color: '#F8FAFC',
                              fontSize: '12px',
                            }}
                          >
                            {item.priorityScore.toFixed(0)} pts ({item.riskLevel})
                          </span>
                          <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                            Risk Score: {item.highestRiskScore}/100
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div
                          style={{
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>
                            {item.listing.publicCode} · {item.listing.title}
                          </span>
                          {item.hasOpenAppeal ? (
                            <span
                              style={{
                                padding: '2px 7px',
                                borderRadius: '999px',
                                backgroundColor: '#4C1D95',
                                border: '1px solid #8B5CF6',
                                color: '#DDD6FE',
                                fontSize: '10px',
                                fontWeight: 700,
                              }}
                            >
                              OPEN APPEAL
                            </span>
                          ) : null}
                        </div>
                        <div style={{ fontSize: '12px', color: '#94A3B8', marginTop: '2px' }}>
                          ₹{item.listing.priceInr.toLocaleString('en-IN')} ·{' '}
                          {item.listing.status} · Queued {formatDateTime(item.queuedSince)}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div>{item.listing.modeKey}</div>
                        <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                          {item.listing.localityName}, {item.listing.district}
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        {item.riskSignals.length === 0 ? (
                          <span style={{ fontSize: '12px', color: '#64748B' }}>None</span>
                        ) : (
                          item.riskSignals.map((sig) => (
                            <span
                              key={sig.id}
                              style={{
                                display: 'inline-block',
                                marginRight: '6px',
                                marginBottom: '4px',
                                padding: '2px 6px',
                                borderRadius: '4px',
                                backgroundColor: '#334155',
                                fontSize: '11px',
                                fontWeight: 600,
                              }}
                            >
                              {sig.signalType} ({sig.score})
                            </span>
                          ))
                        )}
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 'fit-content',
                              padding: '2px 7px',
                              borderRadius: '6px',
                              backgroundColor:
                                item.openReportCount > 0 ? '#7F1D1D' : '#1E293B',
                              color: item.openReportCount > 0 ? '#FECACA' : '#94A3B8',
                              fontSize: '11px',
                              fontWeight: 700,
                            }}
                          >
                            {item.openReportCount} Open
                          </span>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 'fit-content',
                              padding: '2px 7px',
                              borderRadius: '6px',
                              backgroundColor:
                                item.verifiedReportCount > 0 ? '#78350F' : '#0F172A',
                              color:
                                item.verifiedReportCount > 0 ? '#FDE68A' : '#94A3B8',
                              fontSize: '11px',
                              fontWeight: 600,
                            }}
                          >
                            {item.verifiedReportCount} Verified
                          </span>
                        </div>
                      </td>
                      <td style={{ padding: '12px 16px' }}>
                        <div style={{ fontWeight: 600 }}>
                          {item.seller.displayName}{' '}
                          <span style={{ fontSize: '11px', color: '#94A3B8' }}>
                            ({item.seller.status})
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '12px',
                            color: '#94A3B8',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            marginTop: '2px',
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>Trust {item.seller.trustScore}/100</span>
                          <span
                            style={{
                              padding: '1px 6px',
                              borderRadius: '4px',
                              backgroundColor:
                                item.seller.strikeCount60d >= 2
                                  ? '#7F1D1D'
                                  : item.seller.strikeCount60d === 1
                                    ? '#78350F'
                                    : '#0F172A',
                              color:
                                item.seller.strikeCount60d >= 2
                                  ? '#FECACA'
                                  : item.seller.strikeCount60d === 1
                                    ? '#FDE68A'
                                    : '#94A3B8',
                              fontWeight: 700,
                              fontSize: '11px',
                            }}
                          >
                            Strikes (60d): {item.seller.strikeCount60d}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </section>

          {activeCase ? (
            <>
              {activeCase.openReports.length > 0 ? (
                <section
                  aria-label="Open User Reports for Active Case"
                  style={{
                    padding: '16px 20px',
                    borderRadius: '12px',
                    backgroundColor: '#1E293B',
                    border: '1px solid #334155',
                  }}
                >
                  <h3 style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 700 }}>
                    Open Reports ({activeCase.openReports.length}) ·{' '}
                    {activeCase.listing.publicCode}
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {activeCase.openReports.map((rep) => (
                      <div
                        key={rep.id}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          backgroundColor: '#0F172A',
                          border: '1px solid #334155',
                          fontSize: '12px',
                        }}
                      >
                        <div style={{ fontWeight: 700, color: '#FCA5A5' }}>
                          {rep.reason} · {rep.status} ·{' '}
                          <span style={{ color: '#94A3B8', fontWeight: 400 }}>
                            {formatDateTime(rep.createdAt)}
                          </span>
                        </div>
                        {rep.details ? (
                          <div style={{ marginTop: '4px', color: '#E2E8F0' }}>
                            {rep.details}
                          </div>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <DuplicatePhotoClusterViewer
                sourcePublicCode={activeCase.listing.publicCode}
                sourceTitle={activeCase.listing.title}
                sourceSellerName={activeCase.seller.displayName}
                sourcePhashHex={activePhashHex}
                matches={duplicateMatches}
              />

              <section
                aria-labelledby="one-click-moderate-heading"
                style={{
                  padding: '20px',
                  borderRadius: '12px',
                  backgroundColor: '#1E293B',
                  border: '1px solid #334155',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '16px',
                }}
              >
                <div>
                  <h3
                    id="one-click-moderate-heading"
                    style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}
                  >
                    Reason-Coded Listing Decision &amp; Tier 1–4 User Enforcement
                  </h3>
                  <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94A3B8' }}>
                    Active Case: <strong>{activeCase.listing.publicCode}</strong> (
                    {activeCase.listing.title}) · Seller:{' '}
                    <strong>{activeCase.seller.displayName}</strong> · Strikes (60d):{' '}
                    <strong>{activeCase.seller.strikeCount60d}</strong>
                  </p>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                    gap: '12px',
                  }}
                >
                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#CBD5E1' }}>
                      Reason Code
                    </span>
                    <select
                      value={reasonCode}
                      onChange={(e) => setReasonCode(e.target.value)}
                      disabled={submittingAction !== null}
                      aria-label="Moderation reason code"
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        backgroundColor: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: '13px',
                      }}
                    >
                      {MODERATION_REASON_TEMPLATES.map((tpl) => (
                        <option key={tpl.code} value={tpl.code}>
                          {tpl.code} — {tpl.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#CBD5E1' }}>
                      Optional Audit Note / Enforcement Reason
                    </span>
                    <input
                      type="text"
                      value={moderatorNote}
                      onChange={(e) => setModeratorNote(e.target.value)}
                      disabled={submittingAction !== null}
                      placeholder="Add evidence note for immutable audit trail..."
                      aria-label="Moderator audit note"
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        backgroundColor: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: '13px',
                      }}
                    />
                  </label>

                  <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <span style={{ fontSize: '12px', fontWeight: 700, color: '#CBD5E1' }}>
                      Seller Suspension Duration
                    </span>
                    <select
                      value={suspendDuration}
                      onChange={(e) => setSuspendDuration(e.target.value)}
                      disabled={submittingAction !== null}
                      aria-label="Seller suspension duration"
                      style={{
                        padding: '9px 12px',
                        borderRadius: '8px',
                        border: '1px solid #475569',
                        backgroundColor: '#0F172A',
                        color: '#F8FAFC',
                        fontSize: '13px',
                      }}
                    >
                      {SUSPEND_DURATION_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '10px',
                    paddingTop: '6px',
                    borderTop: '1px solid #334155',
                  }}
                >
                  <button
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => void handleModerateListing(primaryApproveAction)}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor:
                        submittingAction !== null ? '#334155' : '#059669',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: submittingAction !== null ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submittingAction === primaryApproveAction
                      ? 'Submitting...'
                      : primaryApproveAction === 'RESTORE'
                        ? 'Restore Listing'
                        : 'Approve / Restore'}
                  </button>

                  <button
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => void handleModerateListing('REJECT')}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: '1px solid #D97706',
                      backgroundColor:
                        submittingAction !== null ? '#334155' : '#78350F',
                      color: '#FDE68A',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: submittingAction !== null ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submittingAction === 'REJECT' ? 'Submitting...' : 'Reject'}
                  </button>

                  <button
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => void handleModerateListing('REMOVE')}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: 'none',
                      backgroundColor:
                        submittingAction !== null ? '#334155' : '#DC2626',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: submittingAction !== null ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submittingAction === 'REMOVE'
                      ? 'Submitting...'
                      : 'Remove Listing (+1 Strike)'}
                  </button>

                  <button
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => void handleUserEnforcement('WARN_USER')}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: '1px solid #F59E0B',
                      backgroundColor:
                        submittingAction !== null ? '#334155' : '#451A03',
                      color: '#FDE68A',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: submittingAction !== null ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submittingAction === 'WARN_USER'
                      ? 'Submitting...'
                      : 'Warn Seller'}
                  </button>

                  <button
                    type="button"
                    disabled={submittingAction !== null}
                    onClick={() => void handleUserEnforcement('SUSPEND_USER')}
                    style={{
                      padding: '9px 16px',
                      borderRadius: '8px',
                      border: '1px solid #EF4444',
                      backgroundColor:
                        submittingAction !== null ? '#334155' : '#7F1D1D',
                      color: '#FECACA',
                      fontWeight: 700,
                      fontSize: '12px',
                      cursor: submittingAction !== null ? 'not-allowed' : 'pointer',
                    }}
                  >
                    {submittingAction === 'SUSPEND_USER'
                      ? 'Submitting...'
                      : 'Suspend Seller'}
                  </button>

                  {activeCase.seller.status === 'SUSPENDED' ? (
                    <button
                      type="button"
                      disabled={submittingAction !== null}
                      onClick={() => void handleUserEnforcement('UNSUSPEND_USER')}
                      style={{
                        padding: '9px 16px',
                        borderRadius: '8px',
                        border: '1px solid #10B981',
                        backgroundColor:
                          submittingAction !== null ? '#334155' : '#064E3B',
                        color: '#A7F3D0',
                        fontWeight: 700,
                        fontSize: '12px',
                        cursor:
                          submittingAction !== null ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {submittingAction === 'UNSUSPEND_USER'
                        ? 'Submitting...'
                        : 'Unsuspend Seller'}
                    </button>
                  ) : null}
                </div>
              </section>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
