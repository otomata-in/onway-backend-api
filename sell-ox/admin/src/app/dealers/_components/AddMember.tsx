'use client';

import type { CreateDealerTeamMemberBody } from '@sellox/contracts';
import { useState, type FormEvent } from 'react';
import { normalizeOperatorPhone } from '../../../lib/operatorSession';
import { describeError } from '../_lib/errors';
import { ErrorNote } from './Feedback';

export function AddMember({
  onAdd,
}: {
  readonly onAdd: (body: CreateDealerTeamMemberBody) => Promise<void>;
}) {
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const phone = normalizeOperatorPhone(mobile);
    if (name.trim().length < 2) {
      setError('Enter the name.');
      return;
    }
    if (!phone) {
      setError('Enter a 10-digit mobile number.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await onAdd({ name: name.trim(), phone });
      setName('');
      setMobile('');
    } catch (reason) {
      setError(describeError(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form
      className="dl-card dl-stack"
      aria-label="Add a person"
      noValidate
      onSubmit={(event) => void submit(event)}
    >
      <div className="dl-form-grid dl-form-row">
        <label className="dl-field">
          <span>Name</span>
          <input maxLength={80} value={name} onChange={(event) => setName(event.target.value)} />
        </label>
        <label className="dl-field">
          <span>Mobile number</span>
          <input
            type="tel"
            maxLength={20}
            value={mobile}
            onChange={(event) => setMobile(event.target.value)}
          />
        </label>
        <button type="submit" className="dl-button dl-primary" disabled={busy}>
          {busy ? 'Adding...' : 'Add person'}
        </button>
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </form>
  );
}
