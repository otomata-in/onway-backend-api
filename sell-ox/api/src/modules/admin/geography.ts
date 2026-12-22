import {
  GeoPointSchema,
  GeoPolygonSchema,
  LocalizedTextSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import { Prisma } from '@sellox/db';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { REDIS_KEYS } from '../config/service.js';

export const LOCALITY_CACHE_REDIS_KEY = 'cfg:localities:v1';

const LocalityIdParamSchema = z.object({
  id: z.string().uuid(),
});

export const UpdateAdminLocalityBodySchema = z
  .object({
    isServiceActive: z.boolean().optional(),
    enabledForSelling: z.boolean().optional(),
    boundary: GeoPolygonSchema.nullable().optional(),
    center: GeoPointSchema.optional(),
    aliases: z.array(z.string().trim().min(1).max(120)).max(50).optional(),
    defaultRadiusKm: z.number().finite().positive().max(100).optional(),
    defaultRadiusM: z.number().int().min(100).max(100_000).optional(),
    launchPhase: z.number().int().min(1).max(10).optional(),
    names: LocalizedTextSchema.optional(),
  })
  .superRefine((body, ctx) => {
    const hasField =
      body.isServiceActive !== undefined ||
      body.enabledForSelling !== undefined ||
      body.boundary !== undefined ||
      body.center !== undefined ||
      body.aliases !== undefined ||
      body.defaultRadiusKm !== undefined ||
      body.defaultRadiusM !== undefined ||
      body.launchPhase !== undefined ||
      body.names !== undefined;

    if (!hasField) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['isServiceActive'],
        message: 'Provide at least one locality property to update',
      });
    }
  });

export type UpdateAdminLocalityBody = z.infer<typeof UpdateAdminLocalityBodySchema>;

export const AdminLocalityDtoSchema = z.object({
  id: z.string().uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  names: LocalizedTextSchema,
  district: z.string().min(1),
  state: z.string().min(1),
  center: GeoPointSchema,
  defaultRadiusKm: z.number().positive(),
  isServiceActive: z.boolean(),
  aliases: z.array(z.string()),
  hasBoundary: z.boolean(),
  launchPhase: z.number().int().positive(),
  updatedAt: z.string().datetime(),
});

export type AdminLocalityDto = z.infer<typeof AdminLocalityDtoSchema>;

export interface AdminGeographyRoutesOptions {
  readonly now?: () => Date;
}

/**
 * Phase 3 Admin Geography & Service Boundary Editor (`P3-API-03`, `09 §12.4`, `09 §12.7`):
 * - `PATCH /v1/admin/localities/:id` (`ADMIN` only; updates `isServiceActive` / PostGIS boundary polygon + Redis cache bust)
 */
const adminGeographyRoutes: FastifyPluginAsync<AdminGeographyRoutesOptions> = async (
  app: FastifyInstance,
  opts: AdminGeographyRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const requireAdmin = app.requireRole('ADMIN');
  const getNow = opts.now ?? (() => new Date());

  typed.route({
    method: 'PATCH',
    url: '/v1/admin/localities/:id',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [requireAdmin],
    schema: {
      tags: ['Admin'],
      summary: 'Update locality service activation, PostGIS boundary polygon, aliases, or default radius (ADMIN only)',
      params: LocalityIdParamSchema,
      body: UpdateAdminLocalityBodySchema,
      response: {
        200: apiSuccessSchema(AdminLocalityDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');

      const localityId = req.params.id;
      const existing = await app.prisma.locality.findUnique({
        where: { id: localityId },
        select: {
          id: true,
          slug: true,
          nameEn: true,
          nameMl: true,
          district: true,
          state: true,
          lat: true,
          lng: true,
          defaultRadiusM: true,
          isServiceActive: true,
          aliases: true,
          launchPhase: true,
        },
      });

      if (!existing) {
        throw new ApiHttpError('NOT_FOUND', `Locality "${localityId}" not found`);
      }

      const now = getNow();
      const nextIsServiceActive =
        req.body.isServiceActive ??
        req.body.enabledForSelling ??
        existing.isServiceActive;

      const nextRadiusM =
        req.body.defaultRadiusM ??
        (req.body.defaultRadiusKm !== undefined
          ? Math.round(req.body.defaultRadiusKm * 1000)
          : existing.defaultRadiusM);

      const nextLat = req.body.center?.lat ?? existing.lat;
      const nextLng = req.body.center?.lng ?? existing.lng;
      const nextAliases = req.body.aliases ?? existing.aliases;
      const nextLaunchPhase = req.body.launchPhase ?? existing.launchPhase;
      const nextNameEn = req.body.names?.en ?? existing.nameEn;
      const nextNameMl = req.body.names?.ml ?? existing.nameMl;

      await app.prisma.$transaction(async (tx) => {
        await tx.locality.update({
          where: { id: localityId },
          data: {
            nameEn: nextNameEn,
            nameMl: nextNameMl,
            lat: nextLat,
            lng: nextLng,
            defaultRadiusM: nextRadiusM,
            isServiceActive: nextIsServiceActive,
            aliases: nextAliases,
            launchPhase: nextLaunchPhase,
            updatedAt: now,
          },
        });

        if (req.body.center !== undefined) {
          await tx.$executeRaw(Prisma.sql`
            UPDATE public.localities
            SET centroid = ST_SetSRID(ST_MakePoint(${nextLng}::double precision, ${nextLat}::double precision), 4326)::geography
            WHERE id = ${localityId}::uuid
          `);
        }

        if (req.body.boundary !== undefined) {
          if (req.body.boundary === null) {
            await tx.$executeRaw(Prisma.sql`
              UPDATE public.localities
              SET polygon = NULL
              WHERE id = ${localityId}::uuid
            `);
          } else {
            const geoJsonText = JSON.stringify(req.body.boundary);
            await tx.$executeRaw(Prisma.sql`
              UPDATE public.localities
              SET polygon = ST_GeogFromGeoJSON(${geoJsonText})
              WHERE id = ${localityId}::uuid
            `);
          }
        }
      });

      const boundaryRows = await app.prisma.$queryRaw<
        Array<{ has_boundary: boolean }>
      >(Prisma.sql`
        SELECT (polygon IS NOT NULL) AS has_boundary
        FROM public.localities
        WHERE id = ${localityId}::uuid
        LIMIT 1
      `);
      const hasBoundary = Boolean(boundaryRows[0]?.has_boundary);

      // Bust Redis locality / config caches immediately
      await app.redis.del(LOCALITY_CACHE_REDIS_KEY, REDIS_KEYS.MODES_V1);

      return {
        data: AdminLocalityDtoSchema.parse({
          id: existing.id,
          slug: existing.slug,
          name: nextNameEn,
          names: {
            en: nextNameEn,
            ml: nextNameMl,
          },
          district: existing.district,
          state: existing.state,
          center: {
            lat: nextLat,
            lng: nextLng,
          },
          defaultRadiusKm: Math.max(0.1, Number((nextRadiusM / 1000).toFixed(3))),
          isServiceActive: nextIsServiceActive,
          aliases: nextAliases,
          hasBoundary,
          launchPhase: nextLaunchPhase,
          updatedAt: now.toISOString(),
        }),
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default adminGeographyRoutes;

