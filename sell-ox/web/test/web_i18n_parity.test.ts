import { describe, expect, it } from 'vitest';
import { SUPPORTED_WEB_LOCALES } from '@sellox/config/i18n';
import fs from 'node:fs';
import path from 'node:path';

describe('Web 23-language ARB catalog parity', () => {
  const messagesDir = path.join(process.cwd(), 'src', 'i18n', 'messages');
  const enJson = JSON.parse(
    fs.readFileSync(path.join(messagesDir, 'en.json'), 'utf8'),
  ) as Record<string, string>;
  const enKeys = Object.keys(enJson).sort();

  it('has all 23 generated message catalogs with 100% key parity', () => {
    expect(enKeys.length).toBeGreaterThanOrEqual(1400);
    for (const code of SUPPORTED_WEB_LOCALES) {
      const file = path.join(messagesDir, `${code}.json`);
      expect(fs.existsSync(file), `Missing web catalog for ${code}`).toBe(true);
      const data = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, string>;
      const missing = enKeys.filter((k) => typeof data[k] !== 'string' || data[k]!.trim() === '');
      expect(missing, `${code} missing keys`).toEqual([]);
    }
  });
});

