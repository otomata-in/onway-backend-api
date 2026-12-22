import {
  CreateReservationHoldRequestSchema,
  RefundReservationRequestSchema,
  ReleaseReservationRequestSchema,
  ReservationHoldDtoSchema,
  ReservationIdParamSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { ReservationService } from '@sellox/domain';
import type {
  FastifyInstance,
  FastifyPluginAsync,
  preValidationAsyncHookHandler,
} from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import {
  CaptureReservationRequestSchema,
  ReservationsApiService,
  enforceReservationsComplianceGate,
} from './service.js';

export interface ReservationsRoutesOptions {
  readonly reservationService?: ReservationService;
  /**
   * Optional test override for the fail-closed compliance flag.
   * Defaults to strictly evaluating `process.env.RESERVATIONS_COMPLIANCE_APPROVED === 'true'`.
   */
  readonly complianceApproved?: boolean | (() => boolean);
  readonly checkoutBaseUrl?: string;
  readonly now?: () => Date;
}

/**
 * Phase 4 Compliance-Gated Protected Reservation / Token Hold Routes (`P4-API-02`):
 * - `POST /v1/reservations`
 * - `GET /v1/reservations/:id`
 * - `POST /v1/reservations/:id/capture`
 * - `POST /v1/reservations/:id/release`
 * - `POST /v1/reservations/:id/refund`
 *
 * Strictly fail-closed behind `process.env.RESERVATIONS_COMPLIANCE_APPROVED === 'true'`,
 * returning `403 FORBIDDEN` (`RESERVATIONS_COMPLIANCE_NOT_APPROVED`) whenever unset or `false`.
 */
const reservationsRoutes: FastifyPluginAsync<ReservationsRoutesOptions> = async (
  app: FastifyInstance,
  opts: ReservationsRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new ReservationsApiService({
    prisma: app.prisma,
    redis: app.redis,
    ...(opts.reservationService !== undefined
      ? { reservationService: opts.reservationService }
      : {}),
    ...(opts.complianceApproved !== undefined
      ? { complianceApproved: opts.complianceApproved }
      : {}),
    ...(opts.checkoutBaseUrl !== undefined
      ? { checkoutBaseUrl: opts.checkoutBaseUrl }
      : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  const requireAuthAndComplianceGate: preValidationAsyncHookHandler = async (
    req,
    reply,
  ) => {
    await app.authenticate(req, reply);
    enforceReservationsComplianceGate(opts.complianceApproved);
  };

  typed.route({
    method: 'POST',
    url: '/v1/reservations',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preValidation: [requireAuthAndComplianceGate],
    schema: {
      tags: ['Reservations'],
      summary: 'Create a compliance-gated token reservation hold (<= 5% of listing price and <= ₹25,000)',
      body: CreateReservationHoldRequestSchema,
      response: {
        201: apiSuccessSchema(ReservationHoldDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.createHold(
        req.authUser.userId,
        req.authUser.role,
        req.body,
        req.requestId,
      );
      return reply.code(201).send({
        data,
        meta: { requestId: req.requestId },
      });
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/reservations/:id',
    config: { rateLimit: 'RATE_DEFAULT' },
    preValidation: [requireAuthAndComplianceGate],
    schema: {
      tags: ['Reservations'],
      summary: 'Fetch a protected reservation hold by ID (participants or staff only)',
      params: ReservationIdParamSchema,
      response: {
        200: apiSuccessSchema(ReservationHoldDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.getHoldById(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/reservations/:id/capture',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preValidation: [requireAuthAndComplianceGate],
    schema: {
      tags: ['Reservations'],
      summary: 'Capture reservation token payment and lock listing as RESERVED',
      params: ReservationIdParamSchema,
      body: CaptureReservationRequestSchema,
      response: {
        200: apiSuccessSchema(ReservationHoldDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.captureHold(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
        req.requestId,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/reservations/:id/release',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preValidation: [requireAuthAndComplianceGate],
    schema: {
      tags: ['Reservations'],
      summary: 'Release held reservation funds to seller upon handover confirmation',
      params: ReservationIdParamSchema,
      body: ReleaseReservationRequestSchema,
      response: {
        200: apiSuccessSchema(ReservationHoldDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.releaseHold(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
        req.requestId,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'POST',
    url: '/v1/reservations/:id/refund',
    config: { rateLimit: 'RATE_WRITE', idempotency: true },
    preValidation: [requireAuthAndComplianceGate],
    schema: {
      tags: ['Reservations'],
      summary: 'Refund held reservation funds to buyer and unlock listing back to ACTIVE',
      params: ReservationIdParamSchema,
      body: RefundReservationRequestSchema,
      response: {
        200: apiSuccessSchema(ReservationHoldDtoSchema),
      },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }
      const data = await service.refundHold(
        req.params.id,
        req.authUser.userId,
        req.authUser.role,
        req.body,
        req.requestId,
      );
      return {
        data,
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default reservationsRoutes;

