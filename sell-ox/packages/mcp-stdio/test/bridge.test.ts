import { PassThrough } from 'node:stream';
import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_MCP_LANG,
  DEFAULT_MCP_URL,
  DEFAULT_TIMEOUT_MS,
  McpStdioBridge,
  parseBridgeConfig,
  parseSseEvents,
  translateHttpErrorToJsonRpc,
} from '../src/bridge.js';

function createBufferStream(): { stream: PassThrough; readAll: () => string } {
  const stream = new PassThrough();
  const chunks: Buffer[] = [];
  stream.on('data', (chunk: Buffer | string) => {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  });
  return {
    stream,
    readAll: () => Buffer.concat(chunks).toString('utf8'),
  };
}

describe('parseBridgeConfig', () => {
  it('uses defaults when env and args are empty', () => {
    const stderr = createBufferStream();
    const cfg = parseBridgeConfig([], {}, stderr.stream);
    expect(cfg.url).toBe(DEFAULT_MCP_URL);
    expect(cfg.pat).toBeUndefined();
    expect(cfg.lang).toBe(DEFAULT_MCP_LANG);
    expect(cfg.timeoutMs).toBe(DEFAULT_TIMEOUT_MS);
  });

  it('reads env vars and applies CLI overrides', () => {
    const stderr = createBufferStream();
    const cfg = parseBridgeConfig(
      ['--lang', 'ml', '--timeout-ms', '15000'],
      {
        SELLOX_MCP_URL: 'http://localhost:4200/mcp',
        SELLOX_PAT: 'sx_pat_12345678_secret',
        SELLOX_LANG: 'en',
        SELLOX_TIMEOUT_MS: '5000',
      },
      stderr.stream,
    );
    expect(cfg.url).toBe('http://localhost:4200/mcp');
    expect(cfg.pat).toBe('sx_pat_12345678_secret');
    expect(cfg.lang).toBe('ml');
    expect(cfg.timeoutMs).toBe(15_000);
  });

  it('warns to stderr and falls back on invalid url, lang, or timeout', () => {
    const stderr = createBufferStream();
    const cfg = parseBridgeConfig(
      [],
      {
        SELLOX_MCP_URL: 'ftp://bad.example/mcp',
        SELLOX_LANG: 'fr',
        SELLOX_TIMEOUT_MS: '-10',
      },
      stderr.stream,
    );
    expect(cfg.url).toBe(DEFAULT_MCP_URL);
    expect(cfg.lang).toBe('en');
    expect(cfg.timeoutMs).toBe(DEFAULT_TIMEOUT_MS);
    expect(stderr.readAll()).toContain('[sellox-mcp-stdio]');
  });
});

describe('parseSseEvents', () => {
  it('extracts JSON-RPC data lines and ignores keepalive comments', () => {
    const raw = [
      ': ping',
      '',
      'event: message',
      'data: {"jsonrpc":"2.0","id":1,"result":{"ok":true}}',
      '',
      'data: {"jsonrpc":"2.0","method":"notifications/message","params":{}}',
      '',
    ].join('\n');

    expect(parseSseEvents(raw)).toEqual([
      '{"jsonrpc":"2.0","id":1,"result":{"ok":true}}',
      '{"jsonrpc":"2.0","method":"notifications/message","params":{}}',
    ]);
  });
});

describe('McpStdioBridge', () => {
  it('forwards JSON-RPC with Bearer PAT, Accept-Language, and session ID while keeping stdout 100% pure JSON-RPC', async () => {
    const stdout = createBufferStream();
    const stderr = createBufferStream();
    const stdin = new PassThrough();

    const fetchFn = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const headers = init?.headers as Record<string, string>;
      if (headers['Mcp-Session-Id']) {
        expect(headers['Mcp-Session-Id']).toBe('mcpsess_test_01');
      }
      expect(input).toBe('http://localhost:4200/mcp');
      expect(headers.Authorization).toBe('Bearer sx_pat_abc12345_token');
      expect(headers['Accept-Language']).toBe('ml');

      return new Response(
        JSON.stringify({ jsonrpc: '2.0', id: 1, result: { serverInfo: { name: 'sellox' } } }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Mcp-Session-Id': 'mcpsess_test_01',
          },
        },
      );
    });

    const bridge = new McpStdioBridge({
      url: 'http://localhost:4200/mcp',
      pat: 'sx_pat_abc12345_token',
      lang: 'ml',
      timeoutMs: 5_000,
      fetchFn: fetchFn as typeof fetch,
      stdin,
      stdout: stdout.stream,
      stderr: stderr.stream,
    });

    await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize' }));
    expect(bridge.currentSessionId).toBe('mcpsess_test_01');

    // Second request carries session ID
    await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }));

    const lines = stdout
      .readAll()
      .trim()
      .split('\n')
      .filter(Boolean);
    expect(lines).toHaveLength(2);
    for (const line of lines) {
      const msg = JSON.parse(line) as { jsonrpc: string };
      expect(msg.jsonrpc).toBe('2.0');
    }
    expect(stderr.readAll()).toBe('');
  });

  it('writes anonymous mode warning exclusively to stderr, never stdout', async () => {
    const stdout = createBufferStream();
    const stderr = createBufferStream();
    const stdin = new PassThrough();

    const bridge = new McpStdioBridge({
      url: 'http://localhost:4200/mcp',
      lang: 'en',
      timeoutMs: 5_000,
      fetchFn: vi.fn() as unknown as typeof fetch,
      stdin,
      stdout: stdout.stream,
      stderr: stderr.stream,
    });

    bridge.start();
    await bridge.stop();

    expect(stdout.readAll()).toBe('');
    expect(stderr.readAll()).toContain('Tier 0 Anonymous');
  });

  it('translates HTTP 401, 429, and 503 cleanly to JSON-RPC errors without crashing', async () => {
    const stdout = createBufferStream();
    const stderr = createBufferStream();
    const stdin = new PassThrough();

    const responses = [
      new Response(JSON.stringify({ error: { code: 'UNAUTHORIZED', message: 'Token revoked' } }), {
        status: 401,
      }),
      new Response(JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Too many requests' } }), {
        status: 429,
        headers: { 'Retry-After': '42' },
      }),
      new Response(JSON.stringify({ error: { code: 'UPSTREAM_UNAVAILABLE', message: 'DB down' } }), {
        status: 503,
        headers: { 'Retry-After': '10' },
      }),
    ];

    const fetchFn = vi.fn(async () => responses.shift()!);

    const bridge = new McpStdioBridge({
      url: 'http://localhost:4200/mcp',
      pat: 'sx_pat_test',
      lang: 'en',
      timeoutMs: 5_000,
      fetchFn: fetchFn as typeof fetch,
      stdin,
      stdout: stdout.stream,
      stderr: stderr.stream,
    });

    await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 10, method: 'tools/call' }));
    await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 11, method: 'tools/call' }));
    await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 12, method: 'tools/call' }));

    const messages = stdout
      .readAll()
      .trim()
      .split('\n')
      .map((l) => JSON.parse(l) as ReturnType<typeof translateHttpErrorToJsonRpc>);

    expect(messages).toHaveLength(3);
    expect(messages[0]?.error.code).toBe(-32001);
    expect(messages[0]?.error.data?.httpStatus).toBe(401);
    expect(messages[1]?.error.code).toBe(-32029);
    expect(messages[1]?.error.message).toContain('42s');
    expect(messages[2]?.error.code).toBe(-32053);
    expect(messages[2]?.error.message).toContain('10s');

    const errText = stderr.readAll();
    expect(errText).toContain('HTTP 401');
    expect(errText).toContain('HTTP 429');
    expect(errText).toContain('HTTP 503');
  });

  it('handles SSE stream responses and suppresses non-JSON garbage from stdout', async () => {
    const stdout = createBufferStream();
    const stderr = createBufferStream();
    const stdin = new PassThrough();

    const sseBody = [
      ': ping',
      '',
      'data: {"jsonrpc":"2.0","id":7,"result":{"items":[]}}',
      '',
      'data: not-json-garbage',
      '',
    ].join('\n');

    const fetchFn = vi.fn(
      async () =>
        new Response(sseBody, {
          status: 200,
          headers: { 'Content-Type': 'text/event-stream' },
        }),
    );

    const bridge = new McpStdioBridge({
      url: 'http://localhost:4200/mcp',
      lang: 'en',
      timeoutMs: 5_000,
      fetchFn: fetchFn as typeof fetch,
      stdin,
      stdout: stdout.stream,
      stderr: stderr.stream,
    });

    await bridge.handleLine(JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'tools/call' }));

    const outLines = stdout.readAll().trim().split('\n').filter(Boolean);
    expect(outLines).toHaveLength(1);
    expect(JSON.parse(outLines[0]!)).toEqual({
      jsonrpc: '2.0',
      id: 7,
      result: { items: [] },
    });
    expect(stderr.readAll()).toContain('Suppressed non-JSON payload');
  });
});
