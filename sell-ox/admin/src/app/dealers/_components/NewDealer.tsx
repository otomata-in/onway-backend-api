'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import {
  EMPTY_DEALER,
  readDealerForm,
  type DealerFormValues,
  type FormErrors,
} from '../_lib/dealerForm';
import { describeError } from '../_lib/errors';
import { memberOptions } from '../_lib/members';
import { useDealersApi } from '../_lib/useDealersApi';
import { usePeople } from '../_lib/usePeople';
import { DealerFields } from './DealerFields';
import { ErrorNote } from './Feedback';

export function NewDealer() {
  const api = useDealersApi();
  const router = useRouter();
  const { me, team } = usePeople(api);
  const [values, setValues] = useState<DealerFormValues>(EMPTY_DEALER);
  const [errors, setErrors] = useState<FormErrors>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const result = readDealerForm(values);
    setErrors('errors' in result ? result.errors : {});
    if ('errors' in result) {
      setError('Check the marked fields.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const dealer = await api.create(result.body);
      router.push(`/dealers/${dealer.id}`);
    } catch (reason) {
      setError(describeError(reason));
      setBusy(false);
    }
  };

  return (
    <div className="dl-stack dl-narrow">
      <h1>Add dealer</h1>
      <form className="dl-card dl-stack" noValidate onSubmit={(event) => void submit(event)}>
        <DealerFields
          values={values}
          errors={errors}
          members={memberOptions(team, me)}
          onChange={(patch) => setValues({ ...values, ...patch })}
        />
        {error ? <ErrorNote>{error}</ErrorNote> : null}
        <div className="dl-button-row">
          <button type="submit" className="dl-button dl-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Add dealer'}
          </button>
          <Link href="/dealers" className="dl-button">
            Cancel
          </Link>
        </div>
      </form>
    </div>
  );
}
