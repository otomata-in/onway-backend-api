'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  SELLOX_MODE_THEMES,
  getModeTheme,
  type SellOxModeKey,
} from '../lib/modeThemes';
import { getLocalizedModeLabel } from '../lib/seoMetadata';
import { useWebLocale } from './LocaleProvider';
import { SxIcon } from './SxIcon';

export interface ModeSelectorSheetProps {
  readonly open: boolean;
  readonly activeModeKey: string;
  readonly colorScheme?: 'light' | 'dark';
  readonly onClose: () => void;
  readonly onSelectMode?: (modeKey: SellOxModeKey) => void;
}

export function ModeSelectorSheet({
  open,
  activeModeKey,
  colorScheme = 'light',
  onClose,
  onSelectMode,
}: ModeSelectorSheetProps) {
  const pathname = usePathname() ?? '/';
  const router = useRouter();
  const { locale, t, tArb } = useWebLocale();
  const activeTheme = getModeTheme(activeModeKey);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  const handleSelect = (modeKey: SellOxModeKey) => {
    onSelectMode?.(modeKey);
    onClose();

    if (pathname === '/') {
      const target = modeKey === 'all' ? '/' : `/?mode=${encodeURIComponent(modeKey)}`;
      router.push(target);
      return;
    }

    router.push(`/explore?mode=${encodeURIComponent(modeKey)}`);
  };

  // Rendered on the body: inside the sticky header it would sit under the bottom navigation.
  return createPortal(
    <div
      className="sx-mode-sheet-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Choose Marketplace Mode"
      onClick={onClose}
    >
      <div
        className="sx-mode-sheet-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '16px 18px 12px',
            borderBottom: '1px solid var(--sx-border-subtle)',
          }}
        >
          <div>
            <div
              style={{
                fontSize: '16px',
                fontWeight: 800,
                color: 'var(--sx-ink)',
                letterSpacing: '-0.02em',
              }}
            >
              {t('selectMode')}
            </div>
            <div
              className="sx-desktop-only"
              style={{
                fontSize: '12.5px',
                color: 'var(--sx-ink-muted)',
                marginTop: '2px',
              }}
            >
              Tailors map pins, filters, radius, and theme across Sell-Ox
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close mode selector"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '34px',
              height: '34px',
              borderRadius: '999px',
              border: '1px solid var(--sx-border)',
              backgroundColor: 'var(--sx-surface-elevated)',
              color: 'var(--sx-ink)',
              cursor: 'pointer',
            }}
          >
            <SxIcon name="close" size={18} />
          </button>
        </div>

        <div className="sx-mode-sheet-grid">
          {SELLOX_MODE_THEMES.map((mode) => {
            const isActive = mode.key === activeTheme.key;
            const palette = colorScheme === 'dark' ? mode.dark : mode.light;

            return (
              <button
                key={mode.key}
                type="button"
                onClick={() => handleSelect(mode.key)}
                aria-pressed={isActive}
                className="sx-mode-tile"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px',
                  borderRadius: '14px',
                  border: isActive
                    ? `2px solid ${palette.primary}`
                    : '1px solid var(--sx-border-subtle)',
                  backgroundColor: isActive ? palette.soft : 'var(--sx-surface)',
                  color: 'var(--sx-ink)',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'border-color 140ms ease, background-color 140ms ease',
                  width: '100%',
                }}
              >
                <span
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '999px',
                    backgroundColor: palette.soft,
                    color: palette.primary,
                    border: `1px solid ${palette.primary}33`,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <SxIcon name={mode.icon} size={20} color={palette.primary} />
                </span>

                <span className="sx-mode-tile-text" style={{ flex: 1, minWidth: 0 }}>
                  <span
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '6px',
                    }}
                  >
                    <strong
                      style={{
                        fontSize: '13.5px',
                        fontWeight: 700,
                        color: isActive ? palette.badge : 'var(--sx-ink)',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {getLocalizedModeLabel(mode.key, locale) || mode.label}
                    </strong>
                    {isActive && (
                      <SxIcon
                        name="check_circle"
                        size={17}
                        color={palette.primary}
                      />
                    )}
                  </span>
                  <span
                    style={{
                      display: 'block',
                      fontSize: '11.5px',
                      color: 'var(--sx-ink-muted)',
                      marginTop: '2px',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {mode.description}
                  </span>
                  <span className="sx-mode-tile-radius">
                    {tArb('shellRadiusKmShort', { km: mode.defaultRadiusKm })}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>,
    document.body,
  );
}
