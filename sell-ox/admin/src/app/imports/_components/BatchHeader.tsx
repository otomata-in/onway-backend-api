import type {
  ListingImportBatchDto,
  ListingImportItemStatus,
} from '@sellox/contracts';
import {
  ITEM_STATUSES,
  ITEM_STATUS_LABELS,
  ORIGIN_LABELS,
  PERMISSION_LABELS,
  formatIst,
  formatRows,
} from '../importsModel';
import { button, card, heading1, muted, stack, wrapRow } from '../importsStyles';

export type StatusFilter = ListingImportItemStatus | 'ALL';

export function BatchHeader({
  batch,
}: {
  readonly batch: ListingImportBatchDto;
}) {
  const facts: readonly (readonly [string, string])[] = [
    ['Advertised on', ORIGIN_LABELS[batch.origin]],
    ['Permission', PERMISSION_LABELS[batch.permission]],
    ['Permission note', batch.permissionNote],
    [
      'Who publishes',
      batch.staffMayPublish
        ? 'Staff may publish for the seller'
        : 'The seller publishes from their own account',
    ],
    ['Created', formatIst(batch.createdAt)],
    ['State', batch.status === 'UNDONE' ? 'Undone' : 'Open'],
  ];
  return (
    <section aria-labelledby="batch-heading" style={{ ...card, ...stack(14) }}>
      <div>
        <h1 id="batch-heading" style={{ ...heading1, overflowWrap: 'anywhere' }}>
          {batch.name}
        </h1>
        <p style={{ ...muted, marginTop: '6px' }}>
          {formatRows(batch.totalItems)}
        </p>
      </div>
      <dl
        style={{
          margin: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
          fontSize: '13px',
        }}
      >
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt style={{ color: '#94A3B8', fontSize: '12px' }}>{label}</dt>
            <dd style={{ margin: '2px 0 0', overflowWrap: 'anywhere' }}>
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function StatusFilterBar({
  batch,
  value,
  onChange,
}: {
  readonly batch: ListingImportBatchDto;
  readonly value: StatusFilter;
  readonly onChange: (value: StatusFilter) => void;
}) {
  const options: readonly (readonly [StatusFilter, string, number])[] = [
    ['ALL', 'All', batch.totalItems],
    ...ITEM_STATUSES.map(
      (status) =>
        [status, ITEM_STATUS_LABELS[status], batch.counts[status] ?? 0] as const,
    ),
  ];
  return (
    <div role="group" aria-label="Show rows by status" style={wrapRow(8)}>
      {options.map(([status, label, count]) => (
        <button
          key={status}
          type="button"
          aria-pressed={status === value}
          onClick={() => onChange(status)}
          style={button(status === value ? 'active' : 'plain')}
        >
          {label} ({count})
        </button>
      ))}
    </div>
  );
}
