import {
  PHASH_DUPLICATE_MAX_HAMMING_BITS,
  type DuplicatePhotoDiffMatch,
} from './moderationWorkbenchModel';

export interface DuplicatePhotoClusterViewerProps {
  readonly sourcePublicCode: string;
  readonly sourceTitle: string;
  readonly sourceSellerName: string;
  readonly sourcePhashHex: string;
  readonly matches: readonly DuplicatePhotoDiffMatch[];
}

export function DuplicatePhotoClusterViewer({
  sourcePublicCode,
  sourceTitle,
  sourceSellerName,
  sourcePhashHex,
  matches,
}: DuplicatePhotoClusterViewerProps) {
  return (
    <section
      aria-labelledby="phash-cluster-heading"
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
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: '14px',
          gap: '10px',
        }}
      >
        <div>
          <h3
            id="phash-cluster-heading"
            style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}
          >
            pHash Duplicate-Photo Cluster Workbench (Q10b · Hamming &le;{' '}
            {PHASH_DUPLICATE_MAX_HAMMING_BITS} bits)
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: '12px', color: '#94A3B8' }}>
            Source: <strong>{sourcePublicCode}</strong> ({sourceTitle}) · Seller:{' '}
            {sourceSellerName} · 64-bit pHash: <code>{sourcePhashHex}</code>
          </p>
        </div>

        <span
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            fontSize: '12px',
            fontWeight: 700,
            backgroundColor: matches.length > 0 ? '#7F1D1D' : '#064E3B',
            color: matches.length > 0 ? '#FECACA' : '#A7F3D0',
          }}
        >
          {matches.length} Cross-Seller Match{matches.length === 1 ? '' : 'es'}
        </span>
      </div>

      {matches.length === 0 ? (
        <div
          style={{
            padding: '14px',
            borderRadius: '8px',
            backgroundColor: '#0F172A',
            color: '#94A3B8',
            fontSize: '13px',
          }}
        >
          No cross-seller 64-bit perceptual hash matches within{' '}
          {PHASH_DUPLICATE_MAX_HAMMING_BITS} bits.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {matches.map((match) => (
            <div
              key={match.matchedListingId}
              data-testid={`phash-match-${match.matchedPublicCode}`}
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr auto 1fr',
                gap: '14px',
                alignItems: 'center',
                padding: '14px',
                borderRadius: '10px',
                backgroundColor: '#0F172A',
                border: '1px solid #475569',
              }}
            >
              <div>
                <div
                  style={{ fontSize: '11px', color: '#94A3B8', fontWeight: 600 }}
                >
                  FLAGGED LISTING
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '4px' }}>
                  {sourcePublicCode} · {sourceTitle}
                </div>
                <div style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '4px' }}>
                  Seller: {sourceSellerName} · pHash:{' '}
                  <code>{match.sourcePhashHex}</code>
                </div>
              </div>

              <div
                style={{
                  textAlign: 'center',
                  padding: '8px 12px',
                  borderRadius: '8px',
                  backgroundColor: '#450A0A',
                  border: '1px solid #EF4444',
                }}
              >
                <div
                  style={{ fontSize: '15px', fontWeight: 800, color: '#FCA5A5' }}
                >
                  {match.hammingDistanceBits} / 64 bits
                </div>
                <div style={{ fontSize: '11px', color: '#FECACA' }}>
                  {match.similarityPct}% visual match
                </div>
              </div>

              <div>
                <div
                  style={{ fontSize: '11px', color: '#38BDF8', fontWeight: 600 }}
                >
                  ORIGINAL / CROSS-SELLER MATCH ({match.matchedStatus})
                </div>
                <div style={{ fontSize: '14px', fontWeight: 700, marginTop: '4px' }}>
                  {match.matchedPublicCode} · {match.matchedTitle}
                </div>
                <div style={{ fontSize: '12px', color: '#CBD5E1', marginTop: '4px' }}>
                  Seller: {match.matchedSellerDisplayName} · pHash:{' '}
                  <code>{match.matchedPhashHex}</code>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
