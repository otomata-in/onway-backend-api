import {
  ENGLISH_ONLY_MESSAGE,
  containsNonEnglishScript,
  findNonEnglishAttributeFields,
  validateListingAttributesAgainstSchema,
  type ApiErrorDetail,
  type CategorySchemaDto,
  type ListingImportIssue,
  type ListingImportRow,
} from '@sellox/contracts';
import { isRealEstateListing } from '@sellox/domain';
import { normalizeForScamScan, scanProhibitedContent } from '@sellox/intelligence';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { assertPetAndWildlifeCompliant } from '../listings/batchDraft.js';
import { findPhoneNumbers } from './parse.js';

/** Facts the service looked up, so that the checks themselves need no database. */
export interface ImportValidationContext {
  readonly category: {
    readonly key: string;
    readonly modeKey: string;
    readonly enabled: boolean;
    readonly schema: CategorySchemaDto;
  } | null;
  /** Resolved by the service from the locality or from lat/lng. */
  readonly location: { readonly lat: number; readonly lng: number } | null;
  readonly sellerState: 'OK' | 'MISSING_PHONE' | 'NO_ACCOUNT' | 'NOT_VERIFIED' | 'INACTIVE';
  readonly duplicateRefInBatch: boolean;
  readonly similarListingExists: boolean;
  readonly medianPriceInr: number | null;
}

const MIN_TITLE_CHARS = 8;
const MIN_DESCRIPTION_CHARS = 20;
/** Same limits as the seller's own listing form (`CreateListingDraftBodySchema`). */
const MAX_TITLE_CHARS = 120;
const MAX_DESCRIPTION_CHARS = 4000;

const INDIA_BOUNDS = { minLat: 6.0, maxLat: 37.6, minLng: 68.0, maxLng: 97.6 } as const;

const SELLER_MESSAGES: Readonly<
  Record<Exclude<ImportValidationContext['sellerState'], 'OK'>, string>
> = {
  MISSING_PHONE: 'Add the phone number the seller uses on Sell-Ox.',
  NO_ACCOUNT:
    'No Sell-Ox account uses this phone number. Ask the seller to sign up with it, then check again.',
  NOT_VERIFIED:
    'The seller has not verified this phone number. Ask them to sign in with the OTP, then check again.',
  INACTIVE: 'This seller account is not active, so ads cannot be added to it.',
};

function error(field: string, code: string, message: string): ListingImportIssue {
  return { field, code, message, severity: 'ERROR' };
}

function warning(field: string, code: string, message: string): ListingImportIssue {
  return { field, code, message, severity: 'WARNING' };
}

const formatInr = (amount: number): string => `₹${Math.round(amount).toLocaleString('en-IN')}`;

// ---------------------------------------------------------------------------
// Contact details in text
// ---------------------------------------------------------------------------

const EMAIL =
  /(?<![\w.+-])[\w.+-]+\s?@\s?(?:[\w-]+\.)+[a-z]{2,}\b|(?<![\w.+-])[\w.+-]+\s*(?:\(at\)|\[at\]|\bat\b)\s*(?:gmail|yahoo|hotmail|outlook|rediffmail)\b/gi;
/** `.in` needs care: "good condition.In Kochi" is a missing space, not a link. */
const LINK =
  /\bhttps?:\/\/|\bwww\.|\b(?:wa\.me|t\.me|bit\.ly|goo\.gl|fb\.me|olx\.in)\b|\b[a-z0-9-]{2,63}\.(?:com|net|org|co\.in|shop|store|online|site)\b|\b[a-z0-9-]{2,63}\.in(?=\/|\s*(?:$|[,;)\n]))/i;

function checkContactDetails(
  field: 'title' | 'description',
  rawText: string,
): ListingImportIssue[] {
  const text = normalizeForScamScan(rawText);
  const issues: ListingImportIssue[] = [];
  const add = (code: string, what: string) =>
    issues.push(
      error(
        field,
        code,
        `Remove the ${what} from the ${field}. Buyers contact the seller through Sell-Ox chat.`,
      ),
    );
  if (findPhoneNumbers(text).length > 0) {
    add('CONTACT_PHONE', 'phone number');
  }
  const withoutEmails = text.replace(EMAIL, ' ');
  if (withoutEmails !== text) {
    add('CONTACT_EMAIL', 'email address');
  }
  if (LINK.test(withoutEmails)) {
    add('CONTACT_LINK', 'link');
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Category, price, condition and attributes
// ---------------------------------------------------------------------------

const ATTRIBUTE_PREFIX = 'attributes.';

/** Rewrites the schema validator's developer wording for staff. */
function describeSchemaError(
  detail: ApiErrorDetail,
  row: ListingImportRow,
  schema: CategorySchemaDto,
): ListingImportIssue {
  const field = detail.field ?? 'attributes';
  const issue = detail.issue ?? 'invalid';
  const code = issue.toUpperCase();

  if (field === 'listingType') {
    const allowed = schema.allowedListingTypes.map((type) => type.toLowerCase()).join(' or ');
    return error(field, code, `This category only allows ${allowed}. Change the listing type.`);
  }
  if (field === 'priceInr') {
    if (issue === 'giveaway_must_be_zero') {
      return error(field, code, 'A giveaway must have a price of 0. Change the price or the type.');
    }
    return error(field, 'PRICE_REQUIRED', 'Enter a price above 0, in whole rupees.');
  }
  if (field === 'condition') {
    if (issue === 'must_be_null') {
      return error(field, code, 'Property ads do not have a condition. Clear it.');
    }
    return error(field, code, 'Choose the condition: new, like new, good, fair or for parts.');
  }

  const key = field.startsWith(ATTRIBUTE_PREFIX) ? field.slice(ATTRIBUTE_PREFIX.length) : field;
  const definition = schema.fields.find((entry) => entry.key === key);
  const label = definition?.label.en ?? key;
  const limits = definition?.validation;
  const options = (definition?.options ?? []).map((option) => option.value).join(', ');

  switch (issue) {
    case 'required':
      return error(field, code, `Fill in "${label}" (${key})${options ? `: ${options}` : ''}.`);
    case 'invalid_enum':
      return error(field, code, `Choose one of these for "${label}" (${key}): ${options}.`);
    case 'invalid_date':
      return error(field, code, `Enter "${label}" (${key}) as a date like 2027-03-31.`);
    case 'too_small':
    case 'too_big': {
      const isNumber = definition?.type === 'integer' || definition?.type === 'number';
      const isList = definition?.type === 'multi_enum';
      const min = isNumber ? limits?.min : isList ? limits?.minItems : limits?.minLength;
      const max = isNumber ? limits?.max : isList ? limits?.maxItems : limits?.maxLength;
      const range = [
        min !== undefined ? `at least ${min}` : '',
        max !== undefined ? `at most ${max}` : '',
      ]
        .filter(Boolean)
        .join(' and ');
      const unit = isNumber ? '' : isList ? ' options' : ' characters';
      return error(field, code, `"${label}" (${key}) must be ${range}${unit}.`);
    }
    case 'invalid_type': {
      const expected =
        definition?.type === 'integer'
          ? 'a whole number'
          : definition?.type === 'number'
            ? 'a number'
            : definition?.type === 'boolean'
              ? 'true or false'
              : definition?.type === 'multi_enum'
                ? `a list of: ${options}`
                : options
                  ? `one of: ${options}`
                  : 'text';
      return error(field, code, `"${label}" (${key}) must be ${expected}.`);
    }
    default:
      return error(field, code, `"${label}" (${key}) is not in the right format.`);
  }
}

function checkCategoryRules(
  row: ListingImportRow,
  category: ImportValidationContext['category'],
): ListingImportIssue[] {
  if (category === null) {
    const issues = [
      error(
        'categoryKey',
        row.categoryKey ? 'CATEGORY_UNKNOWN' : 'CATEGORY_REQUIRED',
        row.categoryKey
          ? 'This category does not exist. Choose one from the list, such as motors.car.'
          : 'Choose a category.',
      ),
    ];
    if (row.listingType !== 'GIVEAWAY' && !row.priceInr) {
      issues.push(error('priceInr', 'PRICE_REQUIRED', 'Enter a price above 0, in whole rupees.'));
    }
    return issues;
  }

  const issues: ListingImportIssue[] = [];
  if (!category.enabled) {
    issues.push(
      error(
        'categoryKey',
        'CATEGORY_DISABLED',
        'This category is switched off. Choose another one.',
      ),
    );
  }

  const { errors } = validateListingAttributesAgainstSchema(
    row.attributes,
    category.schema,
    row.listingType,
    { priceInr: row.priceInr, condition: row.condition, rejectUnknownFields: true },
  );
  for (const detail of errors) {
    if (detail.issue === 'unknown_field') {
      // The normal listing flow drops these too, so they must not block the ad.
      const field = detail.field ?? 'attributes';
      issues.push(
        warning(
          field,
          'UNKNOWN_ATTRIBUTE',
          `This category has no "${field.replace(ATTRIBUTE_PREFIX, '')}" field, so it will not be saved.`,
        ),
      );
    } else {
      issues.push(describeSchemaError(detail, row, category.schema));
    }
  }
  if (
    row.listingType === 'RENT' &&
    !isRealEstateListing(category.modeKey, category.key) &&
    !issues.some((issue) => issue.field === 'listingType')
  ) {
    issues.push(
      error(
        'listingType',
        'RENT_RESTRICTED_TO_REAL_ESTATE',
        'Only property can be listed for rent.',
      ),
    );
  }
  return issues;
}

// ---------------------------------------------------------------------------
// Text, location and policy
// ---------------------------------------------------------------------------

function checkText(row: ListingImportRow): ListingImportIssue[] {
  const issues: ListingImportIssue[] = [];
  const limits = [
    ['title', row.title, MIN_TITLE_CHARS, MAX_TITLE_CHARS],
    ['description', row.description, MIN_DESCRIPTION_CHARS, MAX_DESCRIPTION_CHARS],
  ] as const;
  for (const [field, rawText, min, max] of limits) {
    const text = rawText.trim();
    if ([...text].length < min) {
      issues.push(error(field, 'TOO_SHORT', `Write a ${field} of at least ${min} characters.`));
    } else if (text.length > max) {
      issues.push(error(field, 'TOO_LONG', `Shorten the ${field} to at most ${max} characters.`));
    }
    if (containsNonEnglishScript(text)) {
      issues.push(error(field, 'ENGLISH_ONLY', ENGLISH_ONLY_MESSAGE));
    }
    issues.push(...checkContactDetails(field, text));
  }
  for (const field of findNonEnglishAttributeFields(row.attributes)) {
    issues.push(error(field, 'ENGLISH_ONLY', ENGLISH_ONLY_MESSAGE));
  }
  return issues;
}

function checkLocation(
  row: ListingImportRow,
  location: ImportValidationContext['location'],
): ListingImportIssue[] {
  if (location === null) {
    if ((row.lat === null) !== (row.lng === null)) {
      const missing = row.lat === null ? 'lat' : 'lng';
      return [
        error(
          missing,
          'LOCATION_INCOMPLETE',
          'Enter both latitude and longitude, or choose a known locality.',
        ),
      ];
    }
    return [
      error(
        'locality',
        row.locality ? 'LOCALITY_UNKNOWN' : 'LOCATION_REQUIRED',
        row.locality
          ? 'This locality is not known. Correct the name, or enter latitude and longitude.'
          : 'Enter a known locality, or latitude and longitude.',
      ),
    ];
  }
  const insideIndia =
    location.lat >= INDIA_BOUNDS.minLat &&
    location.lat <= INDIA_BOUNDS.maxLat &&
    location.lng >= INDIA_BOUNDS.minLng &&
    location.lng <= INDIA_BOUNDS.maxLng;
  return insideIndia
    ? []
    : [
        error(
          'lat',
          'LOCATION_OUTSIDE_INDIA',
          'These coordinates are outside India. Check that latitude and longitude are not swapped.',
        ),
      ];
}

function checkPetsAndWildlife(row: ListingImportRow, modeKey: string): ListingImportIssue[] {
  try {
    assertPetAndWildlifeCompliant({
      categoryKey: row.categoryKey,
      modeKey,
      listingType: row.listingType,
      title: row.title,
      description: row.description,
      attributes: row.attributes,
    });
    return [];
  } catch (caught) {
    if (!(caught instanceof ApiHttpError)) {
      throw caught;
    }
    const details = caught.details ?? [];
    return details.length > 0
      ? details.map((detail) =>
          error(
            detail.field ?? 'categoryKey',
            (detail.issue ?? 'PET_OR_WILDLIFE_RULE').toUpperCase(),
            detail.message ?? caught.message,
          ),
        )
      : [error('categoryKey', 'PET_OR_WILDLIFE_RULE', caught.message)];
  }
}

function checkProhibitedItems(
  row: ListingImportRow,
  wildlifeReported: boolean,
): ListingImportIssue[] {
  const attributeText = Object.values(row.attributes)
    .flat()
    .filter((value): value is string => typeof value === 'string');
  const scan = scanProhibitedContent([row.title, row.description, ...attributeText].join('\n'));
  if (
    !scan.isProhibited ||
    (wildlifeReported && scan.policyCategory === 'PROTECTED_WILDLIFE_FOREST')
  ) {
    return [];
  }
  const field = scanProhibitedContent(row.title).isProhibited ? 'title' : 'description';
  return [error(field, `PROHIBITED_${scan.policyCategory}`, scan.explanationEn)];
}

/** Every check in docs/16_LISTING_IMPORT_PORTAL.md §3. Errors block approval; warnings do not. */
export function validateImportRow(
  row: ListingImportRow,
  ctx: ImportValidationContext,
): ListingImportIssue[] {
  const issues: ListingImportIssue[] = [];

  if (ctx.sellerState !== 'OK') {
    issues.push(
      error('sellerPhone', `SELLER_${ctx.sellerState}`, SELLER_MESSAGES[ctx.sellerState]),
    );
  }
  if (ctx.duplicateRefInBatch) {
    issues.push(
      error(
        'externalRef',
        'DUPLICATE_REF',
        'Another row in this batch has the same reference. Keep one of them and reject the other.',
      ),
    );
  }

  const modeKey = ctx.category?.modeKey ?? row.categoryKey.split('.')[0] ?? '';
  const petIssues = checkPetsAndWildlife(row, modeKey);
  const petFields = new Set(petIssues.map((issue) => issue.field));
  issues.push(
    // The pet rule explains an attribute such as age_weeks better than the schema limit does.
    ...checkCategoryRules(row, ctx.category).filter(
      (issue) => !(issue.field.startsWith(ATTRIBUTE_PREFIX) && petFields.has(issue.field)),
    ),
    ...checkText(row),
    ...checkLocation(row, ctx.location),
    ...petIssues,
    ...checkProhibitedItems(row, petFields.has('categoryKey')),
  );

  if (ctx.similarListingExists) {
    issues.push(
      warning(
        'title',
        'SIMILAR_LISTING',
        'This seller already has an ad with the same title and category. Check that it is a different item.',
      ),
    );
  }
  const { medianPriceInr: median } = ctx;
  if (row.listingType !== 'GIVEAWAY' && row.priceInr && median !== null && median > 0) {
    const isLow = row.priceInr * 10 < median * 4;
    const isHigh = row.priceInr * 10 > median * 25;
    if (isLow || isHigh) {
      issues.push(
        warning(
          'priceInr',
          isLow ? 'PRICE_FAR_BELOW_MEDIAN' : 'PRICE_FAR_ABOVE_MEDIAN',
          `${formatInr(row.priceInr)} is far ${isLow ? 'below' : 'above'} the usual ${formatInr(median)} for this category. Check for a missing or extra digit.`,
        ),
      );
    }
  }
  return issues;
}
