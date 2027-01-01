'use client';

import type { ListingImportItemDto } from '@sellox/contracts';
import { useRef, useState, type ChangeEvent } from 'react';
import {
  PHOTO_MIME_TYPES,
  PHOTO_STATUS_LABELS,
  canAddPhotos,
} from '../importsModel';
import { muted, notice, stack, wrapRow } from '../importsStyles';

export function PhotoThumbs({
  item,
  size,
}: {
  readonly item: ListingImportItemDto;
  readonly size: number;
}) {
  return (
    <span style={wrapRow(6)}>
      {item.photos.map((photo, index) => {
        const box = {
          width: `${size}px`,
          height: `${size}px`,
          borderRadius: '6px',
          border: '1px solid #475569',
        };
        return photo.thumbUrl ? (
          <img
            key={photo.id}
            src={photo.thumbUrl}
            alt={`Photo ${index + 1} of row ${item.rowNumber}`}
            loading="lazy"
            style={{ ...box, objectFit: 'cover' }}
          />
        ) : (
          <span
            key={photo.id}
            style={{
              ...box,
              width: 'auto',
              minWidth: box.width,
              boxSizing: 'border-box',
              padding: '4px',
              fontSize: '11px',
              color: '#94A3B8',
            }}
          >
            {PHOTO_STATUS_LABELS[photo.status]}
          </span>
        );
      })}
    </span>
  );
}

export function PhotoUploader({
  item,
  onUpload,
  onFinished,
}: {
  readonly item: ListingImportItemDto;
  /** Uploads one file; throws an error with a readable message when it fails. */
  readonly onUpload: (item: ListingImportItemDto, file: File) => Promise<void>;
  readonly onFinished: () => void;
}) {
  const [progress, setProgress] = useState<string | null>(null);
  const [failures, setFailures] = useState<readonly string[]>([]);
  const uploadingRef = useRef(false);
  const allowed = canAddPhotos(item);

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const picker = event.target;
    const files = [...(picker.files ?? [])];
    if (files.length === 0 || uploadingRef.current) {
      return;
    }
    uploadingRef.current = true;
    setFailures([]);
    const failed: string[] = [];
    for (const [index, file] of files.entries()) {
      setProgress(`Uploading photo ${index + 1} of ${files.length}...`);
      try {
        await onUpload(item, file);
      } catch (error) {
        failed.push(
          `${file.name}: ${error instanceof Error ? error.message : 'Upload failed.'}`,
        );
      }
    }
    setFailures(failed);
    setProgress(null);
    picker.value = '';
    uploadingRef.current = false;
    onFinished();
  };

  return (
    <div style={stack(10)}>
      <strong style={{ fontSize: '13px' }}>Photos ({item.photos.length})</strong>
      <PhotoThumbs item={item} size={96} />
      {allowed ? (
        <label style={{ fontSize: '13px' }}>
          Add the seller&apos;s original photos (JPG, PNG or WebP, up to 15 MB
          each){' '}
          <input
            type="file"
            multiple
            accept={PHOTO_MIME_TYPES.join(',')}
            disabled={progress !== null}
            onChange={(event) => void upload(event)}
          />
        </label>
      ) : (
        <p style={muted}>
          Photos can be added after the row is written to the database.
        </p>
      )}
      {progress ? (
        <p role="status" style={muted}>
          {progress}
        </p>
      ) : null}
      {failures.length > 0 ? (
        <div role="alert" style={notice('error')}>
          These photos were not added:
          <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
            {failures.map((failure, index) => (
              <li key={index}>{failure}</li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
