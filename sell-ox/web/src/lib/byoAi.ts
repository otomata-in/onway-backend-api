'use client';

/**
 * AI with the visitor's own key ("bring your own AI"), mirroring the app's `ByoAiService`.
 *
 * The key stays in this browser's localStorage. Requests go straight from the browser to the chosen
 * provider; the key is never sent to Sell-Ox servers, logged, or put in a URL.
 */
import { useEffect, useState } from 'react';

export type ByoAiProviderId = 'gemini' | 'openai' | 'anthropic' | 'custom_https';

export interface ByoAiConfigV1 {
  readonly provider: ByoAiProviderId;
  readonly apiKey: string;
  readonly model: string;
  readonly customBaseUrl?: string;
  readonly autoTranslateListings: boolean;
  readonly savedAt: string;
}

export interface ByoAiProviderMeta {
  readonly id: ByoAiProviderId;
  readonly label: string;
  readonly defaultModel: string;
  readonly keyPlaceholder: string;
  readonly keyPrefixHint: string;
}

export const BYO_AI_STORAGE_KEY = 'sellox_byo_ai_config_v1';
const BYO_AI_CHANGED_EVENT = 'sellox:byo-ai-changed';

export const BYO_AI_PROVIDERS: readonly ByoAiProviderMeta[] = [
  {
    id: 'gemini',
    label: 'Gemini',
    defaultModel: 'gemini-3.5-flash-lite',
    keyPlaceholder: 'AIza… or AQ.…',
    keyPrefixHint: 'Google AI Studio key (starts with AIza or AQ.)',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    defaultModel: 'gpt-4o-mini',
    keyPlaceholder: 'sk-…',
    keyPrefixHint: 'OpenAI API key (starts with sk-)',
  },
  {
    id: 'anthropic',
    label: 'Anthropic',
    defaultModel: 'claude-haiku-5-5',
    keyPlaceholder: 'sk-ant-…',
    keyPrefixHint: 'Anthropic API key (starts with sk-ant-)',
  },
  {
    id: 'custom_https',
    label: 'Custom HTTPS (OpenAI-compatible)',
    defaultModel: 'llama-3.3-70b-versatile',
    keyPlaceholder: 'gsk_… or bearer key',
    keyPrefixHint: 'OpenAI-compatible HTTPS endpoint (Groq, Together, OpenRouter, etc.)',
  },
];

/** Former defaults that providers have shut down; saved settings move to the current default. */
const RETIRED_MODELS: ReadonlySet<string> = new Set(['claude-3-5-haiku-latest']);

/** Claude may think before it answers, and thinking counts towards the limit. */
const ANTHROPIC_MIN_MAX_TOKENS = 4096;
const REQUEST_TIMEOUT_MS = 60_000;
const MAX_TOOL_RESULT_CHARS = 3500;

/** Safe to show to the visitor: never contains the key. */
export class ByoAiError extends Error {
  public override readonly name = 'ByoAiError';
}

export function getByoAiProviderMeta(id: ByoAiProviderId): ByoAiProviderMeta {
  return BYO_AI_PROVIDERS.find((p) => p.id === id) ?? BYO_AI_PROVIDERS[0]!;
}

export function parseByoAiConfig(raw: string | null): ByoAiConfigV1 | null {
  if (!raw) return null;
  let parsed: Partial<ByoAiConfigV1> | null;
  try {
    parsed = JSON.parse(raw) as Partial<ByoAiConfigV1> | null;
  } catch {
    return null;
  }
  const provider = BYO_AI_PROVIDERS.find((p) => p.id === parsed?.provider);
  const apiKey = typeof parsed?.apiKey === 'string' ? parsed.apiKey.trim() : '';
  if (!parsed || !provider || !apiKey) return null;
  const model = typeof parsed.model === 'string' ? parsed.model.trim() : '';
  return {
    provider: provider.id,
    apiKey,
    model: model && !RETIRED_MODELS.has(model) ? model : provider.defaultModel,
    customBaseUrl: typeof parsed.customBaseUrl === 'string' ? parsed.customBaseUrl : '',
    autoTranslateListings: Boolean(parsed.autoTranslateListings),
    savedAt: typeof parsed.savedAt === 'string' ? parsed.savedAt : new Date().toISOString(),
  };
}

/** The saved settings, or null when no usable key is stored in this browser. */
export function readByoAiConfig(): ByoAiConfigV1 | null {
  if (typeof window === 'undefined') return null;
  try {
    return parseByoAiConfig(window.localStorage.getItem(BYO_AI_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Throws when the browser refuses to store it (private mode, full storage). */
export function saveByoAiConfig(config: ByoAiConfigV1): void {
  window.localStorage.setItem(BYO_AI_STORAGE_KEY, JSON.stringify(config));
  window.dispatchEvent(new Event(BYO_AI_CHANGED_EVENT));
}

export function clearByoAiConfig(): void {
  try {
    window.localStorage.removeItem(BYO_AI_STORAGE_KEY);
  } catch {
    // Nothing is stored when storage is unavailable.
  }
  window.dispatchEvent(new Event(BYO_AI_CHANGED_EVENT));
}

/** Saved settings that follow changes in this tab and others. `undefined` until the page hydrates. */
export function useByoAiConfig(): ByoAiConfigV1 | null | undefined {
  const [config, setConfig] = useState<ByoAiConfigV1 | null | undefined>(undefined);
  useEffect(() => {
    const sync = () => setConfig(readByoAiConfig());
    sync();
    window.addEventListener(BYO_AI_CHANGED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BYO_AI_CHANGED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return config;
}

/** Returns a message for the visitor when the settings cannot work, else null. */
export function validateByoAiConfig(
  config: Pick<ByoAiConfigV1, 'provider' | 'apiKey' | 'model' | 'customBaseUrl'>,
): string | null {
  const key = config.apiKey.trim();
  if (key.length < 12) return 'Enter a valid API key (at least 12 characters).';
  if (config.provider === 'openai' && !key.startsWith('sk-')) {
    return 'OpenAI API keys start with "sk-".';
  }
  if (config.provider === 'anthropic' && !key.startsWith('sk-ant-')) {
    return 'Anthropic API keys start with "sk-ant-".';
  }
  if (config.provider === 'gemini' && !/^(AIza|AQ\.)/.test(key)) {
    return 'Google Gemini API keys start with "AIza" or "AQ.".';
  }
  if (config.provider === 'custom_https') {
    let url: URL;
    try {
      url = new URL((config.customBaseUrl ?? '').trim());
    } catch {
      return 'Enter a valid HTTPS base URL for your custom provider.';
    }
    if (url.protocol !== 'https:') {
      return 'Custom OpenAI-compatible provider requires an HTTPS base URL (https://…).';
    }
  }
  return config.model.trim() ? null : 'Model ID is required.';
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export interface ByoChatTurn {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface ByoImage {
  readonly mimeType: string;
  /** Without the `data:` prefix. */
  readonly base64: string;
}

/** A function the model may call. `parameters` is a JSON Schema object. */
export interface ByoTool {
  readonly name: string;
  readonly description: string;
  readonly parameters: Readonly<Record<string, unknown>>;
}

export interface ByoTextRequest {
  readonly system: string;
  readonly message: string;
  readonly history?: readonly ByoChatTurn[];
  /** Sent with the message; at most 3 are used. */
  readonly images?: readonly ByoImage[];
  readonly maxTokens?: number;
  readonly signal?: AbortSignal;
  /** Settings to use instead of the saved ones, such as an unsaved key being tested. */
  readonly config?: ByoAiConfigV1;
}

export interface ByoToolRequest extends ByoTextRequest {
  readonly tools: readonly ByoTool[];
  /** Runs one call. A thrown error is reported to the model, which can carry on. */
  readonly onToolCall: (name: string, args: Record<string, unknown>) => Promise<unknown>;
  readonly maxSteps?: number;
}

type Json = Record<string, unknown>;

interface ToolCall {
  readonly id: string;
  readonly name: string;
  readonly args: Json;
}

interface ModelTurn {
  readonly text: string;
  readonly calls: readonly ToolCall[];
  /** The model's message exactly as received; providers require it back unchanged. */
  readonly raw: unknown;
}

/** One provider's wire format. `messages` holds entries in that format. */
interface ProviderAdapter {
  userMessage(text: string, images: readonly ByoImage[]): unknown;
  historyMessage(turn: ByoChatTurn): unknown;
  toolResults(calls: readonly ToolCall[], results: readonly unknown[]): readonly unknown[];
  request(input: {
    readonly system: string;
    readonly messages: readonly unknown[];
    readonly tools: readonly ByoTool[];
    readonly maxTokens: number;
  }): { readonly url: string; readonly headers: Record<string, string>; readonly body: Json };
  parse(data: unknown): ModelTurn;
}

function asRecord(value: unknown): Json | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Json)
    : null;
}

function asArray(value: unknown): readonly unknown[] {
  return Array.isArray(value) ? value : [];
}

function clipToolResult(value: unknown): string {
  const text = JSON.stringify(value ?? null);
  return text.length > MAX_TOOL_RESULT_CHARS
    ? `${text.slice(0, MAX_TOOL_RESULT_CHARS)}… (shortened)`
    : text;
}

/** Gemini's schema dialect writes JSON Schema type names in capitals. */
function toGeminiSchema(schema: unknown): unknown {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  const record = asRecord(schema);
  if (!record) return schema;
  return Object.fromEntries(
    Object.entries(record)
      .filter(([key]) => key !== 'additionalProperties')
      .map(([key, value]) => [
        key,
        key === 'type' && typeof value === 'string' ? value.toUpperCase() : toGeminiSchema(value),
      ]),
  );
}

function geminiAdapter(config: ByoAiConfigV1): ProviderAdapter {
  return {
    userMessage: (text, images) => ({
      role: 'user',
      parts: [
        { text },
        ...images.map((i) => ({ inlineData: { mimeType: i.mimeType, data: i.base64 } })),
      ],
    }),
    historyMessage: (turn) => ({
      role: turn.role === 'user' ? 'user' : 'model',
      parts: [{ text: turn.content }],
    }),
    toolResults: (calls, results) => [
      {
        role: 'user',
        parts: calls.map((call, i) => ({
          functionResponse: { name: call.name, response: { result: clipToolResult(results[i]) } },
        })),
      },
    ],
    request: ({ system, messages, tools, maxTokens }) => ({
      url: `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.model)}:generateContent`,
      headers: { 'x-goog-api-key': config.apiKey },
      body: {
        systemInstruction: { parts: [{ text: system }] },
        contents: messages,
        ...(tools.length > 0
          ? {
              tools: [
                {
                  functionDeclarations: tools.map((t) => ({
                    name: t.name,
                    description: t.description,
                    parameters: toGeminiSchema(t.parameters),
                  })),
                },
              ],
            }
          : {}),
        generationConfig: { maxOutputTokens: maxTokens, temperature: 0.2 },
      },
    }),
    parse: (data) => {
      const root = asRecord(data);
      const candidate = asRecord(asArray(root?.candidates)[0]);
      const content = asRecord(candidate?.content);
      const parts = asArray(content?.parts).map(asRecord);
      const text = parts
        .map((p) => (typeof p?.text === 'string' && p.thought !== true ? p.text : ''))
        .join('')
        .trim();
      const calls = parts.flatMap((p, i): ToolCall[] => {
        const call = asRecord(p?.functionCall);
        return typeof call?.name === 'string' && call.name
          ? [{ id: `${call.name}-${i}`, name: call.name, args: asRecord(call.args) ?? {} }]
          : [];
      });
      if (!text && calls.length === 0) {
        const reason = asRecord(root?.promptFeedback)?.blockReason ?? candidate?.finishReason;
        throw new ByoAiError(
          typeof reason === 'string'
            ? `Gemini did not return an answer (${reason}).`
            : 'Gemini returned an empty answer.',
        );
      }
      return { text, calls, raw: content };
    },
  };
}

function openAiAdapter(config: ByoAiConfigV1, label: string): ProviderAdapter {
  const isOpenAi = config.provider === 'openai';
  const base = isOpenAi
    ? 'https://api.openai.com'
    : (config.customBaseUrl ?? '').trim().replace(/\/+$/, '');
  return {
    userMessage: (text, images) => ({
      role: 'user',
      content:
        images.length === 0
          ? text
          : [
              { type: 'text', text },
              ...images.map((i) => ({
                type: 'image_url',
                image_url: { url: `data:${i.mimeType};base64,${i.base64}`, detail: 'low' },
              })),
            ],
    }),
    historyMessage: (turn) => ({ role: turn.role, content: turn.content }),
    toolResults: (calls, results) =>
      calls.map((call, i) => ({
        role: 'tool',
        tool_call_id: call.id,
        content: clipToolResult(results[i]),
      })),
    request: ({ system, messages, tools, maxTokens }) => ({
      url: /\/v\d+[a-z]*$/.test(base) ? `${base}/chat/completions` : `${base}/v1/chat/completions`,
      headers: { Authorization: `Bearer ${config.apiKey}` },
      body: {
        model: config.model,
        messages: [{ role: 'system', content: system }, ...messages],
        // OpenAI's newer models accept only the first form; compatible servers know the second.
        ...(isOpenAi ? { max_completion_tokens: maxTokens } : { max_tokens: maxTokens }),
        ...(tools.length > 0
          ? {
              tools: tools.map((t) => ({
                type: 'function',
                function: {
                  name: t.name,
                  description: t.description,
                  parameters: t.parameters,
                },
              })),
            }
          : {}),
      },
    }),
    parse: (data) => {
      const message = asRecord(asRecord(asArray(asRecord(data)?.choices)[0])?.message);
      const text = typeof message?.content === 'string' ? message.content.trim() : '';
      const calls = asArray(message?.tool_calls).flatMap((entry): ToolCall[] => {
        const call = asRecord(entry);
        const fn = asRecord(call?.function);
        if (typeof call?.id !== 'string' || typeof fn?.name !== 'string') return [];
        let args: Json | null = null;
        try {
          args = asRecord(JSON.parse(String(fn.arguments || '{}')));
        } catch {
          // Malformed arguments: the tool validates its input and reports what is missing.
        }
        return [{ id: call.id, name: fn.name, args: args ?? {} }];
      });
      if (!text && calls.length === 0) throw new ByoAiError(`${label} returned an empty answer.`);
      return { text, calls, raw: message };
    },
  };
}

function anthropicAdapter(config: ByoAiConfigV1): ProviderAdapter {
  return {
    userMessage: (text, images) => ({
      role: 'user',
      content: [
        ...images.map((i) => ({
          type: 'image',
          source: { type: 'base64', media_type: i.mimeType, data: i.base64 },
        })),
        { type: 'text', text },
      ],
    }),
    historyMessage: (turn) => ({ role: turn.role, content: turn.content }),
    toolResults: (calls, results) => [
      {
        role: 'user',
        content: calls.map((call, i) => ({
          type: 'tool_result',
          tool_use_id: call.id,
          content: clipToolResult(results[i]),
        })),
      },
    ],
    // No `temperature`: current Claude models reject it.
    request: ({ system, messages, tools, maxTokens }) => ({
      url: 'https://api.anthropic.com/v1/messages',
      headers: {
        'x-api-key': config.apiKey,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: {
        model: config.model,
        max_tokens: Math.max(maxTokens, ANTHROPIC_MIN_MAX_TOKENS),
        system,
        messages,
        ...(tools.length > 0
          ? {
              tools: tools.map((t) => ({
                name: t.name,
                description: t.description,
                input_schema: t.parameters,
              })),
            }
          : {}),
      },
    }),
    parse: (data) => {
      const root = asRecord(data);
      const blocks = asArray(root?.content).map(asRecord);
      const text = blocks
        .map((b) => (b?.type === 'text' && typeof b.text === 'string' ? b.text : ''))
        .join('')
        .trim();
      const calls =
        root?.stop_reason === 'tool_use'
          ? blocks.flatMap((b): ToolCall[] =>
              b?.type === 'tool_use' && typeof b.id === 'string' && typeof b.name === 'string'
                ? [{ id: b.id, name: b.name, args: asRecord(b.input) ?? {} }]
                : [],
            )
          : [];
      if (root?.stop_reason === 'refusal') {
        throw new ByoAiError('Claude declined to answer this request.');
      }
      if (!text && calls.length === 0) throw new ByoAiError('Claude returned an empty answer.');
      return { text, calls, raw: { role: 'assistant', content: root?.content } };
    },
  };
}

function adapterFor(config: ByoAiConfigV1): ProviderAdapter {
  switch (config.provider) {
    case 'gemini':
      return geminiAdapter(config);
    case 'anthropic':
      return anthropicAdapter(config);
    default:
      return openAiAdapter(config, config.provider === 'openai' ? 'OpenAI' : 'Your AI provider');
  }
}

function providerMessage(data: unknown, apiKey: string): string | null {
  const error = asRecord(data)?.error;
  const message = typeof error === 'string' ? error : asRecord(error)?.message;
  return typeof message === 'string' && message.trim()
    ? message.trim().split(apiKey).join('[key]').slice(0, 300)
    : null;
}

async function callModel(
  config: ByoAiConfigV1,
  adapter: ProviderAdapter,
  input: Parameters<ProviderAdapter['request']>[0],
  signal: AbortSignal | undefined,
): Promise<ModelTurn> {
  const label =
    config.provider === 'custom_https'
      ? 'your AI provider'
      : getByoAiProviderMeta(config.provider).label;
  const { url, headers, body } = adapter.request(input);
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (signal?.aborted) abort();
  signal?.addEventListener('abort', abort);
  const timer = setTimeout(abort, REQUEST_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
    });
    const data: unknown = await res.json().catch(() => null);
    if (!res.ok) {
      const detail = providerMessage(data, config.apiKey);
      if (res.status === 401 || res.status === 403) {
        throw new ByoAiError(`Your API key was rejected by ${label} (HTTP ${res.status}).`);
      }
      if (res.status === 429) {
        throw new ByoAiError(`The usage limit of your ${label} key was reached. Try again later.`);
      }
      throw new ByoAiError(
        detail ? `${label} (HTTP ${res.status}): ${detail}` : `${label} error (HTTP ${res.status}).`,
      );
    }
    return adapter.parse(data);
  } catch (err) {
    if (err instanceof ByoAiError) throw err;
    if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
    throw new ByoAiError(
      controller.signal.aborted
        ? `${label} took too long to answer. Try again.`
        : `Could not reach ${label} from this browser. Check your connection.`,
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', abort);
  }
}

function requireConfig(request: ByoTextRequest): ByoAiConfigV1 {
  const config = request.config ?? readByoAiConfig();
  if (!config) throw new ByoAiError('Add your own AI key in Connect AI to use this.');
  const problem = validateByoAiConfig(config);
  if (problem) throw new ByoAiError(problem);
  return config;
}

function startMessages(adapter: ProviderAdapter, request: ByoTextRequest): unknown[] {
  const history = [...(request.history ?? [])]
    .filter((turn) => turn.content.trim())
    .slice(-24);
  while (history[0]?.role === 'assistant') history.shift();
  return [
    ...history.map((turn) => adapter.historyMessage(turn)),
    adapter.userMessage(request.message.trim(), (request.images ?? []).slice(0, 3)),
  ];
}

/** One question, one answer. Rejects with {@link ByoAiError}, or `AbortError` when cancelled. */
export async function generateByoAiText(request: ByoTextRequest): Promise<string> {
  const config = requireConfig(request);
  const adapter = adapterFor(config);
  const turn = await callModel(
    config,
    adapter,
    {
      system: request.system,
      messages: startMessages(adapter, request),
      tools: [],
      maxTokens: request.maxTokens ?? 1024,
    },
    request.signal,
  );
  return turn.text;
}

/** Lets the model call {@link ByoToolRequest.tools} as often as it needs, then returns its answer. */
export async function generateByoAiToolReply(request: ByoToolRequest): Promise<string> {
  const config = requireConfig(request);
  const adapter = adapterFor(config);
  const messages = startMessages(adapter, request);
  const input = { system: request.system, maxTokens: request.maxTokens ?? 1536 };
  const maxSteps = request.maxSteps ?? 8;

  for (let step = 0; ; step += 1) {
    const turn = await callModel(
      config,
      adapter,
      { ...input, messages, tools: request.tools },
      request.signal,
    );
    if (turn.calls.length === 0) return turn.text;
    if (step >= maxSteps) {
      if (turn.text) return turn.text;
      throw new ByoAiError('The assistant needed too many steps. Ask a simpler question.');
    }
    const results = await Promise.all(
      turn.calls.map(async (call) => {
        try {
          return await request.onToolCall(call.name, call.args);
        } catch (err) {
          if (request.signal?.aborted) throw err;
          return { error: err instanceof Error ? err.message : 'The tool failed.' };
        }
      }),
    );
    messages.push(turn.raw, ...adapter.toolResults(turn.calls, results));
    if (step === maxSteps - 1) {
      messages.push(
        adapter.userMessage(
          'Answer now from the tool results above, without calling more tools. If nothing matched, say so.',
          [],
        ),
      );
    }
  }
}

/** Reads the first JSON object in a model's answer, with or without a code fence. */
export function parseByoAiJson(text: string): Record<string, unknown> {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const parsed = asRecord(JSON.parse(text.slice(start, end + 1)));
      if (parsed) return parsed;
    } catch {
      // Reported below.
    }
  }
  throw new ByoAiError('The AI answer could not be read. Try again.');
}
