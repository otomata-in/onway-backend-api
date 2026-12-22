import {
  type CreateSavedSearchBody,
  MAX_SAVED_SEARCHES_FREE,
  MAX_SAVED_SEARCHES_PRO,
  ModeKeySchema,
  type SavedSearchDto,
  type UpdateSavedSearchBody,
} from '@sellox/contracts';
import type { PrismaClient } from '@sellox/db';
import { Prisma } from '@sellox/db';
import { ApiHttpError } from '../../plugins/error-handler.js';

export interface SavedSearchesServiceDeps {
  readonly prisma: PrismaClient;
  readonly now?: (() => Date) | undefined;
}

function getQuotaLimit(quotaTier: string | null | undefined): number {
  return quotaTier === 'PRO' ? MAX_SAVED_SEARCHES_PRO : MAX_SAVED_SEARCHES_FREE;
}

interface RawSavedSearchRow {
  id: string;
  userId: string;
  name: string;
  modeKey: string;
  categoryKey: string | null;
  queryText: string | null;
  filtersJson: unknown;
  radiusM: number | null;
  alertFrequency: 'INSTANT' | 'DAILY' | 'OFF';
  isPaused: boolean;
  lastMatchedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

function toDto(row: RawSavedSearchRow): SavedSearchDto {
  const parsedMode = ModeKeySchema.safeParse(row.modeKey);
  const filtersObj =
    row.filtersJson && typeof row.filtersJson === 'object' && !Array.isArray(row.filtersJson)
      ? (row.filtersJson as Record<string, unknown>)
      : {};
  const centerMeta =
    filtersObj._center && typeof filtersObj._center === 'object'
      ? (filtersObj._center as { lat?: number; lng?: number })
      : null;

  return {
    id: row.id,
    name: row.name,
    modeKey: parsedMode.success ? parsedMode.data : 'all',
    categoryKey: row.categoryKey,
    queryText: row.queryText,
    filtersJson: filtersObj,
    center:
      centerMeta &&
      typeof centerMeta.lat === 'number' &&
      typeof centerMeta.lng === 'number'
        ? { lat: centerMeta.lat, lng: centerMeta.lng }
        : null,
    radiusKm: row.radiusM !== null ? Number((row.radiusM / 1_000).toFixed(2)) : null,
    polygon: null,
    alertFrequency: row.alertFrequency,
    isPaused: row.isPaused,
    unreadMatchesCount: 0,
    lastMatchedAt: row.lastMatchedAt ? row.lastMatchedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Saved Searches Service (`P1-API-06`, `DEC-001 REC-02`: `25` Free / `100` Pro).
 */
export class SavedSearchesService {
  private readonly prisma: PrismaClient;
  private readonly now: () => Date;

  constructor(deps: SavedSearchesServiceDeps) {
    this.prisma = deps.prisma;
    this.now = deps.now ?? (() => new Date());
  }

  public async list(userId: string): Promise<SavedSearchDto[]> {
    const rows = await this.prisma.savedSearch.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        userId: true,
        name: true,
        modeKey: true,
        queryText: true,
        filtersJson: true,
        radiusM: true,
        alertFrequency: true,
        isPaused: true,
        lastMatchedAt: true,
        createdAt: true,
        updatedAt: true,
        version: true,
        category: { select: { key: true } },
      },
    });

    return rows.map((r) =>
      toDto({
        ...r,
        alertFrequency: r.alertFrequency as 'INSTANT' | 'DAILY' | 'OFF',
        categoryKey: r.category?.key ?? null,
      }),
    );
  }

  public async create(
    userId: string,
    body: CreateSavedSearchBody,
  ): Promise<SavedSearchDto> {
    const [user, activeCount] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { quotaTier: true },
      }),
      this.prisma.savedSearch.count({
        where: { userId, deletedAt: null },
      }),
    ]);

    const limit = getQuotaLimit(user?.quotaTier);
    if (activeCount >= limit) {
      throw new ApiHttpError(
        'QUOTA_EXCEEDED',
        `Saved search limit reached (${limit} for ${user?.quotaTier ?? 'FREE'} tier)`,
      );
    }

    let categoryId: string | null = null;
    if (body.categoryKey) {
      const cat = await this.prisma.category.findUnique({
        where: { key: body.categoryKey },
        select: { id: true },
      });
      categoryId = cat?.id ?? null;
    }

    const filtersJson: Record<string, unknown> = {
      ...body.filtersJson,
      ...(body.center ? { _center: body.center } : {}),
    };
    const radiusM = body.radiusKm !== undefined && body.radiusKm !== null
      ? Math.round(body.radiusKm * 1_000)
      : null;

    const created = await this.prisma.savedSearch.create({
      data: {
        userId,
        name: body.name,
        modeKey: body.modeKey,
        categoryId,
        queryText: body.queryText ?? null,
        filtersJson: filtersJson as Prisma.InputJsonValue,
        radiusM,
        alertFrequency: body.alertFrequency,
        isPaused: false,
      },
      select: {
        id: true,
        userId: true,
        name: true,
        modeKey: true,
        queryText: true,
        filtersJson: true,
        radiusM: true,
        alertFrequency: true,
        isPaused: true,
        lastMatchedAt: true,
        createdAt: true,
        updatedAt: true,
        version: true,
        category: { select: { key: true } },
      },
    });

    return toDto({
      ...created,
      alertFrequency: created.alertFrequency as 'INSTANT' | 'DAILY' | 'OFF',
      categoryKey: created.category?.key ?? body.categoryKey ?? null,
    });
  }

  public async update(
    userId: string,
    savedSearchId: string,
    body: UpdateSavedSearchBody,
  ): Promise<SavedSearchDto> {
    const existing = await this.prisma.savedSearch.findUnique({
      where: { id: savedSearchId },
      select: {
        id: true,
        userId: true,
        deletedAt: true,
        version: true,
        filtersJson: true,
      },
    });

    if (!existing || existing.deletedAt !== null) {
      throw new ApiHttpError('NOT_FOUND', `Saved search "${savedSearchId}" not found`);
    }
    if (existing.userId !== userId) {
      throw new ApiHttpError('FORBIDDEN', 'Cannot modify another user saved search');
    }
    if (body.expectedVersion !== undefined && existing.version !== body.expectedVersion) {
      throw new ApiHttpError(
        'CONFLICT',
        `Version mismatch: expected ${body.expectedVersion}, found ${existing.version}`,
      );
    }

    const baseFilters =
      existing.filtersJson &&
      typeof existing.filtersJson === 'object' &&
      !Array.isArray(existing.filtersJson)
        ? (existing.filtersJson as Record<string, unknown>)
        : {};
    const nextFilters =
      body.filtersJson !== undefined || body.center !== undefined
        ? {
            ...baseFilters,
            ...(body.filtersJson ?? {}),
            ...(body.center !== undefined ? { _center: body.center } : {}),
          }
        : undefined;

    let categoryUpdate: { categoryId: string | null } | undefined;
    if (body.categoryKey !== undefined) {
      if (body.categoryKey === null) {
        categoryUpdate = { categoryId: null };
      } else {
        const cat = await this.prisma.category.findUnique({
          where: { key: body.categoryKey },
          select: { id: true },
        });
        categoryUpdate = { categoryId: cat?.id ?? null };
      }
    }

    const updated = await this.prisma.savedSearch.update({
      where: { id: savedSearchId },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.queryText !== undefined ? { queryText: body.queryText } : {}),
        ...(categoryUpdate ?? {}),
        ...(nextFilters !== undefined
          ? { filtersJson: nextFilters as Prisma.InputJsonValue }
          : {}),
        ...(body.radiusKm !== undefined
          ? { radiusM: body.radiusKm !== null ? Math.round(body.radiusKm * 1_000) : null }
          : {}),
        ...(body.alertFrequency !== undefined
          ? { alertFrequency: body.alertFrequency }
          : {}),
        ...(body.isPaused !== undefined ? { isPaused: body.isPaused } : {}),
        version: { increment: 1 },
      },
      select: {
        id: true,
        userId: true,
        name: true,
        modeKey: true,
        queryText: true,
        filtersJson: true,
        radiusM: true,
        alertFrequency: true,
        isPaused: true,
        lastMatchedAt: true,
        createdAt: true,
        updatedAt: true,
        version: true,
        category: { select: { key: true } },
      },
    });

    return toDto({
      ...updated,
      alertFrequency: updated.alertFrequency as 'INSTANT' | 'DAILY' | 'OFF',
      categoryKey: updated.category?.key ?? null,
    });
  }

  public async remove(
    userId: string,
    savedSearchId: string,
  ): Promise<{ readonly deleted: boolean }> {
    const existing = await this.prisma.savedSearch.findUnique({
      where: { id: savedSearchId },
      select: { id: true, userId: true, deletedAt: true },
    });

    if (!existing || existing.deletedAt !== null) {
      throw new ApiHttpError('NOT_FOUND', `Saved search "${savedSearchId}" not found`);
    }
    if (existing.userId !== userId) {
      throw new ApiHttpError('FORBIDDEN', 'Cannot delete another user saved search');
    }

    await this.prisma.savedSearch.update({
      where: { id: savedSearchId },
      data: {
        deletedAt: this.now(),
        isPaused: true,
        version: { increment: 1 },
      },
      select: { id: true },
    });

    return { deleted: true };
  }
}
