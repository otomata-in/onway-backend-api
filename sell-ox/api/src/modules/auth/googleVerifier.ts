import { createRemoteJWKSet, errors as joseErrors, jwtVerify } from 'jose';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

export const GOOGLE_JWKS_URL = 'https://www.googleapis.com/oauth2/v3/certs';
export const GOOGLE_ISSUERS = [
  'https://accounts.google.com',
  'accounts.google.com',
] as const;

export interface VerifiedGoogleIdentity {
  readonly sub: string;
  readonly email: string | null;
  readonly emailVerified: boolean;
  readonly name: string | null;
  readonly picture: string | null;
}

export interface GoogleTokenVerifier {
  verifyIdToken(idToken: string): Promise<VerifiedGoogleIdentity>;
}

const GoogleIdTokenClaimsSchema = z.object({
  sub: z.string().min(1),
  email: z.string().email().optional(),
  email_verified: z.union([z.boolean(), z.literal('true'), z.literal('false')]).optional(),
  name: z.string().min(1).optional(),
  picture: z.string().url().optional(),
});

export interface JwksGoogleTokenVerifierOptions {
  readonly clientIds: readonly string[];
  readonly jwksUrl?: string;
}

/**
 * Production Google OAuth 2.0 ID token verifier backed by `jose` remote JWKS caching.
 */
export class JwksGoogleTokenVerifier implements GoogleTokenVerifier {
  private readonly clientIds: readonly string[];
  private readonly jwks: ReturnType<typeof createRemoteJWKSet>;

  constructor(options: JwksGoogleTokenVerifierOptions) {
    this.clientIds = options.clientIds.map((id) => id.trim()).filter((id) => id.length > 0);
    this.jwks = createRemoteJWKSet(new URL(options.jwksUrl ?? GOOGLE_JWKS_URL));
  }

  public async verifyIdToken(idToken: string): Promise<VerifiedGoogleIdentity> {
    if (this.clientIds.length === 0) {
      throw new ApiHttpError(
        'UNAUTHORIZED',
        'Google Sign-In is not configured on this server',
      );
    }

    let payload: unknown;
    try {
      const verified = await jwtVerify(idToken, this.jwks, {
        audience: [...this.clientIds],
        issuer: [...GOOGLE_ISSUERS],
      });
      payload = verified.payload;
    } catch (err) {
      if (err instanceof joseErrors.JOSEError) {
        throw new ApiHttpError('UNAUTHORIZED', 'Invalid or expired Google ID token', {
          cause: err,
        });
      }
      throw new ApiHttpError(
        'UPSTREAM_UNAVAILABLE',
        'Unable to verify Google ID token against upstream JWKS',
        { cause: err },
      );
    }

    const parsed = GoogleIdTokenClaimsSchema.safeParse(payload);
    if (!parsed.success) {
      throw new ApiHttpError('UNAUTHORIZED', 'Malformed Google ID token claims');
    }

    const emailVerified =
      parsed.data.email_verified === true || parsed.data.email_verified === 'true';

    return {
      sub: parsed.data.sub,
      email: parsed.data.email ? parsed.data.email.trim().toLowerCase() : null,
      emailVerified,
      name: parsed.data.name?.trim() ?? null,
      picture: parsed.data.picture ?? null,
    };
  }
}

export interface MockGoogleTokenVerifier extends GoogleTokenVerifier {
  registerToken(idToken: string, identity: VerifiedGoogleIdentity): void;
  clear(): void;
}

/**
 * Deterministic offline Google ID token verifier for unit & integration tests.
 */
export function createMockGoogleTokenVerifier(
  initialTokens?: Readonly<Record<string, VerifiedGoogleIdentity>>,
): MockGoogleTokenVerifier {
  const registry = new Map<string, VerifiedGoogleIdentity>(
    initialTokens ? Object.entries(initialTokens) : [],
  );

  return {
    registerToken(idToken: string, identity: VerifiedGoogleIdentity): void {
      registry.set(idToken, identity);
    },
    clear(): void {
      registry.clear();
    },
    async verifyIdToken(idToken: string): Promise<VerifiedGoogleIdentity> {
      const found = registry.get(idToken);
      if (!found) {
        throw new ApiHttpError('UNAUTHORIZED', 'Invalid or unrecognized Google ID token');
      }
      return found;
    },
  };
}
