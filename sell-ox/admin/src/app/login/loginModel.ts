import { AdminApiHttpError } from '../../lib/apiClient';

export function describeSignInError(error: unknown): string {
  if (!(error instanceof AdminApiHttpError)) {
    return 'Could not reach the Sell-Ox API. Check your connection and try again.';
  }
  switch (error.code) {
    case 'OTP_INVALID':
      return 'That code is not right. Check it and try again.';
    case 'OTP_EXPIRED':
      return 'That code has expired. Send a new one.';
    case 'OTP_TOO_MANY_ATTEMPTS':
    case 'RATE_LIMITED':
      return 'Too many tries. Wait about 15 minutes, then send a new code.';
    default:
      // The remaining messages (not a staff account, suspended, API down) already say what to do.
      return error.message;
  }
}
