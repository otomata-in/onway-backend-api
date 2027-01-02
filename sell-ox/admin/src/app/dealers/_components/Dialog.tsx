'use client';

import { useId, useLayoutEffect, useRef, type ReactNode } from 'react';

/** Opens when it is rendered. Render it only while it should be open. */
export function Dialog({
  title,
  subtitle,
  busy = false,
  onClose,
  children,
}: {
  readonly title: string;
  readonly subtitle?: ReactNode;
  readonly busy?: boolean;
  readonly onClose: () => void;
  readonly children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dl-dialog"
      aria-labelledby={titleId}
      onCancel={(event) => {
        if (busy && event.target === ref.current) {
          event.preventDefault();
        }
      }}
      onClose={() => {
        // React's development double mount closes and reopens it; that is not the person closing it.
        if (!ref.current?.open) {
          onClose();
        }
      }}
    >
      <header className="dl-dialog-head">
        <div>
          <h2 id={titleId}>{title}</h2>
          {subtitle ? <div className="dl-dialog-sub">{subtitle}</div> : null}
        </div>
        <button
          type="button"
          className="dl-icon-button"
          aria-label="Close"
          disabled={busy}
          onClick={onClose}
        >
          ×
        </button>
      </header>
      {children}
    </dialog>
  );
}
