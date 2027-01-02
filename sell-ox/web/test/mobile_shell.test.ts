import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  isMobileSearchView,
  isMobileTabRoot,
  mobileParentPath,
  mobileTitleKeyFor,
} from '../src/lib/mobileBar';

const params = (query: string) => new URLSearchParams(query);
const messages = JSON.parse(
  readFileSync(fileURLToPath(new URL('../src/i18n/messages/en.json', import.meta.url)), 'utf8'),
) as Record<string, string>;

describe('mobile shell matches the app router', () => {
  it('shows the mode bar and bottom navigation on the four tab pages only', () => {
    for (const path of ['/', '/explore', '/deals', '/me']) {
      expect(isMobileTabRoot(path, params('')), path).toBe(true);
    }
    for (const path of ['/sell', '/me/settings', '/listing/abc', '/notifications', '/login']) {
      expect(isMobileTabRoot(path, params('')), path).toBe(false);
    }
  });

  it('treats an open chat and the search view as pushed pages', () => {
    expect(isMobileTabRoot('/deals', params('c=conversation'))).toBe(false);
    expect(isMobileTabRoot('/', params('focus=search'))).toBe(false);
    expect(isMobileTabRoot('/', params('q=activa'))).toBe(true);
    expect(isMobileSearchView('/explore', params('focus=search'))).toBe(false);
  });

  it('uses fixed titles that exist and need no parameters', () => {
    const paths = [
      '/me/settings', '/me/alerts', '/me/ai', '/inbox/agent-actions', '/notifications',
      '/assistant', '/sell', '/deals', '/help', '/verification/callback',
    ];
    for (const path of paths) {
      const key = mobileTitleKeyFor(path);
      expect(key, path).not.toBeNull();
      expect(messages[key!], path).toBeTruthy();
      expect(messages[key!], path).not.toContain('{');
    }
    expect(mobileTitleKeyFor('/seller/abc')).toBeNull();
  });

  it('sends Back to the parent tab after a direct visit', () => {
    expect(mobileParentPath('/deals')).toBe('/deals');
    expect(mobileParentPath('/me/saved')).toBe('/me');
    expect(mobileParentPath('/notifications')).toBe('/me');
    expect(mobileParentPath('/listing/abc')).toBe('/');
  });
});
