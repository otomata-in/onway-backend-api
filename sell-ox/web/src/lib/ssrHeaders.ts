/**
 * Lets the API recognise this web server's own reads. All visitors' server-rendered
 * pages come from one address, so they would otherwise share one anonymous rate limit.
 * The variable is not `NEXT_PUBLIC_*`, so it never reaches the browser.
 */
export function ssrHeaders(): Record<string, string> {
  const token = process.env['SELLOX_WEB_SSR_TOKEN'];
  return typeof window === 'undefined' && token ? { 'x-sellox-web-token': token } : {};
}
