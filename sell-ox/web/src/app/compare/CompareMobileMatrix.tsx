'use client';

/** Mobile (<=900px) comparison matrix, mirroring the app's compare_screen.dart. */

import type {
  CompareListingsResponse,
  ListingDetailDto,
} from '@sellox/contracts';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useT } from '../../components/LocaleProvider';
import { SxIcon } from '../../components/SxIcon';

interface MobileRow {
  readonly key: string;
  readonly label: string;
  readonly bestListingId?: string | null;
  readonly values: Readonly<Record<string, string>>;
}

function hasDifference(row: MobileRow): boolean {
  return (
    new Set(Object.values(row.values).map((v) => v.trim().toLowerCase())).size > 1
  );
}

function formatUnitRate(item: ListingDetailDto): string {
  const perUnit = item.price.pricePerUnit;
  return perUnit ? `₹${Math.round(perUnit.value).toLocaleString('en-IN')}` : '—';
}

const UNIT_ROW_KEYS: readonly (readonly [unit: string, labelKey: string])[] = [
  ['cent', 'compareRowPricePerCent'],
  ['sqft', 'compareRowPricePerSqft'],
  ['km', 'compareRowPricePerKm'],
];

export interface CompareMobileMatrixProps {
  readonly data: CompareListingsResponse;
  readonly attributeRows: readonly MobileRow[];
  readonly onRemoveListing?: (listingId: string) => void;
  /** Website-only "add by code" form, shown after the last row. */
  readonly addForm?: ReactNode;
}

export function CompareMobileMatrix({
  data,
  attributeRows,
  onRemoveListing,
  addForm,
}: CompareMobileMatrixProps) {
  const t = useT();
  const { listings, priceComparison } = data;
  const [diffOnly, setDiffOnly] = useState<boolean>(false);
  const [notice, setNotice] = useState<{
    readonly id: number;
    readonly text: string;
  } | null>(null);

  const rowOf = (
    key: string,
    label: string,
    value: (item: ListingDetailDto) => string,
    bestListingId?: string | null,
  ): MobileRow => ({
    key,
    label,
    bestListingId: bestListingId ?? null,
    values: Object.fromEntries(listings.map((item) => [item.id, value(item)])),
  });

  const unitRows = UNIT_ROW_KEYS.filter(([unit]) =>
    listings.some((item) => item.price.pricePerUnit?.unit === unit),
  ).map(([unit, labelKey]) => {
    const rated = listings
      .filter((item) => item.price.pricePerUnit?.unit === unit)
      .sort(
        (a, b) =>
          (a.price.pricePerUnit?.value ?? 0) - (b.price.pricePerUnit?.value ?? 0),
      );
    return rowOf(
      `_${unit}`,
      t(labelKey),
      (item) =>
        item.price.pricePerUnit?.unit === unit ? formatUnitRate(item) : '—',
      unit === 'sqft' ? null : rated[0]?.id,
    );
  });

  const allRows: readonly MobileRow[] = [
    rowOf(
      '_price',
      t('compareRowPrice'),
      (item) => item.price.formatted,
      priceComparison.lowestPriceId,
    ),
    ...unitRows,
    rowOf('_distance', t('compareRowDistance'), (item) =>
      item.distanceMeters == null
        ? '—'
        : item.distanceMeters >= 1000
          ? t('distanceKilometers', { km: (item.distanceMeters / 1000).toFixed(1) })
          : t('distanceMeters', { meters: Math.round(item.distanceMeters) }),
    ),
    rowOf('_locality', t('compareRowLocality'), (item) => item.localityName),
    rowOf('_condition', t('compareRowCondition'), (item) =>
      item.condition ? item.condition.replace(/_/g, ' ') : '—',
    ),
    rowOf('_seller', t('compareRowSeller'), (item) =>
      item.seller.ratingAvg !== null
        ? `${item.seller.displayName} (${item.seller.ratingAvg.toFixed(1)}★)`
        : item.seller.displayName,
    ),
    ...attributeRows,
  ];
  const rows = diffOnly ? allRows.filter(hasDifference) : allRows;
  const crossMode = new Set(listings.map((item) => item.modeKey)).size > 1;

  const copyAiPrompt = async () => {
    const codes = listings.map((item) => item.publicCode).join(', ');
    const prompt = `Compare these Sell-Ox listings (${codes}) by fair price, specs, and red flags using compare_listings.`;
    try {
      await navigator.clipboard.writeText(prompt);
      setNotice({ id: Date.now(), text: t('comparePromptCopied') });
    } catch {
      setNotice({ id: Date.now(), text: prompt });
    }
  };

  return (
    <div className="sx-listing-m sx-listing-compare">
      <label className="sx-listing-compare-diff">
        <span>{t('compareDiffOnlyLabel')}</span>
        <input
          type="checkbox"
          role="switch"
          checked={diffOnly}
          onChange={(e) => setDiffOnly(e.target.checked)}
        />
      </label>

      {crossMode ? (
        <p className="sx-listing-compare-warning">
          <SxIcon name="warning" size={20} />
          <span>{t('compareCrossModeWarning')}</span>
        </p>
      ) : null}

      <div className="sx-listing-compare-scroll">
        <table>
          <thead>
            <tr>
              <th scope="col">{t('compareMetricHeader')}</th>
              {listings.map((item) => (
                <th key={item.id} scope="col">
                  <span className="sx-listing-compare-code">
                    <span>{item.publicCode}</span>
                    {onRemoveListing ? (
                      <button
                        type="button"
                        aria-label={`${t('savedRemove')} ${item.publicCode}`}
                        onClick={() => onRemoveListing(item.id)}
                      >
                        <SxIcon name="close" size={18} />
                      </button>
                    ) : null}
                  </span>
                  <Link href={`/listing/${encodeURIComponent(item.id)}`}>
                    <span>{item.title}</span>
                    <b>{item.price.shortFormatted || item.price.formatted}</b>
                    {item.status === 'SOLD' ? (
                      <em>{t('compareSoldBadge')}</em>
                    ) : null}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} data-different={hasDifference(row)}>
                <th scope="row">{row.label}</th>
                {listings.map((item) => {
                  const isBest = row.bestListingId === item.id;
                  return (
                    <td key={item.id} data-best={isBest}>
                      {isBest ? (
                        <SxIcon name="check_circle" size={16} strokeWidth={2.2} />
                      ) : null}
                      <span>{row.values[item.id] ?? '—'}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {addForm ? <div className="sx-listing-compare-add">{addForm}</div> : null}
      </div>

      <div className="sx-listing-compare-foot">
        <button
          type="button"
          className="sx-listing-btn"
          onClick={() => void copyAiPrompt()}
        >
          <SxIcon name="copy" size={20} />
          {t('compareCopyAiPrompt')}
        </button>
      </div>

      {notice ? (
        <div
          key={notice.id}
          role="status"
          className="sx-listing-snackbar"
          data-above-cta="true"
        >
          {notice.text}
        </div>
      ) : null}
    </div>
  );
}
