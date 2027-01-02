'use client';

import type { DealerDetailDto } from '@sellox/contracts';
import { useState, type FormEvent } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { toWebUrl } from '../_lib/dealerForm';
import { describeError } from '../_lib/errors';
import { linkName } from '../_lib/linkName';
import { ErrorNote } from './Feedback';

export function AddLink({
  api,
  dealerId,
  isCatalog,
  onDealer,
}: {
  readonly api: DealersApi;
  readonly dealerId: string;
  readonly isCatalog: boolean;
  readonly onDealer: (dealer: DealerDetailDto) => void;
}) {
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const linkUrl = toWebUrl(link);
    if (!linkUrl) {
      setError('Paste the full link, for example https://drive.google.com/...');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      onDealer(await api.addLink(dealerId, { name: linkName(linkUrl), linkUrl, isCatalog }));
      setLink('');
    } catch (reason) {
      setError(describeError(reason));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="dl-stack-tight" noValidate onSubmit={(event) => void submit(event)}>
      <div className="dl-inline dl-inline-end">
        <label className="dl-field">
          <span>Add a link</span>
          <input
            type="url"
            placeholder="Google Sheet, Drive or website"
            maxLength={2000}
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
        </label>
        <button type="submit" className="dl-button" disabled={busy || !link.trim()}>
          {busy ? 'Saving...' : 'Add link'}
        </button>
      </div>
      {error ? <ErrorNote>{error}</ErrorNote> : null}
    </form>
  );
}
