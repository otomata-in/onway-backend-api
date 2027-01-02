'use client';

import type { ModeKey } from '@sellox/contracts';
import { useMemo, useState } from 'react';
import { formatCompactInr, formatInr } from '../lib/consumerApi';
import { ListingSwapText } from './ListingMobileSections';
import { useT } from './LocaleProvider';
import { SxIcon } from './SxIcon';

export interface ListingModeExtrasBlockProps {
  readonly modeKey: ModeKey;
  readonly priceInr: number;
  readonly attributes?: Readonly<Record<string, unknown>>;
}

const SQFT_PER_CENT = 435.6;
const CENTS_PER_ACRE = 100;
const SQFT_PER_ACRE = SQFT_PER_CENT * CENTS_PER_ACRE; // 43,560

type AreaUnitKey = 'cents' | 'sqft' | 'acres';

function toPositiveNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) {
    return val;
  }
  if (typeof val === 'string') {
    const parsed = Number(val.replace(/,/g, '').trim());
    if (Number.isFinite(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return null;
}

function seedAreaSqftFromAttributes(
  attributes: Readonly<Record<string, unknown>> | undefined,
): number | null {
  if (!attributes) return null;

  const normalizedSqft = toPositiveNumber(attributes['area_sqft_normalized']);
  if (normalizedSqft) return normalizedSqft;

  const rawAreaValue = toPositiveNumber(attributes['area_value']);
  const rawAreaUnit =
    typeof attributes['area_unit'] === 'string'
      ? attributes['area_unit'].trim().toLowerCase()
      : '';
  if (rawAreaValue) {
    if (rawAreaUnit.startsWith('cent')) {
      return rawAreaValue * SQFT_PER_CENT;
    }
    if (rawAreaUnit.startsWith('acre')) {
      return rawAreaValue * SQFT_PER_ACRE;
    }
    if (rawAreaUnit.includes('sqm') || rawAreaUnit.includes('sq_m')) {
      return rawAreaValue * 10.7639;
    }
    return rawAreaValue;
  }

  const centsAttr =
    toPositiveNumber(attributes['plot_area_cents']) ??
    toPositiveNumber(attributes['area_cents']);
  if (centsAttr) return centsAttr * SQFT_PER_CENT;

  const acresAttr = toPositiveNumber(attributes['area_acres']);
  if (acresAttr) return acresAttr * SQFT_PER_ACRE;

  const sqftAttr =
    toPositiveNumber(attributes['built_up_sqft']) ??
    toPositiveNumber(attributes['builtUpSqft']) ??
    toPositiveNumber(attributes['carpet_sqft']) ??
    toPositiveNumber(attributes['carpetSqft']) ??
    toPositiveNumber(attributes['area_sqft']);
  if (sqftAttr) return sqftAttr;

  return null;
}

function RealEstateAreaConverter({
  initialSqft,
  priceInr,
}: {
  readonly initialSqft: number;
  readonly priceInr: number;
}) {
  const t = useT();
  const [converterOpen, setConverterOpen] = useState<boolean>(false);
  const [unit, setUnit] = useState<AreaUnitKey>(() =>
    initialSqft >= SQFT_PER_ACRE
      ? 'acres'
      : initialSqft >= SQFT_PER_CENT * 2
        ? 'cents'
        : 'sqft',
  );
  const [sqft, setSqft] = useState<number>(initialSqft);

  const cents = sqft / SQFT_PER_CENT;
  const acres = sqft / SQFT_PER_ACRE;

  const inrPerCent = priceInr > 0 && cents > 0 ? priceInr / cents : null;
  const inrPerSqft = priceInr > 0 && sqft > 0 ? priceInr / sqft : null;

  const displayInputValue = useMemo(() => {
    if (unit === 'cents') return Number(cents.toFixed(2));
    if (unit === 'acres') return Number(acres.toFixed(3));
    return Math.round(sqft);
  }, [unit, cents, acres, sqft]);

  const handleInputChange = (raw: string) => {
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    if (unit === 'cents') {
      setSqft(parsed * SQFT_PER_CENT);
    } else if (unit === 'acres') {
      setSqft(parsed * SQFT_PER_ACRE);
    } else {
      setSqft(parsed);
    }
  };

  return (
    <section
      data-testid="mode-extras-real-estate"
      className="sx-listing-extras"
      data-open={converterOpen}
      aria-labelledby="area-converter-heading"
      style={{
        marginTop: '20px',
        padding: '16px 18px',
        borderRadius: '14px',
        backgroundColor: 'var(--sx-surface-subtle)',
        border: '1px solid var(--sx-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <h2
          id="area-converter-heading"
          style={{
            margin: 0,
            fontSize: '15.5px',
            fontWeight: 800,
            color: 'var(--sx-ink)',
          }}
        >
          <ListingSwapText
            desktop={<>📐 Area &amp; Price Converter</>}
            mobile={t('listingAreaConverterTitle')}
          />
        </h2>
        <button
          type="button"
          className="sx-listing-m sx-listing-converter-toggle"
          aria-label={t('listingAreaConverterTitle')}
          aria-expanded={converterOpen}
          onClick={() => setConverterOpen((prev) => !prev)}
        >
          <SxIcon
            name="chevron_down"
            size={20}
            style={{ transform: converterOpen ? 'rotate(180deg)' : undefined }}
          />
        </button>
        <button
          type="button"
          className="sx-listing-converter-reset"
          onClick={() => setSqft(initialSqft)}
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            border: '1px solid var(--sx-border)',
            backgroundColor: 'var(--sx-surface)',
            color: 'var(--sx-ink-secondary)',
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
          }}
        >
          Reset to listing area
        </button>
      </div>

      {/* Interactive Unit Switcher & Input */}
      <div
        className="sx-listing-converter-row"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
        }}
      >
        <input
          type="number"
          min="0.01"
          step={unit === 'sqft' ? '10' : unit === 'cents' ? '0.25' : '0.01'}
          aria-label="Area value to convert"
          value={displayInputValue}
          onChange={(e) => handleInputChange(e.target.value)}
          style={{
            width: '130px',
            padding: '8px 10px',
            borderRadius: '10px',
            border: '1px solid var(--sx-border)',
            backgroundColor: 'var(--sx-surface)',
            color: 'var(--sx-ink)',
            fontSize: '14px',
            fontWeight: 700,
            fontVariantNumeric: 'tabular-nums',
          }}
        />
        <div role="tablist" aria-label="Area unit" style={{ display: 'flex', gap: '6px' }}>
          {(
            [
              { key: 'cents', label: 'Cents' },
              { key: 'sqft', label: 'Sq.ft' },
              { key: 'acres', label: 'Acres' },
            ] as const
          ).map((opt) => {
            const active = unit === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setUnit(opt.key)}
                style={{
                  padding: '7px 12px',
                  borderRadius: '999px',
                  border: active
                    ? '1px solid #047857'
                    : '1px solid var(--sx-border)',
                  backgroundColor: active ? '#047857' : 'var(--sx-surface)',
                  color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                  fontSize: '12.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Synchronized Metric Pills */}
      <div
        className="sx-listing-metrics"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(112px, 1fr))',
          gap: '8px',
        }}
      >
        <MetricPill label="Cents" value={cents.toFixed(2)} />
        <MetricPill label="Sq.ft" value={Math.round(sqft).toLocaleString('en-IN')} />
        <MetricPill label="Acres" value={acres.toFixed(3)} />
        {inrPerCent !== null ? (
          <MetricPill
            label="₹ / cent"
            value={formatCompactInr(Math.round(inrPerCent))}
            accent
          />
        ) : null}
        {inrPerSqft !== null ? (
          <MetricPill
            label="₹ / sq.ft"
            value={formatInr(Math.round(inrPerSqft))}
            accent
          />
        ) : null}
      </div>
    </section>
  );
}

const TENURE_OPTIONS = [12, 24, 36, 48, 60] as const;

function MotorsEmiCalculator({ priceInr }: { readonly priceInr: number }) {
  const t = useT();
  const [downPct, setDownPct] = useState<number>(20);
  const [annualRate, setAnnualRate] = useState<number>(9.5);
  const [tenureMonths, setTenureMonths] = useState<number>(36);

  const calc = useMemo(() => {
    const downPayment = Math.round(priceInr * (downPct / 100));
    const principal = Math.max(0, priceInr - downPayment);
    const monthlyRate = annualRate / 12 / 100;
    let monthlyEmi = 0;
    if (principal > 0 && tenureMonths > 0) {
      if (monthlyRate === 0) {
        monthlyEmi = principal / tenureMonths;
      } else {
        const factor = Math.pow(1 + monthlyRate, tenureMonths);
        monthlyEmi = (principal * monthlyRate * factor) / (factor - 1);
      }
    }
    const roundedEmi = Math.round(monthlyEmi);
    const totalPayable = roundedEmi * tenureMonths;
    const totalInterest = Math.max(0, totalPayable - principal);

    return {
      downPayment,
      principal,
      monthlyEmi: roundedEmi,
      totalInterest,
      totalPayable,
    };
  }, [priceInr, downPct, annualRate, tenureMonths]);

  return (
    <section
      data-testid="mode-extras-motors"
      className="sx-listing-extras"
      aria-labelledby="vehicle-emi-heading"
      style={{
        marginTop: '20px',
        padding: '16px 18px',
        borderRadius: '14px',
        backgroundColor: 'var(--sx-surface-subtle)',
        border: '1px solid var(--sx-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <div
        className="sx-listing-emi-head"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'baseline',
          flexWrap: 'wrap',
          gap: '8px',
        }}
      >
        <h2
          id="vehicle-emi-heading"
          style={{
            margin: 0,
            fontSize: '15.5px',
            fontWeight: 800,
            color: 'var(--sx-ink)',
          }}
        >
          <ListingSwapText
            desktop="🚗 Vehicle EMI Calculator"
            mobile={t('listingEmiEstimatorTitle')}
          />
        </h2>
        <span
          data-testid="emi-monthly-value"
          style={{
            fontSize: '20px',
            fontWeight: 800,
            color: 'var(--sx-brand)',
            fontVariantNumeric: 'tabular-nums',
          }}
        >
          <span className="sx-listing-m">{t('listingEmiMonthlyLabel')}: </span>
          {formatInr(calc.monthlyEmi)} / mo
        </span>
      </div>

      {/* Down Payment Slider (10% - 50%) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '13px',
            color: 'var(--sx-ink-secondary)',
            fontWeight: 600,
          }}
        >
          <label htmlFor="emi-down-slider">
            <ListingSwapText
              desktop="Down Payment"
              mobile={t('listingDownPaymentLabel')}
            />
          </label>
          <strong style={{ color: 'var(--sx-ink)', fontVariantNumeric: 'tabular-nums' }}>
            {downPct}% ({formatCompactInr(calc.downPayment)})
          </strong>
        </div>
        <input
          id="emi-down-slider"
          type="range"
          min={10}
          max={50}
          step={5}
          value={downPct}
          onChange={(e) => setDownPct(Number(e.target.value))}
          style={{ width: '100%', accentColor: '#7459D9' }}
        />
      </div>

      {/* Interest Rate Slider (8% - 16%) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '13px',
            color: 'var(--sx-ink-secondary)',
            fontWeight: 600,
          }}
        >
          <label htmlFor="emi-rate-slider">
            <ListingSwapText
              desktop="Interest Rate (p.a.)"
              mobile={t('listingInterestRateLabel')}
            />
          </label>
          <strong style={{ color: 'var(--sx-ink)', fontVariantNumeric: 'tabular-nums' }}>
            {annualRate.toFixed(1)}%
          </strong>
        </div>
        <input
          id="emi-rate-slider"
          type="range"
          min={8}
          max={16}
          step={0.5}
          value={annualRate}
          onChange={(e) => setAnnualRate(Number(e.target.value))}
          style={{ width: '100%', accentColor: '#7459D9' }}
        />
      </div>

      {/* Tenure Pills (24 / 36 / 48 / 60 mo) */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span
          style={{
            fontSize: '13px',
            fontWeight: 600,
            color: 'var(--sx-ink-secondary)',
          }}
        >
          <ListingSwapText desktop="Tenure" mobile={t('listingTenureLabel')} />:
        </span>
        {TENURE_OPTIONS.map((months) => {
          const active = tenureMonths === months;
          return (
            <button
              key={months}
              type="button"
              className={
                // 12 months is offered by the app only.
                months === 12 ? 'sx-listing-m sx-listing-tenure' : 'sx-listing-tenure'
              }
              aria-pressed={active}
              onClick={() => setTenureMonths(months)}
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                border: active
                  ? '1px solid var(--sx-brand)'
                  : '1px solid var(--sx-border)',
                backgroundColor: active
                  ? 'var(--sx-brand)'
                  : 'var(--sx-surface)',
                color: active ? '#FFFFFF' : 'var(--sx-ink-secondary)',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              <ListingSwapText desktop={`${months} mo`} mobile={`${months}m`} />
            </button>
          );
        })}
      </div>

      {/* Loan Summary Metrics */}
      <div
        className="sx-desktop-only"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
          gap: '8px',
        }}
      >
        <MetricPill
          label="Loan Principal"
          value={formatCompactInr(calc.principal)}
        />
        <MetricPill
          label="Total Interest"
          value={formatCompactInr(calc.totalInterest)}
        />
        <MetricPill
          label="Total Payable"
          value={formatCompactInr(calc.totalPayable)}
          accent
        />
      </div>
    </section>
  );
}

function SpecCalloutsCard({
  attributes,
}: {
  readonly attributes: Readonly<Record<string, unknown>>;
}) {
  const t = useT();
  const batteryRaw =
    toPositiveNumber(attributes['battery_health_pct']) ??
    toPositiveNumber(attributes['batteryHealthPct']);
  const batteryPct =
    batteryRaw !== null ? Math.min(100, Math.round(batteryRaw)) : null;

  const hasBill =
    attributes['bill_available'] === true ||
    attributes['billAvailable'] === true;
  const hasBox =
    attributes['box_available'] === true ||
    attributes['boxAvailable'] === true;

  const warrantyRaw =
    attributes['warranty_status'] ?? attributes['warrantyStatus'];
  const warranty =
    typeof warrantyRaw === 'string' && warrantyRaw.trim().length > 0
      ? warrantyRaw.trim()
      : null;

  const pickupRaw =
    attributes['pickup_size'] ??
    attributes['pickupSize'] ??
    attributes['pickup_available'];
  const pickupLabel =
    typeof pickupRaw === 'string' && pickupRaw.trim().length > 0
      ? pickupRaw.trim()
      : pickupRaw === true
        ? 'Available'
        : null;

  if (
    batteryPct === null &&
    !hasBill &&
    !hasBox &&
    !warranty &&
    !pickupLabel
  ) {
    return null;
  }

  const batteryColor =
    batteryPct !== null && batteryPct >= 85
      ? '#059669'
      : batteryPct !== null && batteryPct >= 70
        ? '#D97706'
        : '#DC2626';

  return (
    <section
      data-testid="mode-extras-callouts"
      className="sx-listing-extras"
      aria-labelledby="item-highlights-heading"
      style={{
        marginTop: '20px',
        padding: '16px 18px',
        borderRadius: '14px',
        backgroundColor: 'var(--sx-surface-subtle)',
        border: '1px solid var(--sx-border)',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px',
      }}
    >
      <h2
        id="item-highlights-heading"
        style={{
          margin: 0,
          fontSize: '15.5px',
          fontWeight: 800,
          color: 'var(--sx-ink)',
        }}
      >
        <ListingSwapText
          desktop={<>✨ Condition &amp; Included Highlights</>}
          mobile={t('listingGadgetCalloutsTitle')}
        />
      </h2>

      {batteryPct !== null ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '13px',
              fontWeight: 700,
              color: 'var(--sx-ink)',
            }}
          >
            <span>
              <ListingSwapText
                desktop="🔋 Battery Health"
                mobile={t('listingBatteryHealth')}
              />
            </span>
            <span style={{ color: batteryColor, fontVariantNumeric: 'tabular-nums' }}>
              {batteryPct}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={batteryPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Battery health percentage"
            style={{
              height: '8px',
              borderRadius: '999px',
              backgroundColor: 'var(--sx-surface-elevated)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${batteryPct}%`,
                height: '100%',
                borderRadius: '999px',
                backgroundColor: batteryColor,
              }}
            />
          </div>
        </div>
      ) : null}

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
        {hasBill ? (
          <HighlightChip
            icon="🧾"
            label="Original Bill Available"
            mobileLabel={t('listingBillAvailable')}
          />
        ) : null}
        {hasBox ? (
          <HighlightChip
            icon="📦"
            label="Original Box Included"
            mobileLabel={t('listingBoxAvailable')}
          />
        ) : null}
        {warranty ? (
          <HighlightChip
            icon="🛡️"
            label={`Warranty: ${warranty}`}
            mobileLabel={`${t('listingWarrantyLabel')}: ${warranty}`}
          />
        ) : null}
        {pickupLabel ? (
          <HighlightChip
            icon="🚚"
            label={`Pickup: ${pickupLabel}`}
            mobileLabel={`${t('listingPickupSizeLabel')}: ${pickupLabel}`}
          />
        ) : null}
      </div>
    </section>
  );
}

function MetricPill({
  label,
  value,
  accent = false,
}: {
  readonly label: string;
  readonly value: string;
  readonly accent?: boolean;
}) {
  return (
    <div
      className="sx-listing-metric"
      style={{
        padding: '9px 11px',
        borderRadius: '10px',
        backgroundColor: 'var(--sx-surface)',
        border: '1px solid var(--sx-border-subtle)',
      }}
    >
      <div
        style={{
          fontSize: '11.5px',
          fontWeight: 600,
          color: 'var(--sx-ink-muted)',
        }}
      >
        {label}
      </div>
      <div
        style={{
          marginTop: '2px',
          fontSize: '14.5px',
          fontWeight: 800,
          color: accent ? 'var(--sx-success)' : 'var(--sx-ink)',
          fontVariantNumeric: 'tabular-nums',
        }}
      >
        {value}
      </div>
    </div>
  );
}

function HighlightChip({
  icon,
  label,
  mobileLabel,
}: {
  readonly icon: string;
  readonly label: string;
  readonly mobileLabel: string;
}) {
  return (
    <span
      className="sx-listing-highlight"
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 11px',
        borderRadius: '999px',
        backgroundColor: 'var(--sx-surface)',
        border: '1px solid var(--sx-border)',
        color: 'var(--sx-ink)',
        fontSize: '12.5px',
        fontWeight: 700,
      }}
    >
      <span aria-hidden="true">{icon}</span>
      <ListingSwapText desktop={label} mobile={mobileLabel} />
    </span>
  );
}

export function ListingModeExtrasBlock({
  modeKey,
  priceInr,
  attributes,
}: ListingModeExtrasBlockProps) {
  if (modeKey === 'real_estate') {
    const initialSqft = seedAreaSqftFromAttributes(attributes);
    if (initialSqft === null) return null;
    return (
      <RealEstateAreaConverter initialSqft={initialSqft} priceInr={priceInr} />
    );
  }

  if (modeKey === 'motors') {
    if (priceInr <= 0) return null;
    return <MotorsEmiCalculator priceInr={priceInr} />;
  }

  if (
    modeKey === 'gadgets' ||
    modeKey === 'appliances' ||
    modeKey === 'furniture'
  ) {
    if (!attributes) return null;
    return <SpecCalloutsCard attributes={attributes} />;
  }

  return null;
}
