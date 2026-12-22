import crypto from 'node:crypto';
import { PaymentWebhookPayloadDtoSchema, apiSuccessSchema } from '@sellox/contracts';
import type { BoostService } from '@sellox/domain';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';
import { BoostsApiService } from '../boosts/service.js';

export const PaymentWebhookResponseSchema = z.object({
  received: z.literal(true),
  deduplicated: z.boolean(),
  boostId: z.string().uuid().nullable(),
});

export interface PaymentWebhookRoutesOptions {
  /** Override HMAC-SHA256 webhook secret (defaults to `app.config.PAYMENT_WEBHOOK_SECRET`). */
  readonly webhookSecret?: string;
  readonly boostService?: BoostService;
  readonly now?: () => Date;
}

/**
 * Computes hex-encoded HMAC-SHA256 digest for a raw webhook payload buffer.
 */
export function computeWebhookHmacHex(rawBody: Buffer, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
}

/**
 * Verifies a hex-encoded HMAC-SHA256 webhook signature in constant time.
 */
export function verifyWebhookHmacSignature(
  rawBody: Buffer,
  providedSignature: string | string[] | undefined,
  secret: string | undefined,
): boolean {
  if (!secret || secret.length === 0) {
    return false;
  }
  const rawSig = Array.isArray(providedSignature) ? providedSignature[0] : providedSignature;
  if (!rawSig || rawSig.trim().length === 0) {
    return false;
  }

  const normalized = rawSig.trim().replace(/^sha256=/i, '').toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(normalized)) {
    return false;
  }

  const expectedHex = computeWebhookHmacHex(rawBody, secret);
  const actualBuf = Buffer.from(normalized, 'hex');
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (actualBuf.byteLength !== expectedBuf.byteLength) {
    return false;
  }
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

const kRawBody = Symbol('sellox.webhook.rawBody');

interface RequestWithRawBody {
  [kRawBody]?: Buffer;
}

const paymentWebhookRoutes: FastifyPluginAsync<PaymentWebhookRoutesOptions> = async (
  app: FastifyInstance,
  opts: PaymentWebhookRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const service = new BoostsApiService({
    prisma: app.prisma,
    ...(opts.boostService !== undefined ? { boostService: opts.boostService } : {}),
    ...(opts.now !== undefined ? { now: opts.now } : {}),
  });

  // Scoped content-type parser preserving exact raw body bytes for HMAC verification.
  app.removeContentTypeParser('application/json');
  app.addContentTypeParser(
    'application/json',
    { parseAs: 'buffer' },
    (req, body: Buffer, done) => {
      (req as unknown as RequestWithRawBody)[kRawBody] = body;
      if (body.byteLength === 0) {
        done(null, undefined);
        return;
      }
      try {
        done(null, JSON.parse(body.toString('utf8')));
      } catch (err) {
        done(err instanceof Error ? err : new Error('Invalid JSON payload'), undefined);
      }
    },
  );

  typed.route({
    method: 'POST',
    url: '/v1/payments/webhook',
    config: { rateLimit: 'RATE_WRITE' },
    schema: {
      tags: ['Payments'],
      summary: 'Receive signed payment gateway webhooks with idempotent event processing',
      body: PaymentWebhookPayloadDtoSchema,
      response: { 200: apiSuccessSchema(PaymentWebhookResponseSchema) },
    },
    handler: async (req, reply) => {
      reply.header('Cache-Control', 'no-store');
      const rawBody = (req as unknown as RequestWithRawBody)[kRawBody];
      const sigHeader =
        req.headers['x-razorpay-signature'] ??
        req.headers['x-payment-signature'] ??
        req.headers['x-webhook-signature'] ??
        req.body.signature;

      const secret = opts.webhookSecret ?? app.config.PAYMENT_WEBHOOK_SECRET;
      if (!rawBody || !verifyWebhookHmacSignature(rawBody, sigHeader, secret)) {
        throw new ApiHttpError('UNAUTHORIZED', 'Invalid or missing webhook HMAC signature');
      }

      const result = await service.processPaymentWebhook(req.body);
      return {
        data: {
          received: true as const,
          deduplicated: result.deduplicated,
          boostId: result.boostId,
        },
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default paymentWebhookRoutes;
