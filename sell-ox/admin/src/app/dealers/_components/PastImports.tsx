'use client';

import type { DealerImportDto } from '@sellox/contracts';
import Link from 'next/link';
import { useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { describeImport } from '../_lib/importSummary';
import { countLabel } from '../_lib/labels';
import { formatWhen } from '../_lib/time';
import type { Loaded } from '../_lib/useLoad';
import { ConfirmDialog } from './ConfirmDialog';
import { LoadError, Loading, SuccessNote } from './Feedback';

export function PastImports({
  api,
  imports,
  onUndone,
}: {
  readonly api: DealersApi;
  readonly imports: Loaded<DealerImportDto[]>;
  readonly onUndone: (item: DealerImportDto) => void;
}) {
  const [undoing, setUndoing] = useState<DealerImportDto | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const { data, error, reload, setData } = imports;

  const undo = async (item: DealerImportDto) => {
    const result = await api.undoImport(item.id);
    setData((data ?? []).map((other) => (other.id === item.id ? result.import : other)));
    setMessage(
      `${countLabel(result.removed, 'dealer')} removed.` +
        (result.kept > 0 ? ` ${countLabel(result.kept, 'dealer')} kept.` : ''),
    );
    onUndone(result.import);
  };

  return (
    <section className="dl-card dl-stack" aria-labelledby="dl-past-heading">
      <h2 id="dl-past-heading">Past imports</h2>
      {message ? <SuccessNote>{message}</SuccessNote> : null}
      {error ? (
        <LoadError error={error} onRetry={reload} />
      ) : !data ? (
        <Loading />
      ) : data.length === 0 ? (
        <p className="dl-muted">No imports yet.</p>
      ) : (
        <ul className="dl-files">
          {data.map((item) => (
            <li key={item.id}>
              <div className="dl-file-text">
                <span>{item.fileName}</span>
                <small>{describeImport(item)}</small>
                <small>
                  {item.createdByName} · {formatWhen(item.createdAt)}
                </small>
              </div>
              {item.undoneAt ? (
                <span className="dl-pill">Undone {formatWhen(item.undoneAt)}</span>
              ) : (
                <div className="dl-button-row">
                  <Link
                    href={`/dealers?importId=${item.id}`}
                    className="dl-button"
                    aria-label={`View dealers from ${item.fileName}`}
                  >
                    View dealers
                  </Link>
                  <button
                    type="button"
                    className="dl-button dl-quiet"
                    aria-label={`Undo import of ${item.fileName}`}
                    onClick={() => {
                      setMessage(null);
                      setUndoing(item);
                    }}
                  >
                    Undo import
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {undoing ? (
        <ConfirmDialog
          title="Undo this import?"
          text="This removes the dealers this import added. Dealers somebody has already worked on stay."
          action="Undo import"
          onConfirm={() => undo(undoing)}
          onClose={() => setUndoing(null)}
        />
      ) : null}
    </section>
  );
}
