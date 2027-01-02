'use client';

import type { DealerPortalMeDto, DealerTeamMemberDto } from '@sellox/contracts';
import { useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { describeError } from '../_lib/errors';
import { memberOptions } from '../_lib/members';
import { ErrorNote } from './Feedback';

/** The API takes this many dealers in one request. */
const ASSIGN_BATCH = 200;
const NOBODY = 'none';

export function AssignBar({
  api,
  selected,
  team,
  me,
  onDone,
  onClear,
}: {
  readonly api: DealersApi;
  readonly selected: ReadonlySet<string>;
  readonly team: readonly DealerTeamMemberDto[];
  readonly me: DealerPortalMeDto | null;
  readonly onDone: (updated: number) => void;
  readonly onClear: () => void;
}) {
  const [assignee, setAssignee] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const assign = async () => {
    setBusy(true);
    setError(null);
    try {
      const ids = [...selected];
      let updated = 0;
      for (let start = 0; start < ids.length; start += ASSIGN_BATCH) {
        const result = await api.assign({
          dealerIds: ids.slice(start, start + ASSIGN_BATCH),
          assigneeId: assignee === NOBODY ? null : assignee,
        });
        updated += result.updated;
      }
      onDone(updated);
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <div className="dl-assign-bar" role="region" aria-label="Selected dealers">
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <strong>{selected.size} selected</strong>
      <select
        aria-label="Assign to"
        value={assignee}
        disabled={busy}
        onChange={(event) => setAssignee(event.target.value)}
      >
        <option value="">Assign to...</option>
        {memberOptions(team, me).map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        <option value={NOBODY}>Nobody</option>
      </select>
      <button
        type="button"
        className="dl-button dl-primary"
        disabled={busy || !assignee}
        onClick={() => void assign()}
      >
        {busy ? 'Saving...' : 'Assign'}
      </button>
      <button type="button" className="dl-button dl-quiet" disabled={busy} onClick={onClear}>
        Cancel
      </button>
    </div>
  );
}
