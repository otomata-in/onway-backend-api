import type {
  AgentActionDecisionResponse,
  AgentActionDto,
  AgentActionListQuery,
  AgentActionListResponse,
  ApproveAgentActionRequest,
  RejectAgentActionRequest,
} from '@sellox/contracts';
import type { AgentActionKind, AgentActionStatus, Prisma, PrismaClient } from '@sellox/db';
import {
  AgentActionService,
  DomainError,
  type AgentActionRepository,
  type AgentActionSnapshot,
  type AgentActionTx,
  type MachineContext,
} from '@sellox/domain';
import { ApiHttpError } from '../../plugins/error-handler.js';
import type { QueueRegistry } from '../../plugins/queues.js';
import type { Broadcaster } from '../../realtime/broadcaster.js';
import { dispatchNotification } from '../notifications/dispatcher.js';

export interface AgentActionsApiServiceDeps {
  readonly prisma: PrismaClient;
  readonly agentActionService?: AgentActionService;
  readonly broadcaster?: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  readonly queues?: QueueRegistry | null | undefined;
  readonly logger?: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  readonly now?: () => Date;
}

const DEFAULT_EDITABLE_FIELDS = ['amountInr', 'priceInr', 'note'] as const;

function mapDomainErrorToHttp(err: unknown): never {
  if (err instanceof ApiHttpError) {
    throw err;
  }
  if (err instanceof DomainError) {
    throw new ApiHttpError(err.code, err.message, {
      ...(err.details ? { details: err.details } : {}),
      cause: err,
    });
  }
  throw err;
}

function asPayloadRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return { ...(value as Record<string, unknown>) };
  }
  return {};
}

function mapPrismaRowToSnapshot(row: {
  id: string;
  userId: string;
  kind: AgentActionKind;
  status: AgentActionStatus;
  payloadJson: unknown;
  payloadDigest: string;
  expiresAt: Date;
  decidedAt: Date | null;
  executedAt: Date | null;
  errorText: string | null;
  version: number;
}): AgentActionSnapshot {
  return {
    id: row.id,
    userId: row.userId,
    kind: row.kind,
    status: row.status,
    payload: asPayloadRecord(row.payloadJson),
    payloadDigest: row.payloadDigest,
    editableFields: DEFAULT_EDITABLE_FIELDS,
    expiresAt: row.expiresAt,
    approvedAt: row.decidedAt,
    executedAt: row.executedAt,
    failureReason: row.errorText,
    version: row.version,
  };
}

function mapSnapshotToDto(
  snapshot: AgentActionSnapshot,
  meta?: {
    clientName?: string | null;
    listingId?: string | null;
    summaryEn?: string;
    resultSummary?: string | null;
    createdAt?: Date;
    updatedAt?: Date;
  },
): AgentActionDto {
  const nowIso = new Date().toISOString();
  return {
    id: snapshot.id,
    userId: snapshot.userId,
    kind: snapshot.kind,
    status: snapshot.status,
    clientName: meta?.clientName ?? null,
    tokenId: null,
    targetListingId: meta?.listingId ?? null,
    targetConversationId: null,
    summary: meta?.summaryEn ?? `${snapshot.kind} action`,
    payload: { ...snapshot.payload },
    payloadDigest: snapshot.payloadDigest,
    resultSummary: meta?.resultSummary ?? null,
    errorMessage: snapshot.failureReason ?? null,
    expiresAt: snapshot.expiresAt.toISOString(),
    decidedAt: snapshot.approvedAt ? snapshot.approvedAt.toISOString() : null,
    executedAt: snapshot.executedAt ? snapshot.executedAt.toISOString() : null,
    createdAt: (meta?.createdAt ?? new Date(nowIso)).toISOString(),
    updatedAt: (meta?.updatedAt ?? new Date(nowIso)).toISOString(),
  };
}

/**
 * Prisma-backed transactional `AgentActionRepository` with `FOR UPDATE` locking and CAS updates.
 */
export function createPrismaAgentActionRepository(prisma: PrismaClient): AgentActionRepository {
  return {
    runInTransaction<T>(fn: (tx: AgentActionTx) => Promise<T>): Promise<T> {
      return prisma.$transaction(async (ptx) => {
        const repoTx: AgentActionTx = {
          async findActionForUpdate(actionId: string): Promise<AgentActionSnapshot | null> {
            const rows = await ptx.$queryRaw<
              Array<{
                id: string;
                user_id: string;
                kind: AgentActionKind;
                status: AgentActionStatus;
                payload_json: unknown;
                payload_digest: string;
                expires_at: Date;
                decided_at: Date | null;
                executed_at: Date | null;
                error_text: string | null;
                version: number;
              }>
            >`SELECT id, user_id, kind, status, payload_json, payload_digest, expires_at, decided_at, executed_at, error_text, version FROM public.agent_actions WHERE id = ${actionId}::uuid FOR UPDATE`;
            const row = rows[0];
            if (!row) {
              return null;
            }
            return mapPrismaRowToSnapshot({
              id: row.id,
              userId: row.user_id,
              kind: row.kind,
              status: row.status,
              payloadJson: row.payload_json,
              payloadDigest: row.payload_digest,
              expiresAt: row.expires_at,
              decidedAt: row.decided_at,
              executedAt: row.executed_at,
              errorText: row.error_text,
              version: row.version,
            });
          },

          async createAction(snapshot: AgentActionSnapshot): Promise<AgentActionSnapshot> {
            const created = await ptx.agentAction.create({
              data: {
                id: snapshot.id,
                userId: snapshot.userId,
                kind: snapshot.kind,
                status: snapshot.status,
                summaryEn: `${snapshot.kind} action`,
                summaryMl: `${snapshot.kind} action`,
                payloadJson: snapshot.payload as Prisma.InputJsonValue,
                payloadDigest: snapshot.payloadDigest,
                expiresAt: snapshot.expiresAt,
                decidedAt: snapshot.approvedAt,
                executedAt: snapshot.executedAt,
                errorText: snapshot.failureReason,
                version: snapshot.version,
              },
            });
            return {
              ...snapshot,
              id: created.id,
              version: created.version,
            };
          },

          async updateActionWithCas(
            actionId: string,
            expectedVersion: number,
            next: AgentActionSnapshot,
          ): Promise<AgentActionSnapshot | null> {
            const res = await ptx.agentAction.updateMany({
              where: { id: actionId, version: expectedVersion },
              data: {
                status: next.status,
                payloadJson: next.payload as Prisma.InputJsonValue,
                payloadDigest: next.payloadDigest,
                decidedAt: next.approvedAt,
                executedAt: next.executedAt,
                errorText: next.failureReason,
                version: { increment: 1 },
              },
            });
            if (res.count === 0) {
              return null;
            }
            return {
              ...next,
              version: expectedVersion + 1,
            };
          },
        };

        return fn(repoTx);
      });
    },
  };
}

function buildContext(userId: string, role: string, now: Date): MachineContext {
  return {
    now,
    actorId: userId,
    actorRole: role === 'ADMIN' || role === 'MODERATOR' ? role : 'USER',
  };
}

export class AgentActionsApiService {
  private readonly prisma: PrismaClient;
  private readonly agentActionService: AgentActionService;
  private readonly broadcaster: Pick<Broadcaster, 'notificationNew'> | null | undefined;
  private readonly queues: QueueRegistry | null | undefined;
  private readonly logger: { warn: (obj: unknown, msg?: string) => void } | null | undefined;
  private readonly now: () => Date;

  constructor(deps: AgentActionsApiServiceDeps) {
    this.prisma = deps.prisma;
    this.agentActionService =
      deps.agentActionService ??
      new AgentActionService({ repo: createPrismaAgentActionRepository(deps.prisma) });
    this.broadcaster = deps.broadcaster;
    this.queues = deps.queues;
    this.logger = deps.logger;
    this.now = deps.now ?? (() => new Date());
  }

  private get notificationDeps() {
    return {
      prisma: this.prisma,
      ...(this.broadcaster !== undefined ? { broadcaster: this.broadcaster } : {}),
      ...(this.queues !== undefined ? { queues: this.queues } : {}),
      ...(this.logger !== undefined ? { logger: this.logger } : {}),
    };
  }

  public async listActions(
    userId: string,
    query: AgentActionListQuery,
  ): Promise<AgentActionListResponse> {
    const where = {
      userId,
      ...(query.status !== undefined ? { status: query.status } : {}),
      ...(query.kind !== undefined ? { kind: query.kind } : {}),
    };

    const [rows, pendingCount] = await Promise.all([
      this.prisma.agentAction.findMany({
        where,
        take: query.limit + 1,
        orderBy: { createdAt: 'desc' },
        include: { client: { select: { name: true } } },
      }),
      this.prisma.agentAction.count({
        where: { userId, status: 'PENDING' },
      }),
    ]);

    const hasMore = rows.length > query.limit;
    const pageRows = hasMore ? rows.slice(0, query.limit) : rows;
    const items = pageRows.map((row) =>
      mapSnapshotToDto(mapPrismaRowToSnapshot(row), {
        clientName: row.client?.name ?? null,
        listingId: row.listingId,
        summaryEn: row.summaryEn,
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      }),
    );

    return {
      items,
      pendingCount,
      pagination: {
        limit: query.limit,
        cursor: query.cursor ?? null,
        hasMore,
        nextCursor: hasMore ? (pageRows[pageRows.length - 1]?.id ?? null) : null,
      },
    };
  }

  public async getActionById(actionId: string, userId: string): Promise<AgentActionDto> {
    const row = await this.prisma.agentAction.findUnique({
      where: { id: actionId },
      include: { client: { select: { name: true } } },
    });
    if (!row) {
      throw new ApiHttpError('NOT_FOUND', `AgentAction "${actionId}" not found`);
    }
    if (row.userId !== userId) {
      throw new ApiHttpError('FORBIDDEN', 'Only the owning user can view this agent action');
    }

    return mapSnapshotToDto(mapPrismaRowToSnapshot(row), {
      clientName: row.client?.name ?? null,
      listingId: row.listingId,
      summaryEn: row.summaryEn,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  public async approveAction(
    actionId: string,
    userId: string,
    role: string,
    body: ApproveAgentActionRequest = {},
  ): Promise<AgentActionDecisionResponse> {
    const now = this.now();
    const editablePatch: Record<string, unknown> = {};
    if (body.amountInr !== undefined) {
      editablePatch['amountInr'] = body.amountInr;
    }
    if (body.priceInr !== undefined) {
      editablePatch['priceInr'] = body.priceInr;
    }
    if (body.note !== undefined) {
      editablePatch['note'] = body.note;
    }

    try {
      const result = await this.agentActionService.approveAndExecute(
        {
          actionId,
          ...(body.payloadDigest !== undefined ? { expectedDigest: body.payloadDigest } : {}),
          ...(Object.keys(editablePatch).length > 0 ? { editablePatch } : {}),
        },
        buildContext(userId, role, now),
      );
      const isFailed = result.action.status === 'FAILED';
      await dispatchNotification(this.notificationDeps, {
        userId: result.action.userId,
        type: 'AGENT_ACTION_RESULT',
        titleEn: isFailed ? 'AI agent action failed' : 'AI agent action completed',
        titleMl: isFailed ? 'AI ഏജന്റ് ആക്ഷൻ പരാജയപ്പെട്ടു' : 'AI ഏജന്റ് ആക്ഷൻ പൂർത്തിയായി',
        bodyEn: isFailed
          ? result.action.failureReason
            ? `Action failed: ${result.action.failureReason}`
            : 'Your approved AI agent action could not be completed.'
          : 'Your approved AI agent action has been executed.',
        bodyMl: isFailed
          ? 'നിങ്ങൾ അംഗീകരിച്ച AI ഏജന്റ് ആക്ഷൻ പൂർത്തിയാക്കാൻ കഴിഞ്ഞില്ല.'
          : 'നിങ്ങൾ അംഗീകരിച്ച AI ഏജന്റ് ആക്ഷൻ വിജയകരമായി നടപ്പിലാക്കി.',
        deepLink: 'sellox://inbox/agent-actions',
        entityType: 'agent_action',
        entityId: result.action.id,
        data: {
          actionId: result.action.id,
          kind: result.action.kind,
          status: result.action.status,
        },
        dedupKey: `agent_action_result:${result.action.id}:${result.action.status}`,
      });
      return {
        action: mapSnapshotToDto(result.action, { createdAt: now, updatedAt: now }),
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }

  public async rejectAction(
    actionId: string,
    userId: string,
    role: string,
    body: RejectAgentActionRequest = {},
  ): Promise<AgentActionDecisionResponse> {
    const now = this.now();
    try {
      const result = await this.agentActionService.rejectAction(
        { actionId },
        buildContext(userId, role, now),
      );
      await dispatchNotification(this.notificationDeps, {
        userId: result.action.userId,
        type: 'AGENT_ACTION_RESULT',
        titleEn: 'AI agent action rejected',
        titleMl: 'AI ഏജന്റ് ആക്ഷൻ നിരസിച്ചു',
        bodyEn: body.reason
          ? `Action rejected: ${body.reason}`
          : 'The pending AI agent action was rejected.',
        bodyMl: 'തീർച്ചപ്പെടുത്താത്ത AI ഏജന്റ് ആക്ഷൻ നിരസിച്ചു.',
        deepLink: 'sellox://inbox/agent-actions',
        entityType: 'agent_action',
        entityId: result.action.id,
        data: {
          actionId: result.action.id,
          kind: result.action.kind,
          status: result.action.status,
          ...(body.reason !== undefined ? { reason: body.reason } : {}),
        },
        dedupKey: `agent_action_result:${result.action.id}:${result.action.status}`,
      });
      return {
        action: mapSnapshotToDto(result.action, {
          resultSummary: body.reason ?? null,
          createdAt: now,
          updatedAt: now,
        }),
      };
    } catch (err) {
      mapDomainErrorToHttp(err);
    }
  }
}
