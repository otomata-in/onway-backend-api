import {
  AlertFrequencySchema,
  MAX_SAVED_SEARCHES_FREE,
  MAX_SAVED_SEARCHES_PRO,
  ModeKeySchema,
  SavedSearchDtoSchema,
  type SavedSearchDto,
  apiSuccessSchema,
} from '@sellox/contracts';
import { Prisma, type PrismaClient } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const MAX_SAVED_SEARCH_POLYGON_VERTICES = 200;

export const SavedSearchPolygonSchema = z
  .object({
    type: z.literal('Polygon'),
    coordinates: z
      .array(
        z
          .array(z.tuple([z.number().finite().min(-180).max(180), z.number().finite().min(-90).max(90)]))
          .min(4, 'Polygon ring must have at least 4 positions')
          .max(MAX_SAVED_SEARCH_POLYGON_VERTICES, `Polygon ring must have at most ${MAX_SAVED_SEARCH_POLYGON_VERTICES} vertices`),
      )
      .min(1, 'Polygon must contain at least one linear ring'),
  })
  .superRefine((poly, ctx) => {
    for (let r = 0; r < poly.coordinates.length; r += 1) {
      const ring = poly.coordinates[r]!;
      const first = ring[0]!;
      const last = ring[ring.length - 1]!;
      if (first[0] !== last[0] || first[1] !== last[1]) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['coordinates', r],
          message: 'Polygon linear ring must be closed (first and last coordinate must match)',
        });
      }
    }
  });

export type SavedSearchPolygon = z.infer<typeof SavedSearchPolygonSchema>;

export function validateSavedSearchPolygon(input: unknown): SavedSearchPolygon {
  const parsed = SavedSearchPolygonSchema.safeParse(input);
  if (!parsed.success) {
    throw new ApiHttpError(
      'VALIDATION_ERROR',
      parsed.error.issues[0]?.message ?? 'Invalid GeoJSON Polygon',
    );
  }
  return parsed.data;
}

export const CreatePolygonSavedSearchBodySchema = z.object({
  name: z.string().trim().min(1).max(80),
  modeKey: ModeKeySchema.default('all'),
  categoryKey: z.string().trim().min(1).max(80).optional(),
  queryText: z.string().trim().max(120).optional(),
  filtersJson: z.record(z.string(), z.unknown()).default({}),
  polygon: SavedSearchPolygonSchema,
  alertFrequency: AlertFrequencySchema.default('INSTANT'),
});

export type CreatePolygonSavedSearchBody = z.infer<typeof CreatePolygonSavedSearchBodySchema>;

export async function createPolygonSavedSearch(
  prisma: PrismaClient,
  userId: string,
  body: CreatePolygonSavedSearchBody,
): Promise<SavedSearchDto> {
  const validatedPolygon = validateSavedSearchPolygon(body.polygon);

  const [user, activeCount] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { quotaTier: true },
    }),
    prisma.savedSearch.count({
      where: { userId, deletedAt: null },
    }),
  ]);

  const limit = user?.quotaTier === 'PRO' ? MAX_SAVED_SEARCHES_PRO : MAX_SAVED_SEARCHES_FREE;
  if (activeCount >= limit) {
    throw new ApiHttpError(
      'QUOTA_EXCEEDED',
      `Saved search limit reached (${limit} for ${user?.quotaTier ?? 'FREE'} tier)`,
    );
  }

  let categoryId: string | null = null;
  if (body.categoryKey) {
    const cat = await prisma.category.findUnique({
      where: { key: body.categoryKey },
      select: { id: true },
    });
    categoryId = cat?.id ?? null;
  }

  const polygonJson = JSON.stringify(validatedPolygon);
  const filtersJson: Record<string, unknown> = {
    ...body.filtersJson,
    _polygon: validatedPolygon,
  };

  const rows = await prisma.$queryRaw<
    Array<{
      id: string;
      name: string;
      mode_key: string;
      query_text: string | null;
      filters_json: unknown;
      alert_frequency: 'INSTANT' | 'DAILY' | 'OFF';
      is_paused: boolean;
      last_matched_at: Date | null;
      created_at: Date;
      updated_at: Date;
    }>
  >(Prisma.sql`
    INSERT INTO public.saved_searches (
      user_id, name, mode_key, category_id, query_text, filters_json, polygon, alert_frequency, is_paused
    )
    VALUES (
      ${userId}::uuid,
      ${body.name},
      ${body.modeKey},
      ${categoryId}::uuid,
      ${body.queryText ?? null},
      ${JSON.stringify(filtersJson)}::jsonb,
      ST_MakeValid(ST_SetSRID(ST_GeomFromGeoJSON(${polygonJson}), 4326))::geography,
      ${body.alertFrequency}::"AlertFrequency",
      false
    )
    RETURNING
      id, name, mode_key, query_text, filters_json, alert_frequency, is_paused, last_matched_at, created_at, updated_at
  `);

  const created = rows[0];
  if (!created) {
    throw new ApiHttpError('INTERNAL_ERROR', 'Failed to persist polygon saved search');
  }

  const parsedMode = ModeKeySchema.safeParse(created.mode_key);
  return {
    id: created.id,
    name: created.name,
    modeKey: parsedMode.success ? parsedMode.data : 'all',
    categoryKey: body.categoryKey ?? null,
    queryText: created.query_text,
    filtersJson:
      created.filters_json && typeof created.filters_json === 'object' && !Array.isArray(created.filters_json)
        ? (created.filters_json as Record<string, unknown>)
        : filtersJson,
    center: null,
    radiusKm: null,
    polygon: validatedPolygon,
    alertFrequency: created.alert_frequency,
    isPaused: created.is_paused,
    unreadMatchesCount: 0,
    lastMatchedAt: created.last_matched_at ? created.last_matched_at.toISOString() : null,
    createdAt: created.created_at.toISOString(),
    updatedAt: created.updated_at.toISOString(),
  };
}

const savedSearchPolygonRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'POST',
    url: '/v1/saved-searches/polygon',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['SavedSearches'],
      summary: 'Create a GeoJSON polygon-scoped saved search alert',
      body: CreatePolygonSavedSearchBodySchema,
      response: { 201: apiSuccessSchema(SavedSearchDtoSchema) },
    },
    handler: async (req, reply) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await createPolygonSavedSearch(app.prisma, req.authUser.userId, req.body);
      return reply.code(201).send({ data, meta: { requestId: req.requestId } });
    },
  });
};

export default savedSearchPolygonRoutes;
