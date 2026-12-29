import type { CSSProperties } from 'react';

export interface SxLoadingMarkProps {
  readonly size?: number;
  readonly label?: string;
  readonly compact?: boolean;
  readonly className?: string;
  readonly style?: CSSProperties;
}

export function SxLoadingMark({
  size = 56,
  label,
  compact = false,
  className,
  style,
}: SxLoadingMarkProps) {
  const haloSize = Math.round(size * 1.45);

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label ?? 'Loading Sell-Ox'}
      className={className}
      style={{
        display: 'inline-flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: compact ? '8px' : '12px',
        padding: compact ? '6px' : '16px',
        ...style,
      }}
    >
      <div
        className="sx-loading-mark-halo"
        style={{
          width: `${haloSize}px`,
          height: `${haloSize}px`,
          borderRadius: '999px',
          backgroundColor: '#2A1760',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          position: 'relative',
          boxShadow: '0 0 0 6px rgba(42, 23, 96, 0.16), 0 10px 28px rgba(42, 23, 96, 0.28)',
        }}
      >
        <img
          src="/sellox-mark.png"
          alt=""
          width={size}
          height={size}
          className="sx-loading-mark-img"
          style={{
            width: `${size}px`,
            height: `${size}px`,
            objectFit: 'contain',
            display: 'block',
            userSelect: 'none',
          }}
        />
      </div>

      {label && (
        <span
          style={{
            fontSize: compact ? '12.5px' : '13.5px',
            fontWeight: 600,
            color: 'var(--sx-ink-secondary)',
            letterSpacing: '-0.01em',
            textAlign: 'center',
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}
