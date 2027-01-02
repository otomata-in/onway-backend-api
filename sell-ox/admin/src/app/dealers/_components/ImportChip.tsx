'use client';

import { useCallback } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { useLoad } from '../_lib/useLoad';

/** Shows that the list only has dealers from one sheet. */
export function ImportChip({
  api,
  importId,
  onRemove,
}: {
  readonly api: DealersApi;
  readonly importId: string;
  readonly onRemove: () => void;
}) {
  const { data } = useLoad(useCallback(() => api.listImports(), [api]));
  const fileName = data?.find((item) => item.id === importId)?.fileName;
  return (
    <p className="dl-import-chip">
      <span>From sheet: {fileName ?? 'one import'}</span>
      <button type="button" className="dl-button dl-quiet" onClick={onRemove}>
        Show all
      </button>
    </p>
  );
}
