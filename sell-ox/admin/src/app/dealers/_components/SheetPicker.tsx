'use client';

import { useState } from 'react';
import { describeError } from '../_lib/errors';
import { SHEET_ACCEPT, readSheetFile, readText } from '../_lib/readSheet';
import { DropZone } from './DropZone';
import { ErrorNote, Loading } from './Feedback';
import type { ChosenSheet } from './ImportPage';

export function SheetPicker({ onSheet }: { readonly onSheet: (sheet: ChosenSheet) => void }) {
  const [pasted, setPasted] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const readFile = async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      onSheet({ fileName: file.name, tables: await readSheetFile(file) });
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  };

  const readPasted = () => {
    const table = readText(pasted, 'Pasted cells');
    if (table.rows.length < 2) {
      setError('Copy the column titles and at least one dealer, then paste again.');
    } else {
      onSheet({ fileName: 'Pasted cells', tables: [table] });
    }
  };

  return (
    <section className="dl-card dl-stack">
      {busy ? (
        <Loading label="Reading the sheet..." />
      ) : (
        <DropZone
          label="Choose a sheet"
          hint="Excel, ODS or CSV. You can also drop it here."
          accept={SHEET_ACCEPT}
          onFiles={([file]) => file && void readFile(file)}
        />
      )}
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <label className="dl-field">
        <span>Or paste cells from Google Sheets or Excel</span>
        <textarea
          rows={4}
          value={pasted}
          disabled={busy}
          onChange={(event) => setPasted(event.target.value)}
        />
      </label>
      {pasted.trim() ? (
        <div className="dl-button-row">
          <button type="button" className="dl-button dl-primary" disabled={busy} onClick={readPasted}>
            Use pasted cells
          </button>
        </div>
      ) : null}
    </section>
  );
}
