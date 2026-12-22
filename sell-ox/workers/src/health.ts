import http, { type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

export const WORKER_HEALTH_DEFAULT_TIMEOUT_MS = 2_000 as const;

export interface WorkerHealthCheckStatus {
  readonly ok: boolean;
  readonly latencyMs: number;
  readonly error?: string;
}

export interface CreateWorkerHealthServerOptions {
  readonly serviceName?: string;
  readonly version?: string;
  readonly isDraining?: () => boolean;
  readonly getRegisteredQueues?: () => readonly string[];
  readonly checks?: Readonly<Record<string, () => Promise<void>>>;
  readonly timeoutMs?: number;
}

export interface WorkerHealthServerInstance {
  readonly httpServer: http.Server;
  listen(
    port?: number,
    host?: string,
  ): Promise<{ readonly url: string; readonly port: number; readonly host: string }>;
  close(): Promise<void>;
}

function sendJson(res: ServerResponse, statusCode: number, body: Record<string, unknown>): void {
  const payload = JSON.stringify(body);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(payload)),
  });
  res.end(payload);
}

async function runCheckWithTimeout(
  fn: () => Promise<void>,
  timeoutMs: number,
): Promise<WorkerHealthCheckStatus> {
  const startedAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;

  try {
    await Promise.race([
      fn(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => {
          reject(new Error(`Readiness probe timed out after ${timeoutMs}ms`));
        }, timeoutMs);
        if (typeof timer.unref === 'function') {
          timer.unref();
        }
      }),
    ]);
    return { ok: true, latencyMs: Date.now() - startedAt };
  } catch (err) {
    return {
      ok: false,
      latencyMs: Date.now() - startedAt,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

/**
 * Lightweight `node:http` `/health` + `/healthz` + `/readyz` probe server for
 * `sellox-workers` on Render (`P1-WRK-06`, `13 §5.2`).
 */
export function createWorkerHealthServer(
  options: CreateWorkerHealthServerOptions = {},
): WorkerHealthServerInstance {
  const serviceName = options.serviceName ?? 'sellox-workers';
  const version = options.version ?? '0.1.0';
  const timeoutMs = options.timeoutMs ?? WORKER_HEALTH_DEFAULT_TIMEOUT_MS;
  const isDraining = options.isDraining ?? (() => false);
  const getRegisteredQueues = options.getRegisteredQueues ?? (() => []);
  const checkEntries = Object.entries(options.checks ?? {});

  const handleRequest = async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
    const method = (req.method ?? 'GET').toUpperCase();
    const pathname = (req.url ?? '/').split('?')[0] ?? '/';

    if (method === 'GET' && (pathname === '/health' || pathname === '/healthz')) {
      sendJson(res, 200, {
        status: 'ok',
        service: serviceName,
        version,
        draining: isDraining(),
        queues: [...getRegisteredQueues()],
      });
      return;
    }

    if (method === 'GET' && pathname === '/readyz') {
      const draining = isDraining();
      const checkResults = await Promise.all(
        checkEntries.map(async ([name, fn]) => [name, await runCheckWithTimeout(fn, timeoutMs)] as const),
      );
      const checks: Record<string, WorkerHealthCheckStatus> = Object.fromEntries(checkResults);
      const allChecksOk = checkResults.every(([, status]) => status.ok);

      if (draining || !allChecksOk) {
        sendJson(res, 503, {
          status: draining ? 'draining' : 'unready',
          service: serviceName,
          version,
          draining,
          queues: [...getRegisteredQueues()],
          checks,
        });
        return;
      }

      sendJson(res, 200, {
        status: 'ready',
        service: serviceName,
        version,
        draining: false,
        queues: [...getRegisteredQueues()],
        checks,
      });
      return;
    }

    sendJson(res, 404, {
      error: {
        code: 'NOT_FOUND',
        message: `Route ${method} ${pathname} not found`,
      },
    });
  };

  const httpServer = http.createServer((req, res) => {
    void handleRequest(req, res).catch((err: unknown) => {
      if (!res.headersSent) {
        sendJson(res, 500, {
          error: {
            code: 'INTERNAL_ERROR',
            message: err instanceof Error ? err.message : 'Worker health probe error',
          },
        });
      }
    });
  });

  const listen = async (
    port = 0,
    host = '0.0.0.0',
  ): Promise<{ readonly url: string; readonly port: number; readonly host: string }> => {
    await new Promise<void>((resolve, reject) => {
      const onError = (err: Error): void => {
        httpServer.off('listening', onListening);
        reject(err);
      };
      const onListening = (): void => {
        httpServer.off('error', onError);
        resolve();
      };
      httpServer.once('error', onError);
      httpServer.once('listening', onListening);
      httpServer.listen(port, host);
    });

    const addr = httpServer.address() as AddressInfo;
    const boundHost =
      addr.address === '::' || addr.address === '0.0.0.0' ? '127.0.0.1' : addr.address;
    return {
      url: `http://${boundHost}:${addr.port}`,
      port: addr.port,
      host: addr.address,
    };
  };

  const close = async (): Promise<void> => {
    if (!httpServer.listening) {
      return;
    }
    await new Promise<void>((resolve, reject) => {
      httpServer.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  };

  return {
    httpServer,
    listen,
    close,
  };
}

