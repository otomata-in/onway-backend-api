import {
  canEditPlatformGovernance,
  evaluateAdminAccess,
  type AdminActorIdentity,
} from '../../lib/authGuard';
import {
  KOCHI_ERNAKULAM_DEFAULT_POLYGON,
  computePolygonCentroid,
  validateServiceBoundaryPolygon,
} from './geographyModel';

const DEMO_ADMIN_ACTOR: AdminActorIdentity = {
  userId: '11111111-1111-4111-8111-111111111111',
  displayName: 'Kerala T&S Lead',
  role: 'ADMIN',
};

const PHASE3_LOCALITIES = [
  {
    id: 'a1111111-1111-4111-8111-111111111111',
    nameEn: 'Kakkanad',
    nameMl: 'കാക്കനാട്',
    district: 'Ernakulam',
    aliases: ['Kakkanad', 'Infopark Kochi', 'SmartCity'],
    enabledForSelling: true,
    defaultRadiusKm: 10,
  },
  {
    id: 'a2222222-2222-4222-8222-222222222222',
    nameEn: 'Edappally',
    nameMl: 'ഇടപ്പള്ളി',
    district: 'Ernakulam',
    aliases: ['Edapally', 'Lulu Mall Kochi'],
    enabledForSelling: true,
    defaultRadiusKm: 8,
  },
  {
    id: 'a3333333-3333-4333-8333-333333333333',
    nameEn: 'Kazhakkoottam',
    nameMl: 'കഴക്കൂട്ടം',
    district: 'Thiruvananthapuram',
    aliases: ['Kazhakuttam', 'Technopark'],
    enabledForSelling: true,
    defaultRadiusKm: 8,
  },
] as const;

export interface GeographyEditorViewProps {
  readonly actor?: AdminActorIdentity | null;
}

export function GeographyEditorView({
  actor = DEMO_ADMIN_ACTOR,
}: GeographyEditorViewProps) {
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
  const validation = validateServiceBoundaryPolygon(
    KOCHI_ERNAKULAM_DEFAULT_POLYGON,
  );
  const centroid = computePolygonCentroid(KOCHI_ERNAKULAM_DEFAULT_POLYGON);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      <div>
        <h1 style={{ margin: 0, fontSize: '24px', fontWeight: 700 }}>
          Locality Gazetteer &amp; Service Boundary Polygon Editor
        </h1>
        <p style={{ margin: '6px 0 0', fontSize: '14px', color: '#94A3B8' }}>
          Activate Phase 3 service districts (Kochi / Ernakulam) via{' '}
          <code>PATCH /v1/admin/localities/:id</code> without a mobile app
          release.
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
          Read-Only Mode: Editing service boundaries requires strict{' '}
          <code>ADMIN</code> role elevation.
        </div>
      ) : null}

      <section
        aria-labelledby="polygon-inspector-heading"
        style={{
          padding: '20px',
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
        }}
      >
        <h2
          id="polygon-inspector-heading"
          style={{ margin: '0 0 12px', fontSize: '17px', fontWeight: 700 }}
        >
          Kochi / Ernakulam Active Service Polygon (SRID 4326)
        </h2>
        <div style={{ fontSize: '13px', color: '#CBD5E1', marginBottom: '12px' }}>
          Ring Status:{' '}
          <strong style={{ color: validation.valid ? '#34D399' : '#F87171' }}>
            {validation.valid ? 'VALID CLOSED RING' : 'INVALID'}
          </strong>{' '}
          · Vertices: {validation.vertexCount} · Centroid: {centroid.lat},{' '}
          {centroid.lng}
        </div>
        <pre
          style={{
            margin: 0,
            padding: '14px',
            borderRadius: '8px',
            backgroundColor: '#0F172A',
            color: '#38BDF8',
            fontSize: '12px',
            overflowX: 'auto',
          }}
        >
          {JSON.stringify(KOCHI_ERNAKULAM_DEFAULT_POLYGON, null, 2)}
        </pre>
      </section>

      <section
        aria-label="Service Localities Table"
        style={{
          borderRadius: '12px',
          backgroundColor: '#1E293B',
          border: '1px solid #334155',
          overflow: 'hidden',
        }}
      >
        <table
          style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}
        >
          <thead>
            <tr
              style={{
                backgroundColor: '#0F172A',
                textAlign: 'left',
                color: '#94A3B8',
              }}
            >
              <th style={{ padding: '12px 16px' }}>Locality (EN / ML)</th>
              <th style={{ padding: '12px 16px' }}>District</th>
              <th style={{ padding: '12px 16px' }}>Manglish Aliases</th>
              <th style={{ padding: '12px 16px' }}>Default Radius</th>
              <th style={{ padding: '12px 16px' }}>Selling Enabled</th>
            </tr>
          </thead>
          <tbody>
            {PHASE3_LOCALITIES.map((loc) => (
              <tr key={loc.id} style={{ borderTop: '1px solid #334155' }}>
                <td style={{ padding: '12px 16px', fontWeight: 600 }}>
                  {loc.nameEn} / {loc.nameMl}
                </td>
                <td style={{ padding: '12px 16px' }}>{loc.district}</td>
                <td style={{ padding: '12px 16px', color: '#94A3B8' }}>
                  {loc.aliases.join(', ')}
                </td>
                <td style={{ padding: '12px 16px' }}>{loc.defaultRadiusKm} km</td>
                <td style={{ padding: '12px 16px' }}>
                  <span
                    style={{
                      padding: '3px 8px',
                      borderRadius: '999px',
                      backgroundColor: loc.enabledForSelling
                        ? '#065F46'
                        : '#334155',
                      color: '#A7F3D0',
                      fontSize: '11px',
                      fontWeight: 700,
                    }}
                  >
                    {loc.enabledForSelling ? 'ACTIVE' : 'DISABLED'}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default function GeographyPage() {
  return <GeographyEditorView />;
}
