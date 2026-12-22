import { spawn } from 'node:child_process';
import http from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLI_ENTRY = path.resolve(__dirname, '../dist/cli.js');

describe('P1-QA-04 — @sellox/mcp-stdio E2E Spawn & stdout JSON-RPC Purity', () => {
  let mockServer: http.Server;
  let mockUrl: string;
  const seenAuthHeaders: Array<string | undefined> = [];
  const seenSessionHeaders: Array<string | undefined> = [];

  beforeAll(async () => {
    mockServer = http.createServer(async (req, res) => {
      seenAuthHeaders.push(req.headers.authorization);
      seenSessionHeaders.push(
        typeof req.headers['mcp-session-id'] === 'string'
          ? req.headers['mcp-session-id']
          : undefined,
      );

      const chunks: Buffer[] = [];
      for await (const chunk of req) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const msg = JSON.parse(Buffer.concat(chunks).toString('utf8')) as {
        id: number | string | null;
        method: string;
      };

      if (msg.method === 'initialize') {
        res.writeHead(200, {
          'Content-Type': 'application/json',
          'Mcp-Session-Id': 'mcpsess_e2e_bridge_01',
        });
        res.end(
          JSON.stringify({
            jsonrpc: '2.0',
            id: msg.id,
            result: { serverInfo: { name: 'sellox', version: '0.1.0' } },
          }),
        );
        return;
      }

      if (msg.method === 'tools/list') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(
          JSON.stringify({
            jsonrpc: '2.0',
            id: msg.id,
            result: { tools: [{ name: 'get_modes' }, { name: 'search_listings' }] },
          }),
        );
        return;
      }

      res.writeHead(429, {
        'Content-Type': 'application/json',
        'Retry-After': '30',
      });
      res.end(JSON.stringify({ error: { code: 'RATE_LIMITED', message: 'Quota exceeded' } }));
    });

    await new Promise<void>((resolve) => {
      mockServer.listen(0, '127.0.0.1', () => resolve());
    });
    const addr = mockServer.address() as AddressInfo;
    mockUrl = `http://127.0.0.1:${addr.port}/mcp`;
  });

  afterAll(async () => {
    await new Promise<void>((resolve, reject) => {
      mockServer.close((err) => (err ? reject(err) : resolve()));
    });
  });

  it('spawns cli.js, forwards PAT + Mcp-Session-Id, and outputs 100% pure JSON-RPC on stdout', async () => {
    const child = spawn(process.execPath, [CLI_ENTRY, '--url', mockUrl, '--lang', 'ml'], {
      env: {
        ...process.env,
        SELLOX_PAT: 'sx_pat_e2e_bridge_token_0123456789',
      },
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    let stdoutRaw = '';
    let stderrRaw = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk: string) => {
      stdoutRaw += chunk;
    });
    child.stderr.on('data', (chunk: string) => {
      stderrRaw += chunk;
    });

    const requests = [
      JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }),
      JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
      JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'get_modes' } }),
    ];

    const waitForLineCount = async (target: number): Promise<void> => {
      const deadline = Date.now() + 5_000;
      while (Date.now() < deadline) {
        const count = stdoutRaw
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l.length > 0).length;
        if (count >= target) {
          return;
        }
        await new Promise((r) => setTimeout(r, 15));
      }
      throw new Error(`Timed out waiting for ${target} stdout lines`);
    };

    for (let i = 0; i < requests.length; i += 1) {
      child.stdin.write(`${requests[i]!}\n`);
      await waitForLineCount(i + 1);
    }

    child.stdin.end();
    const exitCode = await new Promise<number | null>((resolve) => {
      child.once('close', (code) => resolve(code));
    });

    expect(exitCode).toBe(0);

    // Every single non-empty line on stdout MUST be strict JSON-RPC 2.0
    const outLines = stdoutRaw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    expect(outLines).toHaveLength(3);

    const parsed = outLines.map((line) => {
      const obj = JSON.parse(line) as { jsonrpc: string; id: number; result?: unknown; error?: { code: number } };
      expect(obj.jsonrpc).toBe('2.0');
      return obj;
    });

    expect(parsed[0]?.id).toBe(1);
    expect(parsed[1]?.id).toBe(2);
    expect(parsed[2]?.id).toBe(3);
    expect(parsed[2]?.error?.code).toBe(-32029);

    // Diagnostics for HTTP 429 went exclusively to stderr
    expect(stderrRaw).toContain('HTTP 429');

    // Upstream saw Bearer PAT and propagated Mcp-Session-Id after initialize
    expect(seenAuthHeaders[0]).toBe('Bearer sx_pat_e2e_bridge_token_0123456789');
    expect(seenSessionHeaders[1]).toBe('mcpsess_e2e_bridge_01');
  });
});
