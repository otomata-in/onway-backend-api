import { loadQualifiedAtDates } from '../referrals/service.js';
import {
  ACTIVE_LISTING_LIMITS,
  CANONICAL_MODES_BY_KEY,
  RATE_LIMITS,
  SAVED_SEARCH_LIMITS,
} from '@sellox/config';
import {
  HH_MM_24H_REGEX,
  type QuietHoursConfig,
  QuietHoursConfigSchema,
  UpdateMeBodySchema,
  UserMeDtoSchema,
  type UserPreferencesDto,
  UserQuotasDtoSchema,
  type UserVerificationRecordDto,
} from '@sellox/contracts';
import {
  LanguageSchema,
  LocationPrecisionSchema,
  type ModeKey,
  ModeKeySchema,
  apiSuccessSchema,
} from '@sellox/contracts/core';
import type { Prisma, PrismaClient } from '@sellox/db';
import { REFERRAL_REWARD_CONSTANTS, computeReferralQuota } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { maskPhoneE164 } from '../auth/otpProvider.js';

const ExtendedUserQuotasDtoSchema = UserQuotasDtoSchema.extend({
  mcpDailyCallsLimit: z.number().int().positive(),
});

const ExtendedUserMeDtoSchema = UserMeDtoSchema.extend({
  quotas: ExtendedUserQuotasDtoSchema,
});

type ExtendedUserMeDto = z.infer<typeof ExtendedUserMeDtoSchema>;

const ExtendedUpdateMeBodySchema = UpdateMeBodySchema.extend({
  preferredLang: LanguageSchema.optional(),
  defaultLocationPrecision: LocationPrecisionSchema.optional(),
  quietHours: QuietHoursConfigSchema.optional(),
  alertPrefs: z.record(z.string(), z.boolean()).optional(),
});

type ExtendedUpdateMeBody = z.infer<typeof ExtendedUpdateMeBodySchema>;

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function formatHourAsHHMM(hour: unknown, fallback: string): string {
  if (typeof hour === 'string' && HH_MM_24H_REGEX.test(hour.trim())) {
    return hour.trim();
  }
  if (typeof hour === 'number' && Number.isInteger(hour) && hour >= 0 && hour <= 23) {
    return `${String(hour).padStart(2, '0')}:00`;
  }
  return fallback;
}

function normalizeQuietHours(raw: unknown): QuietHoursConfig {
  if (!isPlainObject(raw)) {
    return {
      enabled: false,
      startIst: '22:00',
      endIst: '07:00',
    };
  }
  const enabled = typeof raw.enabled === 'boolean' ? raw.enabled : false;
  const startIst = formatHourAsHHMM(raw.startIst ?? raw.startHour, '22:00');
  const endIst = formatHourAsHHMM(raw.endIst ?? raw.endHour, '07:00');
  return {
    enabled,
    startIst,
    endIst,
  };
}

function normalizeNotificationsMap(raw: unknown): Record<string, boolean> {
  const defaults: Record<string, boolean> = {
    newMatch: true,
    priceDrop: true,
    messages: true,
    offers: true,
    marketing: false,
  };
  if (!isPlainObject(raw)) {
    return defaults;
  }

  const out: Record<string, boolean> = { ...defaults };
  if (typeof raw.pushEnabled === 'boolean') {
    out.pushEnabled = raw.pushEnabled;
  }
  if (typeof raw.priceDropEnabled === 'boolean') {
    out.priceDrop = raw.priceDropEnabled;
  }
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v === 'boolean') {
      out[k] = v;
    }
  }
  return out;
}

function normalizeUserPreferences(user: {
  readonly preferredModeKey: string;
  readonly privacyPrefs: unknown;
  readonly alertPrefs: unknown;
  readonly quietHours: unknown;
}): UserPreferencesDto {
  const parsedMode = ModeKeySchema.safeParse(user.preferredModeKey);
  const preferredMode: ModeKey = parsedMode.success ? parsedMode.data : 'all';

  const privacy = isPlainObject(user.privacyPrefs) ? user.privacyPrefs : {};
  const parsedPrecision = LocationPrecisionSchema.safeParse(
    privacy.defaultPrecision ?? privacy.defaultLocationPrecision,
  );
  const defaultLocationPrecision = parsedPrecision.success
    ? parsedPrecision.data
    : 'APPROXIMATE';

  const fallbackRadius = CANONICAL_MODES_BY_KEY[preferredMode].defaultRadiusKm;
  const rawRadius = privacy.defaultRadiusKm;
  const defaultRadiusKm =
    typeof rawRadius === 'number' &&
    Number.isInteger(rawRadius) &&
    rawRadius >= 1 &&
    rawRadius <= 50
      ? rawRadius
      : Math.min(50, Math.max(1, fallbackRadius));

  const showPhoneOnApproved =
    typeof privacy.showPhoneOnApproved === 'boolean'
      ? privacy.showPhoneOnApproved
      : typeof privacy.showPhoneOnListing === 'boolean'
        ? privacy.showPhoneOnListing
        : false;

  const lowDataMode =
    typeof privacy.lowDataMode === 'boolean' ? privacy.lowDataMode : false;

  return {
    defaultLocationPrecision,
    preferredMode,
    defaultRadiusKm,
    showPhoneOnApproved,
    lowDataMode,
    quietHours: normalizeQuietHours(user.quietHours),
    notifications: normalizeNotificationsMap(user.alertPrefs),
  };
}

async function buildUserMePayload(
  prisma: PrismaClient,
  userId: string,
): Promise<ExtendedUserMeDto> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      verifications: {
        orderBy: { createdAt: 'asc' },
      },
    },
  });

  if (!user) {
    throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
  }

  if (user.status !== 'ACTIVE') {
    throw new ApiHttpError(
      'FORBIDDEN',
      `User account is ${user.status.toLowerCase()}`,
    );
  }

  const now = new Date();
  const since30d = new Date(now.getTime() - 30 * 86_400_000);

  const [
    activeListingsUsed,
    publishedLast30dCount,
    savedSearchesUsed,
    qualifiedReferralsCount,
  ] = await Promise.all([
    prisma.listing.count({
      where: {
        sellerId: user.id,
        deletedAt: null,
        status: {
          in: ['ACTIVE', 'RESERVED', 'PENDING_REVIEW'],
        },
      },
    }),
    typeof prisma.listing?.count === 'function'
      ? prisma.listing.count({
          where: {
            sellerId: user.id,
            deletedAt: null,
            publishedAt: { gte: since30d },
          },
        })
      : Promise.resolve(0),
    prisma.savedSearch.count({
      where: {
        userId: user.id,
        deletedAt: null,
      },
    }),
    typeof prisma.referral?.count === 'function'
      ? prisma.referral.count({
          where: {
            referrerUserId: user.id,
            status: 'QUALIFIED',
          },
        })
      : Promise.resolve(0),
  ]);

  const verificationsMap = new Map<string, UserVerificationRecordDto>();
  for (const v of user.verifications) {
    verificationsMap.set(v.type, {
      type: v.type,
      status: v.status,
      verifiedAt: v.verifiedAt ? v.verifiedAt.toISOString() : null,
    });
  }
  if (user.phoneVerified && !verificationsMap.has('PHONE')) {
    verificationsMap.set('PHONE', {
      type: 'PHONE',
      status: 'VERIFIED',
      verifiedAt: user.createdAt.toISOString(),
    });
  }
  if (user.emailVerified && !verificationsMap.has('EMAIL')) {
    verificationsMap.set('EMAIL', {
      type: 'EMAIL',
      status: 'VERIFIED',
      verifiedAt: user.createdAt.toISOString(),
    });
  }
  if (user.govtIdVerified && !verificationsMap.has('GOVT_ID')) {
    verificationsMap.set('GOVT_ID', {
      type: 'GOVT_ID',
      status: 'VERIFIED',
      verifiedAt: user.createdAt.toISOString(),
    });
  }

  const isPro = user.quotaTier === 'PRO' || user.isDealer;
  const qualifiedAtDates = await loadQualifiedAtDates(prisma, user.id);
  const computedQuota = computeReferralQuota(
    {
      qualifiedAtDates,
      qualifiedReferralsCount,
      quotaTier: user.quotaTier,
      isDealer: user.isDealer,
      monthlyAdLimitBase:
        user.monthlyAdLimitBase ?? REFERRAL_REWARD_CONSTANTS.BASELINE_FREE_MONTHLY_ADS,
      referralBonusAdsPerMonth: user.referralBonusAdsPerMonth ?? 0,
      referralBonusAdsExpiresAt: user.referralBonusAdsExpiresAt ?? null,
      referralBoostCreditsTotal: user.referralBoostCreditsTotal ?? 0,
      referralBoostCreditsUsed: user.referralBoostCreditsUsed ?? 0,
    },
    now,
  );
  const activeListingsLimit = computedQuota.effectiveMonthlyAdsLimit;
  const monthlyListingsUsed = Math.max(publishedLast30dCount, activeListingsUsed);
  const savedSearchesLimit = isPro
    ? SAVED_SEARCH_LIMITS.PRO
    : SAVED_SEARCH_LIMITS.FREE;
  const mcpDailyCallsLimit = isPro
    ? RATE_LIMITS.MCP_PRO_RPD
    : RATE_LIMITS.MCP_FREE_RPD;

  return {
    id: user.id,
    displayName: user.displayName,
    avatarUrl: user.avatarUrl,
    phoneMasked: user.phoneE164 ? maskPhoneE164(user.phoneE164) : null,
    email: user.email,
    language: user.language,
    role: user.role,
    status: user.status,
    quotaTier: user.quotaTier,
    isProSeller: isPro,
    verifications: [...verificationsMap.values()],
    preferences: normalizeUserPreferences(user),
    quotas: {
      activeListingsUsed,
      activeListingsLimit,
      monthlyListingsUsed,
      monthlyListingsLimit: activeListingsLimit,
      referralBoostCreditsAvailable: computedQuota.boostCreditsAvailable,
      referralBoostCreditsTotal: computedQuota.boostCreditsTotal,
      savedSearchesUsed,
      savedSearchesLimit,
      mcpDailyCallsLimit,
    },
    createdAt: user.createdAt.toISOString(),
  };
}

const meProfileRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'GET',
    url: '/v1/me',
    config: {
      rateLimit: 'RATE_DEFAULT',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Fetch authenticated user profile, verifications, preferences, and quotas',
      response: {
        200: apiSuccessSchema(ExtendedUserMeDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const data = await buildUserMePayload(app.prisma, req.authUser.userId);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'PATCH',
    url: '/v1/me',
    config: {
      rateLimit: 'RATE_WRITE',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Update authenticated user display name, language, avatar, or preferences',
      body: ExtendedUpdateMeBodySchema,
      response: {
        200: apiSuccessSchema(ExtendedUserMeDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const existing = await app.prisma.user.findUnique({
        where: { id: req.authUser.userId },
      });
      if (!existing) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authenticated user no longer exists');
      }
      if (existing.status !== 'ACTIVE') {
        throw new ApiHttpError(
          'FORBIDDEN',
          `User account is ${existing.status.toLowerCase()}`,
        );
      }

      const body: ExtendedUpdateMeBody = req.body;
      const updateData: Prisma.UserUpdateInput = {};

      if (body.displayName !== undefined) {
        updateData.displayName = body.displayName.trim();
      }

      const nextLanguage = body.language ?? body.preferredLang;
      if (nextLanguage !== undefined) {
        updateData.language = nextLanguage;
      }

      if (body.avatarMediaId !== undefined) {
        if (body.avatarMediaId === null) {
          updateData.avatarUrl = null;
        } else {
          const media = await app.prisma.listingMedia.findUnique({
            where: { id: body.avatarMediaId },
          });
          const resolvedUrl = media?.urlThumb ?? media?.urlCard ?? media?.urlFull ?? null;
          if (!media || !resolvedUrl) {
            throw new ApiHttpError('NOT_FOUND', 'Avatar media asset was not found');
          }
          updateData.avatarUrl = resolvedUrl;
        }
      }

      if (body.preferences?.preferredMode !== undefined) {
        updateData.preferredModeKey = body.preferences.preferredMode;
      }

      const nextPrecision =
        body.preferences?.defaultLocationPrecision ?? body.defaultLocationPrecision;
      const hasPrivacyMutation =
        nextPrecision !== undefined ||
        body.preferences?.defaultRadiusKm !== undefined ||
        body.preferences?.showPhoneOnApproved !== undefined ||
        body.preferences?.lowDataMode !== undefined;

      if (hasPrivacyMutation) {
        const currentPrivacy = isPlainObject(existing.privacyPrefs)
          ? { ...existing.privacyPrefs }
          : {};
        if (nextPrecision !== undefined) {
          currentPrivacy.defaultPrecision = nextPrecision;
        }
        if (body.preferences?.defaultRadiusKm !== undefined) {
          currentPrivacy.defaultRadiusKm = body.preferences.defaultRadiusKm;
        }
        if (body.preferences?.showPhoneOnApproved !== undefined) {
          currentPrivacy.showPhoneOnApproved = body.preferences.showPhoneOnApproved;
          currentPrivacy.showPhoneOnListing = body.preferences.showPhoneOnApproved;
        }
        if (body.preferences?.lowDataMode !== undefined) {
          currentPrivacy.lowDataMode = body.preferences.lowDataMode;
        }
        updateData.privacyPrefs = currentPrivacy as Prisma.InputJsonObject;
      }

      const nextQuietHours = body.preferences?.quietHours ?? body.quietHours;
      if (nextQuietHours !== undefined) {
        updateData.quietHours = {
          enabled: nextQuietHours.enabled,
          startIst: nextQuietHours.startIst,
          endIst: nextQuietHours.endIst,
          tz: 'Asia/Kolkata',
        } satisfies Prisma.InputJsonObject;
      }

      const nextNotifications = body.preferences?.notifications ?? body.alertPrefs;
      if (nextNotifications !== undefined) {
        const currentAlerts = isPlainObject(existing.alertPrefs)
          ? { ...existing.alertPrefs }
          : {};
        const mergedAlerts: Record<string, unknown> = {
          ...currentAlerts,
          ...nextNotifications,
        };
        updateData.alertPrefs = mergedAlerts as Prisma.InputJsonObject;
      }

      if (Object.keys(updateData).length > 0) {
        await app.prisma.user.update({
          where: { id: existing.id },
          data: updateData,
        });
      }

      const data = await buildUserMePayload(app.prisma, existing.id);
      return {
        data,
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default meProfileRoutes;
