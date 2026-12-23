/**
 * Search engines and AI crawlers are blocked unless `SEO_INDEXING=true`,
 * so demo or staging listings never end up in an index.
 */
export function isSeoIndexingEnabled(): boolean {
  return process.env['SEO_INDEXING'] === 'true';
}

/** API origin for server-side SEO fetches (`consumerApi` is a client-only module). */
export function seoApiBaseUrl(): string {
  return (process.env['SELLOX_API_BASE_URL'] ?? 'http://127.0.0.1:4100').replace(/\/+$/, '');
}
