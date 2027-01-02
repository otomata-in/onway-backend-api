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
  | 'checklist'
  | 'category'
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
  | 'translate'
  | 'feedback'
  | 'lock'
  | 'list'
  | 'layers'
  | 'radar'
  | 'public'
  | 'refresh'
  | 'undo'
  | 'zoom_in'
  | 'zoom_in_map'
  | 'edit'
  | 'visibility'
  | 'inventory'
  | 'notifications_active'
  | 'assistant'
  | 'fact_check'
  | 'insights'
  | 'rocket_launch'
  | 'pause_circle'
  | 'play_circle'
  | 'autorenew'
  | 'copy'
  | 'delete'
  | 'error'
  | 'mail'
  | 'block'
  | 'key'
  | 'data_saver'
  | 'help'
  | 'publish'
  | 'lock_open'
  | 'download'
  | 'badge'
  | 'circle'
  | 'more_vert'
  | 'view_list'
  | 'notifications_off'
  | 'hourglass'
  | 'list_alt'
  | 'photo_camera'
  | 'photo_library'
  | 'add_photo'
  | 'edit_note'
  | 'link'
  | 'mic'
  | 'straighten'
  | 'payments'
  | 'polyline'
  | 'history'
  | 'send'
  | 'visibility_off'
  | 'timeline'
  | 'phone_in_talk'
  | 'phone_disabled'
  | 'add_comment'
  | 'chat_bubble'
  | 'stop'
  | 'sort'
  | 'near_me'
  | 'search_off'
  | 'image'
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
    case 'category':
      return (
        <>
          <path d="M12 3.5l4 6.5H8l4-6.5z" />
          <circle cx="17.2" cy="17" r="3.3" />
          <path d="M4 14h6v6H4z" />
        </>
      );
    case 'checklist':
      return <path d="M3.5 6.5L5 8l3-3M3.5 16.5L5 18l3-3M12 7h9M12 17h9" />;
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
    case 'translate':
      return (
        <path d="M3 5.5h11M8.5 3v2.5M12 5.5c-1 4-4.2 7.6-8.5 9.5M5.5 8.5c1.2 2.8 3.4 5 6 6.2M11.5 21l4.5-11 4.5 11M13.2 17h5.6" />
      );
    case 'feedback':
      return (
        <path d="M4.5 3.5h15a1.5 1.5 0 0 1 1.5 1.5v11a1.5 1.5 0 0 1-1.5 1.5H7L3 21V5a1.5 1.5 0 0 1 1.5-1.5zM12 7v4M12 13.8h.01" />
      );
    case 'lock':
      return (
        <>
          <rect x="5" y="10.5" width="14" height="10" rx="2" />
          <path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5v2" />
        </>
      );
    case 'list':
      return <path d="M8.5 6.5H20M8.5 12H20M8.5 17.5H20M4 6.5h.01M4 12h.01M4 17.5h.01" />;
    case 'layers':
      return <path d="M12 3.5l8.5 5L12 13.5 3.5 8.5zM4 13.5l8 4.7 8-4.7" />;
    case 'radar':
      return (
        <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.2" /></>
      );
    case 'public':
      return (
        <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c5 5.5 5 12.5 0 18M12 3c-5 5.5-5 12.5 0 18" /></>
      );
    case 'refresh':
      return <path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3L20 9.2M20 4.5v4.7h-4.7" />;
    case 'undo':
      return <path d="M8 4.5L4 8.5l4 4M4.5 8.5H14a5.5 5.5 0 0 1 0 11H8" />;
    case 'zoom_in':
      return (
        <><circle cx="10.5" cy="10.5" r="6.5" /><path d="M15.5 15.5L20.5 20.5M10.5 8v5M8 10.5h5" /></>
      );
    case 'zoom_in_map':
      return <path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5M9 9L4 4M15 9l5-5M9 15l-5 5M15 15l5 5" />;
    case 'edit':
      return <path d="M4 20l1-4.2L16.2 4.6a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L8.2 19 4 20zM14.5 6.5l3 3" />;
    case 'visibility':
      return (<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" /></>);
    case 'inventory':
      return (<><rect x="3.5" y="4" width="17" height="4.5" rx="1" /><path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M9.5 12.5h5" /></>);
    case 'notifications_active':
      return <path d="M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5l1.5-1.5zM10 20.5a2 2 0 0 0 4 0M3 9.5A8 8 0 0 1 6 4M21 9.5A8 8 0 0 0 18 4" />;
    case 'assistant':
      return <path d="M5.5 3.5h13A1.5 1.5 0 0 1 20 5v12a1.5 1.5 0 0 1-1.5 1.5H15l-3 3-3-3H5.5A1.5 1.5 0 0 1 4 17V5a1.5 1.5 0 0 1 1.5-1.5zM12 6.5l1.2 3.3 3.3 1.2-3.3 1.2L12 15.500l-1.2-3.300L7.500 11l3.300-1.200L12 6.500z" />;
    case 'fact_check':
      return (<><rect x="3" y="4.500" width="18" height="15" rx="1.800" /><path d="M6.500 9h4M6.500 12.500h4M6.500 16h2.500M13.500 12.200l1.800 1.800 3-3.600" /></>);
    case 'insights':
      return (<><path d="M3.500 17l5-6 4.500 3.500L20 7" /><path d="M6 4l.6 1.700L8.300 6.300l-1.700.6L6 8.600l-.6-1.700-1.700-.6 1.700-.6L6 4z" /></>);
    case 'rocket_launch':
      return (<><path d="M9 15c0-5.500 4-10.500 11-11 .5 0 .5 0 .5.500-.5 7-5.500 11-11 11L9 15zM9.500 9H6l-2.500 3.500 4 .8M15 14.500V18l-3.500 2.500-.8-4M5.500 16c-1.300.8-1.800 2.500-2 4.500 2-.2 3.700-.7 4.500-2" /><circle cx="14.800" cy="9.200" r="1.500" /></>);
    case 'pause_circle':
      return (<><circle cx="12" cy="12" r="9" /><path d="M10 9v6M14 9v6" /></>);
    case 'play_circle':
      return (<><circle cx="12" cy="12" r="9" /><path d="M10.300 8.800l5 3.200-5 3.200V8.800z" /></>);
    case 'autorenew':
      return <path d="M5.500 14.500A7 7 0 0 1 15 5.700M18.500 9.500A7 7 0 0 1 9 18.300M13 3l2.500 2.700L13 8.500M11 21l-2.500-2.700L11 15.500" />;
    case 'copy':
      return (<><rect x="8" y="7.500" width="11.500" height="13" rx="1.800" /><path d="M5 16.500V5.500a2 2 0 0 1 2-2h8.500" /></>);
    case 'delete':
      return <path d="M4.500 6.500h15M9 6.500V4h6v2.500M6.500 6.500V19A1.500 1.500 0 0 0 8 20.500h8a1.500 1.500 0 0 0 1.500-1.500V6.500M10 10.500v6M14 10.500v6" />;
    case 'error':
      return (<><circle cx="12" cy="12" r="9" /><path d="M12 7.500V13M12 16h.01" /></>);
    case 'mail':
      return (<><rect x="3" y="5" width="18" height="14" rx="1.800" /><path d="M3.500 7l8.500 6 8.500-6" /></>);
    case 'block':
      return (<><circle cx="12" cy="12" r="9" /><path d="M5.700 5.700l12.600 12.600" /></>);
    case 'key':
      return (<><circle cx="7.500" cy="12" r="3.800" /><path d="M11.300 12H21M17.500 12v3.500M14.500 12v2.500" /></>);
    case 'data_saver':
      return (<><path d="M13 3.100A9 9 0 1 1 4 16M3.200 12.500A9 9 0 0 1 9.500 3.400" /><path d="M12 8.500v7M8.500 12h7" /></>);
    case 'help':
      return (<><circle cx="12" cy="12" r="9" /><path d="M9.500 9.700a2.500 2.500 0 1 1 3.700 2.200c-.8.400-1.200.9-1.200 1.800M12 16.800h.01" /></>);
    case 'publish':
      return <path d="M5 4h14M12 20V8M7 12.500l5-5 5 5" />;
    case 'lock_open':
      return (<><rect x="5" y="10.500" width="14" height="10" rx="2" /><path d="M8 10.500V7a4 4 0 0 1 7.700-1.500M12 14.500v2" /></>);
    case 'download':
      return <path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14" />;
    case 'badge':
      return (<><rect x="3" y="7" width="18" height="13" rx="1.800" /><path d="M9.500 7V4h5v3M13.500 12h4M13.500 15.500h4" /><circle cx="8.500" cy="12.300" r="1.600" /><path d="M5.800 17c.4-1.400 1.400-2 2.700-2s2.300.6 2.700 2" /></>);
    case 'circle':
      return <circle cx="12" cy="12" r="8.500" />;
    case 'more_vert':
      return (
        <>
          <circle cx="12" cy="5.5" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="12" cy="12" r="1.7" fill="currentColor" stroke="none" />
          <circle cx="12" cy="18.5" r="1.7" fill="currentColor" stroke="none" />
        </>
      );
    case 'view_list':
      return <path d="M4 6h3M4 12h3M4 18h3M10.5 6H20M10.5 12H20M10.5 18H20" strokeWidth="3.4" strokeLinecap="butt" />;
    case 'notifications_off':
      return <path d="M7.3 7.6A5.6 5.6 0 0 0 6.5 10.5V16L5 18h13M9.2 5.6A5.5 5.5 0 0 1 17.5 10.5v3.8M10.2 20.5a2 2 0 0 0 3.6 0M4 4l16 16.5" />;
    case 'hourglass':
      return <path d="M7 3.5h10M7 20.5h10M8 3.5v4l4 4.5-4 4.5v4M16 3.5v4L12 12l4 4.5v4" />;
    case 'list_alt':
      return <path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM7.5 8.5h1M7.5 12h1M7.5 15.5h1M11 8.5h5.5M11 12h5.5M11 15.5h5.5" />;
    case 'photo_camera':
      return (
        <>
          <path d="M4.5 7.5h3L9 5.5h6l1.5 2h3a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5V9a1.5 1.5 0 0 1 1.5-1.5z" />
          <circle cx="12" cy="13" r="3.2" />
        </>
      );
    case 'photo_library':
      return (
        <>
          <rect x="7" y="3.5" width="13.5" height="13.5" rx="1.8" />
          <path d="M3.5 7.5v11A1.5 1.5 0 0 0 5 20h11.5" />
          <path d="M9.5 14l2.8-3.5 2 2.3 1.5-1.8L18 14z" />
        </>
      );
    case 'add_photo':
      return (
        <>
          <path d="M13 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <path d="M6 17.5l3-4 2.3 2.8 1.7-2.1 3 3.3z" />
          <path d="M19 2v6M16 5h6" />
        </>
      );
    case 'edit_note':
      return (
        <>
          <path d="M4 7h11M4 11h11M4 15h6" />
          <path d="M12.5 19.5v-2.2l6-6 2.2 2.2-6 6z" />
        </>
      );
    case 'link':
      return (
        <>
          <path d="M10 8H7.5a4 4 0 0 0 0 8H10M14 8h2.5a4 4 0 0 1 0 8H14M8.5 12h7" />
        </>
      );
    case 'mic':
      return (
        <>
          <rect x="9" y="3" width="6" height="11" rx="3" />
          <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" />
        </>
      );
    case 'straighten':
      return (
        <>
          <rect x="2.5" y="7.5" width="19" height="9" rx="1.5" />
          <path d="M6.5 7.5v4M10 7.5v3M14 7.5v4M17.5 7.5v3" />
        </>
      );
    case 'payments':
      return (
        <>
          <rect x="2.5" y="6" width="16" height="10.5" rx="1.5" />
          <circle cx="10.5" cy="11.2" r="2.2" />
          <path d="M21.5 9v9.5a1 1 0 0 1-1 1H6" />
        </>
      );
    case 'polyline':
      return (
        <>
          <path d="M6 17.5L9.5 7.5l8 2.5-2 8z" />
          <circle cx="6" cy="17.5" r="1.8" />
          <circle cx="9.5" cy="6.5" r="1.8" />
          <circle cx="18" cy="10" r="1.8" />
          <circle cx="15.5" cy="18" r="1.8" />
        </>
      );
    case 'history':
      return (
        <>
          <path d="M4 12a8 8 0 1 0 2.6-5.9L4 8.5" />
          <path d="M4 4.5v4h4M12 8v4.5l3 1.8" />
        </>
      );
    case 'image':
      return (
        <>
          <rect x="3.5" y="4.5" width="17" height="15" rx="2" />
          <path d="M6.5 16.5l3.5-4.5 2.5 3 2-2.500 3 4" />
        </>
      );
    case 'sort':
      return <path d="M4 7h16M4 12h11M4 17h6" />;
    case 'near_me':
      return <path d="M20 4L4 10.8l7 2.2 2.2 7L20 4z" />;
    case 'search_off':
      return <path d="M10 4.5a6 6 0 0 1 5.4 8.6M15 15l5.5 5.5M10 16.5a6 6 0 0 1-5.4-8.6M3.5 3.5l14 14" />;
    case 'send':
      return (
        <path d="M3.5 20.5L21 12 3.5 3.5v6.6L15 12 3.5 13.9v6.6z" fill="currentColor" strokeWidth="0.6" />
      );
    case 'visibility_off':
      return (
        <path d="M4 4l16 16M9.9 5.7A9.6 9.6 0 0 1 12 5.5c4.4 0 7.9 2.7 9.5 6.5a10.6 10.6 0 0 1-2.8 3.9M6.3 7.7A10.7 10.7 0 0 0 2.5 12c1.6 3.8 5.1 6.5 9.5 6.5 1.5 0 2.9-.3 4.2-.9M9.9 9.9a3 3 0 0 0 4.2 4.2" />
      );
    case 'timeline':
      return (
        <path d="M5.6 16a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0zM11.1 9.5a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0zM16.1 14a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0zM21.6 7a1.6 1.6 0 1 1-3.2 0 1.6 1.6 0 0 1 3.2 0zM5.1 14.8l3.3-4M10.7 10.6l2.6 2.3M15.5 12.7l3.5-4.4" />
      );
    case 'phone_in_talk':
      return (
        <path d="M7.7 3.5H4.6a1.1 1.1 0 0 0-1.1 1.2C4 13 11 20 19.3 20.5a1.1 1.1 0 0 0 1.2-1.1v-3.1l-4-1.3-1.9 1.9a14 14 0 0 1-7.5-7.5L9 7.5zM14 3.8a6.2 6.2 0 0 1 6.2 6.2M14 7.3a2.7 2.7 0 0 1 2.7 2.7" />
      );
    case 'phone_disabled':
      return (
        <path d="M4 4l16 16M7.7 3.5H4.6a1.1 1.1 0 0 0-1.1 1.2c.3 4.3 2.3 8.3 5.3 11.2M13 18.9c2 .9 4.1 1.5 6.3 1.6a1.1 1.1 0 0 0 1.2-1.1v-3.1l-4-1.3" />
      );
    case 'add_comment':
      return (
        <path d="M4.5 3.5h15A1.5 1.5 0 0 1 21 5v15.5L17.5 17h-13A1.5 1.5 0 0 1 3 15.5V5a1.5 1.5 0 0 1 1.5-1.5zM12 6.8v6.8M8.6 10.2h6.8" />
      );
    case 'chat_bubble':
      return (
        <path d="M4.5 3.5h15A1.5 1.5 0 0 1 21 5v11a1.5 1.5 0 0 1-1.5 1.5H7L3 21V5a1.5 1.5 0 0 1 1.5-1.5z" />
      );
    case 'stop':
      return (
        <rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" />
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
