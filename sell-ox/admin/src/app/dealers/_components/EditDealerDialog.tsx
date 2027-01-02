'use client';

import type { DealerDetailDto } from '@sellox/contracts';
import { useState, type FormEvent } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import {
  changedFields,
  dealerToForm,
  readDealerForm,
  type DealerFormValues,
  type FormErrors,
} from '../_lib/dealerForm';
import type { Option } from '../_lib/members';
import { DealerFields } from './DealerFields';
import { Dialog } from './Dialog';
import { SaveFeedback } from './SaveFeedback';
import { useSaveDealer } from './useSaveDealer';

export function EditDealerDialog({
  api,
  dealer,
  members,
  onSaved,
  onReloaded,
  onClose,
}: {
  readonly api: DealersApi;
  readonly dealer: DealerDetailDto;
  readonly members: readonly Option[];
  readonly onSaved: (dealer: DealerDetailDto) => void;
  readonly onReloaded: (dealer: DealerDetailDto) => void;
  readonly onClose: () => void;
}) {
  // Only what was typed is kept, so a reload shows the other person's changes in the other fields.
  const [edits, setEdits] = useState<Partial<DealerFormValues>>({});
  const [errors, setErrors] = useState<FormErrors>({});
  const saving = useSaveDealer({ api, dealer, onSaved, onReloaded });
  const values = { ...dealerToForm(dealer), ...edits };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const result = readDealerForm(values);
    setErrors('errors' in result ? result.errors : {});
    if ('errors' in result) {
      saving.fail('Check the marked fields.');
      return;
    }
    const body = changedFields(dealer, result.body);
    if (body) {
      void saving.save(() => api.update(dealer.id, body));
    } else {
      onClose();
    }
  };

  return (
    <Dialog title="Edit dealer" busy={saving.busy} onClose={onClose}>
      <form onSubmit={submit} className="dl-dialog-form" noValidate>
        <div className="dl-dialog-body">
          <DealerFields
            values={values}
            errors={errors}
            members={members}
            onChange={(patch) => setEdits({ ...edits, ...patch })}
          />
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
