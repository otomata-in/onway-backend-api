'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createAdminApiClient, type AdminApiClient } from '../../lib/apiClient';
import {
  ADMIN_TOKEN_STORAGE_KEY,
  decodeActorFromBearerToken,
} from '../../lib/operatorSession';

export interface OperatorSession {
  /** False until the saved token has been read from the browser. */
  readonly ready: boolean;
  readonly token: string;
  readonly role: string | null;
  readonly client: AdminApiClient;
  readonly saveToken: (value: string) => void;
}

export function useOperatorSession(): OperatorSession {
  const [ready, setReady] = useState(false);
  const [token, setToken] = useState('');

  useEffect(() => {
    setToken(window.localStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)?.trim() ?? '');
    setReady(true);
  }, []);

  const saveToken = useCallback((value: string) => {
    const trimmed = value.trim();
    if (trimmed) {
      window.localStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, trimmed);
    } else {
      window.localStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY);
    }
    setToken(trimmed);
  }, []);

  const client = useMemo(
    () =>
      createAdminApiClient({
        accessToken: () => token || null,
      }),
    [token],
  );
  // A hint for the screen only; the API checks the role on every call.
  const role = useMemo(
    () => decodeActorFromBearerToken(token)?.role ?? null,
    [token],
  );

  return { ready, token, role, client, saveToken };
}
