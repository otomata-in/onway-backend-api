'use client';

import {
  IMPORT_FIELDS,
  assignColumn,
  columnTitles,
  dataRows,
  type ColumnMapping,
  type ImportField,
} from '../_lib/matchColumns';
import type { SheetTable } from '../_lib/readSheet';

const TITLE_ROW_CHOICES = 15;
const SAYS_BLANK = /^(not (listed|available|known)|n\/?a|nil|none|-+)$/i;

export function ColumnMatcher({
  tables,
  tableIndex,
  titleRow,
  mapping,
  disabled,
  onTable,
  onTitleRow,
  onMapping,
}: {
  readonly tables: readonly SheetTable[];
  readonly tableIndex: number;
  readonly titleRow: number;
  readonly mapping: ColumnMapping;
  readonly disabled: boolean;
  readonly onTable: (index: number) => void;
  readonly onTitleRow: (index: number) => void;
  readonly onMapping: (mapping: ColumnMapping) => void;
}) {
  const table = tables[tableIndex] as SheetTable;
  const titles = columnTitles(table, titleRow);
  const samples = dataRows(table, titleRow).slice(0, 50);
  const titleRows = table.rows.slice(0, Math.max(TITLE_ROW_CHOICES, titleRow + 1));

  return (
    <fieldset className="dl-fieldset dl-stack" disabled={disabled}>
      <legend className="dl-hidden">Columns</legend>
      <div className="dl-form-grid">
        {tables.length > 1 ? (
          <label className="dl-field">
            <span>Sheet</span>
            <select
              value={tableIndex}
              onChange={(event) => onTable(Number(event.target.value))}
            >
              {tables.map((item, index) => (
                <option key={item.name} value={index}>
                  {item.name} ({item.rows.length} rows)
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <label className="dl-field">
          <span>Column titles are in</span>
          <select value={titleRow} onChange={(event) => onTitleRow(Number(event.target.value))}>
            {titleRows.map((row, index) => (
              <option key={row.rowNumber} value={index}>
                Row {row.rowNumber}: {row.cells.filter(Boolean).join(', ').slice(0, 60)}
              </option>
            ))}
            <option value={-1}>There are no titles</option>
          </select>
        </label>
      </div>
      <table className="dl-table dl-columns-table">
        <thead>
          <tr>
            <th scope="col">Column in the sheet</th>
            <th scope="col">Example</th>
            <th scope="col">Goes to</th>
          </tr>
        </thead>
        <tbody>
          {titles.map((title, index) => (
            <tr key={title}>
              <th scope="row">{title}</th>
              <td className="dl-sample">
                {samples
                  .map((row) => row.cells[index])
                  .find((value) => value && !SAYS_BLANK.test(value))}
              </td>
              <td>
                <select
                  aria-label={`${title} goes to`}
                  value={mapping[index] ?? ''}
                  onChange={(event) =>
                    onMapping(
                      assignColumn(mapping, index, (event.target.value || null) as ImportField | null),
                    )
                  }
                >
                  <option value="">Do not use</option>
                  {IMPORT_FIELDS.map((field) => (
                    <option key={field.value} value={field.value}>
                      {field.label}
                    </option>
                  ))}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </fieldset>
  );
}
