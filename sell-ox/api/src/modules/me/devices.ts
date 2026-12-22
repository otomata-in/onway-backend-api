import {
  DeleteDeviceResponseSchema,
  RegisterDeviceBodySchema,
  UserDeviceDtoSchema,
} from '@sellox/contracts';
import { apiSuccessSchema } from '@sellox/contracts/core';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const DeviceIdParamSchema = z.object({
  id: z.string().uuid(),
});

const meDevicesRoutes: FastifyPluginAsync = async (
  app: FastifyInstance,
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();

  typed.route({
    method: 'POST',
    url: '/v1/me/devices',
    config: {
      rateLimit: 'RATE_WRITE',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Register or update FCM/APNs push notification token and device locale',
      body: RegisterDeviceBodySchema,
      response: {
        200: apiSuccessSchema(UserDeviceDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const userId = req.authUser.userId;
      const now = new Date();
      const { deviceId, pushToken, platform, appVersion, locale } = req.body;

      const device = await app.prisma.$transaction(async (tx) => {
        const [byPushToken, byDeviceKey] = await Promise.all([
          tx.device.findUnique({
            where: { pushToken },
          }),
          tx.device.findFirst({
            where: {
              userId,
              deviceKey: deviceId,
            },
          }),
        ]);

        // Prevent unique pushToken collision and cross-account push leaks on shared hardware
        if (byPushToken && byDeviceKey && byPushToken.id !== byDeviceKey.id) {
          await tx.device.delete({
            where: { id: byPushToken.id },
          });
          return tx.device.update({
            where: { id: byDeviceKey.id },
            data: {
              pushToken,
              platform,
              appVersion,
              locale,
              pushEnabled: true,
              revokedAt: null,
              lastSeenAt: now,
            },
          });
        }

        if (byPushToken) {
          return tx.device.update({
            where: { id: byPushToken.id },
            data: {
              userId,
              deviceKey: deviceId,
              platform,
              appVersion,
              locale,
              pushEnabled: true,
              revokedAt: null,
              lastSeenAt: now,
            },
          });
        }

        if (byDeviceKey) {
          return tx.device.update({
            where: { id: byDeviceKey.id },
            data: {
              pushToken,
              platform,
              appVersion,
              locale,
              pushEnabled: true,
              revokedAt: null,
              lastSeenAt: now,
            },
          });
        }

        return tx.device.create({
          data: {
            userId,
            deviceKey: deviceId,
            pushToken,
            platform,
            appVersion,
            locale,
            pushEnabled: true,
            lastSeenAt: now,
          },
        });
      });

      return {
        data: {
          id: device.id,
          deviceId: device.deviceKey ?? deviceId,
          platform: device.platform,
          ...(device.appVersion !== null ? { appVersion: device.appVersion } : {}),
          locale: device.locale,
          registeredAt: device.createdAt.toISOString(),
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });

  typed.route({
    method: 'DELETE',
    url: '/v1/me/devices/:id',
    config: {
      rateLimit: 'RATE_WRITE',
    },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Me'],
      summary: 'Deactivate a push notification device token bound to the current user',
      params: DeviceIdParamSchema,
      response: {
        200: apiSuccessSchema(DeleteDeviceResponseSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const existing = await app.prisma.device.findFirst({
        where: {
          id: req.params.id,
          userId: req.authUser.userId,
          revokedAt: null,
        },
      });

      if (!existing) {
        throw new ApiHttpError('NOT_FOUND', 'Device not found');
      }

      await app.prisma.device.update({
        where: { id: existing.id },
        data: {
          pushEnabled: false,
          revokedAt: new Date(),
        },
      });

      return {
        data: {
          deleted: true,
        },
        meta: {
          requestId: req.requestId,
        },
      };
    },
  });
};

export default meDevicesRoutes;
