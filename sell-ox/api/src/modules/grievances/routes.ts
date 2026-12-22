import crypto from 'node:crypto';
import {
  CreateGrievanceBodySchema,
  type GrievanceCategory,
  GrievanceCategorySchema,
  type GrievanceStatus,
  GrievanceStatusSchema,
  GrievanceTicketDtoSchema,
  apiSuccessSchema,
} from '@sellox/contracts';
import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { z } from 'zod';
import { ApiHttpError } from '../../plugins/error-handler.js';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

function generateTicketCode(now: Date): string {
  const year = now.getUTCFullYear();
  const suffix = crypto.randomInt(100000, 999999);
  return `GRV-${year}-${suffix}`;
}

function computeSlaDueAt(category: GrievanceCategory, now: Date): Date {
  // IT Rules 2021: 24h for NCII_CRITICAL, 15 days for standard statutory grievances
  if (category === 'NCII_CRITICAL') {
    return new Date(now.getTime() + 24 * MS_PER_HOUR);
  }
  return new Date(now.getTime() + 15 * MS_PER_DAY);
}

function toDto(row: {
  id: string;
  ticketCode: string;
  category: string;
  subject: string;
  description: string;
  targetListingId: string | null;
  status: string;
  isStatutory: boolean;
  acknowledgedAt: Date | null;
  slaDueAt: Date;
  resolutionNotes: string | null;
  resolvedAt: Date | null;
  createdAt: Date;
}) {
  const parsedCategory = GrievanceCategorySchema.safeParse(row.category);
  const parsedStatus = GrievanceStatusSchema.safeParse(row.status);
  const category: GrievanceCategory = parsedCategory.success
    ? parsedCategory.data
    : 'OTHER';
  const status: GrievanceStatus = parsedStatus.success
    ? parsedStatus.data
    : 'OPEN';

  return {
    id: row.id,
    ticketCode: row.ticketCode,
    category,
    subject: row.subject,
    description: row.description,
    targetListingId: row.targetListingId,
    status,
    isStatutory: row.isStatutory,
    acknowledgedAt: row.acknowledgedAt ? row.acknowledgedAt.toISOString() : null,
    slaDueAt: row.slaDueAt.toISOString(),
    resolutionNotes: row.resolutionNotes,
    resolvedAt: row.resolvedAt ? row.resolvedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
  };
}

export interface GrievancesRoutesOptions {
  readonly now?: () => Date;
}

const grievancesRoutes: FastifyPluginAsync<GrievancesRoutesOptions> = async (
  app: FastifyInstance,
  opts: GrievancesRoutesOptions = {},
): Promise<void> => {
  const typed = app.withTypeProvider<ZodTypeProvider>();
  const now = opts.now ?? (() => new Date());

  typed.route({
    method: 'POST',
    url: '/v1/grievances',
    config: { rateLimit: 'RATE_WRITE' },
    preHandler: [app.optionalAuth],
    schema: {
      tags: ['Grievances'],
      summary: 'Submit an IT Rules 2021 statutory grievance ticket',
      body: CreateGrievanceBodySchema,
      response: {
        201: apiSuccessSchema(GrievanceTicketDtoSchema),
      },
    },
    handler: async (req, reply) => {
      const currentTime = now();
      const slaDueAt = computeSlaDueAt(req.body.category, currentTime);
      const isStatutory =
        req.body.isStatutory === true ||
        req.body.category === 'IT_RULES_TAKEDOWN' ||
        req.body.category === 'NCII_CRITICAL' ||
        req.body.category === 'PRIVACY_DPDP';

      const created = await app.prisma.grievanceTicket.create({
        data: {
          ticketCode: generateTicketCode(currentTime),
          userId: req.authUser?.userId ?? null,
          contactName: req.body.contactName,
          contactEmail: req.body.contactEmail,
          contactPhone: req.body.contactPhone ?? null,
          category: req.body.category,
          subject: req.body.subject,
          description: req.body.description,
          targetListingId: req.body.targetListingId ?? null,
          status: 'OPEN',
          isStatutory,
          slaDueAt,
        },
        select: {
          id: true,
          ticketCode: true,
          category: true,
          subject: true,
          description: true,
          targetListingId: true,
          status: true,
          isStatutory: true,
          acknowledgedAt: true,
          slaDueAt: true,
          resolutionNotes: true,
          resolvedAt: true,
          createdAt: true,
        },
      });

      reply.code(201);
      return {
        data: toDto(created),
        meta: { requestId: req.requestId },
      };
    },
  });

  typed.route({
    method: 'GET',
    url: '/v1/grievances',
    config: { rateLimit: 'RATE_SEARCH' },
    preHandler: [app.authenticate],
    schema: {
      tags: ['Grievances'],
      summary: 'List grievance tickets submitted by the authenticated user',
      response: {
        200: apiSuccessSchema(z.array(GrievanceTicketDtoSchema)),
      },
    },
    handler: async (req) => {
      if (!req.authUser) {
        throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
      }

      const rows = await app.prisma.grievanceTicket.findMany({
        where: { userId: req.authUser.userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
        select: {
          id: true,
          ticketCode: true,
          category: true,
          subject: true,
          description: true,
          targetListingId: true,
          status: true,
          isStatutory: true,
          acknowledgedAt: true,
          slaDueAt: true,
          resolutionNotes: true,
          resolvedAt: true,
          createdAt: true,
        },
      });

      return {
        data: rows.map(toDto),
        meta: { requestId: req.requestId },
      };
    },
  });
};

export default grievancesRoutes;
