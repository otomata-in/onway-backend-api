/**
 * Local stdin/stdout JSON-RPC 2.0 bridge to Sell-Ox Streamable HTTP `/mcp` (`05 §2.3`).
 *
 * Strictly enforces 100% `stdout` JSON-RPC purity: all diagnostics, warnings, and
 * transport errors are written exclusively to `stderr`.
 */

import readline from 'node:readline';

export const DEFAULT_MCP_URL = 'https://mcp.onwaymarket.in/mcp' as const;
export const DEFAULT_MCP_LANG = 'en' as const;
export const DEFAULT_TIMEOUT_MS = 30_000 as const;
export const CLIENT_USER_AGENT = 'sellox-mcp-stdio/0.1.0' as const;

export type SupportedLang = 'en' | 'ml';

export interface BridgeConfig {
  readonly url: string;
  readonly pat?: string;
  readonly lang: SupportedLang;
  readonly timeoutMs: number;
  readonly userAgent?: string;
  readonly fetchFn?: typeof fetch;
  readonly stdin?: NodeJS.ReadableStream;
  readonly stdout?: NodeJS.WritableStream;
  readonly stderr?: NodeJS.WritableStream;
}

interface JsonRpcRequestLike {
  readonly jsonrpc?: unknown;
  readonly id?: string | number | null;
  readonly method?: unknown;
  readonly params?: unknown;
}

interface JsonRpcErrorObject {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly error: {
    readonly code: number;
    readonly message: string;
    readonly data?: Record<string, unknown>;
  };
}

function writeLine(stream: NodeJS.WritableStream, line: string): void {
  stream.write(`${line}\n`);
}

function writeStderr(stream: NodeJS.WritableStream, message: string): void {
  writeLine(stream, `[sellox-mcp-stdio] ${message}`);
}

/**
 * Parses CLI args (`--url`, `--lang`, `--timeout-ms`) and env vars
 * (`SELLOX_MCP_URL`, `SELLOX_PAT`, `SELLOX_LANG`, `SELLOX_TIMEOUT_MS`).
 */
export function parseBridgeConfig(
  argv: readonly string[] = [],
  env: NodeJS.ProcessEnv = process.env,
  stderr: NodeJS.WritableStream = process.stderr,
): BridgeConfig {
  let rawUrl = env.SELLOX_MCP_URL?.trim() || DEFAULT_MCP_URL;
  const pat = env.SELLOX_PAT?.trim() || undefined;
  let rawLang = env.SELLOX_LANG?.trim().toLowerCase() || DEFAULT_MCP_LANG;
  let rawTimeout = env.SELLOX_TIMEOUT_MS?.trim();

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && argv[i + 1]) {
      rawUrl = argv[i + 1] ?? rawUrl;
      i += 1;
    } else if (arg?.startsWith('--url=')) {
      rawUrl = arg.slice('--url='.length);
    } else if (arg === '--lang' && argv[i + 1]) {
      rawLang = (argv[i + 1] ?? rawLang).toLowerCase();
      i += 1;
    } else if (arg?.startsWith('--lang=')) {
      rawLang = arg.slice('--lang='.length).toLowerCase();
    } else if (arg === '--timeout-ms' && argv[i + 1]) {
      rawTimeout = argv[i + 1];
      i += 1;
    } else if (arg?.startsWith('--timeout-ms=')) {
      rawTimeout = arg.slice('--timeout-ms='.length);
    }
  }

  let validatedUrl: string = DEFAULT_MCP_URL;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      validatedUrl = parsed.toString();
    } else {
      writeStderr(stderr, `Unsupported URL protocol "${parsed.protocol}"; falling back to ${DEFAULT_MCP_URL}`);
    }
  } catch {
    writeStderr(stderr, `Invalid SELLOX_MCP_URL "${rawUrl}"; falling back to ${DEFAULT_MCP_URL}`);
  }

  const lang: SupportedLang = rawLang === 'ml' ? 'ml' : 'en';
  if (rawLang !== 'en' && rawLang !== 'ml') {
    writeStderr(stderr, `Unsupported SELLOX_LANG "${rawLang}"; defaulting to "en"`);
  }

  let timeoutMs: number = DEFAULT_TIMEOUT_MS;
  if (rawTimeout !== undefined && rawTimeout.length > 0) {
    const parsedTimeout = Number.parseInt(rawTimeout, 10);
    if (Number.isFinite(parsedTimeout) && parsedTimeout > 0) {
      timeoutMs = parsedTimeout;
    } else {
      writeStderr(stderr, `Invalid SELLOX_TIMEOUT_MS "${rawTimeout}"; defaulting to ${DEFAULT_TIMEOUT_MS}ms`);
    }
  }

  return {
    url: validatedUrl,
    ...(pat !== undefined ? { pat } : {}),
    lang,
    timeoutMs,
    stderr,
  };
}

function extractRequestId(payload: unknown): { hasId: boolean; id: string | number | null } {
  if (typeof payload !== 'object' || payload === null || Array.isArray(payload)) {
    return { hasId: false, id: null };
  }
  const candidate = payload as JsonRpcRequestLike;
  if (!Object.prototype.hasOwnProperty.call(candidate, 'id')) {
    return { hasId: false, id: null };
  }
  const id = candidate.id;
  if (typeof id === 'string' || typeof id === 'number' || id === null) {
    return { hasId: true, id };
  }
  return { hasId: false, id: null };
}

function extractServerErrorMessage(bodyText: string): string | undefined {
  const trimmed = bodyText.trim();
  if (!trimmed) {
    return undefined;
  }
  try {
    const parsed = JSON.parse(trimmed) as { error?: { message?: unknown; code?: unknown } };
    if (typeof parsed.error?.message === 'string' && parsed.error.message.length > 0) {
      return parsed.error.message;
    }
  } catch {
    // Fall back to plain snippet below.
  }
  return trimmed.slice(0, 240);
}

/**
 * Translates upstream HTTP error statuses (`401`, `429`, `503`, etc.) into valid
 * JSON-RPC 2.0 error responses with `Retry-After` guidance.
 */
export function translateHttpErrorToJsonRpc(
  id: string | number | null,
  status: number,
  bodyText: string,
  retryAfterHeader?: string | null,
): JsonRpcErrorObject {
  const detail = extractServerErrorMessage(bodyText);
  const retryAfter = retryAfterHeader?.trim() || undefined;

  if (status === 401) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32001,
        message:
          detail ??
          'Authentication failed (HTTP 401): SELLOX_PAT is missing, invalid, or revoked.',
        data: { httpStatus: 401, code: 'UNAUTHORIZED' },
      },
    };
  }

  if (status === 429) {
    const retryHint = retryAfter ? ` Retry after ${retryAfter}s.` : '';
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32029,
        message: `${detail ?? 'Rate limit or quota exceeded (HTTP 429).'}${retryHint}`,
        data: {
          httpStatus: 429,
          code: 'RATE_LIMITED',
          ...(retryAfter ? { retryAfter } : {}),
        },
      },
    };
  }

  if (status === 503) {
    const retryHint = retryAfter ? ` Retry after ${retryAfter}s.` : '';
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32053,
        message: `${detail ?? 'Sell-Ox MCP server temporarily unavailable (HTTP 503).'}${retryHint}`,
        data: {
          httpStatus: 503,
          code: 'UPSTREAM_UNAVAILABLE',
          ...(retryAfter ? { retryAfter } : {}),
        },
      },
    };
  }

  return {
    jsonrpc: '2.0',
    id,
    error: {
      code: -32000,
      message: detail ?? `Upstream MCP HTTP error ${status}`,
      data: { httpStatus: status },
    },
  };
}

/**
 * Parses an SSE (`text/event-stream`) payload into individual JSON-RPC `data:` strings,
 * ignoring keepalive comments (`: ping`) and non-data fields.
 */
export function parseSseEvents(rawBody: string): string[] {
  const events: string[] = [];
  let dataLines: string[] = [];

  for (const rawLine of rawBody.split(/\r?\n/)) {
    if (rawLine === '') {
      if (dataLines.length > 0) {
        events.push(dataLines.join('\n'));
        dataLines = [];
      }
      continue;
    }
    if (rawLine.startsWith(':')) {
      continue;
    }
    if (rawLine.startsWith('data:')) {
      dataLines.push(rawLine.slice(5).trimStart());
    }
  }

  if (dataLines.length > 0) {
    events.push(dataLines.join('\n'));
  }

  return events;
}

export class McpStdioBridge {
  private readonly url: string;
  private readonly pat?: string;
  private readonly lang: SupportedLang;
  private readonly timeoutMs: number;
  private readonly userAgent: string;
  private readonly fetchFn: typeof fetch;
  private readonly stdin: NodeJS.ReadableStream;
  private readonly stdout: NodeJS.WritableStream;
  private readonly stderr: NodeJS.WritableStream;

  private sessionId: string | undefined;
  private rl: readline.Interface | null = null;
  private stopped = false;
  private inFlight = new Set<Promise<void>>();

  constructor(config: BridgeConfig) {
    this.url = config.url;
    this.pat = config.pat;
    this.lang = config.lang;
    this.timeoutMs = config.timeoutMs;
    this.userAgent = config.userAgent ?? CLIENT_USER_AGENT;
    this.fetchFn = config.fetchFn ?? fetch;
    this.stdin = config.stdin ?? process.stdin;
    this.stdout = config.stdout ?? process.stdout;
    this.stderr = config.stderr ?? process.stderr;
  }

  get currentSessionId(): string | undefined {
    return this.sessionId;
  }

  start(): void {
    if (this.rl !== null) {
      return;
    }
    this.stopped = false;

    if (!this.pat) {
      writeStderr(
        this.stderr,
        'SELLOX_PAT is not set; running in Tier 0 Anonymous mode (30 calls/hr/IP).',
      );
    }

    this.rl = readline.createInterface({
      input: this.stdin,
      crlfDelay: Number.POSITIVE_INFINITY,
    });

    this.rl.on('line', (line) => {
      const trimmed = line.trim();
      if (!trimmed) {
        return;
      }
      const task = this.handleLine(trimmed).finally(() => {
        this.inFlight.delete(task);
      });
      this.inFlight.add(task);
    });

    this.rl.on('close', () => {
      this.stopped = true;
    });
  }

  async stop(): Promise<void> {
    this.stopped = true;
    if (this.rl !== null) {
      this.rl.close();
      this.rl = null;
    }
    if (this.inFlight.size > 0) {
      await Promise.allSettled([...this.inFlight]);
    }
  }

  async handleLine(rawLine: string): Promise<void> {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawLine);
    } catch {
      writeStderr(this.stderr, 'Ignoring malformed JSON line received on stdin');
      const parseErr: JsonRpcErrorObject = {
        jsonrpc: '2.0',
        id: null,
        error: {
          code: -32700,
          message: 'Parse error: invalid JSON-RPC payload on stdin',
        },
      };
      writeLine(this.stdout, JSON.stringify(parseErr));
      return;
    }

    const { hasId, id } = extractRequestId(parsed);

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      'Accept-Language': this.lang,
      'User-Agent': this.userAgent,
      'X-Client': this.userAgent,
    };

    if (this.pat) {
      headers.Authorization = `Bearer ${this.pat}`;
    }
    if (this.sessionId) {
      headers['Mcp-Session-Id'] = this.sessionId;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => {
      controller.abort();
    }, this.timeoutMs);
    if (typeof timer.unref === 'function') {
      timer.unref();
    }

    try {
      const response = await this.fetchFn(this.url, {
        method: 'POST',
        headers,
        body: rawLine,
        signal: controller.signal,
      });

      const returnedSessionId = response.headers.get('mcp-session-id');
      if (returnedSessionId) {
        this.sessionId = returnedSessionId;
      }

      if (response.status === 202 || response.status === 204) {
        return;
      }

      const bodyText = await response.text();

      if (!response.ok) {
        const retryAfter = response.headers.get('retry-after');
        writeStderr(
          this.stderr,
          `Upstream /mcp returned HTTP ${response.status}${retryAfter ? ` (Retry-After: ${retryAfter})` : ''}`,
        );
        if (hasId) {
          const rpcError = translateHttpErrorToJsonRpc(id, response.status, bodyText, retryAfter);
          writeLine(this.stdout, JSON.stringify(rpcError));
        }
        return;
      }

      const trimmedBody = bodyText.trim();
      if (!trimmedBody) {
        return;
      }

      const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
      if (contentType.includes('text/event-stream')) {
        for (const eventData of parseSseEvents(trimmedBody)) {
          this.emitValidJsonRpc(eventData);
        }
        return;
      }

      this.emitValidJsonRpc(trimmedBody);
    } catch (err) {
      const isAbort = err instanceof Error && err.name === 'AbortError';
      const errMessage = isAbort
        ? `Upstream /mcp request timed out after ${this.timeoutMs}ms`
        : err instanceof Error
          ? err.message
          : String(err);

      writeStderr(this.stderr, `Transport error: ${errMessage}`);

      if (hasId && !this.stopped) {
        const rpcError: JsonRpcErrorObject = {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32053,
            message: errMessage,
            data: { code: isAbort ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE' },
          },
        };
        writeLine(this.stdout, JSON.stringify(rpcError));
      } else if (hasId && this.stopped) {
        // Still emit timeout/error if triggered by direct handleLine call after close.
        const rpcError: JsonRpcErrorObject = {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32053,
            message: errMessage,
            data: { code: isAbort ? 'UPSTREAM_TIMEOUT' : 'UPSTREAM_UNAVAILABLE' },
          },
        };
        writeLine(this.stdout, JSON.stringify(rpcError));
      }
    } finally {
      clearTimeout(timer);
    }
  }

  private emitValidJsonRpc(rawJson: string): void {
    try {
      const validated = JSON.parse(rawJson) as unknown;
      writeLine(this.stdout, JSON.stringify(validated));
    } catch {
      writeStderr(this.stderr, 'Suppressed non-JSON payload from upstream /mcp to preserve stdout purity');
    }
  }
}
