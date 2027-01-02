'use client';

import { useState } from 'react';
import { describeError } from '../_lib/errors';
import { Dialog } from './Dialog';
import { ErrorNote } from './Feedback';

export function ConfirmDialog({
  title,
  text,
  action,
  danger = true,
  onConfirm,
  onClose,
}: {
  readonly title: string;
  readonly text: string;
  readonly action: string;
  readonly danger?: boolean;
  /** The dialog closes when this succeeds and shows the error when it fails. */
  readonly onConfirm: () => Promise<void>;
  readonly onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <Dialog title={title} busy={busy} onClose={onClose}>
      <div className="dl-dialog-body">
        <p className="dl-break">{text}</p>
      </div>
      <footer className="dl-dialog-foot">
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="dl-button-row">
          <button
            type="button"
            className={danger ? 'dl-button dl-danger' : 'dl-button dl-primary'}
            disabled={busy}
            onClick={() => void confirm()}
          >
            {busy ? 'Please wait...' : action}
          </button>
          <button type="button" className="dl-button" disabled={busy} onClick={onClose}>
            Cancel
          </button>
        </div>
      </footer>
    </Dialog>
  );
}
