import { pathToFileURL } from 'node:url';
import { createLogger, parseEnv } from '@sellox/config';
import type { FastifyInstance } from 'fastify';
import { buildApp, type BuildAppOptions } from './app.js';

export interface StartServerOptions extends BuildAppOptions {
  readonly host?: string;
  readonly port?: number;
  readonly shutdownTimeoutMs?: number;
}

export interface RunningApiServer {
  readonly app: FastifyInstance;
  readonly address: string;
  close(): Promise<void>;
}

export async function startServer(options: StartServerOptions = {}): Promise<RunningApiServer> {
  const config = options.config ?? parseEnv(options.env ?? process.env, 'api');
  const logger =
    options.loggerInstance ??
    createLogger({
      service: 'sellox-api',
      env: config.NODE_ENV,
      level: config.LOG_LEVEL,
    });

  const app = await buildApp({
    realtime: true,
    ...options,
    config,
    loggerInstance: logger,
  });

  const host = options.host ?? '0.0.0.0';
  const port = options.port ?? config.API_PORT;
  const shutdownTimeoutMs = options.shutdownTimeoutMs ?? 15_000;

  let shuttingDown: Promise<void> | null = null;

  const gracefulClose = async (signal?: NodeJS.Signals): Promise<void> => {
    if (shuttingDown) {
      return shuttingDown;
    }

    shuttingDown = (async () => {
      logger.info({ signal: signal ?? 'manual' }, 'Initiating graceful Fastify server shutdown');
      const timer = setTimeout(() => {
        logger.error(
          { timeoutMs: shutdownTimeoutMs },
          'Graceful shutdown timed out; forcing process exit',
        );
        process.exit(1);
      }, shutdownTimeoutMs);
      timer.unref();

      try {
        await app.close();
        logger.info('Sell-Ox API server shut down cleanly');
      } finally {
        clearTimeout(timer);
      }
    })();

    return shuttingDown;
  };

  const onSigInt = (): void => {
    void gracefulClose('SIGINT').then(
      () => process.exit(0),
      () => process.exit(1),
    );
  };

  const onSigTerm = (): void => {
    void gracefulClose('SIGTERM').then(
      () => process.exit(0),
      () => process.exit(1),
    );
  };

  process.once('SIGINT', onSigInt);
  process.once('SIGTERM', onSigTerm);

  app.addHook('onClose', async () => {
    process.off('SIGINT', onSigInt);
    process.off('SIGTERM', onSigTerm);
  });

  const address = await app.listen({ host, port });
  logger.info({ address, port, env: config.NODE_ENV }, 'Sell-Ox API server listening');

  return {
    app,
    address,
    close: () => gracefulClose(),
  };
}

const isDirectEntrypoint =
  typeof process.argv[1] === 'string' && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectEntrypoint) {
  startServer().catch((err: unknown) => {
    const fallbackLogger = createLogger({
      service: 'sellox-api',
      env: process.env.NODE_ENV ?? 'development',
      level: 'error',
    });
    fallbackLogger.fatal({ err }, 'Failed to start Sell-Ox API server');
    process.exit(1);
  });
}
