import { SAVED_SEARCH_LIMITS, SEARCH_RADIUS_KM } from '@sellox/config';
import type {
  AlertFrequency,
  ListingStatus,
  NotificationType,
  QuotaTier,
  UserStatus,
} from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import { createDomainEvent, type DomainEvent } from '../events/DomainEvent.js';
import { detectPriceDropAlert } from '../guards/listingGuards.js';
import { assertValidCoordinates } from '../guards/locationPrivacy.js';
import {
  assertActiveUser,
  assertValidClock,
  createTransitionResult,
  resolveActor,
  type MachineContext,
  type TransitionResult,
} from './types.js';

/** Fixed `Asia/Kolkata` (`IST`, `UTC+05:30`) offset in milliseconds (`00 D-23`). */
export const IST_UTC_OFFSET_MS = (5 * 60 + 30) * 60_000;
const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export const DEFAULT_QUIET_HOURS_START_IST = 22;
export const DEFAULT_QUIET_HOURS_END_IST = 7;
export const DEFAULT_DIGEST_SEND_HOUR_IST = 8;

/**
 * Notifications that bypass quiet hours (`10 §11.1`).
 */
export const IMMEDIATE_BYPASS_NOTIFICATION_TYPES: ReadonlySet<NotificationType> = new Set<NotificationType>([
  'NEW_MESSAGE',
  'OFFER_RECEIVED',
  'OFFER_UPDATED',
  'VISIT_REQUESTED',
  'VISIT_UPDATED',
  'VISIT_REMINDER',
  'LISTING_REJECTED',
  'AGENT_ACTION_PENDING',
  'SAFETY_ALERT',
]);

export type GeoJsonRingCoordinate = readonly [lng: number, lat: number];

export interface GeoJsonPolygonArea {
  readonly type: 'Polygon';
  readonly coordinates: readonly (readonly GeoJsonRingCoordinate[])[];
}

export type SavedSearchDerivedState =
  | 'ACTIVE_INSTANT'
  | 'ACTIVE_DIGEST'
  | 'MUTED_OFF'
  | 'PAUSED'
  | 'DELETED';

export interface SavedSearchSnapshot {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly modeKey: string;
  readonly categoryKey: string | null;
  readonly filters: Readonly<Record<string, unknown>>;
  readonly centerLat: number | null;
  readonly centerLng: number | null;
  readonly radiusKm: number | null;
  readonly polygon: GeoJsonPolygonArea | null;
  readonly alertFrequency: AlertFrequency;
  readonly isPaused: boolean;
  readonly lastMatchedAt: Date | null;
  readonly lastDigestAt: Date | null;
  readonly deletedAt: Date | null;
  readonly createdAt: Date;
}

export interface WatchSnapshot {
  readonly id: string;
  readonly userId: string;
  readonly listingId: string;
  readonly priceAtWatchInr: number;
  /**
   * Running alert baseline (`10 §10.3–10.4`): initialized to `priceAtWatchInr`
   * and reset downward whenever a `>= 5%` `PRICE_DROP` notification triggers.
   */
  readonly alertBaselinePriceInr: number;
  readonly notifyOnPriceDrop: boolean;
  readonly createdAt: Date;
}

export type AlertSideEffect =
  | {
      readonly kind: 'RECORD_SAVED_SEARCH_MATCH';
      readonly savedSearchId: string;
      readonly listingId: string;
    }
  | {
      readonly kind: 'ENQUEUE_NOTIFICATION';
      readonly userId: string;
      readonly notificationType: Extract<NotificationType, 'NEW_MATCH' | 'PRICE_DROP'>;
      readonly dedupKey: string;
      readonly collapseKey: string;
      readonly delayMs: number;
    }
  | {
      readonly kind: 'QUEUE_FOR_DIGEST';
      readonly savedSearchId: string;
      readonly listingId: string;
      readonly frequency: Extract<AlertFrequency, 'DAILY' | 'WEEKLY'>;
      readonly nextDigestAt: string;
    };

export interface CreateSavedSearchInput {
  readonly id: string;
  readonly userId: string;
  readonly name: string;
  readonly modeKey?: string;
  readonly categoryKey?: string | null;
  readonly filters?: Readonly<Record<string, unknown>>;
  readonly centerLat?: number | null;
  readonly centerLng?: number | null;
  readonly radiusKm?: number | null;
  readonly polygon?: GeoJsonPolygonArea | null;
  readonly alertFrequency?: AlertFrequency;
  readonly activeSavedSearchCount: number;
  readonly quotaTier?: QuotaTier;
}

export type SavedSearchCommand =
  | {
      readonly type: 'UPDATE';
      readonly name?: string;
      readonly alertFrequency?: AlertFrequency;
      readonly filters?: Readonly<Record<string, unknown>>;
      readonly centerLat?: number | null;
      readonly centerLng?: number | null;
      readonly radiusKm?: number | null;
      readonly polygon?: GeoJsonPolygonArea | null;
    }
  | {
      readonly type: 'PAUSE';
    }
  | {
      readonly type: 'RESUME';
      readonly activeSavedSearchCount?: number;
      readonly quotaTier?: QuotaTier;
    }
  | {
      readonly type: 'MATCH_LISTING';
      readonly listingId: string;
      readonly listingSellerId: string;
      readonly ownerStatus?: UserStatus;
      readonly isBlocked?: boolean;
      readonly alreadyMatched?: boolean;
      readonly quietHours?: QuietHoursConfig;
    }
  | {
      readonly type: 'MARK_DIGEST_SENT';
    }
  | {
      readonly type: 'DELETE';
    };

export interface QuietHoursConfig {
  readonly enabled: boolean;
  /** Hour in `0..23` IST (`Asia/Kolkata`). Defaults to `22` (`22:00 IST`). */
  readonly startHourIst?: number;
  /** Hour in `0..23` IST (`Asia/Kolkata`). Defaults to `7` (`07:00 IST`). */
  readonly endHourIst?: number;
}

export interface QuietHoursScheduleEvaluation {
  readonly deferPush: boolean;
  readonly bypassQuietHours: boolean;
  readonly istHour: number;
  readonly delayMs: number;
  readonly scheduledSendAt: Date;
}

/**
 * Resolves per-tier saved-search cap (`25` Free / `100` Pro per `DEC-001 REC-02`).
 */
export function resolveSavedSearchLimit(params: {
  readonly quotaTier?: QuotaTier;
  readonly isPro?: boolean;
}): number {
  return params.quotaTier === 'PRO' || params.isPro === true
    ? SAVED_SEARCH_LIMITS.PRO
    : SAVED_SEARCH_LIMITS.FREE;
}

/**
 * Pure guard enforcing `SavedSearch` quota (`25` Free / `100` Pro per `DEC-001`).
 */
export function assertSavedSearchQuotaAvailable(params: {
  readonly activeSavedSearchCount: number;
  readonly quotaTier?: QuotaTier;
  readonly isPro?: boolean;
}): number {
  const limit = resolveSavedSearchLimit(params);
  if (params.activeSavedSearchCount >= limit) {
    throw DomainError.quotaExceeded(
      `Saved search quota (${limit}) reached; delete an unused saved search or upgrade to Pro`,
    );
  }
  return limit;
}

/**
 * Validates that a `GeoJsonPolygonArea` has a closed exterior ring (`>= 4` vertices, `>= 3` distinct)
 * with valid WGS84 `[lng, lat]` coordinates (`00 D-22`).
 */
export function assertValidSavedSearchPolygon(polygon: GeoJsonPolygonArea): void {
  if (polygon.type !== 'Polygon' || !Array.isArray(polygon.coordinates) || polygon.coordinates.length === 0) {
    throw DomainError.validation('Saved search polygon must be a non-empty GeoJSON Polygon', [
      { field: 'polygon', issue: 'invalid_geojson', message: 'Valid GeoJSON Polygon is required' },
    ]);
  }

  const outerRing = polygon.coordinates[0];
  if (!outerRing || outerRing.length < 4) {
    throw DomainError.validation('Polygon exterior ring must contain at least 4 coordinate pairs', [
      { field: 'polygon.coordinates', issue: 'too_few_vertices', message: 'Polygon requires >= 4 ring points' },
    ]);
  }

  const distinctVertices = new Set<string>();
  for (let i = 0; i < outerRing.length; i += 1) {
    const pt = outerRing[i];
    if (!pt || pt.length < 2) {
      throw DomainError.validation(`Invalid coordinate pair at polygon index ${i}`);
    }
    const [lng, lat] = pt;
    assertValidCoordinates(lat, lng, `polygon.coordinates[0][${i}]`);
    distinctVertices.add(`${lng.toFixed(7)},${lat.toFixed(7)}`);
  }

  const first = outerRing[0];
  const last = outerRing[outerRing.length - 1];
  if (!first || !last || first[0] !== last[0] || first[1] !== last[1]) {
    throw DomainError.validation('Polygon exterior ring must be closed (first coordinate === last coordinate)', [
      { field: 'polygon.coordinates', issue: 'ring_not_closed', message: 'Polygon ring must be closed' },
    ]);
  }

  if (distinctVertices.size < 3) {
    throw DomainError.validation('Polygon must contain at least 3 distinct vertices', [
      { field: 'polygon.coordinates', issue: 'degenerate_polygon', message: 'Polygon cannot be collinear/degenerate' },
    ]);
  }
}

/**
 * Validates that a `SavedSearch` defines EITHER a valid `(centerLat, centerLng, radiusKm in 1..50)`
 * OR a valid `GeoJsonPolygonArea` (`10 §10.3`, `DEC-001 PCC-08`).
 */
export function assertValidSavedSearchArea(area: {
  readonly centerLat?: number | null;
  readonly centerLng?: number | null;
  readonly radiusKm?: number | null;
  readonly polygon?: GeoJsonPolygonArea | null;
}): void {
  const hasPolygon = area.polygon !== undefined && area.polygon !== null;
  const hasCenterAndRadius =
    area.centerLat !== undefined &&
    area.centerLat !== null &&
    area.centerLng !== undefined &&
    area.centerLng !== null &&
    area.radiusKm !== undefined &&
    area.radiusKm !== null;

  if (!hasPolygon && !hasCenterAndRadius) {
    throw DomainError.validation(
      'Saved search requires either (centerLat, centerLng, radiusKm) or a valid polygon',
      [
        {
          field: 'area',
          issue: 'missing_spatial_area',
          message: 'Provide center + radiusKm (1..50 km) or a GeoJSON polygon',
        },
      ],
    );
  }

  if (hasPolygon && area.polygon) {
    assertValidSavedSearchPolygon(area.polygon);
  }

  if (hasCenterAndRadius) {
    assertValidCoordinates(area.centerLat!, area.centerLng!, 'center');
    const r = area.radiusKm!;
    if (!Number.isFinite(r) || r < SEARCH_RADIUS_KM.MIN || r > SEARCH_RADIUS_KM.MAX) {
      throw DomainError.validation(
        `Saved search radiusKm must be between ${SEARCH_RADIUS_KM.MIN} and ${SEARCH_RADIUS_KM.MAX} km`,
        [
          {
            field: 'radiusKm',
            issue: 'out_of_range',
            message: `radiusKm must be within ${SEARCH_RADIUS_KM.MIN}..${SEARCH_RADIUS_KM.MAX} km`,
          },
        ],
      );
    }
  }
}

/**
 * Derives conceptual `SavedSearch` lifecycle state (`10 §10.2`).
 */
export function deriveSavedSearchState(
  savedSearch: Pick<SavedSearchSnapshot, 'alertFrequency' | 'isPaused' | 'deletedAt'>,
): SavedSearchDerivedState {
  if (savedSearch.deletedAt !== null) {
    return 'DELETED';
  }
  if (savedSearch.isPaused) {
    return 'PAUSED';
  }
  if (savedSearch.alertFrequency === 'OFF') {
    return 'MUTED_OFF';
  }
  if (savedSearch.alertFrequency === 'INSTANT') {
    return 'ACTIVE_INSTANT';
  }
  return 'ACTIVE_DIGEST';
}

/**
 * Returns `true` when `notificationType` bypasses `Asia/Kolkata` quiet hours (`10 §11.1`).
 */
export function doesNotificationBypassQuietHours(notificationType: NotificationType): boolean {
  return IMMEDIATE_BYPASS_NOTIFICATION_TYPES.has(notificationType);
}

/**
 * Pure `Asia/Kolkata` (`22:00–07:00 IST`) quiet-hours push deferral evaluator (`10 §11.1–11.4`).
 *
 * Strictly independent of the host process `TZ` environment variable: computes IST directly
 * from `now` (`UTC + 05:30`).
 */
export function evaluateQuietHoursPushSchedule(params: {
  readonly now: Date;
  readonly notificationType: NotificationType;
  readonly quietHours?: QuietHoursConfig;
}): QuietHoursScheduleEvaluation {
  assertValidClock(params.now);

  const startHour = params.quietHours?.startHourIst ?? DEFAULT_QUIET_HOURS_START_IST;
  const endHour = params.quietHours?.endHourIst ?? DEFAULT_QUIET_HOURS_END_IST;
  const enabled = params.quietHours?.enabled ?? true;

  if (
    !Number.isInteger(startHour) ||
    startHour < 0 ||
    startHour > 23 ||
    !Number.isInteger(endHour) ||
    endHour < 0 ||
    endHour > 23
  ) {
    throw DomainError.validation('Quiet hours startHourIst and endHourIst must be integers in 0..23');
  }

  const istInstant = new Date(params.now.getTime() + IST_UTC_OFFSET_MS);
  const istHour = istInstant.getUTCHours();
  const bypass = doesNotificationBypassQuietHours(params.notificationType);

  if (bypass || !enabled || startHour === endHour) {
    return Object.freeze({
      deferPush: false,
      bypassQuietHours: bypass,
      istHour,
      delayMs: 0,
      scheduledSendAt: params.now,
    });
  }

  const isOvernightWindow = startHour > endHour;
  const inQuietWindow = isOvernightWindow
    ? istHour >= startHour || istHour < endHour
    : istHour >= startHour && istHour < endHour;

  if (!inQuietWindow) {
    return Object.freeze({
      deferPush: false,
      bypassQuietHours: false,
      istHour,
      delayMs: 0,
      scheduledSendAt: params.now,
    });
  }

  // Compute exact UTC timestamp of the next `endHour:00:00.000 IST`
  const istMidnightMs = Date.UTC(
    istInstant.getUTCFullYear(),
    istInstant.getUTCMonth(),
    istInstant.getUTCDate(),
    0,
    0,
    0,
    0,
  );
  const addDay = isOvernightWindow && istHour >= startHour ? 1 : 0;
  const targetEndIstMs = istMidnightMs + addDay * MS_PER_DAY + endHour * MS_PER_HOUR;
  const targetEndUtcMs = targetEndIstMs - IST_UTC_OFFSET_MS;
  const delayMs = Math.max(0, targetEndUtcMs - params.now.getTime());

  return Object.freeze({
    deferPush: delayMs > 0,
    bypassQuietHours: false,
    istHour,
    delayMs,
    scheduledSendAt: new Date(params.now.getTime() + delayMs),
  });
}

/**
 * Computes the next `08:00 IST` daily or weekly digest timestamp (`10 §10.3`).
 */
export function computeNextIstDigestAt(
  now: Date,
  frequency: Extract<AlertFrequency, 'DAILY' | 'WEEKLY'>,
  targetHourIst = DEFAULT_DIGEST_SEND_HOUR_IST,
): Date {
  assertValidClock(now);
  const istInstant = new Date(now.getTime() + IST_UTC_OFFSET_MS);
  const istMidnightMs = Date.UTC(
    istInstant.getUTCFullYear(),
    istInstant.getUTCMonth(),
    istInstant.getUTCDate(),
    0,
    0,
    0,
    0,
  );

  let candidateIstMs = istMidnightMs + targetHourIst * MS_PER_HOUR;
  if (frequency === 'DAILY') {
    if (candidateIstMs <= istInstant.getTime()) {
      candidateIstMs += MS_PER_DAY;
    }
  } else {
    // WEEKLY: schedule for next Monday 08:00 IST (or +7 days if today is Monday >= 08:00 IST)
    const dayOfWeek = istInstant.getUTCDay(); // 0=Sun, 1=Mon
    const daysUntilMonday = (8 - dayOfWeek) % 7;
    candidateIstMs += daysUntilMonday * MS_PER_DAY;
    if (candidateIstMs <= istInstant.getTime()) {
      candidateIstMs += 7 * MS_PER_DAY;
    }
  }

  return new Date(candidateIstMs - IST_UTC_OFFSET_MS);
}

/**
 * Pure factory creating a `SavedSearchSnapshot` (`10 §10.3`).
 */
export function createSavedSearch(
  input: CreateSavedSearchInput,
  ctx: MachineContext,
): TransitionResult<SavedSearchSnapshot, AlertSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.userId) {
    throw DomainError.forbidden('Cannot create saved search for another user');
  }

  const trimmedName = input.name.trim();
  if (trimmedName.length === 0) {
    throw DomainError.validation('Saved search name must not be empty', [
      { field: 'name', issue: 'required', message: 'Name is required' },
    ]);
  }

  assertSavedSearchQuotaAvailable({
    activeSavedSearchCount: input.activeSavedSearchCount,
    ...(input.quotaTier !== undefined ? { quotaTier: input.quotaTier } : {}),
    ...(actor.isPro !== undefined ? { isPro: actor.isPro } : {}),
  });

  assertValidSavedSearchArea({
    ...(input.centerLat !== undefined ? { centerLat: input.centerLat } : {}),
    ...(input.centerLng !== undefined ? { centerLng: input.centerLng } : {}),
    ...(input.radiusKm !== undefined ? { radiusKm: input.radiusKm } : {}),
    ...(input.polygon !== undefined ? { polygon: input.polygon } : {}),
  });

  const snapshot: SavedSearchSnapshot = {
    id: input.id,
    userId: input.userId,
    name: trimmedName,
    modeKey: input.modeKey ?? 'all',
    categoryKey: input.categoryKey ?? null,
    filters: Object.freeze({ ...(input.filters ?? {}) }),
    centerLat: input.centerLat ?? null,
    centerLng: input.centerLng ?? null,
    radiusKm: input.radiusKm ?? null,
    polygon: input.polygon ?? null,
    alertFrequency: input.alertFrequency ?? 'INSTANT',
    isPaused: false,
    lastMatchedAt: null,
    lastDigestAt: null,
    deletedAt: null,
    createdAt: ctx.now,
  };

  return createTransitionResult({
    state: snapshot,
    events: [],
    effects: [],
  });
}

/**
 * Pure state machine transitioning `SavedSearchSnapshot` (`10 §10.2–10.3`).
 */
export function transitionSavedSearch(
  savedSearch: SavedSearchSnapshot,
  command: SavedSearchCommand,
  ctx: MachineContext,
): TransitionResult<SavedSearchSnapshot, AlertSideEffect> {
  assertValidClock(ctx.now);

  if (savedSearch.deletedAt !== null) {
    throw DomainError.invalidTransition('Deleted saved search cannot be modified');
  }

  switch (command.type) {
    case 'UPDATE': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== savedSearch.userId) {
        throw DomainError.forbidden('Only owner can update saved search');
      }

      const nextName = command.name !== undefined ? command.name.trim() : savedSearch.name;
      if (nextName.length === 0) {
        throw DomainError.validation('Saved search name must not be empty');
      }

      const nextCenterLat =
        command.centerLat !== undefined ? command.centerLat : savedSearch.centerLat;
      const nextCenterLng =
        command.centerLng !== undefined ? command.centerLng : savedSearch.centerLng;
      const nextRadiusKm =
        command.radiusKm !== undefined ? command.radiusKm : savedSearch.radiusKm;
      const nextPolygon =
        command.polygon !== undefined ? command.polygon : savedSearch.polygon;

      assertValidSavedSearchArea({
        centerLat: nextCenterLat,
        centerLng: nextCenterLng,
        radiusKm: nextRadiusKm,
        polygon: nextPolygon,
      });

      const nextState: SavedSearchSnapshot = {
        ...savedSearch,
        name: nextName,
        alertFrequency: command.alertFrequency ?? savedSearch.alertFrequency,
        filters: command.filters
          ? Object.freeze({ ...command.filters })
          : savedSearch.filters,
        centerLat: nextCenterLat,
        centerLng: nextCenterLng,
        radiusKm: nextRadiusKm,
        polygon: nextPolygon,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'PAUSE': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        const userActor = assertActiveUser(ctx);
        if (userActor.userId !== savedSearch.userId) {
          throw DomainError.forbidden('Only owner or SYSTEM_WORKER can pause saved search');
        }
      }

      const nextState: SavedSearchSnapshot = {
        ...savedSearch,
        isPaused: true,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'RESUME': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== savedSearch.userId) {
        throw DomainError.forbidden('Only owner can resume saved search');
      }
      if (!savedSearch.isPaused) {
        throw DomainError.invalidTransition('Saved search is already active');
      }

      if (command.activeSavedSearchCount !== undefined) {
        assertSavedSearchQuotaAvailable({
          activeSavedSearchCount: command.activeSavedSearchCount,
          ...(command.quotaTier !== undefined ? { quotaTier: command.quotaTier } : {}),
          ...(actor.isPro !== undefined ? { isPro: actor.isPro } : {}),
        });
      }

      const nextState: SavedSearchSnapshot = {
        ...savedSearch,
        isPaused: false,
      };

      return createTransitionResult({
        state: nextState,
        events: [],
        effects: [],
      });
    }

    case 'MATCH_LISTING': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can dispatch saved search matches');
      }

      const ownerStatus = command.ownerStatus ?? 'ACTIVE';
      if (
        savedSearch.isPaused ||
        savedSearch.alertFrequency === 'OFF' ||
        ownerStatus !== 'ACTIVE' ||
        command.listingSellerId === savedSearch.userId ||
        command.isBlocked ||
        command.alreadyMatched
      ) {
        return createTransitionResult({
          state: savedSearch,
          events: [],
          effects: [],
        });
      }

      const nextState: SavedSearchSnapshot = {
        ...savedSearch,
        lastMatchedAt: ctx.now,
      };

      const event: DomainEvent = createDomainEvent(
        'SavedSearchMatched',
        {
          savedSearchId: savedSearch.id,
          listingId: command.listingId,
        },
        {
          now: ctx.now,
          aggregateType: 'SavedSearch',
          aggregateId: savedSearch.id,
          ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
        },
      );

      const effects: AlertSideEffect[] = [
        {
          kind: 'RECORD_SAVED_SEARCH_MATCH',
          savedSearchId: savedSearch.id,
          listingId: command.listingId,
        },
      ];

      if (savedSearch.alertFrequency === 'INSTANT') {
        const schedule = evaluateQuietHoursPushSchedule({
          now: ctx.now,
          notificationType: 'NEW_MATCH',
          ...(command.quietHours !== undefined ? { quietHours: command.quietHours } : {}),
        });

        effects.push({
          kind: 'ENQUEUE_NOTIFICATION',
          userId: savedSearch.userId,
          notificationType: 'NEW_MATCH',
          dedupKey: `match:${savedSearch.id}:${command.listingId}`,
          collapseKey: `match_${savedSearch.id}`,
          delayMs: schedule.delayMs,
        });
      } else {
        const nextDigestAt = computeNextIstDigestAt(ctx.now, savedSearch.alertFrequency);
        effects.push({
          kind: 'QUEUE_FOR_DIGEST',
          savedSearchId: savedSearch.id,
          listingId: command.listingId,
          frequency: savedSearch.alertFrequency,
          nextDigestAt: nextDigestAt.toISOString(),
        });
      }

      return createTransitionResult({
        state: nextState,
        events: [event],
        effects,
      });
    }

    case 'MARK_DIGEST_SENT': {
      const actor = resolveActor(ctx);
      if (actor.kind !== 'SYSTEM_WORKER') {
        throw DomainError.forbidden('Only SYSTEM_WORKER can mark digest sent');
      }

      return createTransitionResult({
        state: {
          ...savedSearch,
          lastDigestAt: ctx.now,
        },
        events: [],
        effects: [],
      });
    }

    case 'DELETE': {
      const actor = assertActiveUser(ctx);
      if (actor.userId !== savedSearch.userId) {
        throw DomainError.forbidden('Only owner can delete saved search');
      }

      return createTransitionResult({
        state: {
          ...savedSearch,
          isPaused: true,
          deletedAt: ctx.now,
        },
        events: [],
        effects: [],
      });
    }
  }
}

/**
 * Pure factory creating a `WatchSnapshot` capturing `priceAtWatchInr` (`10 §10.3`).
 */
export function createWatch(
  input: {
    readonly id: string;
    readonly userId: string;
    readonly listingId: string;
    readonly listingSellerId: string;
    readonly listingStatus: ListingStatus;
    readonly listingPriceInr: number;
    readonly notifyOnPriceDrop?: boolean;
    readonly isBlocked?: boolean;
  },
  ctx: MachineContext,
): TransitionResult<WatchSnapshot, AlertSideEffect> {
  assertValidClock(ctx.now);
  const actor = assertActiveUser(ctx);

  if (actor.userId !== input.userId) {
    throw DomainError.forbidden('Cannot watch a listing on behalf of another user');
  }
  if (input.userId === input.listingSellerId) {
    throw DomainError.forbidden('Sellers cannot watch their own listing');
  }
  if (input.isBlocked) {
    throw DomainError.forbidden('Cannot watch listing due to an active block');
  }
  if (input.listingStatus !== 'ACTIVE' && input.listingStatus !== 'RESERVED') {
    throw DomainError.invalidTransition(
      `Cannot watch a listing in status ${input.listingStatus}`,
    );
  }

  const snapshot: WatchSnapshot = {
    id: input.id,
    userId: input.userId,
    listingId: input.listingId,
    priceAtWatchInr: input.listingPriceInr,
    alertBaselinePriceInr: input.listingPriceInr,
    notifyOnPriceDrop: input.notifyOnPriceDrop ?? true,
    createdAt: ctx.now,
  };

  const event = createDomainEvent(
    'WatchAdded',
    {
      watchId: snapshot.id,
      listingId: snapshot.listingId,
    },
    {
      now: ctx.now,
      aggregateType: 'Watch',
      aggregateId: snapshot.id,
      actorId: actor.userId,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  return createTransitionResult({
    state: snapshot,
    events: [event],
    effects: [],
  });
}

/**
 * Evaluates a `WatchSnapshot` against a listing price edit (`>= 5%` drop from BOTH `oldPriceInr`
 * and `watch.alertBaselinePriceInr`) and resets `alertBaselinePriceInr` to `newPriceInr`
 * upon triggering (`10 §10.3–10.4`).
 */
export function evaluateWatchPriceDrop(
  watch: WatchSnapshot,
  input: {
    readonly oldPriceInr: number;
    readonly newPriceInr: number;
    readonly listingStatus: ListingStatus;
    readonly ownerStatus?: UserStatus;
    readonly isBlocked?: boolean;
    readonly quietHours?: QuietHoursConfig;
  },
  ctx: MachineContext,
): TransitionResult<WatchSnapshot, AlertSideEffect> & { readonly triggered: boolean } {
  assertValidClock(ctx.now);

  const ownerStatus = input.ownerStatus ?? 'ACTIVE';
  if (
    !watch.notifyOnPriceDrop ||
    input.listingStatus !== 'ACTIVE' ||
    ownerStatus !== 'ACTIVE' ||
    input.isBlocked
  ) {
    const unchanged = createTransitionResult<WatchSnapshot, AlertSideEffect>({
      state: watch,
      events: [],
      effects: [],
    });
    return Object.freeze({ ...unchanged, triggered: false });
  }

  const dropEval = detectPriceDropAlert({
    oldPriceInr: input.oldPriceInr,
    newPriceInr: input.newPriceInr,
    baselinePriceInr: watch.alertBaselinePriceInr,
  });

  if (!dropEval.shouldAlert) {
    const unchanged = createTransitionResult<WatchSnapshot, AlertSideEffect>({
      state: watch,
      events: [],
      effects: [],
    });
    return Object.freeze({ ...unchanged, triggered: false });
  }

  const schedule = evaluateQuietHoursPushSchedule({
    now: ctx.now,
    notificationType: 'PRICE_DROP',
    ...(input.quietHours !== undefined ? { quietHours: input.quietHours } : {}),
  });

  const nextWatch: WatchSnapshot = {
    ...watch,
    alertBaselinePriceInr: dropEval.nextBaselineInr,
  };

  const event = createDomainEvent(
    'ListingPriceDropped',
    {
      listingId: watch.listingId,
      oldPriceInr: input.oldPriceInr,
      newPriceInr: input.newPriceInr,
    },
    {
      now: ctx.now,
      aggregateType: 'Watch',
      aggregateId: watch.id,
      ...(ctx.requestId !== undefined ? { requestId: ctx.requestId } : {}),
    },
  );

  const result = createTransitionResult<WatchSnapshot, AlertSideEffect>({
    state: nextWatch,
    events: [event],
    effects: [
      {
        kind: 'ENQUEUE_NOTIFICATION',
        userId: watch.userId,
        notificationType: 'PRICE_DROP',
        dedupKey: `price_drop:${watch.listingId}:${input.newPriceInr}`,
        collapseKey: `price_${watch.listingId}`,
        delayMs: schedule.delayMs,
      },
    ],
  });

  return Object.freeze({ ...result, triggered: true });
}

