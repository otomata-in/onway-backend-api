import type { ListingImportBatchDto } from '@sellox/contracts';
import Link from 'next/link';
import {
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
  ORIGIN_LABELS,
  formatIst,
} from '../importsModel';
import { card, statusPill, tableCell, tableHead, wrapRow } from '../importsStyles';

export function BatchList({
  batches,
}: {
  readonly batches: readonly ListingImportBatchDto[];
}) {
  return (
    <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <caption
          style={{
            padding: '14px 12px',
            textAlign: 'left',
            fontSize: '16px',
            fontWeight: 700,
          }}
        >
          Imports
        </caption>
        <thead>
          <tr>
            {['Name', 'Advertised on', 'Rows', 'Progress', 'Created', 'State'].map(
              (label) => (
                <th key={label} scope="col" style={tableHead}>
                  {label}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {batches.map((batch) => (
            <tr key={batch.id}>
              <th
                scope="row"
                style={{ ...tableCell, textAlign: 'left', fontWeight: 700 }}
              >
                <Link href={`/imports/${batch.id}`} style={{ color: '#38BDF8' }}>
                  {batch.name}
                </Link>
              </th>
              <td style={tableCell}>{ORIGIN_LABELS[batch.origin]}</td>
              <td style={tableCell}>{batch.totalItems}</td>
              <td style={tableCell}>
                <span style={wrapRow(6)}>
                  {ITEM_STATUSES.filter(
                    (status) => (batch.counts[status] ?? 0) > 0,
                  ).map((status) => (
                    <span key={status} style={statusPill(status)}>
                      {ITEM_STATUS_LABELS[status]}: {batch.counts[status]}
                    </span>
                  ))}
                </span>
              </td>
              <td style={{ ...tableCell, whiteSpace: 'nowrap' }}>
                {formatIst(batch.createdAt)}
              </td>
              <td style={tableCell}>
                {batch.status === 'UNDONE' ? 'Undone' : 'Open'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
