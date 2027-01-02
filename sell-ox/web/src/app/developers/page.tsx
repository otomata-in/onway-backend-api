import type { Metadata } from 'next';
import Link from 'next/link';
import { MobileBarTitle } from '../../components/MobileBarSlot';
import {
  LIVE_MCP_PROMPTS,
  LIVE_MCP_RESOURCES,
  LIVE_MCP_TOOLS,
  PARTNER_WEBHOOK_SIGNATURE_HEADER,
  PUBLIC_API_KEY_HEADER,
  getComplianceReservationPolicySummary,
  getDeveloperPortalOpenApiCatalog,
  getMcpClientSnippets,
  getMcpQuickstartConfig,
  getPartnerWebhookVerifierSnippet,
  getSandboxWalkthroughSteps,
  getSupportedPartnerWebhookEvents,
} from '../../lib/developerPortalModel';
import { SELLOX_CANONICAL_ORIGIN } from '../../lib/seoMetadata';

export const metadata: Metadata = {
  title: "Sell-Ox Developer Portal — India's AI & Map Marketplace OpenAPI 3.1, MCP & Partner Webhooks",
  description:
    'Interactive OpenAPI 3.1 reference for /public/v1/*, sx_pub_test_* sandbox credentials, 39 live Streamable HTTP MCP tools, and HMAC-SHA256 partner webhook verification.',
  alternates: {
    canonical: `${SELLOX_CANONICAL_ORIGIN}/developers`,
  },
};

export interface DeveloperPortalViewProps {
  readonly selectedTag?: string;
  readonly selectedOperationId?: string;
}

function firstParam(
  value: string | string[] | undefined,
): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

export function DeveloperPortalView({
  selectedTag = 'all',
  selectedOperationId,
}: DeveloperPortalViewProps) {
  const catalog = getDeveloperPortalOpenApiCatalog();
  const walkthrough = getSandboxWalkthroughSteps();
  const mcp = getMcpQuickstartConfig();
  const mcpClientSnippets = getMcpClientSnippets(mcp.streamableHttpEndpoint);
  const webhookSnippet = getPartnerWebhookVerifierSnippet();
  const webhookEvents = getSupportedPartnerWebhookEvents();
  const reservationPolicy = getComplianceReservationPolicySummary();

  const publicMcpTools = LIVE_MCP_TOOLS.filter((t) => t.category === 'PUBLIC_READ_AI');
  const authMcpTools = LIVE_MCP_TOOLS.filter((t) => t.category === 'AUTH_HITL_WRITE');

  const filteredEndpoints =
    selectedTag === 'all'
      ? catalog.endpoints
      : catalog.endpoints.filter((ep) => ep.tag === selectedTag);

  const activeEndpoint =
    filteredEndpoints.find((ep) => ep.operationId === selectedOperationId) ??
    filteredEndpoints[0] ??
    catalog.endpoints[0];

  return (
    <div
      className="sx-info-page sx-info-dev"
      style={{ display: 'flex', flexDirection: 'column', gap: '28px', color: 'var(--sx-ink)' }}
    >
      <MobileBarTitle title="Developers" />
      {/* Portal Hero */}
      <section
        aria-labelledby="dev-portal-heading"
        className="sx-info-intro"
        style={{
          backgroundColor: 'var(--sx-surface)',
          color: 'var(--sx-ink)',
          borderRadius: '16px',
          padding: '28px',
          border: '1px solid var(--sx-brand-border)',
          boxShadow: 'var(--sx-shadow-sm)',
        }}
      >
        <div
          className="sx-desktop-only"
          style={{
            display: 'inline-block',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: 'var(--sx-brand)',
            color: '#FFFFFF',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '10px',
          }}
        >
          OpenAPI {catalog.openApiVersion} · Spec v{catalog.specVersion} ·{' '}
          {catalog.basePath} · 39 Live MCP Tools
        </div>
        <h1
          id="dev-portal-heading"
          style={{ margin: 0, fontSize: '28px', fontWeight: 800, color: 'var(--sx-ink)' }}
        >
          {catalog.title}
        </h1>
        <p
          style={{
            margin: '10px 0 0',
            fontSize: '15px',
            color: 'var(--sx-ink-secondary)',
            maxWidth: '780px',
            lineHeight: 1.55,
          }}
        >
          Build pan-India price trackers on India&apos;s AI &amp; Map Marketplace,
          connect AI assistants over Streamable HTTP MCP (
          <code>{mcp.streamableHttpEndpoint}</code>), and integrate Movers,
          140-point Vehicle Inspection, and Property Legal Check services with
          strict zero-PII redaction parity.
        </p>
        <div style={{ marginTop: '16px', display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <Link
            href="/me/ai"
            className="sx-info-pill"
            style={{
              padding: '9px 15px',
              borderRadius: '9px',
              backgroundColor: 'var(--sx-brand)',
              color: '#FFFFFF',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            Mint PAT &amp; API Keys →
          </Link>
          <Link
            href="/llms.txt"
            className="sx-info-pill-outlined"
            style={{
              padding: '9px 15px',
              borderRadius: '9px',
              backgroundColor: 'var(--sx-surface-elevated)',
              border: '1px solid var(--sx-border)',
              color: 'var(--sx-ink)',
              fontSize: '13px',
              fontWeight: 700,
              textDecoration: 'none',
            }}
          >
            View /llms.txt Manifest
          </Link>
        </div>
      </section>

      {/* Public API Tiers Table */}
      <section
        aria-labelledby="api-tiers-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="api-tiers-heading"
          style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
        >
          Public API Rate Tiers &amp; Key Prefixes
        </h2>
        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '14px',
              textAlign: 'left',
              color: 'var(--sx-ink)',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '2px solid var(--sx-border)', color: 'var(--sx-ink-secondary)' }}>
                <th style={{ padding: '10px 12px' }}>Tier</th>
                <th style={{ padding: '10px 12px' }}>Key Prefix</th>
                <th style={{ padding: '10px 12px' }}>RPM Limit</th>
                <th style={{ padding: '10px 12px' }}>Daily Quota</th>
                <th style={{ padding: '10px 12px' }}>Max Page Size</th>
              </tr>
            </thead>
            <tbody>
              {catalog.tiers.map((t) => (
                <tr
                  key={t.tier}
                  style={{ borderBottom: '1px solid var(--sx-border-subtle)' }}
                >
                  <td style={{ padding: '10px 12px', fontWeight: 700 }}>
                    {t.tier}
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    <code>
                      {t.isSandbox ? 'sx_pub_test_*' : 'sx_pub_live_*'}
                    </code>
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    {t.requestsPerMinute.toLocaleString('en-IN')} req/min
                  </td>
                  <td style={{ padding: '10px 12px' }}>
                    {t.requestsPerDay.toLocaleString('en-IN')} req/day
                  </td>
                  <td style={{ padding: '10px 12px' }}>{t.maxPageSize}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Interactive OpenAPI 3.1 Endpoint Explorer */}
      <section
        aria-labelledby="openapi-explorer-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            marginBottom: '16px',
          }}
        >
          <h2
            id="openapi-explorer-heading"
            style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            Interactive OpenAPI Endpoint Explorer (<code>openapi_public.json</code>)
          </h2>

          <nav aria-label="Filter Endpoints by OpenAPI Tag">
            <ul
              className="sx-info-chip-row"
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                gap: '8px',
                flexWrap: 'wrap',
              }}
            >
              <li>
                <Link
                  href="/developers"
                  aria-current={selectedTag === 'all' ? 'page' : undefined}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '999px',
                    fontSize: '12px',
                    fontWeight: 700,
                    textDecoration: 'none',
                    backgroundColor:
                      selectedTag === 'all' ? 'var(--sx-brand)' : 'var(--sx-surface-elevated)',
                    color: selectedTag === 'all' ? '#FFFFFF' : 'var(--sx-ink)',
                    border: '1px solid var(--sx-border)',
                  }}
                >
                  All ({catalog.endpoints.length})
                </Link>
              </li>
              {catalog.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    href={`/developers?tag=${encodeURIComponent(tag)}`}
                    aria-current={selectedTag === tag ? 'page' : undefined}
                    style={{
                      padding: '6px 12px',
                      borderRadius: '999px',
                      fontSize: '12px',
                      fontWeight: 700,
                      textDecoration: 'none',
                      backgroundColor:
                        selectedTag === tag ? 'var(--sx-brand)' : 'var(--sx-surface-elevated)',
                      color: selectedTag === tag ? '#FFFFFF' : 'var(--sx-ink)',
                      border: '1px solid var(--sx-border)',
                    }}
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
            gap: '18px',
          }}
        >
          <ul
            aria-label="Public API Operations"
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            {filteredEndpoints.map((ep) => {
              const isSelected = activeEndpoint?.operationId === ep.operationId;
              return (
                <li key={ep.operationId}>
                  <Link
                    href={`/developers?tag=${encodeURIComponent(selectedTag)}&op=${encodeURIComponent(ep.operationId)}`}
                    style={{
                      display: 'block',
                      padding: '12px 14px',
                      borderRadius: '10px',
                      textDecoration: 'none',
                      backgroundColor: isSelected
                        ? 'var(--sx-brand-soft)'
                        : 'var(--sx-surface-subtle)',
                      border: `1px solid ${isSelected ? 'var(--sx-brand)' : 'var(--sx-border)'}`,
                      color: 'var(--sx-ink)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                      }}
                    >
                      <span
                        style={{
                          padding: '2px 7px',
                          borderRadius: '6px',
                          backgroundColor:
                            ep.method === 'POST' ? 'var(--sx-success)' : 'var(--sx-brand)',
                          color: '#FFFFFF',
                          fontSize: '11px',
                        }}
                      >
                        {ep.method}
                      </span>
                      <code>{ep.path}</code>
                    </div>
                    <div
                      style={{
                        marginTop: '4px',
                        fontSize: '12px',
                        color: 'var(--sx-ink-secondary)',
                      }}
                    >
                      {ep.summary}
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          {activeEndpoint ? (
            <div
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                color: 'var(--sx-ink)',
                border: '1px solid var(--sx-border)',
                borderRadius: '12px',
                padding: '18px',
              }}
            >
              <div style={{ fontSize: '12px', color: 'var(--sx-brand)', fontWeight: 700 }}>
                operationId: {activeEndpoint.operationId} · Scope:{' '}
                {activeEndpoint.requiredScope}
              </div>
              <h3 style={{ margin: '6px 0 8px', fontSize: '17px', color: 'var(--sx-ink)' }}>
                {activeEndpoint.method} {activeEndpoint.path}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
                Auth Header: <code>{activeEndpoint.authHeader}</code>
              </p>
              <pre
                style={{
                  margin: 0,
                  padding: '14px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  border: '1px solid var(--sx-border-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '12px',
                  overflowX: 'auto',
                }}
              >
                <code>{activeEndpoint.curlExample}</code>
              </pre>
            </div>
          ) : null}
        </div>
      </section>

      {/* Sandbox Walkthrough & MCP Parity Quickstart */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))',
          gap: '20px',
        }}
      >
        <section
          aria-labelledby="sandbox-walkthrough-heading"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2
            id="sandbox-walkthrough-heading"
            style={{ margin: '0 0 14px', fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            <code>sx_pub_test_*</code> Sandbox Credential Walkthrough
          </h2>
          <ol
            style={{
              listStyle: 'none',
              margin: 0,
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
            }}
          >
            {walkthrough.map((step) => (
              <li
                key={step.stepNumber}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  backgroundColor: 'var(--sx-surface-subtle)',
                  border: '1px solid var(--sx-border-subtle)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '14px', color: 'var(--sx-ink)' }}>
                  Step {step.stepNumber}: {step.title}
                </div>
                <p
                  style={{
                    margin: '4px 0 10px',
                    fontSize: '13px',
                    color: 'var(--sx-ink-secondary)',
                  }}
                >
                  {step.summary}
                </p>
                <pre
                  style={{
                    margin: 0,
                    padding: '10px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--sx-surface-elevated)',
                    border: '1px solid var(--sx-border-subtle)',
                    color: 'var(--sx-ink)',
                    fontSize: '12px',
                    overflowX: 'auto',
                  }}
                >
                  <code>{step.codeSnippet}</code>
                </pre>
              </li>
            ))}
          </ol>
        </section>

        <section
          aria-labelledby="mcp-quickstart-heading"
          style={{
            backgroundColor: 'var(--sx-surface)',
            border: '1px solid var(--sx-border)',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2
            id="mcp-quickstart-heading"
            style={{ margin: '0 0 10px', fontSize: '19px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            MCP Connection Quickstart &amp; Zero-PII Parity
          </h2>
          <p style={{ margin: '0 0 10px', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
            Streamable HTTP Endpoint: <code>{mcp.streamableHttpEndpoint}</code>{' '}
            (Local: <code>{mcp.localDevEndpoint}</code>)
          </p>
          <p style={{ margin: '0 0 12px', fontSize: '13px', color: 'var(--sx-ink)' }}>
            {mcp.redactionGuarantee}
          </p>
          <pre
            style={{
              margin: 0,
              padding: '14px',
              borderRadius: '10px',
              backgroundColor: 'var(--sx-surface-elevated)',
              border: '1px solid var(--sx-border-subtle)',
              color: 'var(--sx-ink)',
              fontSize: '12px',
              overflowX: 'auto',
            }}
          >
            <code>{mcp.claudeDesktopJson}</code>
          </pre>
          <div style={{ marginTop: '12px', fontSize: '12px', color: 'var(--sx-ink-secondary)' }}>
            <strong>Stripped Fields ({PUBLIC_API_KEY_HEADER} &amp; MCP):</strong>{' '}
            <code>{catalog.redactedFields.join(', ')}</code>
          </div>
        </section>
      </div>

      {/* 6-Client MCP Configuration Snippets */}
      <section
        aria-labelledby="mcp-six-clients-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <div style={{ marginBottom: '16px' }}>
          <h2
            id="mcp-six-clients-heading"
            style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            6-Client MCP Configuration Snippets (<code>{mcp.streamableHttpEndpoint}</code>)
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
            Connect Claude.ai, ChatGPT, Claude Desktop, Gemini CLI, Cursor, or VS Code directly to the live Streamable HTTP MCP endpoint.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(310px, 100%), 1fr))',
            gap: '14px',
          }}
        >
          {mcpClientSnippets.map((client) => (
            <div
              key={client.id}
              style={{
                backgroundColor: 'var(--sx-surface-subtle)',
                border: '1px solid var(--sx-border-subtle)',
                borderRadius: '12px',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
              }}
            >
              <div>
                <div style={{ fontWeight: 800, fontSize: '14.5px', color: 'var(--sx-ink)' }}>
                  {client.title}
                </div>
                <div style={{ fontSize: '12px', color: 'var(--sx-ink-muted)' }}>
                  {client.hint}
                </div>
              </div>
              <pre
                style={{
                  margin: 0,
                  padding: '10px',
                  borderRadius: '8px',
                  backgroundColor: 'var(--sx-surface-elevated)',
                  border: '1px solid var(--sx-border-subtle)',
                  color: 'var(--sx-ink)',
                  fontSize: '11.5px',
                  overflowX: 'auto',
                  lineHeight: 1.45,
                }}
              >
                <code>{client.snippet}</code>
              </pre>
            </div>
          ))}
        </div>
      </section>

      {/* 39 Live MCP Tools Reference Table + 4 Resources + 5 Prompts */}
      <section
        aria-labelledby="mcp-tools-reference-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
          display: 'flex',
          flexDirection: 'column',
          gap: '18px',
        }}
      >
        <div>
          <h2
            id="mcp-tools-reference-heading"
            style={{ margin: 0, fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
          >
            39 Live MCP Tools, 4 Resources &amp; 5 Prompt Templates
          </h2>
          <p style={{ margin: '4px 0 0', fontSize: '13.5px', color: 'var(--sx-ink-secondary)' }}>
            {publicMcpTools.length} public read &amp; AI tools (30 anonymous calls/hr) +{' '}
            {authMcpTools.length} authenticated &amp; Human-in-the-Loop write tools available on{' '}
            <code>{mcp.streamableHttpEndpoint}</code>.
          </p>
        </div>

        <div style={{ overflowX: 'auto' }}>
          <table
            style={{
              width: '100%',
              borderCollapse: 'collapse',
              fontSize: '13px',
              textAlign: 'left',
              color: 'var(--sx-ink)',
            }}
          >
            <thead>
              <tr style={{ borderBottom: '2px solid var(--sx-border)', color: 'var(--sx-ink-secondary)' }}>
                <th style={{ padding: '9px 10px' }}>Tool Name</th>
                <th style={{ padding: '9px 10px' }}>Access Tier</th>
                <th style={{ padding: '9px 10px' }}>Scope</th>
                <th style={{ padding: '9px 10px' }}>Description</th>
              </tr>
            </thead>
            <tbody>
              {LIVE_MCP_TOOLS.map((tool) => (
                <tr key={tool.name} style={{ borderBottom: '1px solid var(--sx-border-subtle)' }}>
                  <td style={{ padding: '9px 10px', fontWeight: 700, whiteSpace: 'nowrap' }}>
                    <code>{tool.name}</code>
                  </td>
                  <td style={{ padding: '9px 10px', whiteSpace: 'nowrap' }}>
                    <span
                      style={{
                        padding: '2px 8px',
                        borderRadius: '999px',
                        fontSize: '11px',
                        fontWeight: 800,
                        backgroundColor:
                          tool.access === 'Public (30/hr anon)'
                            ? 'var(--sx-fp-great-deal-soft)'
                            : tool.access === 'HITL Gated'
                              ? 'var(--sx-gold-soft)'
                              : 'var(--sx-brand-soft)',
                        color:
                          tool.access === 'Public (30/hr anon)'
                            ? 'var(--sx-success)'
                            : tool.access === 'HITL Gated'
                              ? 'var(--sx-gold)'
                              : 'var(--sx-brand)',
                      }}
                    >
                      {tool.access}
                    </span>
                  </td>
                  <td style={{ padding: '9px 10px', whiteSpace: 'nowrap', color: 'var(--sx-ink-muted)' }}>
                    <code>{tool.scope}</code>
                  </td>
                  <td style={{ padding: '9px 10px', color: 'var(--sx-ink-secondary)' }}>
                    {tool.description}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(300px, 100%), 1fr))',
            gap: '14px',
          }}
        >
          <div
            style={{
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border-subtle)',
              borderRadius: '12px',
              padding: '14px 16px',
            }}
          >
            <h3 style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              4 Live <code>sellox://</code> Resources
            </h3>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
              {LIVE_MCP_RESOURCES.map((res) => (
                <li key={res.uri}>
                  <code style={{ color: 'var(--sx-ink)', fontWeight: 700 }}>{res.uri}</code> ({res.mimeType}) — {res.description}
                </li>
              ))}
            </ul>
          </div>

          <div
            style={{
              backgroundColor: 'var(--sx-surface-subtle)',
              border: '1px solid var(--sx-border-subtle)',
              borderRadius: '12px',
              padding: '14px 16px',
            }}
          >
            <h3 style={{ margin: '0 0 10px', fontSize: '15px', fontWeight: 800, color: 'var(--sx-ink)' }}>
              5 Built-in MCP Prompt Templates
            </h3>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', color: 'var(--sx-ink-secondary)' }}>
              {LIVE_MCP_PROMPTS.map((prompt) => (
                <li key={prompt.name}>
                  <code style={{ color: 'var(--sx-ink)', fontWeight: 700 }}>{prompt.name}</code> — {prompt.description}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Partner Webhook HMAC-SHA256 Verifier & Compliance-Gated Reservations */}
      <section
        aria-labelledby="partner-webhook-heading"
        style={{
          backgroundColor: 'var(--sx-surface)',
          border: '1px solid var(--sx-border)',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="partner-webhook-heading"
          style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 800, color: 'var(--sx-ink)' }}
        >
          HMAC-SHA256 Partner Webhook Verification (
          <code>{PARTNER_WEBHOOK_SIGNATURE_HEADER}</code>)
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: '14px', color: 'var(--sx-ink-secondary)' }}>
          Movers, Vehicle Inspection, and Property Legal Check webhooks sign the
          raw UTF-8 request body with HMAC-SHA256. Supported events:{' '}
          <code>{webhookEvents.join(', ')}</code>.
        </p>
        <pre
          style={{
            margin: 0,
            padding: '16px',
            borderRadius: '10px',
            backgroundColor: 'var(--sx-surface-elevated)',
            border: '1px solid var(--sx-border-subtle)',
            color: 'var(--sx-ink)',
            fontSize: '12px',
            overflowX: 'auto',
          }}
        >
          <code>{webhookSnippet}</code>
        </pre>

        <div
          style={{
            marginTop: '16px',
            padding: '14px 16px',
            borderRadius: '12px',
            backgroundColor: 'var(--sx-gold-soft)',
            border: '1px solid var(--sx-gold-border)',
            color: 'var(--sx-gold)',
            fontSize: '13px',
          }}
        >
          <strong>
            Compliance-Gated Protected Reservations (
            <code>{reservationPolicy.envFlag}=true</code>):
          </strong>{' '}
          Token holds remain gated until RBI PA / nodal escrow sign-off and
          enforce dual caps: <code>&lt;= {reservationPolicy.maxHoldPct}%</code>{' '}
          of listing price AND{' '}
          <code>
            &lt;= ₹{reservationPolicy.maxHoldInr.toLocaleString('en-IN')}
          </code>{' '}
          (whole INR rupees only).
        </div>
      </section>
    </div>
  );
}

export default async function DeveloperPortalPage({
  searchParams,
}: {
  readonly searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const selectedTag = firstParam(sp['tag']) ?? 'all';
  const selectedOperationId = firstParam(sp['op']);

  return (
    <DeveloperPortalView
      selectedTag={selectedTag}
      {...(selectedOperationId ? { selectedOperationId } : {})}
    />
  );
}
