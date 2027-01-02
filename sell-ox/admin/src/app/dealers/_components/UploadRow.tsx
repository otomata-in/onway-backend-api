import { formatBytes } from '../_lib/fileTypes';
import type { Upload } from './useUploads';

export function UploadRow({
  upload,
  onRetry,
  onRemove,
}: {
  readonly upload: Upload;
  readonly onRetry: (id: number) => void;
  readonly onRemove: (id: number) => void;
}) {
  const { id, file, status, progress, error } = upload;
  const percent = Math.round(progress * 100);
  const stopped = status === 'failed' || status === 'refused';
  return (
    <li>
      <div className="dl-file-text">
        <span>{file.name}</span>
        {error ? (
          <small role="alert" className="dl-field-error">
            {error}
          </small>
        ) : status === 'waiting' ? (
          <small>Waiting, {formatBytes(file.size)}</small>
        ) : (
          <>
            <progress max={100} value={percent} aria-label={`Uploading ${file.name}`} />
            <small>{percent < 100 ? `${percent}%` : 'Saving...'}</small>
          </>
        )}
      </div>
      {status === 'failed' ? (
        <button type="button" className="dl-button" onClick={() => onRetry(id)}>
          Try again
        </button>
      ) : null}
      {stopped ? (
        <button
          type="button"
          className="dl-button dl-quiet"
          aria-label={`Dismiss ${file.name}`}
          onClick={() => onRemove(id)}
        >
          Dismiss
        </button>
      ) : null}
    </li>
  );
}
