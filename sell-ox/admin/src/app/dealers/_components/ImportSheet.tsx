'use client';

import type { DealerImportDto, DealerImportPreviewDto, ImportDealersBody } from '@sellox/contracts';
import { useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { describeError } from '../_lib/errors';
import { importAction } from '../_lib/importSummary';
import { countLabel } from '../_lib/labels';
import {
  buildImportRows,
  columnTitles,
  dataRows,
  findTitleRow,
  matchColumns,
  missingFields,
  tooManyRowsMessage,
  type ColumnMapping,
} from '../_lib/matchColumns';
import { ColumnMatcher } from './ColumnMatcher';
import { ErrorNote } from './Feedback';
import type { ChosenSheet } from './ImportPage';
import { PreviewTable } from './PreviewTable';

interface Setup {
  readonly tableIndex: number;
  readonly titleRow: number;
  readonly mapping: ColumnMapping;
}

function setUp(sheet: ChosenSheet, tableIndex: number, chosenTitleRow?: number): Setup {
  const rows = sheet.tables[tableIndex]?.rows ?? [];
  const titleRow = chosenTitleRow ?? findTitleRow(rows);
  const table = sheet.tables[tableIndex];
  return {
    tableIndex,
    titleRow,
    mapping: table ? matchColumns(columnTitles(table, titleRow)) : [],
  };
}

/** From a chosen sheet to a finished import: match the columns, check the rows, import. */
export function ImportSheet({
  api,
  sheet,
  onCancel,
  onImported,
}: {
  readonly api: DealersApi;
  readonly sheet: ChosenSheet;
  readonly onCancel: () => void;
  readonly onImported: (result: DealerImportDto) => void;
}) {
  const [setup, setSetup] = useState<Setup>(() => setUp(sheet, 0));
  const [checked, setChecked] = useState<{
    readonly body: ImportDealersBody;
    readonly preview: DealerImportPreviewDto;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const table = sheet.tables[setup.tableIndex];
  if (!table) {
    return null;
  }
  const rowCount = dataRows(table, setup.titleRow).length;
  const missing = missingFields(setup.mapping);
  const problem =
    rowCount === 0
      ? 'There are no dealers below the column titles.'
      : (tooManyRowsMessage(rowCount) ??
        (missing.length > 0 ? `Choose the column for: ${missing.join(', ')}.` : null));

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (reason) {
      setError(describeError(reason));
    } finally {
      setBusy(false);
    }
  };

  const check = () =>
    run(async () => {
      const body = {
        fileName: sheet.fileName.slice(0, 200),
        rows: buildImportRows(table, setup.titleRow, setup.mapping),
      };
      setChecked({ body, preview: await api.previewImport(body) });
    });

  const head = (
    <header className="dl-card-head">
      <h2 className="dl-break">{sheet.fileName}</h2>
      <button type="button" className="dl-button" disabled={busy} onClick={onCancel}>
        Choose another
      </button>
    </header>
  );

  if (checked) {
    const action = importAction(checked.preview.counts);
    return (
      <section className="dl-card dl-stack" aria-busy={busy}>
        {head}
        <PreviewTable preview={checked.preview} />
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="dl-button-row dl-sticky-actions">
          <button
            type="button"
            className="dl-button dl-primary"
            disabled={busy || !action}
            onClick={() => void run(async () => onImported(await api.runImport(checked.body)))}
          >
            {busy ? 'Importing...' : (action ?? 'Nothing new to import')}
          </button>
          <button
            type="button"
            className="dl-button"
            disabled={busy}
            onClick={() => {
              setChecked(null);
              setError(null);
            }}
          >
            Back to columns
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="dl-card dl-stack" aria-busy={busy}>
      {head}
      <ColumnMatcher
        tables={sheet.tables}
        tableIndex={setup.tableIndex}
        titleRow={setup.titleRow}
        mapping={setup.mapping}
        disabled={busy}
        onTable={(tableIndex) => setSetup(setUp(sheet, tableIndex))}
        onTitleRow={(titleRow) => setSetup(setUp(sheet, setup.tableIndex, titleRow))}
        onMapping={(mapping) => setSetup({ ...setup, mapping })}
      />
      {problem ? <ErrorNote>{problem}</ErrorNote> : null}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <div className="dl-button-row">
        <button
          type="button"
          className="dl-button dl-primary"
          disabled={busy || problem !== null}
          onClick={() => void check()}
        >
          {busy ? 'Checking...' : `Check ${countLabel(rowCount, 'dealer')}`}
        </button>
      </div>
    </section>
  );
}
