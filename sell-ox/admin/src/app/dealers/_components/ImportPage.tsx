'use client';

import type { DealerImportDto } from '@sellox/contracts';
import Link from 'next/link';
import { useCallback, useState } from 'react';
import { describeImport } from '../_lib/importSummary';
import type { SheetTable } from '../_lib/readSheet';
import { useDealersApi } from '../_lib/useDealersApi';
import { useLoad } from '../_lib/useLoad';
import { ImportSheet } from './ImportSheet';
import { PastImports } from './PastImports';
import { SheetPicker } from './SheetPicker';

export interface ChosenSheet {
  readonly fileName: string;
  readonly tables: readonly SheetTable[];
}

export function ImportPage() {
  const api = useDealersApi();
  const imports = useLoad(useCallback(() => api.listImports(), [api]));
  const [sheet, setSheet] = useState<ChosenSheet | null>(null);
  const [result, setResult] = useState<DealerImportDto | null>(null);

  return (
    <div className="dl-stack">
      <h1>Import sheet</h1>
      {result ? (
        <section className="dl-card dl-stack" role="status">
          <h2>Import finished</h2>
          <p>
            {result.fileName}: {describeImport(result)}.
          </p>
          <div className="dl-button-row">
            <Link href={`/dealers?importId=${result.id}`} className="dl-button dl-primary">
              View dealers
            </Link>
            <button type="button" className="dl-button" onClick={() => setResult(null)}>
              Import another sheet
            </button>
          </div>
        </section>
      ) : sheet ? (
        <ImportSheet
          api={api}
          sheet={sheet}
          onCancel={() => setSheet(null)}
          onImported={(done) => {
            setSheet(null);
            setResult(done);
            imports.reload();
          }}
        />
      ) : (
        <SheetPicker onSheet={setSheet} />
      )}
      <PastImports
        api={api}
        imports={imports}
        onUndone={(undone) => {
          if (undone.id === result?.id) {
            setResult(null);
          }
        }}
      />
    </div>
  );
}
