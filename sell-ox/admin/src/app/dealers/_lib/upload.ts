import type { DealerDetailDto } from '@sellox/contracts';
import type { DealersApi } from '../../../lib/dealersApi';
import { fitFileName, type checkFile } from './fileTypes';

export type PutFile = (params: {
  readonly url: string;
  readonly headers: Readonly<Record<string, string>>;
  readonly file: Blob;
  readonly onProgress: (share: number) => void;
}) => Promise<void>;

/** Browsers set these themselves and refuse a page that tries to. */
export function browserHeaders(headers: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(headers).filter(([name]) => !/^(content-length|host)$/i.test(name)),
  );
}

/** XMLHttpRequest because `fetch` cannot report how much has been sent. */
export const putWithProgress: PutFile = ({ url, headers, file, onProgress }) =>
  new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open('PUT', url);
    for (const [name, value] of Object.entries(headers)) {
      request.setRequestHeader(name, value);
    }
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(event.loaded / event.total);
      }
    };
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error('The file could not be saved. Try again.'));
    request.onerror = () =>
      reject(new Error('The upload stopped. Check your internet and try again.'));
    request.send(file);
  });

/**
 * Sends one file straight to storage. `storedFileId` is the id from an earlier try whose file
 * already arrived, so only the last step is repeated.
 */
export async function uploadDealerFile(params: {
  readonly api: Pick<DealersApi, 'createFile' | 'completeFile'>;
  readonly dealerId: string;
  readonly file: File;
  readonly contentType: Extract<ReturnType<typeof checkFile>, { contentType: unknown }>['contentType'];
  readonly isCatalog: boolean;
  readonly storedFileId: string | null;
  readonly onProgress: (share: number) => void;
  readonly onStored: (fileId: string) => void;
  readonly put?: PutFile;
}): Promise<DealerDetailDto> {
  const { api, dealerId, file, contentType, isCatalog, onProgress, onStored } = params;
  let fileId = params.storedFileId;
  if (!fileId) {
    const upload = await api.createFile(dealerId, {
      name: fitFileName(file.name),
      contentType,
      sizeBytes: file.size,
      isCatalog,
    });
    await (params.put ?? putWithProgress)({
      url: upload.uploadUrl,
      headers: browserHeaders(upload.headers),
      file,
      onProgress,
    });
    fileId = upload.fileId;
    onStored(fileId);
  }
  return api.completeFile(dealerId, fileId);
}
