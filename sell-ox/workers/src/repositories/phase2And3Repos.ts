import {
  type HeatmapGridQueryInput,
  MARKET_STATS_MIN_SAMPLE_SIZE,
  Prisma,
  type PrismaClient,
} from '@sellox/db';
import type {
  CategoryAttributePromptDef,
  CategorySchemaPromptContext,
} from '@sellox/intelligence';
import type {
  AgentActionsExpireRepository,
  ExpiringAgentActionRow,
} from '../processors/agentActionsExpire.js';
import type {
  AiDraftMediaRecord,
  AiListingDraftRepository,
} from '../processors/aiListingDraft.js';
import type {
  AutoAnswerQaQuestionContext,
  AutoAnswerQaRepository,
  CreateQaNotificationInput,
  PersistAutoAnswerInput,
} from '../processors/autoAnswerQa.js';
import {
  type ChatMessageForRiskScanRecord,
  type ChatRiskScanRepository,
  type ChatRiskSignalCreateInput,
  MASS_MESSAGING_WINDOW_MINUTES,
} from '../processors/chatRiskScan.js';
import type {
  IntelAggregateRepository,
  MarketSegmentStatUpsertRow,
} from '../processors/intelAggregate.js';
import {
  type KycRetentionRepository,
  type KycVerificationRow,
  TRANSIENT_KYC_SESSION_METADATA_KEYS,
} from '../processors/kycRetention.js';
import {
  type ListingEmbedMediaItem,
  type ListingEmbedRepository,
  type ListingForEmbedRecord,
  executeListingEmbeddingUpsert,
} from '../processors/listingEmbed.js';
import type {
  ListingPriceEvalRepository,
  PriceEvalListingRecord,
  PriceValuationUpsertInput,
} from '../processors/listingPriceEval.js';
import type {
  ExpiringOfferRow,
  OfferExpireRepository,
} from '../processors/offerExpire.js';
import {
  type CreateVisitReminderNotificationInput,
  type UpcomingVisitRow,
  type VisitReminderRepository,
  buildVisitReminderDedupKey,
} from '../processors/visitReminder.js';
import { isPlainRecord, isPrismaUniqueConstraintError } from './phase1Repos.js';

function normalizeAllowedImageMime(
  mimeType: string,
): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const lower = mimeType.trim().toLowerCase();
  if (lower === 'image/jpeg' || lower === 'image/jpg') {
    return 'image/jpeg';
  }
  if (lower === 'image/png') {
    return 'image/png';
  }
  if (lower === 'image/webp') {
    return 'image/webp';
  }
  return null;
}

export function createProductionListingEmbedRepository(
  prisma: PrismaClient,
): ListingEmbedRepository {
  return {
    async getListingForEmbed(listingId): Promise<ListingForEmbedRecord | null> {
      const listing = await prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          status: true,
          deletedAt: true,
          modeKey: true,
          categoryKey: true,
          title: true,
          description: true,
          priceInr: true,
          localityName: true,
          condition: true,
          attributes: true,
          media: {
            where: {
              type: 'IMAGE',
              status: 'READY',
            },
            orderBy: { sortOrder: 'asc' },
            take: 1,
            select: {
              id: true,
              objectKeyRaw: true,
              urlCard: true,
              mimeType: true,
              sortOrder: true,
            },
          },
        },
      });

      if (!listing) {
        return null;
      }

      const embedStateRows = await prisma.$queryRaw<
        Array<{ text_hash: string | null; has_image_vec: boolean }>
      >`
        SELECT
          text_hash,
          (image_vec IS NOT NULL) AS has_image_vec
        FROM public.listing_embeddings
        WHERE listing_id = ${listingId}::uuid
        LIMIT 1
      `;
      const embedState = embedStateRows[0];

      const firstMedia = listing.media[0];
      let coverMedia: ListingEmbedMediaItem | null = null;
      if (firstMedia) {
        const processedCardKey = `listings/${listing.id}/${firstMedia.id}/card_720.webp`;
        const rawMime = normalizeAllowedImageMime(firstMedia.mimeType);
        if (firstMedia.urlCard) {
          coverMedia = {
            id: firstMedia.id,
            objectKey: processedCardKey,
            mimeType: 'image/webp',
            sortOrder: firstMedia.sortOrder,
          };
        } else if (rawMime) {
          coverMedia = {
            id: firstMedia.id,
            objectKey: firstMedia.objectKeyRaw,
            mimeType: rawMime,
            sortOrder: firstMedia.sortOrder,
          };
        }
      }

      return {
        id: listing.id,
        status: listing.status,
        deletedAt: listing.deletedAt,
        modeKey: listing.modeKey,
        categoryKey: listing.categoryKey,
        title: listing.title,
        description: listing.description,
        priceInr: listing.priceInr,
        localityName: listing.localityName,
        condition: listing.condition,
        attributes: isPlainRecord(listing.attributes) ? listing.attributes : {},
        existingTextHash: embedState?.text_hash ?? null,
        hasExistingImageVec: embedState?.has_image_vec ?? false,
        coverMedia,
      };
    },

    async upsertListingEmbedding(params) {
      await executeListingEmbeddingUpsert(prisma, params);
    },
  };
}

function mapSchemaFieldToPromptDef(rawField: unknown): CategoryAttributePromptDef | null {
  if (!isPlainRecord(rawField) || typeof rawField.key !== 'string') {
    return null;
  }
  const rawType = typeof rawField.type === 'string' ? rawField.type : 'string';
  let mappedType: CategoryAttributePromptDef['type'] = 'string';
  if (rawType === 'integer' || rawType === 'int') {
    mappedType = 'int';
  } else if (rawType === 'number') {
    mappedType = 'number';
  } else if (rawType === 'boolean' || rawType === 'bool') {
    mappedType = 'bool';
  } else if (rawType === 'enum' || rawType === 'multi_enum') {
    mappedType = 'enum';
  } else if (rawType === 'date') {
    mappedType = 'date';
  }

  const required =
    typeof rawField.requiredForPublish === 'boolean'
      ? rawField.requiredForPublish
      : typeof rawField.required === 'boolean'
        ? rawField.required
        : false;

  const rawUnit = isPlainRecord(rawField.unit) ? rawField.unit : null;
  const unit =
    typeof rawUnit?.key === 'string'
      ? rawUnit.key
      : typeof rawUnit?.en === 'string'
        ? rawUnit.en
        : typeof rawField.unit === 'string'
          ? rawField.unit
          : undefined;

  const values = Array.isArray(rawField.options)
    ? rawField.options
        .map((opt) => (isPlainRecord(opt) && typeof opt.value === 'string' ? opt.value : null))
        .filter((v): v is string => v !== null)
    : undefined;

  const validation = isPlainRecord(rawField.validation) ? rawField.validation : null;
  const min = typeof validation?.min === 'number' ? validation.min : undefined;
  const max = typeof validation?.max === 'number' ? validation.max : undefined;

  return {
    key: rawField.key,
    type: mappedType,
    required,
    ...(unit !== undefined ? { unit } : {}),
    ...(values && values.length > 0 ? { values } : {}),
    ...(min !== undefined ? { min } : {}),
    ...(max !== undefined ? { max } : {}),
  };
}

export function createProductionAiListingDraftRepository(
  prisma: PrismaClient,
): AiListingDraftRepository {
  return {
    getAiJob(aiJobId) {
      return prisma.aiJob.findUnique({
        where: { id: aiJobId },
        select: {
          id: true,
          userId: true,
          status: true,
        },
      });
    },

    async markAiJobRunning({ aiJobId, startedAt }) {
      await prisma.aiJob.update({
        where: { id: aiJobId },
        data: {
          status: 'RUNNING',
          startedAt,
          version: { increment: 1 },
        },
      });
    },

    async markAiJobSucceeded({ aiJobId, outputJson, tokensUsed, latencyMs, completedAt }) {
      await prisma.aiJob.update({
        where: { id: aiJobId },
        data: {
          status: 'SUCCEEDED',
          draftResolution: 'PENDING',
          outputJson: outputJson as unknown as Prisma.InputJsonValue,
          tokensUsed,
          latencyMs,
          completedAt,
          errorText: null,
          version: { increment: 1 },
        },
      });
    },

    async markAiJobFailed({ aiJobId, errorText, latencyMs, completedAt }) {
      await prisma.aiJob.update({
        where: { id: aiJobId },
        data: {
          status: 'FAILED',
          errorText,
          latencyMs,
          completedAt,
          version: { increment: 1 },
        },
      });
    },

    async getMediaRecords(mediaIds) {
      if (mediaIds.length === 0) {
        return [];
      }
      const rows = await prisma.listingMedia.findMany({
        where: { id: { in: [...mediaIds] } },
        select: {
          id: true,
          listingId: true,
          objectKeyRaw: true,
          urlCard: true,
          mimeType: true,
        },
      });
      const byId = new Map(rows.map((r) => [r.id, r]));
      const ordered: AiDraftMediaRecord[] = [];
      for (const id of mediaIds) {
        const row = byId.get(id);
        if (!row) {
          continue;
        }
        const rawMime = normalizeAllowedImageMime(row.mimeType);
        if (row.urlCard) {
          ordered.push({
            id: row.id,
            objectKey: `listings/${row.listingId}/${row.id}/card_720.webp`,
            mimeType: 'image/webp',
          });
        } else if (rawMime) {
          ordered.push({
            id: row.id,
            objectKey: row.objectKeyRaw,
            mimeType: rawMime,
          });
        }
      }
      return ordered;
    },

    async getCategoryCatalog(modeHint) {
      const categories = await prisma.category.findMany({
        where: {
          enabled: true,
          ...(modeHint && modeHint !== 'all' ? { modeKey: modeHint } : {}),
        },
        orderBy: [{ modeKey: 'asc' }, { sortOrder: 'asc' }],
        select: {
          key: true,
          modeKey: true,
          nameEn: true,
          nameMl: true,
          allowsSale: true,
          allowsRent: true,
          allowsGiveaway: true,
          schemaJson: true,
        },
      });

      return categories.map((cat): CategorySchemaPromptContext => {
        const schema = isPlainRecord(cat.schemaJson) ? cat.schemaJson : {};
        const rawFields = Array.isArray(schema.fields)
          ? schema.fields
          : Array.isArray(schema.attributes)
            ? schema.attributes
            : [];
        const attributes = rawFields
          .map((f) => mapSchemaFieldToPromptDef(f))
          .filter((f): f is CategoryAttributePromptDef => f !== null);
        const requiresCondition =
          typeof schema.requiresCondition === 'boolean'
            ? schema.requiresCondition
            : !cat.key.startsWith('real_estate.');

        return {
          categoryKey: cat.key,
          modeKey: cat.modeKey,
          nameEn: cat.nameEn,
          nameMl: cat.nameMl,
          allowsSale: cat.allowsSale,
          allowsRent: cat.allowsRent,
          allowsGiveaway: cat.allowsGiveaway,
          requiresCondition,
          attributes,
        };
      });
    },

    createNotification(input) {
      return prisma.notification.create({
        data: {
          userId: input.userId,
          type: input.type,
          titleEn: input.title,
          titleMl: input.title,
          bodyEn: input.body,
          bodyMl: input.body,
          deepLink: input.deepLink,
          dataJson: input.dataJson as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
    },
  };
}

export function createProductionChatRiskScanRepository(
  prisma: PrismaClient,
): ChatRiskScanRepository {
  return {
    async getMessageForRiskScan(messageId): Promise<ChatMessageForRiskScanRecord | null> {
      const msg = await prisma.message.findUnique({
        where: { id: messageId },
        select: {
          id: true,
          conversationId: true,
          senderId: true,
          type: true,
          body: true,
          deletedAt: true,
          createdAt: true,
          conversation: {
            select: {
              buyerId: true,
              sellerId: true,
              buyer: { select: { id: true, language: true } },
              seller: { select: { id: true, language: true } },
              listing: {
                select: {
                  id: true,
                  categoryKey: true,
                  priceInr: true,
                },
              },
            },
          },
        },
      });

      if (!msg) {
        return null;
      }

      const senderRole: 'BUYER' | 'SELLER' =
        msg.senderId === msg.conversation.sellerId ? 'SELLER' : 'BUYER';
      const recipient =
        senderRole === 'SELLER' ? msg.conversation.buyer : msg.conversation.seller;

      const [recentMessages, distinctConvs] = await Promise.all([
        prisma.message.findMany({
          where: {
            conversationId: msg.conversationId,
            id: { not: msg.id },
            deletedAt: null,
            type: 'TEXT',
            body: { not: null },
            createdAt: { lte: msg.createdAt },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
          select: { body: true },
        }),
        msg.senderId
          ? prisma.message.findMany({
              where: {
                senderId: msg.senderId,
                createdAt: {
                  gte: new Date(
                    msg.createdAt.getTime() - MASS_MESSAGING_WINDOW_MINUTES * 60_000,
                  ),
                },
              },
              distinct: ['conversationId'],
              select: { conversationId: true },
            })
          : Promise.resolve([]),
      ]);

      return {
        id: msg.id,
        conversationId: msg.conversationId,
        senderId: msg.senderId,
        recipientId: recipient.id,
        recipientLanguage: recipient.language === 'ml' ? 'ml' : 'en',
        senderRole,
        type: msg.type,
        body: msg.body,
        deletedAt: msg.deletedAt,
        listingId: msg.conversation.listing.id,
        listingCategoryKey: msg.conversation.listing.categoryKey,
        listingPriceInr: msg.conversation.listing.priceInr,
        recentContextBodies: recentMessages
          .map((m) => m.body)
          .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
          .reverse(),
        senderRecentConversationCount: distinctConvs.length,
      };
    },

    createRiskSignal(input: ChatRiskSignalCreateInput) {
      return prisma.riskSignal.create({
        data: {
          targetType: 'MESSAGE',
          targetId: input.messageId,
          messageId: input.messageId,
          listingId: input.listingId,
          userId: input.userId,
          signalType: input.signalType,
          riskLevel: input.riskLevel,
          score: Math.max(0, Math.min(100, Math.round(input.score))),
          details: {
            ...input.details,
            conversationId: input.conversationId,
          } as Prisma.InputJsonValue,
        },
        select: { id: true },
      });
    },

    async updateMessageRiskFlags({ messageId, riskFlags }) {
      await prisma.message.update({
        where: { id: messageId },
        data: {
          riskFlags: [...riskFlags],
        },
      });
    },

    async createSystemWarningMessage({ conversationId, body, riskFlags, payloadJson }) {
      const created = await prisma.message.create({
        data: {
          conversationId,
          senderId: null,
          type: 'SYSTEM',
          body,
          riskFlags: [...riskFlags],
          payloadJson: payloadJson as Prisma.InputJsonValue,
        },
        select: {
          id: true,
          conversationId: true,
          body: true,
          createdAt: true,
        },
      });
      return {
        id: created.id,
        conversationId: created.conversationId,
        body: created.body ?? body,
        createdAt: created.createdAt,
      };
    },

    createSafetyAlertNotification({ userId, title, body, deepLink, dataJson }) {
      return prisma.notification.create({
        data: {
          userId,
          type: 'SAFETY_ALERT',
          titleEn: 'Safety alert',
          titleMl: 'സുരക്ഷാ മുന്നറിയിപ്പ്',
          bodyEn: title === 'Safety alert' ? body : body,
          bodyMl: body,
          deepLink,
          dataJson: dataJson as Prisma.InputJsonValue,
        },
        select: {
          id: true,
          createdAt: true,
        },
      });
    },
  };
}

export function createProductionListingPriceEvalRepository(
  prisma: PrismaClient,
): ListingPriceEvalRepository {
  return {
    async getListingForPriceEval(listingId): Promise<PriceEvalListingRecord | null> {
      const row = await prisma.listing.findUnique({
        where: { id: listingId },
        select: {
          id: true,
          modeKey: true,
          categoryKey: true,
          listingType: true,
          priceInr: true,
          status: true,
          deletedAt: true,
          localityId: true,
          district: true,
          publicLat: true,
          publicLng: true,
          attributes: true,
        },
      });

      if (!row) {
        return null;
      }

      return {
        id: row.id,
        modeKey: row.modeKey,
        categoryKey: row.categoryKey,
        listingType: row.listingType,
        priceInr: row.priceInr,
        status: row.status,
        deletedAt: row.deletedAt,
        localityId: row.localityId,
        district: row.district,
        publicLat: row.publicLat,
        publicLng: row.publicLng,
        attributes: isPlainRecord(row.attributes) ? row.attributes : {},
      };
    },

    async upsertPriceValuation(input: PriceValuationUpsertInput) {
      await prisma.$transaction([
        prisma.priceValuation.upsert({
          where: { listingId: input.listingId },
          create: {
            listingId: input.listingId,
            verdict: input.verdict,
            p25Inr: input.p25Inr,
            medianInr: input.medianInr,
            p75Inr: input.p75Inr,
            sampleSize: input.sampleSize,
            radiusUsedM: input.radiusUsedM,
            peerListingIds: [...input.peerListingIds],
            explanationEn: input.explanationEn,
            explanationMl: input.explanationMl,
            methodVersion: input.methodVersion,
            computedAt: input.computedAt,
          },
          update: {
            verdict: input.verdict,
            p25Inr: input.p25Inr,
            medianInr: input.medianInr,
            p75Inr: input.p75Inr,
            sampleSize: input.sampleSize,
            radiusUsedM: input.radiusUsedM,
            peerListingIds: [...input.peerListingIds],
            explanationEn: input.explanationEn,
            explanationMl: input.explanationMl,
            methodVersion: input.methodVersion,
            computedAt: input.computedAt,
          },
        }),
        prisma.listing.updateMany({
          where: { id: input.listingId },
          data: { priceVerdict: input.verdict },
        }),
      ]);
    },
  };
}

interface RawSegmentAggregateRow {
  category_key: string;
  district: string;
  locality_slug: string | null;
  total_count: number;
  active_count: number;
  sold_count_30d: number;
  p25_inr: number | null;
  median_inr: number | null;
  p75_inr: number | null;
  median_per_cent: number | null;
  median_dom_days: number | null;
}

export function createProductionIntelAggregateRepository(
  prisma: PrismaClient,
): IntelAggregateRepository {
  return {
    async computeSegmentStats({ targetDateIso, modes }) {
      const bucketDate = new Date(`${targetDateIso}T00:00:00.000Z`);
      const filteredModes = (modes ?? []).filter((m) => m !== 'all');
      const modePred =
        filteredModes.length > 0
          ? Prisma.sql`AND l.mode_key = ANY(${filteredModes}::text[])`
          : Prisma.empty;

      const rows = await prisma.$queryRaw<RawSegmentAggregateRow[]>(Prisma.sql`
        WITH base AS (
          SELECT
            l.category_key,
            l.district,
            loc.slug AS locality_slug,
            l.status,
            l.price_inr,
            l.sold_at,
            l.updated_at,
            GREATEST(
              EXTRACT(
                EPOCH FROM (
                  COALESCE(l.sold_at, ${bucketDate}::timestamptz + INTERVAL '1 day')
                  - COALESCE(l.published_at, l.created_at)
                )
              ) / 86400.0,
              0.0
            ) AS dom_days,
            CASE
              WHEN l.category_key = 'real_estate.land' AND l.boundary_area_cent IS NOT NULL AND l.boundary_area_cent > 0
              THEN (l.price_inr::double precision / l.boundary_area_cent)
              WHEN l.category_key = 'real_estate.land'
                AND (l.attributes ->> 'area_unit') = 'cents'
                AND (l.attributes ->> 'area_value') ~ '^[0-9]+(\\.[0-9]+)?$'
                AND (l.attributes ->> 'area_value')::double precision > 0
              THEN (l.price_inr::double precision / (l.attributes ->> 'area_value')::double precision)
              ELSE NULL
            END AS price_per_cent
          FROM public.listings l
          LEFT JOIN public.localities loc ON loc.id = l.locality_id
          WHERE l.deleted_at IS NULL
            AND l.listing_type <> 'GIVEAWAY'::"ListingType"
            AND l.price_inr > 0
            AND (
              l.status = 'ACTIVE'
              OR (
                l.status = 'SOLD'
                AND COALESCE(l.sold_at, l.updated_at) >= (${bucketDate}::timestamptz - INTERVAL '90 days')
              )
            )
            ${modePred}
        )
        SELECT
          b.category_key,
          b.district,
          b.locality_slug,
          COUNT(*)::int AS total_count,
          COUNT(*) FILTER (WHERE b.status = 'ACTIVE')::int AS active_count,
          COUNT(*) FILTER (
            WHERE b.status = 'SOLD'
              AND COALESCE(b.sold_at, b.updated_at) >= (${bucketDate}::timestamptz - INTERVAL '30 days')
          )::int AS sold_count_30d,
          ROUND(PERCENTILE_CONT(0.25) WITHIN GROUP (ORDER BY b.price_inr))::int AS p25_inr,
          ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY b.price_inr))::int AS median_inr,
          ROUND(PERCENTILE_CONT(0.75) WITHIN GROUP (ORDER BY b.price_inr))::int AS p75_inr,
          ROUND(PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY b.price_per_cent))::int AS median_per_cent,
          ROUND((PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY b.dom_days))::numeric, 1)::double precision AS median_dom_days
        FROM base b
        GROUP BY GROUPING SETS (
          (b.category_key, b.district, b.locality_slug),
          (b.category_key, b.district)
        )
      `);

      const deduped = new Map<string, MarketSegmentStatUpsertRow>();
      for (const row of rows) {
        const key = `${row.category_key}::${row.district}::${row.locality_slug ?? '__DISTRICT__'}`;
        if (deduped.has(key)) {
          continue;
        }
        const sufficient = row.total_count >= MARKET_STATS_MIN_SAMPLE_SIZE;
        deduped.set(key, {
          bucketDate,
          categoryKey: row.category_key,
          district: row.district,
          localitySlug: row.locality_slug,
          activeCount: row.active_count,
          soldCount30d: row.sold_count_30d,
          p25Inr: sufficient ? row.p25_inr : null,
          medianInr: sufficient ? row.median_inr : null,
          p75Inr: sufficient ? row.p75_inr : null,
          medianPerCent: sufficient ? row.median_per_cent : null,
          medianDomDays: sufficient ? row.median_dom_days : null,
        });
      }

      return [...deduped.values()];
    },

    async upsertMarketSegmentStats(rows) {
      let upserted = 0;
      for (const row of rows) {
        if (row.localitySlug !== null) {
          await prisma.marketSegmentStat.upsert({
            where: {
              bucketDate_categoryKey_district_localitySlug: {
                bucketDate: row.bucketDate,
                categoryKey: row.categoryKey,
                district: row.district,
                localitySlug: row.localitySlug,
              },
            },
            create: {
              bucketDate: row.bucketDate,
              categoryKey: row.categoryKey,
              district: row.district,
              localitySlug: row.localitySlug,
              activeCount: row.activeCount,
              soldCount30d: row.soldCount30d,
              p25Inr: row.p25Inr,
              medianInr: row.medianInr,
              p75Inr: row.p75Inr,
              medianPerCent: row.medianPerCent,
              medianDomDays: row.medianDomDays,
            },
            update: {
              activeCount: row.activeCount,
              soldCount30d: row.soldCount30d,
              p25Inr: row.p25Inr,
              medianInr: row.medianInr,
              p75Inr: row.p75Inr,
              medianPerCent: row.medianPerCent,
              medianDomDays: row.medianDomDays,
            },
          });
        } else {
          const existing = await prisma.marketSegmentStat.findFirst({
            where: {
              bucketDate: row.bucketDate,
              categoryKey: row.categoryKey,
              district: row.district,
              localitySlug: null,
            },
            select: { id: true },
          });
          if (existing) {
            await prisma.marketSegmentStat.update({
              where: { id: existing.id },
              data: {
                activeCount: row.activeCount,
                soldCount30d: row.soldCount30d,
                p25Inr: row.p25Inr,
                medianInr: row.medianInr,
                p75Inr: row.p75Inr,
                medianPerCent: row.medianPerCent,
                medianDomDays: row.medianDomDays,
              },
            });
          } else {
            await prisma.marketSegmentStat.create({
              data: {
                bucketDate: row.bucketDate,
                categoryKey: row.categoryKey,
                district: row.district,
                localitySlug: null,
                activeCount: row.activeCount,
                soldCount30d: row.soldCount30d,
                p25Inr: row.p25Inr,
                medianInr: row.medianInr,
                p75Inr: row.p75Inr,
                medianPerCent: row.medianPerCent,
                medianDomDays: row.medianDomDays,
              },
            });
          }
        }
        upserted += 1;
      }
      return upserted;
    },

    async listHeatmapPrewarmScopes(modes) {
      const localities = await prisma.locality.findMany({
        where: { isServiceActive: true },
        orderBy: { popularityRank: 'asc' },
        take: 15,
        select: {
          id: true,
          slug: true,
          lat: true,
          lng: true,
          defaultRadiusM: true,
        },
      });

      const targetModes = modes && modes.length > 0 ? modes : ['all', 'real_estate'];
      const scopes: HeatmapGridQueryInput[] = [];

      for (const loc of localities) {
        const radiusDeg = Math.max(0.03, Math.min((loc.defaultRadiusM / 111_000) * 1.5, 0.25));
        for (const modeKey of targetModes) {
          scopes.push({
            minLat: Math.max(-90, loc.lat - radiusDeg),
            maxLat: Math.min(90, loc.lat + radiusDeg),
            minLng: Math.max(-180, loc.lng - radiusDeg),
            maxLng: Math.min(180, loc.lng + radiusDeg),
            modeKey,
            localityId: loc.id,
            localitySlug: loc.slug,
            cellSizeDeg: 0.01,
          });
        }
      }

      return scopes;
    },
  };
}

export function createProductionOfferExpireRepository(
  prisma: PrismaClient,
): OfferExpireRepository {
  const offerSelect = {
    id: true,
    conversationId: true,
    listingId: true,
    senderId: true,
    amountInr: true,
    note: true,
    counterOfId: true,
    expiresAt: true,
    createdAt: true,
  } as const;

  return {
    async findOfferById(offerId): Promise<ExpiringOfferRow | null> {
      return prisma.offer.findFirst({
        where: { id: offerId, status: 'PENDING' },
        select: offerSelect,
      });
    },

    findPastDuePendingOffers({ now, cutoff, limit }): Promise<readonly ExpiringOfferRow[]> {
      return prisma.offer.findMany({
        where: {
          status: 'PENDING',
          OR: [{ expiresAt: { lte: now } }, { createdAt: { lte: cutoff } }],
        },
        orderBy: { expiresAt: 'asc' },
        take: limit,
        select: offerSelect,
      });
    },

    async expirePendingOfferCas({ offerId, now }) {
      const updated = await prisma.offer.updateMany({
        where: {
          id: offerId,
          status: 'PENDING',
        },
        data: {
          status: 'EXPIRED',
          respondedAt: now,
          updatedAt: now,
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },
  };
}

export function createProductionAgentActionsExpireRepository(
  prisma: PrismaClient,
): AgentActionsExpireRepository {
  return {
    findPastDuePendingActions({ now, cutoff, limit }): Promise<readonly ExpiringAgentActionRow[]> {
      return prisma.agentAction.findMany({
        where: {
          status: 'PENDING',
          OR: [{ expiresAt: { lte: now } }, { createdAt: { lte: cutoff } }],
        },
        orderBy: { expiresAt: 'asc' },
        take: limit,
        select: {
          id: true,
          userId: true,
          kind: true,
          expiresAt: true,
          createdAt: true,
        },
      });
    },

    async expirePendingActionCas({ actionId, now }) {
      const updated = await prisma.agentAction.updateMany({
        where: {
          id: actionId,
          status: 'PENDING',
        },
        data: {
          status: 'EXPIRED',
          decidedAt: now,
          updatedAt: now,
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },
  };
}

export function createProductionVisitReminderRepository(
  prisma: PrismaClient,
): VisitReminderRepository {
  // Strictly zero coordinate fields (`lat`, `lng`, `location`) selected from SafeMeetSpot or Listing!
  const visitSelect = {
    id: true,
    conversationId: true,
    status: true,
    scheduledAt: true,
    customPlace: true,
    exactLocationRevealed: true,
    safeMeetSpot: {
      select: {
        id: true,
        nameEn: true,
        nameMl: true,
      },
    },
    conversation: {
      select: {
        buyerId: true,
        sellerId: true,
        buyer: { select: { language: true } },
        seller: { select: { language: true } },
        listing: {
          select: {
            id: true,
            title: true,
            localityName: true,
            locality: {
              select: {
                nameMl: true,
              },
            },
          },
        },
      },
    },
  } as const;

  const hydrateUpcomingRows = async (
    rows: ReadonlyArray<{
      readonly id: string;
      readonly conversationId: string;
      readonly status: UpcomingVisitRow['status'];
      readonly scheduledAt: Date;
      readonly customPlace: string | null;
      readonly exactLocationRevealed: boolean;
      readonly safeMeetSpot: { readonly id: string; readonly nameEn: string; readonly nameMl: string } | null;
      readonly conversation: {
        readonly buyerId: string;
        readonly sellerId: string;
        readonly buyer: { readonly language: string };
        readonly seller: { readonly language: string };
        readonly listing: {
          readonly id: string;
          readonly title: string;
          readonly localityName: string;
          readonly locality: { readonly nameMl: string } | null;
        };
      };
    }>,
  ): Promise<readonly UpcomingVisitRow[]> => {
    if (rows.length === 0) {
      return [];
    }

    const allDedupKeys = rows.flatMap((r) => [
      buildVisitReminderDedupKey(r.id, r.conversation.buyerId),
      buildVisitReminderDedupKey(r.id, r.conversation.sellerId),
    ]);

    const existingNotifs = await prisma.notification.findMany({
      where: { dedupKey: { in: allDedupKeys } },
      select: { dedupKey: true, createdAt: true },
    });
    const notifByDedup = new Map(
      existingNotifs
        .filter((n): n is { dedupKey: string; createdAt: Date } => typeof n.dedupKey === 'string')
        .map((n) => [n.dedupKey, n.createdAt]),
    );

    return rows.map((row): UpcomingVisitRow => {
      const buyerDedup = buildVisitReminderDedupKey(row.id, row.conversation.buyerId);
      const sellerDedup = buildVisitReminderDedupKey(row.id, row.conversation.sellerId);
      const buyerSentAt = notifByDedup.get(buyerDedup);
      const sellerSentAt = notifByDedup.get(sellerDedup);
      const reminderSentAt = buyerSentAt && sellerSentAt ? buyerSentAt : null;

      return {
        id: row.id,
        conversationId: row.conversationId,
        listingId: row.conversation.listing.id,
        listingTitle: row.conversation.listing.title,
        localityName: row.conversation.listing.localityName,
        localityNameMl: row.conversation.listing.locality?.nameMl ?? null,
        buyerId: row.conversation.buyerId,
        buyerLanguage: row.conversation.buyer.language === 'ml' ? 'ml' : 'en',
        sellerId: row.conversation.sellerId,
        sellerLanguage: row.conversation.seller.language === 'ml' ? 'ml' : 'en',
        status: row.status,
        scheduledAt: row.scheduledAt,
        safeMeetSpot: row.safeMeetSpot,
        customPlace: row.customPlace,
        exactLocationRevealed: row.exactLocationRevealed,
        reminderSentAt,
      };
    });
  };

  return {
    async findVisitById(visitId) {
      const found = await prisma.visit.findUnique({
        where: { id: visitId },
        select: visitSelect,
      });
      if (!found) {
        return null;
      }
      const hydrated = await hydrateUpcomingRows([found]);
      return hydrated[0] ?? null;
    },

    async findUpcomingConfirmedVisits({ windowStart, windowEnd, limit }) {
      const rows = await prisma.visit.findMany({
        where: {
          status: 'CONFIRMED',
          scheduledAt: {
            gt: windowStart,
            lte: windowEnd,
          },
        },
        orderBy: { scheduledAt: 'asc' },
        take: limit,
        select: visitSelect,
      });
      return hydrateUpcomingRows(rows);
    },

    async createNotification(input: CreateVisitReminderNotificationInput) {
      try {
        const created = await prisma.notification.create({
          data: {
            userId: input.userId,
            type: 'VISIT_REMINDER',
            titleEn: input.titleEn,
            titleMl: input.titleMl,
            bodyEn: input.bodyEn,
            bodyMl: input.bodyMl,
            deepLink: input.deepLink,
            dedupKey: input.dedupKey,
            dataJson: input.dataJson as Prisma.InputJsonValue,
          },
          select: { id: true },
        });
        return { id: created.id, deduplicated: false };
      } catch (err) {
        if (isPrismaUniqueConstraintError(err)) {
          const existing = await prisma.notification.findUnique({
            where: {
              userId_dedupKey: {
                userId: input.userId,
                dedupKey: input.dedupKey,
              },
            },
            select: { id: true },
          });
          return existing ? { id: existing.id, deduplicated: true } : null;
        }
        throw err;
      }
    },
  };
}

function resolveAutoAnswerQaEnabled(params: {
  readonly listingAttributes: Record<string, unknown>;
  readonly sellerPrivacyPrefs: unknown;
  readonly sellerAlertPrefs: unknown;
}): boolean {
  if (typeof params.listingAttributes.autoAnswerQaEnabled === 'boolean') {
    return params.listingAttributes.autoAnswerQaEnabled;
  }
  if (
    isPlainRecord(params.sellerPrivacyPrefs) &&
    typeof params.sellerPrivacyPrefs.autoAnswerQaEnabled === 'boolean'
  ) {
    return params.sellerPrivacyPrefs.autoAnswerQaEnabled;
  }
  if (
    isPlainRecord(params.sellerAlertPrefs) &&
    typeof params.sellerAlertPrefs.autoAnswerQaEnabled === 'boolean'
  ) {
    return params.sellerAlertPrefs.autoAnswerQaEnabled;
  }
  return true;
}

export function createProductionAutoAnswerQaRepository(
  prisma: PrismaClient,
): AutoAnswerQaRepository {
  return {
    async getQuestionContext(questionId): Promise<AutoAnswerQaQuestionContext | null> {
      const row = await prisma.listingQuestion.findUnique({
        where: { id: questionId },
        select: {
          id: true,
          listingId: true,
          askerId: true,
          question: true,
          answer: true,
          isHidden: true,
          asker: {
            select: {
              displayName: true,
              language: true,
            },
          },
          listing: {
            select: {
              id: true,
              title: true,
              sellerId: true,
              attributes: true,
              condition: true,
              localityName: true,
              listingType: true,
              categoryKey: true,
              modeKey: true,
              deletedAt: true,
              locality: {
                select: { nameMl: true },
              },
              seller: {
                select: {
                  language: true,
                  privacyPrefs: true,
                  alertPrefs: true,
                },
              },
            },
          },
        },
      });

      if (!row || row.listing.deletedAt !== null) {
        return null;
      }

      const attributes = isPlainRecord(row.listing.attributes) ? row.listing.attributes : {};
      const autoAnswerQaEnabled = resolveAutoAnswerQaEnabled({
        listingAttributes: attributes,
        sellerPrivacyPrefs: row.listing.seller.privacyPrefs,
        sellerAlertPrefs: row.listing.seller.alertPrefs,
      });

      return {
        questionId: row.id,
        listingId: row.listingId,
        listingTitle: row.listing.title,
        sellerId: row.listing.sellerId,
        sellerLanguage: row.listing.seller.language,
        autoAnswerQaEnabled,
        askerId: row.askerId,
        askerDisplayName: row.asker.displayName,
        askerLanguage: row.asker.language,
        question: row.question,
        existingAnswer: row.answer,
        isHidden: row.isHidden,
        attributes,
        condition: row.listing.condition,
        localityName: row.listing.localityName,
        localityNameMl: row.listing.locality?.nameMl ?? null,
        listingType: row.listing.listingType,
        categoryKey: row.listing.categoryKey,
        modeKey: row.listing.modeKey,
      };
    },

    async saveAutoAnswer(input: PersistAutoAnswerInput) {
      const updated = await prisma.listingQuestion.updateMany({
        where: {
          id: input.questionId,
          listingId: input.listingId,
          answer: null,
          isHidden: false,
        },
        data: {
          answer: input.attributedAnswer,
          isAnsweredByAi: true,
          answeredById: null,
          answeredAt: input.answeredAt,
          updatedAt: input.answeredAt,
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },

    async createNotification(input: CreateQaNotificationInput) {
      try {
        const created = await prisma.notification.create({
          data: {
            userId: input.userId,
            type: input.dbNotificationType,
            titleEn: input.titleEn,
            titleMl: input.titleMl,
            bodyEn: input.bodyEn,
            bodyMl: input.bodyMl,
            deepLink: input.deepLink,
            dedupKey: input.dedupKey,
            dataJson: input.dataJson as Prisma.InputJsonValue,
          },
          select: { id: true },
        });
        return { id: created.id, deduplicated: false };
      } catch (err) {
        if (isPrismaUniqueConstraintError(err)) {
          const existing = await prisma.notification.findUnique({
            where: {
              userId_dedupKey: {
                userId: input.userId,
                dedupKey: input.dedupKey,
              },
            },
            select: { id: true },
          });
          return existing ? { id: existing.id, deduplicated: true } : null;
        }
        throw err;
      }
    },
  };
}

const TRANSIENT_KYC_KEYS_LOWER = new Set(
  TRANSIENT_KYC_SESSION_METADATA_KEYS.map((k) => k.toLowerCase()),
);

function hasTransientKycMetadata(metadata: Readonly<Record<string, unknown>>): boolean {
  for (const key of Object.keys(metadata)) {
    if (TRANSIENT_KYC_KEYS_LOWER.has(key.toLowerCase())) {
      return true;
    }
  }
  return false;
}

function mapVerificationRow(row: {
  readonly id: string;
  readonly userId: string;
  readonly type: KycVerificationRow['type'];
  readonly status: KycVerificationRow['status'];
  readonly providerRef: string | null;
  readonly maskedTarget: string | null;
  readonly metadata: Prisma.JsonValue;
  readonly verifiedAt: Date | null;
  readonly expiresAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly user?: {
    readonly status: KycVerificationRow['userStatus'];
    readonly deletedAt: Date | null;
  };
}): KycVerificationRow {
  return {
    id: row.id,
    userId: row.userId,
    ...(row.user?.status !== undefined ? { userStatus: row.user.status } : {}),
    ...(row.user !== undefined ? { userDeletedAt: row.user.deletedAt } : {}),
    type: row.type,
    status: row.status,
    providerRef: row.providerRef,
    maskedTarget: row.maskedTarget,
    metadata: isPlainRecord(row.metadata) ? row.metadata : {},
    verifiedAt: row.verifiedAt,
    expiresAt: row.expiresAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export function createProductionKycRetentionRepository(
  prisma: PrismaClient,
): KycRetentionRepository {
  const kycSelect = {
    id: true,
    userId: true,
    type: true,
    status: true,
    providerRef: true,
    maskedTarget: true,
    metadata: true,
    verifiedAt: true,
    expiresAt: true,
    createdAt: true,
    updatedAt: true,
    user: {
      select: {
        status: true,
        deletedAt: true,
      },
    },
  } as const;

  return {
    async findExpiredTransientKycSessions({ now, cutoff, limit }) {
      const candidates = await prisma.verification.findMany({
        where: {
          type: { in: ['GOVT_ID', 'DEALER_GST'] },
          OR: [
            {
              status: 'PENDING',
              OR: [{ createdAt: { lt: cutoff } }, { expiresAt: { lte: now } }],
            },
            {
              status: { in: ['REJECTED', 'VERIFIED'] },
              OR: [{ updatedAt: { lt: cutoff } }, { expiresAt: { lte: now } }],
            },
          ],
        },
        orderBy: { createdAt: 'asc' },
        take: limit * 2,
        select: kycSelect,
      });

      const mapped = candidates
        .map((r) => mapVerificationRow(r))
        .filter((r) => r.status === 'PENDING' || hasTransientKycMetadata(r.metadata));

      return mapped.slice(0, limit);
    },

    async purgeExpiredKycSession({ verificationId, status, sanitizedMetadata, now }) {
      if (status === 'PENDING') {
        const deleted = await prisma.verification.deleteMany({
          where: { id: verificationId, status: 'PENDING' },
        });
        return deleted.count > 0;
      }

      const updated = await prisma.verification.updateMany({
        where: { id: verificationId },
        data: {
          metadata: sanitizedMetadata as Prisma.InputJsonValue,
          updatedAt: now,
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },

    async findDeletedAccountKycVerifications({ limit }) {
      const rows = await prisma.verification.findMany({
        where: {
          user: {
            OR: [{ status: 'DELETED' }, { deletedAt: { not: null } }],
          },
        },
        orderBy: { updatedAt: 'asc' },
        take: limit,
        select: kycSelect,
      });
      return rows.map((r) => mapVerificationRow(r));
    },

    async deleteKycVerificationsByIds(verificationIds) {
      if (verificationIds.length === 0) {
        return 0;
      }
      const deleted = await prisma.verification.deleteMany({
        where: { id: { in: [...verificationIds] } },
      });
      return deleted.count;
    },

    async listRetainedKycVerificationsForAudit({ limit }) {
      const rows = await prisma.verification.findMany({
        where: {
          type: { in: ['GOVT_ID', 'DEALER_GST'] },
          user: {
            status: { not: 'DELETED' },
            deletedAt: null,
          },
        },
        orderBy: { updatedAt: 'desc' },
        take: limit,
        select: kycSelect,
      });
      return rows.map((r) => mapVerificationRow(r));
    },

    async scrubNonCompliantKycRecord({
      verificationId,
      sanitizedMetadata,
      scrubProviderRef,
      scrubMaskedTarget,
    }) {
      const updated = await prisma.verification.updateMany({
        where: { id: verificationId },
        data: {
          metadata: sanitizedMetadata as Prisma.InputJsonValue,
          ...(scrubProviderRef ? { providerRef: null } : {}),
          ...(scrubMaskedTarget ? { maskedTarget: 'XXXX-REDACTED' } : {}),
          version: { increment: 1 },
        },
      });
      return updated.count > 0;
    },
  };
}
