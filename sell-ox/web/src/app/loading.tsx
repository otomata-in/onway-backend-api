import { SxLoadingMark } from '../components/SxLoadingMark';

export default function Loading() {
  return (
    <div
      style={{
        minHeight: '55vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 16px',
      }}
    >
      <SxLoadingMark size={72} label="Loading Sell-Ox…" />
    </div>
  );
}
