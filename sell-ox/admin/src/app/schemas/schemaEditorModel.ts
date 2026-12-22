import {
  CategorySchemaDtoSchema,
  MIN_PET_AGE_WEEKS,
  PHASE3_CATEGORY_SCHEMA_LIST,
  PHASE3_MODE_DEFINITIONS,
  PHASE3_MODE_KEYS,
  type CategorySchemaDto,
  type Phase3ModeKey,
} from '@sellox/contracts';
import type { AdminApiClient } from '../../lib/apiClient';
import { assertAdminOnly, type AdminActorIdentity } from '../../lib/authGuard';

// ============================================================================
// Live Category Schema & Phase 3 Mode Rollout Editor (`P3-ADM-04`, `09 §12.4 #4`)
//
// GOVERNANCE INVARIANTS:
// 1. Only `UserRole.ADMIN` can mutate category schemas (`PATCH /v1/admin/categories/:key/schema`).
// 2. Every mutation validates against `CategorySchemaDtoSchema` AND enforces
//    Phase 3 mode safety rules (`pets` `non_wildlife_declaration` + `age_weeks >= 8`,
//    `free` locked to `GIVEAWAY` only).
// 3. `schemaVersion` is deterministically incremented (`previous.schemaVersion + 1`)
//    so mobile & MCP caches (`cfg:cat:*`) bust cleanly with zero app redeploy.
// ============================================================================

export interface SchemaVersionBumpResult {
  readonly previousVersion: number;
  readonly nextVersion: number;
  readonly validatedSchema: CategorySchemaDto;
}

export interface LiveSchemaPropagationResult {
  readonly categoryKey: string;
  readonly previousVersion: number;
  readonly publishedVersion: number;
  readonly propagatedToPublicEndpoint: boolean;
  readonly schema: CategorySchemaDto;
}

export function isPhase3ModeKey(modeKey: string): modeKey is Phase3ModeKey {
  return (PHASE3_MODE_KEYS as readonly string[]).includes(modeKey);
}

function assertPhase3ModeSafetyInvariants(schema: CategorySchemaDto): void {
  if (schema.modeKey === 'free' || schema.categoryKey.startsWith('free.')) {
    const nonGiveaway = schema.allowedListingTypes.filter(
      (lt) => lt !== 'GIVEAWAY',
    );
    if (nonGiveaway.length > 0) {
      throw new Error(
        `Phase 3 'free' mode schemas must lock allowedListingTypes strictly to ['GIVEAWAY'] (found: ${schema.allowedListingTypes.join(', ')})`,
      );
    }
  }

  if (schema.modeKey === 'pets' || schema.categoryKey.startsWith('pets.')) {
    const wildlifeField = schema.fields.find(
      (f) => f.key === 'non_wildlife_declaration',
    );
    if (
      !wildlifeField ||
      wildlifeField.type !== 'boolean' ||
      !wildlifeField.requiredForPublish
    ) {
      throw new Error(
        "Phase 3 'pets' mode schemas must include requiredForPublish boolean field 'non_wildlife_declaration'",
      );
    }

    const ageField = schema.fields.find((f) => f.key === 'age_weeks');
    if (
      ageField &&
      (ageField.validation?.min === undefined ||
        ageField.validation.min < MIN_PET_AGE_WEEKS)
    ) {
      throw new Error(
        `Phase 3 'pets' field 'age_weeks' must enforce validation.min >= ${MIN_PET_AGE_WEEKS}`,
      );
    }
  }
}

/**
 * Parses and Zod-validates an edited `CategorySchemaDto` (JSON string or object),
 * verifies `ADMIN` RBAC + immutable `categoryKey`/`modeKey` identity, enforces
 * Phase 3 mode safety rules, and increments `schemaVersion` by `+1`.
 */
export function prepareCategorySchemaEdit(params: {
  readonly actor: AdminActorIdentity | null | undefined;
  readonly currentSchema: CategorySchemaDto;
  readonly draftInput: string | Record<string, unknown>;
}): SchemaVersionBumpResult {
  assertAdminOnly(params.actor);

  let rawDraft: unknown = params.draftInput;
  if (typeof params.draftInput === 'string') {
    try {
      rawDraft = JSON.parse(params.draftInput);
    } catch {
      throw new Error('Schema draft is not valid JSON');
    }
  }

  if (!rawDraft || typeof rawDraft !== 'object' || Array.isArray(rawDraft)) {
    throw new Error('Schema draft must be a JSON object');
  }

  const nextVersion = params.currentSchema.schemaVersion + 1;
  const candidate = {
    ...(rawDraft as Record<string, unknown>),
    schemaVersion: nextVersion,
  };

  const parsed = CategorySchemaDtoSchema.safeParse(candidate);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
      .join('; ');
    throw new Error(`CategorySchemaDto validation failed: ${details}`);
  }

  if (parsed.data.categoryKey !== params.currentSchema.categoryKey) {
    throw new Error(
      `Cannot mutate immutable categoryKey ('${params.currentSchema.categoryKey}' -> '${parsed.data.categoryKey}')`,
    );
  }

  if (parsed.data.modeKey !== params.currentSchema.modeKey) {
    throw new Error(
      `Cannot mutate immutable modeKey ('${params.currentSchema.modeKey}' -> '${parsed.data.modeKey}')`,
    );
  }

  assertPhase3ModeSafetyInvariants(parsed.data);

  return {
    previousVersion: params.currentSchema.schemaVersion,
    nextVersion,
    validatedSchema: parsed.data,
  };
}

/**
 * Publishes an `ADMIN`-validated category schema bump via
 * `PATCH /v1/admin/categories/:key/schema` and confirms live propagation on
 * `GET /v1/categories/:key/schema` (consumed by Flutter + MCP tools).
 */
export async function publishCategorySchemaWithPropagationCheck(params: {
  readonly client: AdminApiClient;
  readonly actor: AdminActorIdentity | null | undefined;
  readonly currentSchema: CategorySchemaDto;
  readonly draftInput: string | Record<string, unknown>;
  readonly idempotencyKey?: string;
}): Promise<LiveSchemaPropagationResult> {
  const prepared = prepareCategorySchemaEdit({
    actor: params.actor,
    currentSchema: params.currentSchema,
    draftInput: params.draftInput,
  });

  const updated = await params.client.updateCategorySchema(
    params.currentSchema.categoryKey,
    prepared.validatedSchema,
    params.idempotencyKey,
  );

  const publicReadback = await params.client.getCategorySchema(
    params.currentSchema.categoryKey,
  );

  return {
    categoryKey: updated.categoryKey,
    previousVersion: prepared.previousVersion,
    publishedVersion: updated.schemaVersion,
    propagatedToPublicEndpoint:
      publicReadback.schemaVersion === prepared.nextVersion &&
      updated.schemaVersion === prepared.nextVersion,
    schema: publicReadback,
  };
}

export function getPhase3SchemasGroupedByMode(): ReadonlyArray<{
  readonly modeKey: Phase3ModeKey;
  readonly modeNameEn: string;
  readonly modeNameMl: string;
  readonly enabled: boolean;
  readonly schemas: readonly CategorySchemaDto[];
}> {
  return PHASE3_MODE_KEYS.map((modeKey) => {
    const modeDef = PHASE3_MODE_DEFINITIONS.find((m) => m.key === modeKey);
    const schemas = PHASE3_CATEGORY_SCHEMA_LIST.filter(
      (s) => s.modeKey === modeKey,
    );
    return {
      modeKey,
      modeNameEn: modeDef?.names.en ?? modeKey,
      modeNameMl: modeDef?.names.ml ?? modeKey,
      enabled: modeDef?.enabled ?? true,
      schemas,
    };
  });
}
