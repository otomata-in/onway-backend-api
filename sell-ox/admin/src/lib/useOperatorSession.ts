'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { createAdminApiClient, type AdminApiClient } from './apiClient';
import type { AdminActorIdentity } from './authGuard';
import {
  decodeActorFromBearerToken,
  getOperatorToken,
  readOperatorToken,
  renewOperatorToken,
  subscribeOperatorToken,
} from './operatorSession';

// One client for every page: it reads the token per request, so renewing it never reloads a page.
const client = createAdminApiClient({
  accessToken: getOperatorToken,
  onUnauthorized: renewOperatorToken,
});

const neverChanges = () => () => undefined;

export interface OperatorSession {
  /** False until the page has loaded in the browser and the saved session can be read. */
  readonly ready: boolean;
  readonly signedIn: boolean;
  /** A hint for the screen only; the API checks the role on every call. */
  readonly actor: AdminActorIdentity | null;
  readonly role: string | null;
  readonly client: AdminApiClient;
}

export function useOperatorSession(): OperatorSession {
  const token = useSyncExternalStore(subscribeOperatorToken, readOperatorToken, () => null);
  const ready = useSyncExternalStore(neverChanges, () => true, () => false);
  return useMemo(() => {
    const actor = decodeActorFromBearerToken(token);
    return { ready, signedIn: token !== null, actor, role: actor?.role ?? null, client };
  }, [ready, token]);
}
