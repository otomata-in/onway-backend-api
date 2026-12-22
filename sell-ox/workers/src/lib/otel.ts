import crypto from 'node:crypto';
import type { Logger } from '@sellox/config';

const W3C_TRACEPARENT_RE = /^([\da-f]{2})-([\da-f]{32})-([\da-f]{16})-([\da-f]{2})$/i;
const SAFE_REQUEST_ID_RE = /^[A-Za-z0-9._:-]{1,64}$/;
const ALL_ZEROS_32 = '00000000000000000000000000000000';
const ALL_ZEROS_16 = '0000000000000000';

export interface OtelJobMetadata {
  readonly traceparent?: string | undefined;
  readonly requestId?: string | undefined;
}

export interface ParsedTraceparent {
  readonly version: string;
  readonly traceId: string;
  readonly parentSpanId: string;
  readonly traceFlags: string;
}

export interface WorkerJobTraceContext {
  readonly requestId: string;
  readonly traceId: string;
  readonly spanId: string;
  readonly parentSpanId: string | null;
  readonly traceFlags: string;
  readonly traceparent: string;
}

export interface BullMqJobLike<TData = unknown> {
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly queueName?: string | undefined;
  readonly attemptsMade?: number | undefined;
  readonly data: TData;
}

/**
 * Parses and validates a W3C Trace Context `traceparent` header (`00-{traceId}-{spanId}-{flags}`).
 * Rejects version `ff`, all-zero `traceId`, and all-zero `parentSpanId` per W3C specification.
 */
export function parseTraceparent(raw: unknown): ParsedTraceparent | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const match = W3C_TRACEPARENT_RE.exec(raw.trim());
  if (!match) {
    return null;
  }

  const version = (match[1] ?? '').toLowerCase();
  const traceId = (match[2] ?? '').toLowerCase();
  const parentSpanId = (match[3] ?? '').toLowerCase();
  const traceFlags = (match[4] ?? '01').toLowerCase();

  if (version === 'ff' || traceId === ALL_ZEROS_32 || parentSpanId === ALL_ZEROS_16) {
    return null;
  }

  return {
    version: '00',
    traceId,
    parentSpanId,
    traceFlags,
  };
}

function sanitizeRequestId(candidate: unknown): string | null {
  if (typeof candidate !== 'string') {
    return null;
  }
  const trimmed = candidate.trim();
  return SAFE_REQUEST_ID_RE.test(trimmed) ? trimmed : null;
}

/**
 * Extracts distributed tracing context (`_otel.traceparent` & `requestId`) from BullMQ
 * `job.data` (`02 §6.5`, `13 §6.2`), deriving a child `spanId` for the worker execution
 * while preserving the upstream `traceId` and `requestId`.
 */
export function extractJobOtelContext(
  jobData: unknown,
  fallbackMeta?: { readonly queueName?: string; readonly jobId?: string },
): WorkerJobTraceContext {
  let rawTraceparent: unknown;
  let rawOtelRequestId: unknown;
  let rawTopRequestId: unknown;

  if (typeof jobData === 'object' && jobData !== null) {
    const rec = jobData as Record<string, unknown>;
    rawTopRequestId = rec.requestId;
    if (typeof rec._otel === 'object' && rec._otel !== null) {
      const otelRec = rec._otel as Record<string, unknown>;
      rawTraceparent = otelRec.traceparent;
      rawOtelRequestId = otelRec.requestId;
    }
  }

  const parsedParent = parseTraceparent(rawTraceparent);
  const spanId = crypto.randomBytes(8).toString('hex');
  const traceId = parsedParent?.traceId ?? crypto.randomBytes(16).toString('hex');
  const parentSpanId = parsedParent?.parentSpanId ?? null;
  const traceFlags = parsedParent?.traceFlags ?? '01';
  const traceparent = `00-${traceId}-${spanId}-${traceFlags}`;

  const fallbackRequestId =
    fallbackMeta?.queueName && fallbackMeta?.jobId
      ? sanitizeRequestId(`job_${fallbackMeta.queueName}_${fallbackMeta.jobId}`)
      : null;

  const requestId =
    sanitizeRequestId(rawOtelRequestId) ??
    sanitizeRequestId(rawTopRequestId) ??
    fallbackRequestId ??
    `req_${crypto.randomUUID()}`;

  return {
    requestId,
    traceId,
    spanId,
    parentSpanId,
    traceFlags,
    traceparent,
  };
}

/**
 * Builds a child Pino logger bound with `queueName`, `jobId`, `requestId`, `traceId`,
 * `spanId`, and `parentSpanId` (`02 §6.5`, `13 §6.1`).
 */
export function createJobLogger(
  baseLogger: Logger,
  job: BullMqJobLike,
  queueNameOverride?: string,
): { readonly logger: Logger; readonly trace: WorkerJobTraceContext } {
  const queueName = queueNameOverride ?? job.queueName ?? 'unknown';
  const jobId = job.id !== undefined ? String(job.id) : undefined;
  const trace = extractJobOtelContext(job.data, {
    queueName,
    ...(jobId !== undefined ? { jobId } : {}),
  });

  const logger = baseLogger.child({
    queueName,
    ...(jobId !== undefined ? { jobId } : {}),
    ...(job.name !== undefined ? { jobName: job.name } : {}),
    ...(job.attemptsMade !== undefined ? { attempt: job.attemptsMade + 1 } : {}),
    requestId: trace.requestId,
    traceId: trace.traceId,
    spanId: trace.spanId,
    ...(trace.parentSpanId !== null ? { parentSpanId: trace.parentSpanId } : {}),
  });

  return { logger, trace };
}

/**
 * Injects `_otel: { traceparent, requestId }` onto an outbound chained BullMQ job payload
 * (for example when `media.process` enqueues `listing.risk_scan` or `alerts.match` enqueues `notifications.push`).
 */
export function withJobOtelPayload<TPayload extends Record<string, unknown>>(
  payload: TPayload,
  trace: Pick<WorkerJobTraceContext, 'traceparent' | 'requestId'>,
): TPayload & { readonly _otel: { readonly traceparent: string; readonly requestId: string } } {
  return {
    ...payload,
    _otel: {
      traceparent: trace.traceparent,
      requestId: trace.requestId,
    },
  };
}
