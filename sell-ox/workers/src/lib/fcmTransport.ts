export interface FcmSendRequest {
  readonly token: string;
  readonly title: string;
  readonly body: string;
  readonly deepLink: string;
  readonly channel: string;
  readonly collapseKey?: string;
  readonly data?: Readonly<Record<string, string>>;
}

export interface FcmSendResult {
  readonly ok: boolean;
  readonly messageId?: string;
  /** True when FCM reports the device token is permanently invalid / unregistered and should be deleted. */
  readonly unregistered: boolean;
  readonly errorCode?: string;
  readonly errorMessage?: string;
}

export interface FcmTransport {
  readonly mode: 'mock' | 'fcm';
  send(req: FcmSendRequest): Promise<FcmSendResult>;
}

export interface MockFcmTransport extends FcmTransport {
  readonly mode: 'mock';
  readonly sent: readonly FcmSendRequest[];
  simulateUnregisteredToken(token: string): void;
  clear(): void;
}

/**
 * Deterministic `FCM_MODE=mock` capture sink for local dev and unit/integration tests (`12 §3.1`).
 */
export function createMockFcmTransport(): MockFcmTransport {
  const sent: FcmSendRequest[] = [];
  const deadTokens = new Set<string>();
  let seq = 0;

  return {
    mode: 'mock',
    get sent(): readonly FcmSendRequest[] {
      return sent;
    },
    simulateUnregisteredToken(token: string): void {
      deadTokens.add(token);
    },
    clear(): void {
      sent.length = 0;
      deadTokens.clear();
    },
    async send(req: FcmSendRequest): Promise<FcmSendResult> {
      if (deadTokens.has(req.token)) {
        return {
          ok: false,
          unregistered: true,
          errorCode: 'UNREGISTERED',
          errorMessage: 'Mock token marked unregistered',
        };
      }
      seq += 1;
      sent.push({ ...req });
      return {
        ok: true,
        messageId: `mock-fcm-${seq}`,
        unregistered: false,
      };
    },
  };
}

export interface FcmHttpV1TransportOptions {
  readonly projectId: string;
  readonly getAccessToken: () => Promise<string>;
  readonly fetchImpl?: typeof fetch;
}

const UNREGISTERED_FCM_ERROR_CODES = new Set([
  'UNREGISTERED',
  'NOT_FOUND',
  'SENDER_ID_MISMATCH',
]);

/**
 * Real Firebase Cloud Messaging HTTP v1 adapter shell.
 * Translates permanent token failures (`UNREGISTERED` / `NOT_FOUND`) into `{ ok: false, unregistered: true }`
 * so `notificationsPush` removes dead device tokens cleanly.
 */
export function createFcmHttpV1Transport(options: FcmHttpV1TransportOptions): FcmTransport {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(options.projectId)}/messages:send`;

  return {
    mode: 'fcm',
    async send(req: FcmSendRequest): Promise<FcmSendResult> {
      const accessToken = await options.getAccessToken();
      const payload = {
        message: {
          token: req.token,
          notification: {
            title: req.title,
            body: req.body,
          },
          data: {
            deepLink: req.deepLink,
            channel: req.channel,
            ...(req.data ?? {}),
          },
          android: {
            ...(req.collapseKey ? { collapse_key: req.collapseKey } : {}),
            notification: {
              channel_id: req.channel,
            },
          },
        },
      };

      const resp = await fetchFn(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (resp.ok) {
        const json = (await resp.json().catch(() => ({}))) as { name?: string };
        return {
          ok: true,
          ...(json.name ? { messageId: json.name } : {}),
          unregistered: false,
        };
      }

      const errJson = (await resp.json().catch(() => ({}))) as {
        error?: {
          status?: string;
          message?: string;
          details?: Array<{ errorCode?: string }>;
        };
      };

      const detailCode = errJson.error?.details?.find((d) => typeof d.errorCode === 'string')?.errorCode;
      const errorCode = detailCode ?? errJson.error?.status ?? `HTTP_${resp.status}`;
      const errorMessage = errJson.error?.message ?? `FCM HTTP ${resp.status}`;
      const unregistered =
        resp.status === 404 ||
        UNREGISTERED_FCM_ERROR_CODES.has(errorCode) ||
        (errorCode === 'INVALID_ARGUMENT' && /registration token/i.test(errorMessage));

      return {
        ok: false,
        unregistered,
        errorCode,
        errorMessage,
      };
    },
  };
}

export interface CreateFcmTransportOptions {
  readonly mode?: 'mock' | 'fcm';
  readonly projectId?: string;
  readonly getAccessToken?: () => Promise<string>;
  readonly fetchImpl?: typeof fetch;
}

export function createFcmTransport(options: CreateFcmTransportOptions = {}): FcmTransport {
  const mode = options.mode ?? 'mock';
  if (mode === 'mock') {
    return createMockFcmTransport();
  }
  if (!options.projectId || !options.getAccessToken) {
    throw new Error('FCM HTTP v1 transport requires projectId and getAccessToken when FCM_MODE=fcm');
  }
  return createFcmHttpV1Transport({
    projectId: options.projectId,
    getAccessToken: options.getAccessToken,
    fetchImpl: options.fetchImpl,
  });
}
