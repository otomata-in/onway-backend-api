import type { DealerDetailDto } from '@sellox/contracts';
import type { ReactNode } from 'react';
import { formatPhone } from '../_lib/phone';
import { formatWhen } from '../_lib/time';

export function DetailsCard({
  dealer,
  onEdit,
}: {
  readonly dealer: DealerDetailDto;
  readonly onEdit: () => void;
}) {
  const phones = [...new Set([dealer.phone, ...dealer.altPhones])].filter(
    (phone): phone is string => phone !== null,
  );
  const rows: readonly (readonly [string, ReactNode])[] = [
    [phones.length > 1 ? 'Phones' : 'Phone', phones.map((phone) => <PhoneLink key={phone} phone={phone} />)],
    ['WhatsApp', dealer.whatsapp ? <PhoneLink phone={dealer.whatsapp} /> : null],
    ['Email', dealer.email ? <a href={`mailto:${dealer.email}`}>{dealer.email}</a> : null],
    [
      'Website',
      dealer.websiteUrl ? (
        <a href={dealer.websiteUrl} target="_blank" rel="noopener noreferrer">
          {dealer.websiteUrl.replace(/^https?:\/\/|\/$/g, '')}
        </a>
      ) : null,
    ],
    ['Address', dealer.address],
    ['Assigned to', dealer.assignee?.name ?? 'Nobody'],
    ['Last contact', dealer.lastContactedAt ? formatWhen(dealer.lastContactedAt) : 'Never'],
    ['Notes', dealer.notes],
  ];
  return (
    <section className="dl-card" aria-labelledby="dl-details-heading">
      <header className="dl-card-head">
        <h2 id="dl-details-heading">Details</h2>
        <button type="button" className="dl-button" onClick={onEdit}>
          Edit
        </button>
      </header>
      <FactList rows={rows} />
    </section>
  );
}

export function SheetDataCard({ data }: { readonly data: Readonly<Record<string, string>> | null }) {
  const rows = Object.entries(data ?? {});
  return rows.length > 0 ? (
    <section className="dl-card" aria-labelledby="dl-sheet-heading">
      <h2 id="dl-sheet-heading">From the sheet</h2>
      <FactList rows={rows} />
    </section>
  ) : null;
}

function PhoneLink({ phone }: { readonly phone: string }) {
  return (
    <a className="dl-number" href={`tel:${phone}`}>
      {formatPhone(phone)}
    </a>
  );
}

function FactList({ rows }: { readonly rows: readonly (readonly [string, ReactNode])[] }) {
  return (
    <dl className="dl-facts">
      {rows.map(([label, value]) =>
        value === null || value === '' || (Array.isArray(value) && value.length === 0) ? null : (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ),
      )}
    </dl>
  );
}
