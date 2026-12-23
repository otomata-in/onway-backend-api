import Fastify from 'fastify';
import { afterEach, describe, expect, it, vi } from 'vitest';
import rateLimitPlugin from '../src/plugins/rate-limit.js';
import redisPlugin, { createInMemoryRedis } from '../src/plugins/redis.js';

const TOKEN = 'a'.repeat(64);

describe('rate limit: web server reads', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('exempts only GETs carrying the exact token', async () => {
    vi.stubEnv('SELLOX_WEB_SSR_TOKEN', TOKEN);
    const app = Fastify();
    await app.register(redisPlugin, { redis: createInMemoryRedis() });
    await app.register(rateLimitPlugin, {
      bucketOverrides: { RATE_DEFAULT: { anonLimit: 1 } },
    });
    app.get('/x', async () => 'ok');
    app.post('/x', async () => 'ok');

    const hit = async (method: 'GET' | 'POST', token?: string) =>
      (
        await app.inject({
          method,
          url: '/x',
          headers: token ? { 'x-sellox-web-token': token } : {},
        })
      ).statusCode;

    expect(await hit('GET')).toBe(200);
    expect(await hit('GET')).toBe(429);
    expect(await hit('GET', 'b'.repeat(64))).toBe(429);
    expect(await hit('GET', TOKEN)).toBe(200);
    expect(await hit('POST', TOKEN)).toBe(429);
    await app.close();
  });
});
