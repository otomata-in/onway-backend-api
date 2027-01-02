import { describe, expect, it, vi } from 'vitest';
import { AiConnectService } from '../src/modules/ai-connect/service.js';

describe('GET /v1/me/mcp-status usage', () => {
  it('shows the records exported through MCP since 00:00 UTC', async () => {
    const aggregate = vi.fn(async () => ({ _sum: { resultCount: 1230 as number | null } }));
    const prisma = {
      user: { findUnique: async () => ({ id: 'u1', quotaTier: 'FREE', isDealer: true }) },
      apiToken: { count: async () => 1 },
      mcpAuditLog: { count: async () => 7, aggregate },
    };
    const service = new AiConnectService({
      prisma,
      redis: null,
      mcpPublicBaseUrl: 'https://example.test',
      now: () => new Date('2027-01-02T15:30:00.000Z'),
    } as unknown as ConstructorParameters<typeof AiConnectService>[0]);

    const { quota } = await service.getMcpStatus('u1');
    expect(quota).toMatchObject({
      tier: 'PRO',
      dailyUsed: 7,
      dailyLimit: 200,
      exportsUsedRows: 1230,
      exportsDailyLimitRows: 20_000,
    });
    expect(aggregate).toHaveBeenCalledWith({
      where: {
        userId: 'u1',
        toolName: 'export_results',
        createdAt: { gte: new Date('2027-01-02T00:00:00.000Z') },
      },
      _sum: { resultCount: true },
    });

    aggregate.mockResolvedValueOnce({ _sum: { resultCount: null } });
    expect((await service.getMcpStatus('u1')).quota.exportsUsedRows).toBe(0);
  });
});
