import fastifySwagger from '@fastify/swagger';
import { BRAND_CONSTANTS, LOCAL_DEV_PORTS } from '@sellox/config';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import { jsonSchemaTransform } from 'fastify-type-provider-zod';

export interface OpenApiPluginOptions {
  readonly title?: string;
  readonly description?: string;
  readonly version?: string;
  readonly serverUrl?: string;
  readonly exposeSpecRoute?: boolean;
}

const safeZodSwaggerTransform: typeof jsonSchemaTransform = (transformObject) => {
  try {
    return jsonSchemaTransform(transformObject);
  } catch {
    return {
      schema: transformObject.schema,
      url: transformObject.url,
    };
  }
};

export function getOpenApiDocument(app: FastifyInstance): Record<string, unknown> {
  return app.swagger() as unknown as Record<string, unknown>;
}

const openapiPlugin = fp<OpenApiPluginOptions>(
  async (app: FastifyInstance, opts: OpenApiPluginOptions): Promise<void> => {
    const serverUrl = opts.serverUrl ?? `http://localhost:${LOCAL_DEV_PORTS.API}`;

    await app.register(fastifySwagger, {
      openapi: {
        openapi: '3.1.0',
        info: {
          title: opts.title ?? `${BRAND_CONSTANTS.DISPLAY_NAME} Core API`,
          description:
            opts.description ??
            'Map-first, AI-native, bilingual (en/ml) hyperlocal classifieds REST API',
          version: opts.version ?? '0.1.0',
        },
        servers: [
          {
            url: serverUrl,
            description: 'Sell-Ox API Server',
          },
        ],
        components: {
          securitySchemes: {
            bearerAuth: {
              type: 'http',
              scheme: 'bearer',
              bearerFormat: 'JWT',
            },
            internalServiceToken: {
              type: 'apiKey',
              in: 'header',
              name: 'X-Internal-Service-Token',
            },
          },
        },
      },
      transform: safeZodSwaggerTransform,
    });

    if (opts.exposeSpecRoute === true) {
      app.get(
        '/v1/openapi.json',
        {
          schema: {
            hide: true,
          },
          config: {
            rateLimit: false,
          },
        },
        async () => getOpenApiDocument(app),
      );
    }
  },
  {
    name: 'sellox-openapi',
  },
);

export default openapiPlugin;
