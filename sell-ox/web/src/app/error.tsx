'use client';

export default function ErrorPage({ reset }: { readonly reset: () => void }) {
  return (
    <div role="alert" style={{ padding: '32px', textAlign: 'center' }}>
      <h1 style={{ fontSize: '20px' }}>Something went wrong</h1>
      <p>We could not load this page right now. Please try again.</p>
      <button type="button" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
