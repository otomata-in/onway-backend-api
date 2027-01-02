import { ssrHeaders } from './ssrHeaders';
import type {
  BatchCreateListingDraftsResponse,
  GovtIdDocumentType,
  GovtIdVerificationStatusDto,
  HeatmapMetric,
  HeatmapResponse,
  ListingType,
  MarkNotificationsReadResponse,
  ModeKey,
  ModerationAppealDto,
  NotificationDto,
  NotificationType,
  PriceEstimateResponse,
  PriceTrendGranularity,
  PriceTrendResponse,
  SellerAnalyticsWindow,
  SellerFunnelAnalyticsDto,
  UnreadCountDto,
  VerificationRecordDto,
  VerificationStatus,
} from '@sellox/contracts';

// ============================================================================
// Shared Browser & SSR Consumer `/v1/*` Client + Session Vault (`@sellox/web`)
//
// DAG BOUNDARY INVARIANT (`tooling/eslint/boundaries.mjs` #10b):
// Only imports `@sellox/contracts` / `@sellox/config` / browser Web APIs.
// ============================================================================

export interface WebSessionUser {
  readonly id: string;
  readonly displayName: string;
  readonly phoneVerified: boolean;
  readonly emailVerified?: boolean;
  readonly role: 'USER' | 'MODERATOR' | 'ADMIN';
  readonly preferredLanguage?: string;
}

export interface WebAuthSession {
  readonly accessToken: string;
  readonly refreshToken: string;
  readonly expiresAt?: string;
  readonly user: WebSessionUser;
}

export interface ModeVisualTheme {
  readonly key: ModeKey;
  readonly label: string;
  readonly accent: string;
  readonly softBg: string;
  readonly border: string;
}

export const MODE_THEMES: Readonly<Record<ModeKey, ModeVisualTheme>> = {
  all: { key: 'all', label: 'All Modes', accent: '#7459D9', softBg: '#F3EFFF', border: '#C4B5FD' },
  real_estate: { key: 'real_estate', label: 'Real Estate', accent: '#047857', softBg: '#ECFDF5', border: '#6EE7B7' },
  motors: { key: 'motors', label: 'Motors', accent: '#B91C1C', softBg: '#FEF2F2', border: '#FCA5A5' },
  gadgets: { key: 'gadgets', label: 'Gadgets', accent: '#4338CA', softBg: '#EEF2FF', border: '#A5B4FC' },
  appliances: { key: 'appliances', label: 'Appliances', accent: '#0369A1', softBg: '#F0F9FF', border: '#7DD3FC' },
  furniture: { key: 'furniture', label: 'Furniture', accent: '#B45309', softBg: '#FFFBEB', border: '#FCD34D' },
  fashion: { key: 'fashion', label: 'Fashion', accent: '#BE185D', softBg: '#FDF2F8', border: '#F9A8D4' },
  hobbies: { key: 'hobbies', label: 'Hobbies', accent: '#6D28D9', softBg: '#F5F3FF', border: '#C4B5FD' },
  pets: { key: 'pets', label: 'Pets', accent: '#0F766E', softBg: '#F0FDFA', border: '#5EEAD4' },
  commercial: { key: 'commercial', label: 'Commercial', accent: '#334155', softBg: '#F8FAFC', border: '#CBD5E1' },
  free: { key: 'free', label: 'Free / Giveaway', accent: '#15803D', softBg: '#F0FDF4', border: '#86EFAC' },
};

const AUTH_STORAGE_KEY = 'sellox_web_auth_v1';
const COMPARE_STORAGE_KEY = 'sellox_web_compare_ids_v1';
const AUTH_EVENT_NAME = 'sellox:web-auth-changed';
const COMPARE_EVENT_NAME = 'sellox:web-compare-changed';

export function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

/**
 * Resolves the API base URL:
 * - In the browser: uses `NEXT_PUBLIC_API_BASE_URL` if set, otherwise `''` (same-origin relative `/v1/*` routed via nginx).
 * - On the server (SSR): uses `SELLOX_API_BASE_URL` or `API_INTERNAL_BASE_URL` or `http://127.0.0.1:4100`.
 */
export function resolveConsumerApiBaseUrl(): string {
  if (typeof window !== 'undefined') {
    const pub = process.env['NEXT_PUBLIC_API_BASE_URL'];
    return pub ? pub.replace(/\/+$/, '') : '';
  }
  const internal =
    process.env['SELLOX_API_BASE_URL'] ??
    process.env['API_INTERNAL_BASE_URL'] ??
    process.env['NEXT_PUBLIC_API_BASE_URL'] ??
    'http://127.0.0.1:4100';
  return internal.replace(/\/+$/, '');
}

export function readWebSession(): WebAuthSession | null {
  if (!isBrowser()) {
    return null;
  }
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<WebAuthSession>;
    if (
      typeof parsed?.accessToken === 'string' &&
      typeof parsed?.refreshToken === 'string' &&
      parsed?.user &&
      typeof parsed.user.id === 'string'
    ) {
      return parsed as WebAuthSession;
    }
    return null;
  } catch {
    return null;
  }
}

export function writeWebSession(session: WebAuthSession | null): void {
  if (!isBrowser()) {
    return;
  }
  try {
    if (session === null) {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
    } else {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    }
    window.dispatchEvent(new CustomEvent(AUTH_EVENT_NAME));
  } catch {
    // Ignore storage quota errors
  }
}

export function subscribeWebSession(onChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(AUTH_EVENT_NAME, onChange);
  window.addEventListener('storage', onChange);
  return () => {
    window.removeEventListener(AUTH_EVENT_NAME, onChange);
    window.removeEventListener('storage', onChange);
  };
}

export function readCompareIds(): string[] {
  if (!isBrowser()) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(COMPARE_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((x): x is string => typeof x === 'string').slice(0, 4);
  } catch {
    return [];
  }
}

export function toggleCompareId(listingId: string): string[] {
  const current = readCompareIds();
  const next = current.includes(listingId)
    ? current.filter((id) => id !== listingId)
    : [...current, listingId].slice(-4);
  if (isBrowser()) {
    window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent(COMPARE_EVENT_NAME));
  }
  return next;
}

export function clearCompareIds(): void {
  if (isBrowser()) {
    window.localStorage.removeItem(COMPARE_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(COMPARE_EVENT_NAME));
  }
}

export function subscribeCompareIds(onChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  window.addEventListener(COMPARE_EVENT_NAME, onChange);
  return () => window.removeEventListener(COMPARE_EVENT_NAME, onChange);
}

export function generateIdempotencyKey(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `sx-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function formatInr(amountInr: number | null | undefined): string {
  if (amountInr === null || amountInr === undefined || Number.isNaN(amountInr)) {
    return '₹0';
  }
  if (amountInr === 0) {
    return 'Free';
  }
  return `₹${Math.round(amountInr).toLocaleString('en-IN')}`;
}

export function formatCompactInr(amountInr: number): string {
  if (amountInr === 0) {
    return 'Free';
  }
  if (amountInr >= 10_000_000) {
    return `₹${(amountInr / 10_000_000).toFixed(2).replace(/\.00$/, '')} Cr`;
  }
  if (amountInr >= 100_000) {
    return `₹${(amountInr / 100_000).toFixed(1).replace(/\.0$/, '')} L`;
  }
  if (amountInr >= 1_000) {
    return `₹${Math.round(amountInr / 1_000)}k`;
  }
  return `₹${amountInr}`;
}

export class ConsumerApiError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly details: readonly unknown[];

  public constructor(params: {
    readonly status: number;
    readonly code: string;
    readonly message: string;
    readonly details?: readonly unknown[];
  }) {
    super(params.message);
    this.name = 'ConsumerApiError';
    this.status = params.status;
    this.code = params.code;
    this.details = params.details ?? [];
  }
}

let inflightRefresh: Promise<WebAuthSession | null> | null = null;

async function refreshAccessTokenSingleFlight(): Promise<WebAuthSession | null> {
  if (inflightRefresh) {
    return inflightRefresh;
  }
  const current = readWebSession();
  if (!current?.refreshToken) {
    return null;
  }
  inflightRefresh = (async () => {
    try {
      const base = resolveConsumerApiBaseUrl();
      const res = await fetch(`${base}/v1/auth/refresh`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken: current.refreshToken }),
      });
      if (!res.ok) {
        writeWebSession(null);
        return null;
      }
      const json = (await res.json()) as {
        data?: {
          accessToken?: string;
          refreshToken?: string;
          expiresAt?: string;
          user?: WebSessionUser;
        };
      };
      if (!json.data?.accessToken || !json.data?.refreshToken) {
        writeWebSession(null);
        return null;
      }
      const updated: WebAuthSession = {
        accessToken: json.data.accessToken,
        refreshToken: json.data.refreshToken,
        ...(json.data.expiresAt ? { expiresAt: json.data.expiresAt } : {}),
        user: json.data.user ?? current.user,
      };
      writeWebSession(updated);
      return updated;
    } catch {
      return null;
    } finally {
      inflightRefresh = null;
    }
  })();
  return inflightRefresh;
}

export interface ApiFetchOptions {
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  readonly query?: Readonly<Record<string, string | number | boolean | undefined | null>>;
  readonly body?: unknown;
  readonly auth?: boolean;
  readonly idempotencyKey?: string;
  readonly acceptLanguage?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly timeoutMs?: number;
}

/**
 * Calls a Sell-Ox `/v1/*` endpoint, unwrapping `{ data }` and automatically
 * refreshing expired JWT access tokens once on HTTP 401 in the browser.
 */
export async function apiFetch<T = unknown>(
  path: string,
  options: ApiFetchOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET';
  const base = resolveConsumerApiBaseUrl();
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  let fullUrl = `${base}${cleanPath}`;

  if (options.query) {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries(options.query)) {
      if (v !== undefined && v !== null && String(v) !== '') {
        sp.set(k, String(v));
      }
    }
    const qs = sp.toString();
    if (qs) {
      fullUrl += `${fullUrl.includes('?') ? '&' : '?'}${qs}`;
    }
  }

  const execute = async (tokenOverride?: string): Promise<Response> => {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(method === 'GET' ? ssrHeaders() : {}),
      ...(options.headers ?? {}),
    };
    const session = readWebSession();
    const token = tokenOverride ?? (options.auth !== false ? session?.accessToken : undefined);
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    if (options.acceptLanguage) {
      headers['Accept-Language'] = options.acceptLanguage;
    } else if (isBrowser()) {
      try {
        const storedLang = window.localStorage.getItem('sellox_preferred_lang');
        if (storedLang && storedLang.trim().length > 0) {
          headers['Accept-Language'] = storedLang.trim();
        } else {
          headers['Accept-Language'] = 'en';
        }
      } catch {
        headers['Accept-Language'] = 'en';
      }
    }
    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    } else if (method === 'POST' || method === 'PUT' || method === 'PATCH') {
      headers['Idempotency-Key'] = generateIdempotencyKey();
    }
    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 8000);
    try {
      return await fetch(fullUrl, {
        method,
        headers,
        signal: controller.signal,
        cache: 'no-store',
        ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      });
    } finally {
      clearTimeout(timer);
    }
  };

  let res = await execute();
  if (res.status === 401 && isBrowser() && options.auth !== false && readWebSession()?.refreshToken) {
    const refreshed = await refreshAccessTokenSingleFlight();
    if (refreshed?.accessToken) {
      res = await execute(refreshed.accessToken);
    }
  }

  const text = await res.text();
  let parsed: unknown = null;
  if (text.trim().length > 0) {
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new ConsumerApiError({
        status: res.status,
        code: 'INVALID_JSON',
        message: `Invalid JSON response (${res.status}) from ${method} ${cleanPath}`,
      });
    }
  }

  if (!res.ok) {
    const errObj =
      parsed && typeof parsed === 'object' && 'error' in parsed
        ? (parsed as { error?: { code?: string; message?: string; details?: unknown[] } }).error
        : undefined;
    throw new ConsumerApiError({
      status: res.status,
      code: errObj?.code ?? `HTTP_${res.status}`,
      message: errObj?.message ?? `Request failed (${res.status})`,
      details: errObj?.details ?? [],
    });
  }

  if (parsed && typeof parsed === 'object' && 'data' in parsed) {
    return (parsed as { data: T }).data;
  }
  return parsed as T;
}

// ============================================================================
// Typed Browser Helpers — Notifications, Verification, Broker Pro & Market Intel
// ============================================================================

export interface FetchNotificationsParams {
  readonly unreadOnly?: boolean;
  readonly limit?: number;
  readonly cursor?: string;
  readonly type?: NotificationType;
}

export interface MarkNotificationsReadParams {
  readonly all?: boolean;
  readonly notificationIds?: readonly string[];
}

export interface DeleteNotificationResponse {
  readonly deleted: boolean;
  readonly id: string;
  readonly unreadCount: number;
}

export interface PhoneLinkOtpResponse {
  readonly challengeId: string;
  readonly maskedPhone?: string;
  readonly expiresAt: string;
  readonly retryAfterSec?: number;
  readonly devOtp?: string;
}

export interface DealerVerificationStatusDto {
  readonly id: string | null;
  readonly type: 'DEALER_GST';
  readonly status: VerificationStatus | null;
  readonly maskedTarget: string | null;
  readonly rejectedReason: string | null;
  readonly verifiedAt: string | null;
  readonly businessName: string | null;
  readonly reraNumber: string | null;
}

export interface SubmitDealerVerificationBody {
  readonly businessName: string;
  readonly gstin?: string;
  readonly reraNumber?: string;
  readonly documentMediaId?: string;
}

export interface LeadItemDto {
  readonly id: string;
  readonly conversationId?: string;
  readonly listingId?: string;
  readonly listingTitle?: string;
  readonly buyerId?: string;
  readonly buyerName?: string;
  readonly stage: string;
  readonly offerAmountInr?: number | null;
  readonly lastMessagePreview?: string | null;
  readonly unreadCount?: number;
  readonly updatedAt: string;
  readonly createdAt?: string;
}

export interface FetchMyLeadsParams {
  readonly stage?: string;
  readonly limit?: number;
  readonly cursor?: string;
}

export interface MyLeadsResponse {
  readonly items?: readonly LeadItemDto[];
  readonly leads?: readonly LeadItemDto[];
  readonly counts?: Readonly<Record<string, number>>;
  readonly total?: number;
}

export type BulkListingActionType =
  | 'PUBLISH'
  | 'PAUSE'
  | 'RENEW'
  | 'MARK_SOLD'
  | 'ARCHIVE'
  | 'DELETE'
  | 'ADJUST_PRICE';

export interface BulkListingActionBody {
  readonly listingIds: readonly string[];
  readonly action: BulkListingActionType | string;
  readonly percentDelta?: number;
}

export interface BulkListingActionResponse {
  readonly action: string;
  readonly processedCount: number;
  readonly succeededIds?: readonly string[];
  readonly failed?: readonly { readonly listingId: string; readonly reason: string }[];
}

export interface FetchSellerAnalyticsParams {
  readonly window?: SellerAnalyticsWindow;
  readonly mode?: ModeKey;
  readonly listingId?: string;
}

export interface FetchAreaHeatmapParams {
  readonly bbox: string;
  readonly mode?: ModeKey;
  readonly modeKey?: ModeKey;
  readonly categoryKey?: string;
  readonly listingType?: ListingType;
  readonly metric?: HeatmapMetric;
  readonly resolution?: number;
}

export interface PriceEstimateParams {
  readonly modeKey?: ModeKey;
  readonly mode?: ModeKey;
  readonly categoryKey: string;
  readonly listingType?: ListingType;
  readonly askingPriceInr?: number;
  readonly lat?: number;
  readonly lng?: number;
  readonly point?: { readonly lat: number; readonly lng: number };
  readonly localityId?: string;
  readonly district?: string;
  readonly radiusKm?: number;
  readonly windowDays?: number;
  readonly areaSqft?: number;
  readonly areaCent?: number;
  readonly areaAcre?: number;
  readonly odometerKm?: number;
}

export interface PriceTrendParams {
  readonly categoryKey: string;
  readonly listingType?: ListingType;
  readonly district?: string;
  readonly localityId?: string;
  readonly months?: number;
  readonly granularity?: PriceTrendGranularity;
}

export async function fetchUnreadNotificationCount(): Promise<UnreadCountDto> {
  return apiFetch<UnreadCountDto>('/v1/notifications/unread-count', {
    method: 'GET',
  });
}

export async function fetchNotifications(
  params: FetchNotificationsParams = {},
): Promise<NotificationDto[]> {
  return apiFetch<NotificationDto[]>('/v1/notifications', {
    method: 'GET',
    query: {
      unreadOnly: params.unreadOnly,
      limit: params.limit,
      cursor: params.cursor,
      type: params.type,
    },
  });
}

export async function markNotificationsRead(
  body: MarkNotificationsReadParams,
): Promise<MarkNotificationsReadResponse> {
  return apiFetch<MarkNotificationsReadResponse>('/v1/notifications/read', {
    method: 'POST',
    body: {
      ...(body.all !== undefined ? { all: body.all } : {}),
      ...(body.notificationIds !== undefined
        ? { notificationIds: [...body.notificationIds] }
        : {}),
    },
  });
}

export async function deleteNotification(
  id: string,
): Promise<DeleteNotificationResponse> {
  return apiFetch<DeleteNotificationResponse>(
    `/v1/notifications/${encodeURIComponent(id)}`,
    {
      method: 'DELETE',
    },
  );
}

export async function requestPhoneLinkOtp(
  phone: string,
): Promise<PhoneLinkOtpResponse> {
  return apiFetch<PhoneLinkOtpResponse>('/v1/verification/phone/request', {
    method: 'POST',
    body: { phone },
  });
}

export async function verifyPhoneLinkOtp(
  challengeId: string,
  otp: string,
): Promise<VerificationRecordDto> {
  return apiFetch<VerificationRecordDto>('/v1/verification/phone/verify', {
    method: 'POST',
    body: { challengeId, otp },
  });
}

export async function fetchGovtIdStatus(): Promise<GovtIdVerificationStatusDto | null> {
  return apiFetch<GovtIdVerificationStatusDto | null>(
    '/v1/verification/govt-id/status',
    { method: 'GET' },
  );
}

export async function initGovtIdKyc(body: {
  readonly documentType: GovtIdDocumentType;
  readonly redirectReturnUrl: string;
  readonly consentGranted?: true;
}): Promise<GovtIdVerificationStatusDto> {
  return apiFetch<GovtIdVerificationStatusDto>('/v1/verification/govt-id/init', {
    method: 'POST',
    body: {
      documentType: body.documentType,
      redirectReturnUrl: body.redirectReturnUrl,
      consentGranted: body.consentGranted ?? true,
    },
  });
}

export async function fetchDealerStatus(): Promise<DealerVerificationStatusDto> {
  return apiFetch<DealerVerificationStatusDto>('/v1/verification/dealer/status', {
    method: 'GET',
  });
}

export async function submitDealerVerification(
  body: SubmitDealerVerificationBody,
): Promise<DealerVerificationStatusDto> {
  return apiFetch<DealerVerificationStatusDto>('/v1/verification/dealer/submit', {
    method: 'POST',
    body: {
      businessName: body.businessName,
      ...(body.gstin ? { gstin: body.gstin } : {}),
      ...(body.reraNumber ? { reraNumber: body.reraNumber } : {}),
      ...(body.documentMediaId ? { documentMediaId: body.documentMediaId } : {}),
    },
  });
}

export async function fetchMyLeads(
  params: FetchMyLeadsParams = {},
): Promise<MyLeadsResponse | LeadItemDto[]> {
  return apiFetch<MyLeadsResponse | LeadItemDto[]>('/v1/me/leads', {
    method: 'GET',
    query: {
      stage: params.stage,
      limit: params.limit,
      cursor: params.cursor,
    },
  });
}

export async function bulkListingAction(
  body: BulkListingActionBody,
): Promise<BulkListingActionResponse> {
  return apiFetch<BulkListingActionResponse>('/v1/listings/bulk-action', {
    method: 'POST',
    body: {
      listingIds: [...body.listingIds],
      action: body.action,
      ...(body.percentDelta !== undefined ? { percentDelta: body.percentDelta } : {}),
    },
  });
}

export async function batchCreateListingDrafts(
  items: readonly Record<string, unknown>[],
): Promise<BatchCreateListingDraftsResponse> {
  return apiFetch<BatchCreateListingDraftsResponse>('/v1/listings/batch-draft', {
    method: 'POST',
    body: { items: [...items] },
  });
}

export async function fetchSellerAnalytics(
  params: FetchSellerAnalyticsParams = {},
): Promise<SellerFunnelAnalyticsDto> {
  return apiFetch<SellerFunnelAnalyticsDto>('/v1/me/analytics', {
    method: 'GET',
    query: {
      window: params.window,
      mode: params.mode,
      listingId: params.listingId,
    },
  });
}

export async function fetchAreaHeatmap(
  params: FetchAreaHeatmapParams,
): Promise<HeatmapResponse> {
  return apiFetch<HeatmapResponse>('/v1/map/heatmap', {
    method: 'GET',
    query: {
      bbox: params.bbox,
      modeKey: params.modeKey ?? params.mode,
      categoryKey: params.categoryKey,
      listingType: params.listingType,
      metric: params.metric,
      resolution: params.resolution,
    },
  });
}

export async function fetchPriceEstimate(
  body: PriceEstimateParams,
): Promise<PriceEstimateResponse> {
  return apiFetch<PriceEstimateResponse>('/v1/intel/price-estimate', {
    method: 'GET',
    query: {
      modeKey: body.modeKey ?? body.mode,
      categoryKey: body.categoryKey,
      listingType: body.listingType,
      askingPriceInr: body.askingPriceInr,
      lat: body.lat ?? body.point?.lat,
      lng: body.lng ?? body.point?.lng,
      localityId: body.localityId,
      district: body.district,
      radiusKm: body.radiusKm,
      windowDays: body.windowDays,
      areaSqft: body.areaSqft,
      areaCent: body.areaCent,
      areaAcre: body.areaAcre,
      odometerKm: body.odometerKm,
    },
  });
}

export async function fetchPriceTrend(
  params: PriceTrendParams,
): Promise<PriceTrendResponse> {
  return apiFetch<PriceTrendResponse>('/v1/intel/price-trend', {
    method: 'GET',
    query: {
      categoryKey: params.categoryKey,
      listingType: params.listingType,
      district: params.district,
      localityId: params.localityId,
      months: params.months,
      granularity: params.granularity,
    },
  });
}

// ============================================================================
// Typed Browser Helpers — Trust, Reports, Blocks & Moderation Appeals
// ============================================================================

export type ReportReason =
  | 'SCAM'
  | 'PROHIBITED_ITEM'
  | 'OFFENSIVE'
  | 'MISLEADING'
  | 'WRONG_CATEGORY'
  | 'DUPLICATE'
  | 'ALREADY_SOLD'
  | 'OTHER';

export type ReportTargetType = 'LISTING' | 'USER' | 'MESSAGE';

export interface SubmitUserReportBody {
  readonly targetType: ReportTargetType;
  readonly targetId: string;
  readonly reason: ReportReason;
  readonly details?: string;
}

export interface SubmitUserReportResponse {
  readonly reportId: string;
  readonly targetType?: ReportTargetType;
  readonly targetId?: string;
  readonly reason?: ReportReason;
  readonly status: string;
  readonly createdAt?: string;
  readonly quarantined?: boolean;
}

export interface BlockUserResponse {
  readonly blockedUserId: string;
  readonly blocked: boolean;
}

export interface SubmitModerationAppealBody {
  readonly moderationActionId: string;
  readonly reasonText: string;
  readonly evidenceMediaIds?: readonly string[];
}

export async function submitUserReport(
  body: SubmitUserReportBody,
): Promise<SubmitUserReportResponse> {
  const trimmedDetails = body.details?.trim();
  return apiFetch<SubmitUserReportResponse>('/v1/reports', {
    method: 'POST',
    body: {
      targetType: body.targetType,
      targetId: body.targetId,
      reason: body.reason,
      ...(trimmedDetails ? { details: trimmedDetails } : {}),
    },
  });
}

export async function blockUser(
  userId: string,
  reason?: string,
): Promise<BlockUserResponse> {
  const trimmedReason = reason?.trim();
  return apiFetch<BlockUserResponse>(
    `/v1/users/${encodeURIComponent(userId)}/block`,
    {
      method: 'POST',
      ...(trimmedReason ? { body: { reason: trimmedReason } } : {}),
    },
  );
}

export async function fetchMyAppeals(): Promise<ModerationAppealDto[]> {
  return apiFetch<ModerationAppealDto[]>('/v1/me/appeals', {
    method: 'GET',
  });
}

export async function submitModerationAppeal(
  body: SubmitModerationAppealBody,
): Promise<ModerationAppealDto> {
  return apiFetch<ModerationAppealDto>('/v1/me/appeals', {
    method: 'POST',
    body: {
      moderationActionId: body.moderationActionId,
      reasonText: body.reasonText.trim(),
      ...(body.evidenceMediaIds && body.evidenceMediaIds.length > 0
        ? { evidenceMediaIds: [...body.evidenceMediaIds] }
        : {}),
    },
  });
}

// ============================================================================
// Typed Browser Helpers — Partner Dealer Discovery & Authorized Catalog Sync
// ============================================================================

export type DealerLeadStage =
  | 'DISCOVERED'
  | 'CONTACTED'
  | 'CONSENTED'
  | 'LIVE_SYNCING'
  | 'REJECTED';

export type DealerCatalogSourceType =
  | 'GOOGLE_SHEET'
  | 'CSV'
  | 'WHATSAPP_BATCH'
  | 'OWN_WEBSITE_FEED'
  | 'API_PUSH';

export interface DealerLeadDto {
  readonly id: string;
  readonly district: string;
  readonly state: string;
  readonly name: string;
  readonly locality: string | null;
  readonly address: string | null;
  readonly lat: number | null;
  readonly lng: number | null;
  readonly phone: string | null;
  readonly websiteUrl: string | null;
  readonly source: string;
  readonly externalRef: string | null;
  readonly stage: string;
  readonly linkedUserId: string | null;
  readonly notes: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DealerCatalogSourceDto {
  readonly id: string;
  readonly dealerUserId: string;
  readonly dealerLeadId: string | null;
  readonly name: string;
  readonly sourceType: DealerCatalogSourceType | string;
  readonly sourceUrl: string | null;
  readonly consentAcceptedAt: string;
  readonly syncIntervalHours: number;
  readonly lastSyncedAt: string | null;
  readonly lastSyncStatus: string | null;
  readonly lastSyncSummary: Readonly<Record<string, unknown>> | null;
  readonly activeCarsCount: number;
  readonly enabled: boolean;
  readonly createdAt: string;
}

export interface DiscoverPartnerDealersResponse {
  readonly district: string;
  readonly discoveredCount: number;
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly items: readonly DealerLeadDto[];
}

export interface FetchPartnerLeadsResponse {
  readonly items: readonly DealerLeadDto[];
  readonly summary: Readonly<Record<string, number>>;
}

export interface FetchPartnerCatalogSourcesResponse {
  readonly items: readonly DealerCatalogSourceDto[];
}

export interface SyncPartnerCatalogSourceResponse {
  readonly sourceId: string;
  readonly createdCount: number;
  readonly updatedCount: number;
  readonly autoSoldCount: number;
  readonly skippedCount: number;
  readonly errors: readonly {
    readonly sku: string;
    readonly reason: string;
  }[];
}

export interface ParsedWhatsappCarStockItem {
  readonly externalSku: string;
  readonly title: string;
  readonly brand?: string;
  readonly model?: string;
  readonly year?: number;
  readonly fuelType?: string;
  readonly transmission?: string;
  readonly odometerKm?: number;
  readonly priceInr: number;
  readonly locality?: string;
  readonly registrationCode?: string;
}

export interface ParseWhatsappCarStockResponse {
  readonly items: readonly ParsedWhatsappCarStockItem[];
  readonly engine?: 'ai_gemini' | 'deterministic_fallback';
  readonly warnings?: readonly string[];
}

export async function discoverPartnerDealers(body: {
  readonly district: string;
  readonly state?: string;
}): Promise<DiscoverPartnerDealersResponse> {
  return apiFetch<DiscoverPartnerDealersResponse>('/v1/admin/partners/discover', {
    method: 'POST',
    timeoutMs: 30000,
    body: {
      district: body.district,
      ...(body.state ? { state: body.state } : {}),
    },
  });
}

export async function fetchPartnerLeads(params?: {
  readonly district?: string;
  readonly stage?: string;
  readonly q?: string;
}): Promise<FetchPartnerLeadsResponse> {
  return apiFetch<FetchPartnerLeadsResponse>('/v1/admin/partners/leads', {
    method: 'GET',
    query: {
      district: params?.district,
      stage: params?.stage,
      q: params?.q,
      limit: 2000,
    },
  });
}

export async function updatePartnerLead(
  id: string,
  body: {
    readonly stage?: string;
    readonly notes?: string;
    readonly phone?: string | null;
    readonly websiteUrl?: string;
  },
): Promise<DealerLeadDto> {
  return apiFetch<DealerLeadDto>(
    `/v1/admin/partners/leads/${encodeURIComponent(id)}`,
    {
      method: 'PATCH',
      body: {
        ...(body.stage !== undefined ? { stage: body.stage } : {}),
        ...(body.notes !== undefined ? { notes: body.notes } : {}),
        ...(body.phone !== undefined ? { phone: body.phone } : {}),
        ...(body.websiteUrl !== undefined ? { websiteUrl: body.websiteUrl } : {}),
      },
    },
  );
}

export async function fetchPartnerCatalogSources(): Promise<FetchPartnerCatalogSourcesResponse> {
  return apiFetch<FetchPartnerCatalogSourcesResponse>('/v1/partners/sources', {
    method: 'GET',
  });
}

export async function createPartnerCatalogSource(body: {
  readonly name: string;
  readonly sourceType: DealerCatalogSourceType;
  readonly sourceUrl?: string;
  readonly consentAccepted: boolean;
  readonly dealerLeadId?: string;
  readonly syncIntervalHours?: number;
}): Promise<DealerCatalogSourceDto> {
  return apiFetch<DealerCatalogSourceDto>('/v1/partners/sources', {
    method: 'POST',
    body: {
      name: body.name,
      sourceType: body.sourceType,
      consentAccepted: body.consentAccepted,
      ...(body.sourceUrl ? { sourceUrl: body.sourceUrl } : {}),
      ...(body.dealerLeadId ? { dealerLeadId: body.dealerLeadId } : {}),
      ...(body.syncIntervalHours !== undefined
        ? { syncIntervalHours: body.syncIntervalHours }
        : {}),
    },
  });
}

export async function syncPartnerCatalogSource(
  sourceId: string,
  body?: {
    readonly csvText?: string;
    readonly whatsappText?: string;
    readonly items?: Record<string, unknown>[];
    readonly publishImmediately?: boolean;
    readonly useAi?: boolean;
  },
): Promise<SyncPartnerCatalogSourceResponse> {
  return apiFetch<SyncPartnerCatalogSourceResponse>(
    `/v1/partners/sources/${encodeURIComponent(sourceId)}/sync`,
    {
      method: 'POST',
      timeoutMs: 30000,
      body: body ?? {},
    },
  );
}

export async function parseWhatsappCarStock(
  text: string,
  options?: {
    readonly useAi?: boolean;
    readonly formatHint?: 'WHATSAPP' | 'CSV' | 'AUTO';
    readonly defaultLocality?: string;
  },
): Promise<ParseWhatsappCarStockResponse> {
  return apiFetch<ParseWhatsappCarStockResponse>('/v1/partners/whatsapp-parse', {
    method: 'POST',
    timeoutMs: 30000,
    body: {
      text,
      ...(options?.useAi !== undefined ? { useAi: options.useAi } : {}),
      ...(options?.formatHint ? { formatHint: options.formatHint } : {}),
      ...(options?.defaultLocality ? { defaultLocality: options.defaultLocality } : {}),
    },
  });
}

// ============================================================================
// Typed Browser Helpers — Support & App Feedback
// ============================================================================

export type AppFeedbackCategory = 'BUG' | 'IDEA' | 'PRAISE' | 'OTHER';

export type AppFeedbackPlatform = 'android' | 'web' | 'ios';

export interface SubmitAppFeedbackBody {
  readonly category: AppFeedbackCategory;
  readonly rating?: number;
  readonly message: string;
  readonly appVersion?: string;
  readonly platform?: AppFeedbackPlatform;
  readonly locale?: string;
}

export interface SubmitAppFeedbackResponse {
  readonly id?: string;
  readonly status?: string;
  readonly createdAt?: string;
  readonly [key: string]: unknown;
}

export async function submitAppFeedback(
  body: SubmitAppFeedbackBody,
): Promise<SubmitAppFeedbackResponse> {
  const trimmedMessage = body.message.trim();
  return apiFetch<SubmitAppFeedbackResponse>('/v1/app-feedback', {
    method: 'POST',
    body: {
      category: body.category,
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
      message: trimmedMessage,
      ...(body.appVersion ? { appVersion: body.appVersion } : {}),
      ...(body.platform ? { platform: body.platform } : {}),
      ...(body.locale ? { locale: body.locale } : {}),
    },
  });
}

