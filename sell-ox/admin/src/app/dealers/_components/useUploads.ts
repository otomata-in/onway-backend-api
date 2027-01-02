'use client';

import type { DealerDetailDto } from '@sellox/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { describeError, isRefusal } from '../_lib/errors';
import { checkFile } from '../_lib/fileTypes';
import { uploadDealerFile } from '../_lib/upload';

export interface Upload {
  readonly id: number;
  readonly file: File;
  readonly isCatalog: boolean;
  readonly status: 'waiting' | 'sending' | 'failed' | 'refused';
  readonly progress: number;
  readonly error: string | null;
  /** Set once the file has arrived, so trying again does not send it twice. */
  readonly storedFileId: string | null;
}

/**
 * Sends files one after another: each answer is the whole dealer, so they have to arrive in order.
 * A finished upload leaves this list because it is then one of the dealer's files.
 */
export function useUploads(
  api: DealersApi,
  dealerId: string,
  onDealer: (dealer: DealerDetailDto) => void,
) {
  const [uploads, setUploads] = useState<readonly Upload[]>([]);
  const nextId = useRef(1);
  const sending = useRef(false);

  const patch = useCallback((id: number, changes: Partial<Upload>) => {
    setUploads((before) =>
      before.map((upload) => (upload.id === id ? { ...upload, ...changes } : upload)),
    );
  }, []);

  const remove = useCallback((id: number) => {
    setUploads((before) => before.filter((upload) => upload.id !== id));
  }, []);

  const add = (files: Iterable<File>, isCatalog: boolean) => {
    const added = Array.from(files, (file): Upload => {
      const checked = checkFile(file);
      const error = 'error' in checked ? checked.error : null;
      return {
        id: nextId.current++,
        file,
        isCatalog,
        status: error ? 'refused' : 'waiting',
        progress: 0,
        error,
        storedFileId: null,
      };
    });
    setUploads((before) => [...before, ...added]);
  };

  const next = uploads.find((upload) => upload.status === 'waiting');
  useEffect(() => {
    if (!next || sending.current) {
      return;
    }
    const checked = checkFile(next.file);
    if ('error' in checked) {
      return;
    }
    sending.current = true;
    patch(next.id, { status: 'sending', progress: 0, error: null });
    uploadDealerFile({
      api,
      dealerId,
      file: next.file,
      contentType: checked.contentType,
      isCatalog: next.isCatalog,
      storedFileId: next.storedFileId,
      onProgress: (progress) => patch(next.id, { progress }),
      onStored: (storedFileId) => patch(next.id, { storedFileId, progress: 1 }),
    })
      .then(
        (dealer) => {
          remove(next.id);
          onDealer(dealer);
        },
        (error: unknown) =>
          patch(next.id, {
            status: 'failed',
            error: describeError(error),
            ...(isRefusal(error) ? { storedFileId: null } : {}),
          }),
      )
      .finally(() => {
        sending.current = false;
        // The next file may have been added while this one was busy.
        setUploads((before) => [...before]);
      });
  }, [api, dealerId, next, onDealer, patch, remove, uploads]);

  const busy = uploads.some(({ status }) => status === 'waiting' || status === 'sending');
  useEffect(() => {
    if (!busy) {
      return;
    }
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const retry = (id: number) => patch(id, { status: 'waiting', error: null });

  return { uploads, add, retry, remove };
}
