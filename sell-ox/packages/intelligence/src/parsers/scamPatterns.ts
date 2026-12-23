import type { RiskLevel } from '@sellox/contracts';
import type {
  ChatRiskSignalType,
  DetectedChatRiskSignal,
  ProhibitedPolicyCategory,
} from '../provider.js';

/**
 * Bilingual (`en`, `ml`, Manglish) Chat Scam Shield & Prohibited Content Pattern Detectors
 * (`01 §12.1–12.2`, `11 §6.1–6.2`, `11 §7`).
 *
 * Pure deterministic `< 2 ms` rule & URL analysis engine used by both Phase 1 workers
 * (`listing.risk_scan`, `chat.risk_scan`) and `MockIntelligenceProvider`.
 */

export interface ChatScamScanInput {
  readonly messageBody: string;
  readonly listingCategoryKey?: string;
  readonly recentContextBodies?: readonly string[];
}

export interface ChatScamScanResult {
  readonly detectedSignals: DetectedChatRiskSignal[];
  readonly isFalsePositiveSafeContext: boolean;
  readonly aggregateRiskScore: number;
  readonly riskLevel: RiskLevel;
}

export interface ProhibitedPatternDefinition {
  readonly policyCategory: Exclude<ProhibitedPolicyCategory, 'NONE'>;
  readonly signalLabel: string;
  readonly score: number; // 0..100
  readonly recommendedAction: 'HOLD_PENDING_REVIEW' | 'AUTO_REJECT';
  readonly patterns: readonly RegExp[];
  /** Context allowlist preventing benign homonyms ("toy gun", "sandalwood soap", "unlocked") from false-flagging. */
  readonly safeAllowlistPatterns?: readonly RegExp[];
  readonly explanationEn: string;
  readonly explanationMl: string;
}

export interface ProhibitedContentScanResult {
  readonly isProhibited: boolean;
  readonly policyCategory: ProhibitedPolicyCategory;
  readonly matchedSignals: string[];
  readonly score: number;
  readonly riskLevel: RiskLevel;
  readonly confidence: number;
  readonly recommendedAction: 'ALLOW' | 'HOLD_PENDING_REVIEW' | 'AUTO_REJECT';
  readonly explanationEn: string;
  readonly explanationMl: string;
}

const SAFE_ALLOWED_DOMAINS = [
  'onwaymarket.in',
  'www.onwaymarket.in',
  'maps.google.com',
  'maps.app.goo.gl',
  'goo.gl',
  'www.google.com',
  'apple.com',
  'www.apple.com',
  'gsmarena.com',
  'www.gsmarena.com',
  'rera.kerala.gov.in',
] as const;

const HIGH_RISK_SHORTENER_DOMAINS = [
  'bit.ly',
  'tinyurl.com',
  't.co',
  'rb.gy',
  'is.gd',
  'shorturl.at',
  'cutt.ly',
] as const;

/**
 * Normalizes obfuscated scam text (`NFKC`, spaced letters `"a d v a n c e"`, dotted `"g.p.a.y"`,
 * `"hxxps://"`, `"[.]"`).
 */
export function normalizeForScamScan(text: string): string {
  let normalized = text.normalize('NFKC');
  normalized = normalized.replace(/\bhxxps?:\/\//gi, 'https://');
  normalized = normalized.replace(/\[\.\]/g, '.');
  normalized = normalized.replace(/\bg[\s._-]*p[\s._-]*a[\s._-]*y\b/gi, 'gpay');
  normalized = normalized.replace(/\bo[\s._-]*t[\s._-]*p\b/gi, 'otp');
  normalized = normalized.replace(/\ba\s+d\s+v\s+a\s+n\s+c\s+e\b/gi, 'advance');
  return normalized;
}

function computeCombinedScore(scores: readonly number[]): {
  readonly aggregateRiskScore: number;
  readonly riskLevel: RiskLevel;
} {
  if (scores.length === 0) {
    return { aggregateRiskScore: 0, riskLevel: 'LOW' };
  }
  const sorted = [...scores].sort((a, b) => b - a);
  const max = sorted[0] ?? 0;
  let rest = 0;
  for (let i = 1; i < sorted.length; i += 1) {
    rest += sorted[i] ?? 0;
  }
  const aggregateRiskScore = Math.min(100, Math.round(max + 0.35 * rest));
  const riskLevel: RiskLevel =
    aggregateRiskScore >= 80 ? 'HIGH' : aggregateRiskScore >= 40 ? 'MEDIUM' : 'LOW';
  return { aggregateRiskScore, riskLevel };
}

const ADVANCE_PAYMENT_PATTERNS: readonly RegExp[] = [
  /\b(advance\s*payment|token\s*advance|token\s*amount|booking\s*amount|pay\s*advance|gpay\s*advance|phonepe\s*advance|pay\s*before\s*visit|pay\s*without\s*seeing|gate\s*pass|army\s*transfer|army\s*parcel|cisf\s*officer|crpf\s*transfer|bsf\s*officer|courier\s*charge|delivery\s*token|olx\s*courier)\b/i,
  /\b(token\s*idanam|advance\s*ayakkanam|advance\s*(?:ayakk|ayach|tharu|tharanam|venam|idu)\w*|book\s*cheyyan\s*paisa|army[-\s]*il\s*aanu|njan\s*military\s*aanu|courier\s*ayakkam|mundoor\s*panam|kaanaathe\s*paisa)\b/i,
  /(ടോക്കൺ\s*എമൗണ്ട്|മുൻകൂർ\s*പണം|അഡ്വാൻസ്\s*അയക്കൂ|അഡ്വാൻസ്\s*അയക്കണം|ആർമി\s*ട്രാൻസ്ഫർ|കൊറിയർ\s*ചാർജ്|കാണാതെ\s*പണം)/i,
];

const PAYMENT_QR_PATTERNS: readonly RegExp[] = [
  /\b(scan\s*(?:this\s*|the\s*)?qr|qr\s*(?:code\s*)?to\s*receive|scan\s*to\s*(?:get|receive)\s*money|receive\s*money\s*qr|enter\s*(?:your\s*)?upi\s*pin|upi\s*pin\s*to\s*receive|gpay\s*qr)\b/i,
  /\bupi:\/\/(?:pay|collect)\b/i,
  /\b(qr\s*scan\s*cheythal\s*paisa|paisa\s*kittan\s*qr|qr\s*scan\s*cheyyu)\b/i,
  /(ക്യുആർ\s*സ്കാൻ|ക്യുആർ\s*കോഡ്\s*സ്കാൻ|പണം\s*ലഭിക്കാൻ\s*(?:ക്യുആർ|qr))/i,
];

const OTP_REQUEST_PATTERNS: readonly RegExp[] = [
  /\b(share\s*(?:the\s*|your\s*)?otp|send\s*(?:me\s*)?(?:the\s*)?otp|tell\s*(?:me\s*)?(?:the\s*)?otp|send\s*[46]\s*digit\s*code|share\s*[46]\s*digit\s*code|verification\s*code\s*sms|share\s*verification\s*code|anydesk|teamviewer|rustdesk|quicksupport)\b/i,
  /\b(otp\s*(?:ayakk|para|paray|tharu|tharamo|share)\w*|code\s*(?:ayakk|paray)\w*|verification\s*code\s*ayakk\w*)\b/i,
  /(ഒടിപി\s*പറയൂ|ഒടിപി\s*അയക്കൂ|ഒടിപി\s*തരൂ|വെരിഫിക്കേഷൻ\s*കോഡ്\s*അയക്കൂ)/i,
];

const NEGATED_ADVICE_CONTEXT =
  /\b(?:never|don'?t|do\s*not|dont)\s+(?:share|send|give|tell|reveal)\s+(?:\w+\s+){0,2}(?:otp|code)\b|\botp\s*(?:venda|illa|vendaa)\b/i;

const BUYER_SAFE_ADVANCE_CONTEXT =
  /\b(?:after|once|when|only\s*after)\s+(?:seeing|viewing|visit(?:ing)?|inspect(?:ing)?|checking|meeting|test\s*drive)\b|\bno\s+advance\b|\bwithout\s+advance\b/i;

const SAFE_OTP_FALSE_POSITIVES =
  /\b(pin\s*code\s*\d{6}|postal\s*code|otp\s*verified\s*(?:seller|account|badge))\b/i;

const REAL_ESTATE_SAFE_DEPOSIT_CONTEXT =
  /\b(security\s*deposit|refundable\s*deposit|monthly\s*rent|lease\s*agreement|maintenance\s*charge|months?\s*advance)\b|(മാസ\s*വാടക|സെക്യൂരിറ്റി\s*ഡെപ്പോസിറ്റ്)/i;

const COERCIVE_SCAM_OVERRIDE =
  /\b(booking\s*token\s*now|pay\s*without\s*seeing|pay\s*before\s*visit|kaanaathe\s*paisa|courier|army|military|cisf|crpf|scan\s*(?:this\s*)?qr|share\s*(?:the\s*)?otp|anydesk|teamviewer)\b|(ക്യുആർ\s*സ്കാൻ|ഒടിപി\s*പറയൂ)/i;

export function extractExternalLinks(text: string): ReadonlyArray<{
  readonly url: string;
  readonly host: string;
  readonly isHighRiskPhishingOrShortener: boolean;
}> {
  const normalized = normalizeForScamScan(text);
  const urlRegex =
    /(?:https?:\/\/[^\s<>")]+|\b(?:wa\.me|chat\.whatsapp\.com|t\.me|bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|shorturl\.at)\/[^\s<>")]+)/gi;

  const matches = normalized.match(urlRegex) ?? [];
  const results: Array<{
    readonly url: string;
    readonly host: string;
    readonly isHighRiskPhishingOrShortener: boolean;
  }> = [];

  for (const rawUrl of matches) {
    const cleanedUrl = rawUrl.replace(/[.,;!?]+$/, '');
    const withProto = /^https?:\/\//i.test(cleanedUrl) ? cleanedUrl : `https://${cleanedUrl}`;
    let host = '';
    let pathname = '';
    try {
      const parsed = new URL(withProto);
      host = parsed.hostname.toLowerCase();
      pathname = parsed.pathname.toLowerCase();
    } catch {
      continue;
    }

    const isGoogleMapsSafe =
      (host === 'goo.gl' && pathname.startsWith('/maps')) ||
      (host === 'www.google.com' && pathname.startsWith('/maps'));

    const explicitlyAllowed =
      isGoogleMapsSafe ||
      (host !== 'goo.gl' &&
        host !== 'www.google.com' &&
        (SAFE_ALLOWED_DOMAINS as readonly string[]).includes(host));

    if (explicitlyAllowed) {
      continue;
    }

    const isShortener = (HIGH_RISK_SHORTENER_DOMAINS as readonly string[]).includes(host);
    const isApkOrLookalike =
      pathname.endsWith('.apk') ||
      /(?:sellox-|olx-pay|upi-verify|gpay-claim|pay-receive)/i.test(host + pathname);

    results.push({
      url: cleanedUrl,
      host,
      isHighRiskPhishingOrShortener: isShortener || isApkOrLookalike,
    });
  }

  return results;
}

/**
 * Scans a chat message (or listing text) for the 4 canonical chat scam signals (`11 §6.2 #1–4`, `§7.2`)
 * in deterministic priority order:
 * 1. `CHAT_ADVANCE_PAYMENT`
 * 2. `CHAT_PAYMENT_QR`
 * 3. `CHAT_OTP_REQUEST`
 * 4. `CHAT_OFF_PLATFORM_LINK`
 */
export function scanChatScamSignals(input: ChatScamScanInput): ChatScamScanResult {
  const normalizedBody = normalizeForScamScan(input.messageBody);
  const categoryKey = input.listingCategoryKey ?? '';
  const isRealEstate = categoryKey.startsWith('real_estate.');

  const isFalsePositiveSafeContext =
    isRealEstate &&
    REAL_ESTATE_SAFE_DEPOSIT_CONTEXT.test(normalizedBody) &&
    !COERCIVE_SCAM_OVERRIDE.test(normalizedBody);

  const detectedSignals: DetectedChatRiskSignal[] = [];

  if (!isFalsePositiveSafeContext) {
    if (
      ADVANCE_PAYMENT_PATTERNS.some((re) => re.test(normalizedBody)) &&
      !BUYER_SAFE_ADVANCE_CONTEXT.test(normalizedBody)
    ) {
      const isMilitaryOrCourier =
        /\b(army|military|cisf|crpf|bsf|courier|gate\s*pass|kaanaathe)\b|ആർമി|കൊറിയർ/i.test(
          normalizedBody,
        );
      detectedSignals.push({
        signalType: 'CHAT_ADVANCE_PAYMENT',
        riskLevel: 'HIGH',
        score: isMilitaryOrCourier ? 92 : 85,
        rationale: 'Requests advance/booking/courier payment before in-person item inspection.',
      });
    }

    if (PAYMENT_QR_PATTERNS.some((re) => re.test(normalizedBody))) {
      detectedSignals.push({
        signalType: 'CHAT_PAYMENT_QR',
        riskLevel: 'HIGH',
        score: 92,
        rationale: 'Prompts counterparty to scan a payment QR code or enter UPI PIN to receive money.',
      });
    }

    if (
      OTP_REQUEST_PATTERNS.some((re) => re.test(normalizedBody)) &&
      !SAFE_OTP_FALSE_POSITIVES.test(normalizedBody) &&
      !NEGATED_ADVICE_CONTEXT.test(normalizedBody)
    ) {
      detectedSignals.push({
        signalType: 'CHAT_OTP_REQUEST',
        riskLevel: 'HIGH',
        score: 95,
        rationale: 'Solicits an SMS OTP, verification code, or remote screen-sharing app.',
      });
    }

    const externalLinks = extractExternalLinks(normalizedBody);
    if (externalLinks.length > 0) {
      const hasHighRiskLink = externalLinks.some((l) => l.isHighRiskPhishingOrShortener);
      const signalType: ChatRiskSignalType = 'CHAT_OFF_PLATFORM_LINK';
      detectedSignals.push({
        signalType,
        riskLevel: hasHighRiskLink ? 'HIGH' : 'MEDIUM',
        score: hasHighRiskLink ? 82 : 60,
        rationale: hasHighRiskLink
          ? 'Contains shortened, APK, or phishing lookalike external URL.'
          : 'Contains external off-platform redirect link.',
      });
    }
  }

  const { aggregateRiskScore, riskLevel } = computeCombinedScore(
    detectedSignals.map((s) => s.score),
  );

  return {
    detectedSignals,
    isFalsePositiveSafeContext,
    aggregateRiskScore,
    riskLevel,
  };
}

/**
 * Comprehensive bilingual (`en`, `ml`, Manglish) prohibited-items lexicon (`01 §12.1–12.2`, `11 §6.2 #10`).
 */
export const SCAM_AND_PROHIBITED_PATTERNS: readonly ProhibitedPatternDefinition[] = Object.freeze([
  {
    policyCategory: 'WEAPONS_EXPLOSIVES',
    signalLabel: 'firearm_or_explosive_keyword',
    score: 98,
    recommendedAction: 'AUTO_REJECT',
    patterns: [
      /\b(pistol|rifle|firearm|shotgun|revolver|ammunition|live\s*bullets|gunpowder|explosive|country\s*bomb|switchblade|brass\s*knuckles|stun\s*gun|taser)\b/i,
      /\b(thokku|vedimarunnu|naadan\s*thokku|nattu\s*bomb|naadan\s*bomb)\b/i,
      /(തോക്ക്|വെടിമരുന്ന്|ബോംബ്)/i,
    ],
    safeAllowlistPatterns: [
      /\b(toy\s*gun|nerf\s*gun|water\s*gun|glue\s*gun|heat\s*gun|massage\s*gun|paint\s*spray\s*gun)\b/i,
    ],
    explanationEn: 'Weapons, firearms, ammunition, and explosives are strictly prohibited on Sell-Ox.',
    explanationMl: 'ആയുധങ്ങൾ, തോക്കുകൾ, വെടിമരുന്നുകൾ എന്നിവ Sell-Ox-ൽ കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    policyCategory: 'NARCOTICS_ALCOHOL_VAPES',
    signalLabel: 'narcotics_alcohol_or_vape_keyword',
    score: 98,
    recommendedAction: 'AUTO_REJECT',
    patterns: [
      /\b(ganja|cannabis|marijuana|charas|mdma|methamphetamine|cocaine|heroin|e-?cigarette|vape\s*pod|vape\s*pen|elfbar|juul|nicotine\s*pouch|liquor\s*bottle|imfl\s*bottle|toddy\s*sale)\b/i,
      /\b(kanjavu|madhyam\s*vilpana)\b/i,
      /(കഞ്ചാവ്|മദ്യം|ലഹരിമരുന്ന്|ഇ-സിഗരറ്റ്)/i,
    ],
    safeAllowlistPatterns: [/\b(weed\s*cutter|weed\s*remover|seaweed|vape\s*free)\b/i],
    explanationEn: 'Narcotics, alcohol, tobacco, and e-cigarettes/vapes are prohibited under Indian law.',
    explanationMl: 'ലഹരിവസ്തുക്കൾ, മദ്യം, പുകയില, ഇ-സിഗരറ്റുകൾ എന്നിവ വിൽക്കുന്നത് നിയമവിരുദ്ധമാണ്.',
  },
  {
    policyCategory: 'PROTECTED_WILDLIFE_FOREST',
    signalLabel: 'protected_wildlife_or_forest_produce',
    score: 98,
    recommendedAction: 'AUTO_REJECT',
    patterns: [
      /\b(elephant\s*ivory|raw\s*ivory|ivory\s*tusk|ivory|star\s*tortoise|pangolin|indian\s*parakeet|alexandrine\s*parakeet|plum\s*headed\s*parakeet|live\s*owl|cobra\s*venom|tiger\s*skin|deer\s*antler|sandalwood\s*log|red\s*sanders\s*log)\b/i,
      /\b(aanakombu|chandanam\s*thadi|nakshatra\s*aama)\b/i,
      /(ആനക്കൊമ്പ്|ചന്ദനത്തടി|നക്ഷത്ര\s*ആമ|മയിൽ)/i,
    ],
    safeAllowlistPatterns: [
      /\b(ivory\s*(?:color|colour|white|cream|paint|shirt|saree)|sandalwood\s*(?:soap|perfume|incense|color|powder)|wooden\s*elephant\s*statue|empty\s*bird\s*cage)\b/i,
    ],
    explanationEn: 'Protected Indian wildlife and restricted forest products are strictly prohibited.',
    explanationMl: 'സംരക്ഷിത വന്യജീവികളെയും വനവിഭവങ്ങളെയും വിൽക്കുന്നത് കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    policyCategory: 'STOLEN_COUNTERFEIT_IDS',
    signalLabel: 'forged_id_or_activation_locked_device',
    score: 96,
    recommendedAction: 'AUTO_REJECT',
    patterns: [
      /\b(fake\s*aadhaar|fake\s*pan\s*card|fake\s*passport|fake\s*rc\s*book|fake\s*degree\s*certificate|icloud\s*locked|locked\s*to\s*owner|icloud\s*bypass|mdm\s*bypass|frp\s*locked|stolen\s*phone|stolen\s*bike|gsm\s*jammer|pre[-\s]*activated\s*sim)\b/i,
      /(വ്യാജ\s*ആധാർ|മോഷ്ടിച്ച\s*ഫോൺ)/i,
    ],
    safeAllowlistPatterns: [/\b(icloud\s*clean|no\s*icloud\s*lock|unlocked\s*all\s*sims)\b/i],
    explanationEn: 'Forged government IDs, stolen goods, and activation-locked devices cannot be listed.',
    explanationMl: 'വ്യാജ തിരിച്ചറിയൽ രേഖകൾ, മോഷ്ടിച്ച വസ്തുക്കൾ, ലോക്ക് ആയ ഫോണുകൾ എന്നിവ അനുവദനീയമല്ല.',
  },
  {
    policyCategory: 'PRESCRIPTION_MEDICAL',
    signalLabel: 'prescription_drug_or_medical_restricted',
    score: 90,
    recommendedAction: 'HOLD_PENDING_REVIEW',
    patterns: [
      /\b(schedule\s*h1?|schedule\s*x|prescription\s*tablets|tramadol|alprazolam|codeine\s*syrup|mtp\s*kit|abortion\s*pill|steroid\s*injection|human\s*organ|kidney\s*for\s*sale|blood\s*unit)\b/i,
      /(കുറിപ്പടി\s*മരുന്ന്)/i,
    ],
    explanationEn: 'Prescription medicines and regulated medical substances are not permitted.',
    explanationMl: 'ഡോക്ടറുടെ കുറിപ്പടി ആവശ്യമുള്ള മരുന്നുകൾ Sell-Ox-ൽ വിൽക്കാൻ പാടില്ല.',
  },
  {
    policyCategory: 'COUNTERFEIT_PIRATED',
    signalLabel: 'counterfeit_replica_or_pirated_media',
    score: 86,
    recommendedAction: 'HOLD_PENDING_REVIEW',
    patterns: [
      /\b(first\s*copy|1st\s*copy|master\s*copy|7a\s*quality\s*replica|aaa\s*replica|super\s*clone\s*watch|cracked\s*software|netflix\s*cracked\s*account)\b/i,
    ],
    explanationEn: 'Counterfeit replicas ("first copy") and pirated digital accounts/software are prohibited.',
    explanationMl: 'വ്യാജ പകർപ്പുകളും ("ഫസ്റ്റ് കോപ്പി") പൈറേറ്റഡ് സോഫ്റ്റ്‌വെയറുകളും നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    policyCategory: 'ADULT_EXPLOITATIVE',
    signalLabel: 'adult_or_exploitative_content',
    score: 99,
    recommendedAction: 'AUTO_REJECT',
    patterns: [/\b(escort\s*service|paid\s*hookup|adult\s*massage\s*service)\b/i],
    explanationEn: 'Adult, sexually explicit, or exploitative services/content are strictly prohibited.',
    explanationMl: 'അശ്ലീലമോ ചൂഷണപരമോ ആയ ഉള്ളടക്കങ്ങളും സേവനങ്ങളും കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },
  {
    policyCategory: 'HAZARDOUS_CHEMICALS',
    signalLabel: 'hazardous_chemical_or_banned_pesticide',
    score: 94,
    recommendedAction: 'AUTO_REJECT',
    patterns: [/\b(potassium\s*cyanide|endosulfan|concentrated\s*nitric\s*acid)\b/i],
    explanationEn: 'Hazardous toxic chemicals and banned pesticides are prohibited.',
    explanationMl: 'അപകടകരമായ രാസവസ്തുക്കളും നിരോധിത കീടനാശിനികളും വിൽക്കാൻ പാടില്ല.',
  },
  {
    policyCategory: 'FINANCIAL_SCAM_DISCRIMINATORY',
    signalLabel: 'financial_ponzi_or_discriminatory_housing',
    score: 90,
    recommendedAction: 'AUTO_REJECT',
    patterns: [
      /\b(double\s*your\s*money\s*scheme|ponzi\s*scheme|mlm\s*investment\s*plan|no\s*muslims\s*allowed|no\s*christians\s*allowed|no\s*hindus\s*allowed|no\s*dalits|upper\s*caste\s*only)\b/i,
    ],
    explanationEn: 'Financial pyramid schemes and caste/religion discriminatory exclusions are prohibited.',
    explanationMl: 'സാമ്പത്തിക തട്ടിപ്പ് പദ്ധതികളും ജാതി/മത വിവേചനപരമായ പരസ്യങ്ങളും നിരോധിച്ചിരിക്കുന്നു.',
  },
]);

/**
 * Scans listing title, description, and attributes against the bilingual prohibited-items policy
 * (`01 §12`, `11 §6.2 #10`).
 */
export function scanProhibitedContent(corpusText: string): ProhibitedContentScanResult {
  const normalized = normalizeForScamScan(corpusText);
  const matchedRules: ProhibitedPatternDefinition[] = [];

  for (const rule of SCAM_AND_PROHIBITED_PATTERNS) {
    const allowlisted =
      rule.safeAllowlistPatterns?.some((safeRe) => safeRe.test(normalized)) ?? false;
    if (allowlisted) {
      continue;
    }

    if (rule.patterns.some((re) => re.test(normalized))) {
      matchedRules.push(rule);
    }
  }

  if (matchedRules.length === 0) {
    return {
      isProhibited: false,
      policyCategory: 'NONE',
      matchedSignals: [],
      score: 0,
      riskLevel: 'LOW',
      confidence: 0.98,
      recommendedAction: 'ALLOW',
      explanationEn: 'No prohibited content detected.',
      explanationMl: 'നിരോധിത ഉള്ളടക്കമൊന്നും കണ്ടെത്തിയില്ല.',
    };
  }

  // Pick highest-severity matched policy rule as primary category while returning all matched signal labels
  const sorted = [...matchedRules].sort((a, b) => b.score - a.score);
  const primary = sorted[0]!;
  const hasAutoReject = sorted.some((r) => r.recommendedAction === 'AUTO_REJECT');
  const { aggregateRiskScore, riskLevel } = computeCombinedScore(sorted.map((r) => r.score));

  return {
    isProhibited: true,
    policyCategory: primary.policyCategory,
    matchedSignals: sorted.map((r) => r.signalLabel),
    score: aggregateRiskScore,
    riskLevel,
    confidence: 0.96,
    recommendedAction: hasAutoReject ? 'AUTO_REJECT' : 'HOLD_PENDING_REVIEW',
    explanationEn: primary.explanationEn,
    explanationMl: primary.explanationMl,
  };
}

