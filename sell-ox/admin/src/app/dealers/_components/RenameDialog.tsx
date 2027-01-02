'use client';

import type { DealerTeamMemberDto } from '@sellox/contracts';
import { useState, type FormEvent } from 'react';
import { describeError } from '../_lib/errors';
import { Dialog } from './Dialog';
import { ErrorNote } from './Feedback';

export function RenameDialog({
  member,
  onRename,
  onClose,
}: {
  readonly member: DealerTeamMemberDto;
  readonly onRename: (name: string) => Promise<void>;
  readonly onClose: () => void;
}) {
  const [name, setName] = useState(member.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError('Enter the name.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onRename(name.trim());
      onClose();
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <Dialog title="Rename" busy={busy} onClose={onClose}>
      <form className="dl-dialog-form" noValidate onSubmit={(event) => void submit(event)}>
        <div className="dl-dialog-body">
          <label className="dl-field">
            <span>Name</span>
            <input maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
          </label>
        </div>
        <footer className="dl-dialog-foot">
          {error ? <ErrorNote>{error}</ErrorNote> : null}
          <button type="submit" className="dl-button dl-primary dl-wide" disabled={busy}>
            {busy ? 'Saving...' : 'Save'}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
