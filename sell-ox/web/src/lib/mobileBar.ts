'use client';

import { useEffect, useSyncExternalStore } from 'react';

/** True on the full-screen search view (`/?focus=search`), the app's Search screen. */
export function isMobileSearchView(pathname: string, params: URLSearchParams | null): boolean {
  return pathname === '/' && params?.get('focus') === 'search';
}

/**
 * Mobile shell rules (<=900px), mirroring the Flutter router: the tab roots show
 * the mode bar and bottom navigation; every other page shows a back arrow and a
 * title, without bottom navigation.
 */
export function isMobileTabRoot(pathname: string, params: URLSearchParams | null): boolean {
  if (pathname === '/deals') return !params?.get('c');
  if (isMobileSearchView(pathname, params)) return false;
  return pathname === '/' || pathname === '/explore' || pathname === '/me';
}

/** ARB keys for pages whose mobile title never depends on loaded data. */
const STATIC_TITLE_KEYS: readonly (readonly [prefix: string, arbKey: string])[] = [
  ['/me/settings', 'settingsAppBarTitle'],
  ['/me/alerts', 'alertsTitle'],
  ['/me/ai', 'aiConnectAppBarTitle'],
  ['/inbox/agent-actions', 'agentActionsAppBarTitle'],
  ['/notifications', 'notifTitle'],
  ['/assistant', 'assistantAppBarTitle'],
  ['/sell', 'sellTitle'],
  ['/deals', 'dealsTitle'],
  ['/help', 'settingsHelpFaqTitle'],
  ['/verification', 'verificationAppBarTitle'],
];

export function mobileTitleKeyFor(pathname: string): string | null {
  const match = STATIC_TITLE_KEYS.find(
    ([prefix]) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
  return match?.[1] ?? null;
}

/** Where the back arrow leads when the visitor landed directly on the page. */
export function mobileParentPath(pathname: string): string {
  if (pathname.startsWith('/deals')) return '/deals';
  if (
    pathname.startsWith('/me/') ||
    pathname.startsWith('/inbox/') ||
    pathname.startsWith('/account/') ||
    pathname.startsWith('/verification') ||
    pathname.startsWith('/notifications')
  ) {
    return '/me';
  }
  return '/';
}

let pageTitle: string | null = null;
const listeners = new Set<() => void>();

function publishTitle(next: string | null): void {
  if (pageTitle === next) return;
  pageTitle = next;
  for (const listener of listeners) listener();
}

/** Sets the mobile bar title for the mounted page, for titles that need loaded data. */
export function useMobileBarTitle(title: string | null | undefined): void {
  useEffect(() => {
    if (!title) return;
    publishTitle(title);
    return () => publishTitle(null);
  }, [title]);
}

export function useMobileBarTitleValue(): string | null {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => pageTitle,
    () => null,
  );
}
