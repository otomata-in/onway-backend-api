import crypto from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { DEFAULT_LANGUAGE, type Logger } from '@sellox/config';
import type { ErrorCode, Language, McpScope } from '@sellox/contracts/core';
import { type ZodType, z } from 'zod';
import { McpHttpError, type McpPrincipal, type PatAuthenticator } from '../auth/patAuth.js';
import type { ExportRowReservation, McpQuotaMeter } from '../ratelimit/quotaLua.js';
import {
  McpLogLevelSchema,
  type McpSessionRecord,
  type McpSessionStore,
} from './sessionStore.js';

export const SUPPORTED_MCP_PROTOCOL_VERSIONS = [
  '2025-06-18',
  '2025-03-26',
  '2024-11-05',
] as const;
export const DEFAULT_MCP_PROTOCOL_VERSION = '2025-03-26' as const;

export const DEFAULT_SSE_KEEPALIVE_MS = 20_000 as const;
const MAX_JSON_RPC_BODY_BYTES = 1_024 * 1_024; // 1 MB
const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9._-]{1,64}$/;

export interface JsonRpcRequestMessage {
  readonly jsonrpc: '2.0';
  readonly id?: string | number | null;
  readonly method: string;
  readonly params?: unknown;
}

export interface JsonRpcSuccessResponse {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly result: unknown;
}

export interface JsonRpcErrorResponse {
  readonly jsonrpc: '2.0';
  readonly id: string | number | null;
  readonly error: {
    readonly code: number;
    readonly message: string;
    readonly data?: unknown;
  };
}

export type JsonRpcResponseMessage = JsonRpcSuccessResponse | JsonRpcErrorResponse;

export interface McpTextContentBlock {
  readonly type: 'text';
  readonly text: string;
}

export interface McpToolCallResult {
  readonly isError?: boolean;
  readonly content: readonly McpTextContentBlock[];
  readonly structuredContent?: Record<string, unknown>;
}

export interface McpToolExecutionContext {
  readonly principal: McpPrincipal;
  readonly session: McpSessionRecord;
  readonly requestId: string;
  readonly language: Language;
  readonly logger: Logger;
  /** Holds rows against the caller's daily export limit. */
  readonly reserveExportRows?: (rows: number) => Promise<ExportRowReservation>;
}

export interface McpToolDefinition<TArgs = unknown> {
  readonly name: string;
  readonly description: string;
  readonly phase?: 1 | 2 | 3;
  readonly isWrite?: boolean;
  readonly allowAnonymous?: boolean;
  readonly requiredScopes?: readonly McpScope[];
  readonly inputJsonSchema: Record<string, unknown>;
  readonly outputJsonSchema?: Record<string, unknown>;
  readonly inputSchema: ZodType<TArgs>;
  readonly handler: (args: TArgs, ctx: McpToolExecutionContext) => Promise<McpToolCallResult>;
}

export interface McpResourceDefinition {
  readonly uri: string;
  readonly name: string;
  readonly description: string;
  readonly mimeType?: string;
}

export interface McpResourceTemplateDefinition {
  readonly uriTemplate: string;
  readonly name: string;
  readonly description: string;
  readonly mimeType?: string;
}

export type McpResourceReader = (
  uri: string,
  ctx: { readonly language: Language; readonly principal: McpPrincipal },
) => Promise<{
  readonly contents: ReadonlyArray<{
    readonly uri: string;
    readonly mimeType: string;
    readonly text: string;
  }>;
} | null>;

export type McpPromptRenderer = (
  name: string,
  args: Readonly<Record<string, unknown>>,
) => {
  readonly description: string;
  readonly messages: ReadonlyArray<{
    readonly role: 'user' | 'assistant';
    readonly content: { readonly type: 'text'; readonly text: string };
  }>;
} | null;

export interface McpPromptArgumentDef {
  readonly name: string;
  readonly description?: string;
  readonly required?: boolean;
}

export interface McpPromptDefinition {
  readonly name: string;
  readonly description: string;
  readonly arguments?: readonly McpPromptArgumentDef[];
}

/**
 * Pluggable MCP tool, resource, and prompt registry enforcing Phase 1 `FEATURE_MCP_WRITES=false`
 * kill-switch, anonymous guards, and `McpScope` checks (`05 §2.4`, `05 §3.2`).
 */
export class McpToolRegistry {
  private readonly tools = new Map<string, McpToolDefinition<unknown>>();
  private readonly resources = new Map<string, McpResourceDefinition>();
  private readonly resourceTemplates = new Map<string, McpResourceTemplateDefinition>();
  private readonly prompts = new Map<string, McpPromptDefinition>();
  private resourceReader?: McpResourceReader;
  private promptRenderer?: McpPromptRenderer;

  public registerTool<TArgs>(definition: McpToolDefinition<TArgs>): this {
    this.tools.set(definition.name, definition as McpToolDefinition<unknown>);
    return this;
  }

  public registerResource(resource: McpResourceDefinition): this {
    this.resources.set(resource.uri, resource);
    return this;
  }

  public registerResourceTemplate(template: McpResourceTemplateDefinition): this {
    this.resourceTemplates.set(template.uriTemplate, template);
    return this;
  }

  public setResourceReader(reader: McpResourceReader): this {
    this.resourceReader = reader;
    return this;
  }

  public registerPrompt(prompt: McpPromptDefinition): this {
    this.prompts.set(prompt.name, prompt);
    return this;
  }

  public setPromptRenderer(renderer: McpPromptRenderer): this {
    this.promptRenderer = renderer;
    return this;
  }

  public async readResource(
    uri: string,
    ctx: { readonly language: Language; readonly principal: McpPrincipal },
  ) {
    if (!this.resourceReader) {
      return null;
    }
    return this.resourceReader(uri, ctx);
  }

  public getPrompt(name: string, args: Readonly<Record<string, unknown>> = {}) {
    if (!this.promptRenderer) {
      return null;
    }
    return this.promptRenderer(name, args);
  }

  public listResourceTemplates(): readonly McpResourceTemplateDefinition[] {
    return Array.from(this.resourceTemplates.values());
  }

  public getTool(name: string): McpToolDefinition<unknown> | undefined {
    return this.tools.get(name);
  }

  public listVisibleTools(params: {
    readonly principal: McpPrincipal;
    readonly featureMcpWrites: boolean;
  }): readonly Record<string, unknown>[] {
    const out: Record<string, unknown>[] = [];

    for (const tool of this.tools.values()) {
      const isWrite = tool.isWrite === true;
      const phase = tool.phase ?? 1;

      if (!params.featureMcpWrites && (isWrite || phase >= 2)) {
        continue;
      }

      if (params.principal.kind === 'ANONYMOUS' && tool.allowAnonymous === false) {
        continue;
      }

      if (
        tool.requiredScopes &&
        tool.requiredScopes.length > 0 &&
        !tool.requiredScopes.every((scope) => params.principal.scopes.includes(scope))
      ) {
        // Hide owner-only `account:read` tools from anonymous or unscoped callers in Phase 1 (`05 §1.2`)
        if (params.principal.kind === 'ANONYMOUS' && !params.featureMcpWrites) {
          continue;
        }
      }

      out.push({
        name: tool.name,
        description: tool.description,
        inputSchema: tool.inputJsonSchema,
        ...(tool.outputJsonSchema ? { outputSchema: tool.outputJsonSchema } : {}),
      });
    }

    return out;
  }

  public listResources(featureMcpWrites: boolean): readonly McpResourceDefinition[] {
    if (!featureMcpWrites && this.resources.size === 0) {
      return [];
    }
    return Array.from(this.resources.values());
  }

  public listPrompts(featureMcpWrites: boolean): readonly McpPromptDefinition[] {
    if (!featureMcpWrites && this.prompts.size === 0) {
      return [];
    }
    return Array.from(this.prompts.values());
  }
}

export function registerMcpTool<TArgs>(
  registry: McpToolRegistry,
  definition: McpToolDefinition<TArgs>,
): McpToolRegistry {
  return registry.registerTool(definition);
}

export function buildMcpToolErrorResult(params: {
  readonly code: ErrorCode;
  readonly message: string;
  readonly requestId: string;
  readonly requiredScope?: McpScope;
  readonly details?: unknown;
}): McpToolCallResult {
  return {
    isError: true,
    content: [
      {
        type: 'text',
        text: `${params.code}: ${params.message}`,
      },
    ],
    structuredContent: {
      error: {
        code: params.code,
        message: params.message,
        ...(params.requiredScope !== undefined ? { requiredScope: params.requiredScope } : {}),
        ...(params.details !== undefined ? { details: params.details } : {}),
        requestId: params.requestId,
      },
    },
  };
}

export function extractRequestId(headerValue: string | string[] | undefined): string {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (SAFE_REQUEST_ID_RE.test(trimmed)) {
      return trimmed;
    }
  }
  return `req_${crypto.randomUUID().replace(/-/g, '')}`;
}

export function parseAcceptLanguageHeader(headerValue: string | string[] | undefined): Language {
  const raw = Array.isArray(headerValue) ? headerValue.join(',') : headerValue;
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return DEFAULT_LANGUAGE;
  }
  const lower = raw.toLowerCase();
  const mlIdx = lower.indexOf('ml');
  const enIdx = lower.indexOf('en');
  if (mlIdx !== -1 && (enIdx === -1 || mlIdx < enIdx)) {
    return 'ml';
  }
  return 'en';
}

export function resolveClientIp(req: IncomingMessage, trustProxy = true): string {
  if (trustProxy) {
    const xff = req.headers['x-forwarded-for'];
    const rawXff = Array.isArray(xff) ? xff[0] : xff;
    if (typeof rawXff === 'string' && rawXff.trim().length > 0) {
      const firstHop = rawXff.split(',')[0]?.trim();
      if (firstHop) {
        return firstHop;
      }
    }
  }
  return req.socket.remoteAddress ?? '127.0.0.1';
}

/**
 * Validates browser `Origin` headers against an explicit allowlist to block DNS-rebinding
 * attacks against local/remote MCP ports (`05 §2.1`).
 *
 * Non-browser CLI/server requests carrying no `Origin` header are permitted.
 */
export function isOriginAllowed(
  originHeader: string | string[] | undefined,
  allowedOrigins: readonly string[],
): { readonly allowed: boolean; readonly normalizedOrigin: string | null } {
  const raw = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  if (raw === undefined || raw.trim().length === 0) {
    return { allowed: true, normalizedOrigin: null };
  }

  let parsedOrigin: URL;
  try {
    parsedOrigin = new URL(raw.trim());
  } catch {
    return { allowed: false, normalizedOrigin: null };
  }

  if (parsedOrigin.protocol !== 'http:' && parsedOrigin.protocol !== 'https:') {
    return { allowed: false, normalizedOrigin: null };
  }

  const normalizedCandidate = parsedOrigin.origin.toLowerCase();

  for (const entry of allowedOrigins) {
    const trimmed = entry.trim().toLowerCase().replace(/\/+$/, '');
    if (!trimmed) {
      continue;
    }

    // Support explicit port wildcard entries like `http://localhost:*` only when configured
    if (trimmed.endsWith(':*')) {
      const basePrefix = trimmed.slice(0, -2); // e.g. `http://localhost`
      const candidateWithoutPort = `${parsedOrigin.protocol}//${parsedOrigin.hostname}`.toLowerCase();
      if (candidateWithoutPort === basePrefix) {
        return { allowed: true, normalizedOrigin: parsedOrigin.origin };
      }
      continue;
    }

    if (normalizedCandidate === trimmed) {
      return { allowed: true, normalizedOrigin: parsedOrigin.origin };
    }
  }

  return { allowed: false, normalizedOrigin: null };
}

export function writeHttpErrorEnvelope(
  res: ServerResponse,
  params: {
    readonly statusCode: number;
    readonly code: ErrorCode;
    readonly message: string;
    readonly requestId: string;
    readonly extraHeaders?: Readonly<Record<string, string>>;
  },
): void {
  const body = JSON.stringify({
    error: {
      code: params.code,
      message: params.message,
      requestId: params.requestId,
    },
  });

  res.writeHead(params.statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': String(Buffer.byteLength(body)),
    'X-Request-Id': params.requestId,
    ...(params.extraHeaders ?? {}),
  });
  res.end(body);
}

async function readRequestBody(req: IncomingMessage, maxBytes: number): Promise<string> {
  const chunks: Buffer[] = [];
  let total = 0;

  for await (const chunk of req) {
    const buf =
      typeof chunk === 'string'
        ? Buffer.from(chunk, 'utf8')
        : Buffer.isBuffer(chunk)
          ? chunk
          : Buffer.from(chunk);
    total += buf.byteLength;
    if (total > maxBytes) {
      throw new McpHttpError(
        'PAYLOAD_TOO_LARGE',
        413,
        `MCP JSON-RPC payload exceeds maximum size of ${maxBytes} bytes`,
      );
    }
    chunks.push(buf);
  }

  return Buffer.concat(chunks, total).toString('utf8');
}

const InitializeParamsSchema = z
  .object({
    protocolVersion: z.string().optional(),
    capabilities: z
      .object({
        elicitation: z.record(z.string(), z.unknown()).optional(),
      })
      .passthrough()
      .optional(),
    clientInfo: z
      .object({
        name: z.string().optional(),
        version: z.string().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough()
  .optional();

const ToolsCallParamsSchema = z.object({
  name: z.string().min(1),
  arguments: z.record(z.string(), z.unknown()).optional(),
});

export interface StreamableHttpTransportOptions {
  readonly serverName?: string;
  readonly serverVersion: string;
  readonly allowedOrigins: readonly string[];
  readonly featureMcpWrites: boolean;
  readonly patAuth: PatAuthenticator;
  readonly sessionStore: McpSessionStore;
  readonly quotaMeter: McpQuotaMeter;
  readonly registry: McpToolRegistry;
  readonly logger: Logger;
  readonly sseKeepaliveMs?: number;
  readonly trustProxy?: boolean;
}

interface OpenSseStream {
  readonly sessionId: string;
  readonly res: ServerResponse;
  readonly timer: ReturnType<typeof setInterval>;
}

/**
 * Node 22 native Streamable HTTP `/mcp` transport handler (`05 §2.1`, `05 §2.4`).
 * Zero `fastify` or `bullmq` dependencies (`02 §3`).
 */
export class StreamableHttpTransport {
  private readonly serverName: string;
  private readonly serverVersion: string;
  private readonly allowedOrigins: readonly string[];
  private readonly featureMcpWrites: boolean;
  private readonly patAuth: PatAuthenticator;
  private readonly sessionStore: McpSessionStore;
  private readonly quotaMeter: McpQuotaMeter;
  private readonly registry: McpToolRegistry;
  private readonly logger: Logger;
  private readonly sseKeepaliveMs: number;
  private readonly trustProxy: boolean;
  private readonly activeSseBySession = new Map<string, Set<OpenSseStream>>();

  constructor(options: StreamableHttpTransportOptions) {
    this.serverName = options.serverName ?? 'sellox';
    this.serverVersion = options.serverVersion;
    this.allowedOrigins = options.allowedOrigins;
    this.featureMcpWrites = options.featureMcpWrites;
    this.patAuth = options.patAuth;
    this.sessionStore = options.sessionStore;
    this.quotaMeter = options.quotaMeter;
    this.registry = options.registry;
    this.logger = options.logger;
    this.sseKeepaliveMs = options.sseKeepaliveMs ?? DEFAULT_SSE_KEEPALIVE_MS;
    this.trustProxy = options.trustProxy ?? true;
  }

  public closeAllSseStreams(): void {
    for (const streams of this.activeSseBySession.values()) {
      for (const stream of streams) {
        clearInterval(stream.timer);
        if (!stream.res.writableEnded) {
          stream.res.end();
        }
      }
    }
    this.activeSseBySession.clear();
  }

  private closeSessionSseStreams(sessionId: string): void {
    const streams = this.activeSseBySession.get(sessionId);
    if (!streams) {
      return;
    }
    for (const stream of streams) {
      clearInterval(stream.timer);
      if (!stream.res.writableEnded) {
        stream.res.end();
      }
    }
    this.activeSseBySession.delete(sessionId);
  }

  public async handleRequest(req: IncomingMessage, res: ServerResponse): Promise<void> {
    const requestId = extractRequestId(req.headers['x-request-id']);
    const language = parseAcceptLanguageHeader(req.headers['accept-language']);
    const originCheck = isOriginAllowed(req.headers.origin, this.allowedOrigins);

    if (!originCheck.allowed) {
      writeHttpErrorEnvelope(res, {
        statusCode: 403,
        code: 'FORBIDDEN',
        message: 'Origin header is not in the trusted MCP allowlist',
        requestId,
      });
      return;
    }

    const corsHeaders: Record<string, string> = originCheck.normalizedOrigin
      ? {
          'Access-Control-Allow-Origin': originCheck.normalizedOrigin,
          Vary: 'Origin',
          'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
          'Access-Control-Allow-Headers':
            'Content-Type, Accept, Authorization, Mcp-Session-Id, MCP-Protocol-Version, Accept-Language, X-Request-Id, Last-Event-ID',
          'Access-Control-Expose-Headers':
            'Mcp-Session-Id, RateLimit-Limit, RateLimit-Remaining, RateLimit-Reset, Retry-After, X-Request-Id',
        }
      : {};

    const method = (req.method ?? 'GET').toUpperCase();
    if (method === 'OPTIONS') {
      res.writeHead(204, {
        'X-Request-Id': requestId,
        ...corsHeaders,
      });
      res.end();
      return;
    }

    let principal: McpPrincipal;
    try {
      principal = await this.patAuth.authenticate({
        authorizationHeader: req.headers.authorization,
        clientIp: resolveClientIp(req, this.trustProxy),
      });
    } catch (err) {
      if (err instanceof McpHttpError) {
        writeHttpErrorEnvelope(res, {
          statusCode: err.statusCode,
          code: err.code,
          message: err.message,
          requestId,
          extraHeaders: { ...corsHeaders, ...err.headers },
        });
        return;
      }
      throw err;
    }

    try {
      if (method === 'POST') {
        await this.handlePost(req, res, { principal, requestId, language, corsHeaders });
        return;
      }
      if (method === 'GET') {
        await this.handleGetSse(req, res, { principal, requestId, corsHeaders });
        return;
      }
      if (method === 'DELETE') {
        await this.handleDeleteSession(req, res, { principal, requestId, corsHeaders });
        return;
      }

      writeHttpErrorEnvelope(res, {
        statusCode: 405,
        code: 'VALIDATION_ERROR',
        message: `HTTP method ${method} is not supported on /mcp`,
        requestId,
        extraHeaders: { ...corsHeaders, Allow: 'GET, POST, DELETE, OPTIONS' },
      });
    } catch (err) {
      if (err instanceof McpHttpError) {
        writeHttpErrorEnvelope(res, {
          statusCode: err.statusCode,
          code: err.code,
          message: err.message,
          requestId,
          extraHeaders: { ...corsHeaders, ...err.headers },
        });
        return;
      }

      this.logger.error(
        { requestId, errMessage: err instanceof Error ? err.message : String(err) },
        'Unhandled error in Streamable HTTP /mcp transport',
      );
      if (!res.headersSent) {
        writeHttpErrorEnvelope(res, {
          statusCode: 500,
          code: 'INTERNAL_ERROR',
          message: 'Internal MCP server error',
          requestId,
          extraHeaders: corsHeaders,
        });
      }
    }
  }

  private extractSessionHeader(req: IncomingMessage): string | undefined {
    const raw = req.headers['mcp-session-id'];
    const val = Array.isArray(raw) ? raw[0] : raw;
    return typeof val === 'string' && val.trim().length > 0 ? val.trim() : undefined;
  }

  private async handleGetSse(
    req: IncomingMessage,
    res: ServerResponse,
    ctx: {
      readonly principal: McpPrincipal;
      readonly requestId: string;
      readonly corsHeaders: Readonly<Record<string, string>>;
    },
  ): Promise<void> {
    const acceptRaw = req.headers.accept ?? '*/*';
    const accept = Array.isArray(acceptRaw) ? acceptRaw.join(',') : acceptRaw;
    if (!accept.includes('text/event-stream') && !accept.includes('*/*')) {
      throw new McpHttpError(
        'VALIDATION_ERROR',
        406,
        'GET /mcp requires Accept: text/event-stream',
      );
    }

    const sessionId = this.extractSessionHeader(req);
    if (!sessionId) {
      throw new McpHttpError('VALIDATION_ERROR', 400, 'Mcp-Session-Id header is required on GET /mcp');
    }

    const session = await this.sessionStore.verifyAndTouchSession(sessionId, ctx.principal);

    const quota = await this.quotaMeter.checkAndConsume(
      {
        tier: ctx.principal.quotaTier,
        userId: ctx.principal.userId,
        ipHash: ctx.principal.ipHash,
      },
      { callCost: 0, rpmCost: 1 },
    );

    if (!quota.allowed) {
      writeHttpErrorEnvelope(res, {
        statusCode: 429,
        code: quota.errorCode ?? 'RATE_LIMITED',
        message: 'MCP rate limit exceeded',
        requestId: ctx.requestId,
        extraHeaders: { ...ctx.corsHeaders, ...quota.headers },
      });
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
      'Mcp-Session-Id': session.sessionId,
      'X-Request-Id': ctx.requestId,
      ...ctx.corsHeaders,
      ...quota.headers,
    });

    res.write(`: connected session=${session.sessionId}\n\n`);

    const timer = setInterval(() => {
      if (res.writableEnded || res.destroyed) {
        clearInterval(timer);
        return;
      }
      res.write(': ping\n\n');
      void this.sessionStore.verifyAndTouchSession(session.sessionId, ctx.principal).catch(() => {
        clearInterval(timer);
        if (!res.writableEnded) {
          res.end();
        }
      });
    }, this.sseKeepaliveMs);

    if (typeof timer.unref === 'function') {
      timer.unref();
    }

    const streamRecord: OpenSseStream = {
      sessionId: session.sessionId,
      res,
      timer,
    };

    const existingSet = this.activeSseBySession.get(session.sessionId) ?? new Set<OpenSseStream>();
    existingSet.add(streamRecord);
    this.activeSseBySession.set(session.sessionId, existingSet);

    const cleanup = (): void => {
      clearInterval(timer);
      const set = this.activeSseBySession.get(session.sessionId);
      if (set) {
        set.delete(streamRecord);
        if (set.size === 0) {
          this.activeSseBySession.delete(session.sessionId);
        }
      }
    };

    req.on('close', cleanup);
    res.on('close', cleanup);
  }

  private async handleDeleteSession(
    req: IncomingMessage,
    res: ServerResponse,
    ctx: {
      readonly principal: McpPrincipal;
      readonly requestId: string;
      readonly corsHeaders: Readonly<Record<string, string>>;
    },
  ): Promise<void> {
    const sessionId = this.extractSessionHeader(req);
    if (!sessionId) {
      throw new McpHttpError(
        'VALIDATION_ERROR',
        400,
        'Mcp-Session-Id header is required on DELETE /mcp',
      );
    }

    await this.sessionStore.deleteSession(sessionId, ctx.principal);
    this.closeSessionSseStreams(sessionId);

    const quota = await this.quotaMeter.checkAndConsume(
      {
        tier: ctx.principal.quotaTier,
        userId: ctx.principal.userId,
        ipHash: ctx.principal.ipHash,
      },
      { callCost: 0, rpmCost: 1 },
    );

    res.writeHead(204, {
      'X-Request-Id': ctx.requestId,
      ...ctx.corsHeaders,
      ...quota.headers,
    });
    res.end();
  }

  private async handlePost(
    req: IncomingMessage,
    res: ServerResponse,
    ctx: {
      readonly principal: McpPrincipal;
      readonly requestId: string;
      readonly language: Language;
      readonly corsHeaders: Readonly<Record<string, string>>;
    },
  ): Promise<void> {
    const contentTypeRaw = req.headers['content-type'] ?? '';
    const contentType = Array.isArray(contentTypeRaw) ? contentTypeRaw[0] ?? '' : contentTypeRaw;
    if (!contentType.toLowerCase().includes('application/json')) {
      throw new McpHttpError(
        'UNSUPPORTED_MEDIA_TYPE',
        415,
        'POST /mcp requires Content-Type: application/json',
      );
    }

    const rawBody = await readRequestBody(req, MAX_JSON_RPC_BODY_BYTES);
    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawBody);
    } catch {
      const parseErrBody = JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: 'Parse error: invalid JSON payload' },
      });
      res.writeHead(400, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': String(Buffer.byteLength(parseErrBody)),
        'X-Request-Id': ctx.requestId,
        ...ctx.corsHeaders,
      });
      res.end(parseErrBody);
      return;
    }

    const isBatch = Array.isArray(parsedJson);
    const rawMessages: unknown[] = Array.isArray(parsedJson) ? parsedJson : [parsedJson];
    if (rawMessages.length === 0) {
      const invalidReqBody = JSON.stringify({
        jsonrpc: '2.0',
        id: null,
        error: { code: -32600, message: 'Invalid Request: empty JSON-RPC batch' },
      });
      res.writeHead(400, {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Length': String(Buffer.byteLength(invalidReqBody)),
        'X-Request-Id': ctx.requestId,
        ...ctx.corsHeaders,
      });
      res.end(invalidReqBody);
      return;
    }

    const validMessages: JsonRpcRequestMessage[] = [];
    const responses: JsonRpcResponseMessage[] = [];

    for (const item of rawMessages) {
      if (
        typeof item !== 'object' ||
        item === null ||
        (item as Record<string, unknown>).jsonrpc !== '2.0' ||
        typeof (item as Record<string, unknown>).method !== 'string'
      ) {
        const rawId =
          typeof item === 'object' && item !== null && 'id' in item
            ? ((item as { id?: unknown }).id as string | number | null)
            : null;
        responses.push({
          jsonrpc: '2.0',
          id: typeof rawId === 'string' || typeof rawId === 'number' ? rawId : null,
          error: { code: -32600, message: 'Invalid JSON-RPC 2.0 request object' },
        });
      } else {
        validMessages.push(item as JsonRpcRequestMessage);
      }
    }

    const containsInitialize = validMessages.some((m) => m.method === 'initialize');
    const incomingSessionId = this.extractSessionHeader(req);
    let session: McpSessionRecord | undefined;

    if (!containsInitialize) {
      if (!incomingSessionId) {
        throw new McpHttpError(
          'VALIDATION_ERROR',
          400,
          'Mcp-Session-Id header is required after initialize',
        );
      }
      session = await this.sessionStore.verifyAndTouchSession(incomingSessionId, ctx.principal);
    } else if (incomingSessionId) {
      // If caller sends Mcp-Session-Id alongside initialize, still verify no cross-principal hijack
      session = await this.sessionStore.verifyAndTouchSession(incomingSessionId, ctx.principal);
    }

    // Compute billable call quota cost (`tools/call` and `resources/read` consume 1 call each;
    // protocol negotiation/discovery methods are exempt per `05 §3.3`).
    const billableCallCost = validMessages.reduce((acc, msg) => {
      if (msg.method === 'tools/call' || msg.method === 'resources/read') {
        return acc + 1;
      }
      return acc;
    }, 0);

    const quota = await this.quotaMeter.checkAndConsume(
      {
        tier: ctx.principal.quotaTier,
        userId: ctx.principal.userId,
        ipHash: ctx.principal.ipHash,
      },
      { callCost: billableCallCost, rpmCost: 1 },
    );

    if (!quota.allowed) {
      const code = quota.errorCode ?? 'QUOTA_EXCEEDED';
      writeHttpErrorEnvelope(res, {
        statusCode: 429,
        code,
        message:
          code === 'RATE_LIMITED'
            ? `MCP burst rate limit exceeded; retry after ${quota.retryAfterSec}s`
            : `MCP call quota exceeded for tier ${ctx.principal.quotaTier}; retry after ${quota.retryAfterSec}s`,
        requestId: ctx.requestId,
        extraHeaders: {
          ...ctx.corsHeaders,
          ...quota.headers,
          ...(session ? { 'Mcp-Session-Id': session.sessionId } : {}),
        },
      });
      return;
    }

    for (const msg of validMessages) {
      const isNotification = msg.id === undefined;

      if (msg.method === 'initialize') {
        const initParsed = InitializeParamsSchema.safeParse(msg.params);
        const requestedVersion = initParsed.success ? initParsed.data?.protocolVersion : undefined;
        const negotiatedVersion =
          requestedVersion &&
          (SUPPORTED_MCP_PROTOCOL_VERSIONS as readonly string[]).includes(requestedVersion)
            ? requestedVersion
            : DEFAULT_MCP_PROTOCOL_VERSION;
        const supportsElicitation = Boolean(
          initParsed.success && initParsed.data?.capabilities?.elicitation,
        );
        const clientName = initParsed.success ? initParsed.data?.clientInfo?.name : undefined;

        session = await this.sessionStore.createSession({
          principal: ctx.principal,
          clientName,
          protocolVersion: negotiatedVersion,
          supportsElicitation,
          language: ctx.language,
        });

        if (!isNotification) {
          responses.push({
            jsonrpc: '2.0',
            id: msg.id ?? null,
            result: {
              protocolVersion: negotiatedVersion,
              capabilities: {
                tools: { listChanged: false },
                resources: { subscribe: false, listChanged: false },
                prompts: { listChanged: false },
                logging: {},
              },
              serverInfo: {
                name: this.serverName,
                version: this.serverVersion,
              },
            },
          });
        }
        continue;
      }

      if (!session) {
        if (!isNotification) {
          responses.push({
            jsonrpc: '2.0',
            id: msg.id ?? null,
            error: { code: -32002, message: 'Server not initialized' },
          });
        }
        continue;
      }

      if (msg.method === 'notifications/initialized') {
        session = await this.sessionStore.updateSession(session.sessionId, ctx.principal, {
          initializedNotificationReceived: true,
        });
        continue;
      }

      if (msg.method.startsWith('notifications/')) {
        continue;
      }

      const rpcResponse = await this.dispatchRpcRequest(msg, {
        principal: ctx.principal,
        session,
        requestId: ctx.requestId,
        language: ctx.language,
      });

      if (!isNotification && rpcResponse !== null) {
        responses.push(rpcResponse);
      }
    }

    const sessionHeaders: Record<string, string> = session
      ? { 'Mcp-Session-Id': session.sessionId }
      : {};

    // Per MCP Streamable HTTP spec: notification-only POST returns `202 Accepted` with empty body
    if (responses.length === 0) {
      res.writeHead(202, {
        'X-Request-Id': ctx.requestId,
        ...ctx.corsHeaders,
        ...quota.headers,
        ...sessionHeaders,
      });
      res.end();
      return;
    }

    const outPayload = isBatch ? responses : responses[0];
    const serialized = JSON.stringify(outPayload);

    res.writeHead(200, {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Length': String(Buffer.byteLength(serialized)),
      'X-Request-Id': ctx.requestId,
      ...ctx.corsHeaders,
      ...quota.headers,
      ...sessionHeaders,
    });
    res.end(serialized);
  }

  private async dispatchRpcRequest(
    msg: JsonRpcRequestMessage,
    ctx: {
      readonly principal: McpPrincipal;
      readonly session: McpSessionRecord;
      readonly requestId: string;
      readonly language: Language;
    },
  ): Promise<JsonRpcResponseMessage | null> {
    const id = msg.id ?? null;

    switch (msg.method) {
      case 'ping':
        return { jsonrpc: '2.0', id, result: {} };

      case 'logging/setLevel': {
        const levelObj = z.object({ level: McpLogLevelSchema }).safeParse(msg.params);
        if (!levelObj.success) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: 'Invalid logging level' },
          };
        }
        await this.sessionStore.updateSession(ctx.session.sessionId, ctx.principal, {
          logLevel: levelObj.data.level,
        });
        return { jsonrpc: '2.0', id, result: {} };
      }

      case 'tools/list': {
        const tools = this.registry.listVisibleTools({
          principal: ctx.principal,
          featureMcpWrites: this.featureMcpWrites,
        });
        return {
          jsonrpc: '2.0',
          id,
          result: { tools },
        };
      }

      case 'tools/call': {
        const callResult = await this.executeToolCall(msg.params, ctx);
        return {
          jsonrpc: '2.0',
          id,
          result: callResult,
        };
      }

      case 'resources/list': {
        const resources = this.registry.listResources(this.featureMcpWrites);
        return {
          jsonrpc: '2.0',
          id,
          result: { resources },
        };
      }

      case 'resources/templates/list': {
        return {
          jsonrpc: '2.0',
          id,
          result: { resourceTemplates: this.registry.listResourceTemplates() },
        };
      }

      case 'resources/read': {
        const parsed = z.object({ uri: z.string().min(1) }).safeParse(msg.params);
        if (!parsed.success) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: 'Invalid resources/read params: uri is required' },
          };
        }
        const readResult = await this.registry.readResource(parsed.data.uri, {
          language: ctx.language,
          principal: ctx.principal,
        });
        if (!readResult) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32002, message: `Resource not found: ${parsed.data.uri}` },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: readResult,
        };
      }

      case 'prompts/list': {
        const prompts = this.registry.listPrompts(this.featureMcpWrites);
        return {
          jsonrpc: '2.0',
          id,
          result: { prompts },
        };
      }

      case 'prompts/get': {
        const parsed = z
          .object({
            name: z.string().min(1),
            arguments: z.record(z.string(), z.unknown()).optional(),
          })
          .safeParse(msg.params);
        if (!parsed.success) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: 'Invalid prompts/get params: name is required' },
          };
        }
        const promptResult = this.registry.getPrompt(parsed.data.name, parsed.data.arguments ?? {});
        if (!promptResult) {
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32602, message: `Prompt not found: ${parsed.data.name}` },
          };
        }
        return {
          jsonrpc: '2.0',
          id,
          result: promptResult,
        };
      }

      default:
        return {
          jsonrpc: '2.0',
          id,
          error: {
            code: -32601,
            message: `Method not found: ${msg.method}`,
          },
        };
    }
  }

  private async executeToolCall(
    rawParams: unknown,
    ctx: {
      readonly principal: McpPrincipal;
      readonly session: McpSessionRecord;
      readonly requestId: string;
      readonly language: Language;
    },
  ): Promise<McpToolCallResult> {
    const parsedCall = ToolsCallParamsSchema.safeParse(rawParams);
    if (!parsedCall.success) {
      return buildMcpToolErrorResult({
        code: 'VALIDATION_ERROR',
        message: 'Invalid tools/call parameters: tool "name" is required',
        requestId: ctx.requestId,
      });
    }

    const { name, arguments: rawArgs } = parsedCall.data;
    const tool = this.registry.getTool(name);

    if (!tool) {
      return buildMcpToolErrorResult({
        code: 'NOT_FOUND',
        message: `Unknown MCP tool "${name}"`,
        requestId: ctx.requestId,
      });
    }

    // 1. Phase 1 kill-switch (`FEATURE_MCP_WRITES=false` per `00 D-14`, `05 §3.2`)
    if (!this.featureMcpWrites && (tool.isWrite === true || (tool.phase ?? 1) >= 2)) {
      return buildMcpToolErrorResult({
        code: 'FORBIDDEN',
        message: `Tool "${name}" is disabled while FEATURE_MCP_WRITES=false (Phase 1 read-only mode).`,
        requestId: ctx.requestId,
      });
    }

    // 2. Anonymous guard
    if (ctx.principal.kind === 'ANONYMOUS' && tool.allowAnonymous === false) {
      return buildMcpToolErrorResult({
        code: 'UNAUTHORIZED',
        message: `Tool "${name}" requires an authenticated Sell-Ox Personal Access Token.`,
        requestId: ctx.requestId,
      });
    }

    // 3. Least-privilege scope check (`05 §2.4`, `05 §3.2`)
    if (tool.requiredScopes && tool.requiredScopes.length > 0) {
      for (const reqScope of tool.requiredScopes) {
        if (!ctx.principal.scopes.includes(reqScope)) {
          return buildMcpToolErrorResult({
            code: 'INSUFFICIENT_SCOPE',
            message: `Tool "${name}" requires scope "${reqScope}".`,
            requiredScope: reqScope,
            requestId: ctx.requestId,
          });
        }
      }
    }

    // 4. Input Zod validation
    const validatedArgs = tool.inputSchema.safeParse(rawArgs ?? {});
    if (!validatedArgs.success) {
      return buildMcpToolErrorResult({
        code: 'VALIDATION_ERROR',
        message: `Invalid arguments for tool "${name}": ${validatedArgs.error.issues
          .map((i) => `${i.path.join('.') || '<root>'}: ${i.message}`)
          .join('; ')}`,
        details: validatedArgs.error.issues,
        requestId: ctx.requestId,
      });
    }

    // 5. Execute handler
    try {
      return await tool.handler(validatedArgs.data, {
        principal: ctx.principal,
        session: ctx.session,
        requestId: ctx.requestId,
        language: ctx.language,
        reserveExportRows: (rows) =>
          this.quotaMeter.reserveExportRows(
            { tier: ctx.principal.quotaTier, userId: ctx.principal.userId, ipHash: ctx.principal.ipHash },
            rows,
          ),
        logger: this.logger.child({
          requestId: ctx.requestId,
          mcpTool: name,
          actorId: ctx.principal.userId,
        }),
      });
    } catch (err) {
      if (err instanceof McpHttpError) {
        return buildMcpToolErrorResult({
          code: err.code,
          message: err.message,
          requestId: ctx.requestId,
        });
      }
      this.logger.error(
        {
          requestId: ctx.requestId,
          mcpTool: name,
          errMessage: err instanceof Error ? err.message : String(err),
        },
        'MCP tool handler threw an unexpected exception',
      );
      return buildMcpToolErrorResult({
        code: 'INTERNAL_ERROR',
        message: `Internal error while executing tool "${name}"`,
        requestId: ctx.requestId,
      });
    }
  }
}
