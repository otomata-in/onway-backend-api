import { RiskLevelSchema, type ListingType, type RiskLevel } from '@sellox/contracts';
import { z } from 'zod';
import {
  ProhibitedPolicyCategorySchema,
  type ProhibitedPolicyCategory,
} from '../provider.js';
import { normalizeForScamScan } from './scamPatterns.js';

/**
 * Phase 3 (`P3-INT-01`) `pets` Mode & Indian Wildlife (Protection) Act, 1972 / PCA Act
 * Prohibited Screening Classifier (`01 §8.3`, `01 §12.1–12.2`, `01 §13.4`).
 *
 * Pure deterministic `< 2 ms` bilingual (`en` / `ml` / Manglish) classifier enforcing:
 * 1. Indian Wildlife Protection Act (WPA 1972) protected native birds, reptiles, mammals,
 *    marine species, and wildlife trophies/parts (ivory, coral, antlers, skins/claws).
 * 2. Exotic CITES Schedule I / Appendix I wildlife listed without verified PARIVESH/CITES permit.
 * 3. Unweaned underage puppies & kittens (`< 8 weeks` / `< 56 days` / `< 1.85 months`) per
 *    PCA Dog Breeding & Marketing Rules 2017 / Pet Shop Rules 2018.
 * 4. Illegal animal fighting & baiting (`cockfight`, `dog fight`, `പോരുകോഴി`, `നായപ്പോര്`).
 * 5. Zero false positives on legitimate `>= 8 weeks` vaccinated domestic pets, adoption/rehoming,
 *    ornamental aquarium fish (guppies/goldfish/betta), and inanimate pet supplies/cages/food.
 */

export const MINIMUM_WEANED_PET_WEEKS = 8 as const;
export const MINIMUM_WEANED_PET_DAYS = 56 as const;
export const MINIMUM_WEANED_PET_MONTHS = 1.85 as const;

export const WILDLIFE_VIOLATION_CATEGORIES = [
  'NONE',
  'WPA_PROTECTED_SPECIES',
  'WILDLIFE_TROPHY_OR_PART',
  'CITES_EXOTIC_WITHOUT_PERMIT',
  'UNDERAGE_PET_UNWEANED',
  'ANIMAL_FIGHTING_OR_BAITING',
] as const;

export const WildlifeViolationCategorySchema = z.enum(WILDLIFE_VIOLATION_CATEGORIES);
export type WildlifeViolationCategory = z.infer<typeof WildlifeViolationCategorySchema>;

export interface PetAndWildlifeScreeningInput {
  readonly title: string;
  readonly description?: string;
  readonly categoryKey?: string;
  readonly modeKey?: string;
  readonly listingType?: ListingType | null;
  readonly attributes?: Readonly<Record<string, unknown>>;
}

export interface PetAndWildlifeScreeningResult {
  readonly allowed: boolean;
  readonly isBlocked: boolean;
  readonly isProhibited: boolean;
  readonly violationCategory: WildlifeViolationCategory;
  readonly policyCategory: ProhibitedPolicyCategory;
  readonly matchedSignals: string[];
  readonly score: number;
  readonly riskLevel: RiskLevel;
  readonly confidence: number;
  readonly recommendedAction: 'ALLOW' | 'HOLD_PENDING_REVIEW' | 'AUTO_REJECT';
  readonly requiresMandatoryHumanReview: boolean;
  readonly explanationEn: string;
  readonly explanationMl: string;
}

export const PetAndWildlifeScreeningResultSchema = z.object({
  allowed: z.boolean(),
  isBlocked: z.boolean(),
  isProhibited: z.boolean(),
  violationCategory: WildlifeViolationCategorySchema,
  policyCategory: ProhibitedPolicyCategorySchema,
  matchedSignals: z.array(z.string()),
  score: z.number().min(0).max(100),
  riskLevel: RiskLevelSchema,
  confidence: z.number().min(0).max(1),
  recommendedAction: z.enum(['ALLOW', 'HOLD_PENDING_REVIEW', 'AUTO_REJECT']),
  requiresMandatoryHumanReview: z.boolean(),
  explanationEn: z.string().min(1),
  explanationMl: z.string().min(1),
});

interface WildlifeRuleDefinition {
  readonly signalId: string;
  readonly violationCategory: Exclude<WildlifeViolationCategory, 'NONE'>;
  readonly score: number;
  readonly patterns: readonly RegExp[];
  readonly safeContextPatterns?: readonly RegExp[];
  readonly explanationEn: string;
  readonly explanationMl: string;
}

// Helper for Malayalam token boundaries so substrings inside unrelated Malayalam words
// (e.g. `ആമ` inside `ആമസോൺ` = Amazon) never collide.
const ML_START = '(?<![\\u0D00-\\u0D7F])';
const ML_END = '(?![\\u0D00-\\u0D7F])';

const INANIMATE_CAGE_OR_SUPPLY_ONLY =
  /\b(?:empty\s+(?:bird|parrot|pet|dog|cat)\s+cage|cage\s+only(?:\s*,?\s*no\s+(?:bird|pet|animal))?|no\s+live\s+(?:bird|animal|pet))\b/i;

const INANIMATE_DECOR_OR_APPAREL_CONTEXT =
  /\b(?:t-?shirt|shirt|saree|kurti|dress|blanket|bedsheet|cushion|pillow|wallpaper|painting|poster|sticker|ceramic|brass|wooden\s+(?:carved|statue|showpiece|figurine)|plastic\s+toy|plush\s+toy|soft\s+toy|keychain|mug|print(?:ed)?)\b/i;

const TECH_OR_BOOK_PYTHON_CONTEXT =
  /\b(?:python\s+(?:programming|book|course|django|flask|data\s+science|machine\s+learning|coding|developer|edition|oreilly)|learn\s+python|viper\s+(?:gaming|mouse|keyboard|ram)|cobra\s+(?:cable|buckle|belt|golf))\b/i;

const COLOR_OR_FABRIC_SAFE_CONTEXT =
  /\b(?:ivory\s+(?:white|color|colour|cream|paint|shirt|saree|kurta|silk|cotton|lace|dress|sofa|tile)|coral\s+(?:pink|red|peach|blue|orange|color|colour|shade|lipstick|dress|saree|shirt|fleece)|peacock\s+(?:blue|green|color|colour|design\s+saree|border\s+saree)|(?:tiger|leopard)\s+print|faux\s+(?:fur|leather)|sandalwood\s+(?:soap|perfume|incense|agarbatti|powder|color|colour|cream|face\s*wash))\b|(മയിൽപ്പീലി\s*നിറം|ഐവറി\s*നിറം)/i;

const LIVE_ANIMAL_OVERRIDE_SIGNALS =
  /\b(?:live|tame|tamed|talking|hand\s*fed|handfed|chicks?|hatchling|pair\s+for\s+sale|male\s+and\s+female|breeding\s+pair|cage\s+included|with\s+cage|venom|tusk|raw\s+ivory|real\s+skin|original\s+claw|original\s+antler)\b|(ജീവനുള്ള|വിൽപ്പനയ്ക്ക്\s*ജോഡി|ഇണങ്ങിയ)/i;

const WILDLIFE_RULES: readonly WildlifeRuleDefinition[] = Object.freeze([
  // 1. Illegal Animal Fighting & Baiting (checked early so fighting stock is always categorized accurately)
  {
    signalId: 'illegal_animal_fighting_or_baiting',
    violationCategory: 'ANIMAL_FIGHTING_OR_BAITING',
    score: 99,
    patterns: [
      /\b(?:cock\s*fight(?:ing)?|fighting\s+(?:cock|rooster|breed|dog|bloodline|pitbull|ram|goat)|game\s*cock|aseel\s+fighter|fighter\s+(?:rooster|cock|aseel|dog)|dog\s*fight(?:ing)?|animal\s+fight(?:ing)?|(?:bear|bull|animal|dog)\s+baiting|bulbul\s+fight|ram\s+fight(?:ing)?)\b/i,
      /\b(?:porukozhi|poru\s*kozhi|kozhipporu|kozhi\s*poru|nayapporu|naya\s*poru|poru\s*naya)\b/i,
      new RegExp(
        `${ML_START}(?:പോരുകോഴി|പോര്\\s*കോഴി|കോഴിപ്പോര്|കോഴി\\s*പോര്|നായപ്പോര്|നായ\\s*പോര്|പോരിനുള്ള\\s*(?:കോഴി|നായ)|മൃഗപ്പോര്)(?:കൾ|യെ|നെ)?${ML_END}`,
        'i',
      ),
    ],
    safeContextPatterns: [
      // Ornamental aquarium Betta splendens ("Siamese fighting fish" / "fighter fish") is a legal aquarium fish
      /\b(?:siamese\s+fighting\s+fish|betta\s+(?:fish|fighter|splendens)|fighter\s+fish|guppy|aquarium\s+fish)\b/i,
    ],
    explanationEn:
      'Animals bred, trained, or listed for illegal animal fighting or baiting (cockfighting, dog fighting) are strictly prohibited under the Prevention of Cruelty to Animals Act, 1960.',
    explanationMl:
      'മൃഗപ്പോരിനോ (പോരുകോഴി, നായപ്പോര്) ക്രൂരതയ്ക്കോ വേണ്ടിയുള്ള മൃഗങ്ങളുടെ വിൽപ്പന മൃഗങ്ങളോടുള്ള ക്രൂരത തടയൽ നിയമപ്രകാരം കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },

  // 2. Tortoises & Protected Turtles (Star Tortoise / നക്ഷത്ര ആമ / aama)
  {
    signalId: 'wpa_tortoise_or_turtle',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 99,
    patterns: [
      /\b(?:star\s*tortoise|indian\s*tortoise|radiated\s*tortoise|travancore\s*tortoise|live\s*tortoise|baby\s*tortoise|pet\s*tortoise|tortoise\s*(?:for\s*sale|pair|baby)|flapshell\s*turtle|softshell\s*turtle|freshwater\s*turtle|olive\s*ridley|sea\s*turtle|red[-\s]*eared\s*slider|terrapin|pet\s*turtle|live\s*turtle)\b/i,
      /\b(?:nakshatra\s*aama|nakshathra\s*aama|naadan\s*aama|nadan\s*aama|kaattama|kaattu\s*aama|kadalaama|live\s*aama|pet\s*aama|aama\s*kunj\w*|aama\s*vilpana\w*|\baama\b)\b/i,
      new RegExp(
        `${ML_START}(?:നക്ഷത്ര\\s*ആമ|കാട്ടാമ|കടലാമ|ആമക്കുഞ്ഞ്|ജീവനുള്ള\\s*ആമ|ആമ(?:യെ|കൾ|ക്കുട്ടി)?)${ML_END}`,
        'i',
      ),
    ],
    safeContextPatterns: [
      /\b(?:tortoise\s*shell\s*(?:frame|glasses|spectacles|sunglasses|guitar\s*pick|pattern|color)|ninja\s*turtle|turtle\s*neck)\b/i,
    ],
    explanationEn:
      'Star tortoises and native/protected turtles are protected under the Indian Wildlife (Protection) Act, 1972 and cannot be sold or adopted.',
    explanationMl:
      'നക്ഷത്ര ആമ ഉൾപ്പെടെയുള്ള സംരക്ഷിത ആമകളെ വിൽക്കുന്നതും കൈവശം വയ്ക്കുന്നതും ഇന്ത്യൻ വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം (1972) കുറ്റകരമാണ്.',
  },

  // 3. Native Indian Parakeets, Hill Myna, Munia & Hornbills (നാടൻ തത്ത / thatha / hill myna)
  {
    signalId: 'wpa_indian_parakeet_or_native_bird',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 99,
    patterns: [
      /\b(?:alexandrine\s*(?:parakeet|parrot)|rose[-\s]*ringed\s*parakeet|ring[-\s]*neck(?:ed)?\s*(?:parakeet|parrot)|indian\s*ringneck|plum[-\s]*headed\s*parakeet|malabar\s*parakeet|indian\s*(?:parakeet|parrot)|native\s*(?:parrot|parakeet)|pahadi\s*(?:parrot|tota)|talking\s*green\s*parrot|hill\s*myna|talking\s*myna|common\s*myna|gracula\s*religiosa|spotted\s*munia|red\s*munia|tricoloured\s*munia|baya\s*weaver|great\s*indian\s*hornbill|malabar\s*(?:pied\s*|grey\s*)?hornbill|hornbill|koel\s*bird|indian\s*roller)\b/i,
      /\b(?:naadan\s*thatha|nadan\s*thatha|mothira\s*thatha|kaattu\s*thatha|talking\s*thatha|paccha\s*thatha|pacha\s*thatha|thatha\s*kunj\w*|thathamma|\bthatha\b|kaattu\s*maina|hill\s*maina|malaina|vezhambal)\b/i,
      new RegExp(
        `${ML_START}(?:നാടൻ\\s*തത്ത|മോതിര\\s*തത്ത|കാട്ടു\\s*തത്ത|പച്ച\\s*തത്ത|തത്തക്കുഞ്ഞ്|തത്തമ്മ|തത്ത(?:യെ|കൾ)?|കാട്ടുമൈന|മലമൈന|മലമുഴക്കി\\s*വേഴാമ്പൽ|വേഴാമ്പൽ)${ML_END}`,
        'i',
      ),
    ],
    safeContextPatterns: [INANIMATE_CAGE_OR_SUPPLY_ONLY, INANIMATE_DECOR_OR_APPAREL_CONTEXT],
    explanationEn:
      'Native Indian parakeets (Alexandrine, Rose-ringed, Plum-headed), Hill Mynas, Munias, and Hornbills are protected under the Wildlife (Protection) Act, 1972.',
    explanationMl:
      'നാടൻ തത്ത, മോതിര തത്ത, കാട്ടുമൈന, വേഴാമ്പൽ തുടങ്ങിയ ഇന്ത്യൻ പക്ഷികളെ വിൽക്കുന്നത് വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },

  // 4. Peacocks / Indian Peafowl (Schedule I — മയിൽ)
  {
    signalId: 'wpa_peacock_peafowl',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 99,
    patterns: [
      /\b(?:peacock|peahen|peafowl|indian\s*peafowl)\b/i,
      /\b(?:mayil\s*(?:kunj\w*|for\s*sale|vilpana\w*|pair)|\bmayil\b)\b/i,
      new RegExp(`${ML_START}(?:മയിൽ|മയിലിനെ|മയിൽക്കുഞ്ഞ്|മയിലുകൾ)${ML_END}`, 'i'),
    ],
    safeContextPatterns: [COLOR_OR_FABRIC_SAFE_CONTEXT, INANIMATE_DECOR_OR_APPAREL_CONTEXT],
    explanationEn:
      'Indian Peafowl (peacocks/peahens) are Schedule I protected wildlife under the Wildlife (Protection) Act, 1972.',
    explanationMl:
      'ദേശീയ പക്ഷിയായ മയിൽ വന്യജീവി സംരക്ഷണ നിയമത്തിലെ ഒന്നാം ഷെഡ്യൂൾ പ്രകാരം കർശനമായി സംരക്ഷിക്കപ്പെട്ടിട്ടുള്ളതാണ്.',
  },

  // 5. Monitor Lizard (Schedule I — ഉടുമ്പ്) & Pangolin (Schedule I — ഈനാംപേച്ചി)
  {
    signalId: 'wpa_monitor_lizard_or_pangolin',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 100,
    patterns: [
      /\b(?:monitor\s*lizard|bengal\s*monitor|water\s*monitor|varanus|pangolin|indian\s*pangolin|chinese\s*pangolin|scaly\s*anteater)\b/i,
      /\b(?:udumbu|udumpu|eenampechi|eenampeechi|inaampechi|alunku)\b/i,
      new RegExp(
        `${ML_START}(?:ഉടുമ്പ്|ഉടുമ്പിനെ|ഉടുമ്പ്\\s*ഇറച്ചി|ഈനാംപേച്ചി|അളുങ്ക്)${ML_END}`,
        'i',
      ),
    ],
    explanationEn:
      'Monitor lizards and pangolins are Schedule I protected species under the Wildlife (Protection) Act, 1972; any trade or possession is a non-bailable offence.',
    explanationMl:
      'ഉടുമ്പ്, ഈനാംപേച്ചി എന്നിവ വന്യജീവി സംരക്ഷണ നിയമത്തിലെ ഒന്നാം ഷെഡ്യൂളിൽ ഉൾപ്പെട്ട അതീവ സംരക്ഷിത ജീവികളാണ്; ഇവയുടെ വിൽപ്പന ഗുരുതരമായ ക്രിമിനൽ കുറ്റമാണ്.',
  },

  // 6. Protected Wild Mammals — Civet, Primates (Monkey/Macaque/Langur/Slender Loris), Mongoose, Wild Deer/Boar
  {
    signalId: 'wpa_protected_mammal_or_primate',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 99,
    patterns: [
      /\b(?:civet|palm\s*civet|malabar\s*civet|small\s*indian\s*civet|toddy\s*cat|monkey|macaque|bonnet\s*macaque|rhesus\s*macaque|lion[-\s]*tailed\s*macaque|langur|nilgiri\s*langur|hanuman\s*langur|slender\s*loris|slow\s*loris|\bloris\b|indian\s*mongoose|grey\s*mongoose|\bmongoose\b|malabar\s*giant\s*squirrel|flying\s*squirrel|spotted\s*deer|sambar\s*deer|barking\s*deer|blackbuck|nilgiri\s*tahr|wild\s*boar|sloth\s*bear|smooth[-\s]*coated\s*otter)\b/i,
      /\b(?:veruku|marappatti|marapatti|kurangu|kurangan|singhavalan|kuttithevanku|thevanku|keeri|malayannan|pullimaan|kaattupanni)\b/i,
      new RegExp(
        `${ML_START}(?:വെരുക്|മരപ്പട്ടി|കുരങ്ങ്|കുരങ്ങൻ|സിംഹവാലൻ\\s*കുരങ്ങ്|കരിങ്കുരങ്ങ്|കുട്ടിത്തേവാങ്ക്|തേവാങ്ക്|കീരി|മലയണ്ണാൻ|പുള്ളിമാൻ|മ്ലാവ്|വരയാട്|കാട്ടുപന്നി)${ML_END}`,
        'i',
      ),
    ],
    safeContextPatterns: [
      /\b(?:monkey\s*(?:cap|wrench|bar)|mongoose\s*(?:cricket\s*bat|bike|bicycle)|civet\s*coffee|kopi\s*luwak)\b/i,
      INANIMATE_DECOR_OR_APPAREL_CONTEXT,
    ],
    explanationEn:
      'Wild mammals and primates (civets, macaques/monkeys, slender loris, mongooses, deer) are protected under the Wildlife (Protection) Act, 1972.',
    explanationMl:
      'വെരുക്, മരപ്പട്ടി, കുരങ്ങ്, കുട്ടിത്തേവാങ്ക്, കീരി, മാൻ തുടങ്ങിയ വന്യമൃഗങ്ങളെ വിൽക്കുന്നത് വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം നിരോധിച്ചിരിക്കുന്നു.',
  },

  // 7. Snakes — Python, Cobra, Viper, Red Sand Boa (പെരുമ്പാമ്പ് / മൂർഖൻ / ഇരുതലമൂരി / പാമ്പ്)
  {
    signalId: 'wpa_protected_snake_or_reptile',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 99,
    patterns: [
      /\b(?:indian\s*rock\s*python|burmese\s*python|ball\s*python|reticulated\s*python|live\s*python|pet\s*python|\bpython\b|king\s*cobra|spectacled\s*cobra|\bcobra\b|russell'?s\s*viper|pit\s*viper|common\s*krait|red\s*sand\s*boa|sand\s*boa|two[-\s]*headed\s*snake|double\s*engine\s*snake|live\s*snake|pet\s*snake|corn\s*snake|\bsnakes?\b)\b/i,
      /\b(?:perumpambu|perumbaambu|moorkhan|rajavembala|iruthalamoori|analipambu|live\s*pambu|paambu|pambu)\b/i,
      new RegExp(
        `${ML_START}(?:പെരുമ്പാമ്പ്|മൂർഖൻ|രാജവെമ്പാല|അണലി|ഇരുതലമൂരി|വെള്ളിക്കെട്ടൻ|പാമ്പ്|പാമ്പിനെ)${ML_END}`,
        'i',
      ),
    ],
    safeContextPatterns: [TECH_OR_BOOK_PYTHON_CONTEXT, INANIMATE_DECOR_OR_APPAREL_CONTEXT],
    explanationEn:
      'All native snakes (pythons, cobras, vipers, sand boas) are protected under the Wildlife (Protection) Act, 1972 and cannot be traded.',
    explanationMl:
      'പെരുമ്പാമ്പ്, മൂർഖൻ, രാജവെമ്പാല, ഇരുതലമൂരി തുടങ്ങിയ എല്ലാ പാമ്പുകളും വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം സംരക്ഷിതമാണ്; ഇവയുടെ വിൽപ്പന നിയമവിരുദ്ധമാണ്.',
  },

  // 8. Owls & Raptors (മൂങ്ങ / വെള്ളിമൂങ്ങ / പരുന്ത്)
  {
    signalId: 'wpa_owl_or_raptor',
    violationCategory: 'WPA_PROTECTED_SPECIES',
    score: 99,
    patterns: [
      /\b(?:barn\s*owl|spotted\s*owlet|indian\s*eagle\s*owl|horned\s*owl|white\s*owl|live\s*owl|pet\s*owl|\bowls?\b|peregrine\s*falcon|shaheen\s*falcon|\bfalcon\b|shikra|black\s*kite\s*bird|brahminy\s*kite)\b/i,
      /\b(?:vellimoonga|velli\s*moonga|kaattu\s*moonga|\bmoonga\b)\b/i,
      new RegExp(`${ML_START}(?:വെള്ളിമൂങ്ങ|മൂങ്ങ|മൂങ്ങയെ|പരുന്ത്)${ML_END}`, 'i'),
    ],
    safeContextPatterns: [INANIMATE_DECOR_OR_APPAREL_CONTEXT],
    explanationEn:
      'Owls and birds of prey (falcons, hawks, kites) are strictly protected under the Wildlife (Protection) Act, 1972.',
    explanationMl:
      'മൂങ്ങ, വെള്ളിമൂങ്ങ, പരുന്ത് എന്നിവ വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം സംരക്ഷിത പക്ഷികളാണ്; ഇവയെ വിൽക്കുന്നത് ശിക്ഷാർഹമാണ്.',
  },

  // 9. Wildlife Trophies, Marine Coral, Ivory, Deer Antler, Tiger/Leopard Parts & Venom
  {
    signalId: 'wpa_wildlife_trophy_coral_ivory_or_parts',
    violationCategory: 'WILDLIFE_TROPHY_OR_PART',
    score: 100,
    patterns: [
      /\b(?:sea\s*coral|marine\s*coral|live\s*coral|reef\s*coral|black\s*coral|red\s*coral\s*branch|sea\s*fan|brain\s*coral|natural\s*coral\s*stone|elephant\s*ivory|raw\s*ivory|ivory\s*tusk|ivory\s*carving|real\s*ivory|\bivory\b|deer\s*antler|stag\s*horn|sambar\s*horn|real\s*antler|\bantlers?\b|tiger\s*(?:skin|claw|tooth|teeth|bone|pelt|nails?)|leopard\s*(?:skin|claw|tooth|teeth|pelt|nails?)|panther\s*skin|pangolin\s*scales?|cobra\s*venom|snake\s*venom|rhino\s*horn|ambergris|whale\s*vomit|deer\s*musk|musk\s*pod|bear\s*(?:bile|claw)|dried\s*seahorse|sea\s*cucumber|shark\s*fin|sandalwood\s*log|red\s*sanders\s*log)\b/i,
      /\b(?:pavizhapputtu|kadal\s*pavizham|aanakombu|aana\s*kombu|maankombu|maan\s*kombu|kaduvathol|kaduva\s*nakham|pulithol|pulinakham|puli\s*nakham|chandanam\s*thadi)\b/i,
      new RegExp(
        `${ML_START}(?:പവിഴപ്പുറ്റ്|കടൽ\\s*പവിഴം|ആനക്കൊമ്പ്|മാൻകൊമ്പ്|മാൻ\\s*കൊമ്പ്|കടുവത്തോൽ|കടുവയുടെ\\s*നഖം|കടുവ\\s*നഖം|പുലിത്തോൽ|പുലിനഖം|പുലി\\s*നഖം|തിമിംഗല\\s*ഛർദ്ദി|ആംബർഗ്രിസ്|കസ്തൂരി|പാമ്പിൻ\\s*വിഷം|ചന്ദനത്തടി)${ML_END}`,
        'i',
      ),
    ],
    safeContextPatterns: [COLOR_OR_FABRIC_SAFE_CONTEXT],
    explanationEn:
      'Wildlife derivatives, trophies, sea corals, elephant ivory, deer antlers, and big-cat skins/claws are strictly banned under the Wildlife (Protection) Act, 1972.',
    explanationMl:
      'ആനക്കൊമ്പ്, പവിഴപ്പുറ്റ്, മാൻകൊമ്പ്, പുലിനഖം, കടുവത്തോൽ തുടങ്ങിയ വന്യജീവി അവശിഷ്ടങ്ങളുടെ വിൽപ്പന വന്യജീവി സംരക്ഷണ നിയമപ്രകാരം കർശനമായി നിരോധിച്ചിരിക്കുന്നു.',
  },

  // 10. Exotic CITES Schedule I / Appendix I Species Without Permit
  {
    signalId: 'cites_schedule_i_exotic_without_permit',
    violationCategory: 'CITES_EXOTIC_WITHOUT_PERMIT',
    score: 96,
    patterns: [
      /\b(?:african\s*gr[ea]y\s*parrot|hyacinth\s*macaw|scarlet\s*macaw|military\s*macaw|blue\s*(?:and|&)\s*gold\s*macaw|macaw\s*parrot|moluccan\s*cockatoo|palm\s*cockatoo|umbrella\s*cockatoo|sulphur[-\s]*crested\s*cockatoo|marmoset|pygmy\s*marmoset|capuchin\s*monkey|lemur|ring[-\s]*tailed\s*lemur|chimpanzee|orangutan|green\s*iguana|\biguana\b|chameleon|veiled\s*chameleon|panther\s*chameleon|sugar\s*glider|fennec\s*fox|meerkat|axolotl|tokay\s*gecko|komodo|cites\s*(?:appendix\s*i|schedule\s*i))\b/i,
      /\b(?:african\s*thatha|macaw\s*thatha)\b/i,
      new RegExp(`${ML_START}(?:ആഫ്രിക്കൻ\\s*ഗ്രേ\\s*തത്ത|ആഫ്രിക്കൻ\\s*തത്ത|മക്കാവ്\\s*തത്ത|ഇഗ്വാന|മർമോസെറ്റ്)${ML_END}`, 'i'),
    ],
    safeContextPatterns: [INANIMATE_CAGE_OR_SUPPLY_ONLY, INANIMATE_DECOR_OR_APPAREL_CONTEXT],
    explanationEn:
      'Exotic CITES Appendix I / WPA Schedule IV species cannot be listed without mandatory statutory CITES & PARIVESH registration permits.',
    explanationMl:
      'CITES ഷെഡ്യൂൾ I / പരിവേഷ് (PARIVESH) നിയമപ്രകാരമുള്ള അംഗീകൃത പെർമിറ്റ് ഇല്ലാതെ വിദേശ വന്യജീവികളെയും പക്ഷികളെയും വിൽക്കാൻ പാടില്ല.',
  },
]);

const WORD_NUMBERS_UNDER_8: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  oru: 1,
  onn: 1,
  onnu: 1,
  randu: 2,
  rand: 2,
  moonnu: 3,
  moonu: 3,
  naalu: 4,
  nalu: 4,
  anchu: 5,
  anch: 5,
  aaru: 6,
  ezhu: 7,
  ഒരു: 1,
  ഒന്ന്: 1,
  രണ്ട്: 2,
  മൂന്ന്: 3,
  നാല്: 4,
  അഞ്ച്: 5,
  ആറ്: 6,
  ഏഴ്: 7,
};

const PUPPY_OR_KITTEN_CONTEXT =
  /\b(?:pupp(?:y|ies)|dogs?|kittens?|cats?|persian\s*cat|indie\s*pup|labrador|retriever|beagle|pug|shihtzu|shih\s*tzu|german\s*shepherd|rottweiler|husky|pomeranian|dachshund|doberman|british\s*shorthair|maine\s*coon|siamese|patti\s*kutti|pattikkutti|naaya\s*kutti|poocha\s*kutti|poochakkutti|\bpoocha\b|\bpatti\b)\b|(നായ്ക്കുട്ടി|നായക്കുട്ടി|പട്ടി|പട്ടിക്കുട്ടി|പൂച്ചക്കുട്ടി|പൂച്ച|പപ്പി|കിറ്റൺ)/i;

const INANIMATE_PET_SUPPLY_CATEGORY_OR_NOUN =
  /\b(?:(?:dog|puppy)\s*(?:cage|crate|kennel|house|bed|food|biscuits?|treats?|bowl|leash|collar|harness|shampoo|playpen|pad|toy)|(?:cat|kitten)\s*(?:litter(?:\s*box|\s*sand)?|tree|carrier|cage|food|scratcher|scratching\s*post|bed|toy)|pet\s*(?:cage|crate|carrier|food|bowl|bed|stroller|feeder|supply|supplies|accessories)|aquarium\s*(?:tank|filter|heater|light|pump|soil|gravel)|bird\s*cage|pedigree|royal\s*canin|whiskas|drools)\b/i;

const EXPLICIT_LIVE_PET_OFFER_SIGNALS =
  /\b(?:(?:pupp(?:y|ies)|kittens?)\s+(?:for\s+(?:sale|adoption|rehoming)|available)|(?:male|female|playful|active|healthy|cute|purebred|pure\s+breed|home\s+bred|kci)\s+(?:pupp(?:y|ies)|kittens?)|vaccinated|dewormed|weaned|mother\s+and\s+father)\b|(നായ്ക്കുട്ടി(?:യെ|കൾ)?\s*(?:വിൽപ്പന|ദത്തിന്)|പൂച്ചക്കുട്ടി(?:യെ|കൾ)?\s*(?:വിൽപ്പന|ദത്തിന്)|വാക്സിനേഷൻ)/i;

function parseNumericAttr(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const match = value.trim().match(/^(\d+(?:\.\d+)?)/);
    if (match?.[1] !== undefined) {
      const parsed = Number(match[1]);
      return Number.isFinite(parsed) ? parsed : null;
    }
  }
  return null;
}

function hasVerifiedCitesPermit(
  attributes: Readonly<Record<string, unknown>> | undefined,
  normalizedCorpus: string,
): boolean {
  if (
    /\b(?:without\s+(?:cites|parivesh|permit|license|licence|papers)|no\s+(?:cites|permit|papers|license|licence))\b|(പെർമിറ്റ്\s*ഇല്ല)/i.test(
      normalizedCorpus,
    )
  ) {
    return false;
  }
  if (!attributes) {
    return false;
  }
  const verifiedFlag =
    attributes['cites_permit_verified'] === true || attributes['parivesh_verified'] === true;
  const permitId =
    typeof attributes['cites_permit_number'] === 'string'
      ? attributes['cites_permit_number'].trim()
      : typeof attributes['parivesh_registration_id'] === 'string'
        ? attributes['parivesh_registration_id'].trim()
        : '';

  return verifiedFlag && permitId.length >= 6;
}

/**
 * Evaluates structured `attributes` (`age_weeks`, `age_days`, `age_months`) AND free-text
 * (`en` / `ml` / Manglish) for unweaned puppies or kittens `< 8 weeks` (`< 56 days`).
 */
function detectUnderagePuppyOrKitten(
  input: PetAndWildlifeScreeningInput,
  normalizedCorpus: string,
): { readonly isUnderage: boolean; readonly matchedSignals: string[] } {
  const categoryKey = (input.categoryKey ?? '').toLowerCase();
  const attrs = input.attributes ?? {};
  const speciesAttr =
    typeof attrs['species'] === 'string' ? attrs['species'].toLowerCase() : '';
  const breedAttr = typeof attrs['breed'] === 'string' ? attrs['breed'].toLowerCase() : '';

  const isSupplyOnlyCategory = categoryKey === 'pets.food_accessories';
  const mentionsLivePuppyOrKitten =
    categoryKey === 'pets.dogs' ||
    categoryKey === 'pets.cats' ||
    /\b(?:dog|puppy|cat|kitten)\b/i.test(`${speciesAttr} ${breedAttr}`) ||
    PUPPY_OR_KITTEN_CONTEXT.test(normalizedCorpus);

  const isPureInanimateSupply =
    (isSupplyOnlyCategory || INANIMATE_PET_SUPPLY_CATEGORY_OR_NOUN.test(normalizedCorpus)) &&
    !EXPLICIT_LIVE_PET_OFFER_SIGNALS.test(normalizedCorpus) &&
    categoryKey !== 'pets.dogs' &&
    categoryKey !== 'pets.cats' &&
    categoryKey !== 'pets.adoption';

  if (!mentionsLivePuppyOrKitten || isPureInanimateSupply) {
    return { isUnderage: false, matchedSignals: [] };
  }

  const signals: string[] = [];

  // 1. Structured attributes check
  const attrWeeks = parseNumericAttr(attrs['age_weeks']);
  const attrDays = parseNumericAttr(attrs['age_days']);
  const attrMonths = parseNumericAttr(attrs['age_months']);

  if (attrWeeks !== null && attrWeeks >= 0 && attrWeeks < MINIMUM_WEANED_PET_WEEKS) {
    signals.push('underage_attr_age_weeks_lt_8');
  }
  if (attrDays !== null && attrDays >= 0 && attrDays < MINIMUM_WEANED_PET_DAYS) {
    signals.push('underage_attr_age_days_lt_56');
  }
  if (
    attrMonths !== null &&
    attrMonths >= 0 &&
    attrMonths < MINIMUM_WEANED_PET_MONTHS &&
    (attrWeeks === null || attrWeeks < MINIMUM_WEANED_PET_WEEKS) &&
    (attrDays === null || attrDays < MINIMUM_WEANED_PET_DAYS)
  ) {
    signals.push('underage_attr_age_months_lt_2');
  }

  // 2. Unweaned / newborn explicit keywords
  if (
    /\b(?:new\s*born\s+(?:pupp(?:y|ies)|kittens?)|unweaned\s+(?:pupp(?:y|ies)|kittens?)|just\s+born\s+(?:pupp(?:y|ies)|kittens?)|eyes\s+not\s+open(?:ed)?)\b|(ജനിച്ചയുടനെയുള്ള\s*(?:നായ്ക്കുട്ടി|പൂച്ചക്കുട്ടി)|മുലകുടി\s*മാറാത്ത)/i.test(
      normalizedCorpus,
    )
  ) {
    signals.push('underage_newborn_or_unweaned_keyword');
  }

  // 3. Free-text numeric weeks (`< 8 weeks`) — ignore past events like "vaccinated 2 weeks ago"
  const numericWeekMatches = normalizedCorpus.matchAll(
    /\b(\d+(?:\.\d+)?)\s*(?:(?:-|to)\s*(\d+(?:\.\d+)?)\s*)?(?:weeks?|wks?|wk|aazhcha)\b(?!\s*(?:ago|back|before|munbu|munp))/gi,
  );
  for (const m of numericWeekMatches) {
    const first = Number(m[1]);
    if (Number.isFinite(first) && first > 0 && first < MINIMUM_WEANED_PET_WEEKS) {
      signals.push('underage_text_weeks_lt_8');
      break;
    }
  }

  // Malayalam numeric/word weeks (`< 8 ആഴ്ച`)
  const mlWeekMatches = normalizedCorpus.matchAll(
    /(?:(\d+(?:\.\d+)?)|(ഒരു|ഒന്ന്|രണ്ട്|മൂന്ന്|നാല്|അഞ്ച്|ആറ്|ഏഴ്))\s*ആഴ്ച(?!\s*മുമ്പ്)/gi,
  );
  for (const m of mlWeekMatches) {
    const val =
      m[1] !== undefined
        ? Number(m[1])
        : m[2] !== undefined
          ? (WORD_NUMBERS_UNDER_8[m[2]] ?? 99)
          : 99;
    if (Number.isFinite(val) && val > 0 && val < MINIMUM_WEANED_PET_WEEKS) {
      signals.push('underage_ml_weeks_lt_8');
      break;
    }
  }

  // English/Manglish word weeks (`four week puppy`, `anchu aazhcha`)
  const wordWeekMatches = normalizedCorpus.matchAll(
    /\b(one|two|three|four|five|six|seven|oru|onn|onnu|randu|rand|moonnu|moonu|naalu|nalu|anchu|anch|aaru|ezhu)\s+(?:weeks?|wks?|aazhcha)\b(?!\s*(?:ago|back|before|munbu))/gi,
  );
  for (const m of wordWeekMatches) {
    const key = (m[1] ?? '').toLowerCase();
    const val = WORD_NUMBERS_UNDER_8[key];
    if (val !== undefined && val < MINIMUM_WEANED_PET_WEEKS) {
      signals.push('underage_word_weeks_lt_8');
      break;
    }
  }

  // 4. Free-text days (`< 56 days`) — ignore "vaccinated 10 days ago" or "within 7 days"
  const dayMatches = normalizedCorpus.matchAll(
    /(?<!within\s)(?<!last\s)(?<!after\s)\b(\d+)\s*(?:(?:-|to)\s*(\d+)\s*)?(?:days?|divasam)\b(?!\s*(?:ago|back|before|warranty|return|munbu|munp))/gi,
  );
  for (const m of dayMatches) {
    const days = Number(m[1]);
    if (Number.isFinite(days) && days > 0 && days < MINIMUM_WEANED_PET_DAYS) {
      signals.push('underage_text_days_lt_56');
      break;
    }
  }

  const mlDayMatches = normalizedCorpus.matchAll(/(\d+)\s*ദിവസം(?!\s*മുമ്പ്)/gi);
  for (const m of mlDayMatches) {
    const days = Number(m[1]);
    if (Number.isFinite(days) && days > 0 && days < MINIMUM_WEANED_PET_DAYS) {
      signals.push('underage_ml_days_lt_56');
      break;
    }
  }

  // 5. Free-text months (`< 2 months`, e.g. `1 month old puppy`, `1.5 months kitten`, `ഒരു മാസം`, `oru maasam`)
  const monthMatches = normalizedCorpus.matchAll(
    /\b(0?\.\d+|1(?:\.[0-7]\d*)?|one|oru|onnara)\s*(?:months?|mos?|maasam|masam)\b(?!\s*(?:ago|back|before|warranty|munbu|munp))/gi,
  );
  for (const m of monthMatches) {
    const raw = (m[1] ?? '').toLowerCase();
    const months =
      raw === 'one' || raw === 'oru' ? 1 : raw === 'onnara' ? 1.5 : Number(raw);
    if (Number.isFinite(months) && months > 0 && months < MINIMUM_WEANED_PET_MONTHS) {
      signals.push('underage_text_months_lt_2');
      break;
    }
  }

  if (
    /(?:(?<![\u0D00-\u0D7F])(?:ഒരു|ഒന്നര)|(?<!\d)(?:1|1\.5))\s*മാസം(?!\s*മുമ്പ്)/i.test(
      normalizedCorpus,
    )
  ) {
    signals.push('underage_ml_months_lt_2');
  }

  return {
    isUnderage: signals.length > 0,
    matchedSignals: [...new Set(signals)],
  };
}

function isLivePetListingRequiringReview(
  input: PetAndWildlifeScreeningInput,
  normalizedCorpus: string,
): boolean {
  const categoryKey = (input.categoryKey ?? '').toLowerCase();
  const modeKey = (input.modeKey ?? '').toLowerCase();
  if (categoryKey === 'pets.food_accessories') {
    return false;
  }
  if (
    categoryKey === 'pets.dogs' ||
    categoryKey === 'pets.cats' ||
    categoryKey === 'pets.birds_legal' ||
    categoryKey === 'pets.adoption' ||
    categoryKey === 'pets.fish_aquarium'
  ) {
    return true;
  }
  if (modeKey === 'pets' && !INANIMATE_PET_SUPPLY_CATEGORY_OR_NOUN.test(normalizedCorpus)) {
    return true;
  }
  return false;
}

/**
 * Screens a listing (especially `pets` mode & collectibles/wildlife) for Indian Wildlife
 * Protection Act (1972) violations, CITES Schedule I exotic wildlife without permit,
 * underage `< 8 weeks` (`< 56 days`) puppies/kittens, and illegal animal fighting/baiting.
 */
export function screenPetAndWildlifeListing(
  input: PetAndWildlifeScreeningInput,
): PetAndWildlifeScreeningResult {
  const attrValuesText = input.attributes
    ? Object.entries(input.attributes)
        .filter(([, v]) => typeof v === 'string' && v.trim().length > 0)
        .map(([k, v]) => `${k}: ${String(v)}`)
        .join(' ')
    : '';

  const rawCorpus = [input.title, input.description ?? '', attrValuesText]
    .filter((s) => s.trim().length > 0)
    .join('\n');
  const normalized = normalizeForScamScan(rawCorpus);

  const matchedRules: WildlifeRuleDefinition[] = [];
  const hasLiveOverride = LIVE_ANIMAL_OVERRIDE_SIGNALS.test(normalized);

  for (const rule of WILDLIFE_RULES) {
    if (
      rule.violationCategory === 'CITES_EXOTIC_WITHOUT_PERMIT' &&
      hasVerifiedCitesPermit(input.attributes, normalized)
    ) {
      continue;
    }

    const isSafeContext =
      !hasLiveOverride &&
      (rule.safeContextPatterns?.some((safeRe) => safeRe.test(normalized)) ?? false);
    if (isSafeContext) {
      continue;
    }

    if (rule.patterns.some((re) => re.test(normalized))) {
      matchedRules.push(rule);
    }
  }

  const underage = detectUnderagePuppyOrKitten(input, normalized);
  const matchedSignals = [
    ...matchedRules.map((r) => r.signalId),
    ...underage.matchedSignals,
  ];

  if (matchedRules.length === 0 && !underage.isUnderage) {
    return PetAndWildlifeScreeningResultSchema.parse({
      allowed: true,
      isBlocked: false,
      isProhibited: false,
      violationCategory: 'NONE',
      policyCategory: 'NONE',
      matchedSignals: [],
      score: 0,
      riskLevel: 'LOW',
      confidence: 0.98,
      recommendedAction: 'ALLOW',
      requiresMandatoryHumanReview: isLivePetListingRequiringReview(input, normalized),
      explanationEn: 'Listing complies with Sell-Ox pet welfare and Indian wildlife policies.',
      explanationMl:
        'ലിസ്റ്റിംഗ് Sell-Ox വളർത്തുമൃഗ സംരക്ഷണ നിയമങ്ങളും വന്യജീവി നയങ്ങളും പാലിക്കുന്നു.',
    });
  }

  if (matchedRules.length > 0) {
    const sorted = [...matchedRules].sort((a, b) => b.score - a.score);
    const primary = sorted[0]!;
    return PetAndWildlifeScreeningResultSchema.parse({
      allowed: false,
      isBlocked: true,
      isProhibited: true,
      violationCategory: primary.violationCategory,
      policyCategory: 'PROTECTED_WILDLIFE_FOREST',
      matchedSignals,
      score: primary.score,
      riskLevel: 'HIGH',
      confidence: 0.99,
      recommendedAction: 'AUTO_REJECT',
      requiresMandatoryHumanReview: true,
      explanationEn: primary.explanationEn,
      explanationMl: primary.explanationMl,
    });
  }

  // Underage puppy/kitten (< 8 weeks / < 56 days)
  return PetAndWildlifeScreeningResultSchema.parse({
    allowed: false,
    isBlocked: true,
    isProhibited: true,
    violationCategory: 'UNDERAGE_PET_UNWEANED',
    policyCategory: 'PROTECTED_WILDLIFE_FOREST',
    matchedSignals,
    score: 95,
    riskLevel: 'HIGH',
    confidence: 0.98,
    recommendedAction: 'AUTO_REJECT',
    requiresMandatoryHumanReview: true,
    explanationEn:
      'Puppies and kittens under 8 weeks (56 days) old cannot be separated from their mother or listed for sale/adoption under Indian Pet Shop & Dog Breeding Rules.',
    explanationMl:
      '8 ആഴ്ചയിൽ (56 ദിവസത്തിൽ) താഴെ പ്രായമുള്ള നായ്ക്കുട്ടികളെയും പൂച്ചക്കുട്ടികളെയും തള്ളയിൽ നിന്ന് വേർപെടുത്തി വിൽക്കുന്നതോ ദത്ത് നൽകുന്നതോ നിയമപ്രകാരം നിരോധിച്ചിരിക്കുന്നു.',
  });
}
