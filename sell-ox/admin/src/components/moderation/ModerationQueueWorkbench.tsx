import type { ModerationQueueItemDto } from '@sellox/contracts';
import {
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';
import { DuplicatePhotoClusterViewer } from './DuplicatePhotoClusterViewer';
import {
  MODERATION_REASON_TEMPLATES,
  prioritizeModerationQueue,
  type DuplicatePhotoDiffMatch,
} from './moderationWorkbenchModel';

export interface ModerationQueueWorkbenchProps {
  readonly actor: AdminActorIdentity | null;
  readonly items: readonly ModerationQueueItemDto[];
  readonly selectedListingPhashHex: string;
  readonly duplicateMatches: readonly DuplicatePhotoDiffMatch[];
}

export function ModerationQueueWorkbench({
  actor,
  items,
  selectedListingPhashHex,
  duplicateMatches,
}: ModerationQueueWorkbenchProps) {
  const access = evaluateAdminAccess(actor);
  if (!access.allowed) {
    return (
      <div
        role="alert"
        style={{
          padding: '24px',
          borderRadius: '12px',
          backgroundColor: '#450A0A',
          border: '1px solid #DC2626',
          color: '#FECACA',
        }}
      >
        <strong>
          {access.statusCode} {access.code}:
        </strong>{' '}
        {access.reason}
      </div>
    );
  }

  const ranked = prioritizeModerationQueue(items);
  const activeCase = ranked[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
          Priority Moderation Queue &amp; Case Inspector
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
          Ranked deterministically by <code>Q10a</code>:{' '}
          <code>riskScore*2 + openReports*25 + LEAST(ageHours*3, 120)</code>
        </p>
      </div>

      {ranked.length === 0 ? (
        <div
          style={{
            padding: '24px',
            borderRadius: '12px',
            backgroundColor: '#064E3B',
            border: '1px solid #10B981',
            color: '#D1FAE5',
            fontWeight: 600,
          }}
        >
          Inbox Zero — All reports &amp; risk flags reviewed!
        </div>
      ) : (
        <>
          <section
            aria-label="Prioritized Moderation Queue Table"
            style={{
              borderRadius: '12px',
              backgroundColor: '#1E293B',
              border: '1px solid #334155',
              overflow: 'hidden',
            }}
          >
            <table
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                fontSize: '13px',
              }}
            >
              <thead>
                <tr
                  style={{
                    backgroundColor: '#0F172A',
                    textAlign: 'left',
                    color: '#94A3B8',
                  }}
                >
                  <th style={{ padding: '12px 16px' }}>Priority (Q10a)</th>
                  <th style={{ padding: '12px 16px' }}>Listing</th>
                  <th style={{ padding: '12px 16px' }}>Mode / Locality</th>
                  <th style={{ padding: '12px 16px' }}>Risk Signals</th>
                  <th style={{ padding: '12px 16px' }}>Open Reports</th>
                  <th style={{ padding: '12px 16px' }}>Seller Trust</th>
                </tr>
              </thead>
              <tbody>
                {ranked.map((item) => (
                  <tr
                    key={item.listing.id}
                    style={{ borderTop: '1px solid #334155' }}
                  >
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                      <span
                        style={{
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor:
                            item.riskLevel === 'HIGH' ? '#7F1D1D' : '#1E3A8A',
                          color: '#F8FAFC',
                        }}
                      >
                        {item.priorityScore.toFixed(0)} pts ({item.riskLevel})
                      </span>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div style={{ fontWeight: 600 }}>
                        {item.listing.publicCode} · {item.listing.title}
                      </div>
                      <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                        ₹{item.listing.priceInr.toLocaleString('en-IN')} ·{' '}
                        {item.listing.status}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div>{item.listing.modeKey}</div>
                      <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                        {item.listing.localityName}, {item.listing.district}
                      </div>
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      {item.riskSignals.map((sig) => (
                        <span
                          key={sig.id}
                          style={{
                            display: 'inline-block',
                            marginRight: '6px',
                            padding: '2px 6px',
                            borderRadius: '4px',
                            backgroundColor: '#334155',
                            fontSize: '11px',
                            fontWeight: 600,
                          }}
                        >
                          {sig.signalType} ({sig.score})
                        </span>
                      ))}
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 700 }}>
                      {item.openReportCount}
                    </td>
                    <td style={{ padding: '12px 16px' }}>
                      <div>{item.seller.displayName}</div>
                      <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                        Trust {item.seller.trustScore}/100 · Strikes (60d):{' '}
                        {item.seller.strikeCount60d}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {activeCase ? (
            <>
              <DuplicatePhotoClusterViewer
                sourcePublicCode={activeCase.listing.publicCode}
                sourceTitle={activeCase.listing.title}
                sourceSellerName={activeCase.seller.displayName}
                sourcePhashHex={selectedListingPhashHex}
                matches={duplicateMatches}
              />

              <section
                aria-labelledby="one-click-moderate-heading"
                style={{
                  padding: '20px',
                  borderRadius: '12px',
                  backgroundColor: '#1E293B',
                  border: '1px solid #334155',
                }}
              >
                <h3
                  id="one-click-moderate-heading"
                  style={{ margin: '0 0 12px', fontSize: '16px', fontWeight: 700 }}
                >
                  Reason-Coded Listing Decision &amp; Tier 1–4 User Enforcement
                </h3>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                    gap: '12px',
                  }}
                >
                  {MODERATION_REASON_TEMPLATES.map((tpl) => (
                    <div
                      key={tpl.code}
                      style={{
                        padding: '12px',
                        borderRadius: '8px',
                        backgroundColor: '#0F172A',
                        border: '1px solid #334155',
                        fontSize: '12px',
                      }}
                    >
                      <div style={{ fontWeight: 700, color: '#38BDF8' }}>
                        {tpl.defaultAction} · <code>{tpl.code}</code>
                      </div>
                      <div style={{ marginTop: '4px', color: '#CBD5E1' }}>
                        {tpl.label}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </>
          ) : null}
        </>
      )}
    </div>
  );
}
