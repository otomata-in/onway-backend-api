import { ImageResponse } from 'next/og';

export const alt = 'Sell-Ox — Kerala & South India hyperlocal marketplace';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          padding: '80px',
          background: '#4F46E5',
          color: '#FFFFFF',
        }}
      >
        <div style={{ fontSize: 120, fontWeight: 700 }}>Sell-Ox</div>
        <div style={{ fontSize: 44, marginTop: 16 }}>Buy and sell near you, on the map</div>
        <div style={{ fontSize: 32, marginTop: 40, opacity: 0.85 }}>Kerala and South India</div>
      </div>
    ),
    size,
  );
}
