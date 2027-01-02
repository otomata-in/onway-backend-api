import { AdminApiHttpError } from '../../../lib/apiClient';

export function describeError(error: unknown): string {
  if (error instanceof AdminApiHttpError) {
    if (error.code === 'INTERNAL_ERROR') {
      return 'Something went wrong on the server. Try again.';
    }
    return error.code === 'VALIDATION_ERROR' && error.details.length > 0
      ? [...new Set(error.details.map((detail) => detail.message))].join(' ')
      : error.message;
  }
  if (error instanceof TypeError) {
    return 'Could not reach Sell-Ox. Check your internet and try again.';
  }
  // A reply the page could not read throws a ZodError, whose message is a block of JSON.
  return error instanceof Error && error.name !== 'ZodError'
    ? error.message
    : 'Something went wrong. Try again.';
}

/** Somebody else changed this dealer since it was loaded. */
export function isConflict(error: unknown): boolean {
  return error instanceof AdminApiHttpError && error.status === 409;
}

/** The server looked at the request and said no, so sending the same thing again will not help. */
export function isRefusal(error: unknown): boolean {
  return error instanceof AdminApiHttpError && [400, 404, 409, 422].includes(error.status);
}

export function isNotFound(error: unknown): boolean {
  return error instanceof AdminApiHttpError && error.status === 404;
}
