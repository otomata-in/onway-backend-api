'use client';

import { useId } from 'react';

/** Large one-tap choices that stay real radio buttons for keyboards and screen readers. */
export function RadioCards<T extends string>({
  legend,
  options,
  value,
  onChange,
  compact = false,
  disabled = false,
}: {
  readonly legend: string;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly value: T | null;
  readonly onChange: (value: T) => void;
  readonly compact?: boolean;
  readonly disabled?: boolean;
}) {
  const name = useId();
  return (
    <fieldset className="dl-fieldset" disabled={disabled}>
      <legend>{legend}</legend>
      <div className={compact ? 'dl-choices dl-choices-compact' : 'dl-choices'}>
        {options.map((option) => (
          <label key={option.value} className={`dl-choice dl-choice-${option.value.toLowerCase()}`}>
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={value === option.value}
              onChange={() => onChange(option.value)}
            />
            <span>{option.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
