import type { ReactNode } from 'react';
import { describeError } from '../_lib/errors';

export function Loading({ label = 'Loading...' }: { readonly label?: string }) {
  return (
    <p role="status" className="dl-state">
      <span className="dl-spinner" aria-hidden="true" />
      {label}
    </p>
  );
}

export function LoadError({
  error,
  onRetry,
}: {
  readonly error: unknown;
  readonly onRetry: () => void;
}) {
  return (
    <div role="alert" className="dl-state dl-state-error">
      <p>{describeError(error)}</p>
      <button type="button" className="dl-button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}

export function ErrorNote({ children }: { readonly children: ReactNode }) {
  return (
    <p role="alert" className="dl-note dl-note-error">
      {children}
    </p>
  );
}

export function SuccessNote({ children }: { readonly children: ReactNode }) {
  return (
    <p role="status" className="dl-note dl-note-success">
      {children}
    </p>
  );
}
