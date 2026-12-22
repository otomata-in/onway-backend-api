import {
  CategoriesQuerySchema,
  CategoryKeyParamSchema,
  CategoryNodeDtoSchema,
  LegalDocumentLinkDtoSchema,
  LocalityDtoSchema,
  LocalitySearchQuerySchema,
  MetaFeatureFlagsDtoSchema,
  MetaLegalDtoSchema,
  MetaVersionDtoSchema,
  MetaVersionQuerySchema,
  ModeSummaryDtoSchema,
  ModesQuerySchema,
} from '@sellox/contracts';
import {
  CategorySchemaDtoSchema,
  GeoPointSchema,
  LanguageSchema,
  apiSuccessSchema,
} from '@sellox/contracts/core';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import {
  CONFIG_CACHE_TTL_SEC,
  ConfigService,
  META_VERSION_CACHE_TTL_SEC,
  computeWeakEtag,
  matchesIfNoneMatch,
} from './service.js';

const ExtendedMetaVersionResponseSchema = MetaVersionDtoSchema.extend({
  minSupportedAppVersion: z.string().min(1),
  latestAppVersion: z.string().min(1),
  mapTileUrl: z.string().min(1),
  mapDarkTileUrl: z.string().min(1).nullable(),
  mapTileAttribution: z.string().min(1),
  defaultCenter: GeoPointSchema,
  features: MetaFeatureFlagsDtoSchema.extend({
    mcpWritesEnabled: z.boolean(),
    oauthEnabled: z.boolean(),
    aiDraftEnabled: z.boolean(),
  }),
});

const ExtendedMetaLegalResponseSchema = MetaLegalDtoSchema.extend({
  locale: LanguageSchema,
  prohibitedItems: LegalDocumentLinkDtoSchema,
  localized: z.object({
    privacyPolicyTitle: z.string().min(1),
    privacyPolicySummary: z.string().min(1),
    termsTitle: z.string().min(1),
    termsSummary: z.string().min(1),
    prohibitedItemsTitle: z.string().min(1),
    prohibitedItemsSummary: z.string().min(1),
    grievanceOfficerDesignation: z.string().min(1),
    grievanceOfficerAddress: z.string().min(1),
    jurisdiction: z.string().min(1),
  }),
});

const configRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new ConfigService({
    config: app.config,
    prisma: app.prisma,
    redis: app.redis,
  });

  typed.route({
    method: 'GET',
    url: '/v1/meta/version',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    schema: {
      tags: ['Config'],
      summary: 'Client bootstrap version gates, map tile URLs, feature flags, and limits',
      querystring: MetaVersionQuerySchema,
      response: {
        200: apiSuccessSchema(ExtendedMetaVersionResponseSchema),
        304: z.undefined(),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', `public, max-age=${META_VERSION_CACHE_TTL_SEC}`);
      const data = service.getMetaVersion(req.query);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/meta/legal',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    schema: {
      tags: ['Config'],
      summary:
        'Bilingual DPDP Privacy Policy, Terms of Service, Prohibited Items, and IT Rules 2021 Grievance Officer contact',
      response: {
        200: apiSuccessSchema(ExtendedMetaLegalResponseSchema),
        304: z.undefined(),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', `public, max-age=${CONFIG_CACHE_TTL_SEC}`);
      reply.header('Vary', 'Accept-Language');
      const data = service.getMetaLegal(req.locale);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/modes',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    schema: {
      tags: ['Config'],
      summary: 'List marketplace modes (`en` + `ml`) with weak ETag revalidation',
      querystring: ModesQuerySchema,
      response: {
        200: apiSuccessSchema(z.array(ModeSummaryDtoSchema)),
        304: z.undefined(),
      },
    },
    handler: async (req, reply) => {
      const modes = await service.listModes(req.query, req.locale);
      const etag = computeWeakEtag('modes', { locale: req.locale, modes });

      reply.header('ETag', etag);
      reply.header('Cache-Control', `public, max-age=${CONFIG_CACHE_TTL_SEC}`);
      reply.header('Vary', 'Accept-Language');

      if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
        return reply.code(304).send();
      }

      return {
        data: modes,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/categories',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    schema: {
      tags: ['Config'],
      summary: 'List leaf categories filtered by optional mode with weak ETag revalidation',
      querystring: CategoriesQuerySchema,
      response: {
        200: apiSuccessSchema(z.array(CategoryNodeDtoSchema)),
        304: z.undefined(),
      },
    },
    handler: async (req, reply) => {
      const categories = await service.listCategories(req.query, req.locale);
      const etag = computeWeakEtag('cats', { locale: req.locale, categories });

      reply.header('ETag', etag);
      reply.header('Cache-Control', `public, max-age=${CONFIG_CACHE_TTL_SEC}`);
      reply.header('Vary', 'Accept-Language');

      if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
        return reply.code(304).send();
      }

      return {
        data: categories,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/categories/:key/schema',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    schema: {
      tags: ['Config'],
      summary: 'Fetch dynamic schema dialect for a canonical category key',
      params: CategoryKeyParamSchema,
      response: {
        200: apiSuccessSchema(CategorySchemaDtoSchema),
        304: z.undefined(),
      },
    },
    handler: async (req, reply) => {
      const categorySchema = await service.getCategorySchema(req.params.key);
      const etag = computeWeakEtag('catschema', categorySchema);

      reply.header('ETag', etag);
      reply.header('Cache-Control', `public, max-age=${CONFIG_CACHE_TTL_SEC}`);

      if (matchesIfNoneMatch(req.headers['if-none-match'], etag)) {
        return reply.code(304).send();
      }

      return {
        data: categorySchema,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/localities/search',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    schema: {
      tags: ['Config'],
      summary: 'Gazetteer locality search supporting English, Malayalam, and Manglish aliases',
      querystring: LocalitySearchQuerySchema,
      response: {
        200: apiSuccessSchema(z.array(LocalityDtoSchema)),
        304: z.undefined(),
      },
    },
    handler: async (req, reply) => {
      reply.header('Vary', 'Accept-Language');
      const localities = await service.searchLocalities(req.query, req.locale);
      return {
        data: localities,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default configRoutes;
