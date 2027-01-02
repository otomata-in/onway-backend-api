'use client';

import type { DealerDetailDto, DealerFileDto } from '@sellox/contracts';
import { useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { describeError } from '../_lib/errors';
import { FILE_ACCEPT, formatBytes } from '../_lib/fileTypes';
import { formatWhen } from '../_lib/time';
import { AddLink } from './AddLink';
import { ConfirmDialog } from './ConfirmDialog';
import { DropZone } from './DropZone';
import { ErrorNote } from './Feedback';
import { UploadRow } from './UploadRow';
import { useUploads } from './useUploads';

export function FilesCard({
  api,
  dealer,
  onDealer,
}: {
  readonly api: DealersApi;
  readonly dealer: DealerDetailDto;
  readonly onDealer: (dealer: DealerDetailDto) => void;
}) {
  const [isCatalog, setIsCatalog] = useState(true);
  const [removing, setRemoving] = useState<DealerFileDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { uploads, add, retry, remove } = useUploads(api, dealer.id, onDealer);

  const open = async (file: DealerFileDto) => {
    setError(null);
    // Opened before the request: browsers block a tab that opens later than the tap.
    const tab = window.open('', '_blank');
    if (!tab) {
      setError('Your browser blocked the new tab. Allow pop-ups for this site and try again.');
      return;
    }
    tab.opener = null;
    try {
      const { url } = await api.fileUrl(dealer.id, file.id);
      tab.location.replace(url);
    } catch (reason) {
      tab.close();
      setError(describeError(reason));
    }
  };

  return (
    <section className="dl-card dl-stack" aria-labelledby="dl-files-heading">
      <h2 id="dl-files-heading">Catalog and documents</h2>
      {dealer.files.length > 0 ? (
        <ul className="dl-files">
          {dealer.files.map((file) => (
            <li key={file.id}>
              <div className="dl-file-text">
                {file.linkUrl ? (
                  <a href={file.linkUrl} target="_blank" rel="noopener noreferrer">
                    {file.name}
                  </a>
                ) : (
                  <button type="button" className="dl-link" onClick={() => void open(file)}>
                    {file.name}
                  </button>
                )}
                <small>
                  {file.isCatalog ? <b className="dl-tag">Catalog</b> : null}
                  {[
                    file.linkUrl ? 'Link' : file.sizeBytes ? formatBytes(file.sizeBytes) : null,
                    file.addedByName,
                    formatWhen(file.createdAt),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </small>
              </div>
              <button
                type="button"
                className="dl-button dl-quiet"
                aria-label={`Remove ${file.name}`}
                onClick={() => setRemoving(file)}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : uploads.length === 0 ? (
        <p className="dl-muted">Nothing received yet.</p>
      ) : null}
      {uploads.length > 0 ? (
        <ul className="dl-files" aria-label="Uploads">
          {uploads.map((upload) => (
            <UploadRow key={upload.id} upload={upload} onRetry={retry} onRemove={remove} />
          ))}
        </ul>
      ) : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}

      <label className="dl-check">
        <input
          type="checkbox"
          checked={isCatalog}
          onChange={(event) => setIsCatalog(event.target.checked)}
        />
        This is their catalog
      </label>
      <DropZone
        label="Choose files"
        hint="or drop them here"
        accept={FILE_ACCEPT}
        multiple
        onFiles={(files) => add(files, isCatalog)}
      />
      <AddLink api={api} dealerId={dealer.id} isCatalog={isCatalog} onDealer={onDealer} />

      {removing ? (
        <ConfirmDialog
          title="Remove this file?"
          text={removing.name}
          action="Remove"
          onConfirm={async () => onDealer(await api.removeFile(dealer.id, removing.id))}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </section>
  );
}
