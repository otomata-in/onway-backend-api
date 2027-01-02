'use client';

import type { DealerDto } from '@sellox/contracts';
import Link from 'next/link';
import { isPlainClick, listReturn } from '../_lib/listReturn';
import { formatPhone } from '../_lib/phone';
import { formatWhen } from '../_lib/time';
import type { DealerDialogKind } from './DealerDialogs';
import { PhoneActions } from './PhoneActions';
import { CallbackTime, CatalogStatus, StatusPill } from './Status';

export function DealerTable({
  dealers,
  selected,
  onSelect,
  onOpen,
}: {
  readonly dealers: readonly DealerDto[];
  readonly selected: ReadonlySet<string>;
  readonly onSelect: (ids: readonly string[], on: boolean) => void;
  readonly onOpen: (dealer: DealerDto, kind: DealerDialogKind) => void;
}) {
  const allSelected = dealers.every((dealer) => selected.has(dealer.id));
  return (
    <div className="dl-table-wrap">
      <table className="dl-table dl-dealers">
        <thead>
          <tr>
            <th scope="col" className="dl-cell-check">
              <label className="dl-tick">
                <input
                  type="checkbox"
                  aria-label="Select all shown"
                  checked={allSelected}
                  onChange={(event) =>
                    onSelect(
                      dealers.map((dealer) => dealer.id),
                      event.target.checked,
                    )
                  }
                />
              </label>
            </th>
            <th scope="col">Dealer</th>
            <th scope="col">Phone</th>
            <th scope="col">Status</th>
            <th scope="col">Catalog</th>
            <th scope="col">Assigned to</th>
            <th scope="col">Last contact</th>
            <th scope="col">
              <span className="dl-hidden">Log call</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {dealers.map((dealer) => (
            <tr key={dealer.id} data-selected={selected.has(dealer.id)}>
              <td className="dl-cell-check">
                <label className="dl-tick">
                  <input
                    type="checkbox"
                    aria-label={`Select ${dealer.name}`}
                    checked={selected.has(dealer.id)}
                    onChange={(event) => onSelect([dealer.id], event.target.checked)}
                  />
                </label>
              </td>
              <td className="dl-cell-name">
                <Link
                  href={`/dealers/${dealer.id}`}
                  prefetch={false}
                  onClick={(event) => {
                    listReturn.canGoBack = isPlainClick(event);
                  }}
                >
                  {dealer.name}
                </Link>
                <small>
                  {[...new Set([dealer.locality, dealer.district])].filter(Boolean).join(', ')}
                </small>
              </td>
              <td className="dl-cell-phone">
                {dealer.phone ? <span className="dl-number">{formatPhone(dealer.phone)}</span> : null}
                <span className="dl-row-actions">
                  <PhoneActions dealer={dealer} onWhatsApp={() => onOpen(dealer, 'whatsapp')} />
                </span>
              </td>
              <td className="dl-cell-status">
                <StatusPill stage={dealer.stage} />
                <CallbackTime callbackAt={dealer.callbackAt} />
              </td>
              <td className="dl-cell-catalog" data-label="Catalog">
                <CatalogStatus status={dealer.catalogStatus} fileCount={dealer.fileCount} />
              </td>
              <td className="dl-cell-assignee" data-label="Assigned to">
                {dealer.assignee?.name ?? <span className="dl-muted">Nobody</span>}
              </td>
              <td className="dl-cell-last" data-label="Last contact">
                {dealer.lastContactedAt ? (
                  formatWhen(dealer.lastContactedAt)
                ) : (
                  <span className="dl-muted">Never</span>
                )}
              </td>
              <td className="dl-cell-log">
                <button
                  type="button"
                  className="dl-button dl-primary"
                  aria-label={`Log call with ${dealer.name}`}
                  onClick={() => onOpen(dealer, 'contact')}
                >
                  Log call
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
