import type { Metadata } from 'next';
import Link from 'next/link';
import {
  PARTNER_WEBHOOK_SIGNATURE_HEADER,
  PUBLIC_API_KEY_HEADER,
  getComplianceReservationPolicySummary,
  getDeveloperPortalOpenApiCatalog,
  getMcpQuickstartConfig,
  getPartnerWebhookVerifierSnippet,
  getSandboxWalkthroughSteps,
  getSupportedPartnerWebhookEvents,
} from '../../lib/developerPortalModel';
import { SELLOX_CANONICAL_ORIGIN } from '../../lib/seoMetadata';

export const metadata: Metadata = {
  title: 'Sell-Ox Developer Portal — Public OpenAPI 3.1, MCP & Partner Webhooks',
  description:
    'Interactive OpenAPI 3.1 reference for /public/v1/*, sx_pub_test_* sandbox credentials, MCP Streamable HTTP parity, and HMAC-SHA256 partner webhook verification.',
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
  const webhookSnippet = getPartnerWebhookVerifierSnippet();
  const webhookEvents = getSupportedPartnerWebhookEvents();
  const reservationPolicy = getComplianceReservationPolicySummary();

  const filteredEndpoints =
    selectedTag === 'all'
      ? catalog.endpoints
      : catalog.endpoints.filter((ep) => ep.tag === selectedTag);

  const activeEndpoint =
    filteredEndpoints.find((ep) => ep.operationId === selectedOperationId) ??
    filteredEndpoints[0] ??
    catalog.endpoints[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Portal Hero */}
      <section
        aria-labelledby="dev-portal-heading"
        style={{
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: '16px',
          padding: '28px',
          border: '1px solid #1E293B',
        }}
      >
        <div
          style={{
            display: 'inline-block',
            padding: '4px 10px',
            borderRadius: '999px',
            backgroundColor: '#1E3A8A',
            color: '#DBEAFE',
            fontSize: '12px',
            fontWeight: 700,
            marginBottom: '10px',
          }}
        >
          OpenAPI {catalog.openApiVersion} · Spec v{catalog.specVersion} ·{' '}
          {catalog.basePath}
        </div>
        <h1
          id="dev-portal-heading"
          style={{ margin: 0, fontSize: '28px', fontWeight: 800 }}
        >
          {catalog.title}
        </h1>
        <p
          style={{
            margin: '10px 0 0',
            fontSize: '15px',
            color: '#CBD5E1',
            maxWidth: '780px',
          }}
        >
          Build hyperlocal Kerala &amp; South India price trackers, connect AI
          assistants over Streamable HTTP MCP, and integrate Movers, 140-point
          Vehicle Inspection, and Property Legal Check services with strict
          zero-PII redaction parity.
        </p>
      </section>

      {/* Public API Tiers Table */}
      <section
        aria-labelledby="api-tiers-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="api-tiers-heading"
          style={{ margin: '0 0 14px', fontSize: '20px', fontWeight: 800 }}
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
            }}
          >
            <thead>
              <tr style={{ borderBottom: '2px solid #CBD5E1' }}>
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
                  style={{ borderBottom: '1px solid #E2E8F0' }}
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
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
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
            style={{ margin: 0, fontSize: '20px', fontWeight: 800 }}
          >
            Interactive OpenAPI Endpoint Explorer (<code>openapi_public.json</code>)
          </h2>

          <nav aria-label="Filter Endpoints by OpenAPI Tag">
            <ul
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
                      selectedTag === 'all' ? '#1E3A8A' : '#F1F5F9',
                    color: selectedTag === 'all' ? '#FFFFFF' : '#0F172A',
                    border: '1px solid #CBD5E1',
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
                        selectedTag === tag ? '#1E3A8A' : '#F1F5F9',
                      color: selectedTag === tag ? '#FFFFFF' : '#0F172A',
                      border: '1px solid #CBD5E1',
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
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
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
                      backgroundColor: isSelected ? '#EFF6FF' : '#F8FAFC',
                      border: `1px solid ${isSelected ? '#1D4ED8' : '#CBD5E1'}`,
                      color: '#0F172A',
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
                            ep.method === 'POST' ? '#065F46' : '#1E3A8A',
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
                        color: '#334155',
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
                backgroundColor: '#0F172A',
                color: '#F8FAFC',
                borderRadius: '12px',
                padding: '18px',
              }}
            >
              <div style={{ fontSize: '12px', color: '#93C5FD', fontWeight: 700 }}>
                operationId: {activeEndpoint.operationId} · Scope:{' '}
                {activeEndpoint.requiredScope}
              </div>
              <h3 style={{ margin: '6px 0 8px', fontSize: '17px' }}>
                {activeEndpoint.method} {activeEndpoint.path}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#CBD5E1' }}>
                Auth Header: <code>{activeEndpoint.authHeader}</code>
              </p>
              <pre
                style={{
                  margin: 0,
                  padding: '14px',
                  borderRadius: '8px',
                  backgroundColor: '#020617',
                  color: '#E2E8F0',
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
          gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))',
          gap: '20px',
        }}
      >
        <section
          aria-labelledby="sandbox-walkthrough-heading"
          style={{
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2
            id="sandbox-walkthrough-heading"
            style={{ margin: '0 0 14px', fontSize: '19px', fontWeight: 800 }}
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
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: '14px' }}>
                  Step {step.stepNumber}: {step.title}
                </div>
                <p
                  style={{
                    margin: '4px 0 10px',
                    fontSize: '13px',
                    color: '#334155',
                  }}
                >
                  {step.summary}
                </p>
                <pre
                  style={{
                    margin: 0,
                    padding: '10px',
                    borderRadius: '8px',
                    backgroundColor: '#0F172A',
                    color: '#F8FAFC',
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
            backgroundColor: '#FFFFFF',
            border: '1px solid #CBD5E1',
            borderRadius: '16px',
            padding: '24px',
          }}
        >
          <h2
            id="mcp-quickstart-heading"
            style={{ margin: '0 0 10px', fontSize: '19px', fontWeight: 800 }}
          >
            MCP Connection Quickstart &amp; Zero-PII Parity
          </h2>
          <p style={{ margin: '0 0 10px', fontSize: '13px', color: '#334155' }}>
            Streamable HTTP Endpoint: <code>{mcp.streamableHttpEndpoint}</code>{' '}
            (Local: <code>{mcp.localDevEndpoint}</code>)
          </p>
          <p style={{ margin: '0 0 12px', fontSize: '13px', color: '#1E293B' }}>
            {mcp.redactionGuarantee}
          </p>
          <pre
            style={{
              margin: 0,
              padding: '14px',
              borderRadius: '10px',
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              fontSize: '12px',
              overflowX: 'auto',
            }}
          >
            <code>{mcp.claudeDesktopJson}</code>
          </pre>
          <div style={{ marginTop: '12px', fontSize: '12px', color: '#334155' }}>
            <strong>Stripped Fields ({PUBLIC_API_KEY_HEADER} &amp; MCP):</strong>{' '}
            <code>{catalog.redactedFields.join(', ')}</code>
          </div>
        </section>
      </div>

      {/* Partner Webhook HMAC-SHA256 Verifier & Compliance-Gated Reservations */}
      <section
        aria-labelledby="partner-webhook-heading"
        style={{
          backgroundColor: '#FFFFFF',
          border: '1px solid #CBD5E1',
          borderRadius: '16px',
          padding: '24px',
        }}
      >
        <h2
          id="partner-webhook-heading"
          style={{ margin: '0 0 8px', fontSize: '20px', fontWeight: 800 }}
        >
          HMAC-SHA256 Partner Webhook Verification (
          <code>{PARTNER_WEBHOOK_SIGNATURE_HEADER}</code>)
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: '14px', color: '#334155' }}>
          Movers, Vehicle Inspection, and Property Legal Check webhooks sign the
          raw UTF-8 request body with HMAC-SHA256. Supported events:{' '}
          <code>{webhookEvents.join(', ')}</code>.
        </p>
        <pre
          style={{
            margin: 0,
            padding: '16px',
            borderRadius: '10px',
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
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
            backgroundColor: '#FFFBEB',
            border: '1px solid #F59E0B',
            color: '#78350F',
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

