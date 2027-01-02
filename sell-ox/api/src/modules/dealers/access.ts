import type { FastifyInstance, FastifyRequest, preHandlerAsyncHookHandler } from 'fastify';
import { ApiHttpError } from '../../plugins/error-handler.js';

/** The person behind a dealer portal request. */
export interface DealerActor {
  readonly userId: string;
  /** Stored with everything they do, so the history stays readable. */
  readonly name: string;
  readonly memberId: string | null;
  readonly isAdmin: boolean;
}

declare module 'fastify' {
  interface FastifyRequest {
    dealerActor: DealerActor | null;
  }
}

/**
 * Lets in staff and active members of the calling team. Both are read from the database each time,
 * so removing someone works on their next request and not when their token runs out.
 */
export function createDealerAccessGuard(app: FastifyInstance): preHandlerAsyncHookHandler {
  return async function (this: FastifyInstance, req, reply): Promise<void> {
    await app.authenticate.call(this, req, reply);
    const user = req.authUser
      ? await app.prisma.user.findUnique({
          where: { id: req.authUser.userId },
          select: {
            id: true,
            displayName: true,
            phoneE164: true,
            phoneVerified: true,
            role: true,
            status: true,
          },
        })
      : null;
    if (user?.status === 'ACTIVE') {
      const member =
        user.phoneE164 !== null && user.phoneVerified
          ? await app.prisma.dealerTeamMember.findFirst({
              where: { phoneE164: user.phoneE164, active: true },
              select: { id: true, name: true },
            })
          : null;
      if (member || user.role === 'MODERATOR' || user.role === 'ADMIN') {
        req.dealerActor = {
          userId: user.id,
          name: member?.name ?? user.displayName,
          memberId: member?.id ?? null,
          isAdmin: user.role === 'ADMIN',
        };
        return;
      }
    }
    throw new ApiHttpError('FORBIDDEN', 'You do not have access to the dealer portal');
  };
}

export function dealerActor(req: FastifyRequest): DealerActor {
  if (!req.dealerActor) {
    throw new ApiHttpError('UNAUTHORIZED', 'Authentication required');
  }
  return req.dealerActor;
}

export const requireTeamManager: preHandlerAsyncHookHandler = async (req) => {
  if (!dealerActor(req).isAdmin) {
    throw new ApiHttpError('FORBIDDEN', 'Only an admin can change the team');
  }
};
