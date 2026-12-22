import crypto from 'node:crypto';
import { PHASE3_MODE_KEYS } from '@sellox/contracts';
import type { FastifyInstance } from 'fastify';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertNoLeakedPiiOrLocation } from '../../../packages/test-helpers/dist/privacyAsserts.js';
import {
  PHASE3_MODULE_NAMES,
  REDIS_KEYS,
  buildApp,
  createInMemoryQueueRegistry,
  createInMemoryS3Service,
  getOpenApiDocument,
  signAccessToken,
} from '../../src/app.js';
import { patRedisCacheKey } from '../../src/modules/ai-connect/service.js';

const KOCHI_INFOPARK = { lat: 10.0099, lng: 76.3616 };

function makeSuffix(): string {
  return crypto.randomBytes(4).toString('hex');
}

function makeSyntheticPhone(seed: string): string {
  const digits = BigInt(
    `0x${crypto.createHash('sha256').update(seed).digest('hex').slice(0, 10)}`,
  )
    .toString()
    .padStart(10, '0')
    .slice(0, 9);
  return `+919${digits}`;
}

describe('P3-QA-01: Phase 3 modes, pet/wildlife guards, visits privacy, post-deal reviews, 4-eyes appeals, GOVT_ID KYC & admin governance (live Postgres + Redis)', () => {
  let app: FastifyInstance;
  let jwtSecret = '';

  const createdUserIds: string[] = [];
  const moderatorActorIds = new Set<string>();
  const createdListingIds: string[] = [];
  const createdConversationIds: string[] = [];
  const createdAppealIds: string[] = [];
  const createdApiTokenIds: string[] = [];
  const createdMcpClientIds: string[] = [];

  let originalCategorySnapshot: {
    id: string;
    key: string;
    schemaVersion: number;
    schemaJson: unknown;
  } | null = null;
  let originalLocalitySnapshot: {
    id: string;
    isServiceActive: boolean;
    defaultRadiusM: number;
  } | null = null;

  let sellerId = '';
  let sellerToken = '';
  let buyerToken = '';
  let outsiderToken = '';
  let suspendedCandidateId = '';
  let suspendedCandidateToken = '';
  let mod1Id = '';
  let mod1Token = '';
  let mod2Token = '';
  let adminId = '';
  let adminToken = '';

  let activeSellerListingId = '';
  let safeMeetSpotId = '';

  beforeAll(async () => {
    app = await buildApp({
      queues: createInMemoryQueueRegistry(),
      s3: createInMemoryS3Service(),
      logger: false,
    });
    await app.ready();
    jwtSecret = app.config.JWT_ACCESS_SECRET;

    // Ensure fresh Redis config caches before inspecting Phase 3 modes & schemas
    await app.redis.del(REDIS_KEYS.MODES_V1, REDIS_KEYS.CATEGORIES_V1);

    const suffix = makeSuffix();

    const createTestUser = async (
      label: string,
      role: 'USER' | 'MODERATOR' | 'ADMIN',
    ): Promise<{ id: string; token: string }> => {
      const id = crypto.randomUUID();
      await app.prisma.user.create({
        data: {
          id,
          displayName: `P3QA ${label} ${suffix}`,
          phoneE164: makeSyntheticPhone(`p3qa-${label}-${suffix}`),
          email: `p3qa-${label.toLowerCase()}-${suffix}@sellox-test.invalid`,
          role,
          status: 'ACTIVE',
          language: 'en',
          preferredModeKey: 'all',
          phoneVerified: true,
        },
      });
      createdUserIds.push(id);
      const token = await signAccessToken(
        {
          userId: id,
          role,
          sessionId: crypto.randomUUID(),
          lang: 'en',
        },
        { secret: jwtSecret },
      );
      return { id, token };
    };

    const seller = await createTestUser('Seller', 'USER');
    sellerId = seller.id;
    sellerToken = seller.token;

    const buyer = await createTestUser('Buyer', 'USER');
    buyerToken = buyer.token;

    const outsider = await createTestUser('Outsider', 'USER');
    outsiderToken = outsider.token;

    const candidate = await createTestUser('AppealTarget', 'USER');
    suspendedCandidateId = candidate.id;
    suspendedCandidateToken = candidate.token;
    moderatorActorIds.add(candidate.id);

    const mod1 = await createTestUser('ModOne', 'MODERATOR');
    mod1Id = mod1.id;
    mod1Token = mod1.token;
    moderatorActorIds.add(mod1.id);

    const mod2 = await createTestUser('ModTwo', 'MODERATOR');
    mod2Token = mod2.token;
    moderatorActorIds.add(mod2.id);

    const admin = await createTestUser('AdminOne', 'ADMIN');
    adminId = admin.id;
    adminToken = admin.token;
    moderatorActorIds.add(admin.id);

    // Locate an enabled SafeMeetSpot for visit scheduling
    const spot = await app.prisma.safeMeetSpot.findFirst({
      where: { enabled: true },
      select: { id: true },
    });
    expect(spot).not.toBeNull();
    safeMeetSpotId = spot!.id;

    // Create & publish a clean ACTIVE listing owned by sellerId (APPROXIMATE location in Kochi)
    const draftRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        categoryKey: 'fashion.mens',
        listingType: 'SALE',
        title: `P3QA Linen Kurta Set ${suffix}`,
        description: 'Handloom cotton-linen kurta in Kakkanad, worn once.',
        priceInr: 1800,
        negotiable: true,
        condition: 'LIKE_NEW',
        attributes: {
          brand: 'Fabindia',
          size: 'L',
          gender: 'men',
        },
        location: KOCHI_INFOPARK,
        locationPrecision: 'APPROXIMATE',
      },
    });
    expect(draftRes.statusCode).toBe(201);
    activeSellerListingId = draftRes.json().data.id;
    createdListingIds.push(activeSellerListingId);

    const mediaId = crypto.randomUUID();
    await app.prisma.listingMedia.create({
      data: {
        id: mediaId,
        listingId: activeSellerListingId,
        type: 'IMAGE',
        status: 'READY',
        sortOrder: 0,
        objectKeyRaw: `test/p3qa/${mediaId}.jpg`,
        urlThumb: `http://localhost:9020/sellox-media/test/p3qa/${mediaId}_320.webp`,
        urlCard: `http://localhost:9020/sellox-media/test/p3qa/${mediaId}_720.webp`,
        urlFull: `http://localhost:9020/sellox-media/test/p3qa/${mediaId}_1440.webp`,
        mimeType: 'image/jpeg',
        sizeBytes: 98000,
        width: 1200,
        height: 900,
        takenInApp: true,
      },
    });

    const pubRes = await app.inject({
      method: 'POST',
      url: `/v1/listings/${activeSellerListingId}/publish`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: { acceptWarnings: true },
    });
    expect(pubRes.statusCode).toBe(200);
    expect(pubRes.json().data.status).toBe('ACTIVE');
  });

  afterAll(async () => {
    if (!app) return;

    try {
      if (originalCategorySnapshot) {
        await app.prisma.category.update({
          where: { id: originalCategorySnapshot.id },
          data: {
            schemaVersion: originalCategorySnapshot.schemaVersion,
            schemaJson: originalCategorySnapshot.schemaJson as object,
          },
        });
        await app.redis.del(
          REDIS_KEYS.MODES_V1,
          REDIS_KEYS.CATEGORIES_V1,
          REDIS_KEYS.categorySchemaV1(originalCategorySnapshot.key),
        );
      }

      if (originalLocalitySnapshot) {
        await app.prisma.locality.update({
          where: { id: originalLocalitySnapshot.id },
          data: {
            isServiceActive: originalLocalitySnapshot.isServiceActive,
            defaultRadiusM: originalLocalitySnapshot.defaultRadiusM,
          },
        });
      }

      if (createdAppealIds.length > 0) {
        await app.prisma.moderationAppeal.deleteMany({
          where: { id: { in: createdAppealIds } },
        });
      }

      if (createdUserIds.length > 0) {
        await app.prisma.moderationAppeal.deleteMany({
          where: { appellantId: { in: createdUserIds } },
        });
      }

      if (createdConversationIds.length > 0) {
        await app.prisma.review.deleteMany({
          where: { conversationId: { in: createdConversationIds } },
        });
        await app.prisma.visit.deleteMany({
          where: { conversationId: { in: createdConversationIds } },
        });
        await app.prisma.offer.deleteMany({
          where: { conversationId: { in: createdConversationIds } },
        });
        await app.prisma.conversation.deleteMany({
          where: { id: { in: createdConversationIds } },
        });
      }

      if (createdListingIds.length > 0) {
        await app.prisma.listingStatsDaily.deleteMany({
          where: { listingId: { in: createdListingIds } },
        });
        await app.prisma.listingPriceHistory.deleteMany({
          where: { listingId: { in: createdListingIds } },
        });
        await app.prisma.listingMedia.deleteMany({
          where: { listingId: { in: createdListingIds } },
        });
        await app.prisma.listing.deleteMany({
          where: { id: { in: createdListingIds } },
        });
      }

      if (createdApiTokenIds.length > 0) {
        await app.prisma.apiToken.deleteMany({
          where: { id: { in: createdApiTokenIds } },
        });
      }

      if (createdMcpClientIds.length > 0) {
        await app.prisma.oAuthConsent.deleteMany({
          where: { clientId: { in: createdMcpClientIds } },
        });
        await app.prisma.mcpClient.deleteMany({
          where: { id: { in: createdMcpClientIds } },
        });
      }

      // moderation_actions is strictly immutable/append-only in Postgres (onDelete: Restrict on moderatorId),
      // so preserve moderator/admin audit actors while deleting non-moderator test users cleanly.
      const deletableUserIds = createdUserIds.filter(
        (uid) => !moderatorActorIds.has(uid),
      );
      if (deletableUserIds.length > 0) {
        await app.prisma.verification.deleteMany({
          where: { userId: { in: deletableUserIds } },
        });
        await app.prisma.refreshToken.deleteMany({
          where: { userId: { in: deletableUserIds } },
        });
        await app.prisma.notification.deleteMany({
          where: { userId: { in: deletableUserIds } },
        });
        await app.prisma.user.deleteMany({
          where: { id: { in: deletableUserIds } },
        });
      }
    } finally {
      await app.close();
    }
  });

  it('registers all Phase 3 modules in OpenAPI and dynamically serves all 5 Phase 3 modes & category schemas (`en` + `ml`)', async () => {
    expect(PHASE3_MODULE_NAMES).toEqual([
      'visits',
      'reviews',
      'me/analytics',
      'me/appeals',
      'listings/batchDraft',
      'verifications/govtId',
      'ai-connect/clientPolicies',
      'admin/appeals',
      'admin/geography',
      'admin/schemas',
      'admin/mcpUsage',
    ]);

    const spec = getOpenApiDocument(app);
    const paths = Object.keys((spec as { paths?: Record<string, unknown> }).paths ?? {});
    for (const p3Path of [
      '/v1/conversations/{id}/visits',
      '/v1/visits/{id}/confirm',
      '/v1/visits/{id}/reschedule',
      '/v1/visits/{id}/cancel',
      '/v1/visits/{id}/complete',
      '/v1/safe-meet-spots',
      '/v1/conversations/{id}/review',
      '/v1/reviews/{id}',
      '/v1/users/{id}/reviews',
      '/v1/me/analytics',
      '/v1/me/appeals',
      '/v1/listings/batch-draft',
      '/v1/verification/govt-id/init',
      '/v1/verification/govt-id/status',
      '/v1/me/mcp-client-policies',
      '/v1/me/mcp-client-policies/{clientId}',
      '/v1/admin/appeals',
      '/v1/admin/appeals/{id}/decide',
      '/v1/admin/localities/{id}',
      '/v1/admin/categories/{key}/schema',
      '/v1/admin/mcp-usage',
      '/v1/admin/api-tokens/{id}',
    ]) {
      expect(paths, `Expected OpenAPI path ${p3Path}`).toContain(p3Path);
    }

    // Verify all 5 Phase 3 modes (`fashion`, `hobbies`, `pets`, `commercial`, `free`) render via /v1/modes
    const modesEnRes = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: { 'accept-language': 'en' },
    });
    expect(modesEnRes.statusCode).toBe(200);
    const modesEn = modesEnRes.json().data as Array<{
      key: string;
      enabled: boolean;
      names: { en: string; ml: string };
    }>;
    const enabledModeKeys = new Set(
      modesEn.filter((m) => m.enabled).map((m) => m.key),
    );
    for (const p3Mode of PHASE3_MODE_KEYS) {
      expect(enabledModeKeys.has(p3Mode), `Mode ${p3Mode} must be enabled`).toBe(true);
    }

    // Verify Malayalam localization on /v1/modes
    const modesMlRes = await app.inject({
      method: 'GET',
      url: '/v1/modes',
      headers: { 'accept-language': 'ml' },
    });
    expect(modesMlRes.statusCode).toBe(200);
    const petsModeMl = (
      modesMlRes.json().data as Array<{
        key: string;
        name: string;
        names: { en: string; ml: string };
      }>
    ).find((m) => m.key === 'pets');
    expect(petsModeMl).toBeDefined();
    expect(petsModeMl!.name).toBe(petsModeMl!.names.ml);

    // Verify dynamic category discovery & `/v1/categories/:key/schema` across all 5 Phase 3 modes
    for (const p3Mode of PHASE3_MODE_KEYS) {
      const catsRes = await app.inject({
        method: 'GET',
        url: `/v1/categories?mode=${p3Mode}`,
      });
      expect(catsRes.statusCode).toBe(200);
      const modeCats = catsRes.json().data as Array<{
        key: string;
        modeKey: string;
        enabled: boolean;
      }>;
      expect(
        modeCats.length,
        `Expected seeded categories for Phase 3 mode ${p3Mode}`,
      ).toBeGreaterThan(0);

      const firstKey = modeCats[0]!.key;
      const schemaRes = await app.inject({
        method: 'GET',
        url: `/v1/categories/${encodeURIComponent(firstKey)}/schema`,
      });
      expect(schemaRes.statusCode).toBe(200);
      const schemaBody = schemaRes.json().data;
      expect(schemaBody.categoryKey).toBe(firstKey);
      expect(schemaBody.modeKey).toBe(p3Mode);
      expect(Array.isArray(schemaBody.fields)).toBe(true);
      expect(schemaBody.fields.length).toBeGreaterThan(0);

      if (p3Mode === 'free') {
        expect(schemaBody.allowedListingTypes).toEqual(['GIVEAWAY']);
      }
    }
  });

  it('blocks protected wildlife & `< 8 weeks` pets with 422 (and > 50 batch items with 400) while allowing legal `>= 8 weeks` domestic pets', async () => {
    // 1. Protected Indian wildlife (Star Tortoise / WPA 1972) blocked on batch-draft with 422
    const wildlifeBatchRes = await app.inject({
      method: 'POST',
      url: '/v1/listings/batch-draft',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        source: 'DEALER_API',
        items: [
          {
            clientRefId: 'wild-1',
            categoryKey: 'pets.dogs',
            listingType: 'GIVEAWAY',
            title: 'Live Indian Star Tortoise pair for home garden',
            description: 'Healthy tortoise pair available in Ernakulam',
            priceInr: 0,
            location: KOCHI_INFOPARK,
          },
        ],
      },
    });
    expect(wildlifeBatchRes.statusCode).toBe(422);
    expect(wildlifeBatchRes.json().error.details?.[0]?.issue).toBe(
      'WPA_PROTECTED_SPECIES',
    );

    // 2. Underage `< 8 weeks` puppy blocked on both single draft & batch-draft with 422
    const underageSingleRes = await app.inject({
      method: 'POST',
      url: '/v1/listings',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        categoryKey: 'pets.dogs',
        listingType: 'SALE',
        title: 'Cute 5 week old Labrador puppy for sale',
        description: 'Home bred puppy, 35 days old',
        priceInr: 12000,
        attributes: {
          species: 'dog',
          breed: 'Labrador Retriever',
          age_weeks: 5,
          vaccinated: false,
          is_adoption: false,
        },
        location: KOCHI_INFOPARK,
      },
    });
    expect(underageSingleRes.statusCode).toBe(422);

    const underageBatchRes = await app.inject({
      method: 'POST',
      url: '/v1/listings/batch-draft',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        items: [
          {
            clientRefId: 'pup-underage',
            categoryKey: 'pets.dogs',
            listingType: 'SALE',
            title: 'Playful 6 weeks Golden Retriever puppy',
            priceInr: 15000,
            attributes: {
              species: 'dog',
              breed: 'Golden Retriever',
              age_weeks: 6,
              vaccinated: false,
              is_adoption: false,
            },
            location: KOCHI_INFOPARK,
          },
        ],
      },
    });
    expect(underageBatchRes.statusCode).toBe(422);

    // 3. Batch size > 50 items rejected with 400 VALIDATION_ERROR
    const tooManyItems = Array.from({ length: 51 }, (_, idx) => ({
      clientRefId: `item-${idx}`,
      categoryKey: 'hobbies.books',
      listingType: 'SALE',
      title: `Malayalam Literature Collection Vol ${idx + 1}`,
      priceInr: 250,
      condition: 'GOOD',
      location: KOCHI_INFOPARK,
    }));
    const overCapRes = await app.inject({
      method: 'POST',
      url: '/v1/listings/batch-draft',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: { items: tooManyItems },
    });
    expect(overCapRes.statusCode).toBe(400);
    expect(overCapRes.json().error.code).toBe('VALIDATION_ERROR');

    // 4. Legal `>= 8 weeks` vaccinated domestic pet + Phase 3 free giveaway succeed in batch-draft (`201`)
    const validBatchRes = await app.inject({
      method: 'POST',
      url: '/v1/listings/batch-draft',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        source: 'CSV_IMPORT',
        items: [
          {
            clientRefId: 'legal-pup-12w',
            categoryKey: 'pets.dogs',
            listingType: 'SALE',
            title: '12 weeks old vaccinated Labrador Retriever puppy',
            description: 'Fully weaned, first DHPPi + deworming completed with vet record.',
            priceInr: 14000,
            condition: 'NEW',
            attributes: {
              species: 'dog',
              breed: 'Labrador Retriever',
              age_weeks: 12,
              vaccinated: true,
              is_adoption: false,
            },
            location: KOCHI_INFOPARK,
          },
          {
            clientRefId: 'free-books-1',
            categoryKey: 'free.books_study',
            listingType: 'GIVEAWAY',
            title: 'Free NCERT Class 12 Physics & Maths textbooks',
            description: 'Pickup near Kakkanad metro station.',
            priceInr: 0,
            condition: 'GOOD',
            attributes: {
              item_category_tag: 'books',
              pickup_size: 'small',
              pickup_by: '2026-12-31',
            },
            location: KOCHI_INFOPARK,
          },
        ],
      },
    });
    expect(validBatchRes.statusCode).toBe(201);
    const batchData = validBatchRes.json().data;
    expect(batchData.createdCount).toBe(2);
    expect(batchData.failedCount).toBe(0);
    expect(batchData.created).toHaveLength(2);
    for (const item of batchData.created as Array<{ listingId: string; status: string }>) {
      expect(item.status).toBe('DRAFT');
      createdListingIds.push(item.listingId);
    }
  });

  it('enforces Visit `exactLocationRevealed` privacy guard (`false` on PROPOSED/RESCHEDULED/COMPLETED, `true` ONLY on CONFIRMED) and serves SafeMeetSpots', async () => {
    // 1. Curated SafeMeetSpot discovery near Kochi Infopark
    const spotsRes = await app.inject({
      method: 'GET',
      url: `/v1/safe-meet-spots?lat=${KOCHI_INFOPARK.lat}&lng=${KOCHI_INFOPARK.lng}&radiusKm=25&limit=10`,
    });
    expect(spotsRes.statusCode).toBe(200);
    const spots = spotsRes.json().data.items as Array<{
      id: string;
      distanceMeters: number;
    }>;
    expect(spots.length).toBeGreaterThan(0);

    // 2. Buyer opens a conversation on seller's ACTIVE listing
    const convRes = await app.inject({
      method: 'POST',
      url: '/v1/conversations',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        listingId: activeSellerListingId,
        initialMessage: 'Hi, can I inspect the kurta tomorrow evening?',
      },
    });
    expect([200, 201]).toContain(convRes.statusCode);
    const conversationId = convRes.json().data.id as string;
    createdConversationIds.push(conversationId);

    // 3. Buyer proposes a visit -> status is PROPOSED, exactLocationRevealed MUST be false, revealedPoint MUST be null
    const futureIso = new Date(Date.now() + 24 * 3_600_000).toISOString();
    const proposeRes = await app.inject({
      method: 'POST',
      url: `/v1/conversations/${conversationId}/visits`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        scheduledAt: futureIso,
        safeMeetSpotId,
        notes: 'Can meet at the security desk',
      },
    });
    expect(proposeRes.statusCode).toBe(201);
    const proposedVisit = proposeRes.json().data;
    expect(proposedVisit.status).toBe('PROPOSED');
    expect(proposedVisit.exactLocationRevealed).toBe(false);
    expect(proposedVisit.revealedPoint).toBeNull();

    const visitId = proposedVisit.id as string;

    // List visits while PROPOSED -> exactLocationRevealed still strictly false
    const listProposedRes = await app.inject({
      method: 'GET',
      url: `/v1/conversations/${conversationId}/visits`,
      headers: { authorization: `Bearer ${buyerToken}` },
    });
    expect(listProposedRes.statusCode).toBe(200);
    expect(listProposedRes.json().data[0].exactLocationRevealed).toBe(false);
    expect(listProposedRes.json().data[0].revealedPoint).toBeNull();

    // Turn-taking guard: proposer (buyer) cannot confirm their own visit proposal
    const selfConfirmRes = await app.inject({
      method: 'POST',
      url: `/v1/visits/${visitId}/confirm`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { revealExactLocation: true },
    });
    expect(selfConfirmRes.statusCode).toBe(403);

    // 4. Counterparty (seller) confirms visit -> status is CONFIRMED, exactLocationRevealed becomes true!
    const confirmRes = await app.inject({
      method: 'POST',
      url: `/v1/visits/${visitId}/confirm`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        revealExactLocation: true,
        note: 'Confirmed, see you then!',
      },
    });
    expect(confirmRes.statusCode).toBe(200);
    const confirmedVisit = confirmRes.json().data;
    expect(confirmedVisit.status).toBe('CONFIRMED');
    expect(confirmedVisit.exactLocationRevealed).toBe(true);
    expect(confirmedVisit.revealedPoint).not.toBeNull();
    expect(confirmedVisit.revealedPoint.lat).toBeCloseTo(KOCHI_INFOPARK.lat, 4);
    expect(confirmedVisit.revealedPoint.lng).toBeCloseTo(KOCHI_INFOPARK.lng, 4);

    // 5. Rescheduling revokes exactLocationRevealed back to false immediately
    const rescheduledIso = new Date(Date.now() + 36 * 3_600_000).toISOString();
    const reschedRes = await app.inject({
      method: 'POST',
      url: `/v1/visits/${visitId}/reschedule`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        scheduledAt: rescheduledIso,
        safeMeetSpotId,
        notes: 'Shifted to next afternoon',
      },
    });
    expect(reschedRes.statusCode).toBe(200);
    expect(reschedRes.json().data.status).toBe('RESCHEDULED');
    expect(reschedRes.json().data.exactLocationRevealed).toBe(false);
    expect(reschedRes.json().data.revealedPoint).toBeNull();

    // Buyer (now counterparty to seller's reschedule) re-confirms
    const reconfirmRes = await app.inject({
      method: 'POST',
      url: `/v1/visits/${visitId}/confirm`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { revealExactLocation: true },
    });
    expect(reconfirmRes.statusCode).toBe(200);
    expect(reconfirmRes.json().data.status).toBe('CONFIRMED');
    expect(reconfirmRes.json().data.exactLocationRevealed).toBe(true);

    // 6. Before deal is COMPLETED, post-deal review submission is blocked with 409 (and 403 for non-participant)
    const prematureReviewRes = await app.inject({
      method: 'POST',
      url: `/v1/conversations/${conversationId}/review`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        rating: 5,
        comment: 'Trying to review before visit completes',
        tags: ['PUNCTUAL'],
      },
    });
    expect(prematureReviewRes.statusCode).toBe(409);

    const outsiderReviewRes = await app.inject({
      method: 'POST',
      url: `/v1/conversations/${conversationId}/review`,
      headers: { authorization: `Bearer ${outsiderToken}` },
      payload: {
        rating: 5,
        tags: ['POLITE'],
      },
    });
    expect(outsiderReviewRes.statusCode).toBe(403);

    // 7. Complete visit -> transitions conversation dealStage to COMPLETED & revokes exactLocationRevealed
    const completeRes = await app.inject({
      method: 'POST',
      url: `/v1/visits/${visitId}/complete`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: { outcome: 'COMPLETED', notes: 'Smooth handover completed' },
    });
    expect(completeRes.statusCode).toBe(200);
    expect(completeRes.json().data.status).toBe('COMPLETED');
    expect(completeRes.json().data.dealStage).toBe('COMPLETED');
    expect(completeRes.json().data.exactLocationRevealed).toBe(false);
    expect(completeRes.json().data.revealedPoint).toBeNull();

    // 8. After COMPLETED, post-deal review succeeds with 201 + atomic ratingAvg/ratingCount recomputation
    const createReviewRes = await app.inject({
      method: 'POST',
      url: `/v1/conversations/${conversationId}/review`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        rating: 4,
        comment: 'Item matched photos and seller was on time.',
        tags: ['PUNCTUAL', 'ITEM_AS_DESCRIBED'],
      },
    });
    expect(createReviewRes.statusCode).toBe(201);
    const createdReview = createReviewRes.json().data;
    expect(createdReview.rating).toBe(4);
    expect(createdReview.revieweeId).toBe(sellerId);

    // Duplicate review on same conversation by same reviewer -> 409 CONFLICT
    const dupReviewRes = await app.inject({
      method: 'POST',
      url: `/v1/conversations/${conversationId}/review`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { rating: 5, tags: ['POLITE'] },
    });
    expect(dupReviewRes.statusCode).toBe(409);

    // Single edit within 48h succeeds (`200`), updating ratingAvg from 4 -> 5; second edit rejected (`409`)
    const editReviewRes = await app.inject({
      method: 'PATCH',
      url: `/v1/reviews/${createdReview.id}`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        rating: 5,
        comment: 'Updated: truly 5-star experience!',
      },
    });
    expect(editReviewRes.statusCode).toBe(200);
    expect(editReviewRes.json().data.rating).toBe(5);
    expect(editReviewRes.json().data.editCount).toBe(1);

    const secondEditRes = await app.inject({
      method: 'PATCH',
      url: `/v1/reviews/${createdReview.id}`,
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: { rating: 3 },
    });
    expect(secondEditRes.statusCode).toBe(409);

    // Public GET /v1/users/:id/reviews reflects atomic ratingAvg=5, ratingCount=1, with zero PII leaked
    const userReviewsRes = await app.inject({
      method: 'GET',
      url: `/v1/users/${sellerId}/reviews`,
    });
    expect(userReviewsRes.statusCode).toBe(200);
    const reviewsPayload = userReviewsRes.json();
    expect(reviewsPayload.data.ratingAvg).toBe(5);
    expect(reviewsPayload.data.ratingCount).toBe(1);
    expect(reviewsPayload.data.items).toHaveLength(1);
    assertNoLeakedPiiOrLocation(reviewsPayload);

    // Seed a ListingStatsDaily row and verify GET /v1/me/analytics?window=30d funnel aggregation
    const todayUtc = new Date();
    const dayOnly = new Date(
      Date.UTC(
        todayUtc.getUTCFullYear(),
        todayUtc.getUTCMonth(),
        todayUtc.getUTCDate(),
      ),
    );
    await app.prisma.listingStatsDaily.upsert({
      where: {
        listingId_day: {
          listingId: activeSellerListingId,
          day: dayOnly,
        },
      },
      create: {
        listingId: activeSellerListingId,
        day: dayOnly,
        viewsCount: 40,
        savesCount: 8,
        chatsCount: 2,
        callsCount: 1,
      },
      update: {
        viewsCount: 40,
        savesCount: 8,
        chatsCount: 2,
      },
    });

    const analyticsRes = await app.inject({
      method: 'GET',
      url: '/v1/me/analytics?window=30d',
      headers: { authorization: `Bearer ${sellerToken}` },
    });
    expect(analyticsRes.statusCode).toBe(200);
    const analytics = analyticsRes.json().data;
    expect(analytics.views).toBeGreaterThanOrEqual(40);
    expect(analytics.saves).toBeGreaterThanOrEqual(8);
    expect(analytics.chats).toBeGreaterThanOrEqual(2);
    expect(analytics.deals).toBeGreaterThanOrEqual(1);
    expect(analytics.dailySeries.length).toBe(30);
  });

  it('enforces 4-eyes appeal governance (`reviewerId !== originalModeratorId` -> 403), `MODERATOR` Tier 4 overturn -> 403, `ADMIN` Tier 4 overturn -> 200, and allows SUSPENDED owners to appeal', async () => {
    // 1. Moderator M1 permanently suspends (Tier 4: durationDays = null) suspendedCandidateId
    const suspendRes = await app.inject({
      method: 'POST',
      url: `/v1/admin/users/${suspendedCandidateId}/suspend`,
      headers: { authorization: `Bearer ${mod1Token}` },
      payload: {
        action: 'SUSPEND_USER',
        reason: 'Automated Tier 4 fraud cluster false-positive test',
        reasonCode: 'TIER_4_FRAUD_CLUSTER',
        durationDays: null,
      },
    });
    expect(suspendRes.statusCode).toBe(200);
    expect(suspendRes.json().data.status).toBe('SUSPENDED');
    const moderationActionId = suspendRes.json().data.moderationActionId as string;

    // 2. SUSPENDED user submits an appeal within 7-day window (`POST /v1/me/appeals` -> 201)
    const submitAppealRes = await app.inject({
      method: 'POST',
      url: '/v1/me/appeals',
      headers: { authorization: `Bearer ${suspendedCandidateToken}` },
      payload: {
        moderationActionId,
        reasonText:
          'I am a genuine Kochi seller and my photos were taken at home; requesting human review.',
      },
    });
    expect(submitAppealRes.statusCode).toBe(201);
    const appeal = submitAppealRes.json().data;
    expect(appeal.status).toBe('SUBMITTED');
    expect(appeal.originalModeratorId).toBe(mod1Id);
    expect(appeal.isTier4PermanentBan).toBe(true);
    const appealId = appeal.id as string;
    createdAppealIds.push(appealId);

    // SUSPENDED user can also list their submitted appeals
    const myAppealsRes = await app.inject({
      method: 'GET',
      url: '/v1/me/appeals',
      headers: { authorization: `Bearer ${suspendedCandidateToken}` },
    });
    expect(myAppealsRes.statusCode).toBe(200);
    expect(myAppealsRes.json().data.some((a: { id: string }) => a.id === appealId)).toBe(
      true,
    );

    // 3. 4-Eyes guard: original Moderator M1 attempting to decide their own moderation action -> 403 FORBIDDEN
    const selfDecideRes = await app.inject({
      method: 'POST',
      url: `/v1/admin/appeals/${appealId}/decide`,
      headers: { authorization: `Bearer ${mod1Token}` },
      payload: {
        decision: 'REJECT_UPHOLD',
        reasonCode: 'SELF_REVIEW_ATTEMPT',
      },
    });
    expect(selfDecideRes.statusCode).toBe(403);
    expect(selfDecideRes.json().error.code).toBe('FORBIDDEN');

    // 4. Tier 4 Privilege guard: distinct Moderator M2 attempting APPROVE_OVERTURN on Tier 4 ban -> 403 FORBIDDEN
    const mod2OverturnTier4Res = await app.inject({
      method: 'POST',
      url: `/v1/admin/appeals/${appealId}/decide`,
      headers: { authorization: `Bearer ${mod2Token}` },
      payload: {
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_VERIFIED',
        decisionNote: 'Mod2 attempting to overturn permanent Tier 4 ban',
      },
    });
    expect(mod2OverturnTier4Res.statusCode).toBe(403);
    expect(mod2OverturnTier4Res.json().error.code).toBe('FORBIDDEN');

    // 5. ADMIN overturns Tier 4 appeal cleanly -> 200 OVERTURNED and lifts user suspension to ACTIVE
    const adminOverturnRes = await app.inject({
      method: 'POST',
      url: `/v1/admin/appeals/${appealId}/decide`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        decision: 'APPROVE_OVERTURN',
        reasonCode: 'FALSE_POSITIVE_VERIFIED',
        decisionNote: 'Verified original camera originals; lifting permanent suspension.',
      },
    });
    expect(adminOverturnRes.statusCode).toBe(200);
    const decidedAppeal = adminOverturnRes.json().data;
    expect(decidedAppeal.status).toBe('OVERTURNED');
    expect(decidedAppeal.reviewerId).toBe(adminId);

    const restoredUser = await app.prisma.user.findUnique({
      where: { id: suspendedCandidateId },
      select: { status: true, suspendedUntil: true },
    });
    expect(restoredUser?.status).toBe('ACTIVE');
    expect(restoredUser?.suspendedUntil).toBeNull();
  });

  it('rejects raw Aadhaar/PAN inputs on GOVT_ID KYC with 400 and duplicate `providerRef` across users with 409', async () => {
    // 1. Raw Aadhaar field rejected with 400
    const rawKeyRes = await app.inject({
      method: 'POST',
      url: '/v1/verification/govt-id/init',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        documentType: 'DIGILOCKER',
        redirectReturnUrl: 'https://sellox.in/kyc/callback',
        aadhaarNumber: '2345 6789 0123',
      },
    });
    expect(rawKeyRes.statusCode).toBe(400);
    expect(rawKeyRes.json().error.code).toBe('VALIDATION_ERROR');

    // 2. Raw 12-digit Aadhaar embedded inside providerRef or maskedTarget rejected with 400
    const rawInRefRes = await app.inject({
      method: 'POST',
      url: '/v1/verification/govt-id/init',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        documentType: 'DIGILOCKER',
        redirectReturnUrl: 'https://sellox.in/kyc/callback',
        providerRef: 'ref-2345-6789-0123',
      },
    });
    expect(rawInRefRes.statusCode).toBe(400);

    // 3. Valid tokenized DigiLocker KYC session init succeeds (200) & persists only providerRef + maskedTarget
    const sharedProviderRef = `kyc_dl_tok_${makeSuffix()}`;
    const validInitRes = await app.inject({
      method: 'POST',
      url: '/v1/verification/govt-id/init',
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        documentType: 'DIGILOCKER',
        redirectReturnUrl: 'https://sellox.in/kyc/callback',
        providerRef: sharedProviderRef,
        maskedTarget: 'XXXX-XXXX-4210',
      },
    });
    expect(validInitRes.statusCode).toBe(200);
    expect(validInitRes.json().data.providerRef).toBe(sharedProviderRef);
    expect(validInitRes.json().data.maskedTarget).toBe('XXXX-XXXX-4210');
    expect(validInitRes.json().data.status).toBe('PENDING');

    const statusRes = await app.inject({
      method: 'GET',
      url: '/v1/verification/govt-id/status',
      headers: { authorization: `Bearer ${sellerToken}` },
    });
    expect(statusRes.statusCode).toBe(200);
    expect(statusRes.json().data.providerRef).toBe(sharedProviderRef);
    expect(statusRes.json().data.maskedTarget).toBe('XXXX-XXXX-4210');

    // 4. Another user attempting to bind the same providerRef is rejected with 409 CONFLICT
    const dupProviderRefRes = await app.inject({
      method: 'POST',
      url: '/v1/verification/govt-id/init',
      headers: { authorization: `Bearer ${buyerToken}` },
      payload: {
        documentType: 'DIGILOCKER',
        redirectReturnUrl: 'https://sellox.in/kyc/callback',
        providerRef: sharedProviderRef,
        maskedTarget: 'XXXX-XXXX-4210',
      },
    });
    expect(dupProviderRefRes.statusCode).toBe(409);
    expect(dupProviderRefRes.json().error.code).toBe('CONFLICT');
  });

  it('rejects `USER` with 403 on all new `/v1/admin/*` routes and executes admin geography, schema editor, MCP governance & client policy routes', async () => {
    const dummyUuid = '00000000-0000-4000-8000-000000000099';

    const userForbiddenChecks: Array<{
      method: 'GET' | 'POST' | 'PATCH' | 'DELETE';
      url: string;
      payload?: Record<string, unknown>;
    }> = [
      { method: 'GET', url: '/v1/admin/appeals' },
      {
        method: 'POST',
        url: `/v1/admin/appeals/${dummyUuid}/decide`,
        payload: { decision: 'REJECT_UPHOLD', reasonCode: 'NO_ACCESS' },
      },
      {
        method: 'PATCH',
        url: `/v1/admin/localities/${dummyUuid}`,
        payload: { isServiceActive: true },
      },
      {
        method: 'PATCH',
        url: '/v1/admin/categories/hobbies.books/schema',
        payload: { requiresCondition: true },
      },
      { method: 'GET', url: '/v1/admin/mcp-usage' },
      { method: 'DELETE', url: `/v1/admin/api-tokens/${dummyUuid}` },
    ];

    for (const check of userForbiddenChecks) {
      const res = await app.inject({
        method: check.method,
        url: check.url,
        headers: { authorization: `Bearer ${sellerToken}` },
        ...(check.payload ? { payload: check.payload } : {}),
      });
      expect(
        res.statusCode,
        `Expected USER -> 403 on ${check.method} ${check.url}`,
      ).toBe(403);
    }

    // 1. Admin Geography Editor (`PATCH /v1/admin/localities/:id`)
    const locality = await app.prisma.locality.findFirst({
      where: { isServiceActive: true },
      select: { id: true, isServiceActive: true, defaultRadiusM: true },
    });
    expect(locality).not.toBeNull();
    originalLocalitySnapshot = locality!;

    const patchLocRes = await app.inject({
      method: 'PATCH',
      url: `/v1/admin/localities/${locality!.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        isServiceActive: true,
        defaultRadiusKm: 4.5,
      },
    });
    expect(patchLocRes.statusCode).toBe(200);
    expect(patchLocRes.json().data.defaultRadiusKm).toBe(4.5);

    // 2. Admin Category Schema Editor (`PATCH /v1/admin/categories/:key/schema`) + Redis bust
    const cat = await app.prisma.category.findFirst({
      where: { modeKey: 'hobbies', enabled: true },
      select: { id: true, key: true, schemaVersion: true, schemaJson: true },
    });
    expect(cat).not.toBeNull();
    originalCategorySnapshot = cat!;

    // Warm Redis cache first
    const beforeSchemaRes = await app.inject({
      method: 'GET',
      url: `/v1/categories/${encodeURIComponent(cat!.key)}/schema`,
    });
    expect(beforeSchemaRes.statusCode).toBe(200);
    const prevVersion = beforeSchemaRes.json().data.schemaVersion as number;

    const patchSchemaRes = await app.inject({
      method: 'PATCH',
      url: `/v1/admin/categories/${encodeURIComponent(cat!.key)}/schema`,
      headers: { authorization: `Bearer ${adminToken}` },
      payload: {
        ...beforeSchemaRes.json().data,
      },
    });
    expect(patchSchemaRes.statusCode).toBe(200);
    expect(patchSchemaRes.json().data.schemaVersion).toBe(prevVersion + 1);

    // Subsequent GET /v1/categories/:key/schema immediately reflects busted Redis cache & bumped version
    const afterSchemaRes = await app.inject({
      method: 'GET',
      url: `/v1/categories/${encodeURIComponent(cat!.key)}/schema`,
    });
    expect(afterSchemaRes.statusCode).toBe(200);
    expect(afterSchemaRes.json().data.schemaVersion).toBe(prevVersion + 1);

    // 3. Admin MCP Usage & Instant PAT Cache Eviction (`DELETE /v1/admin/api-tokens/:id`)
    const tokenHash = crypto
      .createHash('sha256')
      .update(`sx_pat_test_${makeSuffix()}`)
      .digest('hex');
    const pat = await app.prisma.apiToken.create({
      data: {
        userId: sellerId,
        kind: 'PAT',
        name: 'P3QA Test Agent PAT',
        tokenPrefix: 'sx_pat_p3qa',
        tokenHash,
        scopes: ['LISTINGS_READ'],
        quotaTier: 'FREE',
      },
    });
    createdApiTokenIds.push(pat.id);

    const cacheKey = patRedisCacheKey(tokenHash);
    await app.redis.set(cacheKey, JSON.stringify({ userId: sellerId }), 'EX', 300);
    expect(await app.redis.get(cacheKey)).not.toBeNull();

    const mcpUsageRes = await app.inject({
      method: 'GET',
      url: '/v1/admin/mcp-usage?windowHours=24',
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(mcpUsageRes.statusCode).toBe(200);
    expect(mcpUsageRes.json().data.activePatCount).toBeGreaterThanOrEqual(1);

    const revokeTokenRes = await app.inject({
      method: 'DELETE',
      url: `/v1/admin/api-tokens/${pat.id}`,
      headers: { authorization: `Bearer ${adminToken}` },
    });
    expect(revokeTokenRes.statusCode).toBe(200);
    expect(revokeTokenRes.json().data.revoked).toBe(true);
    expect(revokeTokenRes.json().data.cacheKeyEvicted).toBe(true);
    expect(await app.redis.get(cacheKey)).toBeNull();

    // 4. Per-client MCP approval policies (`P3-MCP-01` wired in Phase 3 modules)
    const clientSlug = `p3qa-client-${makeSuffix()}`;
    const mcpClient = await app.prisma.mcpClient.create({
      data: {
        clientId: clientSlug,
        name: 'P3QA Claude Client',
        redirectUris: ['http://localhost:3399/cb'],
        allowedScopes: ['LISTINGS_READ', 'LISTINGS_WRITE'],
      },
    });
    createdMcpClientIds.push(mcpClient.id);

    const putPolicyRes = await app.inject({
      method: 'PUT',
      url: `/v1/me/mcp-client-policies/${clientSlug}`,
      headers: { authorization: `Bearer ${sellerToken}` },
      payload: {
        defaultRule: 'ALLOW_LOW_RISK',
        kindOverrides: {
          PUBLISH_LISTING: 'ALWAYS_ASK',
        },
      },
    });
    expect(putPolicyRes.statusCode).toBe(200);
    expect(putPolicyRes.json().data.defaultRule).toBe('ALLOW_LOW_RISK');

    const getPoliciesRes = await app.inject({
      method: 'GET',
      url: '/v1/me/mcp-client-policies',
      headers: { authorization: `Bearer ${sellerToken}` },
    });
    expect(getPoliciesRes.statusCode).toBe(200);
    expect(
      getPoliciesRes
        .json()
        .data.policies.some((p: { clientId: string }) => p.clientId === clientSlug),
    ).toBe(true);
  });
});
