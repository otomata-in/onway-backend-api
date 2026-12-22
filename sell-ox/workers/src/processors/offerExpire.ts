import { type Logger, TTLS } from '@sellox/config';
import {
  type OfferExpireJobPayload,
  OfferExpireJobPayloadSchema,
  RT_SERVER_EVENTS,
} from '@sellox/contracts/core';
import type { RealtimeSocketEmitter } from '../lib/socket-emitter.js';

/** Canonical offer expiry TTL (`48h`, `00 §14`). */
export const OFFER_DEFAULT_TTL_HOURS = TTLS.OFFER_HOURS;
export const OFFER_EXPIRE_DEFAULT_BATCH_LIMIT = 500 as const;

export interface ExpiringOfferRow {
  readonly id: string;
  readonly conversationId: string;
  readonly listingId: string | null;
  readonly senderId: string;
  readonly amountInr: number;
  readonly note: string | null;
  readonly counterOfId: string | null;
  readonly expiresAt: Date;
  readonly createdAt: Date;
}

export interface OfferExpireRepository {
  findOfferById?(offerId: string): Promise<ExpiringOfferRow | null>;
  findPastDuePendingOffers(params: {
    readonly now: Date;
    readonly cutoff: Date;
    readonly limit: number;
  }): Promise<readonly ExpiringOfferRow[]>;
  /**
   * Transitions a `PENDING` offer to `EXPIRED` via optimistic CAS.
   * Returns `true` if transitioned, `false` if already answered/expired.
   */
  expirePendingOfferCas(params: {
    readonly offerId: string;
    readonly now: Date;
  }): Promise<boolean>;
}

export interface OfferExpireDeps {
  readonly repo: OfferExpireRepository;
  readonly socketEmitter?: RealtimeSocketEmitter;
  readonly batchLimit?: number;
  readonly logger?: Logger;
  readonly now?: () => Date;
}

export interface OfferExpireResult {
  readonly mode: 'SINGLE' | 'SWEEP';
  readonly checkedCount: number;
  readonly expiredCount: number;
  readonly skippedCount: number;
  readonly socketEventsEmitted: number;
}

/**
 * BullMQ processor for `offer.expire` (`P2-WRK-05`, `00 §10`, `00 §14`).
 *
 * Sweeps past-due `PENDING` offers (`expiresAt <= now` or older than `48h`) and
 * supports delayed single-offer expiration jobs, transitioning via optimistic CAS
 * and emitting `offer:updated` to the conversation room.
 */
export async function processOfferExpireJob(
  rawPayload: OfferExpireJobPayload,
  deps: OfferExpireDeps,
): Promise<OfferExpireResult> {
  const payload = OfferExpireJobPayloadSchema.parse(rawPayload);
  const now = deps.now ? deps.now() : new Date();
  const cutoff = new Date(now.getTime() - OFFER_DEFAULT_TTL_HOURS * 3_600_000);
  const limit = deps.batchLimit ?? OFFER_EXPIRE_DEFAULT_BATCH_LIMIT;

  let mode: 'SINGLE' | 'SWEEP' = 'SWEEP';
  let candidates: readonly ExpiringOfferRow[] = [];

  if (payload.offerId) {
    mode = 'SINGLE';
    if (deps.repo.findOfferById) {
      const offer = await deps.repo.findOfferById(payload.offerId);
      if (offer && (offer.expiresAt.getTime() <= now.getTime() || offer.createdAt.getTime() <= cutoff.getTime())) {
        candidates = [offer];
      } else {
        return {
          mode,
          checkedCount: offer ? 1 : 0,
          expiredCount: 0,
          skippedCount: 1,
          socketEventsEmitted: 0,
        };
      }
    } else {
      const transitioned = await deps.repo.expirePendingOfferCas({
        offerId: payload.offerId,
        now,
      });
      return {
        mode,
        checkedCount: 1,
        expiredCount: transitioned ? 1 : 0,
        skippedCount: transitioned ? 0 : 1,
        socketEventsEmitted: 0,
      };
    }
  } else {
    candidates = await deps.repo.findPastDuePendingOffers({ now, cutoff, limit });
  }

  let expiredCount = 0;
  let skippedCount = 0;
  let socketEventsEmitted = 0;

  for (const offer of candidates) {
    const transitioned = await deps.repo.expirePendingOfferCas({
      offerId: offer.id,
      now,
    });

    if (!transitioned) {
      skippedCount += 1;
      continue;
    }

    expiredCount += 1;

    if (deps.socketEmitter) {
      deps.socketEmitter.emitToConversation(offer.conversationId, RT_SERVER_EVENTS.OFFER_UPDATED, {
        conversationId: offer.conversationId,
        offer: {
          id: offer.id,
          conversationId: offer.conversationId,
          senderId: offer.senderId,
          amountInr: offer.amountInr,
          note: offer.note,
          status: 'EXPIRED',
          counterOfId: offer.counterOfId,
          expiresAt: offer.expiresAt.toISOString(),
          createdAt: offer.createdAt.toISOString(),
          respondedAt: now.toISOString(),
        },
      });
      socketEventsEmitted += 1;
    }
  }

  deps.logger?.info(
    {
      mode,
      checkedCount: candidates.length,
      expiredCount,
      skippedCount,
      socketEventsEmitted,
    },
    'Completed offer.expire job',
  );

  return {
    mode,
    checkedCount: candidates.length,
    expiredCount,
    skippedCount,
    socketEventsEmitted,
  };
}
