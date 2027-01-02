'use client';

import type { DealerDetailDto, DealerDto } from '@sellox/contracts';
import { useState, type FormEvent } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { EMPTY_CONTACT, buildContactBody, shownCallback, type ContactDraft } from '../_lib/contactForm';
import {
  CATALOG_LABELS,
  CATALOG_STATUSES,
  CONTACT_KINDS,
  CONTACT_KIND_LABELS,
  STAGE_LABELS,
  resultStages,
} from '../_lib/labels';
import { formatPhone } from '../_lib/phone';
import { callbackQuickPicks } from '../_lib/time';
import { Dialog } from './Dialog';
import { RadioCards } from './RadioCards';
import { SaveFeedback } from './SaveFeedback';
import { StatusPill } from './Status';
import { useSaveDealer } from './useSaveDealer';

export function ContactDialog({
  api,
  dealer,
  onSaved,
  onReloaded,
  onClose,
}: {
  readonly api: DealersApi;
  readonly dealer: DealerDto;
  readonly onSaved: (dealer: DealerDetailDto) => void;
  readonly onReloaded: (dealer: DealerDetailDto) => void;
  readonly onClose: () => void;
}) {
  const [draft, setDraft] = useState<ContactDraft>(EMPTY_CONTACT);
  const saving = useSaveDealer({ api, dealer, onSaved, onReloaded });
  const callback = shownCallback(draft, dealer);
  const change = (patch: Partial<ContactDraft>) => setDraft((before) => ({ ...before, ...patch }));

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = buildContactBody(draft, dealer);
    if ('error' in result) {
      saving.fail(result.error);
    } else {
      void saving.save(() => api.logContact(dealer.id, result.body));
    }
  };

  return (
    <Dialog
      title={dealer.name}
      subtitle={
        <>
          {dealer.phone ? <span>{formatPhone(dealer.phone)}</span> : null}
          <StatusPill stage={dealer.stage} />
        </>
      }
      busy={saving.busy}
      onClose={onClose}
    >
      <form onSubmit={submit} className="dl-dialog-form" noValidate>
        <div className="dl-dialog-body">
          <RadioCards
            legend="What happened?"
            options={resultStages(dealer.stage).map((value) => ({
              value,
              label: STAGE_LABELS[value],
            }))}
            value={draft.stage}
            onChange={(stage) => change({ stage })}
          />
          {draft.stage === 'CALLBACK_WAITING' ? (
            <div className="dl-callback-box">
              <label className="dl-field">
                <span>Call back on (optional)</span>
                <input
                  type="datetime-local"
                  value={callback}
                  onChange={(event) => change({ callbackAt: event.target.value })}
                />
              </label>
              <div className="dl-quick-picks">
                {callbackQuickPicks().map((pick) => (
                  <button
                    key={pick.label}
                    type="button"
                    className="dl-button"
                    aria-pressed={callback === pick.value}
                    onClick={() => change({ callbackAt: pick.value })}
                  >
                    {pick.label}
                  </button>
                ))}
              </div>
            </div>
          ) : null}
          <RadioCards
            legend="Contact type"
            compact
            options={CONTACT_KINDS.map((value) => ({ value, label: CONTACT_KIND_LABELS[value] }))}
            value={draft.kind}
            onChange={(kind) => change({ kind })}
          />
          <RadioCards
            legend="Catalog"
            compact
            options={CATALOG_STATUSES.map((value) => ({ value, label: CATALOG_LABELS[value] }))}
            value={draft.catalogStatus ?? dealer.catalogStatus}
            onChange={(catalogStatus) => change({ catalogStatus })}
          />
          <label className="dl-field">
            <span>Note</span>
            <textarea
              rows={3}
              maxLength={2000}
              value={draft.note}
              onChange={(event) => change({ note: event.target.value })}
            />
          </label>
        </div>
        <footer className="dl-dialog-foot">
          <SaveFeedback state={saving} />
          <button type="submit" className="dl-button dl-primary dl-wide" disabled={saving.busy}>
            {saving.busy ? 'Saving...' : 'Save'}
          </button>
        </footer>
      </form>
    </Dialog>
  );
}
