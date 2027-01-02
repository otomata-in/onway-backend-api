'use client';

import type { DealerImportPreviewDto } from '@sellox/contracts';
import { useState } from 'react';
import { sortResults } from '../_lib/importSummary';
import { OUTCOMES, OUTCOME_LABELS } from '../_lib/labels';
import { formatPhone } from '../_lib/phone';

const FIRST_ROWS = 100;

export function PreviewTable({ preview }: { readonly preview: DealerImportPreviewDto }) {
  const [showAll, setShowAll] = useState(false);
  const rows = sortResults(preview.rows);
  const shown = showAll ? rows : rows.slice(0, FIRST_ROWS);
  return (
    <>
      <ul className="dl-counts">
        {OUTCOMES.map((outcome) => (
          <li key={outcome} data-empty={!preview.counts[outcome]}>
            <b>{(preview.counts[outcome] ?? 0).toLocaleString('en-IN')}</b>
            <span>{OUTCOME_LABELS[outcome]}</span>
          </li>
        ))}
      </ul>
      <div className="dl-table-wrap">
        <table className="dl-table dl-preview">
          <thead>
            <tr>
              <th scope="col">Row</th>
              <th scope="col">Dealer</th>
              <th scope="col">Place</th>
              <th scope="col">Phone</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.rowNumber}>
                <td className="dl-cell-row">{row.rowNumber}</td>
                <td className="dl-cell-name">{row.name || <span className="dl-muted">No name</span>}</td>
                <td>{[...new Set([row.locality, row.district])].filter(Boolean).join(', ')}</td>
                <td className="dl-number">{row.phone ? formatPhone(row.phone) : ''}</td>
                <td className="dl-cell-result">
                  <span className={`dl-pill dl-outcome-${row.outcome.toLowerCase()}`}>
                    {OUTCOME_LABELS[row.outcome]}
                  </span>
                  {row.messages.map((message) => (
                    <small key={message}>{message}</small>
                  ))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {shown.length < rows.length ? (
        <button type="button" className="dl-button dl-more" onClick={() => setShowAll(true)}>
          Show all {rows.length.toLocaleString('en-IN')} rows
        </button>
      ) : null}
    </>
  );
}
