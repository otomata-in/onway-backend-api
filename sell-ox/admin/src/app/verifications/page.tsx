'use client';

import type { VerificationStatus } from '@sellox/contracts';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AdminApiHttpError,
  createAdminApiClient,
  type AdminVerificationItemDto,
} from '../../lib/apiClient';

type TypeFilter = 'ALL' | 'GOVT_ID' | 'DEALER_GST';

const STATUS_FILTERS: readonly VerificationStatus[] = [
  'PENDING',
  'VERIFIED',
  'REJECTED',
];

const TYPE_FILTERS: readonly { readonly value: TypeFilter; readonly label: string }[] =
  [
    { value: 'ALL', label: 'All Types' },
    { value: 'GOVT_ID', label: 'Govt ID (DigiLocker / KYC)' },
    { value: 'DEALER_GST', label: 'Dealer GST / RERA' },
  ];

const ADMIN_TOKEN_STORAGE_KEY = 'sellox_admin_access_token';

function readMetadataString(
  metadata: Readonly<Record<string, unknown>>,
  keys: readonly string[],
): string | null {
  for (const key of keys) {
    const val = metadata[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
  }
  return null;
}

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

function statusBadgeStyle(status: VerificationStatus): {
  readonly backgroundColor: string;
  readonly color: string;
  readonly border: string;
} {
  switch (status) {
    case 'VERIFIED':
      return {
        backgroundColor: '#064E3B',
        color: '#A7F3D0',
        border: '1px solid #059669',
      };
    case 'REJECTED':
      return {
        backgroundColor: '#7F1D1D',
        color: '#FECACA',
        border: '1px solid #DC2626',
      };
    case 'PENDING':
      return {
        backgroundColor: '#451A03',
        color: '#FDE68A',
        border: '1px solid #D97706',
      };
  }
}

export default function AdminVerificationsPage() {
  const [statusFilter, setStatusFilter] = useState<VerificationStatus>('PENDING');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [items, setItems] = useState<AdminVerificationItemDto[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);

  const [accessToken, setAccessToken] = useState<string>('');
  const [tokenInput, setTokenInput] = useState<string>('');
  const [showTokenBar, setShowTokenBar] = useState<boolean>(false);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState<string>('');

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

  const apiClient = useMemo(
    () =>
      createAdminApiClient({
        accessToken: () => accessToken.trim() || null,
      }),
    [accessToken],
  );

  const loadVerifications = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const result = await apiClient.listVerifications({
        status: statusFilter,
        ...(typeFilter !== 'ALL' ? { type: typeFilter } : {}),
        limit: 50,
      });
      setItems(result.items);
    } catch (err) {
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(`${err.status} ${err.code}: ${err.message}`);
      } else if (err instanceof Error) {
        setErrorMessage(err.message);
      } else {
        setErrorMessage('Failed to load verification requests.');
      }
    } finally {
      setLoading(false);
    }
  }, [apiClient, statusFilter, typeFilter]);

  useEffect(() => {
    void loadVerifications();
  }, [loadVerifications]);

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
        ? 'Operator bearer token updated. Refreshing queue...'
        : 'Operator bearer token cleared.',
    );
  };

  const handleApprove = async (item: AdminVerificationItemDto) => {
    setBusyId(item.id);
    setErrorMessage(null);
    setNoticeMessage(null);

    const note = noteById[item.id]?.trim();
    const previousItems = items;

    // Optimistic update: remove from current view if filtering by non-VERIFIED status
    if (statusFilter !== 'VERIFIED') {
      setItems((prev) => prev.filter((row) => row.id !== item.id));
    } else {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                status: 'VERIFIED',
                verifiedAt: new Date().toISOString(),
              }
            : row,
        ),
      );
    }

    try {
      await apiClient.approveVerification(
        item.id,
        note && note.length > 0 ? note : undefined,
      );
      setNoticeMessage(
        `Approved ${item.type} verification #${item.id.slice(0, 8)} for ${item.user?.displayName ?? item.userId.slice(0, 8)}.`,
      );
      setNoteById((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      await loadVerifications();
    } catch (err) {
      setItems(previousItems);
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(`Approve failed (${err.status} ${err.code}): ${err.message}`);
      } else if (err instanceof Error) {
        setErrorMessage(`Approve failed: ${err.message}`);
      } else {
        setErrorMessage('Failed to approve verification.');
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (item: AdminVerificationItemDto) => {
    const reason = rejectReason.trim();
    if (reason.length === 0) {
      setErrorMessage('A rejection reason is required before rejecting a KYC request.');
      return;
    }

    setBusyId(item.id);
    setErrorMessage(null);
    setNoticeMessage(null);

    const previousItems = items;

    // Optimistic update
    if (statusFilter !== 'REJECTED') {
      setItems((prev) => prev.filter((row) => row.id !== item.id));
    } else {
      setItems((prev) =>
        prev.map((row) =>
          row.id === item.id
            ? {
                ...row,
                status: 'REJECTED',
                rejectedReason: reason,
              }
            : row,
        ),
      );
    }

    try {
      await apiClient.rejectVerification(item.id, reason);
      setNoticeMessage(
        `Rejected ${item.type} verification #${item.id.slice(0, 8)} (${reason}).`,
      );
      setRejectingId(null);
      setRejectReason('');
      await loadVerifications();
    } catch (err) {
      setItems(previousItems);
      if (err instanceof AdminApiHttpError) {
        setErrorMessage(`Reject failed (${err.status} ${err.code}): ${err.message}`);
      } else if (err instanceof Error) {
        setErrorMessage(`Reject failed: ${err.message}`);
      } else {
        setErrorMessage('Failed to reject verification.');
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
            KYC &amp; Dealer Verification Review
          </h1>
          <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
            Review tokenized <code>GOVT_ID</code> (DigiLocker / KYC) and{' '}
            <code>DEALER_GST</code> (GST / RERA) submissions. Raw Aadhaar/PAN
            PII is never stored or displayed.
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
            onClick={() => void loadVerifications()}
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
        aria-label="Verification Queue Filters"
        style={{
          padding: '16px',
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8' }}>
            STATUS:
          </span>
          {STATUS_FILTERS.map((status) => {
            const active = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  setStatusFilter(status);
                  setRejectingId(null);
                  setRejectReason('');
                }}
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
                {status}
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '12px', fontWeight: 700, color: '#94A3B8' }}>
            TYPE:
          </span>
          {TYPE_FILTERS.map((entry) => {
            const active = typeFilter === entry.value;
            return (
              <button
                key={entry.value}
                type="button"
                onClick={() => setTypeFilter(entry.value)}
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
                {entry.label}
              </button>
            );
          })}
        </div>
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
          Loading {statusFilter} verification requests...
        </div>
      ) : items.length === 0 ? (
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
          No <strong>{statusFilter}</strong> verification submissions found
          {typeFilter !== 'ALL' ? ` for ${typeFilter}` : ''}.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ fontSize: '12px', color: '#94A3B8' }}>
            Showing <strong>{items.length}</strong> verification record
            {items.length === 1 ? '' : 's'}
          </div>

          {items.map((item) => {
            const metadata = item.metadata ?? {};
            const businessName = readMetadataString(metadata, [
              'businessName',
              'legalName',
              'tradeName',
              'dealerName',
            ]);
            const reraNumber = readMetadataString(metadata, [
              'reraNumber',
              'reraId',
              'reraRegistrationNumber',
            ]);
            const documentType = readMetadataString(metadata, [
              'documentType',
              'docType',
              'idType',
              'provider',
            ]);
            const gstState = readMetadataString(metadata, [
              'state',
              'stateCode',
              'jurisdiction',
            ]);
            const isBusy = busyId === item.id;
            const isRejectOpen = rejectingId === item.id;
            const badge = statusBadgeStyle(item.status);

            return (
              <article
                key={item.id}
                style={{
                  padding: '20px',
                  borderRadius: '12px',
                  backgroundColor: '#1E293B',
                  border: '1px solid #334155',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '14px',
                }}
              >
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
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <span style={{ fontWeight: 700, fontSize: '16px' }}>
                        {item.user?.displayName ?? 'Unnamed User'}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '999px',
                          backgroundColor: '#0F172A',
                          border: '1px solid #38BDF8',
                          color: '#38BDF8',
                          fontSize: '11px',
                          fontWeight: 700,
                        }}
                      >
                        {item.type}
                      </span>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          ...badge,
                        }}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '12px',
                        color: '#94A3B8',
                      }}
                    >
                      Verification <code>#{item.id.slice(0, 8)}</code> · User{' '}
                      <code>{item.userId}</code>
                      {typeof item.user?.trustScore === 'number'
                        ? ` · Trust Score ${item.user.trustScore}/100`
                        : ''}
                      {item.user?.phoneMasked
                        ? ` · Phone ${item.user.phoneMasked}`
                        : ''}
                    </div>
                  </div>

                  <div
                    style={{
                      fontSize: '12px',
                      color: '#94A3B8',
                      textAlign: 'right',
                    }}
                  >
                    <div>Submitted: {formatDateTime(item.createdAt)}</div>
                    {item.verifiedAt ? (
                      <div style={{ color: '#A7F3D0' }}>
                        Verified: {formatDateTime(item.verifiedAt)}
                      </div>
                    ) : null}
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                    gap: '10px',
                    padding: '12px',
                    borderRadius: '8px',
                    backgroundColor: '#0F172A',
                    border: '1px solid #1E293B',
                    fontSize: '13px',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                      Masked Target
                    </div>
                    <div style={{ fontWeight: 600, marginTop: '2px' }}>
                      <code>{item.maskedTarget ?? '—'}</code>
                    </div>
                  </div>

                  <div>
                    <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                      Document / Provider Type
                    </div>
                    <div style={{ fontWeight: 600, marginTop: '2px' }}>
                      {documentType ?? (item.type === 'DEALER_GST' ? 'GSTIN' : 'KYC')}
                    </div>
                  </div>

                  {businessName ? (
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                        Business Name
                      </div>
                      <div style={{ fontWeight: 600, marginTop: '2px' }}>
                        {businessName}
                      </div>
                    </div>
                  ) : null}

                  {reraNumber ? (
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                        RERA Registration
                      </div>
                      <div style={{ fontWeight: 600, marginTop: '2px' }}>
                        <code>{reraNumber}</code>
                      </div>
                    </div>
                  ) : null}

                  {gstState ? (
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                        Jurisdiction / State
                      </div>
                      <div style={{ fontWeight: 600, marginTop: '2px' }}>
                        {gstState}
                      </div>
                    </div>
                  ) : null}

                  {item.providerRef ? (
                    <div>
                      <div style={{ fontSize: '11px', color: '#94A3B8' }}>
                        Provider Reference
                      </div>
                      <div style={{ fontWeight: 600, marginTop: '2px' }}>
                        <code>{item.providerRef}</code>
                      </div>
                    </div>
                  ) : null}
                </div>

                {item.rejectedReason ? (
                  <div
                    style={{
                      padding: '10px 12px',
                      borderRadius: '8px',
                      backgroundColor: '#450A0A',
                      border: '1px solid #7F1D1D',
                      color: '#FECACA',
                      fontSize: '12px',
                    }}
                  >
                    <strong>Rejection Reason:</strong> {item.rejectedReason}
                  </div>
                ) : null}

                {item.status === 'PENDING' ? (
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
                        display: 'flex',
                        gap: '10px',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                      }}
                    >
                      <input
                        type="text"
                        value={noteById[item.id] ?? ''}
                        onChange={(e) =>
                          setNoteById((prev) => ({
                            ...prev,
                            [item.id]: e.target.value,
                          }))
                        }
                        placeholder="Optional approval note (audit trail)..."
                        aria-label={`Approval note for ${item.id}`}
                        disabled={isBusy}
                        style={{
                          flex: '1 1 240px',
                          padding: '8px 12px',
                          borderRadius: '8px',
                          border: '1px solid #475569',
                          backgroundColor: '#0F172A',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleApprove(item)}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: 'none',
                          backgroundColor: isBusy ? '#334155' : '#059669',
                          color: '#FFFFFF',
                          fontWeight: 700,
                          fontSize: '12px',
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isBusy ? 'Processing...' : 'Approve'}
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          if (isRejectOpen) {
                            setRejectingId(null);
                            setRejectReason('');
                          } else {
                            setRejectingId(item.id);
                            setRejectReason('');
                          }
                        }}
                        style={{
                          padding: '8px 16px',
                          borderRadius: '8px',
                          border: '1px solid #DC2626',
                          backgroundColor: isRejectOpen ? '#7F1D1D' : '#450A0A',
                          color: '#FECACA',
                          fontWeight: 700,
                          fontSize: '12px',
                          cursor: isBusy ? 'not-allowed' : 'pointer',
                        }}
                      >
                        {isRejectOpen ? 'Cancel Reject' : 'Reject'}
                      </button>
                    </div>

                    {isRejectOpen ? (
                      <div
                        style={{
                          display: 'flex',
                          gap: '10px',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          padding: '12px',
                          borderRadius: '8px',
                          backgroundColor: '#0F172A',
                          border: '1px solid #DC2626',
                        }}
                      >
                        <input
                          type="text"
                          value={rejectReason}
                          onChange={(e) => setRejectReason(e.target.value)}
                          placeholder="Enter mandatory rejection reason (e.g. Mismatched GSTIN or unreadable document)..."
                          aria-label={`Rejection reason for ${item.id}`}
                          disabled={isBusy}
                          style={{
                            flex: '1 1 300px',
                            padding: '8px 12px',
                            borderRadius: '8px',
                            border: '1px solid #7F1D1D',
                            backgroundColor: '#1E293B',
                            color: '#F8FAFC',
                            fontSize: '12px',
                          }}
                        />
                        <button
                          type="button"
                          disabled={isBusy || rejectReason.trim().length === 0}
                          onClick={() => void handleConfirmReject(item)}
                          style={{
                            padding: '8px 16px',
                            borderRadius: '8px',
                            border: 'none',
                            backgroundColor:
                              isBusy || rejectReason.trim().length === 0
                                ? '#334155'
                                : '#DC2626',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            fontSize: '12px',
                            cursor:
                              isBusy || rejectReason.trim().length === 0
                                ? 'not-allowed'
                                : 'pointer',
                          }}
                        >
                          Confirm Reject
                        </button>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
