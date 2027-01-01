'use client';

import type {
  CreateListingImportBody,
  ListingImportBatchDto,
} from '@sellox/contracts';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { describeError } from '../importsModel';
import {
  button,
  emptyState,
  heading1,
  muted,
  notice,
  stack,
  wrapRow,
} from '../importsStyles';
import { useOperatorSession } from '../useOperatorSession';
import { BatchList } from './BatchList';
import { NewImportForm } from './NewImportForm';
import { OperatorTokenBar } from './OperatorTokenBar';

export function ImportsListClient() {
  const router = useRouter();
  const session = useOperatorSession();
  const { client, ready, token } = session;

  const [batches, setBatches] = useState<readonly ListingImportBatchDto[] | null>(
    null,
  );
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const requestRef = useRef(0);

  const load = useCallback(
    async (cursor?: string) => {
      // Only the newest request may change the list.
      const request = ++requestRef.current;
      setLoading(true);
      setError(null);
      try {
        const page = await client.listListingImports({
          limit: 20,
          ...(cursor ? { cursor } : {}),
        });
        if (request !== requestRef.current) {
          return;
        }
        setBatches((prev) =>
          cursor ? [...(prev ?? []), ...page.items] : page.items,
        );
        setNextCursor(page.hasMore ? page.nextCursor : null);
      } catch (err) {
        if (request === requestRef.current) {
          setError(describeError(err));
        }
      } finally {
        if (request === requestRef.current) {
          setLoading(false);
        }
      }
    },
    [client],
  );

  useEffect(() => {
    if (!ready || !token) {
      return;
    }
    void load();
    return () => {
      requestRef.current += 1;
    };
  }, [load, ready, token]);

  const create = async (body: CreateListingImportBody) => {
    const detail = await client.createListingImport(body);
    router.push(`/imports/${detail.batch.id}`);
  };

  return (
    <div style={stack(20)}>
      <div style={{ ...wrapRow(12), justifyContent: 'space-between' }}>
        <div>
          <h1 style={heading1}>Listing imports</h1>
          <p style={{ ...muted, marginTop: '6px' }}>
            Bring in ads from sellers who agreed, check them, write them in
            batches, and undo a batch if needed.
          </p>
        </div>
        <OperatorTokenBar session={session} />
      </div>

      {token ? (
        <>
          <div style={wrapRow(8)}>
            <button
              type="button"
              aria-expanded={formOpen}
              onClick={() => setFormOpen((prev) => !prev)}
              style={button(formOpen ? 'plain' : 'primary')}
            >
              {formOpen ? 'Hide the form' : 'New import'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void load()}
              style={button('plain', loading)}
            >
              {loading ? 'Loading...' : 'Refresh'}
            </button>
          </div>

          {/* Hidden, not removed, so closing the form does not lose what was typed. */}
          <div hidden={!formOpen}>
            <NewImportForm onCreate={create} />
          </div>

          {error ? (
            <div role="alert" style={notice('error')}>
              {error}
            </div>
          ) : null}

          {batches === null ? (
            error ? null : (
              <div role="status" style={emptyState}>
                Loading imports...
              </div>
            )
          ) : batches.length === 0 ? (
            <div style={emptyState}>
              No imports yet. Choose &quot;New import&quot; to add the first one.
            </div>
          ) : (
            <BatchList batches={batches} />
          )}

          {nextCursor ? (
            <div>
              <button
                type="button"
                disabled={loading}
                onClick={() => void load(nextCursor)}
                style={button('plain', loading)}
              >
                Show older imports
              </button>
            </div>
          ) : null}
        </>
      ) : (
        <div style={emptyState}>
          {ready ? 'Set your operator token to see imports.' : 'Loading...'}
        </div>
      )}
    </div>
  );
}
