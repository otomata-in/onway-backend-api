import type { AdminApiClient, FetchLike } from '../../lib/apiClient';
import { browserUploadHeaders, checkPhotoFile } from './importsModel';

/** Asks for an upload link, sends the file straight to storage, then confirms it. */
export async function uploadImportPhoto(params: {
  readonly client: Pick<
    AdminApiClient,
    'requestListingImportPhoto' | 'completeListingImportPhoto'
  >;
  readonly batchId: string;
  readonly itemId: string;
  readonly file: Blob;
  readonly fetchImpl?: FetchLike;
}): Promise<void> {
  const { client, batchId, itemId, file } = params;
  const checked = checkPhotoFile(file);
  if (!checked.ok) {
    throw new Error(checked.errors['file']);
  }
  const upload = await client.requestListingImportPhoto(
    batchId,
    itemId,
    checked.body,
  );
  const response = await (params.fetchImpl ?? fetch)(upload.uploadUrl, {
    method: 'PUT',
    headers: browserUploadHeaders(upload.requiredHeaders),
    body: file,
  });
  if (!response.ok) {
    throw new Error(`Photo storage refused the file (${response.status}).`);
  }
  await client.completeListingImportPhoto(batchId, itemId, upload.mediaId);
}
