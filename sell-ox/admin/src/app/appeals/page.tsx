import type { ModerationAppealDto } from '@sellox/contracts';
import {
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';
import { evaluateAppealDecisionGate } from './appealsModel';

const DEMO_MODERATOR_ACTOR: AdminActorIdentity = {
  userId: '22222222-2222-4222-8222-222222222222',
  displayName: 'Moderator Anjali',
  role: 'MODERATOR',
};

const SAMPLE_APPEALS: readonly ModerationAppealDto[] = [
  {
    id: '81111111-1111-4111-8111-111111111111',
    moderationActionId: '82222222-2222-4222-8222-222222222222',
    originalModeratorId: '22222222-2222-4222-8222-222222222222',
    actionType: 'REMOVE',
    targetType: 'LISTING',
    targetId: '31111111-1111-4111-8111-111111111111',
    isTier4PermanentBan: false,
    appellantId: '41111111-1111-4111-8111-111111111111',
    reviewerId: null,
    status: 'SUBMITTED',
    reasonCode: null,
    reasonText:
      'Attached original GST purchase invoice proving I took these photos myself in Kochi.',
    evidenceMediaIds: ['91111111-1111-4111-8111-111111111111'],
    decisionNote: null,
    actionCreatedAt: '2026-12-21T10:00:00.000Z',
    decidedAt: null,
    version: 1,
    createdAt: '2026-12-22T09:00:00.000Z',
    updatedAt: '2026-12-22T09:00:00.000Z',
  },
  {
    id: '83333333-3333-4333-8333-333333333333',
    moderationActionId: '84444444-4444-4444-8444-444444444444',
    originalModeratorId: '29999999-9999-4999-8999-999999999999',
    actionType: 'SUSPEND_USER',
    targetType: 'USER',
    targetId: '45555555-5555-4555-8555-555555555555',
    isTier4PermanentBan: true,
    appellantId: '45555555-5555-4555-8555-555555555555',
    reviewerId: null,
    status: 'IN_REVIEW',
    reasonCode: null,
    reasonText:
      'Requesting review of permanent suspension after completing DigiLocker GOVT_ID KYC.',
    evidenceMediaIds: [],
    decisionNote: null,
    actionCreatedAt: '2026-12-20T14:00:00.000Z',
    decidedAt: null,
    version: 1,
    createdAt: '2026-12-22T11:00:00.000Z',
    updatedAt: '2026-12-22T11:30:00.000Z',
  },
];

export interface AppealsWorkbenchViewProps {
  readonly actor?: AdminActorIdentity | null;
  readonly appeals?: readonly ModerationAppealDto[];
}

export function AppealsWorkbenchView({
  actor = DEMO_MODERATOR_ACTOR,
  appeals = SAMPLE_APPEALS,
}: AppealsWorkbenchViewProps) {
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
          Moderation Appeals Workbench (Strict 4-Eyes Rule)
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
          7-day submission window · Self-adjudication blocked when{' '}
          <code>originalModeratorId === actorId</code> · Tier 4 overturns gated
          to <code>ADMIN</code>
        </p>
      </div>

      {appeals.map((appeal) => {
        const gate = evaluateAppealDecisionGate(appeal, actor);
        return (
          <article
            key={appeal.id}
            style={{
              padding: '20px',
              borderRadius: '12px',
              backgroundColor: '#1E293B',
              border: '1px solid #334155',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '12px',
              }}
            >
              <div>
                <span style={{ fontWeight: 700, fontSize: '15px' }}>
                  Appeal #{appeal.id.slice(0, 8)} · {appeal.actionType ?? 'ACTION'}{' '}
                  on {appeal.targetType ?? 'TARGET'}
                </span>
                {appeal.isTier4PermanentBan ? (
                  <span
                    style={{
                      marginLeft: '10px',
                      padding: '2px 8px',
                      borderRadius: '999px',
                      backgroundColor: '#7F1D1D',
                      color: '#FECACA',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  >
                    TIER 4 PERMANENT BAN
                  </span>
                ) : null}
              </div>

              <span
                style={{
                  padding: '3px 8px',
                  borderRadius: '6px',
                  backgroundColor: '#0F172A',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {appeal.status}
              </span>
            </div>

            <p style={{ margin: 0, fontSize: '13px', color: '#E2E8F0' }}>
              &ldquo;{appeal.reasonText}&rdquo;
            </p>

            {gate.blockMessage ? (
              <div
                role="status"
                style={{
                  padding: '10px 12px',
                  borderRadius: '8px',
                  backgroundColor: gate.isFourEyesBlocked ? '#451A03' : '#312E81',
                  border: `1px solid ${gate.isFourEyesBlocked ? '#F59E0B' : '#6366F1'}`,
                  color: '#FDE68A',
                  fontSize: '12px',
                  fontWeight: 600,
                }}
              >
                {gate.blockMessage}
              </div>
            ) : null}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                disabled={!gate.canUphold}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: '1px solid #475569',
                  backgroundColor: gate.canUphold ? '#334155' : '#0F172A',
                  color: gate.canUphold ? '#F8FAFC' : '#64748B',
                  fontWeight: 600,
                  fontSize: '12px',
                  cursor: gate.canUphold ? 'pointer' : 'not-allowed',
                }}
              >
                Uphold Original Action
              </button>

              <button
                type="button"
                disabled={!gate.canOverturn}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: gate.canOverturn ? '#059669' : '#0F172A',
                  color: gate.canOverturn ? '#FFFFFF' : '#64748B',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: gate.canOverturn ? 'pointer' : 'not-allowed',
                }}
              >
                Overturn &amp; Restore
              </button>
            </div>
          </article>
        );
      })}
    </div>
  );
}

export default function AppealsPage() {
  return <AppealsWorkbenchView />;
}
