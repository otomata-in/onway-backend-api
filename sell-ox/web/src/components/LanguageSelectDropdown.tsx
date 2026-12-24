'use client';

import type { LocaleSwitcherOption, SupportedWebLocale } from '../lib/seoMetadata';

export interface LanguageSelectDropdownProps {
  readonly activeLocale: SupportedWebLocale;
  readonly options: readonly LocaleSwitcherOption[];
  readonly label: string;
}

export function LanguageSelectDropdown({
  activeLocale,
  options,
  label,
}: LanguageSelectDropdownProps) {
  return (
    <select
      aria-label={label}
      value={activeLocale}
      onChange={(event) => {
        const nextCode = event.target.value;
        const selected = options.find((opt) => opt.code === nextCode);
        if (selected && typeof window !== 'undefined') {
          window.location.assign(selected.href);
        }
      }}
      style={{
        padding: '6px 10px',
        borderRadius: '999px',
        fontSize: '13px',
        fontWeight: 600,
        color: '#0F172A',
        backgroundColor: '#FFFFFF',
        border: '1px solid #CBD5E1',
        cursor: 'pointer',
        maxWidth: '220px',
      }}
    >
      {options.map((opt) => (
        <option key={opt.code} value={opt.code} lang={opt.bcp47}>
          {opt.nativeName} — {opt.englishName}
          {opt.reviewed ? '' : ' (Beta)'}
        </option>
      ))}
    </select>
  );
}
