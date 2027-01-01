'use client';

import type {
  ListingImportItemDto,
  UpdateListingImportItemBody,
} from '@sellox/contracts';
import { Fragment, useEffect, useRef } from 'react';
import {
  ITEM_STATUS_LABELS,
  LISTING_STATUS_LABELS,
  describeIssueField,
  formatPrice,
  safeExternalUrl,
} from '../importsModel';
import {
  button,
  card,
  muted,
  stack,
  statusPill,
  tableCell,
  tableHead,
} from '../importsStyles';
import { ItemEditor } from './ItemEditor';
import { PhotoThumbs, PhotoUploader } from './PhotoUploader';

const COLUMNS = [
  'Ad',
  'Price',
  'Seller',
  'New or update',
  'Status',
  'Checks',
  'Listing',
  'Photos',
  'Edit',
] as const;

export interface ItemsTableProps {
  readonly items: readonly ListingImportItemDto[];
  readonly selectedIds: ReadonlySet<string>;
  readonly expandedIds: ReadonlySet<string>;
  readonly busy: boolean;
  readonly onSelect: (ids: readonly string[], selected: boolean) => void;
  readonly onToggleExpanded: (id: string) => void;
  readonly onSave: (
    item: ListingImportItemDto,
    body: UpdateListingImportItemBody,
  ) => Promise<ListingImportItemDto | null>;
  readonly onUpload: (item: ListingImportItemDto, file: File) => Promise<void>;
  readonly onUploadsFinished: () => void;
}

export function ItemsTable(props: ItemsTableProps) {
  const { items, selectedIds, expandedIds, busy } = props;
  const selectedHere = items.filter((item) => selectedIds.has(item.id)).length;
  const allRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (allRef.current) {
      allRef.current.indeterminate =
        selectedHere > 0 && selectedHere < items.length;
    }
  }, [selectedHere, items.length]);

  return (
    <div style={{ ...card, padding: 0, overflowX: 'auto' }}>
      <table
        aria-label="Rows in this import"
        style={{ width: '100%', borderCollapse: 'collapse' }}
      >
        <thead>
          <tr>
            <th scope="col" style={tableHead}>
              <input
                ref={allRef}
                type="checkbox"
                aria-label="Select all rows shown"
                checked={items.length > 0 && selectedHere === items.length}
                onChange={(event) =>
                  props.onSelect(
                    items.map((item) => item.id),
                    event.target.checked,
                  )
                }
              />
            </th>
            {COLUMNS.map((label) => (
              <th key={label} scope="col" style={tableHead}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const expanded = expandedIds.has(item.id);
            const panelId = `row-details-${item.id}`;
            return (
              <Fragment key={item.id}>
                <tr>
                  <td style={tableCell}>
                    <input
                      type="checkbox"
                      aria-label={`Select row ${item.rowNumber}`}
                      checked={selectedIds.has(item.id)}
                      onChange={(event) =>
                        props.onSelect([item.id], event.target.checked)
                      }
                    />
                  </td>
                  <ItemCells item={item} />
                  <td style={tableCell}>
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={expanded ? panelId : undefined}
                      aria-label={`${expanded ? 'Close' : 'Open'} row ${item.rowNumber}`}
                      onClick={() => props.onToggleExpanded(item.id)}
                      style={button(expanded ? 'active' : 'plain')}
                    >
                      {expanded ? 'Close' : 'Open'}
                    </button>
                  </td>
                </tr>
                {expanded ? (
                  <tr id={panelId}>
                    <td
                      colSpan={COLUMNS.length + 1}
                      style={{ ...tableCell, backgroundColor: '#172033' }}
                    >
                      <div style={stack(20)}>
                        <SourceLink url={item.row.sourceUrl} />
                        <ItemEditor
                          item={item}
                          busy={busy}
                          onSave={props.onSave}
                        />
                        <PhotoUploader
                          item={item}
                          onUpload={props.onUpload}
                          onFinished={props.onUploadsFinished}
                        />
                      </div>
                    </td>
                  </tr>
                ) : null}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function SourceLink({ url }: { readonly url: string | null }) {
  const safeUrl = safeExternalUrl(url);
  return safeUrl ? (
    <a
      href={safeUrl}
      target="_blank"
      rel="noopener noreferrer"
      style={{ color: '#38BDF8', fontSize: '13px' }}
    >
      Open the original ad in a new tab
    </a>
  ) : null;
}

function ItemCells({ item }: { readonly item: ListingImportItemDto }) {
  const { row } = item;
  return (
    <>
      <th
        scope="row"
        style={{
          ...tableCell,
          textAlign: 'left',
          fontWeight: 400,
          minWidth: '180px',
          overflowWrap: 'anywhere',
        }}
      >
        <strong>{row.title || 'Untitled'}</strong>
        <div style={{ ...muted, fontSize: '12px', marginTop: '4px' }}>
          Row {item.rowNumber}, {row.externalRef}
          <br />
          {row.categoryKey || 'No category'}
        </div>
      </th>
      <td
        style={{
          ...tableCell,
          whiteSpace: 'nowrap',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {formatPrice(row)}
        {row.listingType === 'RENT' ? ' (rent)' : ''}
      </td>
      <td style={tableCell}>
        {item.seller?.displayName ??
          (item.sellerPhoneMasked
            ? `${item.sellerPhoneMasked} (no matching account yet)`
            : 'No seller')}
      </td>
      <td style={tableCell}>
        {item.operation === 'CREATE' ? 'New ad' : 'Updates an ad'}
      </td>
      <td style={tableCell}>
        <span style={statusPill(item.status)}>
          {ITEM_STATUS_LABELS[item.status]}
        </span>
      </td>
      <td style={{ ...tableCell, minWidth: '220px' }}>
        <ItemProblems item={item} />
      </td>
      <td style={tableCell}>
        {item.listing ? (
          <>
            <strong>{item.listing.publicCode}</strong>
            <br />
            {LISTING_STATUS_LABELS[item.listing.status]}
          </>
        ) : (
          <span style={muted}>None yet</span>
        )}
      </td>
      <td style={tableCell}>
        {item.photos.length > 0 ? (
          <PhotoThumbs item={item} size={44} />
        ) : (
          <span style={muted}>None</span>
        )}
      </td>
    </>
  );
}

function ItemProblems({ item }: { readonly item: ListingImportItemDto }) {
  if (item.issues.length === 0 && !item.lastError) {
    return <span style={muted}>No problems</span>;
  }
  const problems = [
    ...(item.lastError
      ? [{ kind: 'Last action failed', text: item.lastError, error: true }]
      : []),
    ...[...item.issues]
      .sort((a, b) => a.severity.localeCompare(b.severity))
      .map((issue) => ({
        kind: issue.severity === 'ERROR' ? 'Error' : 'Warning',
        text: `${describeIssueField(issue.field)}: ${issue.message}`,
        error: issue.severity === 'ERROR',
      })),
  ];
  return (
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', ...stack(4) }}>
      {problems.map((problem, index) => (
        <li key={index} style={{ color: problem.error ? '#FECACA' : '#FDE68A' }}>
          <strong>{problem.kind}.</strong> {problem.text}
        </li>
      ))}
    </ul>
  );
}
