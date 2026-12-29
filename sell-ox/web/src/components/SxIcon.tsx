import type { CSSProperties, ReactNode } from 'react';

export type SxIconName =
  // 11 Modes
  | 'grid_view'
  | 'home_work'
  | 'directions_car'
  | 'smartphone'
  | 'kitchen'
  | 'chair'
  | 'checkroom'
  | 'sports_esports'
  | 'pets'
  | 'factory'
  | 'card_giftcard'
  // Navigation & Actions
  | 'map'
  | 'explore'
  | 'view_agenda'
  | 'add'
  | 'add_circle'
  | 'forum'
  | 'chat'
  | 'person'
  | 'search'
  | 'auto_awesome'
  | 'smart_toy'
  | 'notifications'
  | 'dark_mode'
  | 'light_mode'
  | 'menu'
  | 'close'
  | 'open_in_new'
  | 'arrow_forward'
  | 'arrow_back'
  | 'chevron_down'
  | 'chevron_right'
  | 'check'
  | 'check_circle'
  | 'bookmark'
  | 'favorite'
  | 'tune'
  | 'location_on'
  | 'my_location'
  | 'verified'
  | 'shield'
  | 'star'
  | 'trending_down'
  | 'trending_up'
  | 'handshake'
  | 'calendar_today'
  | 'schedule'
  | 'warning'
  | 'sell'
  | 'local_offer'
  | 'code'
  | 'settings'
  | 'logout'
  | 'login'
  | 'compare_arrows'
  | 'hub'
  | 'gavel'
  | 'storefront'
  | 'videocam'
  | 'share'
  | 'info';

export interface SxIconProps {
  readonly name: SxIconName | (string & {});
  readonly size?: number;
  readonly color?: string;
  readonly className?: string;
  readonly style?: CSSProperties;
  readonly strokeWidth?: number;
  readonly 'aria-hidden'?: boolean;
}

function renderIconPaths(name: string): ReactNode {
  switch (name) {
    // 11 Modes
    case 'grid_view':
      return (
        <>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.8" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.8" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.8" />
        </>
      );
    case 'home_work':
      return (
        <>
          <path d="M3 11.5L9.5 6l6.5 5.5" />
          <path d="M5 10v9.5h9V10" />
          <path d="M14 9V4.5h6.5v15H14" />
          <path d="M17 8.5h.01M17 12h.01M17 15.5h.01" />
        </>
      );
    case 'directions_car':
      return (
        <>
          <path d="M5 11.5l1.6-4.5A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.5L19 11.5" />
          <rect x="3.5" y="11.5" width="17" height="5.5" rx="2" />
          <path d="M6 17v2M18 17v2" />
          <circle cx="7.2" cy="14.2" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="16.8" cy="14.2" r="0.8" fill="currentColor" stroke="none" />
        </>
      );
    case 'smartphone':
      return (
        <>
          <rect x="6.5" y="2.5" width="11" height="19" rx="2.4" />
          <path d="M10.5 18h3" />
        </>
      );
    case 'kitchen':
      return (
        <>
          <rect x="5" y="3" width="14" height="18" rx="2.2" />
          <path d="M5 10.5h14" />
          <path d="M8.5 6.5v1.5M8.5 13.5v3" />
        </>
      );
    case 'chair':
      return (
        <>
          <path d="M6 11V6.5A2.5 2.5 0 0 1 8.5 4h7A2.5 2.5 0 0 1 18 6.5V11" />
          <path d="M4 11.5a2 2 0 0 1 2 2V16h12v-2.5a2 2 0 0 1 2-2v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-4z" />
          <path d="M7 17.5V20M17 17.5V20" />
        </>
      );
    case 'checkroom':
      return (
        <>
          <path d="M12 7a2 2 0 1 0-2-2" />
          <path d="M12 7v2l8.2 5.4a1.4 1.4 0 0 1-.8 2.6H4.6a1.4 1.4 0 0 1-.8-2.6L12 9z" />
        </>
      );
    case 'sports_esports':
      return (
        <>
          <path d="M6.5 7.5h11a3.5 3.5 0 0 1 3.4 2.7l.8 4.2a2.6 2.6 0 0 1-4.3 2.4l-2-1.8H8.6l-2 1.8a2.6 2.6 0 0 1-4.3-2.4l.8-4.2A3.5 3.5 0 0 1 6.5 7.5z" />
          <path d="M7.5 11.5h3M9 10v3" />
          <circle cx="15.5" cy="11" r="0.8" fill="currentColor" stroke="none" />
          <circle cx="17.2" cy="12.6" r="0.8" fill="currentColor" stroke="none" />
        </>
      );
    case 'pets':
      return (
        <>
          <circle cx="6.2" cy="9.5" r="1.6" />
          <circle cx="10" cy="6.5" r="1.6" />
          <circle cx="14" cy="6.5" r="1.6" />
          <circle cx="17.8" cy="9.5" r="1.6" />
          <path d="M12 11.5c-2.6 0-4.8 2.1-4.8 4.3 0 1.4 1.1 2.2 2.4 2.2 1 0 1.6-.4 2.4-.4s1.4.4 2.4.4c1.3 0 2.4-.8 2.4-2.2 0-2.2-2.2-4.3-4.8-4.3z" />
        </>
      );
    case 'factory':
      return (
        <>
          <path d="M3.5 20V9.5l5.5 3V9.5l5.5 3V5h5.5v15H3.5z" />
          <path d="M8 16h.01M12 16h.01M16 16h.01" />
        </>
      );
    case 'card_giftcard':
      return (
        <>
          <rect x="3.5" y="8" width="17" height="12.5" rx="2" />
          <path d="M3.5 12.5h17M12 8v12.5" />
          <path d="M12 8H8.8a2.2 2.2 0 1 1 0-4.4C11 3.6 12 8 12 8z" />
          <path d="M12 8h3.2a2.2 2.2 0 1 0 0-4.4C13 3.6 12 8 12 8z" />
        </>
      );

    // Navigation & Core UI
    case 'map':
      return (
        <>
          <path d="M3.5 6.5l5.5-2.5 6 2.5 5.5-2.5v13.5L15 20l-6-2.5-5.5 2.5V6.5z" />
          <path d="M9 4v13.5M15 6.5V20" />
        </>
      );
    case 'explore':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M15.8 8.2l-2.3 5.3-5.3 2.3 2.3-5.3 5.3-2.3z" />
        </>
      );
    case 'view_agenda':
      return (
        <>
          <rect x="3.5" y="4" width="17" height="6.5" rx="1.8" />
          <rect x="3.5" y="13.5" width="17" height="6.5" rx="1.8" />
        </>
      );
    case 'add':
      return <path d="M12 5v14M5 12h14" />;
    case 'add_circle':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </>
      );
    case 'forum':
    case 'chat':
      return (
        <>
          <path d="M4.5 6.5A2.5 2.5 0 0 1 7 4h10a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 17 16H9.5L5 19.5V16a2.5 2.5 0 0 1-.5-1.5v-8z" />
          <path d="M8.5 9.5h7M8.5 12.5h4.5" />
        </>
      );
    case 'person':
      return (
        <>
          <circle cx="12" cy="8" r="3.8" />
          <path d="M5 19.5c.8-3.4 3.6-5.2 7-5.2s6.2 1.8 7 5.2" />
        </>
      );
    case 'search':
      return (
        <>
          <circle cx="11" cy="11" r="6.8" />
          <path d="M16.2 16.2L20.5 20.5" />
        </>
      );
    case 'auto_awesome':
      return (
        <>
          <path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3z" />
          <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
        </>
      );
    case 'smart_toy':
      return (
        <>
          <rect x="4" y="7" width="16" height="12" rx="3" />
          <path d="M12 3.5V7M9 12.5h.01M15 12.5h.01M9.5 16h5" />
          <path d="M2 12v2M22 12v2" />
        </>
      );
    case 'notifications':
      return (
        <>
          <path d="M6.5 16.5h11l-1.3-2.2V10a4.2 4.2 0 1 0-8.4 0v4.3l-1.3 2.2z" />
          <path d="M10 19.5a2 2 0 0 0 4 0" />
        </>
      );
    case 'dark_mode':
      return <path d="M20.2 14.8A8.2 8.2 0 0 1 9.2 3.8a8.5 8.5 0 1 0 11 11z" />;
    case 'light_mode':
      return (
        <>
          <circle cx="12" cy="12" r="4.2" />
          <path d="M12 2.5v2.2M12 19.3v2.2M4.7 4.7l1.6 1.6M17.7 17.7l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.7 19.3l1.6-1.6M17.7 6.3l1.6-1.6" />
        </>
      );
    case 'menu':
      return <path d="M4 7h16M4 12h16M4 17h16" />;
    case 'close':
      return <path d="M6 6l12 12M18 6L6 18" />;
    case 'open_in_new':
      return (
        <>
          <path d="M14 4.5h5.5V10" />
          <path d="M19.5 4.5L11 13" />
          <path d="M18 13.5v4a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />
        </>
      );
    case 'arrow_forward':
      return <path d="M5 12h14M13 6l6 6-6 6" />;
    case 'arrow_back':
      return <path d="M19 12H5M11 6l-6 6 6 6" />;
    case 'chevron_down':
      return <path d="M6 9l6 6 6-6" />;
    case 'chevron_right':
      return <path d="M9 6l6 6-6 6" />;
    case 'check':
      return <path d="M5 12.5l4.5 4.5L19 7.5" />;
    case 'check_circle':
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M8.5 12.5l2.4 2.4 4.8-5.2" />
        </>
      );
    case 'bookmark':
      return <path d="M6.5 4.5h11a1.5 1.5 0 0 1 1.5 1.5v14l-7-4-7 4V6a1.5 1.5 0 0 1 1.5-1.5z" />;
    case 'favorite':
      return (
        <path d="M12 20s-7.5-4.8-7.5-10.2A4.3 4.3 0 0 1 12 6.8a4.3 4.3 0 0 1 7.5 3C19.5 15.2 12 20 12 20z" />
      );
    case 'tune':
      return (
        <>
          <path d="M4 7h9M17 7h3M4 17h3M11 17h9" />
          <circle cx="15" cy="7" r="2" />
          <circle cx="9" cy="17" r="2" />
        </>
      );
    case 'location_on':
      return (
        <>
          <path d="M12 21s6.5-5.6 6.5-11A6.5 6.5 0 1 0 5.5 10c0 5.4 6.5 11 6.5 11z" />
          <circle cx="12" cy="10" r="2.2" />
        </>
      );
    case 'my_location':
      return (
        <>
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" stroke="none" />
          <path d="M12 2.5V6M12 18v3.5M2.5 12H6M18 12h3.5" />
        </>
      );
    case 'verified':
      return (
        <>
          <path d="M12 3l2.3 1.7 2.8-.2 1.1 2.6 2.3 1.7-.7 2.8.7 2.8-2.3 1.7-1.1 2.6-2.8-.2L12 21l-2.3-1.7-2.8.2-1.1-2.6-2.3-1.7.7-2.8-.7-2.8 2.3-1.7 1.1-2.6 2.8.2L12 3z" />
          <path d="M8.8 12.2l2.1 2.1 4.3-4.5" />
        </>
      );
    case 'shield':
      return (
        <>
          <path d="M12 3l7 3v5.5c0 4.6-3 7.8-7 9.5-4-1.7-7-4.9-7-9.5V6l7-3z" />
          <path d="M9 12l2 2 4-4" />
        </>
      );
    case 'star':
      return (
        <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.2 1 5.8L12 17l-5.2 2.7 1-5.8-4.3-4.2 5.9-.9L12 3.5z" />
      );
    case 'trending_down':
      return <path d="M3.5 7.5l6 6 4-4 7 7M15.5 16.5h5v-5" />;
    case 'trending_up':
      return <path d="M3.5 16.5l6-6 4 4 7-7M15.5 7.5h5v5" />;
    case 'handshake':
      return (
        <>
          <path d="M3.5 11.5l3.5-3.5h4l2 2 4-3.5 3.5 3.5-5.5 6.5a2.5 2.5 0 0 1-3.5 0L8 13" />
          <path d="M3.5 11.5l4 4" />
        </>
      );
    case 'calendar_today':
      return (
        <>
          <rect x="4" y="5.5" width="16" height="15" rx="2" />
          <path d="M8 3.5v4M16 3.5v4M4 10.5h16" />
        </>
      );
    case 'schedule':
      return (
        <>
          <circle cx="12" cy="12" r="8.5" />
          <path d="M12 7.5V12l3 2" />
        </>
      );
    case 'warning':
      return (
        <>
          <path d="M12 3.8L21 19.5H3L12 3.8z" />
          <path d="M12 9.5v4.5M12 17h.01" />
        </>
      );
    case 'sell':
    case 'local_offer':
      return (
        <>
          <path d="M4.5 11.2V5.5a1 1 0 0 1 1-1h5.7l8.5 8.5a1.5 1.5 0 0 1 0 2.1l-4.6 4.6a1.5 1.5 0 0 1-2.1 0l-8.5-8.5z" />
          <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" stroke="none" />
        </>
      );
    case 'code':
      return <path d="M8.5 8l-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13" />;
    case 'settings':
      return (
        <>
          <circle cx="12" cy="12" r="3" />
          <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-1.8-.3 1.6 1.6 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-1-1.5 1.6 1.6 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0 .3-1.8 1.6 1.6 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.5-1 1.6 1.6 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3h.1a1.6 1.6 0 0 0 .9-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8v.1a1.6 1.6 0 0 0 1.5.9H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
        </>
      );
    case 'logout':
      return (
        <>
          <path d="M10 4.5H6a1.5 1.5 0 0 0-1.5 1.5v12A1.5 1.5 0 0 0 6 19.5h4" />
          <path d="M14.5 8l4.5 4-4.5 4M9.5 12H19" />
        </>
      );
    case 'login':
      return (
        <>
          <path d="M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4" />
          <path d="M9.5 8L14 12l-4.5 4M4.5 12H14" />
        </>
      );
    case 'compare_arrows':
      return <path d="M7.5 14.5H19M15.5 11l3.5 3.5-3.5 3.5M16.5 9.5H5M8.5 6L5 9.5 8.5 13" />;
    case 'hub':
      return (
        <>
          <circle cx="12" cy="12" r="2.5" />
          <circle cx="5.5" cy="6.5" r="2" />
          <circle cx="18.5" cy="6.5" r="2" />
          <circle cx="12" cy="19.5" r="2" />
          <path d="M7.2 7.8l3 2.6M16.8 7.8l-3 2.6M12 14.5v3" />
        </>
      );
    case 'gavel':
      return (
        <>
          <path d="M13.5 5.5l5 5-3 3-5-5 3-3z" />
          <path d="M11 10.5l-6.5 6.5M14 19.5h7" />
        </>
      );
    case 'storefront':
      return (
        <>
          <path d="M4 9l1.4-4.5h13.2L20 9" />
          <path d="M4 9a2.5 2.5 0 0 0 4 2 2.5 2.5 0 0 0 4 0 2.5 2.5 0 0 0 4 0 2.5 2.5 0 0 0 4-2" />
          <path d="M5.5 11.5V19.5h13v-8" />
        </>
      );
    case 'videocam':
      return (
        <>
          <rect x="3.5" y="6.5" width="12.5" height="11" rx="2" />
          <path d="M16 10.5l4.5-2.5v8L16 13.5" />
        </>
      );
    case 'share':
      return (
        <>
          <circle cx="18" cy="5.5" r="2.2" />
          <circle cx="6" cy="12" r="2.2" />
          <circle cx="18" cy="18.5" r="2.2" />
          <path d="M8 10.9l8-4.3M8 13.1l8 4.3" />
        </>
      );
    case 'info':
    default:
      return (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </>
      );
  }
}

export function SxIcon({
  name,
  size = 18,
  color = 'currentColor',
  className,
  style,
  strokeWidth = 1.9,
  'aria-hidden': ariaHidden = true,
}: SxIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={{
        display: 'inline-block',
        verticalAlign: 'middle',
        flexShrink: 0,
        ...style,
      }}
      aria-hidden={ariaHidden}
    >
      {renderIconPaths(name)}
    </svg>
  );
}
