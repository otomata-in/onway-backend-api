import crypto from 'node:crypto';
import { DEFAULT_LANGUAGE } from '@sellox/config';
import type { Language } from '@sellox/contracts/core';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';

declare module 'fastify' {
  interface FastifyRequest {
    requestId: string;
    traceId: string;
    spanId: string;
    traceparent: string;
    locale: Language;
  }
}

const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9._-]{1,64}$/;
const UUID_V4_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const W3C_TRACEPARENT_RE = /^([\da-f]{2})-([\da-f]{32})-([\da-f]{16})-([\da-f]{2})$/i;
const ALL_ZEROS_32 = '00000000000000000000000000000000';
const ALL_ZEROS_16 = '0000000000000000';

export function extractOrGenerateRequestId(headerValue: string | string[] | undefined): string {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (SAFE_REQUEST_ID_RE.test(trimmed)) {
      return trimmed;
    }
  }
  return crypto.randomUUID();
}

export interface TraceContext {
  readonly traceId: string;
  readonly spanId: string;
  readonly traceparent: string;
}

export function extractOrGenerateTraceContext(
  headerValue: string | string[] | undefined,
): TraceContext {
  const raw = Array.isArray(headerValue) ? headerValue[0] : headerValue;
  const spanId = crypto.randomBytes(8).toString('hex');

  if (typeof raw === 'string') {
    const match = W3C_TRACEPARENT_RE.exec(raw.trim());
    if (match) {
      const version = (match[1] ?? '00').toLowerCase();
      const candidateTraceId = (match[2] ?? '').toLowerCase();
      const candidateParentId = (match[3] ?? '').toLowerCase();
      const flags = (match[4] ?? '01').toLowerCase();

      if (
        version !== 'ff' &&
        candidateTraceId.length === 32 &&
        candidateTraceId !== ALL_ZEROS_32 &&
        candidateParentId !== ALL_ZEROS_16
      ) {
        return {
          traceId: candidateTraceId,
          spanId,
          traceparent: `00-${candidateTraceId}-${spanId}-${flags}`,
        };
      }
    }
  }

  const traceId = crypto.randomBytes(16).toString('hex');
  return {
    traceId,
    spanId,
    traceparent: `00-${traceId}-${spanId}-01`,
  };
}

export function parseAcceptLanguage(headerValue: string | string[] | undefined): Language {
  const raw = Array.isArray(headerValue) ? headerValue.join(',') : headerValue;
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    return DEFAULT_LANGUAGE;
  }

  const candidates: Array<{ tag: string; q: number; index: number }> = [];
  const parts = raw.split(',');

  for (let i = 0; i < parts.length; i += 1) {
    const segment = parts[i]?.trim();
    if (!segment) {
      continue;
    }

    const [langPart, ...params] = segment.split(';');
    const normalizedTag = (langPart ?? '').trim().toLowerCase();
    if (!normalizedTag) {
      continue;
    }

    let q = 1.0;
    for (const param of params) {
      const [k, v] = param.split('=');
      if (k?.trim().toLowerCase() === 'q' && v !== undefined) {
        const parsed = Number.parseFloat(v.trim());
        if (Number.isFinite(parsed)) {
          q = Math.max(0, Math.min(1, parsed));
        }
      }
    }

    if (q > 0) {
      candidates.push({ tag: normalizedTag, q, index: i });
    }
  }

  candidates.sort((a, b) => (b.q !== a.q ? b.q - a.q : a.index - b.index));

  for (const candidate of candidates) {
    const primary = candidate.tag.split('-')[0];
    if (primary === 'ml') {
      return 'ml';
    }
    if (primary === 'en') {
      return 'en';
    }
  }

  return DEFAULT_LANGUAGE;
}

const otelPlugin = fp(
  async (app: FastifyInstance): Promise<void> => {
    app.decorateRequest('requestId', '');
    app.decorateRequest('traceId', '');
    app.decorateRequest('spanId', '');
    app.decorateRequest('traceparent', '');
    app.decorateRequest('locale', DEFAULT_LANGUAGE);

    app.addHook('onRequest', async (req, reply) => {
      const headerRaw = Array.isArray(req.headers['x-request-id'])
        ? req.headers['x-request-id'][0]
        : req.headers['x-request-id'];
      const trimmedHeader = typeof headerRaw === 'string' ? headerRaw.trim() : '';
      const requestId =
        trimmedHeader.length > 0 && SAFE_REQUEST_ID_RE.test(trimmedHeader)
          ? trimmedHeader
          : typeof req.id === 'string' && UUID_V4_RE.test(req.id)
            ? req.id
            : crypto.randomUUID();
      const trace = extractOrGenerateTraceContext(req.headers.traceparent);
      const locale = parseAcceptLanguage(req.headers['accept-language']);

      req.requestId = requestId;
      req.traceId = trace.traceId;
      req.spanId = trace.spanId;
      req.traceparent = trace.traceparent;
      req.locale = locale;

      req.log = req.log.child({
        requestId,
        traceId: trace.traceId,
        spanId: trace.spanId,
      });

      reply.header('X-Request-Id', requestId);
    });

    app.addHook('onSend', async (req, reply, payload) => {
      if (req.requestId && !reply.hasHeader('x-request-id')) {
        reply.header('X-Request-Id', req.requestId);
      }
      return payload;
    });
  },
  {
    name: 'sellox-otel',
  },
);

export default otelPlugin;
