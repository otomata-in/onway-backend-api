'use client';

import type { AgentActionDto } from '@sellox/contracts';
import Link from 'next/link';
import { useState } from 'react';
import { useWebLocale } from '../../../components/LocaleProvider';
import { MobileBarActions } from '../../../components/MobileBarSlot';
import { SxIcon } from '../../../components/SxIcon';
import { formatInr } from '../../../lib/consumerApi';
import { formatListRelative } from '../../me/saved/mobileListHelpers';

type InrField = 'amountInr' | 'priceInr';

interface DiffRow {
  readonly field: string;
  readonly before: string | null;
  readonly after: string;
}

interface Decision {
  readonly kind: 'approve' | 'reject';
  readonly item: AgentActionDto;
  readonly inrField: InrField | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toText(value: unknown): string {
  if (value === null || value === undefined) return '—';
  return typeof value === 'object' ? JSON.stringify(value) : String(value);
}

/** Rows of a `{ before, after }` or flat payload, as `AgentActionDto.diffRows` in the app. */
function diffRows(payload: Record<string, unknown>): DiffRow[] {
  const after = payload['after'];
  if (!isRecord(after)) {
    return Object.entries(payload).map(([field, value]) => ({
      field,
      before: null,
      after: toText(value),
    }));
  }
  const before = isRecord(payload['before']) ? payload['before'] : {};
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].sort().map((field) => ({
    field,
    before: field in before ? toText(before[field]) : null,
    after: toText(after[field]),
  }));
}

function editableFields(payload: Record<string, unknown>): Record<string, unknown> {
  return isRecord(payload['after']) ? payload['after'] : payload;
}

function editableInrField(payload: Record<string, unknown>): InrField | null {
  const fields = editableFields(payload);
  if ('amountInr' in fields) return 'amountInr';
  return 'priceInr' in fields ? 'priceInr' : null;
}

function shortDigest(digest: string): string {
  return digest.length <= 12 ? digest : `${digest.slice(0, 8)}...${digest.slice(-4)}`;
}

export interface AgentApprovalInput {
  readonly priceInr: string;
  readonly amountInr: string;
  readonly note: string;
}

export interface AgentActionsMobileViewProps<Filter extends string> {
  readonly actions: readonly AgentActionDto[];
  readonly pendingCount: number;
  readonly loading: boolean;
  readonly error: string | null;
  readonly busyId: string | null;
  readonly filters: readonly Filter[];
  readonly filter: Filter;
  readonly staleMessages: readonly string[];
  readonly filterLabel: (filter: Filter) => string;
  readonly statusLabel: (status: string) => string;
  readonly countdownFor: (item: AgentActionDto) => {
    readonly label: string;
    readonly expired: boolean;
    readonly urgent: boolean;
  };
  readonly onFilter: (filter: Filter) => void;
  readonly onRefresh: () => void;
  readonly onDismissStale: () => void;
  readonly onApprove: (item: AgentActionDto, input: AgentApprovalInput) => void;
  readonly onReject: (item: AgentActionDto, reason: string) => void;
}

/** The app's agent action inbox (`AgentActionsInboxScreen`), shown at <=900px. */
export function AgentActionsMobileView<Filter extends string>({
  actions,
  pendingCount,
  loading,
  error,
  busyId,
  filters,
  filter,
  staleMessages,
  filterLabel,
  statusLabel,
  countdownFor,
  onFilter,
  onRefresh,
  onDismissStale,
  onApprove,
  onReject,
}: AgentActionsMobileViewProps<Filter>) {
  const { locale, tArb: t } = useWebLocale();
  const [decision, setDecision] = useState<Decision | null>(null);
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [amountInvalid, setAmountInvalid] = useState(false);

  const openDecision = (kind: Decision['kind'], item: AgentActionDto) => {
    const inrField = kind === 'approve' ? editableInrField(item.payload) : null;
    const payloadNote = item.payload['note'];
    setAmount(inrField ? String(editableFields(item.payload)[inrField] ?? '') : '');
    setNote(kind === 'approve' && typeof payloadNote === 'string' ? payloadNote : '');
    setAmountInvalid(false);
    setDecision({ kind, item, inrField });
  };

  const amountValue = /^\d+$/.test(amount.trim()) ? Number(amount.trim()) : 0;

  const confirmDecision = () => {
    if (!decision) return;
    if (decision.kind === 'reject') {
      onReject(decision.item, note);
    } else {
      if (decision.inrField && amountValue <= 0) {
        setAmountInvalid(true);
        return;
      }
      onApprove(decision.item, {
        priceInr: decision.inrField === 'priceInr' ? amount : '',
        amountInr: decision.inrField === 'amountInr' ? amount : '',
        note,
      });
    }
    setDecision(null);
  };

  return (
    <div className="sx-lists-m">
      <MobileBarActions>
        {pendingCount > 0 ? (
          <span className="sx-lists-bar-count">
            {t('agentActionsPendingBadge', { count: pendingCount })}
          </span>
        ) : null}
        <button
          type="button"
          className="sx-mobile-bar-btn"
          aria-label={t('agentActionsRefresh')}
          disabled={loading}
          onClick={onRefresh}
        >
          <SxIcon name="refresh" size={22} />
        </button>
      </MobileBarActions>

      {staleMessages.length > 0 ? (
        <div className="sx-lists-stale" role="alert">
          <strong>
            <SxIcon name="warning" size={20} />
            {t('agentActionsStaleBannerTitle')}
          </strong>
          {staleMessages.map((message) => (
            <div key={message}>{message}</div>
          ))}
          <div className="sx-lists-action-buttons">
            <button
              type="button"
              className="sx-lists-btn"
              data-kind="text"
              onClick={onDismissStale}
            >
              {t('agentActionsDismiss')}
            </button>
            <button
              type="button"
              className="sx-lists-btn"
              onClick={() => {
                onDismissStale();
                onRefresh();
              }}
            >
              <SxIcon name="refresh" size={18} />
              {t('agentActionsRefresh')}
            </button>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="sx-lists-alert" role="alert">
          {error}
        </div>
      ) : null}

      <div
        className="sx-lists-chips sx-lists-rail"
        role="group"
        aria-label={t('agentActionsAppBarTitle')}
      >
        {filters.map((key) => (
          <button
            key={key}
            type="button"
            className="sx-lists-chip"
            aria-pressed={filter === key}
            onClick={() => onFilter(key)}
          >
            {filter === key ? <SxIcon name="check" size={17} /> : null}
            {filterLabel(key)}
          </button>
        ))}
      </div>

      {loading && actions.length === 0 ? (
        <div className="sx-lists-state" data-size="tab">
          <span className="sx-lists-spinner" role="status" aria-label={t('statusLoading')} />
        </div>
      ) : actions.length === 0 ? (
        error ? null : (
          <div className="sx-lists-card sx-lists-note">{t('agentActionsEmptyState')}</div>
        )
      ) : (
        <ul className="sx-lists-actions">
          {actions.map((item) => {
            const isPending = item.status === 'PENDING';
            const countdown = countdownFor(item);
            const rows = diffRows(item.payload);
            const canAct = !countdown.expired && busyId !== item.id;
            return (
              <li key={item.id} className="sx-lists-card sx-lists-action">
                <div className="sx-lists-action-top">
                  <span className="sx-lists-action-kind">{item.kind}</span>
                  <span
                    className="sx-lists-action-time"
                    data-tone={
                      !isPending
                        ? undefined
                        : countdown.expired
                          ? 'expired'
                          : countdown.urgent
                            ? 'urgent'
                            : undefined
                    }
                  >
                    <SxIcon name="schedule" size={15} />
                    {isPending
                      ? countdown.label
                      : formatListRelative(item.createdAt, locale, t)}
                  </span>
                </div>
                <h2>{item.summary}</h2>
                <div className="sx-lists-action-meta">
                  {item.clientName ? `${item.clientName} · ` : ''}
                  {statusLabel(item.status)}
                </div>
                <div className="sx-lists-action-meta">
                  <code>SHA-256: {shortDigest(item.payloadDigest)}</code>
                </div>
                {item.targetListingId ? (
                  <div className="sx-lists-action-meta">
                    <Link href={`/listing/${item.targetListingId}`}>
                      {t('notifActionViewListing')}
                    </Link>
                  </div>
                ) : null}

                {rows.length > 0 ? (
                  <div className="sx-lists-diff">
                    <strong>{t('agentActionsProposedChanges')}</strong>
                    {rows.map((row) => (
                      <div key={row.field}>
                        <code>{row.field}</code>
                        {row.before !== null ? (
                          <>
                            <s>{row.before}</s>
                            <i>→</i>
                          </>
                        ) : null}
                        <b>{row.after}</b>
                      </div>
                    ))}
                  </div>
                ) : null}

                {item.errorMessage ? (
                  <div className="sx-lists-alert" style={{ margin: '12px 0 0' }}>
                    {item.errorMessage}
                  </div>
                ) : null}
                {item.resultSummary ? (
                  <div className="sx-lists-action-meta">{item.resultSummary}</div>
                ) : null}

                {isPending ? (
                  <div className="sx-lists-action-buttons">
                    <button
                      type="button"
                      className="sx-lists-btn"
                      data-kind="danger-outline"
                      disabled={!canAct}
                      onClick={() => openDecision('reject', item)}
                    >
                      {t('agentActionsReject')}
                    </button>
                    <button
                      type="button"
                      className="sx-lists-btn"
                      disabled={!canAct}
                      onClick={() => openDecision('approve', item)}
                    >
                      {t(
                        editableInrField(item.payload)
                          ? 'agentActionsEditAndApprove'
                          : 'agentActionsApprove',
                      )}
                    </button>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {decision ? (
        <div
          className="sx-lists-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="agent-decision-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) setDecision(null);
          }}
        >
          <form
            className="sx-lists-dialog-panel"
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              confirmDecision();
            }}
          >
            <h2 id="agent-decision-title" className="sx-lists-dialog-title">
              {t(
                decision.kind === 'reject'
                  ? 'agentActionConfirmReject'
                  : decision.inrField
                    ? 'agentActionsEditDialogTitle'
                    : 'agentActionConfirmApprove',
              )}
            </h2>
            <p className="sx-lists-dialog-text">{decision.item.summary}</p>
            {decision.inrField ? (
              <label className="sx-lists-field">
                {decision.inrField} (₹)
                <input
                  type="text"
                  inputMode="numeric"
                  autoFocus
                  value={amount}
                  aria-invalid={amountInvalid}
                  onChange={(event) => {
                    setAmount(event.target.value.replace(/\D/g, ''));
                    setAmountInvalid(false);
                  }}
                />
                {amountInvalid ? (
                  <span role="alert" style={{ color: 'var(--sx-danger)' }}>
                    {t('agentActionsInvalidAmount')}
                  </span>
                ) : amountValue > 0 ? (
                  <span>{formatInr(amountValue)}</span>
                ) : null}
              </label>
            ) : null}
            <label className="sx-lists-field">
              {decision.kind === 'reject'
                ? 'Reject Reason (sent on Reject)'
                : 'Approval Note (sent on Approve)'}
              <input
                type="text"
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            <div className="sx-lists-dialog-actions">
              <button
                type="button"
                className="sx-lists-btn"
                data-kind="text"
                onClick={() => setDecision(null)}
              >
                {t('agentActionsCancel')}
              </button>
              <button
                type="submit"
                className="sx-lists-btn"
                data-kind={decision.kind === 'reject' ? 'danger' : undefined}
              >
                {t(decision.kind === 'reject' ? 'agentActionsReject' : 'agentActionsApprove')}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
