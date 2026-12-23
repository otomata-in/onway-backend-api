import { z } from 'zod';
import {
  ItemConditionSchema,
  type ItemCondition,
  ListingTypeSchema,
  type ListingType,
  ModeKeySchema,
} from './enums.js';
import { type ApiErrorDetail } from './errors.js';
import { LocalizedTextSchema, MAX_INR_INT32 } from './envelopes.js';

// ============================================================================
// Category Schema Dialect (00 §4.2–§4.3, 04 §1.7, 07 §11 #4, DEC-001 PCC-04)
// ============================================================================

export const ATTRIBUTE_KEY_REGEX = /^[a-z0-9_]+$/;
export const CATEGORY_KEY_REGEX = /^[a-z0-9_]+\.[a-z0-9_]+$/;
export const ISO_DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export const CategoryFieldTypeSchema = z.enum([
  'enum',
  'multi_enum',
  'integer',
  'number',
  'boolean',
  'text',
  'string',
  'date',
]);
export type CategoryFieldType = z.infer<typeof CategoryFieldTypeSchema>;
export const CategoryFieldType = CategoryFieldTypeSchema.enum;

export const CategoryFieldOptionSchema = z.object({
  value: z.string().min(1),
  label: LocalizedTextSchema,
});
export type CategoryFieldOption = z.infer<typeof CategoryFieldOptionSchema>;

export const CategoryFieldUnitSchema = z.object({
  key: z.string().min(1).optional(),
  en: z.string().min(1),
  ml: z.string().min(1),
});
export type CategoryFieldUnit = z.infer<typeof CategoryFieldUnitSchema>;

export const CategoryFieldValidationSchema = z
  .object({
    min: z.number().finite().optional(),
    max: z.number().finite().optional(),
    minLength: z.number().int().nonnegative().optional(),
    maxLength: z.number().int().positive().optional(),
    minItems: z.number().int().nonnegative().optional(),
    maxItems: z.number().int().positive().optional(),
    pattern: z.string().min(1).optional(),
  })
  .superRefine((val, ctx) => {
    if (val.min !== undefined && val.max !== undefined && val.min > val.max) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['max'],
        message: 'validation.max must be >= validation.min',
      });
    }
    if (
      val.minLength !== undefined &&
      val.maxLength !== undefined &&
      val.minLength > val.maxLength
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxLength'],
        message: 'validation.maxLength must be >= validation.minLength',
      });
    }
    if (
      val.minItems !== undefined &&
      val.maxItems !== undefined &&
      val.minItems > val.maxItems
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['maxItems'],
        message: 'validation.maxItems must be >= validation.minItems',
      });
    }
    if (val.pattern !== undefined) {
      try {
        new RegExp(val.pattern);
      } catch {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pattern'],
          message: 'validation.pattern must be a valid regular expression',
        });
      }
    }
  });
export type CategoryFieldValidation = z.infer<
  typeof CategoryFieldValidationSchema
>;

export const VisibleWhenOperatorSchema = z.enum(['eq', 'neq', 'in', 'not_in']);
export type VisibleWhenOperator = z.infer<typeof VisibleWhenOperatorSchema>;
export const VisibleWhenOperator = VisibleWhenOperatorSchema.enum;

const VisibleWhenPrimitiveSchema = z.union([
  z.string(),
  z.number(),
  z.boolean(),
]);

export const CategoryVisibleWhenSchema = z
  .object({
    fieldKey: z.string().regex(ATTRIBUTE_KEY_REGEX),
    op: VisibleWhenOperatorSchema,
    value: z.union([
      VisibleWhenPrimitiveSchema,
      z.array(VisibleWhenPrimitiveSchema).min(1),
    ]),
  })
  .superRefine((rule, ctx) => {
    if (
      (rule.op === 'in' || rule.op === 'not_in') &&
      !Array.isArray(rule.value)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: `visibleWhen operator '${rule.op}' requires a non-empty array value`,
      });
    }
    if ((rule.op === 'eq' || rule.op === 'neq') && Array.isArray(rule.value)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: `visibleWhen operator '${rule.op}' requires a scalar primitive value`,
      });
    }
  });
export type CategoryVisibleWhen = z.infer<typeof CategoryVisibleWhenSchema>;

export const CategoryFacetFilterTypeSchema = z.enum([
  'exact',
  'multi_enum',
  'range',
  'boolean',
]);
export type CategoryFacetFilterType = z.infer<
  typeof CategoryFacetFilterTypeSchema
>;

export const CategoryFacetPresetSchema = z.object({
  label: LocalizedTextSchema,
  value: z.union([z.string(), z.boolean()]).optional(),
  min: z.number().finite().optional(),
  max: z.number().finite().optional(),
});
export type CategoryFacetPreset = z.infer<typeof CategoryFacetPresetSchema>;

export const CategoryFieldFacetConfigSchema = z.object({
  filterType: CategoryFacetFilterTypeSchema,
  priority: z.number().int().nonnegative().default(0),
  quickChip: z.boolean().default(false),
  presets: z.array(CategoryFacetPresetSchema).optional(),
});
export type CategoryFieldFacetConfig = z.infer<
  typeof CategoryFieldFacetConfigSchema
>;

export const CategoryFacetConfigSchema = CategoryFieldFacetConfigSchema.extend({
  fieldKey: z.string().regex(ATTRIBUTE_KEY_REGEX),
});
export type CategoryFacetConfig = z.infer<typeof CategoryFacetConfigSchema>;

export const CategoryFieldUiHintSchema = z.object({
  widget: z.enum([
    'text',
    'number',
    'chips',
    'dropdown',
    'toggle',
    'date',
    'slider',
  ]),
  placeholder: LocalizedTextSchema.optional(),
  group: z.string().min(1),
});
export type CategoryFieldUiHint = z.infer<typeof CategoryFieldUiHintSchema>;

export const CardSlotIndexSchema = z.number().int().min(1).max(3);
export type CardSlotIndex = z.infer<typeof CardSlotIndexSchema>;

export const CategoryFieldDefSchema = z
  .object({
    key: z.string().regex(ATTRIBUTE_KEY_REGEX),
    type: CategoryFieldTypeSchema,
    label: LocalizedTextSchema,
    unit: CategoryFieldUnitSchema.nullable().optional(),
    requiredForPublish: z.boolean().default(false),
    required: z.boolean().optional(),
    applicableListingTypes: z.array(ListingTypeSchema).min(1).optional(),
    visibleWhen: CategoryVisibleWhenSchema.optional(),
    validation: CategoryFieldValidationSchema.optional(),
    options: z.array(CategoryFieldOptionSchema).min(1).optional(),
    facetConfig: CategoryFieldFacetConfigSchema.optional(),
    cardSlot: CardSlotIndexSchema.optional(),
    uiHint: CategoryFieldUiHintSchema.optional(),
  })
  .superRefine((field, ctx) => {
    if (
      (field.type === 'enum' || field.type === 'multi_enum') &&
      (!field.options || field.options.length === 0)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['options'],
        message: `Field '${field.key}' of type '${field.type}' requires non-empty options`,
      });
    }
  });
export type CategoryFieldDef = z.infer<typeof CategoryFieldDefSchema>;

export const CategoryCardSlotSchema = z.object({
  slot: CardSlotIndexSchema.optional(),
  fieldKey: z.string().regex(ATTRIBUTE_KEY_REGEX),
  formatTemplate: LocalizedTextSchema,
  iconKey: z.string().min(1).optional(),
});
export type CategoryCardSlot = z.infer<typeof CategoryCardSlotSchema>;

export const CategoryDetailSectionSchema = z.object({
  id: z.string().min(1),
  title: LocalizedTextSchema,
  fieldKeys: z.array(z.string().regex(ATTRIBUTE_KEY_REGEX)),
});
export type CategoryDetailSection = z.infer<typeof CategoryDetailSectionSchema>;

export const CategorySellStepSchema = z.object({
  stepKey: z.string().min(1),
  title: LocalizedTextSchema,
  fieldKeys: z.array(z.string().regex(ATTRIBUTE_KEY_REGEX)),
});
export type CategorySellStep = z.infer<typeof CategorySellStepSchema>;

export const CategoryMapPinTemplateSchema = z.object({
  iconKey: z.string().min(1),
  badgeFieldKey: z
    .string()
    .regex(ATTRIBUTE_KEY_REGEX)
    .nullable()
    .optional(),
  showBoundary: z.boolean().default(false),
});
export type CategoryMapPinTemplate = z.infer<
  typeof CategoryMapPinTemplateSchema
>;

export const CategorySchemaDtoSchema = z
  .object({
    categoryKey: z.string().regex(CATEGORY_KEY_REGEX),
    modeKey: ModeKeySchema,
    schemaVersion: z.number().int().positive(),
    name: LocalizedTextSchema,
    allowedListingTypes: z.array(ListingTypeSchema).min(1),
    requiresCondition: z.boolean(),
    supportsBoundary: z.boolean().default(false),
    fairPriceModelKey: z.string().min(1).optional(),
    fields: z.array(CategoryFieldDefSchema),
    facets: z.array(CategoryFacetConfigSchema).default([]),
    cardSlots: z.array(CategoryCardSlotSchema).max(3).default([]),
    detailSections: z.array(CategoryDetailSectionSchema).default([]),
    sellSteps: z.array(CategorySellStepSchema).default([]),
    mapPinTemplate: CategoryMapPinTemplateSchema.optional(),
  })
  .superRefine((schema, ctx) => {
    if (
      (schema.modeKey === 'real_estate' ||
        schema.categoryKey.startsWith('real_estate.')) &&
      schema.requiresCondition
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['requiresCondition'],
        message: 'real_estate category schemas must set requiresCondition=false',
      });
    }

    const seenKeys = new Set<string>();
    const seenCardSlots = new Set<number>();
    for (let idx = 0; idx < schema.fields.length; idx += 1) {
      const field = schema.fields[idx];
      if (!field) continue;

      if (seenKeys.has(field.key)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['fields', idx, 'key'],
          message: `Duplicate field key '${field.key}' in CategorySchemaDto`,
        });
      }
      seenKeys.add(field.key);

      if (field.cardSlot !== undefined) {
        if (seenCardSlots.has(field.cardSlot)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['fields', idx, 'cardSlot'],
            message: `Duplicate cardSlot '${field.cardSlot}' (slots 1..3 must be unique)`,
          });
        }
        seenCardSlots.add(field.cardSlot);
      }
    }
  });
export type CategorySchemaDto = z.infer<typeof CategorySchemaDtoSchema>;

// ============================================================================
// Conditional Visibility & Runtime Listing Attribute Validation
// ============================================================================

export function evaluateVisibleWhen(
  rule: CategoryVisibleWhen,
  attributes: Readonly<Record<string, unknown>>,
): boolean {
  const actual = attributes[rule.fieldKey];

  switch (rule.op) {
    case 'eq': {
      if (Array.isArray(actual)) {
        return actual.includes(rule.value);
      }
      return actual === rule.value;
    }
    case 'neq': {
      if (Array.isArray(actual)) {
        return !actual.includes(rule.value);
      }
      return actual !== rule.value;
    }
    case 'in': {
      const allowed: readonly unknown[] = Array.isArray(rule.value)
        ? rule.value
        : [rule.value];
      if (Array.isArray(actual)) {
        return actual.some((item) => allowed.includes(item));
      }
      return allowed.includes(actual);
    }
    case 'not_in': {
      const excluded: readonly unknown[] = Array.isArray(rule.value)
        ? rule.value
        : [rule.value];
      if (actual === undefined || actual === null) {
        return true;
      }
      if (Array.isArray(actual)) {
        return !actual.some((item) => excluded.includes(item));
      }
      return !excluded.includes(actual);
    }
  }
}

export interface ListingValidationContext {
  priceInr?: number | null;
  condition?: ItemCondition | string | null;
  rejectUnknownFields?: boolean;
}

export interface ListingAttributeValidationResult {
  valid: boolean;
  errors: ApiErrorDetail[];
  sanitizedAttributes: Record<string, unknown>;
}

const FIRST_CLASS_INLINE_KEYS = new Set(['priceInr', 'condition']);
const SERVER_COMPUTED_KEYS = new Set([
  'area_sqft_normalized',
  'price_per_unit_inr',
  'price_unit',
  'pricing_basis',
  'lot_quantity',
  'lot_unit',
]);

const UNIT_PRICING_ALLOWED_PREFIXES = ['real_estate.', 'commercial.'] as const;
const ALLOWED_PRICE_UNITS = new Set([
  'cent',
  'cents',
  'acre',
  'acres',
  'sqft',
  'sqm',
  'unit',
  'units',
  'piece',
  'pieces',
  'pack',
  'packs',
  'box',
  'boxes',
  'kg',
  'ton',
  'litre',
  'meter',
]);

function isValidIsoDateOnly(value: string): boolean {
  if (!ISO_DATE_ONLY_REGEX.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function validateListingAttributesAgainstSchema(
  attributes: Readonly<Record<string, unknown>>,
  schema: CategorySchemaDto,
  listingType: ListingType,
  context?: ListingValidationContext,
): ListingAttributeValidationResult {
  const errors: ApiErrorDetail[] = [];
  const sanitizedAttributes: Record<string, unknown> = {};

  // 1. Validate listingType against category schema allowedListingTypes
  if (!schema.allowedListingTypes.includes(listingType)) {
    errors.push({
      field: 'listingType',
      issue: 'invalid_listing_type',
      message: `Listing type '${listingType}' is not allowed for category '${schema.categoryKey}'`,
    });
  }

  // 2. Enforce real_estate => condition === null & non-real_estate condition rules
  const isRealEstate =
    schema.modeKey === 'real_estate' ||
    schema.categoryKey.startsWith('real_estate.');
  const hasContextCondition =
    context !== undefined && Object.prototype.hasOwnProperty.call(context, 'condition');
  const hasInlineCondition = Object.prototype.hasOwnProperty.call(
    attributes,
    'condition',
  );
  const hasCondition = hasContextCondition || hasInlineCondition;
  const rawCondition = hasContextCondition
    ? context?.condition
    : hasInlineCondition
      ? attributes.condition
      : undefined;

  if (isRealEstate) {
    if (hasCondition && rawCondition !== null) {
      errors.push({
        field: 'condition',
        issue: 'must_be_null',
        message: 'condition must be null for real_estate listings',
      });
    }
  } else if (hasCondition) {
    if (rawCondition === null || rawCondition === undefined) {
      if (schema.requiresCondition) {
        errors.push({
          field: 'condition',
          issue: 'required',
          message: `condition is required for category '${schema.categoryKey}'`,
        });
      }
    } else {
      const parsedCondition = ItemConditionSchema.safeParse(rawCondition);
      if (!parsedCondition.success) {
        errors.push({
          field: 'condition',
          issue: 'invalid_enum',
          message: `Invalid condition '${String(rawCondition)}'`,
        });
      }
    }
  }

  // 3. Enforce integer INR money & GIVEAWAY => priceInr === 0, SALE|RENT => priceInr > 0
  const hasContextPrice =
    context !== undefined && Object.prototype.hasOwnProperty.call(context, 'priceInr');
  const hasInlinePrice = Object.prototype.hasOwnProperty.call(
    attributes,
    'priceInr',
  );
  const hasPrice = hasContextPrice || hasInlinePrice;
  const rawPrice = hasContextPrice
    ? context?.priceInr
    : hasInlinePrice
      ? attributes.priceInr
      : undefined;

  if (hasPrice) {
    if (
      typeof rawPrice !== 'number' ||
      !Number.isInteger(rawPrice) ||
      rawPrice < 0 ||
      rawPrice > MAX_INR_INT32
    ) {
      errors.push({
        field: 'priceInr',
        issue: 'invalid_integer_inr',
        message: `priceInr must be an integer whole rupee amount between 0 and ${MAX_INR_INT32}`,
      });
    } else if (listingType === 'GIVEAWAY' && rawPrice !== 0) {
      errors.push({
        field: 'priceInr',
        issue: 'giveaway_must_be_zero',
        message: 'GIVEAWAY listings must have priceInr === 0',
      });
    } else if (
      (listingType === 'SALE' || listingType === 'RENT') &&
      rawPrice <= 0
    ) {
      errors.push({
        field: 'priceInr',
        issue: 'must_be_positive',
        message: `${listingType} listings must have priceInr > 0`,
      });
    }
  }

  // 4. Validate dynamic category fields
  const declaredKeys = new Set<string>();
  for (const field of schema.fields) {
    declaredKeys.add(field.key);

    if (
      field.applicableListingTypes &&
      field.applicableListingTypes.length > 0 &&
      !field.applicableListingTypes.includes(listingType)
    ) {
      continue;
    }

    if (field.visibleWhen && !evaluateVisibleWhen(field.visibleWhen, attributes)) {
      continue;
    }

    const isRequired =
      field.requiredForPublish || field.required === true;
    const rawVal = attributes[field.key];
    const isEmpty =
      rawVal === undefined ||
      rawVal === null ||
      (typeof rawVal === 'string' && rawVal.trim().length === 0) ||
      (Array.isArray(rawVal) && rawVal.length === 0);

    if (isEmpty) {
      if (isRequired) {
        errors.push({
          field: `attributes.${field.key}`,
          issue: 'required',
          message: `Required attribute '${field.key}' is missing`,
        });
      }
      continue;
    }

    const fieldPath = `attributes.${field.key}`;
    const bounds = field.validation;

    switch (field.type) {
      case 'enum': {
        if (typeof rawVal !== 'string') {
          errors.push({
            field: fieldPath,
            issue: 'invalid_type',
            message: `Attribute '${field.key}' must be a string enum option`,
          });
          break;
        }
        const allowed = (field.options ?? []).map((opt) => opt.value);
        if (allowed.length > 0 && !allowed.includes(rawVal)) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_enum',
            message: `Attribute '${field.key}' value '${rawVal}' must be one of [${allowed.join(', ')}]`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }

      case 'multi_enum': {
        if (!Array.isArray(rawVal) || !rawVal.every((v) => typeof v === 'string')) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_type',
            message: `Attribute '${field.key}' must be an array of string enum options`,
          });
          break;
        }
        const allowed = (field.options ?? []).map((opt) => opt.value);
        const invalidItems =
          allowed.length > 0
            ? rawVal.filter((v) => !allowed.includes(v))
            : [];
        if (invalidItems.length > 0) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_enum',
            message: `Attribute '${field.key}' contains unsupported option(s): ${invalidItems.join(', ')}`,
          });
          break;
        }
        if (bounds?.minItems !== undefined && rawVal.length < bounds.minItems) {
          errors.push({
            field: fieldPath,
            issue: 'too_small',
            message: `Attribute '${field.key}' requires at least ${bounds.minItems} item(s)`,
          });
          break;
        }
        if (bounds?.maxItems !== undefined && rawVal.length > bounds.maxItems) {
          errors.push({
            field: fieldPath,
            issue: 'too_big',
            message: `Attribute '${field.key}' allows at most ${bounds.maxItems} item(s)`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }

      case 'integer': {
        if (typeof rawVal !== 'number' || !Number.isInteger(rawVal)) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_type',
            message: `Attribute '${field.key}' must be an integer`,
          });
          break;
        }
        if (bounds?.min !== undefined && rawVal < bounds.min) {
          errors.push({
            field: fieldPath,
            issue: 'too_small',
            message: `Attribute '${field.key}' must be >= ${bounds.min}`,
          });
          break;
        }
        if (bounds?.max !== undefined && rawVal > bounds.max) {
          errors.push({
            field: fieldPath,
            issue: 'too_big',
            message: `Attribute '${field.key}' must be <= ${bounds.max}`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }

      case 'number': {
        if (typeof rawVal !== 'number' || !Number.isFinite(rawVal)) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_type',
            message: `Attribute '${field.key}' must be a finite number`,
          });
          break;
        }
        if (bounds?.min !== undefined && rawVal < bounds.min) {
          errors.push({
            field: fieldPath,
            issue: 'too_small',
            message: `Attribute '${field.key}' must be >= ${bounds.min}`,
          });
          break;
        }
        if (bounds?.max !== undefined && rawVal > bounds.max) {
          errors.push({
            field: fieldPath,
            issue: 'too_big',
            message: `Attribute '${field.key}' must be <= ${bounds.max}`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }

      case 'boolean': {
        if (typeof rawVal !== 'boolean') {
          errors.push({
            field: fieldPath,
            issue: 'invalid_type',
            message: `Attribute '${field.key}' must be a boolean`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }

      case 'text':
      case 'string': {
        if (typeof rawVal !== 'string') {
          errors.push({
            field: fieldPath,
            issue: 'invalid_type',
            message: `Attribute '${field.key}' must be a string`,
          });
          break;
        }
        if (
          bounds?.minLength !== undefined &&
          rawVal.length < bounds.minLength
        ) {
          errors.push({
            field: fieldPath,
            issue: 'too_small',
            message: `Attribute '${field.key}' must be at least ${bounds.minLength} characters`,
          });
          break;
        }
        if (
          bounds?.maxLength !== undefined &&
          rawVal.length > bounds.maxLength
        ) {
          errors.push({
            field: fieldPath,
            issue: 'too_big',
            message: `Attribute '${field.key}' must be at most ${bounds.maxLength} characters`,
          });
          break;
        }
        if (
          bounds?.pattern !== undefined &&
          !new RegExp(bounds.pattern).test(rawVal)
        ) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_format',
            message: `Attribute '${field.key}' does not match pattern '${bounds.pattern}'`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }

      case 'date': {
        if (typeof rawVal !== 'string' || !isValidIsoDateOnly(rawVal)) {
          errors.push({
            field: fieldPath,
            issue: 'invalid_date',
            message: `Attribute '${field.key}' must be a valid YYYY-MM-DD date`,
          });
          break;
        }
        sanitizedAttributes[field.key] = rawVal;
        break;
      }
    }
  }

  // Preserve & sanitize optional unit-pricing metadata ONLY on unit/area-capable categories
  // (`real_estate.*`, `commercial.*`, `pets.food_accessories`). Single discrete products
  // (`gadgets.*`, `motors.*`, `appliances.*`, `furniture.*`, etc.) strictly strip per-unit keys.
  const allowsUnitMetadata =
    listingType !== 'GIVEAWAY' &&
    (UNIT_PRICING_ALLOWED_PREFIXES.some((p) => schema.categoryKey.startsWith(p)) ||
      schema.categoryKey === 'pets.food_accessories');

  if (allowsUnitMetadata) {
    if (!declaredKeys.has('price_per_unit_inr') && attributes.price_per_unit_inr !== undefined && attributes.price_per_unit_inr !== null) {
      const ppu = attributes.price_per_unit_inr;
      if (typeof ppu === 'number' && Number.isFinite(ppu) && ppu > 0 && ppu <= MAX_INR_INT32) {
        sanitizedAttributes.price_per_unit_inr = Math.round(ppu);
      }
    }
    if (!declaredKeys.has('price_unit') && typeof attributes.price_unit === 'string') {
      const normUnit = attributes.price_unit.trim().toLowerCase();
      if (ALLOWED_PRICE_UNITS.has(normUnit)) {
        sanitizedAttributes.price_unit = normUnit;
      }
    }
    if (
      !declaredKeys.has('pricing_basis') &&
      (attributes.pricing_basis === 'PER_UNIT' || attributes.pricing_basis === 'TOTAL')
    ) {
      sanitizedAttributes.pricing_basis = attributes.pricing_basis;
    }
    if (
      !declaredKeys.has('lot_quantity') &&
      (schema.categoryKey.startsWith('commercial.') || schema.categoryKey === 'pets.food_accessories') &&
      attributes.lot_quantity !== undefined &&
      attributes.lot_quantity !== null
    ) {
      const lq = attributes.lot_quantity;
      if (typeof lq === 'number' && Number.isFinite(lq) && lq >= 1 && lq <= 1_000_000) {
        sanitizedAttributes.lot_quantity = Math.round(lq * 100) / 100;
      }
    }
    if (
      !declaredKeys.has('lot_unit') &&
      (schema.categoryKey.startsWith('commercial.') || schema.categoryKey === 'pets.food_accessories') &&
      typeof attributes.lot_unit === 'string'
    ) {
      const lu = attributes.lot_unit.trim().toLowerCase();
      if (ALLOWED_PRICE_UNITS.has(lu)) {
        sanitizedAttributes.lot_unit = lu;
      }
    }
  }

  if (context?.rejectUnknownFields) {
    for (const key of Object.keys(attributes)) {
      if (
        !declaredKeys.has(key) &&
        !FIRST_CLASS_INLINE_KEYS.has(key) &&
        !SERVER_COMPUTED_KEYS.has(key)
      ) {
        errors.push({
          field: `attributes.${key}`,
          issue: 'unknown_field',
          message: `Unknown attribute '${key}' for category '${schema.categoryKey}'`,
        });
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitizedAttributes,
  };
}
