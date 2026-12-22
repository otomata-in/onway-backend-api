import type { ApiErrorDetail } from '@sellox/contracts/core';
import type { FastifyInstance } from 'fastify';
import fp from 'fastify-plugin';
import {
  hasZodFastifySchemaValidationErrors,
  serializerCompiler,
  validatorCompiler,
} from 'fastify-type-provider-zod';
import { ZodError, type ZodIssue } from 'zod';

interface ValidationItemLike {
  readonly keyword?: unknown;
  readonly instancePath?: unknown;
  readonly message?: unknown;
  readonly params?: Readonly<Record<string, unknown>> | undefined;
}

function formatPathSegments(segments: readonly (string | number)[]): string | undefined {
  const joined = segments
    .map((seg) => String(seg).trim())
    .filter((seg) => seg.length > 0)
    .join('.');
  return joined.length > 0 ? joined : undefined;
}

function formatInstancePath(instancePath: unknown, missingProperty?: unknown): string | undefined {
  const base =
    typeof instancePath === 'string'
      ? instancePath
          .replace(/^\/+/, '')
          .split('/')
          .map((seg) => seg.trim())
          .filter((seg) => seg.length > 0)
      : [];

  if (typeof missingProperty === 'string' && missingProperty.trim().length > 0) {
    base.push(missingProperty.trim());
  }

  return base.length > 0 ? base.join('.') : undefined;
}

function mapZodIssueToDetail(issue: ZodIssue): ApiErrorDetail {
  const field = formatPathSegments(issue.path);
  const code = typeof issue.code === 'string' && issue.code.length > 0 ? issue.code : undefined;
  const message =
    typeof issue.message === 'string' && issue.message.trim().length > 0
      ? issue.message.trim()
      : 'Invalid input value';

  return {
    ...(field !== undefined ? { field } : {}),
    ...(code !== undefined ? { issue: code } : {}),
    message,
  };
}

function isZodIssueLike(val: unknown): val is ZodIssue {
  if (typeof val !== 'object' || val === null) {
    return false;
  }
  const record = val as Record<string, unknown>;
  return Array.isArray(record.path) && typeof record.message === 'string';
}

export function isRequestValidationError(err: unknown): boolean {
  if (hasZodFastifySchemaValidationErrors(err)) {
    return true;
  }
  if (err instanceof ZodError) {
    return true;
  }
  if (typeof err !== 'object' || err === null) {
    return false;
  }
  const record = err as Record<string, unknown>;
  if (record.code === 'FST_ERR_VALIDATION' || Array.isArray(record.validation)) {
    return true;
  }
  if (record.cause instanceof ZodError) {
    return true;
  }
  return false;
}

export function extractValidationDetails(err: unknown): ApiErrorDetail[] {
  if (err instanceof ZodError) {
    return err.issues.map(mapZodIssueToDetail);
  }

  if (typeof err === 'object' && err !== null) {
    const record = err as Record<string, unknown>;

    if (record.cause instanceof ZodError) {
      return record.cause.issues.map(mapZodIssueToDetail);
    }

    if (Array.isArray(record.validation)) {
      const details: ApiErrorDetail[] = [];

      for (const rawItem of record.validation as ValidationItemLike[]) {
        if (typeof rawItem !== 'object' || rawItem === null) {
          continue;
        }

        const nestedIssue = rawItem.params?.issue;
        if (isZodIssueLike(nestedIssue)) {
          const mapped = mapZodIssueToDetail(nestedIssue);
          const fallbackField = formatInstancePath(rawItem.instancePath);
          details.push({
            ...(mapped.field !== undefined
              ? { field: mapped.field }
              : fallbackField !== undefined
                ? { field: fallbackField }
                : {}),
            ...(mapped.issue !== undefined ? { issue: mapped.issue } : {}),
            message: mapped.message,
          });
          continue;
        }

        const field = formatInstancePath(rawItem.instancePath, rawItem.params?.missingProperty);
        const issue =
          typeof rawItem.keyword === 'string' && rawItem.keyword.trim().length > 0
            ? rawItem.keyword.trim()
            : undefined;
        const message =
          typeof rawItem.message === 'string' && rawItem.message.trim().length > 0
            ? rawItem.message.trim()
            : 'Invalid request parameter';

        details.push({
          ...(field !== undefined ? { field } : {}),
          ...(issue !== undefined ? { issue } : {}),
          message,
        });
      }

      return details;
    }
  }

  return [];
}

const zodPlugin = fp(
  async (app: FastifyInstance): Promise<void> => {
    app.setValidatorCompiler(validatorCompiler);
    app.setSerializerCompiler(serializerCompiler);
  },
  {
    name: 'sellox-zod',
  },
);

export default zodPlugin;
