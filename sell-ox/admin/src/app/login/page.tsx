import { evaluateAdminAccess, type AdminActorIdentity } from '../../lib/authGuard';
import { LoginForm } from './LoginForm';

export interface AdminLoginViewProps {
  readonly currentActor?: AdminActorIdentity | null;
  /** Where to go after signing in. */
  readonly next?: string | null;
}

export function AdminLoginView({
  currentActor = null,
  next = null,
}: AdminLoginViewProps) {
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
        Staff sign-in
      </h1>
      <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#94A3B8' }}>
        For moderators and admins. We text a code to your registered number.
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

      <LoginForm next={next} />
    </section>
  );
}

export default async function AdminLoginPage({
  searchParams,
}: {
  readonly searchParams: Promise<{ readonly next?: string | string[] }>;
}) {
  const { next } = await searchParams;
  return <AdminLoginView next={typeof next === 'string' ? next : null} />;
}
