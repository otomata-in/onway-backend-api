'use client';

import type {
  AgentActionDecisionResponse,
  AgentActionKind,
  AiChatHistoryMessage,
  Language,
  ListingCardDto,
  ModeKey,
} from '@sellox/contracts';
import Link from 'next/link';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import {
  ConsumerApiError,
  MODE_THEMES,
  apiFetch,
  readWebSession,
  resolveConsumerApiBaseUrl,
  subscribeWebSession,
  type WebAuthSession,
} from '../../lib/consumerApi';

interface CityContextOption {
  readonly key: string;
  readonly label: string;
  readonly lat: number;
  readonly lng: number;
}

const CITY_CONTEXTS: readonly CityContextOption[] = [
  { key: 'tvm', label: 'Thiruvananthapuram (Kazhakkoottam)', lat: 8.5581, lng: 76.8816 },
  { key: 'kochi', label: 'Kochi / Ernakulam (Kakkanad)', lat: 10.0099, lng: 76.3616 },
  { key: 'kozhikode', label: 'Kozhikode (Cyberpark)', lat: 11.2588, lng: 75.7865 },
  { key: 'thrissur', label: 'Thrissur (Swaraj Round / Guruvayur)', lat: 10.5276, lng: 76.2144 },
  { key: 'coimbatore', label: 'Coimbatore (RS Puram)', lat: 11.0168, lng: 76.9558 },
  { key: 'bengaluru', label: 'Bengaluru (Indiranagar)', lat: 12.9784, lng: 77.6408 },
  { key: 'chennai', label: 'Chennai (Adyar / OMR)', lat: 13.0827, lng: 80.2707 },
  { key: 'hyderabad', label: 'Hyderabad (HITEC City)', lat: 17.3850, lng: 78.4867 },
  { key: 'mumbai', label: 'Mumbai (Bandra)', lat: 19.0760, lng: 72.8777 },
  { key: 'delhi', label: 'Delhi NCR', lat: 28.6139, lng: 77.2090 },
  { key: 'kolkata', label: 'Kolkata (Salt Lake)', lat: 22.5726, lng: 88.3639 },
];

const MODE_KEYS: readonly ModeKey[] = [
  'all',
  'real_estate',
  'motors',
  'gadgets',
  'appliances',
  'furniture',
  'fashion',
  'hobbies',
  'pets',
  'commercial',
  'free',
];

const PROMPT_CHIPS: readonly {
  readonly label: string;
  readonly modeKey: ModeKey;
  readonly cityKey: string;
}[] = [
  {
    label: '5 cent plot near Kazhakkoottam under 45L',
    modeKey: 'real_estate',
    cityKey: 'tvm',
  },
  {
    label: 'Compare best-value cars in Kochi',
    modeKey: 'motors',
    cityKey: 'kochi',
  },
  {
    label: 'Check fair price for iPhone 15',
    modeKey: 'gadgets',
    cityKey: 'kochi',
  },
];

interface ToolCallBadge {
  readonly callId: string;
  readonly tool: string;
  readonly status: 'STARTED' | 'SUCCEEDED' | 'FAILED';
  readonly summary?: string;
}

interface HitlConfirmProposal {
  readonly agentActionId: string;
  readonly kind: AgentActionKind;
  readonly summary: string;
  readonly payloadDigest: string;
  readonly expiresAt: string;
  readonly decisionStatus?: 'PENDING' | 'EXECUTED' | 'REJECTED' | 'ERROR';
  readonly decisionNote?: string;
}

interface ChatTurnBubble {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
  readonly streaming?: boolean;
  readonly toolCalls: readonly ToolCallBadge[];
  readonly listings: readonly ListingCardDto[];
  readonly querySummary?: string;
  readonly hitlProposals: readonly HitlConfirmProposal[];
  readonly errorText?: string;
}

export default function InAppAssistantPage() {
  const [session, setSession] = useState<WebAuthSession | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const [modeKey, setModeKey] = useState<ModeKey>('all');
  const [cityKey, setCityKey] = useState<string>('tvm');
  const [locale, setLocale] = useState<Language>('en');
  const [chatSessionId, setChatSessionId] = useState<string | undefined>(undefined);

  const [turns, setTurns] = useState<ChatTurnBubble[]>([]);
  const [inputText, setInputText] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [decidingActionId, setDecidingActionId] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setSession(readWebSession());
    setHydrated(true);
    return subscribeWebSession(() => {
      setSession(readWebSession());
    });
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns]);

  const sendChatMessage = async (
    rawMessage: string,
    overrideMode?: ModeKey,
    overrideCity?: string,
  ) => {
    const trimmed = rawMessage.trim();
    if (!trimmed || isStreaming) return;

    const currentSession = readWebSession();
    if (!currentSession?.accessToken) {
      return;
    }

    const activeMode = overrideMode ?? modeKey;
    const activeCityKey = overrideCity ?? cityKey;
    if (overrideMode) setModeKey(overrideMode);
    if (overrideCity) setCityKey(overrideCity);

    const city =
      CITY_CONTEXTS.find((c) => c.key === activeCityKey) ?? CITY_CONTEXTS[0]!;

    const history: AiChatHistoryMessage[] = turns
      .filter((t) => t.text.trim().length > 0 && !t.errorText)
      .slice(-16)
      .map((t) => ({
        role: t.role,
        content: t.text.slice(0, 2000),
      }));

    const userTurnId = `user-${Date.now()}`;
    const assistantTurnId = `assistant-${Date.now() + 1}`;

    setTurns((prev) => [
      ...prev,
      {
        id: userTurnId,
        role: 'user',
        text: trimmed,
        toolCalls: [],
        listings: [],
        hitlProposals: [],
      },
      {
        id: assistantTurnId,
        role: 'assistant',
        text: '',
        streaming: true,
        toolCalls: [],
        listings: [],
        hitlProposals: [],
      },
    ]);
    setInputText('');
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;

    const updateAssistantTurn = (
      updater: (prev: ChatTurnBubble) => ChatTurnBubble,
    ) => {
      setTurns((prev) =>
        prev.map((t) => (t.id === assistantTurnId ? updater(t) : t)),
      );
    };

    try {
      const base = resolveConsumerApiBaseUrl();
      const res = await fetch(`${base}/v1/ai/chat`, {
        method: 'POST',
        headers: {
          Accept: 'text/event-stream',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${currentSession.accessToken}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          ...(chatSessionId ? { sessionId: chatSessionId } : {}),
          message: trimmed,
          history,
          locale,
          modeKey: activeMode,
          point: { lat: city.lat, lng: city.lng },
        }),
      });

      if (!res.ok || !res.body) {
        let errMessage = `Assistant request failed (HTTP ${res.status})`;
        try {
          const errJson = (await res.json()) as { error?: { message?: string } };
          if (errJson.error?.message) {
            errMessage = errJson.error.message;
          }
        } catch {
          // Ignore non-JSON error body
        }
        updateAssistantTurn((prev) => ({
          ...prev,
          streaming: false,
          errorText: errMessage,
        }));
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      const processFrame = (rawFrame: string) => {
        const lines = rawFrame.split(/\r?\n/);
        let eventType = '';
        const dataLines: string[] = [];

        for (const line of lines) {
          if (line.startsWith('event:')) {
            eventType = line.slice('event:'.length).trim();
          } else if (line.startsWith('data:')) {
            dataLines.push(line.slice('data:'.length).trim());
          }
        }

        if (!eventType || dataLines.length === 0) {
          return;
        }

        let payload: Record<string, unknown>;
        try {
          payload = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
        } catch {
          return;
        }

        switch (eventType) {
          case 'text_delta': {
            const delta = typeof payload.delta === 'string' ? payload.delta : '';
            if (delta.length > 0) {
              updateAssistantTurn((prev) => ({
                ...prev,
                text: prev.text + delta,
              }));
            }
            break;
          }

          case 'tool_call': {
            const badge: ToolCallBadge = {
              callId: String(payload.callId ?? `call-${Date.now()}`),
              tool: String(payload.tool ?? 'mcp_tool'),
              status:
                payload.status === 'SUCCEEDED' || payload.status === 'FAILED'
                  ? payload.status
                  : 'STARTED',
              ...(typeof payload.summary === 'string'
                ? { summary: payload.summary }
                : {}),
            };
            updateAssistantTurn((prev) => {
              const exists = prev.toolCalls.some((c) => c.callId === badge.callId);
              return {
                ...prev,
                toolCalls: exists
                  ? prev.toolCalls.map((c) => (c.callId === badge.callId ? badge : c))
                  : [...prev.toolCalls, badge],
              };
            });
            break;
          }

          case 'listing_cards': {
            const cards = Array.isArray(payload.listings)
              ? (payload.listings as ListingCardDto[])
              : [];
            const querySummary =
              typeof payload.querySummary === 'string'
                ? payload.querySummary
                : undefined;
            updateAssistantTurn((prev) => ({
              ...prev,
              listings: cards,
              ...(querySummary !== undefined ? { querySummary } : {}),
            }));
            break;
          }

          case 'hitl_confirm': {
            if (
              typeof payload.agentActionId === 'string' &&
              typeof payload.kind === 'string' &&
              typeof payload.summary === 'string' &&
              typeof payload.payloadDigest === 'string' &&
              typeof payload.expiresAt === 'string'
            ) {
              const proposal: HitlConfirmProposal = {
                agentActionId: payload.agentActionId,
                kind: payload.kind as AgentActionKind,
                summary: payload.summary,
                payloadDigest: payload.payloadDigest,
                expiresAt: payload.expiresAt,
                decisionStatus: 'PENDING',
              };
              updateAssistantTurn((prev) => ({
                ...prev,
                hitlProposals: [...prev.hitlProposals, proposal],
              }));
            }
            break;
          }

          case 'done': {
            if (typeof payload.sessionId === 'string') {
              setChatSessionId(payload.sessionId);
            }
            updateAssistantTurn((prev) => ({
              ...prev,
              streaming: false,
            }));
            break;
          }

          case 'error': {
            const errMessage =
              typeof payload.message === 'string'
                ? payload.message
                : 'Assistant stream encountered an error.';
            updateAssistantTurn((prev) => ({
              ...prev,
              streaming: false,
              errorText: errMessage,
            }));
            break;
          }

          default:
            break;
        }
      };

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let sepIdx = buffer.indexOf('\n\n');
        while (sepIdx !== -1) {
          const frame = buffer.slice(0, sepIdx);
          buffer = buffer.slice(sepIdx + 2);
          if (frame.trim().length > 0) {
            processFrame(frame);
          }
          sepIdx = buffer.indexOf('\n\n');
        }
      }

      if (buffer.trim().length > 0) {
        processFrame(buffer);
      }

      updateAssistantTurn((prev) => ({ ...prev, streaming: false }));
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') {
        updateAssistantTurn((prev) => ({
          ...prev,
          streaming: false,
          text: prev.text || '(Cancelled)',
        }));
      } else {
        updateAssistantTurn((prev) => ({
          ...prev,
          streaming: false,
          errorText:
            err instanceof Error ? err.message : 'Network error while streaming.',
        }));
      }
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  };

  const handleHitlDecision = async (
    turnId: string,
    proposal: HitlConfirmProposal,
    decision: 'approve' | 'reject',
  ) => {
    setDecidingActionId(proposal.agentActionId);
    try {
      const res = await apiFetch<AgentActionDecisionResponse>(
        `/v1/agent-actions/${proposal.agentActionId}/${decision}`,
        {
          method: 'POST',
          body:
            decision === 'approve'
              ? { payloadDigest: proposal.payloadDigest }
              : { reason: 'Rejected from in-app assistant chat' },
        },
      );

      setTurns((prev) =>
        prev.map((turn) =>
          turn.id !== turnId
            ? turn
            : {
                ...turn,
                hitlProposals: turn.hitlProposals.map((p) =>
                  p.agentActionId === proposal.agentActionId
                    ? {
                        ...p,
                        decisionStatus:
                          res.action.status === 'REJECTED' ? 'REJECTED' : 'EXECUTED',
                        decisionNote: `Action ${res.action.status.toLowerCase()}.`,
                      }
                    : p,
                ),
              },
        ),
      );
    } catch (err) {
      const msg =
        err instanceof ConsumerApiError && err.status === 409
          ? '409 Stale digest: proposal changed. Review in HITL Inbox.'
          : err instanceof ConsumerApiError
            ? err.message
            : 'Could not submit decision.';
      setTurns((prev) =>
        prev.map((turn) =>
          turn.id !== turnId
            ? turn
            : {
                ...turn,
                hitlProposals: turn.hitlProposals.map((p) =>
                  p.agentActionId === proposal.agentActionId
                    ? {
                        ...p,
                        decisionStatus: 'ERROR',
                        decisionNote: msg,
                      }
                    : p,
                ),
              },
        ),
      );
    } finally {
      setDecidingActionId(null);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendChatMessage(inputText);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Header & Context Bar */}
      <section
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '20px 24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '16px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
            gap: '14px',
          }}
        >
          <div>
            <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 800 }}>
              Sell-Ox In-App AI Shopping &amp; Selling Assistant
            </h1>
            <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: '#475569' }}>
              Live SSE assistant with fair-price intelligence, fuzzed neighbourhood discovery, and Human-in-the-Loop write safety.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <Link
              href="/me/ai"
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#F8FAFC',
                color: '#0F172A',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Connect External AI (MCP)
            </Link>
            <Link
              href="/inbox/agent-actions"
              style={{
                padding: '8px 13px',
                borderRadius: '8px',
                border: '1px solid #FDBA74',
                backgroundColor: '#FFF7ED',
                color: '#7C2D12',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              HITL Inbox
            </Link>
          </div>
        </div>

        {/* Mode, City & Language Context Selectors */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px',
            backgroundColor: '#F8FAFC',
            padding: '14px',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
          }}
        >
          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700 }}>
            Mode Context
            <select
              value={modeKey}
              onChange={(e) => setModeKey(e.target.value as ModeKey)}
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '13.5px',
              }}
            >
              {MODE_KEYS.map((k) => (
                <option key={k} value={k}>
                  {MODE_THEMES[k].label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700 }}>
            City / Corridor Anchor
            <select
              value={cityKey}
              onChange={(e) => setCityKey(e.target.value)}
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '13.5px',
              }}
            >
              {CITY_CONTEXTS.map((c) => (
                <option key={c.key} value={c.key}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '12.5px', fontWeight: 700 }}>
            Response Language
            <select
              value={locale}
              onChange={(e) => setLocale(e.target.value as Language)}
              style={{
                padding: '8px 10px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '13.5px',
              }}
            >
              <option value="en">English (en)</option>
              <option value="ml">മലയാളം / Malayalam (ml)</option>
            </select>
          </label>
        </div>

        {/* Prompt Chips */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <span style={{ fontSize: '12.5px', fontWeight: 700, color: '#64748B' }}>
            Try a prompt:
          </span>
          {PROMPT_CHIPS.map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isStreaming || !session}
              onClick={() => void sendChatMessage(chip.label, chip.modeKey, chip.cityKey)}
              style={{
                padding: '7px 13px',
                borderRadius: '999px',
                border: '1px solid #93C5FD',
                backgroundColor: '#EFF6FF',
                color: '#1E3A8A',
                fontSize: '12.5px',
                fontWeight: 700,
                cursor: isStreaming || !session ? 'not-allowed' : 'pointer',
              }}
            >
              “{chip.label}”
            </button>
          ))}
        </div>
      </section>

      {!hydrated ? (
        <div style={{ padding: '28px', color: '#475569' }}>Loading assistant…</div>
      ) : !session ? (
        <section
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '32px',
            textAlign: 'center',
          }}
        >
          <h2 style={{ margin: '0 0 8px', fontSize: '21px', fontWeight: 800 }}>
            Sign in to chat with the Sell-Ox AI Assistant
          </h2>
          <p style={{ margin: '0 0 18px', color: '#475569', fontSize: '14px' }}>
            Stream live search recommendations, fair-price checks, and HITL-protected listing &amp; offer drafts.
          </p>
          <Link
            href="/login"
            style={{
              display: 'inline-flex',
              padding: '10px 20px',
              borderRadius: '10px',
              backgroundColor: '#1E3A8A',
              color: '#FFFFFF',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Sign In
          </Link>
        </section>
      ) : (
        <section
          aria-label="Assistant Conversation Stream"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            display: 'flex',
            flexDirection: 'column',
            minHeight: '460px',
            overflow: 'hidden',
          }}
        >
          {/* Messages Stream */}
          <div
            style={{
              flex: 1,
              padding: '22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '16px',
              maxHeight: '580px',
              overflowY: 'auto',
            }}
          >
            {turns.length === 0 ? (
              <div
                style={{
                  margin: 'auto',
                  textAlign: 'center',
                  maxWidth: '520px',
                  color: '#475569',
                  padding: '28px 12px',
                }}
              >
                <div style={{ fontSize: '17px', fontWeight: 800, color: '#0F172A', marginBottom: '6px' }}>
                  Ask anything about Kerala &amp; South India listings
                </div>
                <p style={{ margin: 0, fontSize: '13.5px' }}>
                  Click one of the prompt chips above or ask in English or Malayalam to compare prices,
                  discover nearby plots/vehicles/gadgets, or draft an offer.
                </p>
              </div>
            ) : (
              turns.map((turn) => {
                const isUser = turn.role === 'user';
                return (
                  <div
                    key={turn.id}
                    style={{
                      alignSelf: isUser ? 'flex-end' : 'flex-start',
                      maxWidth: isUser ? '76%' : '92%',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '10px',
                    }}
                  >
                    <div
                      style={{
                        padding: '13px 16px',
                        borderRadius: '14px',
                        backgroundColor: isUser ? '#1E3A8A' : '#F8FAFC',
                        color: isUser ? '#FFFFFF' : '#0F172A',
                        border: isUser ? 'none' : '1px solid #E2E8F0',
                        fontSize: '14.5px',
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {turn.text ||
                        (turn.streaming ? 'Thinking…' : turn.errorText ? '' : '(No text reply)')}
                      {turn.streaming && (
                        <span
                          aria-hidden="true"
                          style={{
                            display: 'inline-block',
                            marginLeft: '6px',
                            color: '#2563EB',
                            fontWeight: 800,
                          }}
                        >
                          ▋
                        </span>
                      )}
                      {turn.errorText && (
                        <div
                          role="alert"
                          style={{
                            color: '#B91C1C',
                            fontWeight: 700,
                            fontSize: '13.5px',
                          }}
                        >
                          {turn.errorText}
                        </div>
                      )}
                    </div>

                    {/* Tool Call Pills */}
                    {turn.toolCalls.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {turn.toolCalls.map((tc) => (
                          <span
                            key={tc.callId}
                            style={{
                              padding: '4px 10px',
                              borderRadius: '999px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              backgroundColor:
                                tc.status === 'SUCCEEDED'
                                  ? '#ECFDF5'
                                  : tc.status === 'FAILED'
                                    ? '#FEF2F2'
                                    : '#EFF6FF',
                              color:
                                tc.status === 'SUCCEEDED'
                                  ? '#047857'
                                  : tc.status === 'FAILED'
                                    ? '#B91C1C'
                                    : '#1E3A8A',
                              border: '1px solid #CBD5E1',
                            }}
                          >
                            ⚙ {tc.tool} ({tc.status})
                            {tc.summary ? ` · ${tc.summary}` : ''}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Inline Clickable Listing Cards */}
                    {turn.listings.length > 0 && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {turn.querySummary && (
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#64748B' }}>
                            Matched listings for “{turn.querySummary}”:
                          </div>
                        )}
                        <div
                          style={{
                            display: 'grid',
                            gridTemplateColumns: 'repeat(auto-fill, minmax(230px, 1fr))',
                            gap: '10px',
                          }}
                        >
                          {turn.listings.map((card) => {
                            const theme = MODE_THEMES[card.modeKey] ?? MODE_THEMES.all;
                            return (
                              <Link
                                key={card.id}
                                href={`/listing/${card.id}`}
                                style={{
                                  display: 'flex',
                                  flexDirection: 'column',
                                  gap: '6px',
                                  padding: '12px',
                                  borderRadius: '12px',
                                  border: '1px solid #CBD5E1',
                                  backgroundColor: '#FFFFFF',
                                  textDecoration: 'none',
                                  color: '#0F172A',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '6px' }}>
                                  <span
                                    style={{
                                      padding: '2px 7px',
                                      borderRadius: '999px',
                                      fontSize: '10.5px',
                                      fontWeight: 700,
                                      backgroundColor: theme.softBg,
                                      color: theme.accent,
                                    }}
                                  >
                                    {theme.label}
                                  </span>
                                  {card.fairPriceVerdict !== 'UNKNOWN' && (
                                    <span
                                      style={{
                                        fontSize: '10.5px',
                                        fontWeight: 800,
                                        color:
                                          card.fairPriceVerdict === 'GOOD'
                                            ? '#047857'
                                            : card.fairPriceVerdict === 'HIGH'
                                              ? '#B45309'
                                              : '#1E3A8A',
                                      }}
                                    >
                                      {card.fairPriceVerdict} PRICE
                                    </span>
                                  )}
                                </div>
                                <strong style={{ fontSize: '14px', lineHeight: 1.3 }}>
                                  {card.title}
                                </strong>
                                <div style={{ fontSize: '15px', fontWeight: 800, color: '#1E3A8A' }}>
                                  {card.price.formatted}
                                </div>
                                <div style={{ fontSize: '12px', color: '#64748B' }}>
                                  {card.localityName}, {card.district}
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Inline HITL Confirm Cards */}
                    {turn.hitlProposals.map((proposal) => {
                      const isDeciding = decidingActionId === proposal.agentActionId;
                      return (
                        <div
                          key={proposal.agentActionId}
                          style={{
                            border: '2px solid #F59E0B',
                            backgroundColor: '#FFFBEB',
                            borderRadius: '12px',
                            padding: '14px 16px',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '10px',
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
                            <span
                              style={{
                                padding: '2px 9px',
                                borderRadius: '999px',
                                backgroundColor: '#FEF3C7',
                                color: '#92400E',
                                fontSize: '11.5px',
                                fontWeight: 800,
                              }}
                            >
                              HITL APPROVAL REQUIRED · {proposal.kind}
                            </span>
                            <span style={{ fontSize: '11.5px', color: '#78350F' }}>
                              Expires {new Date(proposal.expiresAt).toLocaleString('en-IN')}
                            </span>
                          </div>

                          <div style={{ fontSize: '14px', fontWeight: 700, color: '#0F172A' }}>
                            {proposal.summary}
                          </div>

                          <div style={{ fontSize: '11.5px', color: '#64748B' }}>
                            SHA-256 Digest: <code>{proposal.payloadDigest.slice(0, 20)}…</code>
                          </div>

                          {proposal.decisionStatus === 'PENDING' ? (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              <button
                                type="button"
                                disabled={isDeciding}
                                onClick={() =>
                                  void handleHitlDecision(turn.id, proposal, 'approve')
                                }
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '8px',
                                  border: 'none',
                                  backgroundColor: '#047857',
                                  color: '#FFFFFF',
                                  fontSize: '13px',
                                  fontWeight: 800,
                                  cursor: isDeciding ? 'not-allowed' : 'pointer',
                                }}
                              >
                                {isDeciding ? 'Submitting…' : 'Approve & Execute'}
                              </button>
                              <button
                                type="button"
                                disabled={isDeciding}
                                onClick={() =>
                                  void handleHitlDecision(turn.id, proposal, 'reject')
                                }
                                style={{
                                  padding: '8px 14px',
                                  borderRadius: '8px',
                                  border: '1px solid #FCA5A5',
                                  backgroundColor: '#FEF2F2',
                                  color: '#B91C1C',
                                  fontSize: '13px',
                                  fontWeight: 700,
                                  cursor: isDeciding ? 'not-allowed' : 'pointer',
                                }}
                              >
                                Reject
                              </button>
                              <Link
                                href="/inbox/agent-actions"
                                style={{
                                  padding: '8px 12px',
                                  borderRadius: '8px',
                                  border: '1px solid #CBD5E1',
                                  backgroundColor: '#FFFFFF',
                                  color: '#0F172A',
                                  fontSize: '12.5px',
                                  fontWeight: 700,
                                  textDecoration: 'none',
                                }}
                              >
                                Edit Price / Override in Inbox →
                              </Link>
                            </div>
                          ) : (
                            <div
                              style={{
                                fontSize: '13px',
                                fontWeight: 700,
                                color:
                                  proposal.decisionStatus === 'EXECUTED'
                                    ? '#047857'
                                    : '#B91C1C',
                              }}
                            >
                              {proposal.decisionNote ?? proposal.decisionStatus}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Chat Composer */}
          <form
            onSubmit={handleSubmit}
            style={{
              borderTop: '1px solid #E2E8F0',
              backgroundColor: '#F8FAFC',
              padding: '14px 18px',
              display: 'flex',
              gap: '10px',
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask for plots, cars, mobiles, fair price checks, or listing help…"
              maxLength={2000}
              disabled={isStreaming}
              style={{
                flex: 1,
                padding: '11px 14px',
                borderRadius: '10px',
                border: '1px solid #CBD5E1',
                backgroundColor: '#FFFFFF',
                fontSize: '14.5px',
              }}
            />

            {isStreaming ? (
              <button
                type="button"
                onClick={() => abortRef.current?.abort()}
                style={{
                  padding: '11px 16px',
                  borderRadius: '10px',
                  border: '1px solid #FCA5A5',
                  backgroundColor: '#FEF2F2',
                  color: '#B91C1C',
                  fontSize: '13.5px',
                  fontWeight: 800,
                  cursor: 'pointer',
                }}
              >
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!inputText.trim()}
                style={{
                  padding: '11px 20px',
                  borderRadius: '10px',
                  border: 'none',
                  backgroundColor: inputText.trim() ? '#1E3A8A' : '#94A3B8',
                  color: '#FFFFFF',
                  fontSize: '14px',
                  fontWeight: 800,
                  cursor: inputText.trim() ? 'pointer' : 'not-allowed',
                }}
              >
                Send
              </button>
            )}
          </form>
        </section>
      )}
    </div>
  );
}
