import {
  Prisma,
  type ConversationStatus,
  type DealStage,
  type ListingStatus,
  type MessageType,
  type OfferStatus,
} from '@prisma/client';
import { getPrismaClient } from '../client.js';
import type {
  ConversationInboxResult,
  ConversationInboxRow,
  DbQueryExecutor,
} from './types.js';

export const CONVERSATIONS_DEFAULT_LIMIT = 20 as const;
export const CONVERSATIONS_MAX_LIMIT = 50 as const;

export interface ConversationInboxCursorPayload {
  readonly sortTsIso: string;
  readonly id: string;
}

export interface ConversationInboxQueryInput {
  readonly userId: string;
  readonly modeKey?: string | undefined;
  readonly roleFilter?: 'ALL' | 'BUYER' | 'SELLER' | undefined;
  readonly includeArchived?: boolean | undefined;
  readonly cursor?: string | undefined;
  readonly limit?: number | undefined;
}

interface RawConversationInboxRow {
  id: string;
  status: ConversationStatus;
  deal_stage: DealStage;
  viewer_role: 'BUYER' | 'SELLER';
  unread_count: number;
  is_archived: boolean;
  is_muted: boolean;
  sort_ts: Date;
  created_at: Date;
  updated_at: Date;
  counterpart_id: string;
  counterpart_name: string;
  counterpart_avatar_url: string | null;
  counterpart_phone_verified: boolean;
  counterpart_email_verified: boolean;
  listing_id: string;
  listing_code: string;
  listing_title: string;
  listing_price_inr: number;
  listing_status: ListingStatus;
  listing_mode_key: string;
  listing_category_key: string;
  listing_locality_name: string;
  listing_thumb_url: string | null;
  last_message_id: string | null;
  last_message_type: MessageType | null;
  last_message_body: string | null;
  last_message_media_url: string | null;
  last_message_sender_id: string | null;
  last_message_at: Date | null;
  active_offer_id: string | null;
  active_offer_amount_inr: number | null;
  active_offer_status: OfferStatus | null;
  active_offer_sender_id: string | null;
  active_offer_expires_at: Date | null;
}

export function encodeConversationCursor(payload: ConversationInboxCursorPayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

export function decodeConversationCursor(cursor: string): ConversationInboxCursorPayload {
  try {
    const json = Buffer.from(cursor, 'base64url').toString('utf8');
    const parsed = JSON.parse(json) as Partial<ConversationInboxCursorPayload>;
    if (!parsed || typeof parsed.id !== 'string' || typeof parsed.sortTsIso !== 'string') {
      throw new Error('Malformed conversation cursor');
    }
    return { sortTsIso: parsed.sortTsIso, id: parsed.id };
  } catch {
    throw new RangeError('Invalid conversation inbox cursor');
  }
}

/**
 * `Q9` — O(1) Chat Inbox Keyset Cursor Query (`GET /v1/conversations`, `03 §6 Q9`).
 *
 * - Joins `conversations.last_message_id` directly in O(1) without scanning `messages`.
 * - Resolves viewer role (`BUYER` vs `SELLER`), role-scoped `unreadCount`, counterparty
 *   public summary (stripping `phone_e164` / `email`), listing card summary, and active `Offer` status.
 * - Excludes conversations with counterparties blocked via `public.blocks`.
 */
export async function queryConversationsInbox(
  params: ConversationInboxQueryInput,
  db?: DbQueryExecutor,
): Promise<ConversationInboxResult> {
  const executor = db ?? getPrismaClient();
  const limit = Math.max(
    1,
    Math.min(params.limit ?? CONVERSATIONS_DEFAULT_LIMIT, CONVERSATIONS_MAX_LIMIT),
  );
  const decodedCursor = params.cursor ? decodeConversationCursor(params.cursor) : null;

  const modeSql =
    params.modeKey && params.modeKey !== 'all'
      ? Prisma.sql`AND l.mode_key = ${params.modeKey}`
      : Prisma.empty;

  const roleFilter = params.roleFilter ?? 'ALL';
  const participantSql =
    roleFilter === 'BUYER'
      ? Prisma.sql`c.buyer_id = ${params.userId}::uuid`
      : roleFilter === 'SELLER'
        ? Prisma.sql`c.seller_id = ${params.userId}::uuid`
        : Prisma.sql`(c.buyer_id = ${params.userId}::uuid OR c.seller_id = ${params.userId}::uuid)`;

  const archiveSql = params.includeArchived
    ? Prisma.empty
    : Prisma.sql`AND (
        (c.buyer_id = ${params.userId}::uuid AND c.buyer_archived = false)
        OR (c.seller_id = ${params.userId}::uuid AND c.seller_archived = false)
      )`;

  const cursorSql = decodedCursor
    ? Prisma.sql`AND (COALESCE(c.last_message_at, c.created_at), c.id) < (
        ${decodedCursor.sortTsIso}::timestamptz,
        ${decodedCursor.id}::uuid
      )`
    : Prisma.empty;

  const rawRows = await executor.$queryRaw<RawConversationInboxRow[]>(Prisma.sql`
    SELECT
      c.id,
      c.status,
      c.deal_stage,
      CASE WHEN c.buyer_id = ${params.userId}::uuid THEN 'BUYER' ELSE 'SELLER' END AS viewer_role,
      CASE WHEN c.buyer_id = ${params.userId}::uuid THEN c.buyer_unread_count ELSE c.seller_unread_count END AS unread_count,
      CASE WHEN c.buyer_id = ${params.userId}::uuid THEN c.buyer_archived ELSE c.seller_archived END AS is_archived,
      CASE WHEN c.buyer_id = ${params.userId}::uuid THEN c.buyer_muted ELSE c.seller_muted END AS is_muted,
      COALESCE(c.last_message_at, c.created_at) AS sort_ts,
      c.created_at,
      c.updated_at,
      -- Counterparty public summary (never phone_e164 / email)
      cp.id AS counterpart_id,
      cp.display_name AS counterpart_name,
      cp.avatar_url AS counterpart_avatar_url,
      cp.phone_verified AS counterpart_phone_verified,
      cp.email_verified AS counterpart_email_verified,
      -- Listing card summary (never private location)
      l.id AS listing_id,
      l.public_code AS listing_code,
      l.title AS listing_title,
      l.price_inr AS listing_price_inr,
      l.status AS listing_status,
      l.mode_key AS listing_mode_key,
      l.category_key AS listing_category_key,
      l.locality_name AS listing_locality_name,
      thumb.url_thumb AS listing_thumb_url,
      -- Last message (O(1) FK lookup)
      lm.id AS last_message_id,
      lm.type AS last_message_type,
      CASE WHEN lm.deleted_at IS NULL THEN lm.body ELSE NULL END AS last_message_body,
      CASE WHEN lm.deleted_at IS NULL THEN lm.media_url ELSE NULL END AS last_message_media_url,
      lm.sender_id AS last_message_sender_id,
      lm.created_at AS last_message_at,
      -- Latest active offer
      ao.id AS active_offer_id,
      ao.amount_inr AS active_offer_amount_inr,
      ao.status AS active_offer_status,
      ao.sender_id AS active_offer_sender_id,
      ao.expires_at AS active_offer_expires_at
    FROM public.conversations c
    JOIN public.listings l ON l.id = c.listing_id
    JOIN public.users cp ON cp.id = CASE
      WHEN c.buyer_id = ${params.userId}::uuid THEN c.seller_id
      ELSE c.buyer_id
    END
    LEFT JOIN public.messages lm ON lm.id = c.last_message_id
    LEFT JOIN LATERAL (
      SELECT plm.url_thumb
      FROM public.listing_media plm
      WHERE plm.listing_id = l.id AND plm.status = 'READY'
      ORDER BY plm.sort_order ASC
      LIMIT 1
    ) thumb ON true
    LEFT JOIN LATERAL (
      SELECT o.id, o.amount_inr, o.status, o.sender_id, o.expires_at
      FROM public.offers o
      WHERE o.conversation_id = c.id
        AND o.status IN ('PENDING', 'COUNTERED', 'ACCEPTED')
      ORDER BY o.created_at DESC
      LIMIT 1
    ) ao ON true
    WHERE ${participantSql}
      AND NOT EXISTS (
        SELECT 1
        FROM public.blocks b
        WHERE (b.blocker_id = ${params.userId}::uuid AND b.blocked_id = cp.id)
           OR (b.blocker_id = cp.id AND b.blocked_id = ${params.userId}::uuid)
      )
      ${archiveSql}
      ${modeSql}
      ${cursorSql}
    ORDER BY sort_ts DESC, c.id DESC
    LIMIT ${limit + 1}
  `);

  const hasMore = rawRows.length > limit;
  const pageRows = hasMore ? rawRows.slice(0, limit) : rawRows;

  const items: ConversationInboxRow[] = pageRows.map((row) => ({
    id: row.id,
    status: row.status,
    dealStage: row.deal_stage,
    viewerRole: row.viewer_role,
    unreadCount: row.unread_count,
    isArchived: row.is_archived,
    isMuted: row.is_muted,
    sortTimestamp: row.sort_ts,
    counterparty: {
      id: row.counterpart_id,
      displayName: row.counterpart_name,
      avatarUrl: row.counterpart_avatar_url,
      phoneVerified: row.counterpart_phone_verified,
      emailVerified: row.counterpart_email_verified,
    },
    listing: {
      id: row.listing_id,
      publicCode: row.listing_code,
      title: row.listing_title,
      priceInr: row.listing_price_inr,
      status: row.listing_status,
      modeKey: row.listing_mode_key,
      categoryKey: row.listing_category_key,
      localityName: row.listing_locality_name,
      thumbUrl: row.listing_thumb_url,
    },
    lastMessage:
      row.last_message_id && row.last_message_type && row.last_message_at
        ? {
            id: row.last_message_id,
            type: row.last_message_type,
            body: row.last_message_body,
            mediaUrl: row.last_message_media_url,
            senderId: row.last_message_sender_id,
            createdAt: row.last_message_at,
          }
        : null,
    activeOffer:
      row.active_offer_id &&
      row.active_offer_amount_inr !== null &&
      row.active_offer_status &&
      row.active_offer_sender_id &&
      row.active_offer_expires_at
        ? {
            id: row.active_offer_id,
            amountInr: row.active_offer_amount_inr,
            status: row.active_offer_status,
            senderId: row.active_offer_sender_id,
            expiresAt: row.active_offer_expires_at,
          }
        : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));

  const lastRow = pageRows[pageRows.length - 1];
  const nextCursor =
    hasMore && lastRow
      ? encodeConversationCursor({
          sortTsIso: lastRow.sort_ts.toISOString(),
          id: lastRow.id,
        })
      : null;

  return {
    items,
    nextCursor,
    hasMore,
  };
}

export const queryChatInbox = queryConversationsInbox;
