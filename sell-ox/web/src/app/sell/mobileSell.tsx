'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Steps of the mobile layout, in the app's order: Photos, Specs, Location, Price, Review. */
export type MobileStep = 1 | 2 | 3 | 4 | 5;

const MOBILE_STEPS: readonly MobileStep[] = [1, 2, 3, 4, 5];

/** Classes that hide a mounted block in the layout (desktop or mobile) whose step is not open. */
export function stepVisibility(onDesktop: boolean, onMobile: boolean): string {
  return [onDesktop ? '' : 'sx-sell-m', onMobile ? '' : 'sx-desktop-only'].join(' ').trim();
}

/** Catalog name: always English on desktop; Malayalam on mobile when that language is active. */
export function LocalName({
  en,
  ml,
  locale,
}: {
  readonly en: string;
  readonly ml?: string | null | undefined;
  readonly locale: string;
}) {
  if (locale !== 'ml' || !ml || ml === en) return <>{en}</>;
  return (
    <>
      <span className="sx-desktop-only">{en}</span>
      <span className="sx-sell-m">{ml}</span>
    </>
  );
}

export function MobileStepChips({
  labels,
  current,
  onStep,
}: {
  readonly labels: readonly string[];
  readonly current: MobileStep;
  readonly onStep: (step: MobileStep) => void;
}) {
  const rowRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const row = rowRef.current;
    const chip = row?.children[current - 1];
    if (!row || !(chip instanceof HTMLElement)) return;
    row.scrollTo({ left: chip.offsetLeft - (row.clientWidth - chip.offsetWidth) / 2 });
  }, [current]);

  return (
    <nav ref={rowRef} className="sx-sell-m sx-sell-steps">
      {MOBILE_STEPS.map((num) => (
        <button
          key={num}
          type="button"
          className="sx-sell-chip"
          aria-current={num === current ? 'step' : undefined}
          onClick={() => onStep(num)}
        >
          {num}. {labels[num - 1]}
        </button>
      ))}
    </nav>
  );
}

/** Full-width switch row, the app's `SwitchListTile`. */
export function SwitchRow({
  label,
  checked,
  onChange,
}: {
  readonly label: ReactNode;
  readonly checked: boolean;
  readonly onChange: (next: boolean) => void;
}) {
  return (
    <label className="sx-sell-m sx-sell-switch sx-sell-switch-card">
      <span>{label}</span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
