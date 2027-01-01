'use client';

import type {
  ListingImportDetailDto,
  ListingImportItemDto,
  UpdateListingImportItemBody,
} from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  IMPORT_ACTIONS,
  describeError,
  hasProcessingPhotos,
  planAction,
  selectionBody,
  summarizeRecheck,
  summarizeResult,
  type ActionOutcome,
  type ActionPlan,
  type ImportAction,
} from '../importsModel';
import {
  button,
  emptyState,
  notice,
  stack,
  wrapRow,
} from '../importsStyles';
import { uploadImportPhoto } from '../photoUpload';
import { useOperatorSession } from '../useOperatorSession';
import { ActionBar, type ActionExtras } from './ActionBar';
import { BatchHeader, StatusFilterBar, type StatusFilter } from './BatchHeader';
import { HistoryList } from './HistoryList';
import { ItemsTable } from './ItemsTable';
import { OperatorTokenBar } from './OperatorTokenBar';

const PHOTO_POLL_MS = 5_000;
const MAX_FAILED_POLLS = 5;
const NO_IDS: ReadonlySet<string> = new Set();

export function ImportDetailClient({ batchId }: { readonly batchId: string }) {
  const session = useOperatorSession();
  const { client, ready, token, role } = session;

  const [detail, setDetail] = useState<ListingImportDetailDto | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<ActionOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState<StatusFilter>('ALL');
  const [selectedIds, setSelectedIds] = useState(NO_IDS);
  const [expandedIds, setExpandedIds] = useState(NO_IDS);
  const [failedPolls, setFailedPolls] = useState(0);

  const busyRef = useRef(false);
  // Goes up with every request that returns the import, so a slow old answer never replaces a newer one.
  const revisionRef = useRef(0);

  const load = useCallback(
    async (quiet = false) => {
      const revision = ++revisionRef.current;
      if (!quiet) {
        setLoading(true);
      }
      try {
        const next = await client.getListingImport(batchId);
        if (revision === revisionRef.current) {
          setDetail(next);
          setLoadError(null);
          setFailedPolls(0);
        }
      } catch (error) {
        if (revision === revisionRef.current) {
          if (quiet) {
            setFailedPolls((count) => count + 1);
          } else {
            setLoadError(describeError(error));
          }
        }
      } finally {
        if (!quiet) {
          setLoading(false);
        }
      }
    },
    [batchId, client],
  );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void load();
    return () => {
      revisionRef.current += 1;
    };
  }, [load, ready, token]);

  // Runs again after each answer or failed poll, and only while photos are being processed.
  useEffect(() => {
    if (
      !token ||
      busy ||
      failedPolls >= MAX_FAILED_POLLS ||
      !hasProcessingPhotos(detail)
    ) {
      return;
    }
    const timer = setTimeout(() => void load(true), PHOTO_POLL_MS);
    return () => clearTimeout(timer);
  }, [busy, detail, failedPolls, load, token]);

  /** One change at a time. Returns true when the request worked. */
  const mutate = async (
    request: () => Promise<{
      readonly detail: ListingImportDetailDto;
      readonly outcome: ActionOutcome;
    }>,
  ): Promise<boolean> => {
    if (busyRef.current) {
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setActionError(null);
    setOutcome(null);
    revisionRef.current += 1;
    try {
      const result = await request();
      revisionRef.current += 1;
      setDetail(result.detail);
      setOutcome(result.outcome);
      return true;
    } catch (error) {
      setActionError(describeError(error));
      // The server may have done part of the work, or someone else changed a row.
      void load(true);
      return false;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const runAction = async (
    plan: ActionPlan,
    extras: ActionExtras,
  ): Promise<boolean> => {
    const { action } = plan;
    const ids = plan.targets.map((item) => item.id);
    const body = selectionBody(plan);
    const worked = await mutate(async () => {
      if (action === 'RECHECK') {
        const next = await client.revalidateListingImport(batchId);
        return { detail: next, outcome: summarizeRecheck(next, plan.count) };
      }
      const result =
        action === 'APPROVE' || action === 'REJECT'
          ? await client.decideListingImport(batchId, {
              itemIds: ids,
              decision: action,
              ...(extras.note ? { note: extras.note } : {}),
            })
          : action === 'APPLY'
            ? await client.applyListingImport(batchId, body)
            : action === 'PUBLISH'
              ? await client.publishListingImport(batchId, {
                  ...body,
                  photosConfirmed: true,
                })
              : action === 'UNDO'
                ? await client.undoListingImport(batchId, {
                    ...body,
                    reason: extras.reason ?? '',
                    includeListingsWithChats:
                      extras.includeListingsWithChats ?? false,
                  })
                : await client.reopenListingImport(batchId, body);
      return { detail: result, outcome: summarizeResult(action, result) };
    });
    if (worked) {
      setSelectedIds(NO_IDS);
    }
    return worked;
  };

  const saveItem = async (
    item: ListingImportItemDto,
    body: UpdateListingImportItemBody,
  ): Promise<ListingImportItemDto | null> => {
    let saved: ListingImportItemDto | undefined;
    await mutate(async () => {
      const next = await client.updateListingImportItem(batchId, item.id, body);
      saved = next.items.find((entry) => entry.id === item.id);
      return {
        detail: next,
        outcome: { message: `Row ${item.rowNumber} saved.`, failures: [] },
      };
    });
    return saved ?? null;
  };

  const uploadPhoto = async (item: ListingImportItemDto, file: File) => {
    try {
      await uploadImportPhoto({ client, batchId, itemId: item.id, file });
    } catch (error) {
      throw new Error(describeError(error));
    }
  };

  const visibleItems = useMemo(
    () =>
      (detail?.items ?? []).filter(
        (item) => filter === 'ALL' || item.status === filter,
      ),
    [detail, filter],
  );

  const plans = useMemo(
    () =>
      Object.fromEntries(
        IMPORT_ACTIONS.map((action) => [
          action,
          planAction(action, detail?.items ?? [], selectedIds, {
            role,
            staffMayPublish: detail?.batch.staffMayPublish ?? false,
          }),
        ]),
      ) as Record<ImportAction, ActionPlan>,
    [detail, role, selectedIds],
  );

  const select = (ids: readonly string[], selected: boolean) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      for (const id of ids) {
        if (selected) {
          next.add(id);
        } else {
          next.delete(id);
        }
      }
      return next;
    });

  const toggleExpanded = (id: string) =>
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });

  return (
    <div style={stack(20)}>
      <div style={{ ...wrapRow(12), justifyContent: 'space-between' }}>
        <Link href="/imports" style={{ color: '#38BDF8', fontSize: '13px' }}>
          Back to all imports
        </Link>
        <div style={wrapRow(8)}>
          <button
            type="button"
            disabled={loading || busy || !token}
            onClick={() => void load()}
            style={button('plain', loading || busy || !token)}
          >
            {loading ? 'Loading...' : 'Refresh'}
          </button>
        </div>
        <OperatorTokenBar session={session} />
      </div>

      {loadError ? (
        <div role="alert" style={notice('error')}>
          {loadError}
        </div>
      ) : null}

      {!token ? (
        <div style={emptyState}>
          {ready ? 'Set your operator token to see this import.' : 'Loading...'}
        </div>
      ) : !detail ? (
        loadError ? null : (
          <div role="status" style={emptyState}>
            Loading the import...
          </div>
        )
      ) : (
        <>
          <BatchHeader batch={detail.batch} />
          <ActionBar
            plans={plans}
            selectedCount={selectedIds.size}
            busy={busy}
            onRun={runAction}
            onClearSelection={() => setSelectedIds(NO_IDS)}
          />
          {actionError ? (
            <div role="alert" style={notice('error')}>
              {actionError}
            </div>
          ) : null}
          {failedPolls >= MAX_FAILED_POLLS ? (
            <div role="status" style={notice('warning')}>
              This page could not get the latest photo progress. Choose Refresh
              to try again.
            </div>
          ) : null}
          {outcome ? <OutcomeNotice outcome={outcome} /> : null}
          <StatusFilterBar
            batch={detail.batch}
            value={filter}
            onChange={(next) => {
              setFilter(next);
              // Rows that are no longer visible must not be acted on by surprise.
              setSelectedIds(NO_IDS);
            }}
          />
          {visibleItems.length === 0 ? (
            <div style={emptyState}>
              {detail.items.length === 0
                ? 'This import has no rows.'
                : 'No rows have this status.'}
            </div>
          ) : (
            <ItemsTable
              items={visibleItems}
              selectedIds={selectedIds}
              expandedIds={expandedIds}
              busy={busy}
              onSelect={select}
              onToggleExpanded={toggleExpanded}
              onSave={saveItem}
              onUpload={uploadPhoto}
              onUploadsFinished={() => void load()}
            />
          )}
          <HistoryList events={detail.events} />
        </>
      )}
    </div>
  );
}

export function OutcomeNotice({ outcome }: { readonly outcome: ActionOutcome }) {
  return (
    <div
      role="status"
      style={notice(outcome.failures.length > 0 ? 'warning' : 'success')}
    >
      <strong>{outcome.message}</strong>
      {outcome.failures.length > 0 ? (
        <ul style={{ margin: '8px 0 0', paddingLeft: '18px' }}>
          {outcome.failures.map((failure) => (
            <li key={failure.itemId}>
              Row {failure.rowNumber}, {failure.title}: {failure.reason}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
