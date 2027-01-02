import type { MouseEvent } from 'react';

/** True while the page before this one in the browser history is the dealer list. */
export const listReturn = { canGoBack: false };

/** Not a click that opens the link in another tab or window. */
export function isPlainClick(event: MouseEvent): boolean {
  return !(event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
}
