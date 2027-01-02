const KNOWN: readonly (readonly [RegExp, string])[] = [
  [/^docs\.google\.com\/spreadsheets/, 'Google Sheet'],
  [/^docs\.google\.com\/document/, 'Google Doc'],
  [/^docs\.google\.com\/presentation/, 'Google Slides'],
  [/^(drive|docs)\.google\.com/, 'Google Drive'],
  [/^(photos\.google\.com|photos\.app\.goo\.gl)/, 'Google Photos'],
];

/** A short name for a pasted link, so nobody has to type one. */
export function linkName(url: string): string {
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, '');
  return KNOWN.find(([pattern]) => pattern.test(host + pathname))?.[1] ?? host;
}
