/**
 * Bilingual (`en` + `ml`) Push & In-App Notification Template Registry.
 *
 * Implements docs/04_BACKEND_API_SPEC.md §6 across all 18 canonical NotificationType
 * values from docs/00_FOUNDATION_DECISIONS.md §5.
 *
 * Placeholder keys (`{{...}}`) are 100% identical between `en` and `ml` templates.
 * For ergonomic compatibility with workers passing `*Ml` keys (e.g. `statusLabelMl`),
 * `interpolateTemplate(..., 'ml')` automatically prefers `${key}Ml` when provided.
 */

import type { SupportedLanguage } from '../constants.js';

export const I18N_NOTIFICATION_TYPES = [
  'NEW_MATCH',
  'PRICE_DROP',
  'NEW_MESSAGE',
  'OFFER_RECEIVED',
  'OFFER_UPDATED',
  'VISIT_REQUESTED',
  'VISIT_UPDATED',
  'VISIT_REMINDER',
  'LISTING_EXPIRING',
  'LISTING_EXPIRED',
  'LISTING_APPROVED',
  'LISTING_REJECTED',
  'LISTING_SOLD_WATCHED',
  'AGENT_ACTION_PENDING',
  'AGENT_ACTION_RESULT',
  'REVIEW_RECEIVED',
  'SAFETY_ALERT',
  'SYSTEM',
] as const;

export type I18nNotificationType = (typeof I18N_NOTIFICATION_TYPES)[number];

export const NOTIFICATION_CHANNELS = [
  'alerts',
  'messages',
  'deals',
  'account',
  'agent_actions',
  'safety',
] as const;

export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

export interface BilingualCopy {
  readonly en: string;
  readonly ml: string;
}

export interface NotificationTemplateEntry {
  readonly type: I18nNotificationType;
  readonly channel: NotificationChannel;
  readonly title: BilingualCopy;
  readonly body: BilingualCopy;
  readonly ctaLabel: BilingualCopy;
  readonly deepLink: string;
  readonly collapseKey: string;
  readonly bypassQuietHours: boolean;
}

export type TemplateVariableValue = string | number | boolean | null | undefined;
export type TemplateVariables = Readonly<Record<string, TemplateVariableValue>>;

export interface RenderedNotification {
  readonly type: I18nNotificationType;
  readonly language: SupportedLanguage;
  readonly channel: NotificationChannel;
  readonly title: string;
  readonly body: string;
  readonly ctaLabel: string;
  readonly deepLink: string;
  readonly collapseKey: string;
  readonly bypassQuietHours: boolean;
}

const PLACEHOLDER_REGEX = /\{\{([a-zA-Z0-9_]+)\}\}/g;

/**
 * Extracts sorted unique placeholder keys (`{{key}}`) from a template string.
 */
export function extractTemplatePlaceholders(template: string): string[] {
  const found = new Set<string>();
  for (const match of template.matchAll(PLACEHOLDER_REGEX)) {
    const key = match[1];
    if (key) {
      found.add(key);
    }
  }
  return [...found].sort();
}

/**
 * Interpolates `{{key}}` tokens in `template` using `vars`.
 * When `lang === 'ml'`, automatically prefers `vars[`${key}Ml`]` if defined and non-null,
 * falling back to `vars[key]`. Unsupplied tokens remain `{{key}}`.
 */
export function interpolateTemplate(
  template: string,
  vars?: TemplateVariables,
  lang: SupportedLanguage = 'en',
): string {
  if (!vars) {
    return template;
  }

  return template.replace(PLACEHOLDER_REGEX, (fullMatch, key: string) => {
    if (lang === 'ml') {
      const mlVal = vars[`${key}Ml`];
      if (mlVal !== undefined && mlVal !== null) {
        return String(mlVal);
      }
    }
    const val = vars[key];
    if (val !== undefined && val !== null) {
      return String(val);
    }
    return fullMatch;
  });
}

/**
 * Canonical registry of all 18 `NotificationType` templates from `04_BACKEND_API_SPEC.md §6`.
 */
export const NOTIFICATION_TEMPLATES: Readonly<
  Record<I18nNotificationType, NotificationTemplateEntry>
> = Object.freeze({
  NEW_MATCH: {
    type: 'NEW_MATCH',
    channel: 'alerts',
    title: {
      en: 'New match: {{searchName}}',
      ml: 'പുതിയ പൊരുത്തം: {{searchName}}',
    },
    body: {
      en: '{{title}} · {{priceFormatted}} in {{locality}}',
      ml: '{{title}} · {{priceFormatted}} ({{locality}})',
    },
    ctaLabel: {
      en: 'View Listing',
      ml: 'കാണുക',
    },
    deepLink: 'sellox://listing/{{listingId}}',
    collapseKey: 'match_{{savedSearchId}}',
    bypassQuietHours: false,
  },
  PRICE_DROP: {
    type: 'PRICE_DROP',
    channel: 'alerts',
    title: {
      en: 'Price dropped {{dropPct}}%',
      ml: 'വില {{dropPct}}% കുറഞ്ഞു',
    },
    body: {
      en: '{{title}} is now {{newPrice}} (was {{oldPrice}})',
      ml: '{{title}} ഇപ്പോൾ {{newPrice}} (മുൻപ് {{oldPrice}})',
    },
    ctaLabel: {
      en: 'Check Deal',
      ml: 'വില കാണുക',
    },
    deepLink: 'sellox://listing/{{listingId}}',
    collapseKey: 'price_{{listingId}}',
    bypassQuietHours: false,
  },
  NEW_MESSAGE: {
    type: 'NEW_MESSAGE',
    channel: 'messages',
    title: {
      en: '{{senderName}}',
      ml: '{{senderName}}',
    },
    body: {
      en: '{{listingTitle}}: {{preview}}',
      ml: '{{listingTitle}}: {{preview}}',
    },
    ctaLabel: {
      en: 'Reply',
      ml: 'മറുപടി',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'chat_{{conversationId}}',
    bypassQuietHours: true,
  },
  OFFER_RECEIVED: {
    type: 'OFFER_RECEIVED',
    channel: 'deals',
    title: {
      en: 'New offer: {{amountFormatted}}',
      ml: 'പുതിയ ഓഫർ: {{amountFormatted}}',
    },
    body: {
      en: '{{buyerName}} offered {{amountFormatted}} for {{listingTitle}}',
      ml: '{{listingTitle}}-ന് {{buyerName}} {{amountFormatted}} വാഗ്ദാനം ചെയ്തു',
    },
    ctaLabel: {
      en: 'Review Offer',
      ml: 'ഓഫർ കാണുക',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'offer_{{conversationId}}',
    bypassQuietHours: true,
  },
  OFFER_UPDATED: {
    type: 'OFFER_UPDATED',
    channel: 'deals',
    title: {
      en: 'Offer {{statusLabel}}',
      ml: 'ഓഫർ {{statusLabel}}',
    },
    body: {
      en: '{{listingTitle}}: {{amountFormatted}} by {{actorName}}',
      ml: '{{listingTitle}}: {{actorName}} ({{amountFormatted}})',
    },
    ctaLabel: {
      en: 'Open Deal',
      ml: 'ഡീൽ തുറക്കുക',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'offer_{{conversationId}}',
    bypassQuietHours: true,
  },
  VISIT_REQUESTED: {
    type: 'VISIT_REQUESTED',
    channel: 'deals',
    title: {
      en: 'Visit request for {{listingTitle}}',
      ml: 'സന്ദർശന അഭ്യർത്ഥന: {{listingTitle}}',
    },
    body: {
      en: '{{actorName}} suggested {{visitTimeIst}} at {{locationName}}',
      ml: '{{visitTimeIst}}-ന് {{locationName}}-ൽ കാണാൻ {{actorName}} അഭ്യർത്ഥിച്ചു',
    },
    ctaLabel: {
      en: 'Respond',
      ml: 'പ്രതികരിക്കുക',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'visit_{{visitId}}',
    bypassQuietHours: true,
  },
  VISIT_UPDATED: {
    type: 'VISIT_UPDATED',
    channel: 'deals',
    title: {
      en: 'Visit {{statusLabel}}',
      ml: 'സന്ദർശനം {{statusLabel}}',
    },
    body: {
      en: '{{listingTitle}} · {{visitTimeIst}}',
      ml: '{{listingTitle}} · {{visitTimeIst}}',
    },
    ctaLabel: {
      en: 'View Visit',
      ml: 'കാണുക',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'visit_{{visitId}}',
    bypassQuietHours: true,
  },
  VISIT_REMINDER: {
    type: 'VISIT_REMINDER',
    channel: 'deals',
    title: {
      en: 'Upcoming meet-up in 2 hours',
      ml: '2 മണിക്കൂറിനുള്ളിൽ കൂടിക്കാഴ്ച',
    },
    body: {
      en: '{{listingTitle}} at {{locationName}} ({{visitTimeIst}})',
      ml: '{{locationName}}-ൽ {{visitTimeIst}}-ന് ({{listingTitle}})',
    },
    ctaLabel: {
      en: 'View Spot',
      ml: 'സ്ഥലം കാണുക',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'visit_rem_{{visitId}}',
    bypassQuietHours: true,
  },
  LISTING_EXPIRING: {
    type: 'LISTING_EXPIRING',
    channel: 'account',
    title: {
      en: 'Listing expires in 3 days',
      ml: 'പരസ്യം 3 ദിവസത്തിനുള്ളിൽ അവസാനിക്കും',
    },
    body: {
      en: 'Renew {{listingTitle}} for free to keep getting leads',
      ml: '{{listingTitle}} സൗജന്യമായി പുതുക്കുക',
    },
    ctaLabel: {
      en: 'Renew',
      ml: 'പുതുക്കുക',
    },
    deepLink: 'sellox://me/listings',
    collapseKey: 'expiring_{{listingId}}',
    bypassQuietHours: false,
  },
  LISTING_EXPIRED: {
    type: 'LISTING_EXPIRED',
    channel: 'account',
    title: {
      en: 'Listing expired',
      ml: 'പരസ്യ കാലാവധി അവസാനിച്ചു',
    },
    body: {
      en: '{{listingTitle}} is no longer visible. Renew anytime.',
      ml: '{{listingTitle}} ഇപ്പോൾ മറച്ചിരിക്കുന്നു. എപ്പോൾ വേണമെങ്കിലും പുതുക്കാം.',
    },
    ctaLabel: {
      en: 'Renew Now',
      ml: 'ഇപ്പോൾ പുതുക്കുക',
    },
    deepLink: 'sellox://me/listings',
    collapseKey: 'expired_{{listingId}}',
    bypassQuietHours: false,
  },
  LISTING_APPROVED: {
    type: 'LISTING_APPROVED',
    channel: 'account',
    title: {
      en: 'Listing is now live!',
      ml: 'പരസ്യം ലൈവായി!',
    },
    body: {
      en: '{{listingTitle}} is visible to buyers nearby',
      ml: '{{listingTitle}} ഇപ്പോൾ സമീപത്തുള്ളവർക്ക് കാണാം',
    },
    ctaLabel: {
      en: 'View Live',
      ml: 'കാണുക',
    },
    deepLink: 'sellox://listing/{{listingId}}',
    collapseKey: 'status_{{listingId}}',
    bypassQuietHours: false,
  },
  LISTING_REJECTED: {
    type: 'LISTING_REJECTED',
    channel: 'account',
    title: {
      en: 'Listing needs attention',
      ml: 'പരസ്യത്തിൽ മാറ്റം ആവശ്യമാണ്',
    },
    body: {
      en: "{{listingTitle}} wasn't approved: {{reason}}",
      ml: '{{listingTitle}} അംഗീകരിക്കാനായില്ല: {{reason}}',
    },
    ctaLabel: {
      en: 'Edit Listing',
      ml: 'തിരുത്തുക',
    },
    deepLink: 'sellox://sell/draft/{{listingId}}',
    collapseKey: 'status_{{listingId}}',
    bypassQuietHours: true,
  },
  LISTING_SOLD_WATCHED: {
    type: 'LISTING_SOLD_WATCHED',
    channel: 'alerts',
    title: {
      en: 'Watched item sold',
      ml: 'നിങ്ങൾ സേവ് ചെയ്ത ഇനം വിറ്റുപോയി',
    },
    body: {
      en: '{{listingTitle}} was marked sold. Explore similar nearby.',
      ml: '{{listingTitle}} വിറ്റുപോയി. സമാനമായവ സമീപത്ത് തിരയുക.',
    },
    ctaLabel: {
      en: 'See Similar',
      ml: 'സമാനമായവ',
    },
    deepLink: 'sellox://listing/{{listingId}}',
    collapseKey: 'sold_{{listingId}}',
    bypassQuietHours: false,
  },
  AGENT_ACTION_PENDING: {
    type: 'AGENT_ACTION_PENDING',
    channel: 'agent_actions',
    title: {
      en: 'Approve AI action: {{actionLabel}}',
      ml: 'AI നടപടി സ്ഥിരീകരിക്കുക: {{actionLabel}}',
    },
    body: {
      en: '{{clientName}} wants to {{summary}}',
      ml: '{{clientName}}: {{summary}}',
    },
    ctaLabel: {
      en: 'Review & Approve',
      ml: 'പരിശോധിക്കുക',
    },
    deepLink: 'sellox://inbox/agent-actions',
    collapseKey: 'agent_{{actionId}}',
    bypassQuietHours: true,
  },
  AGENT_ACTION_RESULT: {
    type: 'AGENT_ACTION_RESULT',
    channel: 'agent_actions',
    title: {
      en: 'AI action {{statusLabel}}',
      ml: 'AI നടപടി {{statusLabel}}',
    },
    body: {
      en: '{{summary}}',
      ml: '{{summary}}',
    },
    ctaLabel: {
      en: 'View Details',
      ml: 'വിശദാംശങ്ങൾ',
    },
    deepLink: 'sellox://inbox/agent-actions',
    collapseKey: 'agent_res_{{actionId}}',
    bypassQuietHours: false,
  },
  REVIEW_RECEIVED: {
    type: 'REVIEW_RECEIVED',
    channel: 'account',
    title: {
      en: 'You received a {{rating}}★ review',
      ml: 'നിങ്ങൾക്ക് {{rating}}★ റിവ്യൂ ലഭിച്ചു',
    },
    body: {
      en: '{{reviewerName}} rated your deal for {{listingTitle}}',
      ml: '{{listingTitle}} ഡീലിന് {{reviewerName}} റേറ്റിംഗ് നൽകി',
    },
    ctaLabel: {
      en: 'View Profile',
      ml: 'പ്രൊഫൈൽ',
    },
    deepLink: 'sellox://seller/{{revieweeId}}',
    collapseKey: 'review_{{reviewId}}',
    bypassQuietHours: false,
  },
  SAFETY_ALERT: {
    type: 'SAFETY_ALERT',
    channel: 'safety',
    title: {
      en: 'Safety notice in chat',
      ml: 'സുരക്ഷാ മുന്നറിയിപ്പ്',
    },
    body: {
      en: '{{warningShort}} — never pay advances before inspection.',
      ml: '{{warningShort}} — നേരിട്ട് കാണാതെ മുൻകൂർ പണം നൽകരുത്.',
    },
    ctaLabel: {
      en: 'Safety Tips',
      ml: 'നിർദ്ദേശങ്ങൾ',
    },
    deepLink: 'sellox://deals/{{conversationId}}',
    collapseKey: 'safety_{{conversationId}}',
    bypassQuietHours: true,
  },
  SYSTEM: {
    type: 'SYSTEM',
    channel: 'account',
    title: {
      en: '{{title}}',
      ml: '{{title}}',
    },
    body: {
      en: '{{body}}',
      ml: '{{body}}',
    },
    ctaLabel: {
      en: 'Open',
      ml: 'തുറക്കുക',
    },
    deepLink: 'sellox://notifications',
    collapseKey: 'sys_{{notificationId}}',
    bypassQuietHours: false,
  },
});

function resolveSupportedLanguage(lang?: SupportedLanguage | string | null): SupportedLanguage {
  if (!lang) {
    return 'en';
  }
  const normalized = lang.trim().toLowerCase();
  if (normalized === 'ml' || normalized.startsWith('ml-') || normalized.startsWith('ml_')) {
    return 'ml';
  }
  return 'en';
}

/**
 * Renders a localized push/in-app notification payload from the canonical template registry.
 */
export function renderNotificationTemplate(
  type: I18nNotificationType,
  lang: SupportedLanguage | string | null | undefined,
  vars: TemplateVariables = {},
): RenderedNotification {
  const entry = NOTIFICATION_TEMPLATES[type];
  if (!entry) {
    throw new Error(`Unknown NotificationType '${String(type)}'`);
  }

  const language = resolveSupportedLanguage(lang);

  return {
    type: entry.type,
    language,
    channel: entry.channel,
    title: interpolateTemplate(entry.title[language], vars, language),
    body: interpolateTemplate(entry.body[language], vars, language),
    ctaLabel: interpolateTemplate(entry.ctaLabel[language], vars, language),
    deepLink: interpolateTemplate(entry.deepLink, vars, language),
    collapseKey: interpolateTemplate(entry.collapseKey, vars, language),
    bypassQuietHours: entry.bypassQuietHours,
  };
}

