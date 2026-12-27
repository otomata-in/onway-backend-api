/**
 * Phase 2 `sellox://` MCP read resources (`05 §5.1`):
 *   - `sellox://modes`
 *   - `sellox://localities`
 *   - `sellox://categories/{mode}`
 *   - `sellox://safety-guide`
 */

import { CANONICAL_MODES } from '@sellox/config';
import type { Language } from '@sellox/contracts/core';
import type {
  McpResourceDefinition,
  McpResourceTemplateDefinition,
  McpToolRegistry,
} from '../transport/streamableHttp.js';

export const SELLOX_RESOURCE_URIS = Object.freeze({
  modes: 'sellox://modes',
  localities: 'sellox://localities',
  categoriesTemplate: 'sellox://categories/{mode}',
  safetyGuide: 'sellox://safety-guide',
} as const);

export interface SelloxLocalitySummary {
  readonly slug: string;
  readonly name: string;
  readonly district: string;
  readonly lat: number;
  readonly lng: number;
  readonly defaultRadiusKm: number;
}

export const DEFAULT_LOCALITIES: readonly SelloxLocalitySummary[] = Object.freeze([
  { slug: 'bengaluru', name: 'Bengaluru', district: 'Bengaluru Urban', lat: 12.9716, lng: 77.5946, defaultRadiusKm: 12 },
  { slug: 'mumbai', name: 'Mumbai', district: 'Mumbai', lat: 19.076, lng: 72.8777, defaultRadiusKm: 12 },
  { slug: 'delhi', name: 'New Delhi', district: 'New Delhi', lat: 28.6139, lng: 77.209, defaultRadiusKm: 12 },
  { slug: 'hyderabad', name: 'Hyderabad', district: 'Hyderabad', lat: 17.385, lng: 78.4867, defaultRadiusKm: 12 },
  { slug: 'chennai', name: 'Chennai', district: 'Chennai', lat: 13.0827, lng: 80.2707, defaultRadiusKm: 12 },
  { slug: 'pune', name: 'Pune', district: 'Pune', lat: 18.5204, lng: 73.8567, defaultRadiusKm: 10 },
  { slug: 'kolkata', name: 'Kolkata', district: 'Kolkata', lat: 22.5726, lng: 88.3639, defaultRadiusKm: 10 },
  { slug: 'kochi', name: 'Kochi', district: 'Ernakulam', lat: 9.9312, lng: 76.2673, defaultRadiusKm: 10 },
  { slug: 'ahmedabad', name: 'Ahmedabad', district: 'Ahmedabad', lat: 23.0225, lng: 72.5714, defaultRadiusKm: 10 },
  { slug: 'jaipur', name: 'Jaipur', district: 'Jaipur', lat: 26.9124, lng: 75.7873, defaultRadiusKm: 10 },
]);

export const SELLOX_RESOURCE_DEFINITIONS: readonly McpResourceDefinition[] = Object.freeze([
  {
    uri: SELLOX_RESOURCE_URIS.modes,
    name: 'Sell-Ox Marketplace Modes',
    description: 'Canonical list of Sell-Ox marketplace modes with bilingual names, theme color, and default radius.',
    mimeType: 'application/json',
  },
  {
    uri: SELLOX_RESOURCE_URIS.localities,
    name: 'Sell-Ox Supported Localities',
    description: 'Approximate reference localities across India supported for marketplace discovery.',
    mimeType: 'application/json',
  },
  {
    uri: SELLOX_RESOURCE_URIS.categoriesTemplate,
    name: 'Sell-Ox Mode Categories',
    description: 'Category catalog for a given marketplace mode URI template (`sellox://categories/{mode}`).',
    mimeType: 'application/json',
  },
  {
    uri: SELLOX_RESOURCE_URIS.safetyGuide,
    name: 'Sell-Ox Buyer & Seller Safety Guide',
    description: 'Bilingual marketplace safety checklist covering offline inspection, UPI scam avoidance, and public meetups.',
    mimeType: 'text/markdown',
  },
]);

export const SELLOX_RESOURCE_TEMPLATES: readonly McpResourceTemplateDefinition[] = Object.freeze([
  {
    uriTemplate: SELLOX_RESOURCE_URIS.categoriesTemplate,
    name: 'Sell-Ox Mode Categories',
    description: 'Returns categories for the specified Sell-Ox mode key.',
    mimeType: 'application/json',
  },
]);

export interface SelloxResourceContent {
  readonly uri: string;
  readonly mimeType: string;
  readonly text: string;
}

export interface SelloxResourceReadResult {
  readonly contents: readonly SelloxResourceContent[];
}

export interface SelloxResourceProviderDeps {
  readonly listCategoriesForMode?: (
    modeKey: string,
    lang: Language,
  ) => Promise<readonly { readonly key: string; readonly nameEn: string; readonly nameMl: string }[]>;
  readonly listLocalities?: () => Promise<readonly SelloxLocalitySummary[]>;
}

const SAFETY_GUIDE_EN = `# Sell-Ox Marketplace Safety Guide

1. **Meet in public places**: Prefer well-lit public spots (metro stations, malls, bank lobbies) for inspection and handover.
2. **Never pay advance deposits**: Do not send UPI/QR tokens or "delivery fees" before inspecting the item in person.
3. **Verify documents & ownership**: For vehicles and property, check original RC/title deeds and seller ID before paying.
4. **Ignore QR-to-receive requests**: Scanning a UPI QR code always *sends* money, never receives it.
5. **Keep chats on Sell-Ox**: Report suspicious links, off-platform payment requests, or pressure tactics immediately.
`;

const SAFETY_GUIDE_ML = `# Sell-Ox സുരക്ഷാ മാർഗ്ഗനിർദ്ദേശങ്ങൾ

1. **പൊതുസ്ഥലങ്ങളിൽ കണ്ടുമുട്ടുക**: സാധനം പരിശോധിക്കുന്നതിനും കൈമാറുന്നതിനും വെളിച്ചമുള്ള പൊതുസ്ഥലങ്ങൾ തിരഞ്ഞെടുക്കുക.
2. **മുൻകൂർ പണം അയക്കരുത്**: സാധനം നേരിട്ട് പരിശോധിക്കുന്നതിന് മുമ്പ് UPI അഡ്വാൻസ് നൽകരുത്.
3. **രേഖകൾ പരിശോധിക്കുക**: വാഹനങ്ങൾക്കും ഭൂമിക്കും യഥാർത്ഥ രേഖകൾ ഉറപ്പാക്കുക.
4. **QR കോഡ് തട്ടിപ്പ് സൂക്ഷിക്കുക**: പണം സ്വീകരിക്കാൻ ഒരിക്കലും QR കോഡ് സ്കാൻ ചെയ്യേണ്ടതില്ല.
`;

/**
 * Registers the 4 canonical `sellox://` Phase 2 read resources and URI templates on `registry`.
 */
export function registerSelloxResources(
  registry: McpToolRegistry,
  deps: SelloxResourceProviderDeps = {},
): McpToolRegistry {
  const resolver = async (
    uri: string,
    ctx: { readonly language: Language },
  ): Promise<SelloxResourceReadResult | null> => {
    if (uri === SELLOX_RESOURCE_URIS.modes) {
      const modes = CANONICAL_MODES.map((m) => ({
        key: m.key,
        nameEn: m.nameEn,
        nameMl: m.nameMl,
        themePrimary: m.themePrimaryHex,
        defaultRadiusKm: m.defaultRadiusKm,
        isMvp: m.isMvp,
        isVirtual: m.isVirtual,
      }));
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify({ modes }, null, 2),
          },
        ],
      };
    }

    if (uri === SELLOX_RESOURCE_URIS.localities) {
      const localities = deps.listLocalities ? await deps.listLocalities() : DEFAULT_LOCALITIES;
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify({ localities }, null, 2),
          },
        ],
      };
    }

    if (uri === SELLOX_RESOURCE_URIS.safetyGuide) {
      return {
        contents: [
          {
            uri,
            mimeType: 'text/markdown',
            text: ctx.language === 'ml' ? SAFETY_GUIDE_ML : SAFETY_GUIDE_EN,
          },
        ],
      };
    }

    const categoryMatch = /^sellox:\/\/categories\/([a-z0-9_]+)$/i.exec(uri);
    if (categoryMatch) {
      const modeKey = categoryMatch[1]!.toLowerCase();
      const mode = CANONICAL_MODES.find((m) => m.key === modeKey);
      if (!mode) {
        return null;
      }
      const categories = deps.listCategoriesForMode
        ? await deps.listCategoriesForMode(modeKey, ctx.language)
        : [];
      return {
        contents: [
          {
            uri,
            mimeType: 'application/json',
            text: JSON.stringify(
              {
                modeKey: mode.key,
                modeNameEn: mode.nameEn,
                modeNameMl: mode.nameMl,
                categories,
              },
              null,
              2,
            ),
          },
        ],
      };
    }

    return null;
  };

  for (const resource of SELLOX_RESOURCE_DEFINITIONS) {
    registry.registerResource(resource);
  }
  for (const template of SELLOX_RESOURCE_TEMPLATES) {
    registry.registerResourceTemplate(template);
  }
  registry.setResourceReader(resolver);

  return registry;
}
