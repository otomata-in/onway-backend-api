import type { AlertFrequency, ListingStatus, QuotaTier } from '@sellox/contracts';
import { DomainError } from '../errors/DomainError.js';
import type { DomainEvent } from '../events/DomainEvent.js';
import {
  createSavedSearch,
  createWatch,
  transitionSavedSearch,
  type GeoJsonPolygonArea,
  type SavedSearchSnapshot,
  type WatchSnapshot,
} from '../machines/alertMachine.js';
import type { MachineContext } from '../machines/types.js';

export interface WatchListingContext {
  readonly id: string;
  readonly sellerId: string;
  readonly status: ListingStatus;
  readonly priceInr: number;
}

export interface AddWatchServiceInput {
  readonly userId: string;
  readonly listingId: string;
  readonly notifyOnPriceDrop?: boolean;
}

export interface CreateSavedSearchServiceInput {
  readonly id?: string;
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
  readonly quotaTier?: QuotaTier;
}

export interface UpdateSavedSearchServiceInput {
  readonly savedSearchId: string;
  readonly name?: string;
  readonly alertFrequency?: AlertFrequency;
  readonly filters?: Readonly<Record<string, unknown>>;
  readonly centerLat?: number | null;
  readonly centerLng?: number | null;
  readonly radiusKm?: number | null;
  readonly polygon?: GeoJsonPolygonArea | null;
}

export interface AlertTx {
  findListingForWatch(listingId: string): Promise<WatchListingContext | null>;
  hasActiveBlockBetween(userA: string, userB: string): Promise<boolean>;
  findWatch(userId: string, listingId: string): Promise<WatchSnapshot | null>;
  createWatch(snapshot: WatchSnapshot): Promise<WatchSnapshot>;
  deleteWatch(userId: string, listingId: string): Promise<boolean>;
  incrementListingSavesCount(listingId: string, delta: 1 | -1): Promise<void>;
  countActiveSavedSearches(userId: string): Promise<number>;
  findSavedSearchById(savedSearchId: string): Promise<SavedSearchSnapshot | null>;
  createSavedSearch(snapshot: SavedSearchSnapshot): Promise<SavedSearchSnapshot>;
  updateSavedSearch(snapshot: SavedSearchSnapshot): Promise<SavedSearchSnapshot>;
}

export interface AlertRepository {
  runInTransaction<T>(fn: (tx: AlertTx) => Promise<T>): Promise<T>;
}

export interface AlertServiceDeps {
  readonly repo: AlertRepository;
  readonly generateId?: () => string;
}

function defaultId(): string {
  return globalThis.crypto.randomUUID();
}

/**
 * Watchlist & SavedSearch Mutation Service (`P1-DOM-03`, `DEC-001 REC-02`: `25` Free / `100` Pro).
 */
export class AlertService {
  private readonly repo: AlertRepository;
  private readonly generateId: () => string;

  constructor(deps: AlertServiceDeps) {
    this.repo = deps.repo;
    this.generateId = deps.generateId ?? defaultId;
  }

  public addWatch(
    input: AddWatchServiceInput,
    ctx: MachineContext,
  ): Promise<{ readonly watch: WatchSnapshot; readonly created: boolean; readonly events: readonly DomainEvent[] }> {
    return this.repo.runInTransaction(async (tx) => {
      const existing = await tx.findWatch(input.userId, input.listingId);
      if (existing) {
        return { watch: existing, created: false, events: [] };
      }

      const listing = await tx.findListingForWatch(input.listingId);
      if (!listing) {
        throw DomainError.notFound(`Listing "${input.listingId}" not found`);
      }

      const isBlocked = await tx.hasActiveBlockBetween(input.userId, listing.sellerId);
      const transition = createWatch(
        {
          id: `${input.userId}:${input.listingId}`,
          userId: input.userId,
          listingId: listing.id,
          listingSellerId: listing.sellerId,
          listingStatus: listing.status,
          listingPriceInr: listing.priceInr,
          ...(input.notifyOnPriceDrop !== undefined
            ? { notifyOnPriceDrop: input.notifyOnPriceDrop }
            : {}),
          isBlocked,
        },
        ctx,
      );

      const saved = await tx.createWatch(transition.state);
      await tx.incrementListingSavesCount(listing.id, 1);

      return {
        watch: saved,
        created: true,
        events: transition.events,
      };
    });
  }

  public removeWatch(
    userId: string,
    listingId: string,
    ctx: MachineContext,
  ): Promise<{ readonly removed: boolean }> {
    const actorId = ctx.actor?.userId ?? ctx.actorId;
    if (actorId !== userId) {
      return Promise.reject(DomainError.forbidden('Cannot remove watch for another user'));
    }

    return this.repo.runInTransaction(async (tx) => {
      const removed = await tx.deleteWatch(userId, listingId);
      if (removed) {
        await tx.incrementListingSavesCount(listingId, -1);
      }
      return { removed };
    });
  }

  public createSavedSearch(
    input: CreateSavedSearchServiceInput,
    ctx: MachineContext,
  ): Promise<SavedSearchSnapshot> {
    return this.repo.runInTransaction(async (tx) => {
      const activeSavedSearchCount = await tx.countActiveSavedSearches(input.userId);
      const transition = createSavedSearch(
        {
          id: input.id ?? this.generateId(),
          userId: input.userId,
          name: input.name,
          ...(input.modeKey !== undefined ? { modeKey: input.modeKey } : {}),
          ...(input.categoryKey !== undefined ? { categoryKey: input.categoryKey } : {}),
          ...(input.filters !== undefined ? { filters: input.filters } : {}),
          ...(input.centerLat !== undefined ? { centerLat: input.centerLat } : {}),
          ...(input.centerLng !== undefined ? { centerLng: input.centerLng } : {}),
          ...(input.radiusKm !== undefined ? { radiusKm: input.radiusKm } : {}),
          ...(input.polygon !== undefined ? { polygon: input.polygon } : {}),
          ...(input.alertFrequency !== undefined
            ? { alertFrequency: input.alertFrequency }
            : {}),
          activeSavedSearchCount,
          ...(input.quotaTier !== undefined ? { quotaTier: input.quotaTier } : {}),
        },
        ctx,
      );

      return tx.createSavedSearch(transition.state);
    });
  }

  public updateSavedSearch(
    input: UpdateSavedSearchServiceInput,
    ctx: MachineContext,
  ): Promise<SavedSearchSnapshot> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findSavedSearchById(input.savedSearchId);
      if (!current) {
        throw DomainError.notFound(`Saved search "${input.savedSearchId}" not found`);
      }

      const transition = transitionSavedSearch(
        current,
        {
          type: 'UPDATE',
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.alertFrequency !== undefined
            ? { alertFrequency: input.alertFrequency }
            : {}),
          ...(input.filters !== undefined ? { filters: input.filters } : {}),
          ...(input.centerLat !== undefined ? { centerLat: input.centerLat } : {}),
          ...(input.centerLng !== undefined ? { centerLng: input.centerLng } : {}),
          ...(input.radiusKm !== undefined ? { radiusKm: input.radiusKm } : {}),
          ...(input.polygon !== undefined ? { polygon: input.polygon } : {}),
        },
        ctx,
      );

      return tx.updateSavedSearch(transition.state);
    });
  }

  public pauseSavedSearch(
    savedSearchId: string,
    ctx: MachineContext,
  ): Promise<SavedSearchSnapshot> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findSavedSearchById(savedSearchId);
      if (!current) {
        throw DomainError.notFound(`Saved search "${savedSearchId}" not found`);
      }
      const transition = transitionSavedSearch(current, { type: 'PAUSE' }, ctx);
      return tx.updateSavedSearch(transition.state);
    });
  }

  public resumeSavedSearch(
    savedSearchId: string,
    ctx: MachineContext,
    quotaTier?: QuotaTier,
  ): Promise<SavedSearchSnapshot> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findSavedSearchById(savedSearchId);
      if (!current) {
        throw DomainError.notFound(`Saved search "${savedSearchId}" not found`);
      }
      const activeSavedSearchCount = await tx.countActiveSavedSearches(current.userId);
      const transition = transitionSavedSearch(
        current,
        {
          type: 'RESUME',
          activeSavedSearchCount,
          ...(quotaTier !== undefined ? { quotaTier } : {}),
        },
        ctx,
      );
      return tx.updateSavedSearch(transition.state);
    });
  }

  public deleteSavedSearch(
    savedSearchId: string,
    ctx: MachineContext,
  ): Promise<SavedSearchSnapshot> {
    return this.repo.runInTransaction(async (tx) => {
      const current = await tx.findSavedSearchById(savedSearchId);
      if (!current) {
        throw DomainError.notFound(`Saved search "${savedSearchId}" not found`);
      }
      const transition = transitionSavedSearch(current, { type: 'DELETE' }, ctx);
      return tx.updateSavedSearch(transition.state);
    });
  }
}
