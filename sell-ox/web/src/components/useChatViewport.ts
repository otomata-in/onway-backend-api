'use client';

import { useEffect } from 'react';

/**
 * Publishes the visible page height as `--sx-chat-vh`. Phone keyboards shrink the
 * visual viewport but not `100dvh`, so the composer would otherwise end up behind them.
 */
export function useChatViewport(): void {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const root = document.documentElement;
    const update = () => {
      // A pinch zoom also shrinks the visual viewport; keep the layout then.
      if (viewport.scale > 1.01) return;
      root.style.setProperty('--sx-chat-vh', `${Math.round(viewport.height)}px`);
    };
    update();
    viewport.addEventListener('resize', update);
    return () => {
      viewport.removeEventListener('resize', update);
      root.style.removeProperty('--sx-chat-vh');
    };
  }, []);
}
