import { QUEUE_NAMES, apiSuccessSchema } from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const ExportBundleResponseSchema = z.object({
  exportJobId: z.string().uuid(),
  generatedAt: z.string().datetime(),
  dataStandard: z.literal('DPDP_2023_INDIA'),
  profile: z.object({
    id: z.string().uuid(),
    displayName: z.string(),
    email: z.string().nullable(),
    phoneE164: z.string().nullable(),
    language: z.string(),
    role: z.string(),
    status: z.string(),
    preferredModeKey: z.string(),
    privacyPrefs: z.unknown(),
    alertPrefs: z.unknown(),
    quietHours: z.unknown(),
    createdAt: z.string().datetime(),
  }),
  verifications: z.array(
    z.object({
      id: z.string().uuid(),
      type: z.string(),
      status: z.string(),
      maskedTarget: z.string().nullable(),
      verifiedAt: z.string().datetime().nullable(),
      createdAt: z.string().datetime(),
    }),
  ),
  listings: z.array(
    z.object({
      id: z.string().uuid(),
      publicCode: z.string(),
      modeKey: z.string(),
      categoryKey: z.string(),
      listingType: z.string(),
      status: z.string(),
      title: z.string(),
      description: z.string(),
      priceInr: z.number().int(),
      localityName: z.string(),
      district: z.string(),
      locationPrecision: z.string(),
      attributes: z.unknown(),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
    }),
  ),
  savedSearches: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      modeKey: z.string(),
      categoryKey: z.string().nullable(),
      filtersJson: z.unknown(),
      alertFrequency: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
  watchlist: z.array(
    z.object({
      listingId: z.string().uuid(),
      createdAt: z.string().datetime(),
    }),
  ),
  sentMessages: z.array(
    z.object({
      id: z.string().uuid(),
      conversationId: z.string().uuid(),
      type: z.string(),
      body: z.string().nullable(),
      createdAt: z.string().datetime(),
    }),
  ),
  consents: z.array(
    z.object({
      purpose: z.string(),
      policyVersion: z.string(),
      granted: z.boolean(),
      locale: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
  devices: z.array(
    z.object({
      id: z.string().uuid(),
      platform: z.string(),
      appVersion: z.string().nullable(),
      locale: z.string(),
      createdAt: z.string().datetime(),
    }),
  ),
});

const meExportRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'POST',
    url: '/v1/me/export',
    config: {
      rateLimit: 'RATE_WRITE',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Generate a DPDP 2023 personal data export bundle excluding other users private data',
      response: {
        200: apiSuccessSchema(ExportBundleResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const now = new Date();
      const exportJobId = globalThis.crypto.randomUUID();

      const [
        user,
        verifications,
        listings,
        savedSearches,
        watches,
        sentMessages,
        consents,
        devices,
      ] = await Promise.all([
        app.prisma.user.findUnique({
          where: { id: userId },
          select: {
            id: true,
            displayName: true,
            email: true,
            phoneE164: true,
            language: true,
            role: true,
            status: true,
            preferredModeKey: true,
            privacyPrefs: true,
            alertPrefs: true,
            quietHours: true,
            createdAt: true,
          },
        }),
        app.prisma.verification.findMany({
          where: { userId },
          select: {
            id: true,
            type: true,
            status: true,
            maskedTarget: true,
            verifiedAt: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        app.prisma.listing.findMany({
          where: { sellerId: userId, deletedAt: null },
          select: {
            id: true,
            publicCode: true,
            modeKey: true,
            categoryKey: true,
            listingType: true,
            status: true,
            title: true,
            description: true,
            priceInr: true,
            localityName: true,
            district: true,
            locationPrecision: true,
            attributes: true,
            createdAt: true,
            updatedAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        app.prisma.savedSearch.findMany({
          where: { userId, deletedAt: null },
          select: {
            id: true,
            name: true,
            modeKey: true,
            category: true,
            filtersJson: true,
            alertFrequency: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        app.prisma.watch.findMany({
          where: { userId },
          select: {
            listingId: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        // Strictly export only messages authored by the requesting user (excludes counterparties' private messages/PII)
        app.prisma.message.findMany({
          where: { senderId: userId, deletedAt: null },
          select: {
            id: true,
            conversationId: true,
            type: true,
            body: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
          take: 5000,
        }),
        app.prisma.userConsentRecord.findMany({
          where: { userId },
          select: {
            purpose: true,
            policyVersion: true,
            granted: true,
            locale: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
        app.prisma.device.findMany({
          where: { userId },
          select: {
            id: true,
            platform: true,
            appVersion: true,
            locale: true,
            createdAt: true,
          },
          orderBy: { createdAt: 'desc' },
        }),
      ]);

      if (!user) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
      }

      // Notify async DPDP audit pipeline (best effort when queue is registered)
      await app.queues
        .enqueue(QUEUE_NAMES.DPDP_EXPORT, {
          exportJobId,
          userId,
          requestedAtIso: now.toISOString(),
          language: req.authUser.lang ?? (user.language === 'ml' ? 'ml' : 'en'),
        })
        .catch(() => {
          // Do not fail synchronous bundle download if async audit enqueue fails
        });

      return {
        data: {
          exportJobId,
          generatedAt: now.toISOString(),
          dataStandard: 'DPDP_2023_INDIA' as const,
          profile: {
            id: user.id,
            displayName: user.displayName,
            email: user.email,
            phoneE164: user.phoneE164,
            language: user.language,
            role: user.role,
            status: user.status,
            preferredModeKey: user.preferredModeKey,
            privacyPrefs: user.privacyPrefs,
            alertPrefs: user.alertPrefs,
            quietHours: user.quietHours,
            createdAt: user.createdAt.toISOString(),
          },
          verifications: verifications.map((v) => ({
            ...v,
            verifiedAt: v.verifiedAt ? v.verifiedAt.toISOString() : null,
            createdAt: v.createdAt.toISOString(),
          })),
          listings: listings.map((l) => ({
            ...l,
            createdAt: l.createdAt.toISOString(),
            updatedAt: l.updatedAt.toISOString(),
          })),
          savedSearches: savedSearches.map((s) => ({
            id: s.id,
            name: s.name,
            modeKey: s.modeKey,
            categoryKey: s.category ? s.category.key : null,
            filtersJson: s.filtersJson,
            alertFrequency: s.alertFrequency,
            createdAt: s.createdAt.toISOString(),
          })),
          watchlist: watches.map((w) => ({
            listingId: w.listingId,
            createdAt: w.createdAt.toISOString(),
          })),
          sentMessages: sentMessages.map((m) => ({
            ...m,
            createdAt: m.createdAt.toISOString(),
          })),
          consents: consents.map((c) => ({
            ...c,
            createdAt: c.createdAt.toISOString(),
          })),
          devices: devices.map((d) => ({
            ...d,
            createdAt: d.createdAt.toISOString(),
          })),
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default meExportRoutes;
