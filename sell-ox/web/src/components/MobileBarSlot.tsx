'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useMobileBarTitle } from '../lib/mobileBar';

export const MOBILE_BAR_ACTIONS_ID = 'sx-mobile-bar-actions';

/** Sets the mobile bar title from a server component. Renders nothing. */
export function MobileBarTitle({ title }: { readonly title: string }) {
  useMobileBarTitle(title);
  return null;
}

/**
 * Renders page actions (share, more...) at the end of the mobile title bar, like
 * `AppBar.actions` in the app. Use `className="sx-mobile-bar-btn"` for buttons.
 */
export function MobileBarActions({ children }: { readonly children: ReactNode }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => {
    setHost(document.getElementById(MOBILE_BAR_ACTIONS_ID));
  }, []);
  return host ? createPortal(children, host) : null;
}
