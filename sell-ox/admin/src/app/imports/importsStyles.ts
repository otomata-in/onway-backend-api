import type { ListingImportItemStatus } from '@sellox/contracts';
import type { CSSProperties } from 'react';

// Shared inline styles, matching the rest of the console.

export const card: CSSProperties = {
  padding: '18px',
  borderRadius: '12px',
  backgroundColor: '#1E293B',
  border: '1px solid #334155',
};

export const stack = (gap: number): CSSProperties => ({
  display: 'flex',
  flexDirection: 'column',
  gap: `${gap}px`,
});

export const wrapRow = (gap: number): CSSProperties => ({
  display: 'flex',
  flexWrap: 'wrap',
  alignItems: 'center',
  gap: `${gap}px`,
});

export const heading1: CSSProperties = {
  margin: 0,
  fontSize: '24px',
  fontWeight: 700,
};

export const heading2: CSSProperties = {
  margin: 0,
  fontSize: '16px',
  fontWeight: 700,
};

export const muted: CSSProperties = {
  margin: 0,
  fontSize: '13px',
  color: '#94A3B8',
};

export const emptyState: CSSProperties = {
  ...card,
  padding: '32px',
  color: '#94A3B8',
  fontSize: '14px',
  textAlign: 'center',
};

export const input: CSSProperties = {
  padding: '9px 12px',
  borderRadius: '8px',
  border: '1px solid #475569',
  backgroundColor: '#0F172A',
  color: '#F8FAFC',
  fontSize: '13px',
  fontFamily: 'inherit',
  width: '100%',
  boxSizing: 'border-box',
};

export const codeInput: CSSProperties = {
  ...input,
  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
  lineHeight: 1.5,
  resize: 'vertical',
};

export const checkboxLabel: CSSProperties = {
  display: 'flex',
  alignItems: 'flex-start',
  gap: '8px',
  fontSize: '13px',
  color: '#E2E8F0',
  cursor: 'pointer',
};

type ButtonTone = 'primary' | 'plain' | 'danger' | 'active';

const BUTTON_TONES: Record<ButtonTone, CSSProperties> = {
  primary: {
    border: '1px solid #0284C7',
    backgroundColor: '#0369A1',
    color: '#F8FAFC',
  },
  plain: {
    border: '1px solid #334155',
    backgroundColor: '#0F172A',
    color: '#CBD5E1',
  },
  danger: {
    border: '1px solid #DC2626',
    backgroundColor: '#7F1D1D',
    color: '#FECACA',
  },
  active: {
    border: '1px solid #38BDF8',
    backgroundColor: '#0C4A6E',
    color: '#E0F2FE',
  },
};

export function button(tone: ButtonTone, disabled = false): CSSProperties {
  return {
    padding: '8px 14px',
    borderRadius: '8px',
    fontSize: '12px',
    fontWeight: 700,
    textDecoration: 'none',
    cursor: disabled ? 'not-allowed' : 'pointer',
    opacity: disabled ? 0.55 : 1,
    ...BUTTON_TONES[tone],
  };
}

const NOTICE_TONES = {
  success: {
    backgroundColor: '#064E3B',
    border: '1px solid #059669',
    color: '#A7F3D0',
  },
  warning: {
    backgroundColor: '#451A03',
    border: '1px solid #D97706',
    color: '#FDE68A',
  },
  error: {
    backgroundColor: '#450A0A',
    border: '1px solid #DC2626',
    color: '#FECACA',
  },
} satisfies Record<string, CSSProperties>;

export function notice(tone: keyof typeof NOTICE_TONES): CSSProperties {
  return {
    padding: '12px 14px',
    borderRadius: '10px',
    fontSize: '13px',
    ...NOTICE_TONES[tone],
  };
}

export const tableHead: CSSProperties = {
  padding: '10px 12px',
  textAlign: 'left',
  fontSize: '12px',
  fontWeight: 700,
  color: '#94A3B8',
  borderBottom: '1px solid #334155',
  whiteSpace: 'nowrap',
};

export const tableCell: CSSProperties = {
  padding: '12px',
  fontSize: '13px',
  verticalAlign: 'top',
  borderBottom: '1px solid #334155',
};

const STATUS_COLORS: Record<ListingImportItemStatus, readonly [string, string]> =
  {
    NEEDS_FIX: ['#DC2626', '#FECACA'],
    READY: ['#38BDF8', '#BAE6FD'],
    APPROVED: ['#818CF8', '#C7D2FE'],
    APPLIED: ['#D97706', '#FDE68A'],
    PUBLISHED: ['#059669', '#A7F3D0'],
    REJECTED: ['#64748B', '#CBD5E1'],
    UNDONE: ['#64748B', '#CBD5E1'],
  };

export function statusPill(status: ListingImportItemStatus): CSSProperties {
  const [border, color] = STATUS_COLORS[status];
  return {
    display: 'inline-block',
    padding: '2px 8px',
    borderRadius: '999px',
    fontSize: '11px',
    fontWeight: 700,
    whiteSpace: 'nowrap',
    backgroundColor: '#0F172A',
    border: `1px solid ${border}`,
    color,
  };
}
