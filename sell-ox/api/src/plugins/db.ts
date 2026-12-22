import {
  createPrismaClient,
  getPrismaClient,
  type PrismaClient,
} from '@sellox/db';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient;
  }
}

export interface DbPluginOptions {
  readonly prisma?: PrismaClient;
  readonly databaseUrl?: string;
  readonly slowQueryThresholdMs?: number;
  readonly closeOnShutdown?: boolean;
}

const dbPlugin = fp<DbPluginOptions>(
  async (app: FastifyInstance, opts: DbPluginOptions): Promise<void> => {
    if (opts.prisma) {
      app.decorate('prisma', opts.prisma);
      if (opts.closeOnShutdown === true) {
        app.addHook('onClose', async () => {
          await opts.prisma?.$disconnect();
        });
      }
      return;
    }

    let initializedClient: PrismaClient | null = null;
    let ownsDedicatedClient = false;

    const resolveClient = (): PrismaClient => {
      if (initializedClient) {
        return initializedClient;
      }
      if (opts.databaseUrl !== undefined) {
        initializedClient = createPrismaClient({
          datasourceUrl: opts.databaseUrl,
          ...(opts.slowQueryThresholdMs !== undefined
            ? { slowQueryThresholdMs: opts.slowQueryThresholdMs }
            : {}),
        });
        ownsDedicatedClient = true;
      } else {
        initializedClient = getPrismaClient(
          opts.slowQueryThresholdMs !== undefined
            ? { slowQueryThresholdMs: opts.slowQueryThresholdMs }
            : undefined,
        );
        ownsDedicatedClient = false;
      }
      return initializedClient;
    };

    const lazyClient = new Proxy({} as PrismaClient, {
      get(_target, prop) {
        const client = resolveClient();
        const value = Reflect.get(client as unknown as object, prop, client);
        return typeof value === 'function' ? value.bind(client) : value;
      },
      has(_target, prop) {
        const client = resolveClient();
        return prop in (client as unknown as object);
      },
    });

    app.decorate('prisma', lazyClient);

    app.addHook('onClose', async () => {
      if (
        initializedClient !== null &&
        (opts.closeOnShutdown === true ||
          (opts.closeOnShutdown !== false && ownsDedicatedClient))
      ) {
        await initializedClient.$disconnect();
      }
    });
  },
  {
    name: 'sellox-db',
  },
);

export default dbPlugin;
