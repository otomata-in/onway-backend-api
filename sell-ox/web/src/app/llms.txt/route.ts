import { SELLOX_CANONICAL_ORIGIN as O } from '../../lib/seoMetadata';

const BODY = `# Sell-Ox

> Map-first hyperlocal classifieds marketplace for Kerala and South India: cars, homes, land, mobiles and local deals.
> Listings show an approximate neighbourhood only, to protect seller privacy.

## Pages
- [Home](${O}/): latest listings and categories
- [Explore](${O}/explore): search and map discovery
- [Developers](${O}/developers): public API and MCP server
- [Privacy policy](${O}/legal/privacy)
- [Terms of use](${O}/legal/terms)
- [Prohibited items](${O}/legal/prohibited-items)
`;

export function GET(): Response {
  return new Response(BODY, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
