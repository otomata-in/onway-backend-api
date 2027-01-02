import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  type ByoAiConfigV1,
  type ByoAiProviderId,
  generateByoAiText,
  generateByoAiToolReply,
  parseByoAiConfig,
  parseByoAiJson,
  validateByoAiConfig,
} from '../src/lib/byoAi';

const KEYS: Record<ByoAiProviderId, string> = {
  gemini: 'AQ.test-key-123456',
  openai: 'sk-test-key-123456',
  anthropic: 'sk-ant-test-key-123456',
  custom_https: 'gsk_test-key-123456',
};

function config(provider: ByoAiProviderId): ByoAiConfigV1 {
  return {
    provider,
    apiKey: KEYS[provider],
    model: 'm1',
    customBaseUrl: 'https://ai.example/openai/v1/',
    autoTranslateListings: false,
    savedAt: '2027-01-02T00:00:00.000Z',
  };
}

function textReply(provider: ByoAiProviderId, text: string): unknown {
  if (provider === 'gemini') return { candidates: [{ content: { role: 'model', parts: [{ text }] } }] };
  if (provider === 'anthropic') {
    return { stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text }] };
  }
  return { choices: [{ message: { role: 'assistant', content: text } }] };
}

function toolReply(provider: ByoAiProviderId): unknown {
  const args = { q: 'activa' };
  if (provider === 'gemini') {
    return {
      candidates: [
        {
          content: {
            role: 'model',
            parts: [{ functionCall: { name: 'search', args }, thoughtSignature: 'sig' }],
          },
        },
      ],
    };
  }
  if (provider === 'anthropic') {
    return {
      stop_reason: 'tool_use',
      content: [
        { type: 'thinking', thinking: '', signature: 'sig' },
        { type: 'tool_use', id: 't1', name: 'search', input: args },
      ],
    };
  }
  return {
    choices: [
      {
        message: {
          role: 'assistant',
          content: null,
          tool_calls: [
            { id: 't1', type: 'function', function: { name: 'search', arguments: JSON.stringify(args) } },
          ],
        },
      },
    ],
  };
}

function mockFetch(...replies: { status?: number; body: unknown }[]) {
  const mock = vi.fn(async (_url: string, _init: RequestInit) => {
    const reply = replies.length > 1 ? replies.shift()! : replies[0]!;
    return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 });
  });
  vi.stubGlobal('fetch', mock);
  return mock;
}

const PROVIDERS = Object.keys(KEYS) as ByoAiProviderId[];
const TOOLS = [
  {
    name: 'search',
    description: 'Search listings',
    parameters: { type: 'object', properties: { q: { type: 'string' } }, required: ['q'] },
  },
];

afterEach(() => vi.unstubAllGlobals());

describe('saved settings', () => {
  it('accepts both kinds of Gemini key and rejects the wrong provider key', () => {
    for (const apiKey of ['AIzaSy-example-123', 'AQ.example-123456']) {
      expect(validateByoAiConfig({ ...config('gemini'), apiKey })).toBeNull();
    }
    expect(validateByoAiConfig({ ...config('gemini'), apiKey: KEYS.openai })).toContain('AIza');
    expect(validateByoAiConfig({ ...config('custom_https'), customBaseUrl: 'http://a.b' })).toContain(
      'HTTPS',
    );
  });

  it('moves a retired model to the current default and ignores broken data', () => {
    const saved = { ...config('anthropic'), model: 'claude-3-5-haiku-latest' };
    expect(parseByoAiConfig(JSON.stringify(saved))?.model).toBe('claude-haiku-5-5');
    for (const raw of [null, '', '{', 'null', '{"provider":"gemini"}', '{"provider":"x","apiKey":"k"}']) {
      expect(parseByoAiConfig(raw)).toBeNull();
    }
  });
});

describe.each(PROVIDERS)('%s', (provider) => {
  it('sends the key in a header only and returns the text', async () => {
    const fetchMock = mockFetch({ body: textReply(provider, ' Hello ') });
    const text = await generateByoAiText({
      config: config(provider),
      system: 'sys',
      message: 'hi',
      history: [
        { role: 'assistant', content: 'welcome' },
        { role: 'user', content: 'a' },
        { role: 'assistant', content: 'b' },
      ],
      images: [{ mimeType: 'image/jpeg', base64: 'QUJD' }],
    });
    expect(text).toBe('Hello');
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url.startsWith('https://')).toBe(true);
    expect(url).not.toContain(KEYS[provider]);
    expect(String(init.body)).not.toContain(KEYS[provider]);
    expect(JSON.stringify(init.headers)).toContain(KEYS[provider]);
    expect(String(init.body)).toContain('QUJD');
    expect(String(init.body)).not.toContain('welcome');
  });

  it('runs a tool and sends the model message back unchanged with the result', async () => {
    const fetchMock = mockFetch({ body: toolReply(provider) }, { body: textReply(provider, 'Found 2') });
    const onToolCall = vi.fn(async () => ({ total: 2 }));
    const text = await generateByoAiToolReply({
      config: config(provider),
      system: 'sys',
      message: 'find activa',
      tools: TOOLS,
      onToolCall,
    });
    expect(text).toBe('Found 2');
    expect(onToolCall).toHaveBeenCalledWith('search', { q: 'activa' });
    const second = String(fetchMock.mock.calls[1]![1].body);
    expect(second).toContain('\\"total\\":2');
    if (provider === 'gemini' || provider === 'anthropic') expect(second).toContain('"sig"');
  });

  it('explains a rejected key without showing it', async () => {
    mockFetch({ status: 401, body: { error: { message: `bad key ${KEYS[provider]}` } } });
    const error = await generateByoAiText({
      config: config(provider),
      system: 's',
      message: 'm',
    }).catch((e: unknown) => e as Error);
    expect((error as Error).message).toContain('rejected');
    expect((error as Error).message).not.toContain(KEYS[provider]);
  });
});

it('reports a failed tool to the model instead of stopping', async () => {
  const fetchMock = mockFetch({ body: toolReply('openai') }, { body: textReply('openai', 'Sorry') });
  await generateByoAiToolReply({
    config: config('openai'),
    system: 's',
    message: 'm',
    tools: TOOLS,
    onToolCall: async () => {
      throw new Error('Search is down');
    },
  });
  expect(String(fetchMock.mock.calls[1]![1].body)).toContain('Search is down');
});

it('stops a model that keeps calling tools', async () => {
  const fetchMock = mockFetch({ body: toolReply('gemini') });
  await expect(
    generateByoAiToolReply({
      config: config('gemini'),
      system: 's',
      message: 'm',
      tools: TOOLS,
      maxSteps: 2,
      onToolCall: async () => ({}),
    }),
  ).rejects.toThrow('too many steps');
  expect(fetchMock).toHaveBeenCalledTimes(3);
});

it('cancels with AbortError', async () => {
  const controller = new AbortController();
  vi.stubGlobal(
    'fetch',
    vi.fn((_url: string, init: RequestInit) => {
      queueMicrotask(() => controller.abort());
      return new Promise((_resolve, reject) => {
        init.signal!.addEventListener('abort', () => reject(new DOMException('x', 'AbortError')));
      });
    }),
  );
  await expect(
    generateByoAiText({ config: config('openai'), system: 's', message: 'm', signal: controller.signal }),
  ).rejects.toMatchObject({ name: 'AbortError' });
});

it('reads JSON inside a code fence', () => {
  expect(parseByoAiJson('```json\n{"title":"A"}\n```')).toEqual({ title: 'A' });
  expect(() => parseByoAiJson('no json')).toThrow('could not be read');
});
