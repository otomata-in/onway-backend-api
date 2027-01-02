'use client';

import type { DealerDetailDto, DealerDto } from '@sellox/contracts';
import { useState } from 'react';
import type { DealersApi } from '../../../lib/dealersApi';
import { describeError, isConflict } from '../_lib/errors';

export interface SaveDealer {
  readonly busy: boolean;
  readonly error: string | null;
  /** Somebody else saved first: the dealer has to be loaded again before saving. */
  readonly outdated: boolean;
  readonly reloaded: boolean;
  readonly fail: (message: string) => void;
  readonly save: (run: () => Promise<DealerDetailDto>) => Promise<void>;
  readonly reload: () => Promise<void>;
}

/** Saving, and what happens when two people change one dealer. Typed text is never lost. */
export function useSaveDealer(params: {
  readonly api: DealersApi;
  readonly dealer: Pick<DealerDto, 'id' | 'version'>;
  readonly onSaved: (dealer: DealerDetailDto) => void;
  readonly onReloaded: (dealer: DealerDetailDto) => void;
}): SaveDealer {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outdated, setOutdated] = useState(false);
  const [reloaded, setReloaded] = useState(false);

  const run = async (
    action: () => Promise<DealerDetailDto>,
    done: (dealer: DealerDetailDto) => void,
  ) => {
    setBusy(true);
    setError(null);
    setReloaded(false);
    try {
      const dealer = await action();
      setOutdated(false);
      setBusy(false);
      done(dealer);
    } catch (reason) {
      setBusy(false);
      setError(describeError(reason));
      setOutdated((before) => before || isConflict(reason));
    }
  };

  return {
    busy,
    error,
    outdated,
    reloaded,
    fail: (message) => {
      setReloaded(false);
      setError(message);
    },
    save: (action) => run(action, params.onSaved),
    reload: () =>
      run(
        () => params.api.get(params.dealer.id),
        (dealer) => {
          if (dealer.version === params.dealer.version) {
            // Nobody changed it: the save was refused for another reason, such as a phone number
            // that belongs to a different dealer.
            setError(error);
            return;
          }
          setReloaded(true);
          params.onReloaded(dealer);
        },
      ),
  };
}
