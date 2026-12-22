import {
  CategoryKeyParamSchema,
  type CategorySchemaDto,
  CategorySchemaDtoSchema,
  type ListingType,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { Prisma } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { REDIS_KEYS } from '../config/service.js';

export const UpdateAdminCategorySchemaBodySchema = z.record(z.string(), z.unknown());

export interface AdminSchemasRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Phase 3 Admin Dynamic Category Schema Editor (`P3-API-03`, `09 §12.4`, `09 §12.7`):
 * - `PATCH /v1/admin/categories/:key/schema` (`ADMIN` only; validates `CategorySchemaDtoSchema`, increments `schemaVersion`, and busts Redis mode/category/schema caches)
 */
const adminSchemasRoutes: FastifyPluginAsync<AdminSchemasRoutesOptions> = async (
  app: FastifyInstance,
  opts: AdminSchemasRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const requireAdmin = app.requireRole('ADMIN');
  const getNow = opts.now ?? (() => new Date());

  typed.route({
    method: 'PATCH',
    url: '/v1/admin/categories/:key/schema',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [requireAdmin],
    schema: {
      tags: ['Admin'],
      summary: 'Validate and publish an updated CategorySchemaDto, increment schemaVersion, and bust Redis caches (ADMIN only)',
      params: CategoryKeyParamSchema,
      body: UpdateAdminCategorySchemaBodySchema,
      response: {
        200: apiSuccessSchema(CategorySchemaDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');

      const categoryKey = req.params.key;
      const existing = await app.prisma.category.findUnique({
        where: { key: categoryKey },
      });

      if (!existing) {
        throw new ApiHttpError(
          'NOT_FOUND',
          `Category '${categoryKey}' was not found`,
        );
      }

      const rawBody = req.body;
      const incomingObj =
        typeof rawBody['schema'] === 'object' &&
        rawBody['schema'] !== null &&
        !Array.isArray(rawBody['schema'])
          ? (rawBody['schema'] as Record<string, unknown>)
          : rawBody;

      // Reject cross-category key mismatch if caller explicitly supplied a different categoryKey or modeKey
      if (
        typeof incomingObj['categoryKey'] === 'string' &&
        incomingObj['categoryKey'] !== existing.key
      ) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `Payload categoryKey '${incomingObj['categoryKey']}' does not match route key '${existing.key}'`,
          {
            details: [
              {
                field: 'categoryKey',
                issue: 'category_key_mismatch',
                message: 'Payload categoryKey must match route parameter :key',
              },
            ],
          },
        );
      }

      if (
        typeof incomingObj['modeKey'] === 'string' &&
        incomingObj['modeKey'] !== existing.modeKey
      ) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          `Payload modeKey '${incomingObj['modeKey']}' does not match category mode '${existing.modeKey}'`,
          {
            details: [
              {
                field: 'modeKey',
                issue: 'mode_key_mismatch',
                message: 'Payload modeKey must match existing category modeKey',
              },
            ],
          },
        );
      }

      const existingSchemaObj =
        typeof existing.schemaJson === 'object' &&
        existing.schemaJson !== null &&
        !Array.isArray(existing.schemaJson)
          ? (existing.schemaJson as Record<string, unknown>)
          : {};

      const fallbackAllowedTypes: ListingType[] = [];
      if (existing.allowsSale) fallbackAllowedTypes.push('SALE');
      if (existing.allowsRent) fallbackAllowedTypes.push('RENT');
      if (existing.allowsGiveaway) fallbackAllowedTypes.push('GIVEAWAY');
      if (fallbackAllowedTypes.length === 0) fallbackAllowedTypes.push('SALE');

      const isRealEstate =
        existing.modeKey === 'real_estate' ||
        existing.key.startsWith('real_estate.');

      const nextSchemaVersion = existing.schemaVersion + 1;

      const candidate = {
        name: {
          en: existing.nameEn,
          ml: existing.nameMl,
        },
        allowedListingTypes: fallbackAllowedTypes,
        requiresCondition: !isRealEstate,
        supportsBoundary: isRealEstate,
        fields: [],
        facets: [],
        cardSlots: [],
        detailSections: [],
        sellSteps: [],
        ...existingSchemaObj,
        ...incomingObj,
        categoryKey: existing.key,
        modeKey: existing.modeKey,
        schemaVersion: nextSchemaVersion,
      };

      const parsed = CategorySchemaDtoSchema.safeParse(candidate);
      if (!parsed.success) {
        throw new ApiHttpError(
          'VALIDATION_ERROR',
          'Updated category schema failed CategorySchemaDtoSchema validation',
          {
            details: parsed.error.issues.map((iss) => ({
              field: iss.path.join('.') || 'schema',
              issue: iss.code,
              message: iss.message,
            })),
          },
        );
      }

      const validatedSchema: CategorySchemaDto = parsed.data;
      const now = getNow();
      const allowedSet = new Set<ListingType>(validatedSchema.allowedListingTypes);

      await app.prisma.category.update({
        where: { id: existing.id },
        data: {
          nameEn: validatedSchema.name.en,
          nameMl: validatedSchema.name.ml,
          allowsSale: allowedSet.has('SALE'),
          allowsRent: allowedSet.has('RENT'),
          allowsGiveaway: allowedSet.has('GIVEAWAY'),
          schemaVersion: nextSchemaVersion,
          schemaJson: validatedSchema as unknown as Prisma.InputJsonValue,
          updatedAt: now,
          version: { increment: 1 },
        },
      });

      // Immediately bust Redis mode, category tree, and category schema caches
      await app.redis.del(
        REDIS_KEYS.MODES_V1,
        REDIS_KEYS.CATEGORIES_V1,
        REDIS_KEYS.categorySchemaV1(existing.key),
      );

      return {
        data: validatedSchema,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default adminSchemasRoutes;
