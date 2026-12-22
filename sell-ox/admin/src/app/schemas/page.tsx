import { PHASE3_CATEGORY_SCHEMA_LIST } from '@sellox/contracts';
import {
  canEditPlatformGovernance,
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';
import { getPhase3SchemasGroupedByMode } from './schemaEditorModel';

const DEMO_ADMIN_ACTOR: AdminActorIdentity = {
  userId: '11111111-1111-4111-8111-111111111111',
  displayName: 'Kerala T&S Lead',
  role: 'ADMIN',
};

export interface CategorySchemasEditorViewProps {
  readonly actor?: AdminActorIdentity | null;
}

export function CategorySchemasEditorView({
  actor = DEMO_ADMIN_ACTOR,
}: CategorySchemasEditorViewProps) {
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

  const canMutate = canEditPlatformGovernance(actor);
  const groups = getPhase3SchemasGroupedByMode();
  const sampleSchema = PHASE3_CATEGORY_SCHEMA_LIST[0];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
          Live Category Schema &amp; Phase 3 Mode Rollout Editor
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
          Zod meta-validated <code>CategorySchemaDtoSchema</code> editor ·
          Auto-increments <code>schemaVersion</code> and invalidates{' '}
          <code>cfg:cat:*</code> across Mobile &amp; MCP
        </p>
      </div>

      {!canMutate ? (
        <div
          role="status"
          style={{
            padding: '12px 16px',
            borderRadius: '8px',
            backgroundColor: '#312E81',
            border: '1px solid #6366F1',
            color: '#E0E7FF',
            fontSize: '13px',
            fontWeight: 600,
          }}
        >
          Read-Only Mode: Publishing schema version bumps requires strict{' '}
          <code>ADMIN</code> role elevation.
        </div>
      ) : null}

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: '16px',
        }}
      >
        {groups.map((group) => (
          <section
            key={group.modeKey}
            aria-label={`${group.modeNameEn} Mode Schemas`}
            style={{
              padding: '18px',
              borderRadius: '12px',
              backgroundColor: '#1E293B',
              border: '1px solid #334155',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: '10px',
              }}
            >
              <div>
                <div style={{ fontWeight: 700, fontSize: '15px' }}>
                  {group.modeNameEn}
                </div>
                <div style={{ fontSize: '12px', color: '#94A3B8' }}>
                  {group.modeNameMl} · <code>{group.modeKey}</code>
                </div>
              </div>
              <span
                style={{
                  padding: '2px 8px',
                  borderRadius: '999px',
                  backgroundColor: '#065F46',
                  color: '#A7F3D0',
                  fontSize: '11px',
                  fontWeight: 700,
                }}
              >
                {group.schemas.length} schemas
              </span>
            </div>

            <ul
              style={{
                margin: 0,
                paddingLeft: '18px',
                fontSize: '12px',
                color: '#CBD5E1',
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              {group.schemas.map((s) => (
                <li key={s.categoryKey}>
                  <code>{s.categoryKey}</code> (v{s.schemaVersion} ·{' '}
                  {s.fields.length} fields)
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      {sampleSchema ? (
        <section
          aria-labelledby="live-json-preview-heading"
          style={{
            padding: '20px',
            borderRadius: '12px',
            backgroundColor: '#1E293B',
            border: '1px solid #334155',
          }}
        >
          <h2
            id="live-json-preview-heading"
            style={{ margin: '0 0 10px', fontSize: '16px', fontWeight: 700 }}
          >
            Active Schema Inspector: <code>{sampleSchema.categoryKey}</code> (v
            {sampleSchema.schemaVersion} &rarr; v
            {sampleSchema.schemaVersion + 1} on Publish)
          </h2>
          <pre
            style={{
              margin: 0,
              padding: '14px',
              borderRadius: '8px',
              backgroundColor: '#0F172A',
              color: '#A5F3FC',
              fontSize: '12px',
              maxHeight: '300px',
              overflow: 'auto',
            }}
          >
            {JSON.stringify(sampleSchema, null, 2)}
          </pre>
        </section>
      ) : null}
    </div>
  );
}

export default function CategorySchemasPage() {
  return <CategorySchemasEditorView />;
}
