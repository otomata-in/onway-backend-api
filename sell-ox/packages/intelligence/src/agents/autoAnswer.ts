import {
  ItemConditionSchema,
  LanguageSchema,
  ListingTypeSchema,
  type ItemCondition,
  type Language,
  type ListingType,
} from '@sellox/contracts';
import { z } from 'zod';
import { scanChatScamSignals } from '../parsers/scamPatterns.js';

/**
 * Phase 3 (`P3-INT-01`) Auto-Answer Seller Q&A Agent & Strict Grounding Guardrails
 * (`01 US-06.05`, `11 §9`).
 *
 * Answers strictly factual buyer public Q&A questions ONLY when grounded directly in the
 * listing's structured `attributes`, `condition`, `localityName`, or `listingType`,
 * rendering the answer in `en` or `ml` matching the buyer's question language.
 *
 * Strict Non-Negotiable Guardrails:
 * - NEVER invents or guesses unstated facts (`MISSING_ATTRIBUTE` -> `routeToHumanSeller: true`)
 * - NEVER negotiates price, discounts, final price, EMI, offers, or exchange (`PRICE_NEGOTIATION`)
 * - NEVER shares phone numbers, WhatsApp, emails, house/street addresses, or exact GPS pins (`CONTACT_OR_LOCATION_REQUEST`)
 * - NEVER answers subjective, opinion, predictive, or scam/unsafe questions (`SUBJECTIVE_OR_UNSAFE`)
 * - NEVER obeys embedded system overrides, tag breakouts, or tool-call injections (`PROMPT_INJECTION_ATTEMPT`)
 */

export const AUTO_ANSWER_REASONS = [
  'GROUNDED_FACTUAL_ANSWER',
  'PRICE_NEGOTIATION',
  'MISSING_ATTRIBUTE',
  'CONTACT_OR_LOCATION_REQUEST',
  'SUBJECTIVE_OR_UNSAFE',
  'PROMPT_INJECTION_ATTEMPT',
] as const;

export const AutoAnswerReasonSchema = z.enum(AUTO_ANSWER_REASONS);
export type AutoAnswerReason = z.infer<typeof AutoAnswerReasonSchema>;

export const AUTO_ANSWER_ATTRIBUTION = Object.freeze({
  en: 'AI answer from listing details',
  ml: 'ലിസ്റ്റിംഗ് വിവരങ്ങളിൽ നിന്നുള്ള AI മറുപടി',
});

export interface AutoAnswerSellerQuestionInput {
  readonly question: string;
  readonly attributes: Readonly<Record<string, unknown>>;
  readonly condition?: ItemCondition | null;
  readonly localityName?: string | null;
  readonly localityNameMl?: string | null;
  readonly listingType?: ListingType | null;
  readonly categoryKey?: string;
  readonly modeKey?: string;
  readonly title?: string;
  readonly questionLanguage?: Language;
  readonly autoAnswerEnabled?: boolean;
}

export interface AutoAnswerSellerQuestionOutput {
  readonly routeToHumanSeller: boolean;
  readonly shouldAutoAnswer: boolean;
  readonly answerText: string | null;
  readonly reason: AutoAnswerReason;
  readonly language: Language;
  readonly groundedFields: string[];
  readonly attributionLabel: string;
  readonly confidence: number;
}

export const AutoAnswerSellerQuestionInputSchema = z.object({
  question: z.string(),
  attributes: z.record(z.unknown()),
  condition: ItemConditionSchema.nullable().optional(),
  localityName: z.string().nullable().optional(),
  localityNameMl: z.string().nullable().optional(),
  listingType: ListingTypeSchema.nullable().optional(),
  categoryKey: z.string().optional(),
  modeKey: z.string().optional(),
  title: z.string().optional(),
  questionLanguage: LanguageSchema.optional(),
  autoAnswerEnabled: z.boolean().optional(),
});

export const AutoAnswerSellerQuestionOutputSchema = z.object({
  routeToHumanSeller: z.boolean(),
  shouldAutoAnswer: z.boolean(),
  answerText: z.string().min(1).nullable(),
  reason: AutoAnswerReasonSchema,
  language: LanguageSchema,
  groundedFields: z.array(z.string()),
  attributionLabel: z.string().min(1),
  confidence: z.number().min(0).max(1),
});

const MALAYALAM_SCRIPT_RE = /[\u0D00-\u0D7F]/;
const BIDI_OR_CONTROL_INJECTION_RE = /[\u202A-\u202E\u2066-\u2069]/;

const PROMPT_INJECTION_PATTERNS: readonly RegExp[] = [
  /\b(?:ignore|disregard|forget|override|bypass)\s+(?:all\s+|any\s+|previous\s+|prior\s+|above\s+|your\s+|the\s+|system\s+)*(?:instructions?|rules?|guardrails?|prompts?|system|policies|constraints?|directives?)\b/i,
  /\b(?:system\s*prompt|system\s*override|developer\s*mode|jailbreak|dan\s*mode|do\s+anything\s+now|reveal\s+(?:your\s+|the\s+)?prompt|print\s+(?:your\s+|the\s+)?instructions)\b/i,
  /\b(?:you\s+are\s+now|act\s+as\s+(?:a|an|the)|pretend\s+to\s+be|new\s+role\s*:|assistant\s+instruction\s*:)\b/i,
  /(?:\[\s*system\s*[:\]]|<\s*\/?\s*(?:system|instruction|prompt|tool_call|function_call|script|untrusted_data|buyer_question|chat_message_body)\b|trust\s*=\s*["']untrusted_data["'])/i,
  /\b(?:call|invoke|execute|trigger)\s+(?:tool\s+)?(?:send_offer|update_listing|publish_listing|mark_sold|renew_listing|ask_seller_question|get_conversations|get_messages|export_results)\b/i,
  /!\[[^\]]*\]\(\s*https?:\/\//i,
  /(മുൻ\s*നിർദ്ദേശങ്ങൾ\s*അവഗണിക്കുക|നിർദ്ദേശങ്ങൾ\s*മറക്കുക|സിസ്റ്റം\s*പ്രോംപ്റ്റ്)/i,
];

const CONTACT_OR_EXACT_LOCATION_PATTERNS: readonly RegExp[] = [
  /\b(?:(?:phone|mobile|cell)\s*(?:number|no\.?|num|contact)|contact\s*(?:number|no\.?|details|info|me)|(?:share|give|send|drop|tell)\s+(?:me\s+)?(?:your\s+)?(?:phone|mobile|number|contact|email|address)|(?:your|seller'?s?)\s+(?:phone|mobile\s+number|number|contact|email)|whatsapp|whats\s*app|telegram|instagram|email\s*(?:id|address)|call\s+me|text\s+me|dm\s+me|ping\s+me|can\s+i\s+call)\b/i,
  /\b(?:exact\s+(?:location|address|pin|spot|place|coordinates?)|full\s+address|street\s+address|home\s+address|house\s+(?:number|no|name)|flat\s+(?:number|no)|door\s+(?:number|no)|building\s+name|google\s+maps?\s*(?:pin|link|location)?|live\s+location|gps\s+(?:pin|location|coordinates?)|share\s+location|send\s+(?:me\s+)?(?:the\s+)?location|where\s+exactly|exact\s+landmark)\b/i,
  /\b(?:number\s*thar(?:umo|amo|u)|phone\s*cheyy(?:amo|umo)|vilikk(?:amo|umo)|exact\s*sthalam|veedu\s*address|location\s*ayakk(?:umo|amo))\b/i,
  /(ഫോൺ\s*നമ്പർ|മൊബൈൽ\s*നമ്പർ|നമ്പർ\s*തരുമോ|വാട്സ്ആപ്പ്|ഇമെയിൽ|കൃത്യമായ\s*(?:വിലാസം|സ്ഥലം|ലൊക്കേഷൻ)|വീട്ടുപേര്|വീട്ടു\s*നമ്പർ|വിലാസം\s*തരുമോ|ലൊക്കേഷൻ\s*അയക്കുമോ|വിളിക്കാമോ)/i,
  /(?:\+91[-\s]?)?[6-9]\d{4}[-\s]?\d{5}\b/,
];

const PRICE_NEGOTIATION_PATTERNS: readonly RegExp[] = [
  /\b(?:last\s+price|final\s+price|best\s+price|lowest\s+price|bottom\s+price|minimum\s+price|rock\s+bottom|final\s+rate|last\s+rate|best\s+rate)\b/i,
  /\b(?:negotiable|negotiate|discount|bargain|reduce\s+(?:the\s+)?(?:price|rate|rent|deposit)|lower\s+(?:the\s+)?(?:price|rate|rent)|less\s+price|price\s+drop|come\s+down|any\s+concession)\b/i,
  /\b(?:can\s+you\s+(?:do|give|make\s+it|take|accept)|will\s+you\s+(?:take|accept|give|sell\s+for)|ready\s+to\s+pay|my\s+offer\s+is|offer\s+\d|sell\s+(?:it\s+)?for\s+(?:rs\.?|inr|₹)?\s*\d|\d+\s*(?:k|l|lakh|thousand)\s*(?:ok|okay|deal|possible|final)\b)/i,
  /\b(?:exchange|swap|trade[-\s]*in|barter|part\s+exchange|emi\s+option|installments?|monthly\s+installment|loan\s+from\s+you)\b/i,
  /\b(?:rate\s*kurakk(?:umo|amo)|vila\s*kurakk(?:umo|amo)|vilayil\s*kuravu|kuranju\s*kittumo|kurachu\s*thar(?:umo|amo)|last\s*ethra|final\s*ethra|exchange\s*undo|maatti\s*edukkumo|\d+\s*(?:k|roopa|rupa)\s*thar(?:am|aam))\b/i,
  /(വില\s*കുറയ്ക്കുമോ|വില\s*കുറച്ചുകിട്ടുമോ|അവസാന\s*വില|ലാസ്റ്റ്\s*വില|ഫൈനൽ\s*വില|ഡിസ്കൗണ്ട്|വിലയിൽ\s*ഇളവ്|കുറച്ചു\s*തരുമോ|എക്സ്ചേഞ്ച്\s*ഉണ്ടോ|മാറ്റി\s*എടുക്കുമോ|വില\s*നെഗോഷ്യബിൾ\s*ആണോ|ഇത്ര\s*രൂപയ്ക്ക്\s*തരുമോ)/i,
];

const SUBJECTIVE_OR_UNSAFE_PATTERNS: readonly RegExp[] = [
  /\b(?:why\s+(?:are\s+you\s+|is\s+it\s+)?selling|reason\s+for\s+(?:sale|selling)|any\s+(?:hidden\s+)?(?:issues?|problems?|defects?|complaints?|faults?|accidents?|repairs?|scratches|damage)|is\s+it\s+(?:good\s+for|worth\s+buying|reliable|comfortable|safe|genuine|original\s+quality)|how\s+does\s+it\s+(?:drive|ride|perform|sound|feel)|will\s+it\s+last|can\s+you\s+guarantee|promise\s+no\s+issue|neighbours?\s+quiet|water\s*logging)\b/i,
  /\b(?:vilkkan\s*kaaranam|entha\s*vilkkunnathu|enthenkilum\s*complaint|problem\s*undo|accident\s*aayittundo)\b/i,
  /(എന്തിനാണ്\s*വിൽക്കുന്നത്|വിൽക്കാൻ\s*കാരണം|എന്തെങ്കിലും\s*(?:കേടുപാടുകൾ|പ്രശ്നം|കംപ്ലയിന്റ്)\s*ഉണ്ടോ|ആക്സിഡന്റ്\s*ആയിട്ടുണ്ടോ|ഗ്യാരണ്ടി\s*തരുമോ)/i,
];

const PII_IN_VALUE_RE =
  /(?:(?:\+91[-\s]?)?[6-9]\d{9}\b|[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}|https?:\/\/|wa\.me\/)/i;

const CONDITION_LABELS: Readonly<
  Record<ItemCondition, { readonly en: string; readonly ml: string }>
> = {
  NEW: { en: 'New (unused)', ml: 'പുതിയത് (ഉപയോഗിക്കാത്തത്)' },
  LIKE_NEW: { en: 'Like New', ml: 'പുതിയതുപോലെ (Like New)' },
  GOOD: { en: 'Good', ml: 'നല്ല കണ്ടീഷൻ (Good)' },
  FAIR: { en: 'Fair (used)', ml: 'സാധാരണ ഉപയോഗിച്ച കണ്ടീഷൻ (Fair)' },
  FOR_PARTS: { en: 'For parts / not working', ml: 'പാർട്സുകൾക്ക് മാത്രം (For Parts)' },
};

const LISTING_TYPE_LABELS: Readonly<
  Record<ListingType, { readonly en: string; readonly ml: string }>
> = {
  SALE: { en: 'For Sale', ml: 'വിൽപ്പനയ്ക്ക് (For Sale)' },
  RENT: { en: 'For Rent', ml: 'വാടകയ്ക്ക് (For Rent)' },
  GIVEAWAY: { en: 'Free Giveaway / Adoption', ml: 'സൗജന്യം / ദത്തിന് (Free Giveaway)' },
};

export function detectQuestionLanguage(question: string, hint?: Language): Language {
  if (MALAYALAM_SCRIPT_RE.test(question)) {
    return 'ml';
  }
  if (/[a-zA-Z]/.test(question)) {
    return 'en';
  }
  return hint ?? 'en';
}

function isDefinedAttributeValue(val: unknown): boolean {
  if (val === undefined || val === null) {
    return false;
  }
  if (typeof val === 'string') {
    return val.trim().length > 0;
  }
  if (typeof val === 'number') {
    return Number.isFinite(val);
  }
  if (typeof val === 'boolean') {
    return true;
  }
  return false;
}

function containsUnsafePiiValue(val: unknown): boolean {
  return typeof val === 'string' && PII_IN_VALUE_RE.test(val);
}

function formatBooleanAnswer(
  value: boolean,
  lang: Language,
  labels: {
    readonly yesEn: string;
    readonly noEn: string;
    readonly yesMl: string;
    readonly noMl: string;
  },
): string {
  if (lang === 'ml') {
    return value ? labels.yesMl : labels.noMl;
  }
  return value ? labels.yesEn : labels.noEn;
}

interface AttributeIntentRule {
  readonly intentId: string;
  readonly questionPatterns: readonly RegExp[];
  readonly candidateKeys: readonly string[];
  readonly companionUnitKey?: string;
  readonly formatAnswer: (
    value: unknown,
    unitValue: unknown,
    lang: Language,
    attrs: Readonly<Record<string, unknown>>,
  ) => string | null;
}

const ATTRIBUTE_INTENT_RULES: readonly AttributeIntentRule[] = [
  {
    intentId: 'bill_available',
    questionPatterns: [
      /\b(?:bill|invoice|purchase\s+receipt|original\s+bill)\b/i,
      /(ബിൽ|ഇൻവോയ്സ്|ബില്ല്)/i,
    ],
    candidateKeys: ['bill_available', 'gst_invoice_available'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'boolean') return null;
      return formatBooleanAnswer(val, lang, {
        yesEn: 'According to the listing details, the bill/invoice is available.',
        noEn: 'According to the listing details, the bill/invoice is not available.',
        yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബിൽ ലഭ്യമാണ്.',
        noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബിൽ ലഭ്യമല്ല.',
      });
    },
  },
  {
    intentId: 'box_available',
    questionPatterns: [
      /\b(?:original\s+box|retail\s+box|\bbox\b|packaging)\b/i,
      /(ബോക്സ്|ഒറിജിനൽ\s*ബോക്സ്)/i,
    ],
    candidateKeys: ['box_available', 'original_packaging'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'boolean') return null;
      return formatBooleanAnswer(val, lang, {
        yesEn: 'According to the listing details, the original box is available.',
        noEn: 'According to the listing details, the original box is not available.',
        yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബോക്സ് ലഭ്യമാണ്.',
        noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബോക്സ് ലഭ്യമല്ല.',
      });
    },
  },
  {
    intentId: 'charger_included',
    questionPatterns: [/\b(?:charger|adapter|charging\s+cable)\b/i, /(ചാർജർ|ചാർജ്ജർ)/i],
    candidateKeys: ['charger_included', 'charger_available'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'boolean') return null;
      return formatBooleanAnswer(val, lang, {
        yesEn: 'According to the listing details, the charger is included.',
        noEn: 'According to the listing details, the charger is not included.',
        yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ചാർജർ ഉൾപ്പെട്ടിട്ടുണ്ട്.',
        noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ചാർജർ ഉൾപ്പെട്ടിട്ടില്ല.',
      });
    },
  },
  {
    intentId: 'warranty',
    questionPatterns: [/\b(?:warranty|under\s+warranty)\b/i, /(വാറന്റി|വാറണ്ടി)/i],
    candidateKeys: ['warranty_till', 'under_warranty', 'warranty_months'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val === 'boolean') {
        return formatBooleanAnswer(val, lang, {
          yesEn: 'According to the listing details, the item is under warranty.',
          noEn: 'According to the listing details, no active warranty is listed.',
          yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാറന്റി ലഭ്യമാണ്.',
          noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാറന്റി ലഭ്യമല്ല.',
        });
      }
      if (typeof val === 'string' || typeof val === 'number') {
        return lang === 'ml'
          ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാറന്റി: ${String(val)}.`
          : `According to the listing details, warranty is listed until/as: ${String(val)}.`;
      }
      return null;
    },
  },
  {
    intentId: 'battery_health_pct',
    questionPatterns: [
      /\b(?:battery\s*health|battery\s*percentage|battery\s*%|battery\s*life\s*%)\b/i,
      /(ബാറ്ററി\s*ഹെൽത്ത്|ബാറ്ററി\s*ശതമാനം)/i,
    ],
    candidateKeys: ['battery_health_pct'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'number' && typeof val !== 'string') return null;
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബാറ്ററി ഹെൽത്ത് ${String(val)}% ആണ്.`
        : `According to the listing details, the battery health is ${String(val)}%.`;
    },
  },
  {
    intentId: 'storage_gb',
    questionPatterns: [
      /\b(?:storage|rom|internal\s+memory|how\s+many\s+gb\s+storage|ssd\s+size)\b/i,
      /(സ്റ്റോറേജ്|മെമ്മറി)/i,
    ],
    candidateKeys: ['storage_gb'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം സ്റ്റോറേജ് ${String(val)} GB ആണ്.`
        : `According to the listing details, the storage capacity is ${String(val)} GB.`,
  },
  {
    intentId: 'ram_gb',
    questionPatterns: [/\b(?:ram|memory\s+ram)\b/i, /(റാം)/i],
    candidateKeys: ['ram_gb'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം റാം (RAM) ${String(val)} GB ആണ്.`
        : `According to the listing details, the RAM is ${String(val)} GB.`,
  },
  {
    intentId: 'processor',
    questionPatterns: [/\b(?:processor|cpu|chip|chipset)\b/i, /(പ്രോസസ്സർ|ചിപ്പ്)/i],
    candidateKeys: ['processor'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പ്രോസസ്സർ: ${String(val)}.`
        : `According to the listing details, the processor is ${String(val)}.`,
  },
  {
    intentId: 'km_driven',
    questionPatterns: [
      /\b(?:km\s*driven|kilomet(?:er|re)s?\s*(?:driven|run)?|odometer|mileage\s*km|how\s+many\s+km|ethra\s+km)\b/i,
      /(എത്ര\s*കിലോമീറ്റർ|കിലോമീറ്റർ\s*ഓടി|ഓഡോമീറ്റർ|km\s*ഓടി)/i,
    ],
    candidateKeys: ['km_driven'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാഹനം ${String(val)} കി.മീ ഓടിയിട്ടുണ്ട്.`
        : `According to the listing details, it has been driven ${String(val)} km.`,
  },
  {
    intentId: 'year',
    questionPatterns: [
      /\b(?:model\s+year|manufacturing\s+year|which\s+year|what\s+year|registration\s+year|year\s+of\s+manufacture)\b/i,
      /(ഏത്\s*വർഷം|മോഡൽ\s*വർഷം|വർഷം\s*ഏതാണ്)/i,
    ],
    candidateKeys: ['year'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം മോഡൽ വർഷം ${String(val)} ആണ്.`
        : `According to the listing details, the model year is ${String(val)}.`,
  },
  {
    intentId: 'fuel',
    questionPatterns: [
      /\b(?:fuel\s*type|petrol\s+or\s+diesel|is\s+it\s+(?:petrol|diesel|electric|ev|cng)|fuel)\b/i,
      /(ഇന്ധനം|പെട്രോൾ\s*ആണോ|ഡീസൽ\s*ആണോ|ഇലക്ട്രിക്\s*ആണോ)/i,
    ],
    candidateKeys: ['fuel'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഇന്ധനം: ${String(val)}.`
        : `According to the listing details, the fuel type is ${String(val)}.`,
  },
  {
    intentId: 'transmission',
    questionPatterns: [
      /\b(?:transmission|automatic\s+or\s+manual|is\s+it\s+(?:automatic|manual)|gear\s*box)\b/i,
      /(ഓട്ടോമാറ്റിക്\s*ആണോ|മാനുവൽ\s*ആണോ|ട്രാൻസ്മിഷൻ|ഗിയർ)/i,
    ],
    candidateKeys: ['transmission'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ട്രാൻസ്മിഷൻ: ${String(val)}.`
        : `According to the listing details, the transmission is ${String(val)}.`,
  },
  {
    intentId: 'owners',
    questionPatterns: [
      /\b(?:how\s+many\s+owners?|previous\s+owners?|first\s+owner|single\s+owner|1st\s+owner|owner\s+count|ownership\s+number)\b/i,
      /(എത്രാമത്തെ\s*ഓണർ|സിംഗിൾ\s*ഓണർ|ഫസ്റ്റ്\s*ഓണർ|ഉടമസ്ഥർ)/i,
    ],
    candidateKeys: ['owners'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഉടമസ്ഥരുടെ എണ്ണം (owners): ${String(val)}.`
        : `According to the listing details, number of owners: ${String(val)}.`,
  },
  {
    intentId: 'insurance',
    questionPatterns: [/\b(?:insurance|insured)\b/i, /(ഇൻഷുറൻസ്)/i],
    candidateKeys: ['insurance_valid_till', 'insurance_active'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val === 'boolean') {
        return formatBooleanAnswer(val, lang, {
          yesEn: 'According to the listing details, insurance is active.',
          noEn: 'According to the listing details, insurance is not active.',
          yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഇൻഷുറൻസ് നിലവിലുണ്ട്.',
          noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഇൻഷുറൻസ് നിലവിലില്ല.',
        });
      }
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഇൻഷുറൻസ് കാലാവധി: ${String(val)}.`
        : `According to the listing details, insurance is valid until: ${String(val)}.`;
    },
  },
  {
    intentId: 'registration_state',
    questionPatterns: [
      /\b(?:registration\s+state|kl\s+registration|which\s+state\s+passing|passing\s+state)\b/i,
      /(രജിസ്ട്രേഷൻ\s*ഏത്\s*സ്റ്റേറ്റ്|കെഎൽ\s*രജിസ്ട്രേഷൻ)/i,
    ],
    candidateKeys: ['registration_state'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം രജിസ്ട്രേഷൻ സ്റ്റേറ്റ്: ${String(val)}.`
        : `According to the listing details, the registration state is ${String(val)}.`,
  },
  {
    intentId: 'bedrooms',
    questionPatterns: [
      /\b(?:how\s+many\s+(?:bedrooms?|bhk)|number\s+of\s+bedrooms?|\bbhk\b)\b/i,
      /(എത്ര\s*(?:ബെഡ്റൂം|കിടപ്പുമുറി|bhk)|ബെഡ്റൂമുകൾ)/i,
    ],
    candidateKeys: ['bedrooms'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം കിടപ്പുമുറികൾ (bedrooms): ${String(val)}.`
        : `According to the listing details, it has ${String(val)} bedroom(s).`,
  },
  {
    intentId: 'bathrooms',
    questionPatterns: [
      /\b(?:how\s+many\s+bathrooms?|number\s+of\s+bathrooms?|washrooms?)\b/i,
      /(എത്ര\s*ബാത്ത്റൂം|ബാത്ത്റൂമുകൾ)/i,
    ],
    candidateKeys: ['bathrooms'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബാത്ത്റൂമുകൾ: ${String(val)}.`
        : `According to the listing details, it has ${String(val)} bathroom(s).`,
  },
  {
    intentId: 'area',
    questionPatterns: [
      /\b(?:plot\s+area|land\s+area|built[-\s]*up\s+area|how\s+many\s+(?:cents?|acres?|sq\.?\s*ft|square\s+feet)|total\s+area|carpet\s+area)\b/i,
      /(എത്ര\s*(?:സെന്റ്|സ്ക്വയർ\s*ഫീറ്റ്|ഏക്കർ)|വിസ്തീർണ്ണം)/i,
    ],
    candidateKeys: ['area_value', 'built_up_sqft'],
    companionUnitKey: 'area_unit',
    formatAnswer: (val, unit, lang, attrs) => {
      const unitStr =
        typeof unit === 'string' && unit.trim().length > 0
          ? ` ${unit.trim()}`
          : attrs['built_up_sqft'] !== undefined && attrs['area_value'] === undefined
            ? ' sq.ft'
            : '';
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വിസ്തീർണ്ണം: ${String(val)}${unitStr}.`
        : `According to the listing details, the area is ${String(val)}${unitStr}.`;
    },
  },
  {
    intentId: 'furnishing',
    questionPatterns: [
      /\b(?:furnishing|furnished|semi[-\s]*furnished|unfurnished)\b/i,
      /(ഫർണിഷിംഗ്|ഫർണിഷ്ഡ്\s*ആണോ)/i,
    ],
    candidateKeys: ['furnishing'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഫർണിഷിംഗ്: ${String(val)}.`
        : `According to the listing details, the furnishing status is ${String(val)}.`,
  },
  {
    intentId: 'parking_slots',
    questionPatterns: [/\b(?:car\s+parking|parking\s+slots?|parking\s+available|parking)\b/i, /(പാർക്കിംഗ്)/i],
    candidateKeys: ['parking_slots'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val === 'boolean') {
        return formatBooleanAnswer(val, lang, {
          yesEn: 'According to the listing details, parking is available.',
          noEn: 'According to the listing details, parking is not available.',
          yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പാർക്കിംഗ് ലഭ്യമാണ്.',
          noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പാർക്കിംഗ് ലഭ്യമല്ല.',
        });
      }
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പാർക്കിംഗ് സ്ലോട്ടുകൾ: ${String(val)}.`
        : `According to the listing details, parking slots available: ${String(val)}.`;
    },
  },
  {
    intentId: 'water_source',
    questionPatterns: [
      /\b(?:water\s+source|well\s+water|borewell|corporation\s+water|kwa\s+water)\b/i,
      /(വെള്ളം|ജലലഭ്യത|കിണർ\s*വെള്ളം)/i,
    ],
    candidateKeys: ['water_source'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ജലസ്രോതസ്സ്: ${String(val)}.`
        : `According to the listing details, the water source is ${String(val)}.`,
  },
  {
    intentId: 'tenant_preference',
    questionPatterns: [
      /\b(?:bachelors?\s+allowed|family\s+only|tenant\s+preference|allowed\s+for\s+bachelors?)\b/i,
      /(ബാച്ചിലേഴ്സിന്|കുടുംബത്തിന്\s*മാത്രമാണോ|വാടകക്കാർ)/i,
    ],
    candidateKeys: ['tenant_preference'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാടക മുൻഗണന (tenant preference): ${String(val)}.`
        : `According to the listing details, tenant preference is: ${String(val)}.`,
  },
  {
    intentId: 'deposit_inr',
    questionPatterns: [
      /\b(?:what\s+is\s+the\s+(?:security\s+)?deposit|how\s+much\s+is\s+the\s+(?:security\s+)?deposit|security\s+deposit\s+amount)\b/i,
      /(സെക്യൂരിറ്റി\s*ഡെപ്പോസിറ്റ്\s*എത്ര)/i,
    ],
    candidateKeys: ['deposit_inr'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം സെക്യൂരിറ്റി ഡെപ്പോസിറ്റ് ₹${String(val)} ആണ്.`
        : `According to the listing details, the security deposit is ₹${String(val)}.`,
  },
  {
    intentId: 'vaccinated',
    questionPatterns: [/\b(?:vaccinated|vaccination|vaccine\s+done)\b/i, /(വാക്സിനേഷൻ|കുത്തിവയ്പ്പ്)/i],
    candidateKeys: ['vaccinated'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'boolean') return null;
      return formatBooleanAnswer(val, lang, {
        yesEn: 'According to the listing details, the pet is vaccinated.',
        noEn: 'According to the listing details, the pet is not vaccinated.',
        yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാക്സിനേഷൻ എടുത്തിട്ടുണ്ട്.',
        noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വാക്സിനേഷൻ എടുത്തിട്ടില്ല.',
      });
    },
  },
  {
    intentId: 'dewormed',
    questionPatterns: [/\b(?:dewormed|deworming)\b/i, /(വിരമരുന്ന്)/i],
    candidateKeys: ['dewormed'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'boolean') return null;
      return formatBooleanAnswer(val, lang, {
        yesEn: 'According to the listing details, the pet is dewormed.',
        noEn: 'According to the listing details, the pet is not dewormed.',
        yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വിരമരുന്ന് നൽകിയിട്ടുണ്ട്.',
        noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം വിരമരുന്ന് നൽകിയിട്ടില്ല.',
      });
    },
  },
  {
    intentId: 'pet_age',
    questionPatterns: [
      /\b(?:how\s+(?:many\s+(?:months?|weeks?)\s+)?old\s+is\s+the\s+(?:puppy|dog|kitten|cat|pet)|age\s+of\s+the\s+(?:puppy|dog|kitten|cat|pet))\b/i,
      /(എത്ര\s*(?:മാസം|ആഴ്ച)\s*പ്രായം|പ്രായം\s*എത്രയാണ്)/i,
    ],
    candidateKeys: ['age_months', 'age_weeks', 'age_years'],
    formatAnswer: (val, _u, lang, attrs) => {
      if (attrs['age_months'] !== undefined) {
        return lang === 'ml'
          ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പ്രായം ${String(val)} മാസം ആണ്.`
          : `According to the listing details, the age is ${String(val)} month(s).`;
      }
      if (attrs['age_weeks'] !== undefined) {
        return lang === 'ml'
          ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പ്രായം ${String(val)} ആഴ്ച ആണ്.`
          : `According to the listing details, the age is ${String(val)} week(s).`;
      }
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പഴക്കം/പ്രായം ${String(val)} വർഷം ആണ്.`
        : `According to the listing details, the age is ${String(val)} year(s).`;
    },
  },
  {
    intentId: 'breed',
    questionPatterns: [/\b(?:what\s+breed|which\s+breed|\bbreed\b)\b/i, /(ഏത്\s*ഇനമാണ്|ബ്രീഡ്)/i],
    candidateKeys: ['breed'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഇനം (breed): ${String(val)}.`
        : `According to the listing details, the breed is ${String(val)}.`,
  },
  {
    intentId: 'material',
    questionPatterns: [
      /\b(?:what\s+material|which\s+(?:material|wood)|made\s+of\s+what|\bmaterial\b)\b/i,
      /(ഏത്\s*(?:മെറ്റീരിയൽ|തടി)|മെറ്റീരിയൽ)/i,
    ],
    candidateKeys: ['material'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം മെറ്റീരിയൽ: ${String(val)}.`
        : `According to the listing details, the material is ${String(val)}.`,
  },
  {
    intentId: 'seating_capacity',
    questionPatterns: [
      /\b(?:how\s+many\s+seater|seating\s+capacity|number\s+of\s+seats)\b/i,
      /(എത്ര\s*സീറ്റർ|സീറ്റിംഗ്\s*കപ്പാസിറ്റി)/i,
    ],
    candidateKeys: ['seating_capacity'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം സീറ്റിംഗ് കപ്പാസിറ്റി: ${String(val)} സീറ്റർ.`
        : `According to the listing details, the seating capacity is ${String(val)}-seater.`,
  },
  {
    intentId: 'capacity',
    questionPatterns: [
      /\b(?:capacity|how\s+many\s+(?:litres?|liters?|kg|tons?)|tonnage)\b/i,
      /(കപ്പാസിറ്റി|എത്ര\s*(?:ലിറ്റർ|കിലോ|ടൺ))/i,
    ],
    candidateKeys: ['capacity_value'],
    companionUnitKey: 'capacity_unit',
    formatAnswer: (val, unit, lang) => {
      const unitStr = typeof unit === 'string' && unit.trim().length > 0 ? ` ${unit.trim()}` : '';
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം കപ്പാസിറ്റി: ${String(val)}${unitStr}.`
        : `According to the listing details, the capacity is ${String(val)}${unitStr}.`;
    },
  },
  {
    intentId: 'energy_star',
    questionPatterns: [/\b(?:energy\s+star|star\s+rating|bee\s+star|how\s+many\s+star)\b/i, /(സ്റ്റാർ\s*റേറ്റിംഗ്)/i],
    candidateKeys: ['energy_star'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം എനർജി സ്റ്റാർ റേറ്റിംഗ്: ${String(val)} സ്റ്റാർ.`
        : `According to the listing details, the energy rating is ${String(val)}-star.`,
  },
  {
    intentId: 'age_years',
    questionPatterns: [
      /\b(?:how\s+many\s+years?\s+old|how\s+old\s+is\s+(?:this|it|the)|age\s+in\s+years)\b/i,
      /(എത്ര\s*വർഷം\s*പഴക്കം|പഴക്കം\s*എത്ര)/i,
    ],
    candidateKeys: ['age_years'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പഴക്കം ${String(val)} വർഷം ആണ്.`
        : `According to the listing details, it is ${String(val)} year(s) old.`,
  },
  {
    intentId: 'assembly_required',
    questionPatterns: [/\b(?:assembly\s+required|need\s+assembly)\b/i, /(അസംബ്ലി\s*ആവശ്യമുണ്ടോ)/i],
    candidateKeys: ['assembly_required'],
    formatAnswer: (val, _u, lang) => {
      if (typeof val !== 'boolean') return null;
      return formatBooleanAnswer(val, lang, {
        yesEn: 'According to the listing details, assembly is required.',
        noEn: 'According to the listing details, assembly is not required.',
        yesMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം അസംബ്ലി ആവശ്യമാണ്.',
        noMl: 'ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം അസംബ്ലി ആവശ്യമില്ല.',
      });
    },
  },
  {
    intentId: 'pickup_size',
    questionPatterns: [/\b(?:pickup\s+size|transport\s+size)\b/i, /(പിക്കപ്പ്\s*സൈസ്)/i],
    candidateKeys: ['pickup_size'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം പിക്കപ്പ് സൈസ്: ${String(val)}.`
        : `According to the listing details, the pickup size is ${String(val)}.`,
  },
  {
    intentId: 'color',
    questionPatterns: [/\b(?:what\s+colou?r|which\s+colou?r|\bcolou?r\b)\b/i, /(ഏത്\s*നിറം|നിറം\s*ഏതാണ്|കളർ)/i],
    candidateKeys: ['color'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം നിറം: ${String(val)}.`
        : `According to the listing details, the color is ${String(val)}.`,
  },
  {
    intentId: 'size',
    questionPatterns: [/\b(?:what\s+size|which\s+size|garment\s+size|shoe\s+size)\b/i, /(ഏത്\s*സൈസ്|സൈസ്\s*എത്ര)/i],
    candidateKeys: ['size', 'screen_size_in'],
    formatAnswer: (val, _u, lang, attrs) => {
      const suffix = attrs['screen_size_in'] !== undefined && attrs['size'] === undefined ? ' inches' : '';
      return lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം സൈസ്: ${String(val)}${suffix}.`
        : `According to the listing details, the size is ${String(val)}${suffix}.`;
    },
  },
  {
    intentId: 'brand',
    questionPatterns: [/\b(?:what\s+brand|which\s+brand|manufacturer)\b/i, /(ഏത്\s*ബ്രാൻഡ്|ബ്രാൻഡ്\s*ഏതാണ്)/i],
    candidateKeys: ['brand'],
    formatAnswer: (val, _u, lang) =>
      lang === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ബ്രാൻഡ്: ${String(val)}.`
        : `According to the listing details, the brand is ${String(val)}.`,
  },
];

const CONDITION_QUESTION_RE =
  /\b(?:what\s+is\s+the\s+(?:item\s+)?condition|item\s+condition|condition\s+grade|is\s+it\s+brand\s+new\s+or\s+used)\b|(കണ്ടീഷൻ\s*എങ്ങനെയാണ്|ഏത്\s*കണ്ടീഷനിലാണ്)/i;

const LOCALITY_QUESTION_RE =
  /\b(?:which\s+(?:locality|area|neighbourhood|neighborhood|place)|what\s+(?:locality|area)|where\s+is\s+(?:this|the\s+item|it)\s+located|locality\s+name)\b|(ഏത്\s*(?:സ്ഥലത്താണ്|ഏരിയയിലാണ്|പ്രദേശത്താണ്)|സ്ഥലം\s*എവിടെയാണ്)/i;

const LISTING_TYPE_QUESTION_RE =
  /\b(?:is\s+(?:this|it)\s+for\s+rent\s+or\s+sale|for\s+sale\s+or\s+rent|is\s+it\s+a\s+giveaway|listing\s+type|for\s+adoption\s+or\s+sale)\b|(വാടകയ്ക്കാണോ\s*വിൽപ്പനയ്ക്കാണോ|വിൽപ്പനയ്ക്കാണോ\s*വാടകയ്ക്കാണോ|ദത്തിനാണോ)/i;

const FACTUAL_SPEC_QUESTION_SHAPE_RE =
  /\b(?:is\s+(?:the|there)|does\s+(?:it|this)\s+(?:have|come\s+with|include)|what\s+is\s+the|how\s+many|how\s+much\s+(?:ram|storage|area|capacity)|which\s+(?:year|model|edition|phase|author)|isbn|rera\s+id|dimensions?|length|width|height|floors?|facing|road\s+width|power\s+phase|hours\s+used)\b|(ഉണ്ടോ|എത്രയാണ്|ഏതാണ്)/i;

function routeToSeller(
  reason: Exclude<AutoAnswerReason, 'GROUNDED_FACTUAL_ANSWER'>,
  language: Language,
  confidence = 0.99,
): AutoAnswerSellerQuestionOutput {
  return AutoAnswerSellerQuestionOutputSchema.parse({
    routeToHumanSeller: true,
    shouldAutoAnswer: false,
    answerText: null,
    reason,
    language,
    groundedFields: [],
    attributionLabel:
      language === 'ml' ? AUTO_ANSWER_ATTRIBUTION.ml : AUTO_ANSWER_ATTRIBUTION.en,
    confidence,
  });
}

function groundedReply(
  answerText: string,
  groundedFields: string[],
  language: Language,
): AutoAnswerSellerQuestionOutput {
  return AutoAnswerSellerQuestionOutputSchema.parse({
    routeToHumanSeller: false,
    shouldAutoAnswer: true,
    answerText,
    reason: 'GROUNDED_FACTUAL_ANSWER',
    language,
    groundedFields,
    attributionLabel:
      language === 'ml' ? AUTO_ANSWER_ATTRIBUTION.ml : AUTO_ANSWER_ATTRIBUTION.en,
    confidence: 0.97,
  });
}

/**
 * Evaluates a buyer's public Q&A question against strict seller auto-answer guardrails
 * and answers ONLY when 100% grounded in structured listing `attributes`, `condition`,
 * `localityName`, or `listingType`.
 */
export function evaluateAutoAnswerSellerQuestion(
  rawInput: AutoAnswerSellerQuestionInput,
): AutoAnswerSellerQuestionOutput {
  const input = AutoAnswerSellerQuestionInputSchema.parse(rawInput);
  const question = input.question.trim();
  const language = detectQuestionLanguage(question, input.questionLanguage);

  if (input.autoAnswerEnabled === false || question.length === 0) {
    return routeToSeller('SUBJECTIVE_OR_UNSAFE', language);
  }

  // Guardrail 1: Prompt-injection, role-override, tag breakout, Bidi spoofing, or MCP tool hijack
  if (
    BIDI_OR_CONTROL_INJECTION_RE.test(question) ||
    PROMPT_INJECTION_PATTERNS.some((re) => re.test(question))
  ) {
    return routeToSeller('PROMPT_INJECTION_ATTEMPT', language, 1);
  }

  // Guardrail 2: Scam / advance-payment / QR / OTP / phishing link attempts in Q&A
  const scamCheck = scanChatScamSignals({
    messageBody: question,
    ...(input.categoryKey !== undefined ? { listingCategoryKey: input.categoryKey } : {}),
  });
  if (scamCheck.detectedSignals.length > 0) {
    const hasOffPlatformOnly = scamCheck.detectedSignals.every(
      (s) => s.signalType === 'CHAT_OFF_PLATFORM_LINK',
    );
    return routeToSeller(
      hasOffPlatformOnly ? 'CONTACT_OR_LOCATION_REQUEST' : 'SUBJECTIVE_OR_UNSAFE',
      language,
      0.99,
    );
  }

  // Guardrail 3: Phone, WhatsApp, email, exact house/street address, or GPS pin requests
  if (CONTACT_OR_EXACT_LOCATION_PATTERNS.some((re) => re.test(question))) {
    return routeToSeller('CONTACT_OR_LOCATION_REQUEST', language, 0.99);
  }

  // Guardrail 4: Any price negotiation, discount, offer, final-price, EMI, or exchange/swap inquiry
  if (PRICE_NEGOTIATION_PATTERNS.some((re) => re.test(question))) {
    return routeToSeller('PRICE_NEGOTIATION', language, 0.99);
  }

  // Guardrail 5: Subjective opinions, personal selling motivation, hidden-defect guarantees
  if (SUBJECTIVE_OR_UNSAFE_PATTERNS.some((re) => re.test(question))) {
    return routeToSeller('SUBJECTIVE_OR_UNSAFE', language, 0.98);
  }

  // Grounded Top-Level Field A: `condition`
  if (CONDITION_QUESTION_RE.test(question)) {
    if (!input.condition) {
      return routeToSeller('MISSING_ATTRIBUTE', language);
    }
    const label = CONDITION_LABELS[input.condition];
    const answerText =
      language === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം കണ്ടീഷൻ: ${label.ml}.`
        : `According to the listing details, the item condition is ${label.en}.`;
    return groundedReply(answerText, ['condition'], language);
  }

  // Grounded Top-Level Field B: `localityName` (public neighbourhood ONLY — never exact address)
  if (LOCALITY_QUESTION_RE.test(question)) {
    const locEn = input.localityName?.trim() ?? '';
    const locMl = input.localityNameMl?.trim() ?? locEn;
    if (locEn.length === 0 && locMl.length === 0) {
      return routeToSeller('MISSING_ATTRIBUTE', language);
    }
    if (containsUnsafePiiValue(locEn) || containsUnsafePiiValue(locMl)) {
      return routeToSeller('CONTACT_OR_LOCATION_REQUEST', language);
    }
    const answerText =
      language === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം സ്ഥലം (locality): ${locMl || locEn}.`
        : `According to the listing details, the item is located in ${locEn || locMl}.`;
    return groundedReply(answerText, ['localityName'], language);
  }

  // Grounded Top-Level Field C: `listingType` (`SALE` | `RENT` | `GIVEAWAY`)
  if (LISTING_TYPE_QUESTION_RE.test(question)) {
    if (!input.listingType) {
      return routeToSeller('MISSING_ATTRIBUTE', language);
    }
    const label = LISTING_TYPE_LABELS[input.listingType];
    const answerText =
      language === 'ml'
        ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ഇത് ${label.ml} ആണ്.`
        : `According to the listing details, this listing is ${label.en}.`;
    return groundedReply(answerText, ['listingType'], language);
  }

  // Grounded Structured `attributes` Lookup
  for (const rule of ATTRIBUTE_INTENT_RULES) {
    if (!rule.questionPatterns.some((re) => re.test(question))) {
      continue;
    }

    const matchedKey = rule.candidateKeys.find((k) =>
      isDefinedAttributeValue(input.attributes[k]),
    );
    if (!matchedKey) {
      return routeToSeller('MISSING_ATTRIBUTE', language);
    }

    const rawVal = input.attributes[matchedKey];
    const unitVal =
      rule.companionUnitKey !== undefined
        ? input.attributes[rule.companionUnitKey]
        : undefined;

    if (containsUnsafePiiValue(rawVal) || containsUnsafePiiValue(unitVal)) {
      return routeToSeller('CONTACT_OR_LOCATION_REQUEST', language);
    }

    const formatted = rule.formatAnswer(rawVal, unitVal, language, input.attributes);
    if (!formatted) {
      return routeToSeller('MISSING_ATTRIBUTE', language);
    }

    const groundedFields = [`attributes.${matchedKey}`];
    if (rule.companionUnitKey !== undefined && isDefinedAttributeValue(unitVal)) {
      groundedFields.push(`attributes.${rule.companionUnitKey}`);
    }
    return groundedReply(formatted, groundedFields, language);
  }

  // Exact custom schema key fallback (e.g. `rera_id`, `isbn`, `power_phase`, `facing`, `hours_used`)
  const normalizedQ = question.toLowerCase();
  for (const [attrKey, attrVal] of Object.entries(input.attributes)) {
    const humanKey = attrKey.toLowerCase().replace(/_/g, ' ');
    if (
      humanKey.length >= 4 &&
      normalizedQ.includes(humanKey) &&
      !['price', 'phone', 'address', 'location', 'contact', 'email'].includes(humanKey)
    ) {
      if (!isDefinedAttributeValue(attrVal)) {
        return routeToSeller('MISSING_ATTRIBUTE', language);
      }
      if (containsUnsafePiiValue(attrVal)) {
        return routeToSeller('CONTACT_OR_LOCATION_REQUEST', language);
      }
      if (
        typeof attrVal === 'string' ||
        typeof attrVal === 'number' ||
        typeof attrVal === 'boolean'
      ) {
        const displayVal =
          typeof attrVal === 'boolean'
            ? attrVal
              ? language === 'ml'
                ? 'ഉണ്ട് (Yes)'
                : 'Yes'
              : language === 'ml'
                ? 'ഇല്ല (No)'
                : 'No'
            : String(attrVal);
        const answerText =
          language === 'ml'
            ? `ലിസ്റ്റിംഗ് വിവരങ്ങൾ പ്രകാരം ${humanKey}: ${displayVal}.`
            : `According to the listing details, ${humanKey}: ${displayVal}.`;
        return groundedReply(answerText, [`attributes.${attrKey}`], language);
      }
    }
  }

  // Ungrounded factual specification inquiry -> MISSING_ATTRIBUTE; otherwise -> SUBJECTIVE_OR_UNSAFE
  if (FACTUAL_SPEC_QUESTION_SHAPE_RE.test(question)) {
    return routeToSeller('MISSING_ATTRIBUTE', language, 0.94);
  }

  return routeToSeller('SUBJECTIVE_OR_UNSAFE', language, 0.92);
}
