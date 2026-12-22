import { evaluateAdminAccess, type AdminActorIdentity } from '../../lib/authGuard';

export interface AdminLoginViewProps {
  readonly currentActor?: AdminActorIdentity | null;
}

export function AdminLoginView({ currentActor = null }: AdminLoginViewProps) {
  const decision = currentActor ? evaluateAdminAccess(currentActor) : null;

  return (
    <section
      aria-labelledby="admin-login-heading"
      style={{
        maxWidth: '520px',
        margin: '32px auto',
        padding: '28px',
        borderRadius: '14px',
        backgroundColor: '#1E293B',
        border: '1px solid #334155',
      }}
    >
      <h1
        id="admin-login-heading"
        style={{ margin: '0 0 8px', fontSize: '22px', fontWeight: 700 }}
      >
        Moderator &amp; Admin Sign-In
      </h1>
      <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#94A3B8' }}>
        Authenticate via Phone OTP or Google Workspace SSO. Standard{' '}
        <code>USER</code> tokens are rejected with <code>403 FORBIDDEN</code>.
      </p>

      {decision && !decision.allowed ? (
        <div
          role="alert"
          style={{
            padding: '12px 14px',
            borderRadius: '8px',
            backgroundColor: '#450A0A',
            border: '1px solid #DC2626',
            color: '#FECACA',
            fontSize: '13px',
            marginBottom: '16px',
          }}
        >
          <strong>
            {decision.statusCode} {decision.code}:
          </strong>{' '}
          {decision.reason}
        </div>
      ) : null}

      <form
        action="/api/session"
        method="post"
        style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            Verified Operator Phone (E.164)
          </span>
          <input
            type="tel"
            name="phone"
            placeholder="+919876543210"
            required
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #475569',
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              fontSize: '14px',
            }}
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '13px', fontWeight: 600 }}>
            6-Digit OTP Code
          </span>
          <input
            type="text"
            name="otpCode"
            inputMode="numeric"
            pattern="[0-9]{6}"
            placeholder="000000"
            required
            style={{
              padding: '10px 12px',
              borderRadius: '8px',
              border: '1px solid #475569',
              backgroundColor: '#0F172A',
              color: '#F8FAFC',
              fontSize: '14px',
            }}
          />
        </label>

        <button
          type="submit"
          style={{
            marginTop: '6px',
            padding: '11px 16px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: '#0284C7',
            color: '#FFFFFF',
            fontWeight: 700,
            fontSize: '14px',
            cursor: 'pointer',
          }}
        >
          Verify Operator Role (MODERATOR / ADMIN)
        </button>
      </form>
    </section>
  );
}

export default function AdminLoginPage() {
  return <AdminLoginView />;
}
